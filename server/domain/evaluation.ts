import { ageInTestYear } from '../../src/domain/age.ts';
import { getExercise } from '../../src/domain/exercises.ts';
import {
	EXERCISE_GROUPS,
	type Evaluation,
	type ExerciseGroup,
	type Profile,
	type Rating,
	type ScoredResult,
	type ScoreTables,
	type TestSession,
	type TrainingInfo,
	type Verdict,
} from '../../src/domain/types.ts';
import { scoreResult } from './scoring.ts';
import { hasPassMark } from './trainings.ts';

export function scoreSession(profile: Profile, session: TestSession, tables: ScoreTables): ScoredResult[] {
	const age = ageInTestYear(profile.birthDate, session.date);
	return session.results.map((r) => ({
		...r,
		group: getExercise(r.exerciseId).group,
		points: scoreResult(tables.get(r.exerciseId), profile.sex, age, r.value),
	}));
}

export function evaluateSession(
	training: TrainingInfo,
	profile: Profile,
	session: TestSession,
	tables: ScoreTables,
): Evaluation {
	const { rules } = training;
	const age = ageInTestYear(profile.birthDate, session.date);
	const scored = scoreSession(profile, session, tables);

	const groupPoints: Evaluation['groupPoints'] = {};
	const failedGroups: ExerciseGroup[] = [];
	const missingGroups: ExerciseGroup[] = [];

	for (const group of EXERCISE_GROUPS) {
		const result = scored.find((s) => s.group === group);
		const points = result ? result.points : null;
		groupPoints[group] = points;
		if (points === null) {
			missingGroups.push(group);
			continue;
		}
		const min = rules.groupMinimums[group];
		if (min !== undefined && points < min) failedGroups.push(group);
	}

	const total = scored.reduce((sum, s) => sum + (s.points ?? 0), 0);

	let verdict: Verdict;
	if (failedGroups.length > 0) verdict = 'unfit';
	else if (missingGroups.length > 0) verdict = 'incomplete';
	else if (!hasPassMark(rules)) verdict = 'unrated';
	else verdict = rules.minTotal === undefined || total >= rules.minTotal ? 'fit' : 'unfit';

	let rating: Rating = null;
	if (verdict === 'fit' && rules.ratings) {
		if (total >= rules.ratings.excellent) rating = 'excellent';
		else if (total >= rules.ratings.good) rating = 'good';
		else rating = 'adequate';
	}

	return { age, scored, groupPoints, total, verdict, rating, failedGroups, missingGroups };
}
