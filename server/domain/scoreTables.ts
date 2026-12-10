import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_EXERCISES } from '../../src/domain/exercises.ts';
import type { ExerciseId, ScoreTable, ScoreTables } from '../../src/domain/types.ts';
import { parseCsv, toScoreRows } from './csv.ts';

/** server/data, where `npm run data:parse` writes the CSVs (resolved lazily: Vite's config loader has no import.meta.url). */
const defaultDataDir = (): string => fileURLToPath(new URL('../data/', import.meta.url));

/** Reads every score table CSV referenced by the exercise catalogue (once, at server start). */
export function loadScoreTables(dataDir: string = defaultDataDir()): ScoreTables {
	const entries = ALL_EXERCISES.filter((e) => e.dataFile).map((exercise): [ExerciseId, ScoreTable] => {
		const text = readFileSync(join(dataDir, exercise.dataFile!), 'utf8');
		return [exercise.id, { exerciseId: exercise.id, rows: toScoreRows(parseCsv(text)) }];
	});
	return new Map(entries);
}
