import { isIsoDate } from '../domain/age';
import { isExerciseId } from '../domain/exercises';
import { isTrainingId } from '../domain/trainings';
import type { ExerciseResult, Profile, TestSession } from '../domain/types';

export interface PersistedState {
	profile: Profile | null;
	sessions: TestSession[];
}

export const STORAGE_KEY = 'katona-alkalmassagi:v1';

export const EMPTY_STATE: PersistedState = { profile: null, sessions: [] };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export function isProfile(v: unknown): v is Profile {
	return (
		isObject(v) &&
		isTrainingId(v.trainingId) &&
		(v.sex === 'male' || v.sex === 'female') &&
		isIsoDate(v.birthDate)
	);
}

function isExerciseResult(v: unknown): v is ExerciseResult {
	return isObject(v) && isExerciseId(v.exerciseId) && typeof v.value === 'number' && Number.isFinite(v.value);
}

export function isTestSession(v: unknown): v is TestSession {
	return (
		isObject(v) &&
		typeof v.id === 'string' &&
		isIsoDate(v.date) &&
		Array.isArray(v.results) &&
		v.results.every(isExerciseResult)
	);
}

/** Validates untrusted data; invalid parts fall back to defaults. */
export function parsePersistedState(raw: unknown): PersistedState {
	if (!isObject(raw)) return EMPTY_STATE;
	return {
		profile: isProfile(raw.profile) ? raw.profile : null,
		sessions: Array.isArray(raw.sessions) ? raw.sessions.filter(isTestSession) : [],
	};
}

export function loadState(storage: Storage = localStorage): PersistedState {
	try {
		const text = storage.getItem(STORAGE_KEY);
		return text ? parsePersistedState(JSON.parse(text)) : EMPTY_STATE;
	} catch {
		return EMPTY_STATE;
	}
}

export function saveState(state: PersistedState, storage: Storage = localStorage): void {
	try {
		storage.setItem(STORAGE_KEY, JSON.stringify(state));
	} catch (error) {
		console.error('Could not save to localStorage', error);
	}
}

/** Small helper for simple preference values (language, theme). */
export const preferences = {
	get(key: string): string | null {
		try {
			return localStorage.getItem(`katona-alkalmassagi:${key}`);
		} catch {
			return null;
		}
	},
	set(key: string, value: string): void {
		try {
			localStorage.setItem(`katona-alkalmassagi:${key}`, value);
		} catch {
			/* storage unavailable – preference simply is not persisted */
		}
	},
};
