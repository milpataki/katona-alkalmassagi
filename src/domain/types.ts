export type Sex = 'male' | 'female';

export type ExerciseGroup = 'endurance' | 'upperBody' | 'trunk';

export const EXERCISE_GROUPS: readonly ExerciseGroup[] = ['endurance', 'upperBody', 'trunk'];

export type ExerciseId =
	| 'run3200'
	| 'run2000'
	| 'walk1600'
	| 'swim400'
	| 'pushUp'
	| 'kneePushUp'
	| 'pullUp'
	| 'sitUp'
	| 'scapulaRaise'
	| 'plank';

/** reps: repetitions, seconds: hold duration, time: elapsed time in seconds (lower is better). */
export type Unit = 'reps' | 'seconds' | 'time';

export type TrainingId = 'f1Applicant' | 'f1Officer' | 'f2Service' | 'reserve';

export interface Exercise {
	id: ExerciseId;
	group: ExerciseGroup;
	unit: Unit;
	higherIsBetter: boolean;
	allowedSexes: readonly Sex[];
	/** CSV file name in server/data; absent when no official score table is available. */
	dataFile?: string;
}

/** One cell of an official score table: reaching `value` earns `points`. */
export interface ScoreRow {
	sex: Sex | 'any';
	ageMin: number;
	ageMax: number;
	points: number;
	value: number;
}

export interface ScoreTable {
	exerciseId: ExerciseId;
	rows: readonly ScoreRow[];
}

export type ScoreTables = ReadonlyMap<ExerciseId, ScoreTable>;

export interface Profile {
	trainingId: TrainingId;
	sex: Sex;
	/** ISO date (yyyy-mm-dd). */
	birthDate: string;
}

export interface ExerciseResult {
	exerciseId: ExerciseId;
	/** Reps or seconds, depending on the exercise unit. */
	value: number;
}

export interface TestSession {
	id: string;
	/** ISO date (yyyy-mm-dd). */
	date: string;
	results: ExerciseResult[];
}

/* ---- API contract (server/app.ts) ---- */

export interface TrainingRules {
	/** Minimum points per exercise group. */
	groupMinimums: Partial<Record<ExerciseGroup, number>>;
	/** Minimum total of all groups. */
	minTotal?: number;
	/** Rating thresholds (HVKF 10. § (5)); only for trainings that are rated. */
	ratings?: { excellent: number; good: number };
}

/** Exercises a person may choose from in a group, for a sex and an age range (inclusive). */
export interface ExerciseOptionRule {
	group: ExerciseGroup;
	sex: Sex | 'any';
	ageMin: number;
	ageMax: number;
	/** One item means a fixed exercise. */
	exercises: ExerciseId[];
}

/** GET /api/trainings: one entry per training. */
export interface TrainingInfo {
	id: TrainingId;
	rules: TrainingRules;
	options: ExerciseOptionRule[];
}

/** Results (inclusive; whole reps / seconds) that earn `points`. An open end has no bound. */
export interface ScoreRange {
	points: number;
	min?: number;
	max?: number;
}

/** GET /api/tables/:exerciseId?sex=&age=: one column of a score table. */
export interface ScoreTableColumn {
	exerciseId: ExerciseId;
	/** Whether the exercise has an official table at all. */
	hasTable: boolean;
	/** Age group of the column; null when the table has no column for this sex and age. */
	ageGroup: { min: number; max: number } | null;
	/** Best score first, ending with the 0-point range. */
	ranges: ScoreRange[];
}

/** POST /api/evaluate */
export interface EvaluateRequest {
	profile: Profile;
	sessions: TestSession[];
}

/** One evaluation per requested session, in the same order. */
export interface EvaluateResponse {
	evaluations: Evaluation[];
}

/** unrated: the assessment has no minimum points, so there is no pass/fail. */
export type Verdict = 'fit' | 'unfit' | 'incomplete' | 'unrated';

export type Rating = 'excellent' | 'good' | 'adequate' | null;

export interface ScoredResult extends ExerciseResult {
	group: ExerciseGroup;
	/** null when no score table covers this exercise/age. */
	points: number | null;
}

export interface Evaluation {
	age: number;
	scored: ScoredResult[];
	groupPoints: Partial<Record<ExerciseGroup, number | null>>;
	total: number;
	verdict: Verdict;
	rating: Rating;
	/** Groups that failed their minimum. */
	failedGroups: ExerciseGroup[];
	missingGroups: ExerciseGroup[];
}
