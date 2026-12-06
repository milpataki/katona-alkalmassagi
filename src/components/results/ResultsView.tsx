import { useMemo, useState } from 'preact/hooks';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import Col from 'react-bootstrap/Col';
import Row from 'react-bootstrap/Row';
import { ageInTestYear, todayIso } from '../../domain/age';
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
	onEditProfile(): void;
}

export function ResultsView({ profile, onNewTest, onEditProfile }: ResultsViewProps) {
	const { t, formatDate } = useI18n();
	const { sessions, updateSession, deleteSession } = useAppState();
	const evaluated = useEvaluations(profile, sessions);
	const [editing, setEditing] = useState<TestSession | null>(null);
	const [showTables, setShowTables] = useState(false);

	const training = TRAININGS[profile.trainingId];
	const latest = evaluated.at(-1);
	const age = ageInTestYear(profile.birthDate, latest?.session.date ?? todayIso());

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
					<h2 className="h4 mb-1">{t('results.title')}</h2>
					<div className="d-flex flex-wrap align-items-center gap-2">
						<Button
							size="sm"
							variant="outline-primary"
							onClick={() => setShowTables(true)}
							title={t('results.showTables')}
						>
							{t(`training.${training.id}`)} <span aria-hidden="true">▸</span>
							<span className="visually-hidden"> – {t('results.showTables')}</span>
						</Button>
						<small className="text-body-secondary">
							{t(`sex.${profile.sex}`)} · {t('results.age', { age })}
						</small>
					</div>
				</div>
				<div className="d-flex gap-2">
					<Button variant="outline-secondary" onClick={onEditProfile}>{t('results.editProfile')}</Button>
					<Button variant="primary" onClick={onNewTest}>{t('results.newTest')}</Button>
				</div>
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
				onHide={() => setShowTables(false)}
				profile={profile}
				age={age}
				latestResults={latestResults}
			/>
		</>
	);
}
