import { getExercise } from './exercises';
import type { ScoreRow, ScoreTable, Sex } from './types';

/** Rows of a table that apply to the given sex and age, ordered by points descending. */
export function rowsFor(table: ScoreTable, sex: Sex, age: number): ScoreRow[] {
	return table.rows
		.filter((r) => (r.sex === 'any' || r.sex === sex) && age >= r.ageMin && age <= r.ageMax)
		.sort((a, b) => b.points - a.points);
}

/** Results (inclusive; whole reps / seconds) that earn `points`. An open end has no bound. */
export interface ScoreRange {
	points: number;
	min?: number;
	max?: number;
}

/**
 * For every score of a table column, the range of results that earns exactly that score
 * (the same rule as scoreResult), best score first, ending with the 0-point range.
 * Scores no result can earn (a threshold equal to a better one) are left out.
 */
export function rangesFor(rows: readonly ScoreRow[], higherIsBetter: boolean): ScoreRange[] {
	const ranges: ScoreRange[] = [];
	let better: number | undefined; // threshold of the next better score
	for (const row of rows) {
		const range: ScoreRange = higherIsBetter
			? { points: row.points, min: row.value, max: better === undefined ? undefined : better - 1 }
			: { points: row.points, min: better === undefined ? undefined : better + 1, max: row.value };
		if (range.min === undefined || range.max === undefined || range.min <= range.max) ranges.push(range);
		better = row.value;
	}
	if (better !== undefined) {
		const zero: ScoreRange = higherIsBetter ? { points: 0, min: 0, max: better - 1 } : { points: 0, min: better + 1 };
		if (zero.max === undefined || zero.max >= 0) ranges.push(zero);
	}
	return ranges;
}

/**
 * Points earned for a result: the highest score whose threshold is reached.
 * Returns 0 when the result is below the lowest scored value or is 0 (not performed;
 * for timed exercises 0 would otherwise be the best time),
 * and null when no table (or no column for this age/sex) exists.
 */
export function scoreResult(
	table: ScoreTable | undefined,
	sex: Sex,
	age: number,
	value: number,
): number | null {
	if (!table) return null;
	const rows = rowsFor(table, sex, age);
	if (rows.length === 0) return null;
	if (value <= 0) return 0;
	const { higherIsBetter } = getExercise(table.exerciseId);
	const reached = rows.find((r) => (higherIsBetter ? value >= r.value : value <= r.value));
	return reached?.points ?? 0;
}
