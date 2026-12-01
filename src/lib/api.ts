import Constants from "expo-constants";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { accessToken } from "./supabase";

const API = ((Constants.expoConfig?.extra ?? {}) as { apiUrl: string }).apiUrl;

export type Lang = "en" | "de" | "ur" | "roman_ur";

export type Metrics = { relevance: number; price: number; trust: number; freshness: number; distance: number; completeness: number };
export type Option = {
  rank: number; title: string; url: string; source: string; price: number | null; currency: string | null; location: string | null;
  distance_km: number | null; posted: string | null; ships_nationwide: boolean; from_open_web: boolean; score: number;
  metrics: Metrics; why: string; steps: string[]; flags: string[];
};
export type AskResponse = {
  request_id: string; query_id: string | null; status: "answer" | "clarify" | "no_results"; lang: Lang; region: string; city: string | null;
  intent: { type: string; item?: string; budget_amount?: number; currency?: string } | null; clarifying_question: string | null;
  pick: Option | null; alternatives: Option[]; local_median_price: number | null; compared: number;
  sources_checked: Record<string, unknown>; cached: boolean; timings_ms: Record<string, number>; message: string | null;
};
export type AppConfig = {
  regions: { code: string; name: string; currency: string; langs: string[] }[];
  cities: { region: string; name: string }[];
  intents: { key: string; label: string }[];
  ui_texts: Record<string, string>;
  theme: Record<string, Record<string, string>>;
  flags: Record<string, unknown>;
};

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

let deviceIdCache: string | null = null;
export async function deviceId(): Promise<string> {
  if (deviceIdCache) return deviceIdCache;
  let id: string | null = null;
  try {
    id = await SecureStore.getItemAsync("howto.device");
    if (!id) {
      id = Crypto.randomUUID();
      await SecureStore.setItemAsync("howto.device", id);
    }
  } catch {
    id = id ?? Crypto.randomUUID(); // keychain unavailable (web preview / locked device): per-session id
  }
  deviceIdCache = id;
  return id;
}

async function call<T>(path: string, init: RequestInit = {}, timeoutMs = 75_000): Promise<T> {
  const [token, device] = await Promise.all([accessToken(), deviceId()]);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        "X-Device-Id": device,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, body.error ?? "error", body.message ?? "Something went wrong.");
    return body as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, "network", "No connection. Check your internet and try again.");
  } finally {
    clearTimeout(timer);
  }
}

export function ask(input: { query: string; clarification?: string; region?: string; city?: string; lang?: Lang }) {
  return call<AskResponse>("/v1/ask", { method: "POST", body: JSON.stringify(input) });
}

export function feedback(input: { query_id: string; rank?: number; kind: "acted" | "found_better" | "know_better" | "wrong" | "not_local" | "opened"; better_url?: string; note?: string }) {
  return call<{ ok: boolean; suggested_source: string | null }>("/v1/feedback", { method: "POST", body: JSON.stringify(input) }, 15_000);
}

export function config(lang: Lang) {
  return call<AppConfig>(`/v1/config?lang=${lang}`, {}, 10_000);
}

export function deleteMyData() {
  return call<{ ok: boolean; deleted_queries: number }>("/v1/me", { method: "DELETE" }, 15_000);
}

// ── me: username (#9) + activity (#10) ──
export type UsernameError = "format" | "looks_like_contact" | "not_allowed" | "taken" | "cooldown" | "locked";
export type Me = { user_id: string; username: string | null; next_change_at: string | null; is_anonymous: boolean };

export function me() {
  return call<Me>("/v1/me", {}, 8_000);
}

export function setUsername(username: string) {
  return call<{ ok: boolean; username?: string; error?: UsernameError; next_change_at?: string | null }>(
    "/v1/me/username", { method: "POST", body: JSON.stringify({ username }) }, 10_000);
}

export function usernameAvailable(name: string) {
  return call<{ available: boolean; reason: UsernameError | null }>(`/v1/username/available?name=${encodeURIComponent(name)}`, {}, 8_000);
}

/** No content: only "app opened" / "answer reopened from history", app version and platform. */
export function ping(kind: "app_open" | "history_open", app_version?: string, platform?: string) {
  return call<{ ok: boolean }>("/v1/me/ping", { method: "POST", body: JSON.stringify({ kind, app_version, platform }) }, 8_000);
}

// ── optional "add details" step before a search (free, not counted) ──
export type RefineQuestion = { id: string; question: string; options: string[] };
export function refine(body: { query: string; region?: string; city?: string; lang?: Lang }) {
  return call<{ questions: RefineQuestion[] }>("/v1/refine", { method: "POST", body: JSON.stringify(body) }, 12_000);
}
