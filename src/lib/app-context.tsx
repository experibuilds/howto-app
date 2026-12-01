import AsyncStorage from "@react-native-async-storage/async-storage";
import { getCalendars, getLocales } from "expo-localization";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Constants from "expo-constants";
import { AppState, Platform, useColorScheme } from "react-native";
import { config as fetchConfig, me as fetchMe, ping, type AppConfig, type AskResponse, type Lang } from "./api";
import { isRTL, makeT } from "./i18n";
import { dark, fonts, light, mergePalette, type Palette } from "./theme";

export type Region = "DE" | "PK";
/** regionConfirmed: the user saw and confirmed the country once (B1: never guessed from language). */
/** askDetails: before a search, offer "best overall" or quick questions (default on). */
export type Prefs = { lang: Lang; region: Region; city: string | null; regionConfirmed?: boolean; askDetails?: boolean };
export type HistoryItem = { id: string; query: string; at: number; res: AskResponse };

type Ctx = {
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  config: AppConfig | null;
  c: Palette;
  t: (k: string) => string;
  rtl: boolean;
  textFont: (weight?: "regular" | "medium" | "semi") => string;
  /** Answers saved on this phone, newest first. Reopening one never calls the engine. */
  history: HistoryItem[];
  /** Private username (#9); null until picked. */
  username: string | null;
  nextUsernameChange: string | null;
  setUsernameLocal: (u: string | null, nextChange?: string | null) => void;
  /** First screen still needed: pick a username and confirm the country. */
  needsWelcome: boolean;
  /** Country from the phone's region setting only (never from language). */
  phoneRegion: Region;
  pingHistoryOpen: () => void;
  addHistory: (query: string, res: AskResponse) => string;
  clearHistory: () => void;
  ready: boolean;
};

const AppCtx = createContext<Ctx | null>(null);
const KEY = "howto.prefs.v1";
const HKEY = "howto.history.v1";
const HMAX = 100;

/** B1: never from language. Time zone first (it follows where the phone actually is), then the region setting. */
export function phoneRegionGuess(): Region {
  const tz = getCalendars()[0]?.timeZone ?? "";
  if (tz === "Asia/Karachi") return "PK";
  if (tz.startsWith("Europe/")) return "DE";
  return getLocales()[0]?.regionCode === "PK" ? "PK" : "DE";
}

function guessPrefs(): Prefs {
  const code = (getLocales()[0]?.languageCode ?? "en") as string;
  const region = phoneRegionGuess();
  const lang: Lang = code === "de" ? "de" : code === "ur" ? "ur" : region === "PK" ? "roman_ur" : "en";
  return { lang, region, city: null, regionConfirmed: false };
}

const APP_VERSION = Constants.expoConfig?.version ?? "dev";
const PING_EVERY_MS = 30 * 60 * 1000;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [prefs, setPrefsState] = useState<Prefs>(guessPrefs);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [ready, setReady] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [nextUsernameChange, setNextChange] = useState<string | null>(null);
  const lastPing = useRef(0);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.prefs) setPrefsState((p) => ({ ...p, regionConfirmed: false, ...saved.prefs }));
          if (saved.username) setUsername(saved.username);
          if (saved.nextUsernameChange) setNextChange(saved.nextUsernameChange);
        }
        if (!raw || !JSON.parse(raw).username) {
          // reinstall or older app version: the account may already have a username on the server
          const m = await Promise.race([fetchMe(), new Promise<null>((r) => setTimeout(() => r(null), 4000))]).catch(() => null);
          if (m?.username) {
            setUsername(m.username);
            setNextChange(m.next_change_at);
          }
        }
        const h = await AsyncStorage.getItem(HKEY);
        if (h) setHistory(JSON.parse(h));
      } catch {
        /* first run or storage unavailable: keep defaults */
      }
      setReady(true);
    })();
  }, []);

  // texts for the current language only: a slower reply for an earlier language must never win (mixed-language bug)
  useEffect(() => {
    if (!ready) return;
    let live = true;
    fetchConfig(prefs.lang).then((cfg) => { if (live) setConfig(cfg); }).catch(() => { if (live) setConfig(null); });
    return () => { live = false; };
  }, [prefs.lang, ready]);

  const persist = useRef({ prefs, username, nextUsernameChange });
  persist.current = { prefs, username, nextUsernameChange };
  const save = useCallback((patch: Partial<typeof persist.current>) => {
    persist.current = { ...persist.current, ...patch };
    AsyncStorage.setItem(KEY, JSON.stringify(persist.current)).catch(() => {});
  }, []);

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState((cur) => {
      const next = { ...cur, ...p };
      save({ prefs: next });
      return next;
    });
  }, [save]);

  const setUsernameLocal = useCallback((u: string | null, nextChange: string | null = null) => {
    setUsername(u);
    setNextChange(nextChange);
    save({ username: u, nextUsernameChange: nextChange });
  }, [save]);

  // #10: tiny "app opened" ping on launch and on return to foreground, at most once per 30 min, no content
  useEffect(() => {
    if (!ready) return;
    const send = () => {
      if (Date.now() - lastPing.current < PING_EVERY_MS) return;
      lastPing.current = Date.now();
      ping("app_open", APP_VERSION, Platform.OS).catch(() => {});
    };
    send();
    const sub = AppState.addEventListener("change", (st) => { if (st === "active") send(); });
    return () => sub.remove();
  }, [ready]);

  const pingHistoryOpen = useCallback(() => { ping("history_open", APP_VERSION, Platform.OS).catch(() => {}); }, []);

  const addHistory = useCallback((query: string, res: AskResponse) => {
    const id = res.query_id ?? res.request_id ?? String(Date.now());
    setHistory((cur) => {
      const next = [{ id, query, at: Date.now(), res }, ...cur.filter((x) => x.id !== id)].slice(0, HMAX);
      AsyncStorage.setItem(HKEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    return id;
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    AsyncStorage.removeItem(HKEY).catch(() => {});
  }, []);

  const value = useMemo<Ctx>(() => {
    const isDark = scheme !== "light";
    const c = mergePalette(isDark ? dark : light, config?.theme?.[isDark ? "dark" : "light"]);
    const urdu = prefs.lang === "ur";
    return {
      prefs, setPrefs, config, c, history, addHistory, clearHistory, ready,
      username, nextUsernameChange, setUsernameLocal, pingHistoryOpen,
      needsWelcome: !username || !prefs.regionConfirmed,
      phoneRegion: phoneRegionGuess(),
      t: makeT(prefs.lang, config?.ui_texts),
      rtl: isRTL(prefs.lang),
      textFont: (w = "regular") => (urdu ? (w === "regular" ? fonts.urdu : fonts.urduBold) : w === "semi" ? fonts.bodySemi : w === "medium" ? fonts.bodyMedium : fonts.body),
    };
  }, [scheme, config, prefs, setPrefs, history, addHistory, clearHistory, ready, username, nextUsernameChange, setUsernameLocal, pingHistoryOpen]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const v = useContext(AppCtx);
  if (!v) throw new Error("useApp outside AppProvider");
  return v;
}
