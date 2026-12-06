import type { Exercise, ExerciseId } from './types';

const BOTH = ['male', 'female'] as const;

/** Exercise catalogue based on 2/2024. (XII. 30.) HVKF utasítás 1. and 2. melléklet. */
export const EXERCISES: Readonly<Record<ExerciseId, Exercise>> = {
	run3200: { id: 'run3200', group: 'endurance', unit: 'time', higherIsBetter: false, allowedSexes: BOTH, dataFile: 'run3200.csv' },
	// No official score tables were available for the following three exercises.
	run2000: { id: 'run2000', group: 'endurance', unit: 'time', higherIsBetter: false, allowedSexes: BOTH },
	walk1600: { id: 'walk1600', group: 'endurance', unit: 'time', higherIsBetter: false, allowedSexes: BOTH },
	swim400: { id: 'swim400', group: 'endurance', unit: 'time', higherIsBetter: false, allowedSexes: BOTH },
	pushUp: { id: 'pushUp', group: 'upperBody', unit: 'reps', higherIsBetter: true, allowedSexes: ['male'], dataFile: 'pushUp.csv' },
	kneePushUp: { id: 'kneePushUp', group: 'upperBody', unit: 'reps', higherIsBetter: true, allowedSexes: ['female'], dataFile: 'kneePushUp.csv' },
	pullUp: { id: 'pullUp', group: 'upperBody', unit: 'reps', higherIsBetter: true, allowedSexes: BOTH, dataFile: 'pullUp.csv' },
	sitUp: { id: 'sitUp', group: 'trunk', unit: 'reps', higherIsBetter: true, allowedSexes: BOTH, dataFile: 'sitUp.csv' },
	scapulaRaise: { id: 'scapulaRaise', group: 'trunk', unit: 'reps', higherIsBetter: true, allowedSexes: BOTH, dataFile: 'scapulaRaise.csv' },
	plank: { id: 'plank', group: 'trunk', unit: 'seconds', higherIsBetter: true, allowedSexes: BOTH, dataFile: 'plank.csv' },
};

export const ALL_EXERCISES: readonly Exercise[] = Object.values(EXERCISES);

export const getExercise = (id: ExerciseId): Exercise => EXERCISES[id];

export const isExerciseId = (value: unknown): value is ExerciseId =>
	typeof value === 'string' && Object.hasOwn(EXERCISES, value);
