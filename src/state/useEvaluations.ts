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
	| {
			status: 'ready';
			/** Sessions with an evaluation, sorted by date. */
			evaluated: EvaluatedSession[];
			/** Sessions that could not be scored (offline and not cached). */
			pending: number;
			/** Some or all evaluations come from the offline cache. */
			stale: boolean;
	  };

/** Has every saved session evaluated by the API (sessions are sorted by date). */
export function useEvaluations(profile: Profile, sessions: readonly TestSession[]): EvaluationsState {
	const [state, setState] = useState<EvaluationsState>({ status: 'loading' });

	useEffect(() => {
		let cancelled = false;
		evaluateSessions(profile, sessions)
			.then(({ evaluations, stale }) => {
				if (cancelled) return;
				const evaluated = sessions.flatMap((session, i) => {
					const evaluation = evaluations[i];
					return evaluation ? [{ session, evaluation }] : [];
				});
				setState({ status: 'ready', evaluated, pending: sessions.length - evaluated.length, stale });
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
