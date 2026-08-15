// Dual-mode backend facade.
//
// Auth + Database + Storage automatically switch to REAL Supabase when
// EXPO_PUBLIC_SUPABASE_URL + EXPO_PUBLIC_SUPABASE_ANON_KEY are present in
// frontend/.env; otherwise they use the local AsyncStorage mock so the
// preview keeps working with zero configuration.
//
// Payments expose BOTH shapes because the checkout UX differs:
//   - mock mode  -> `payments` (fully simulated create+verify)
//   - real mode  -> `realPayments` (Supabase Edge Functions + Razorpay WebView)
import { hasSupabase } from "./supabase-client";
import * as mock from "./mock-backend";
import * as real from "./real-backend";

export { hasSupabase } from "./supabase-client";

export const auth = hasSupabase ? real.auth : mock.auth;
export const db = hasSupabase ? real.db : mock.db;
export const storageApi = hasSupabase ? real.storageApi : mock.storageApi;

// Mock 2-step simulated payments (used when hasSupabase === false).
export const payments = mock.payments;
// Real Razorpay-via-Edge-Functions payments (used when hasSupabase === true).
export const realPayments = real.payments;
