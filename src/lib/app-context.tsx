import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { config as fetchConfig, type AppConfig, type Lang } from "./api";
import { isRTL, makeT } from "./i18n";
import { dark, fonts, light, mergePalette, type Palette } from "./theme";

export type Prefs = { lang: Lang; region: "DE" | "PK"; city: string | null };
export type LastAnswer = { query: string; title: string; score: number } | null;

type Ctx = {
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  config: AppConfig | null;
  c: Palette;
  t: (k: string) => string;
  rtl: boolean;
  textFont: (weight?: "regular" | "medium" | "semi") => string;
  last: LastAnswer;
  setLast: (a: LastAnswer) => void;
  ready: boolean;
};

const AppCtx = createContext<Ctx | null>(null);
const KEY = "howto.prefs.v1";

function guessPrefs(): Prefs {
  const loc = getLocales()[0];
  const code = (loc?.languageCode ?? "en") as string;
  const region = loc?.regionCode === "PK" || code === "ur" ? "PK" : "DE";
  const lang: Lang = code === "de" ? "de" : code === "ur" ? "ur" : region === "PK" ? "roman_ur" : "en";
  return { lang, region, city: null };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [prefs, setPrefsState] = useState<Prefs>(guessPrefs);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [last, setLastState] = useState<LastAnswer>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.prefs) setPrefsState((p) => ({ ...p, ...saved.prefs }));
          if (saved.last) setLastState(saved.last);
        }
      } catch {
        /* first run or storage unavailable: keep defaults */
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    fetchConfig(prefs.lang).then(setConfig).catch(() => setConfig(null)); // app works with built-in defaults offline
  }, [prefs.lang]);

  const persist = useCallback((p: Prefs, l: LastAnswer) => {
    AsyncStorage.setItem(KEY, JSON.stringify({ prefs: p, last: l })).catch(() => {});
  }, []);

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState((cur) => {
      const next = { ...cur, ...p };
      persist(next, last);
      return next;
    });
  }, [persist, last]);

  const setLast = useCallback((a: LastAnswer) => {
    setLastState(a);
    persist(prefs, a);
  }, [persist, prefs]);

  const value = useMemo<Ctx>(() => {
    const isDark = scheme !== "light";
    const c = mergePalette(isDark ? dark : light, config?.theme?.[isDark ? "dark" : "light"]);
    const urdu = prefs.lang === "ur";
    return {
      prefs, setPrefs, config, c, last, setLast, ready,
      t: makeT(prefs.lang, config?.ui_texts),
      rtl: isRTL(prefs.lang),
      textFont: (w = "regular") => (urdu ? (w === "regular" ? fonts.urdu : fonts.urduBold) : w === "semi" ? fonts.bodySemi : w === "medium" ? fonts.bodyMedium : fonts.body),
    };
  }, [scheme, config, prefs, setPrefs, last, setLast, ready]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const v = useContext(AppCtx);
  if (!v) throw new Error("useApp outside AppProvider");
  return v;
}
