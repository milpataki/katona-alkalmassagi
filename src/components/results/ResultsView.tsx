import { useMemo, useState } from 'preact/hooks';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import Col from 'react-bootstrap/Col';
import Row from 'react-bootstrap/Row';
import { ageInTestYear, ageOn, todayIso } from '../../domain/age';
import { TRAININGS } from '../../domain/trainings';
import type { ExerciseId, ExerciseResult, Profile, TestSession } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import { useAppState } from '../../state/AppStateContext';
import { useEvaluations } from '../../state/useEvaluations';
import { ScoreTablesView } from '../tables/ScoreTablesView';
import { EditSessionModal } from './EditSessionModal';
import { EvaluationSummary } from './EvaluationSummary';
import { ResultsChart } from './ResultsChart';
import { SessionList } from './SessionList';

interface ResultsViewProps {
	profile: Profile;
	onNewTest(): void;
	/** Whether the score tables panel (opened from the app menu) is visible. */
	showTables: boolean;
	onHideTables(): void;
}

export function ResultsView({ profile, onNewTest, showTables, onHideTables }: ResultsViewProps) {
	const { t, formatDate } = useI18n();
	const { sessions, updateSession, deleteSession } = useAppState();
	const evaluated = useEvaluations(profile, sessions);
	const [editing, setEditing] = useState<TestSession | null>(null);

	const training = TRAININGS[profile.trainingId];
	const latest = evaluated.at(-1);
	// Scoring age (HVKF: age reached in the test year) – used for the score tables.
	const scoringAge = ageInTestYear(profile.birthDate, latest?.session.date ?? todayIso());
	const currentAge = ageOn(profile.birthDate, todayIso());

	const latestResults = useMemo(() => {
		const map = new Map<ExerciseId, ExerciseResult>();
		for (const { session } of evaluated) for (const r of session.results) map.set(r.exerciseId, r);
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

			{!latest ? (
				<Card body className="text-center text-body-secondary py-5">{t('results.empty')}</Card>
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
							<EvaluationSummary latest={latest} training={training} />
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
				show={showTables}
				onHide={onHideTables}
				profile={profile}
				age={scoringAge}
				latestResults={latestResults}
			/>
		</>
	);
}
