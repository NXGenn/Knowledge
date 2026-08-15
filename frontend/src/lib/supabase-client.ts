import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Dual-mode: when both env vars are present we talk to real Supabase;
// otherwise the app falls back to the local AsyncStorage mock so the preview
// keeps working. This lets you wire the real backend by simply adding the two
// EXPO_PUBLIC_SUPABASE_* variables to frontend/.env — no code changes needed.
export const hasSupabase = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = hasSupabase
  ? createClient(url!, anonKey!, {
      auth: {
        storage: AsyncStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

let autoRefreshRegistered = false;
export function registerSupabaseAutoRefresh() {
  if (!supabase || autoRefreshRegistered) return;
  autoRefreshRegistered = true;
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
