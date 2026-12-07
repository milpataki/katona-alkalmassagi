import { EXERCISES } from './exercises';
import type { ExerciseGroup, ExerciseId, Sex, TrainingId } from './types';

/**
 * Total needed for the "Megfelelő" level of the F2 requirement (2/2024 HVKF 6. melléklet:
 * Kiváló 330–360, Jó 280–329, Megfelelő 220–279, Nem megfelelő 0–219).
 */
export const MEGFELELO_TOTAL_THRESHOLD = 220;

export interface TrainingRules {
	/** Minimum points per exercise group. */
	groupMinimums: Partial<Record<ExerciseGroup, number>>;
	/** Minimum total of all groups. */
	minTotal?: number;
	/** Rating thresholds (HVKF 10. § (5)); only for trainings that are rated. */
	ratings?: { excellent: number; good: number };
}

export interface Training {
	id: TrainingId;
	rules: TrainingRules;
	/** Exercises the person may choose from in a group. One item means a fixed exercise. */
	availableExercises(group: ExerciseGroup, sex: Sex, age: number): ExerciseId[];
}

const bySex = (ids: ExerciseId[], sex: Sex): ExerciseId[] =>
	ids.filter((id) => EXERCISES[id].allowedSexes.includes(sex));

/** F1 (applicants): fixed exercises, HVKF 2. § (1). */
function f1Exercises(group: ExerciseGroup, sex: Sex): ExerciseId[] {
	switch (group) {
		case 'endurance':
			return ['run2000'];
		case 'upperBody':
			return bySex(['pushUp', 'kneePushUp'], sex);
		case 'trunk':
			return ['scapulaRaise'];
	}
}

/** F2 (serving personnel): one exercise per group, HVKF 6. § (2)–(4). */
function f2Exercises(group: ExerciseGroup, sex: Sex, age: number): ExerciseId[] {
	switch (group) {
		case 'endurance':
			if (age <= 44) return ['run3200'];
			if (age <= 49) return ['run2000'];
			return ['run2000', 'walk1600', 'swim400'];
		case 'upperBody':
			return bySex(['pullUp', 'pushUp', 'kneePushUp'], sex);
		case 'trunk':
			return ['sitUp', 'plank', 'scapulaRaise'];
	}
}

export const TRAININGS: Readonly<Record<TrainingId, Training>> = {
	f1Applicant: {
		id: 'f1Applicant',
		rules: { groupMinimums: { endurance: 60, upperBody: 30, trunk: 30 } },
		availableExercises: (group, sex) => f1Exercises(group, sex),
	},
	f1Officer: {
		id: 'f1Officer',
		// HVKF 2. § (6): instead of the per-exercise minimums, at least 220 points in total.
		rules: { groupMinimums: {}, minTotal: 220 },
		availableExercises: (group, sex) => f1Exercises(group, sex),
	},
	f2Service: {
		id: 'f2Service',
		rules: {
			groupMinimums: { endurance: 60, upperBody: 30, trunk: 30 },
			minTotal: MEGFELELO_TOTAL_THRESHOLD,
			ratings: { excellent: 330, good: 280 },
		},
		availableExercises: f2Exercises,
	},
	reserve: {
		id: 'reserve',
		// Reserve assessment: the F2 exercises, scored with the same tables, but without minimum points.
		rules: { groupMinimums: {} },
		availableExercises: f2Exercises,
	},
};

/** Whether a training defines any pass mark at all; without one, results are only scored. */
export const hasPassMark = ({ groupMinimums, minTotal }: TrainingRules): boolean =>
	minTotal !== undefined || Object.keys(groupMinimums).length > 0;

export const ALL_TRAININGS: readonly Training[] = Object.values(TRAININGS);

export const isTrainingId = (value: unknown): value is TrainingId =>
	typeof value === 'string' && Object.hasOwn(TRAININGS, value);
