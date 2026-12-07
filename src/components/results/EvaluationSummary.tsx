import Card from "react-bootstrap/Card";
import ListGroup from "react-bootstrap/ListGroup";
import { getExercise } from "../../domain/exercises";
import type { Training } from "../../domain/trainings";
import { EXERCISE_GROUPS, type ExerciseId } from "../../domain/types";
import { useI18n } from "../../i18n/I18nContext";
import type { EvaluatedSession } from "../../state/useEvaluations";
import { formatResult } from "../common/format";
import { RatingStars } from "./RatingStars";
import { VerdictBadge } from "./VerdictBadge";

interface EvaluationSummaryProps {
    latest: EvaluatedSession;
    training: Training;
    /** Opens the score table of an exercise. */
    onShowTable(exerciseId: ExerciseId): void;
}

/** Verdict, rating and per-group breakdown of the most recent test. */
export function EvaluationSummary({ latest, training, onShowTable }: EvaluationSummaryProps) {
    const { t, formatDate } = useI18n();
    const { evaluation, session } = latest;
    const { rules } = training;

    return (
        <Card className="h-100">
            <Card.Header>
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <span>{t("eval.latest", { date: formatDate(session.date) })}</span>
                    <VerdictBadge verdict={evaluation.verdict} />
                </div>
                <small className="text-body-secondary">{t("eval.tableHint")}</small>
            </Card.Header>
            <ListGroup variant="flush">
                {EXERCISE_GROUPS.map((group) => {
                    const result = evaluation.scored.find((s) => s.group === group);
                    const min = rules.groupMinimums[group];
                    const failed = evaluation.failedGroups.includes(group);
                    return (
                        <ListGroup.Item
                            key={group}
                            className="d-flex justify-content-between gap-3 text-start"
                            {...(result && {
                                action: true,
                                as: "button",
                                type: "button",
                                title: t("tables.show", { exercise: t(`exercise.${result.exerciseId}`) }),
                                onClick: () => onShowTable(result.exerciseId),
                            })}
                        >
                            <div>
                                <div className="fw-semibold">{t(`group.${group}`)}</div>
                                <small className="text-body-secondary">
                                    {result
                                        ? `${t(`exercise.${result.exerciseId}`)} · ${formatResult(result.value, getExercise(result.exerciseId).unit, t)}`
                                        : t("eval.noResult")}
                                </small>
                            </div>
                            <div className="text-end">
                                <div className={failed ? "text-danger-emphasis fw-semibold" : "fw-semibold"}>
                                    {result?.points === null || !result
                                        ? t("eval.noTable")
                                        : `${result.points} ${t("common.points")}`}
                                </div>
                                {min !== undefined && (
                                    <small className="text-body-secondary">{t("eval.minimum", { min })}</small>
                                )}
                            </div>
                        </ListGroup.Item>
                    );
                })}
                <Card.Footer className="d-flex justify-content-between">
                    <span className="fw-bold">{t("eval.total")}</span>
                    <div className="text-end">
                        <div className="fw-bold">
                            {evaluation.total} {t("common.points")}
                        </div>
                        {rules.minTotal !== undefined && (
                            <div>
                                <small className="text-body-secondary">
                                    {t("eval.minimum", { min: rules.minTotal })}
                                </small>
                            </div>
                        )}
                    </div>
                </Card.Footer>
                <Card.Footer className="d-flex justify-content-between">
                    <span className="fw-bold">{t("sessions.rating")}</span>
                    <div className="text-end">
                        {evaluation.rating && <RatingStars rating={evaluation.rating} withLabel />}
                    </div>
                </Card.Footer>
            </ListGroup>
        </Card>
    );
}
