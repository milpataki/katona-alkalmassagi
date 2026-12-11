/// <reference types="vite/client" />

interface ImportMetaEnv {
    /** Supabase API URL; login and sync are disabled when empty. */
    readonly VITE_PUBLIC_SUPABASE_URL?: string;
    /** Supabase publishable (anon) key – safe to expose, access is enforced by row level security. */
    readonly VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
    /** Score API base URL; default "/api" on the same origin. */
    readonly VITE_API_URL?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
