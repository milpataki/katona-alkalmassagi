import { describe, expect, it } from 'vitest';
import { parsePersistedState } from './storage';

describe('parsePersistedState', () => {
	it('keeps valid data', () => {
		const state = {
			profile: { trainingId: 'f2Service', sex: 'female', birthDate: '1990-01-02' },
			sessions: [{ id: '1', date: '2026-01-01', results: [{ exerciseId: 'plank', value: 120 }] }],
		};
		expect(parsePersistedState(state)).toEqual(state);
	});

	it('drops invalid parts', () => {
		const state = parsePersistedState({
			profile: { trainingId: 'nope', sex: 'female', birthDate: '1990-01-02' },
			sessions: [{ id: '1', date: 'bad', results: [] }, 'x'],
		});
		expect(state).toEqual({ profile: null, sessions: [] });
		expect(parsePersistedState(null)).toEqual({ profile: null, sessions: [] });
	});
});
