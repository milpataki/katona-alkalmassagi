import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useContext, useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { useAuth } from '../auth/AuthContext';
import { RemoteRepository } from '../data/remoteRepository';
import { EMPTY_STATE, loadState, saveState, type PersistedState } from '../data/storage';
import { supabase } from '../data/supabaseClient';
import { mergeOnSignIn } from '../data/sync';
import type { Profile, TestSession } from '../domain/types';
import { appReducer } from './appReducer';

/** local: not signed in, data lives in this browser only. */
export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

interface AppStateValue extends PersistedState {
	syncStatus: SyncStatus;
	setProfile(profile: Profile): void;
	addSession(session: TestSession): void;
	updateSession(session: TestSession): void;
	deleteSession(id: string): void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

/**
 * Profile and test history. Always cached in localStorage; while signed in every change is
 * also written to the account, and at sign-in this browser's data is merged with the account's.
 */
export function AppStateProvider({ children }: { children: ComponentChildren }) {
	const { user } = useAuth();
	const [state, dispatch] = useReducer(appReducer, undefined, () => loadState());
	const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
	const stateRef = useRef(state);
	stateRef.current = state;

	useEffect(() => saveState(state), [state]);

	const userId = user?.id ?? null;
	const repo = useMemo(() => (supabase && userId ? new RemoteRepository(supabase, userId) : null), [userId]);

	// Sign-in: merge with the account. Sign-out: forget the account's data in this browser.
	const previousUserId = useRef<string | null>(null);
	useEffect(() => {
		const signedOut = previousUserId.current !== null && userId === null;
		previousUserId.current = userId;
		if (signedOut) {
			dispatch({ type: 'replaceState', state: EMPTY_STATE });
			setSyncStatus('local');
			return;
		}
		if (!repo) return;

		let cancelled = false;
		setSyncStatus('syncing');
		(async () => {
			const remote = await repo.load();
			if (cancelled) return;
			const { merged, upload } = mergeOnSignIn(stateRef.current, remote);
			dispatch({ type: 'replaceState', state: merged });
			if (upload.profile) await repo.saveProfile(upload.profile);
			await repo.saveSessions(upload.sessions);
		})()
			.then(() => !cancelled && setSyncStatus('synced'))
			.catch((error: unknown) => {
				console.error('Sync failed', error);
				if (!cancelled) setSyncStatus('error');
			});
		return () => {
			cancelled = true;
		};
	}, [repo, userId]);

	const value = useMemo<AppStateValue>(() => {
		/** Writes a change to the account in the background; the local state is already updated. */
		const push = (write: (r: RemoteRepository) => Promise<void>) => {
			if (!repo) return;
			setSyncStatus('syncing');
			write(repo)
				.then(() => setSyncStatus('synced'))
				.catch((error: unknown) => {
					console.error('Sync failed', error);
					setSyncStatus('error');
				});
		};

		return {
			...state,
			syncStatus,
			setProfile: (profile) => {
				dispatch({ type: 'setProfile', profile });
				push((r) => r.saveProfile(profile));
			},
			addSession: (session) => {
				dispatch({ type: 'addSession', session });
				push((r) => r.saveSessions([session]));
			},
			updateSession: (session) => {
				dispatch({ type: 'updateSession', session });
				push((r) => r.saveSessions([session]));
			},
			deleteSession: (id) => {
				dispatch({ type: 'deleteSession', id });
				push((r) => r.deleteSession(id));
			},
		};
	}, [state, syncStatus, repo]);

	return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
	const value = useContext(AppStateContext);
	if (!value) throw new Error('useAppState must be used inside <AppStateProvider>');
	return value;
}
