import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useContext, useEffect, useMemo, useReducer } from 'preact/hooks';
import { loadState, saveState, type PersistedState } from '../data/storage';
import type { Profile, TestSession } from '../domain/types';
import { appReducer } from './appReducer';

interface AppStateValue extends PersistedState {
	setProfile(profile: Profile): void;
	addSession(session: TestSession): void;
	updateSession(session: TestSession): void;
	deleteSession(id: string): void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: { children: ComponentChildren }) {
	const [state, dispatch] = useReducer(appReducer, undefined, () => loadState());

	useEffect(() => saveState(state), [state]);

	const value = useMemo<AppStateValue>(
		() => ({
			...state,
			setProfile: (profile) => dispatch({ type: 'setProfile', profile }),
			addSession: (session) => dispatch({ type: 'addSession', session }),
			updateSession: (session) => dispatch({ type: 'updateSession', session }),
			deleteSession: (id) => dispatch({ type: 'deleteSession', id }),
		}),
		[state],
	);

	return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
	const value = useContext(AppStateContext);
	if (!value) throw new Error('useAppState must be used inside <AppStateProvider>');
	return value;
}
