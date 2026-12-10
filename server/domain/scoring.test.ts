import { describe, expect, it } from 'vitest';
import type { ScoreTable } from '../../src/domain/types.ts';
import { rangesFor, rowsFor, scoreResult } from './scoring.ts';

const pushUps: ScoreTable = {
	exerciseId: 'pushUp',
	rows: [
		{ sex: 'any', ageMin: 0, ageMax: 24, points: 100, value: 60 },
		{ sex: 'any', ageMin: 0, ageMax: 24, points: 99, value: 59 },
		// 98 points missing (empty cell in the official table)
		{ sex: 'any', ageMin: 0, ageMax: 24, points: 97, value: 55 },
		{ sex: 'any', ageMin: 0, ageMax: 24, points: 30, value: 17 },
		{ sex: 'any', ageMin: 25, ageMax: 29, points: 100, value: 58 },
	],
};

const run: ScoreTable = {
	exerciseId: 'run3200',
	rows: [
		{ sex: 'male', ageMin: 0, ageMax: 24, points: 160, value: 810 },
		{ sex: 'male', ageMin: 0, ageMax: 24, points: 60, value: 1172 },
		{ sex: 'female', ageMin: 0, ageMax: 24, points: 160, value: 920 },
	],
};

describe('scoreResult (higher is better)', () => {
	it('scores an exact match', () => expect(scoreResult(pushUps, 'male', 20, 59)).toBe(99));
	it('rounds down between values and skips empty cells', () => expect(scoreResult(pushUps, 'male', 20, 57)).toBe(97));
	it('caps at the best score', () => expect(scoreResult(pushUps, 'male', 20, 80)).toBe(100));
	it('returns 0 below the lowest value', () => expect(scoreResult(pushUps, 'male', 20, 10)).toBe(0));
	it('scores 0 for zero reps', () => expect(scoreResult(pushUps, 'male', 20, 0)).toBe(0));
	it('uses the age group column', () => expect(scoreResult(pushUps, 'male', 26, 58)).toBe(100));
	it('returns null without a table', () => expect(scoreResult(undefined, 'male', 20, 10)).toBeNull());
	it('returns null when the age is not covered', () => expect(scoreResult(pushUps, 'male', 70, 50)).toBeNull());
});

describe('scoreResult (lower is better)', () => {
	it('scores a fast time', () => expect(scoreResult(run, 'male', 22, 800)).toBe(160));
	it('rounds to the next slower threshold', () => expect(scoreResult(run, 'male', 22, 1000)).toBe(60));
	it('returns 0 when too slow', () => expect(scoreResult(run, 'male', 22, 1300)).toBe(0));
	it('scores 0 for a zero time (not performed)', () => expect(scoreResult(run, 'male', 22, 0)).toBe(0));
	it('uses sex-specific rows', () => expect(scoreResult(run, 'female', 22, 900)).toBe(160));
});

describe('rangesFor', () => {
	it('gives the reps range of each score (higher is better)', () =>
		expect(rangesFor(rowsFor(pushUps, 'male', 20), true)).toEqual([
			{ points: 100, min: 60, max: undefined },
			{ points: 99, min: 59, max: 59 },
			{ points: 97, min: 55, max: 58 },
			{ points: 30, min: 17, max: 54 },
			{ points: 0, min: 0, max: 16 },
		]));
	it('gives the time range of each score (lower is better)', () =>
		expect(rangesFor(rowsFor(run, 'male', 20), false)).toEqual([
			{ points: 160, min: undefined, max: 810 },
			{ points: 60, min: 811, max: 1172 },
			{ points: 0, min: 1173 },
		]));
	it('leaves out scores no result can earn', () =>
		expect(
			rangesFor(
				[
					{ sex: 'any', ageMin: 0, ageMax: 99, points: 2, value: 5 },
					{ sex: 'any', ageMin: 0, ageMax: 99, points: 1, value: 5 },
				],
				true,
			).map((r) => r.points),
		).toEqual([2, 0]));
	it('agrees with scoreResult', () => {
		const ranges = rangesFor(rowsFor(pushUps, 'male', 20), true);
		for (let v = 0; v <= 70; v++) {
			const r = ranges.find((x) => (x.min ?? -Infinity) <= v && v <= (x.max ?? Infinity));
			expect(r?.points).toBe(scoreResult(pushUps, 'male', 20, v));
		}
	});
});
