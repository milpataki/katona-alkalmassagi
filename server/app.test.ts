import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { EvaluateResponse, ScoreTableColumn, TrainingInfo } from '../src/domain/types.ts';
import { createApi } from './app.ts';
import { loadScoreTables } from './domain/scoreTables.ts';

let server: Server;
let base: string;

beforeAll(async () => {
	const api = createApi({ tables: loadScoreTables(), corsOrigin: 'https://app.example' });
	server = api.listen(0);
	await new Promise<void>((resolve) => server.once('listening', resolve));
	base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

const post = (path: string, body: unknown) =>
	fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Reference case (male 30–34): 3200 m 16:00 → 138, 12 pull-ups → 70, 60 sit-ups → 78. */
const profile = { trainingId: 'f2Service', sex: 'male', birthDate: '1996-03-15' };
const session = {
	id: 's1',
	date: '2026-06-01',
	results: [
		{ exerciseId: 'run3200', value: 960 },
		{ exerciseId: 'pullUp', value: 12 },
		{ exerciseId: 'sitUp', value: 60 },
	],
};

describe('GET /trainings', () => {
	it('lists every training with its rules and options', async () => {
		const res = await fetch(`${base}/trainings`);
		expect(res.status).toBe(200);
		const trainings = (await res.json()) as TrainingInfo[];
		expect(trainings.map((t) => t.id)).toEqual(['f1Applicant', 'f1Officer', 'f2Service', 'reserve']);
		const f2 = trainings.find((t) => t.id === 'f2Service')!;
		expect(f2.rules).toEqual({
			groupMinimums: { endurance: 60, upperBody: 30, trunk: 30 },
			minTotal: 220,
			ratings: { excellent: 330, good: 280 },
		});
		expect(f2.options).toContainEqual({ group: 'endurance', sex: 'any', ageMin: 45, ageMax: 49, exercises: ['run2000'] });
	});
});

describe('GET /tables/:exerciseId', () => {
	it('returns one column as result ranges', async () => {
		const res = await fetch(`${base}/tables/pullUp?sex=male&age=30`);
		expect(res.status).toBe(200);
		const column = (await res.json()) as ScoreTableColumn;
		expect(column.hasTable).toBe(true);
		expect(column.ageGroup).toEqual({ min: 30, max: 34 });
		expect(column.ranges).toContainEqual({ points: 70, min: 12, max: 12 });
		expect(column.ranges.at(-1)).toEqual({ points: 0, min: 0, max: 6 });
	});

	it('validates its parameters', async () => {
		expect((await fetch(`${base}/tables/nope?sex=male&age=30`)).status).toBe(404);
		expect((await fetch(`${base}/tables/pullUp?sex=x&age=30`)).status).toBe(400);
		expect((await fetch(`${base}/tables/pullUp?sex=male&age=abc`)).status).toBe(400);
	});

	it('reports when no column covers the age', async () => {
		// The tables end at 65.
		const column = (await (await fetch(`${base}/tables/pullUp?sex=male&age=80`)).json()) as ScoreTableColumn;
		expect(column).toMatchObject({ hasTable: true, ageGroup: null, ranges: [] });
	});
});

describe('POST /evaluate', () => {
	it('scores each session', async () => {
		const res = await post('/evaluate', { profile, sessions: [session, { ...session, id: 's2', results: [{ exerciseId: 'pullUp', value: 6 }] }] });
		expect(res.status).toBe(200);
		const { evaluations } = (await res.json()) as EvaluateResponse;
		expect(evaluations).toHaveLength(2);
		expect(evaluations[0]).toMatchObject({ age: 30, total: 286, verdict: 'fit', rating: 'good', groupPoints: { endurance: 138, upperBody: 70, trunk: 78 } });
		expect(evaluations[1]).toMatchObject({ total: 0, verdict: 'unfit', failedGroups: ['upperBody'] });
	});

	it('rejects invalid input', async () => {
		expect((await post('/evaluate', { profile: { ...profile, trainingId: 'x' }, sessions: [] })).status).toBe(400);
		expect((await post('/evaluate', { profile, sessions: [{ ...session, date: 'bad' }] })).status).toBe(400);
		expect((await post('/evaluate', { profile, sessions: Array(501).fill(session) })).status).toBe(400);
		const malformed = await fetch(`${base}/evaluate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
		expect(malformed.status).toBe(400);
		expect(await malformed.json()).toHaveProperty('error');
	});
});

describe('CORS', () => {
	it('allows the configured origin', async () => {
		const res = await fetch(`${base}/evaluate`, { method: 'OPTIONS' });
		expect(res.status).toBe(204);
		expect(res.headers.get('access-control-allow-origin')).toBe('https://app.example');
	});
});
