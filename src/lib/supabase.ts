import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";

const extra = (Constants.expoConfig?.extra ?? {}) as { supabaseUrl: string; supabasePublishableKey: string };

export const supabase = createClient(extra.supabaseUrl, extra.supabasePublishableKey, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

/** Every install gets an anonymous Supabase account, so limits, feedback and "delete my data" are per person. */
export async function accessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.access_token;
  const { data: signed, error } = await supabase.auth.signInAnonymously();
  if (error) return null;
  return signed.session?.access_token ?? null;
}
