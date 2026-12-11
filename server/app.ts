import express, { type NextFunction, type Request, type Response } from 'express';
import { getExercise, isExerciseId } from '../src/domain/exercises.ts';
import type { EvaluateResponse, ScoreTableColumn, ScoreTables } from '../src/domain/types.ts';
import { isProfile, isTestSession } from '../src/domain/validation.ts';
import { evaluateSession } from './domain/evaluation.ts';
import { rangesFor, rowsFor } from './domain/scoring.ts';
import { ALL_TRAININGS, TRAININGS } from './domain/trainings.ts';

/** Most sessions one evaluate request may carry. */
export const MAX_SESSIONS = 500;

export interface ApiOptions {
	tables: ScoreTables;
	/** Origin allowed to call the API from another site (CORS); unset: same origin only. */
	corsOrigin?: string;
}

const badRequest = (res: Response, message: string) => res.status(400).json({ error: message });

/**
 * The score API, to be mounted at /api:
 *   GET  /trainings                          rules and exercise options of every training
 *   GET  /tables/:exerciseId?sex=&age=       one column of a score table, as result ranges
 *   POST /evaluate { profile, sessions }     points, total, verdict and rating per session
 */
export function createApi({ tables, corsOrigin }: ApiOptions): express.Express {
	const api = express();
	api.disable('x-powered-by');
	api.use(express.json({ limit: '200kb' }));

	if (corsOrigin) {
		api.use((req, res, next) => {
			res.setHeader('Access-Control-Allow-Origin', corsOrigin);
			res.setHeader('Vary', 'Origin');
			if (req.method === 'OPTIONS') {
				res.setHeader('Access-Control-Allow-Methods', 'GET, POST');
				res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
				res.setHeader('Access-Control-Max-Age', '86400');
				res.sendStatus(204);
				return;
			}
			next();
		});
	}

	api.get('/trainings', (_req, res) => {
		res.set('Cache-Control', 'public, max-age=3600').json(ALL_TRAININGS);
	});

	api.get('/tables/:exerciseId', (req, res) => {
		const { exerciseId } = req.params;
		const { sex } = req.query;
		const age = Number(req.query.age);
		if (!isExerciseId(exerciseId)) return void res.status(404).json({ error: `Unknown exercise: ${exerciseId}` });
		if (sex !== 'male' && sex !== 'female') return void badRequest(res, 'sex must be "male" or "female"');
		if (!Number.isInteger(age) || age < 0 || age > 150) return void badRequest(res, 'age must be a whole number 0–150');

		const table = tables.get(exerciseId);
		const rows = table ? rowsFor(table, sex, age) : [];
		const column: ScoreTableColumn = {
			exerciseId,
			hasTable: table !== undefined,
			ageGroup: rows.length ? { min: rows[0].ageMin, max: rows[0].ageMax } : null,
			ranges: rangesFor(rows, getExercise(exerciseId).higherIsBetter),
		};
		res.set('Cache-Control', 'public, max-age=3600').json(column);
	});

	api.post('/evaluate', (req, res) => {
		const { profile, sessions } = (req.body ?? {}) as Record<string, unknown>;
		if (!isProfile(profile)) return void badRequest(res, 'Invalid profile');
		if (!Array.isArray(sessions) || !sessions.every(isTestSession)) return void badRequest(res, 'Invalid sessions');
		if (sessions.length > MAX_SESSIONS) return void badRequest(res, `At most ${MAX_SESSIONS} sessions per request`);

		const training = TRAININGS[profile.trainingId];
		const body: EvaluateResponse = {
			evaluations: sessions.map((session) => evaluateSession(training, profile, session, tables)),
		};
		res.set('Cache-Control', 'no-store').json(body);
	});

	api.use((_req, res) => {
		res.status(404).json({ error: 'Not found' });
	});

	// Malformed JSON and other errors: JSON instead of Express's HTML page.
	api.use((error: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
		const status = error.status && error.status >= 400 && error.status < 500 ? error.status : 500;
		if (status === 500) console.error(error);
		res.status(status).json({ error: status === 500 ? 'Internal error' : error.message });
	});

	return api;
}
