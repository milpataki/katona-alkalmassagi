import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_EXERCISES } from '../../src/domain/exercises.ts';
import type { ExerciseId, ScoreTable } from '../../src/domain/types.ts';
import { parseCsv, toScoreRows } from './csv.ts';
import { scoreResult } from './scoring.ts';

/** Checks the generated CSVs in server/data against values read from the regulation. */
const load = (id: ExerciseId): ScoreTable => ({
	exerciseId: id,
	rows: toScoreRows(parseCsv(readFileSync(new URL(`../data/${id}.csv`, import.meta.url), 'utf8'))),
});

const time = (m: number, s: number) => m * 60 + s;

describe('generated score tables', () => {
	it('every catalogue exercise has a valid CSV', () => {
		for (const exercise of ALL_EXERCISES) {
			expect(exercise.dataFile, exercise.id).toBeDefined();
			expect(load(exercise.id).rows.length, exercise.id).toBeGreaterThan(0);
		}
	});

	it('2000 m run (3.3 / 3.4)', () => {
		const run = load('run2000');
		expect(scoreResult(run, 'male', 22, time(8, 26))).toBe(160);
		expect(scoreResult(run, 'male', 22, time(12, 12))).toBe(60);
		expect(scoreResult(run, 'male', 22, time(12, 13))).toBe(0);
		expect(scoreResult(run, 'female', 62, time(13, 0))).toBe(160);
		expect(scoreResult(run, 'female', 62, time(18, 7))).toBe(60);
	});

	it('1600 m walk and 400 m swim', () => {
		expect(scoreResult(load('walk1600'), 'male', 52, time(11, 16))).toBe(160);
		expect(scoreResult(load('walk1600'), 'male', 30, time(15, 46))).toBe(60);
		expect(scoreResult(load('swim400'), 'female', 61, time(13, 2))).toBe(60);
	});
});
