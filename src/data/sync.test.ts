import { describe, expect, it } from 'vitest';
import { profileFromRow, sessionFromRow } from './remoteRepository';
import { mergeOnSignIn } from './sync';
import type { Profile, TestSession } from '../domain/types';

// Valid UUIDs, as the database requires.
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';

const session = (id: string, date: string, value = 10): TestSession => ({
	id,
	date,
	results: [{ exerciseId: 'pullUp', value }],
});
const localProfile: Profile = { trainingId: 'reserve', sex: 'male', birthDate: '1990-01-01' };
const remoteProfile: Profile = { trainingId: 'f2Service', sex: 'male', birthDate: '1990-01-01' };

describe('mergeOnSignIn', () => {
	it('uploads everything local when the account is empty', () => {
		const local = { profile: localProfile, sessions: [session(A, '2026-01-01')] };
		const { merged, upload } = mergeOnSignIn(local, { profile: null, sessions: [] });
		expect(merged).toEqual(local);
		expect(upload).toEqual({ profile: localProfile, sessions: local.sessions });
	});

	it('keeps the account profile and unions the tests by id', () => {
		const local = { profile: localProfile, sessions: [session(A, '2026-03-01', 1), session(B, '2026-01-01')] };
		const remote = { profile: remoteProfile, sessions: [session(A, '2026-03-01', 2), session(C, '2026-02-01')] };
		const { merged, upload } = mergeOnSignIn(local, remote);
		expect(merged.profile).toEqual(remoteProfile);
		expect(merged.sessions.map((s) => s.id)).toEqual([B, C, A]);
		expect(merged.sessions.find((s) => s.id === A)!.results[0].value).toBe(2); // server copy wins
		expect(upload).toEqual({ profile: null, sessions: [session(B, '2026-01-01')] });
	});

	it('uploads nothing for an empty browser', () => {
		const remote = { profile: remoteProfile, sessions: [session(C, '2026-02-01')] };
		const { merged, upload } = mergeOnSignIn({ profile: null, sessions: [] }, remote);
		expect(merged).toEqual(remote);
		expect(upload).toEqual({ profile: null, sessions: [] });
	});

	it('gives old non-UUID local tests a new id before upload', () => {
		const { merged, upload } = mergeOnSignIn({ profile: null, sessions: [session('legacy-id', '2026-01-01')] }, { profile: null, sessions: [] });
		expect(upload.sessions[0].id).toMatch(/^[0-9a-f-]{36}$/);
		expect(merged.sessions[0].id).toBe(upload.sessions[0].id);
	});
});

describe('row mapping', () => {
	it('maps valid rows and rejects invalid ones', () => {
		expect(profileFromRow({ training_id: 'f1Officer', sex: 'female', birth_date: '2001-02-03' }))
			.toEqual({ trainingId: 'f1Officer', sex: 'female', birthDate: '2001-02-03' });
		expect(profileFromRow({ training_id: 'x', sex: 'female', birth_date: '2001-02-03' })).toBeNull();
		expect(sessionFromRow({ id: 'a', test_date: '2026-01-01', results: [{ exerciseId: 'plank', value: 60 }] }))
			.toEqual({ id: 'a', date: '2026-01-01', results: [{ exerciseId: 'plank', value: 60 }] });
		expect(sessionFromRow({ id: 'a', test_date: '2026-01-01', results: [{ exerciseId: 'nope', value: 1 }] })).toBeNull();
	});
});
