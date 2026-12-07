import Button from 'react-bootstrap/Button';
import Table from 'react-bootstrap/Table';
import { getExercise } from '../../domain/exercises';
import { EXERCISE_GROUPS, type TestSession } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import type { EvaluatedSession } from '../../state/useEvaluations';
import { formatResult } from '../common/format';
import { Icon } from '../common/Icon';
import { VerdictBadge } from './VerdictBadge';

interface SessionListProps {
	evaluated: readonly EvaluatedSession[];
	onEdit(session: TestSession): void;
	onDelete(session: TestSession): void;
}

/** Table view of all saved tests (also the accessible alternative to the chart). */
export function SessionList({ evaluated, onEdit, onDelete }: SessionListProps) {
	const { t, formatDate } = useI18n();

	return (
		<Table responsive hover size="sm" className="align-middle mb-0">
			<thead>
				<tr>
					<th scope="col">{t('sessions.date')}</th>
					{EXERCISE_GROUPS.map((group) => (
						<th scope="col" key={group} className="text-end">{t(`group.${group}`)}</th>
					))}
					<th scope="col" className="text-end">{t('sessions.total')}</th>
					<th scope="col">{t('sessions.verdict')}</th>
					<th scope="col" className="text-end">{t('sessions.actions')}</th>
				</tr>
			</thead>
			<tbody>
				{[...evaluated].reverse().map(({ session, evaluation }) => (
					<tr key={session.id}>
						<td className="text-nowrap">{formatDate(session.date)}</td>
						{EXERCISE_GROUPS.map((group) => {
							const result = evaluation.scored.find((s) => s.group === group);
							if (!result) return <td key={group} className="text-end">–</td>;
							// Only the points are shown; the exercise and raw result are available on hover.
							const detail = `${t(`exercise.${result.exerciseId}`)}: ${formatResult(result.value, getExercise(result.exerciseId).unit, t)}`;
							return (
								<td key={group} className="text-end" title={detail}>
									{result.points ?? '–'}
								</td>
							);
						})}
						<td className="text-end fw-semibold">{evaluation.total}</td>
						<td><VerdictBadge verdict={evaluation.verdict} /></td>
						<td className="text-end text-nowrap">
							<Button
								size="sm"
								variant="outline-primary"
								className="me-1"
								title={t('common.edit')}
								aria-label={`${t('common.edit')} – ${formatDate(session.date)}`}
								onClick={() => onEdit(session)}
							>
								<Icon name="edit" />
							</Button>
							<Button
								size="sm"
								variant="outline-danger"
								title={t('common.delete')}
								aria-label={`${t('common.delete')} – ${formatDate(session.date)}`}
								onClick={() => onDelete(session)}
							>
								<Icon name="trash" />
							</Button>
						</td>
					</tr>
				))}
			</tbody>
		</Table>
	);
}
