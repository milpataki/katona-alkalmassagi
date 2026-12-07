import type { PersistedState } from '../data/storage';
import type { Profile, TestSession } from '../domain/types';

export type AppAction =
	| { type: 'setProfile'; profile: Profile }
	| { type: 'addSession'; session: TestSession }
	| { type: 'updateSession'; session: TestSession }
	| { type: 'deleteSession'; id: string }
	/** Replaces everything, e.g. with the merged account data after sign-in or an empty state after sign-out. */
	| { type: 'replaceState'; state: PersistedState };

const byDate = (a: TestSession, b: TestSession) => a.date.localeCompare(b.date);

/** Pure state transitions for the profile and the saved test sessions. */
export function appReducer(state: PersistedState, action: AppAction): PersistedState {
	switch (action.type) {
		case 'setProfile':
			return { ...state, profile: action.profile };
		case 'addSession':
			return { ...state, sessions: [...state.sessions, action.session].sort(byDate) };
		case 'updateSession':
			return {
				...state,
				sessions: state.sessions.map((s) => (s.id === action.session.id ? action.session : s)).sort(byDate),
			};
		case 'deleteSession':
			return { ...state, sessions: state.sessions.filter((s) => s.id !== action.id) };
		case 'replaceState':
			return { profile: action.state.profile, sessions: [...action.state.sessions].sort(byDate) };
	}
}
