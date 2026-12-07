/**
 * Types of the Supabase tables (supabase/migrations). Kept by hand; regenerate with
 * `npx supabase gen types typescript --local > src/data/database.types.ts` after schema changes.
 */
export interface Database {
	public: {
		Tables: {
			profiles: {
				Row: { user_id: string; training_id: string; sex: string; birth_date: string; updated_at: string };
				Insert: { user_id?: string; training_id: string; sex: string; birth_date: string; updated_at?: string };
				Update: { user_id?: string; training_id?: string; sex?: string; birth_date?: string; updated_at?: string };
				Relationships: [];
			};
			test_sessions: {
				Row: { id: string; user_id: string; test_date: string; results: unknown; updated_at: string };
				Insert: { id: string; user_id?: string; test_date: string; results: unknown; updated_at?: string };
				Update: { id?: string; user_id?: string; test_date?: string; results?: unknown; updated_at?: string };
				Relationships: [];
			};
		};
		Views: Record<never, never>;
		Functions: Record<never, never>;
		Enums: Record<never, never>;
		CompositeTypes: Record<never, never>;
	};
}
