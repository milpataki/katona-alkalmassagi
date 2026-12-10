import { isIsoDate } from './age.ts';
import { isExerciseId } from './exercises.ts';
import { isTrainingId } from './trainingIds.ts';
import type { ExerciseResult, Profile, TestSession } from './types.ts';

/** Type guards for untrusted data: localStorage in the app, request bodies on the server. */

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export function isProfile(v: unknown): v is Profile {
	return isObject(v) && isTrainingId(v.trainingId) && (v.sex === 'male' || v.sex === 'female') && isIsoDate(v.birthDate);
}

export function isExerciseResult(v: unknown): v is ExerciseResult {
	return isObject(v) && isExerciseId(v.exerciseId) && typeof v.value === 'number' && Number.isFinite(v.value);
}

export function isTestSession(v: unknown): v is TestSession {
	return isObject(v) && typeof v.id === 'string' && isIsoDate(v.date) && Array.isArray(v.results) && v.results.every(isExerciseResult);
}
