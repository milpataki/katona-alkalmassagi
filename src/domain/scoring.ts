import { getExercise } from './exercises';
import type { ScoreRow, ScoreTable, Sex } from './types';

/** Rows of a table that apply to the given sex and age, ordered by points descending. */
export function rowsFor(table: ScoreTable, sex: Sex, age: number): ScoreRow[] {
	return table.rows
		.filter((r) => (r.sex === 'any' || r.sex === sex) && age >= r.ageMin && age <= r.ageMax)
		.sort((a, b) => b.points - a.points);
}

/**
 * Points earned for a result: the highest score whose threshold is reached.
 * Returns 0 when the result is below the lowest scored value,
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
	const { higherIsBetter } = getExercise(table.exerciseId);
	const reached = rows.find((r) => (higherIsBetter ? value >= r.value : value <= r.value));
	return reached?.points ?? 0;
}
