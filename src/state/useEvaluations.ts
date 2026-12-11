import { useEffect, useState } from 'preact/hooks';
import { evaluateSessions } from '../data/api';
import type { Evaluation, Profile, TestSession } from '../domain/types';

export interface EvaluatedSession {
	session: TestSession;
	evaluation: Evaluation;
}

export type EvaluationsState =
	| { status: 'loading' }
	| { status: 'error'; message: string }
	/** Every session with its evaluation, sorted by date. */
	| { status: 'ready'; evaluated: EvaluatedSession[] };

/** Has every saved session evaluated by the API (sessions are sorted by date). */
export function useEvaluations(profile: Profile, sessions: readonly TestSession[]): EvaluationsState {
	const [state, setState] = useState<EvaluationsState>({ status: 'loading' });

	useEffect(() => {
		let cancelled = false;
		evaluateSessions(profile, sessions)
			.then((evaluations) => {
				if (!cancelled) setState({ status: 'ready', evaluated: sessions.map((session, i) => ({ session, evaluation: evaluations[i] })) });
			})
			.catch((error: unknown) => {
				if (!cancelled) setState({ status: 'error', message: error instanceof Error ? error.message : String(error) });
			});
		return () => {
			cancelled = true;
		};
	}, [profile, sessions]);

	return state;
}
