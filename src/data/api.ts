import type {
	EvaluateRequest,
	EvaluateResponse,
	Evaluation,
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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(API_URL + path, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!response.ok) {
		const body = (await response.json().catch(() => null)) as { error?: string } | null;
		throw new Error(body?.error ?? `HTTP ${response.status}`);
	}
	return (await response.json()) as T;
}

export const fetchTrainings = (): Promise<TrainingInfo[]> => request<TrainingInfo[]>('/trainings');

export const fetchTableColumn = (exerciseId: ExerciseId, sex: Sex, age: number): Promise<ScoreTableColumn> =>
	request<ScoreTableColumn>(`/tables/${encodeURIComponent(exerciseId)}?sex=${sex}&age=${age}`);

/** Evaluates the sessions on the server; one evaluation per session, in the same order. */
export async function evaluateSessions(profile: Profile, sessions: readonly TestSession[]): Promise<Evaluation[]> {
	const body: EvaluateRequest = { profile, sessions: [...sessions] };
	const { evaluations } = await request<EvaluateResponse>('/evaluate', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	});
	return evaluations;
}
