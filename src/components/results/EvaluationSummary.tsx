import Badge from 'react-bootstrap/Badge';
import Card from 'react-bootstrap/Card';
import ListGroup from 'react-bootstrap/ListGroup';
import { getExercise } from '../../domain/exercises';
import type { Training } from '../../domain/trainings';
import { EXERCISE_GROUPS } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import type { EvaluatedSession } from '../../state/useEvaluations';
import { formatResult } from '../common/format';
import { VerdictBadge } from './VerdictBadge';

interface EvaluationSummaryProps {
	latest: EvaluatedSession;
	training: Training;
}

/** Verdict, rating and per-group breakdown of the most recent test. */
export function EvaluationSummary({ latest, training }: EvaluationSummaryProps) {
	const { t, formatDate } = useI18n();
	const { evaluation, session } = latest;
	const { rules } = training;

	return (
		<Card className="h-100">
			<Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
				<span>{t('eval.latest', { date: formatDate(session.date) })}</span>
				<span className="d-flex gap-2">
					<VerdictBadge verdict={evaluation.verdict} />
					{evaluation.rating && <Badge bg="info" text="dark">{t(`eval.rating.${evaluation.rating}`)}</Badge>}
				</span>
			</Card.Header>
			<ListGroup variant="flush">
				{EXERCISE_GROUPS.map((group) => {
					const result = evaluation.scored.find((s) => s.group === group);
					const min = rules.groupMinimums[group];
					const failed = evaluation.failedGroups.includes(group);
					return (
						<ListGroup.Item key={group} className="d-flex justify-content-between gap-3">
							<div>
								<div className="fw-semibold">{t(`group.${group}`)}</div>
								<small className="text-body-secondary">
									{result
										? `${t(`exercise.${result.exerciseId}`)} · ${formatResult(result.value, getExercise(result.exerciseId).unit, t)}`
										: t('eval.noResult')}
								</small>
							</div>
							<div className="text-end">
								<div className={failed ? 'text-danger-emphasis fw-semibold' : 'fw-semibold'}>
									{result?.points === null || !result
										? t('eval.noTable')
										: `${result.points} ${t('common.points')}`}
								</div>
								{min !== undefined && <small className="text-body-secondary">{t('eval.minimum', { min })}</small>}
							</div>
						</ListGroup.Item>
					);
				})}
				<ListGroup.Item className="d-flex justify-content-between">
					<span className="fw-semibold">{t('eval.total')}</span>
					<span className="text-end">
						<span className="fw-bold">{evaluation.total} {t('common.points')}</span>
						{rules.minTotal !== undefined && (
							<>
								<br />
								<small className="text-body-secondary">{t('eval.minTotal', { min: rules.minTotal })}</small>
							</>
						)}
					</span>
				</ListGroup.Item>
			</ListGroup>
			{training.id === 'f2Service' && (
				<Card.Footer>
					<small className="text-body-secondary">{t('eval.assumption')}</small>
				</Card.Footer>
			)}
		</Card>
	);
}
