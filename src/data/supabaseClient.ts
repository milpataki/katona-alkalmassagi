import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export type AppSupabaseClient = SupabaseClient<Database>;

const url = import.meta.env.VITE_PUBLIC_SUPABASE_URL;
const key = import.meta.env.VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/**
 * The Supabase client, or null when the app is built without Supabase settings.
 * Without it the app runs local-only and the login is hidden.
 */
export const supabase: AppSupabaseClient | null =
    url && key
        ? createClient<Database>(url, key, {
              auth: {
                  // PKCE: the email link returns a one-time ?code= that only this browser can exchange.
                  flowType: "pkce",
                  detectSessionInUrl: true,
                  persistSession: true,
                  autoRefreshToken: true,
              },
          })
        : null;
