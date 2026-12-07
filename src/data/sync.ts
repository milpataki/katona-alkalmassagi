import { isUuid, newId } from '../domain/id';
import type { Profile, TestSession } from '../domain/types';
import type { PersistedState } from './storage';

export interface MergeResult {
	/** The state to show after signing in. */
	merged: PersistedState;
	/** Local data the server does not have yet and that must be uploaded. */
	upload: { profile: Profile | null; sessions: TestSession[] };
}

const byDate = (a: TestSession, b: TestSession) => a.date.localeCompare(b.date);

/**
 * Combines the data of this browser with the account's data at sign-in.
 * - Profile: the account's profile wins; a local one is uploaded only when the account has none.
 * - Tests: the union by id; when both sides have the same test, the server copy wins.
 */
export function mergeOnSignIn(local: PersistedState, remote: PersistedState): MergeResult {
	const remoteIds = new Set(remote.sessions.map((s) => s.id));
	const localOnly = local.sessions
		.filter((s) => !remoteIds.has(s.id))
		// Tests saved by older versions may have non-UUID ids, which the database rejects.
		.map((s) => (isUuid(s.id) ? s : { ...s, id: newId() }));
	const uploadProfile = remote.profile ? null : local.profile;

	return {
		merged: {
			profile: remote.profile ?? local.profile,
			sessions: [...remote.sessions, ...localOnly].sort(byDate),
		},
		upload: { profile: uploadProfile, sessions: localOnly },
	};
}
