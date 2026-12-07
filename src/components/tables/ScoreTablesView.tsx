import Alert from 'react-bootstrap/Alert';
import Offcanvas from 'react-bootstrap/Offcanvas';
import Table from 'react-bootstrap/Table';
import { getExercise } from '../../domain/exercises';
import { rowsFor, scoreResult } from '../../domain/scoring';
import { TRAININGS } from '../../domain/trainings';
import { EXERCISE_GROUPS, type ExerciseId, type ExerciseResult, type Profile } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import { useScoreTables } from '../../state/ScoreTablesContext';
import { formatAgeGroup, formatResult } from '../common/format';

interface ScoreTablesViewProps {
	show: boolean;
	onHide(): void;
	profile: Profile;
	age: number;
	/** Latest result per exercise, highlighted in its table. */
	latestResults: ReadonlyMap<ExerciseId, ExerciseResult>;
}

/** Score tables of the chosen training, narrowed to the user's sex and age group. */
export function ScoreTablesView({ show, onHide, profile, age, latestResults }: ScoreTablesViewProps) {
	const { t } = useI18n();
	const tables = useScoreTables();
	const training = TRAININGS[profile.trainingId];

	const exerciseIds = [...new Set(EXERCISE_GROUPS.flatMap((g) => training.availableExercises(g, profile.sex, age)))];
	const firstRows = exerciseIds.map((id) => tables.get(id)).flatMap((tbl) => (tbl ? rowsFor(tbl, profile.sex, age) : []));
	const ageGroup = firstRows.length ? formatAgeGroup(firstRows[0].ageMin, firstRows[0].ageMax) : '–';

	return (
		<Offcanvas show={show} onHide={onHide} placement="end" style={{ width: 'min(100vw, 30rem)' }}>
			<Offcanvas.Header closeButton closeLabel={t('common.close')}>
				<div>
					<Offcanvas.Title as="h2" className="h5">{t('tables.title')}</Offcanvas.Title>
					<small className="text-body-secondary">
						{t('tables.subtitle', {
							training: t(`training.${training.id}`),
							sex: t(`sex.${profile.sex}`),
							age,
							ageGroup,
						})}
					</small>
				</div>
			</Offcanvas.Header>
			<Offcanvas.Body>
				{EXERCISE_GROUPS.map((group) => (
					<section key={group} className="mb-4">
						<h3 className="h6 text-uppercase text-body-secondary border-bottom pb-1">{t(`group.${group}`)}</h3>
						{training.availableExercises(group, profile.sex, age).map((id) => (
							<ExerciseTable key={id} exerciseId={id} profile={profile} age={age} latest={latestResults.get(id)} />
						))}
					</section>
				))}
			</Offcanvas.Body>
		</Offcanvas>
	);
}

interface ExerciseTableProps {
	exerciseId: ExerciseId;
	profile: Profile;
	age: number;
	latest?: ExerciseResult;
}

function ExerciseTable({ exerciseId, profile, age, latest }: ExerciseTableProps) {
	const { t } = useI18n();
	const tables = useScoreTables();
	const exercise = getExercise(exerciseId);
	const table = tables.get(exerciseId);
	const rows = table ? rowsFor(table, profile.sex, age) : [];
	const latestPoints = latest ? scoreResult(table, profile.sex, age, latest.value) : null;

	return (
		<details className="mb-2" open={latest !== undefined}>
			<summary className="fw-semibold py-1">{t(`exercise.${exerciseId}`)}</summary>
			{!table ? (
				<Alert variant="warning" className="py-2 small mt-2">{t('tables.noTable')}</Alert>
			) : rows.length === 0 ? (
				<Alert variant="warning" className="py-2 small mt-2">{t('tables.ageNotCovered')}</Alert>
			) : (
				<>
					{latest && latestPoints !== null && (
						<p className="small mt-2 mb-1">
							{t('tables.yourResult', { value: formatResult(latest.value, exercise.unit, t), points: latestPoints })}
						</p>
					)}
					<Table size="sm" striped className="small mb-0 mt-2">
						<thead>
							<tr>
								<th scope="col">{t('tables.points')}</th>
								<th scope="col">{t('tables.required')}</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((row) => {
								const highlight = latestPoints === row.points;
								return (
									<tr key={row.points} className={highlight ? 'table-primary fw-semibold' : undefined}
										aria-current={highlight ? 'true' : undefined}>
										<td>{row.points}</td>
										<td>
											{exercise.higherIsBetter ? '≥ ' : '≤ '}
											{formatResult(row.value, exercise.unit, t)}
										</td>
									</tr>
								);
							})}
						</tbody>
					</Table>
				</>
			)}
		</details>
	);
}
