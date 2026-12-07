import type { User } from '@supabase/supabase-js';
import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useContext, useEffect, useMemo, useState } from 'preact/hooks';
import { supabase } from '../data/supabaseClient';
import { browserSupportsPasskeys, isPasskeyCancelled } from './passkeyErrors';

export type AuthStatus = 'disabled' | 'loading' | 'signedOut' | 'signedIn';

/** Outcome of an auth action: ok, cancelled by the user, or failed with a message. */
export type AuthResult = { ok: true } | { ok: false; cancelled: boolean; message?: string };

interface AuthValue {
	/** disabled: the app was built without Supabase settings, login is not offered. */
	status: AuthStatus;
	user: User | null;
	passkeysSupported: boolean;
	sendLoginEmail(email: string): Promise<AuthResult>;
	signInWithPasskey(): Promise<AuthResult>;
	registerPasskey(): Promise<AuthResult>;
	/** Number of passkeys of the signed-in user; null when unknown. */
	countPasskeys(): Promise<number | null>;
	signOut(): Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

const failure = (error: unknown): AuthResult => ({
	ok: false,
	cancelled: isPasskeyCancelled(error),
	message: error instanceof Error ? error.message : String(error),
});

/** Where the login email link leads back to: this app, at its base path. */
const redirectUrl = (): string => new URL(import.meta.env.BASE_URL, window.location.origin).href;

export function AuthProvider({ children }: { children: ComponentChildren }) {
	const [status, setStatus] = useState<AuthStatus>(supabase ? 'loading' : 'disabled');
	const [user, setUser] = useState<User | null>(null);

	useEffect(() => {
		if (!supabase) return;
		// Also completes an email-link login: the client exchanges the ?code= in the URL on start.
		const { data } = supabase.auth.onAuthStateChange((_event, session) => {
			setUser(session?.user ?? null);
			setStatus(session ? 'signedIn' : 'signedOut');
		});
		return () => data.subscription.unsubscribe();
	}, []);

	const value = useMemo<AuthValue>(() => {
		const client = supabase;
		const disabled: AuthResult = { ok: false, cancelled: false, message: 'Login is not configured' };

		return {
			status,
			user,
			passkeysSupported: client !== null && browserSupportsPasskeys(),

			async sendLoginEmail(email) {
				if (!client) return disabled;
				const { error } = await client.auth.signInWithOtp({
					email,
					options: { shouldCreateUser: true, emailRedirectTo: redirectUrl() },
				});
				return error ? failure(error) : { ok: true };
			},

			async signInWithPasskey() {
				if (!client) return disabled;
				try {
					const { error } = await client.auth.signInWithPasskey();
					return error ? failure(error) : { ok: true };
				} catch (error) {
					return failure(error);
				}
			},

			async registerPasskey() {
				if (!client) return disabled;
				try {
					const { error } = await client.auth.registerPasskey();
					return error ? failure(error) : { ok: true };
				} catch (error) {
					return failure(error);
				}
			},

			async countPasskeys() {
				if (!client) return null;
				const { data, error } = await client.auth.passkey.list();
				return error ? null : (data?.length ?? 0);
			},

			async signOut() {
				await client?.auth.signOut();
			},
		};
	}, [status, user]);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
	const value = useContext(AuthContext);
	if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
	return value;
}
