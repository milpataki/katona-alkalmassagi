import { ALL_EXERCISES } from '../domain/exercises';
import type { ExerciseId, ScoreTable, ScoreTables } from '../domain/types';
import { parseCsv, toScoreRows } from './csv';

const DATA_BASE_URL = `${import.meta.env.BASE_URL}data/`;

/** Loads every score table CSV referenced by the exercise catalogue. */
export async function loadScoreTables(fetchFn: typeof fetch = fetch): Promise<ScoreTables> {
	const entries = await Promise.all(
		ALL_EXERCISES.filter((e) => e.dataFile).map(async (exercise): Promise<[ExerciseId, ScoreTable]> => {
			const response = await fetchFn(DATA_BASE_URL + exercise.dataFile);
			if (!response.ok) throw new Error(`Failed to load ${exercise.dataFile}: HTTP ${response.status}`);
			const rows = toScoreRows(parseCsv(await response.text()));
			return [exercise.id, { exerciseId: exercise.id, rows }];
		}),
	);
	return new Map(entries);
}
