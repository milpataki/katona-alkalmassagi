import { describe, expect, it } from 'vitest';
import { ageInTestYear, ageOn } from './age';
import { evaluateSession } from './evaluation';
import { TRAININGS } from './trainings';
import type { ExerciseId, Profile, ScoreTable, ScoreTables, TestSession } from './types';

/** Table where `value` reps/seconds give exactly `value` points (or 200-value for times). */
const linear = (exerciseId: ExerciseId, lowerIsBetter = false): ScoreTable => ({
	exerciseId,
	rows: Array.from({ length: 160 }, (_, i) => ({
		sex: 'any' as const,
		ageMin: 0,
		ageMax: 65,
		points: i + 1,
		value: lowerIsBetter ? 2000 - (i + 1) : i + 1,
	})),
});

const tables: ScoreTables = new Map<ExerciseId, ScoreTable>([
	['run3200', linear('run3200', true)],
	['pullUp', linear('pullUp')],
	['pushUp', linear('pushUp')],
	['kneePushUp', linear('kneePushUp')],
	['scapulaRaise', linear('scapulaRaise')],
	['plank', linear('plank')],
]);

const profile = (trainingId: Profile['trainingId']): Profile => ({ trainingId, sex: 'male', birthDate: '2000-05-10' });

const session = (results: TestSession['results']): TestSession => ({ id: 's', date: '2026-06-01', results });

describe('ageOn', () => {
	it('counts completed years, including the birthday itself', () => {
		expect(ageOn('1990-06-15', '2026-06-14')).toBe(35);
		expect(ageOn('1990-06-15', '2026-06-15')).toBe(36);
		expect(ageOn('1990-12-31', '2026-12-06')).toBe(35);
	});
});

describe('ageInTestYear', () => {
	it('uses the age reached in the calendar year of the test', () => {
		expect(ageInTestYear('2000-12-31', '2026-01-01')).toBe(26);
	});
});

describe('evaluateSession', () => {
	it('F2: passes with all minimums and the total', () => {
		const e = evaluateSession(TRAININGS.f2Service, profile('f2Service'), session([
			{ exerciseId: 'run3200', value: 2000 - 100 },
			{ exerciseId: 'pullUp', value: 70 },
			{ exerciseId: 'plank', value: 60 },
		]), tables);
		expect(e.total).toBe(230);
		expect(e.verdict).toBe('fit');
		expect(e.rating).toBe('adequate');
	});

	it('F2: fails when one group is below its minimum even with a high total', () => {
		const e = evaluateSession(TRAININGS.f2Service, profile('f2Service'), session([
			{ exerciseId: 'run3200', value: 2000 - 160 },
			{ exerciseId: 'pullUp', value: 100 },
			{ exerciseId: 'plank', value: 20 },
		]), tables);
		expect(e.total).toBe(280);
		expect(e.verdict).toBe('unfit');
		expect(e.failedGroups).toEqual(['trunk']);
	});

	it('F2: rates excellent from 330 points', () => {
		const e = evaluateSession(TRAININGS.f2Service, profile('f2Service'), session([
			{ exerciseId: 'run3200', value: 2000 - 140 },
			{ exerciseId: 'pullUp', value: 100 },
			{ exerciseId: 'plank', value: 100 },
		]), tables);
		expect(e.rating).toBe('excellent');
	});

	it('F1 officer: only the 220 total counts', () => {
		const tablesWithRun2000 = new Map(tables).set('run2000', linear('run2000', true));
		const e = evaluateSession(TRAININGS.f1Officer, profile('f1Officer'), session([
			{ exerciseId: 'run2000', value: 2000 - 150 },
			{ exerciseId: 'pushUp', value: 50 },
			{ exerciseId: 'scapulaRaise', value: 20 },
		]), tablesWithRun2000);
		expect(e.total).toBe(220);
		expect(e.verdict).toBe('fit');
		expect(e.rating).toBeNull();
	});

	it('reserve: scores the F2 exercises without any minimum', () => {
		const e = evaluateSession(TRAININGS.reserve, profile('reserve'), session([
			{ exerciseId: 'run3200', value: 2000 - 10 },
			{ exerciseId: 'pullUp', value: 5 },
			{ exerciseId: 'plank', value: 0 },
		]), tables);
		expect(e.total).toBe(15);
		expect(e.verdict).toBe('unrated');
		expect(e.failedGroups).toEqual([]);
		expect(e.rating).toBeNull();
	});

	it('reserve: offers the same exercises as F2', () => {
		for (const age of [30, 47, 55]) {
			expect(TRAININGS.reserve.availableExercises('endurance', 'female', age))
				.toEqual(TRAININGS.f2Service.availableExercises('endurance', 'female', age));
		}
	});

	it('is incomplete when an exercise has no score table', () => {
		const e = evaluateSession(TRAININGS.f1Applicant, profile('f1Applicant'), session([
			{ exerciseId: 'run2000', value: 500 },
			{ exerciseId: 'pushUp', value: 50 },
			{ exerciseId: 'scapulaRaise', value: 50 },
		]), tables);
		expect(e.verdict).toBe('incomplete');
		expect(e.missingGroups).toEqual(['endurance']);
	});
});

describe('training exercise options', () => {
	it('F2 endurance depends on age', () => {
		const f2 = TRAININGS.f2Service;
		expect(f2.availableExercises('endurance', 'male', 44)).toEqual(['run3200']);
		expect(f2.availableExercises('endurance', 'male', 47)).toEqual(['run2000']);
		expect(f2.availableExercises('endurance', 'male', 50)).toEqual(['run2000', 'walk1600', 'swim400']);
	});

	it('upper-body options depend on sex', () => {
		expect(TRAININGS.f2Service.availableExercises('upperBody', 'female', 30)).toEqual(['pullUp', 'kneePushUp']);
		expect(TRAININGS.f1Applicant.availableExercises('upperBody', 'male', 30)).toEqual(['pushUp']);
	});
});
