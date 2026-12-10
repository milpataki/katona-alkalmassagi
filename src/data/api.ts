import type {
	Evaluation,
	EvaluateRequest,
	EvaluateResponse,
	ExerciseId,
	Profile,
	ScoreTableColumn,
	Sex,
	TestSession,
	TrainingInfo,
} from '../domain/types';

/** Base URL of the score API: same origin by default (Vite dev server or server/index.ts). */
const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

const TIMEOUT_MS = 10_000;
const CACHE_PREFIX = 'katona-alkalmassagi:api:';
/** Most cached evaluations kept; the oldest are dropped first. */
const MAX_CACHED_EVALUATIONS = 300;

/** A value from the API, or from the cache (stale) when the API could not be reached. */
export interface Fetched<T> {
	data: T;
	stale: boolean;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(API_URL + path, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!response.ok) {
		const body = (await response.json().catch(() => null)) as { error?: string } | null;
		throw new Error(body?.error ?? `HTTP ${response.status}`);
	}
	return (await response.json()) as T;
}

function readCache<T>(key: string): T | undefined {
	try {
		const text = localStorage.getItem(CACHE_PREFIX + key);
		return text ? (JSON.parse(text) as T) : undefined;
	} catch {
		return undefined;
	}
}

function writeCache(key: string, value: unknown): void {
	try {
		localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value));
	} catch {
		/* storage full or unavailable: the app still works online */
	}
}

/** Calls the API and caches the answer; falls back to the cached answer when the call fails. */
async function cached<T>(key: string, load: () => Promise<T>): Promise<Fetched<T>> {
	try {
		const data = await load();
		writeCache(key, data);
		return { data, stale: false };
	} catch (error) {
		const data = readCache<T>(key);
		if (data === undefined) throw error;
		return { data, stale: true };
	}
}

export const fetchTrainings = (): Promise<Fetched<TrainingInfo[]>> =>
	cached('trainings', () => request<TrainingInfo[]>('/trainings'));

export const fetchTableColumn = (exerciseId: ExerciseId, sex: Sex, age: number): Promise<Fetched<ScoreTableColumn>> =>
	cached(`table:${exerciseId}:${sex}:${age}`, () =>
		request<ScoreTableColumn>(`/tables/${encodeURIComponent(exerciseId)}?sex=${sex}&age=${age}`),
	);

/** Everything an evaluation depends on; the session id is not part of it. */
const evaluationKey = (profile: Profile, session: TestSession): string =>
	JSON.stringify([profile.trainingId, profile.sex, profile.birthDate, session.date, session.results]);

type EvaluationCache = [key: string, evaluation: Evaluation][];

export interface EvaluationResults {
	/** Same order as the sessions; null when offline and not in the cache. */
	evaluations: (Evaluation | null)[];
	stale: boolean;
}

/** Evaluates the sessions on the server; offline, uses the evaluations cached for identical inputs. */
export async function evaluateSessions(profile: Profile, sessions: readonly TestSession[]): Promise<EvaluationResults> {
	const stored = new Map(readCache<EvaluationCache>('evaluations') ?? []);
	const keys = sessions.map((s) => evaluationKey(profile, s));
	try {
		const body: EvaluateRequest = { profile, sessions: [...sessions] };
		const { evaluations } = await request<EvaluateResponse>('/evaluate', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		});
		keys.forEach((key, i) => {
			stored.delete(key); // re-insert as the newest entry
			stored.set(key, evaluations[i]);
		});
		writeCache('evaluations', [...stored].slice(-MAX_CACHED_EVALUATIONS));
		return { evaluations, stale: false };
	} catch (error) {
		if (sessions.length > 0 && keys.every((key) => !stored.has(key))) throw error;
		return { evaluations: keys.map((key) => stored.get(key) ?? null), stale: true };
	}
}
