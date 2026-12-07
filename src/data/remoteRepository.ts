import type { Profile, TestSession } from '../domain/types';
import type { Database } from './database.types';
import { isProfile, isTestSession, type PersistedState } from './storage';
import type { AppSupabaseClient } from './supabaseClient';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type SessionRow = Database['public']['Tables']['test_sessions']['Row'];

/** Database row → domain profile; null when the row does not hold a valid profile. */
export function profileFromRow(row: Pick<ProfileRow, 'training_id' | 'sex' | 'birth_date'>): Profile | null {
	const profile = { trainingId: row.training_id, sex: row.sex, birthDate: row.birth_date };
	return isProfile(profile) ? profile : null;
}

/** Database row → domain test session; null when the row is malformed. */
export function sessionFromRow(row: Pick<SessionRow, 'id' | 'test_date' | 'results'>): TestSession | null {
	const session = { id: row.id, date: row.test_date, results: row.results };
	return isTestSession(session) ? session : null;
}

const fail = (action: string, message: string): never => {
	throw new Error(`${action}: ${message}`);
};

/** Reads and writes the signed-in user's data. Row level security limits every query to that user. */
export class RemoteRepository {
	constructor(
		private readonly client: AppSupabaseClient,
		private readonly userId: string,
	) {}

	async load(): Promise<PersistedState> {
		const [profileRes, sessionsRes] = await Promise.all([
			this.client.from('profiles').select('training_id, sex, birth_date').eq('user_id', this.userId).maybeSingle(),
			this.client.from('test_sessions').select('id, test_date, results').eq('user_id', this.userId).order('test_date'),
		]);
		if (profileRes.error) fail('Load profile', profileRes.error.message);
		if (sessionsRes.error) fail('Load tests', sessionsRes.error.message);
		return {
			profile: profileRes.data ? profileFromRow(profileRes.data) : null,
			sessions: (sessionsRes.data ?? []).map(sessionFromRow).filter((s): s is TestSession => s !== null),
		};
	}

	async saveProfile(profile: Profile): Promise<void> {
		const { error } = await this.client.from('profiles').upsert({
			user_id: this.userId,
			training_id: profile.trainingId,
			sex: profile.sex,
			birth_date: profile.birthDate,
		});
		if (error) fail('Save profile', error.message);
	}

	async saveSessions(sessions: readonly TestSession[]): Promise<void> {
		if (sessions.length === 0) return;
		const { error } = await this.client.from('test_sessions').upsert(
			sessions.map((s) => ({ id: s.id, user_id: this.userId, test_date: s.date, results: s.results })),
		);
		if (error) fail('Save tests', error.message);
	}

	async deleteSession(id: string): Promise<void> {
		const { error } = await this.client.from('test_sessions').delete().eq('id', id).eq('user_id', this.userId);
		if (error) fail('Delete test', error.message);
	}
}
