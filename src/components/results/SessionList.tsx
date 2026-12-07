import Button from 'react-bootstrap/Button';
import Table from 'react-bootstrap/Table';
import type { TestSession } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import type { EvaluatedSession } from '../../state/useEvaluations';
import { Icon } from '../common/Icon';
import { RatingStars } from './RatingStars';
import { VerdictBadge } from './VerdictBadge';

interface SessionListProps {
	evaluated: readonly EvaluatedSession[];
	onEdit(session: TestSession): void;
	onDelete(session: TestSession): void;
}

/** Table view of all saved tests (also the accessible alternative to the chart). */
export function SessionList({ evaluated, onEdit, onDelete }: SessionListProps) {
	const { t, formatDate } = useI18n();
	// Only trainings with rating levels (F2) get the column.
	const showRating = evaluated.some(({ evaluation }) => evaluation.rating !== null);

	return (
		<Table responsive hover size="sm" className="mb-0 text-center">
			<thead>
				<tr>
					<th scope="col">{t('sessions.date')}</th>
					<th scope="col" className="">{t('sessions.total')}</th>
					<th scope="col">{t('sessions.verdict')}</th>
					{showRating && <th scope="col">{t('sessions.rating')}</th>}
					<th scope="col" className="">{t('sessions.actions')}</th>
				</tr>
			</thead>
			<tbody>
				{[...evaluated].reverse().map(({ session, evaluation }) => (
					<tr key={session.id}>
						<td className="text-nowrap">{formatDate(session.date)}</td>
						<td className="fw-semibold">{evaluation.total}</td>
						<td><VerdictBadge verdict={evaluation.verdict} /></td>
						{showRating && (
							<td>
								{evaluation.rating && <RatingStars rating={evaluation.rating} />}
							</td>
						)}
						<td className="text-nowrap">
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
