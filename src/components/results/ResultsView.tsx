import { useMemo, useState } from 'preact/hooks';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import Col from 'react-bootstrap/Col';
import Row from 'react-bootstrap/Row';
import Spinner from 'react-bootstrap/Spinner';
import { ageInTestYear, ageOn, todayIso } from '../../domain/age';
import type { ExerciseId, Profile, ScoredResult, TestSession } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import { useAppState } from '../../state/AppStateContext';
import { useTrainings } from '../../state/TrainingsContext';
import { useEvaluations, type EvaluatedSession } from '../../state/useEvaluations';
import { ScoreTablesView } from '../tables/ScoreTablesView';
import { EditSessionModal } from './EditSessionModal';
import { EvaluationSummary } from './EvaluationSummary';
import { ResultsChart } from './ResultsChart';
import { SessionList } from './SessionList';

interface ResultsViewProps {
	profile: Profile;
	onNewTest(): void;
}

const NO_SESSIONS: EvaluatedSession[] = [];

export function ResultsView({ profile, onNewTest }: ResultsViewProps) {
	const { t, formatDate } = useI18n();
	const { sessions, updateSession, deleteSession } = useAppState();
	const { trainings, offline } = useTrainings();
	const evaluations = useEvaluations(profile, sessions);
	const evaluated = evaluations.status === 'ready' ? evaluations.evaluated : NO_SESSIONS;
	const [editing, setEditing] = useState<TestSession | null>(null);
	const [tableFor, setTableFor] = useState<ExerciseId | null>(null);

	const training = trainings[profile.trainingId];
	const latest = evaluated.at(-1);
	// Scoring age (HVKF: age reached in the test year) – used for the score tables.
	const scoringAge = ageInTestYear(profile.birthDate, latest?.session.date ?? todayIso());
	const currentAge = ageOn(profile.birthDate, todayIso());

	/** Latest scored result per exercise, highlighted in its score table. */
	const latestResults = useMemo(() => {
		const map = new Map<ExerciseId, ScoredResult>();
		for (const { evaluation } of evaluated) for (const r of evaluation.scored) map.set(r.exerciseId, r);
		return map;
	}, [evaluated]);

	const confirmDelete = (session: TestSession) => {
		if (window.confirm(t('sessions.deleteConfirm', { date: formatDate(session.date) }))) deleteSession(session.id);
	};

	return (
		<>
			<div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
				<div>
					<div className="d-flex flex-wrap align-items-center gap-2">
						<span className="fw-semibold text-primary-emphasis">{t(`training.${training.id}`)}</span>
						<small className="text-body-secondary">
							{t(`sex.${profile.sex}`)} · {t('results.age', { age: currentAge })}
						</small>
					</div>
					<h2 className="h4 mb-1">{t('results.title')}</h2>
				</div>
				<Button variant="primary" onClick={onNewTest}>{t('results.newTest')}</Button>
			</div>

			{evaluations.status === 'ready' && evaluations.stale && !offline && (
				<Alert variant="warning" className="py-2 small">{t('common.offline')}</Alert>
			)}
			{evaluations.status === 'ready' && evaluations.pending > 0 && (
				<Alert variant="info" className="py-2 small">{t('results.pending', { count: evaluations.pending })}</Alert>
			)}

			{evaluations.status === 'loading' ? (
				<div className="d-flex align-items-center gap-2 py-5 justify-content-center" role="status">
					<Spinner animation="border" size="sm" /> {t('results.evaluating')}
				</div>
			) : evaluations.status === 'error' ? (
				<Alert variant="danger">{t('results.evaluateError', { message: evaluations.message })}</Alert>
			) : !latest ? (
				evaluations.pending === 0 && <Card body className="text-center text-body-secondary py-5">{t('results.empty')}</Card>
			) : (
				<>
					<Row className="g-3 mb-3">
						<Col lg={8}>
							<Card className="h-100">
								<Card.Header>{t('chart.title')}</Card.Header>
								<Card.Body>
									<ResultsChart evaluated={evaluated} threshold={training.rules.minTotal} />
								</Card.Body>
							</Card>
						</Col>
						<Col lg={4}>
							<EvaluationSummary latest={latest} training={training} onShowTable={setTableFor} />
						</Col>
					</Row>
					<Card>
						<Card.Header>{t('sessions.title')}</Card.Header>
						<SessionList evaluated={evaluated} onEdit={setEditing} onDelete={confirmDelete} />
					</Card>
				</>
			)}

			{editing && (
				<EditSessionModal
					session={editing}
					profile={profile}
					onClose={() => setEditing(null)}
					onSave={(session) => {
						updateSession(session);
						setEditing(null);
					}}
				/>
			)}

			<ScoreTablesView
				exerciseId={tableFor}
				onHide={() => setTableFor(null)}
				profile={profile}
				age={scoringAge}
				latestResults={latestResults}
			/>
		</>
	);
}
