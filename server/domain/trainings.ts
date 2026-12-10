import { EXERCISES } from '../../src/domain/exercises.ts';
import type { ExerciseGroup, ExerciseId, ExerciseOptionRule, Sex, TrainingId, TrainingInfo, TrainingRules } from '../../src/domain/types.ts';

/**
 * Total needed for the "Megfelelő" level of the F2 requirement (2/2024 HVKF 6. melléklet:
 * Kiváló 330–360, Jó 280–329, Megfelelő 220–279, Nem megfelelő 0–219).
 */
export const MEGFELELO_TOTAL_THRESHOLD = 220;

const ALL_AGES = { ageMin: 0, ageMax: 150 } as const;
const SEXES: readonly Sex[] = ['male', 'female'];

const bySex = (ids: ExerciseId[], sex: Sex): ExerciseId[] => ids.filter((id) => EXERCISES[id].allowedSexes.includes(sex));

/** The same choice for both sexes, or one rule per sex when the exercises depend on it. */
function forEachSex(group: ExerciseGroup, ids: ExerciseId[], ages: { ageMin: number; ageMax: number } = ALL_AGES): ExerciseOptionRule[] {
	const perSex = SEXES.map((sex) => bySex(ids, sex));
	if (perSex.every((list) => list.length === ids.length)) return [{ group, sex: 'any', ...ages, exercises: ids }];
	return SEXES.map((sex, i) => ({ group, sex, ...ages, exercises: perSex[i] }));
}

/** F1 (applicants): fixed exercises, HVKF 2. § (1). */
const F1_OPTIONS: ExerciseOptionRule[] = [
	...forEachSex('endurance', ['run2000']),
	...forEachSex('upperBody', ['pushUp', 'kneePushUp']),
	...forEachSex('trunk', ['scapulaRaise']),
];

/** F2 (serving personnel): one exercise per group, HVKF 6. § (2)–(4). */
const F2_OPTIONS: ExerciseOptionRule[] = [
	...forEachSex('endurance', ['run3200'], { ageMin: 0, ageMax: 44 }),
	...forEachSex('endurance', ['run2000'], { ageMin: 45, ageMax: 49 }),
	...forEachSex('endurance', ['run2000', 'walk1600', 'swim400'], { ageMin: 50, ageMax: 150 }),
	...forEachSex('upperBody', ['pullUp', 'pushUp', 'kneePushUp']),
	...forEachSex('trunk', ['sitUp', 'plank', 'scapulaRaise']),
];

const rules = {
	f1Applicant: { groupMinimums: { endurance: 60, upperBody: 30, trunk: 30 } },
	// HVKF 2. § (6): instead of the per-exercise minimums, at least 220 points in total.
	f1Officer: { groupMinimums: {}, minTotal: 220 },
	f2Service: {
		groupMinimums: { endurance: 60, upperBody: 30, trunk: 30 },
		minTotal: MEGFELELO_TOTAL_THRESHOLD,
		ratings: { excellent: 330, good: 280 },
	},
	// Reserve assessment: the F2 exercises, scored with the same tables, but without minimum points.
	reserve: { groupMinimums: {} },
} satisfies Record<TrainingId, TrainingRules>;

export const TRAININGS: Readonly<Record<TrainingId, TrainingInfo>> = {
	f1Applicant: { id: 'f1Applicant', rules: rules.f1Applicant, options: F1_OPTIONS },
	f1Officer: { id: 'f1Officer', rules: rules.f1Officer, options: F1_OPTIONS },
	f2Service: { id: 'f2Service', rules: rules.f2Service, options: F2_OPTIONS },
	reserve: { id: 'reserve', rules: rules.reserve, options: F2_OPTIONS },
};

export const ALL_TRAININGS: readonly TrainingInfo[] = Object.values(TRAININGS);

/** Exercises the person may choose from in a group. */
export function availableExercises(training: TrainingInfo, group: ExerciseGroup, sex: Sex, age: number): ExerciseId[] {
	const rule = training.options.find(
		(o) => o.group === group && (o.sex === 'any' || o.sex === sex) && age >= o.ageMin && age <= o.ageMax,
	);
	return rule ? [...rule.exercises] : [];
}

/** Whether a training defines any pass mark at all; without one, results are only scored. */
export const hasPassMark = ({ groupMinimums, minTotal }: TrainingRules): boolean =>
	minTotal !== undefined || Object.keys(groupMinimums).length > 0;
