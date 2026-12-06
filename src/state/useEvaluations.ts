import { useMemo } from 'preact/hooks';
import { evaluateSession } from '../domain/evaluation';
import { TRAININGS } from '../domain/trainings';
import type { Evaluation, Profile, TestSession } from '../domain/types';
import { useScoreTables } from './ScoreTablesContext';

export interface EvaluatedSession {
	session: TestSession;
	evaluation: Evaluation;
}

/** Evaluates every saved session against the current profile (sessions are sorted by date). */
export function useEvaluations(profile: Profile, sessions: readonly TestSession[]): EvaluatedSession[] {
	const tables = useScoreTables();
	return useMemo(() => {
		const training = TRAININGS[profile.trainingId];
		return sessions.map((session) => ({ session, evaluation: evaluateSession(training, profile, session, tables) }));
	}, [profile, sessions, tables]);
}
