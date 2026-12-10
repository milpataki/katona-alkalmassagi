import { useEffect, useState } from "preact/hooks";
import Alert from "react-bootstrap/Alert";
import Modal from "react-bootstrap/Modal";
import Spinner from "react-bootstrap/Spinner";
import Table from "react-bootstrap/Table";
import { fetchTableColumn } from "../../data/api";
import { getExercise } from "../../domain/exercises";
import type { ExerciseId, Profile, ScoredResult, ScoreTableColumn } from "../../domain/types";
import { useI18n } from "../../i18n/I18nContext";
import { formatAgeGroup, formatRange, formatResult } from "../common/format";

interface ScoreTablesViewProps {
    /** The exercise whose table is shown; the panel is hidden when null. */
    exerciseId: ExerciseId | null;
    onHide(): void;
    profile: Profile;
    age: number;
    /** Latest scored result per exercise, highlighted in its table. */
    latestResults: ReadonlyMap<ExerciseId, ScoredResult>;
}

type ColumnState =
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "ready"; column: ScoreTableColumn };

/** Score table of one exercise, narrowed to the user's sex and age group (loaded from the API). */
export function ScoreTablesView({ exerciseId, onHide, profile, age, latestResults }: ScoreTablesViewProps) {
    const { t } = useI18n();
    const [state, setState] = useState<ColumnState>({ status: "loading" });

    useEffect(() => {
        if (!exerciseId) return;
        let cancelled = false;
        setState({ status: "loading" });
        fetchTableColumn(exerciseId, profile.sex, age)
            .then(({ data }) => !cancelled && setState({ status: "ready", column: data }))
            .catch(
                (error: unknown) =>
                    !cancelled &&
                    setState({ status: "error", message: error instanceof Error ? error.message : String(error) }),
            );
        return () => {
            cancelled = true;
        };
    }, [exerciseId, profile.sex, age]);

    const column = state.status === "ready" && state.column.exerciseId === exerciseId ? state.column : null;
    const ageGroup = column?.ageGroup ? formatAgeGroup(column.ageGroup.min, column.ageGroup.max) : "–";

    return (
        <Modal
            show={exerciseId !== null}
            onHide={onHide}
            centered
            scrollable
            dialogClassName="score-table-dialog"
            aria-labelledby="score-table-title"
        >
            {exerciseId && (
                <>
                    <Modal.Header closeButton closeLabel={t("common.close")}>
                        <Modal.Title as="h2" className="h5" id="score-table-title">
                            {t(`exercise.${exerciseId}`)}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="small text-body-secondary mt-1">
                            <ul>
                                <li>{t(`training.${profile.trainingId}`)}</li>
                                <li>{t(`sex.${profile.sex}`)}</li>
                                <li>{t("tables.ageGroup", { ageGroup })}</li>
                            </ul>
                        </div>
                        {state.status === "error" ? (
                            <Alert variant="danger" className="py-2 small">
                                {t("tables.loadError", { message: state.message })}
                            </Alert>
                        ) : column ? (
                            <ExerciseTable column={column} latest={latestResults.get(exerciseId)} />
                        ) : (
                            <div className="text-center py-3" role="status">
                                <Spinner animation="border" size="sm" />
                            </div>
                        )}
                    </Modal.Body>
                </>
            )}
        </Modal>
    );
}

function ExerciseTable({ column, latest }: { column: ScoreTableColumn; latest?: ScoredResult }) {
    const { t } = useI18n();
    const exercise = getExercise(column.exerciseId);
    const latestPoints = latest?.points ?? null;

    if (!column.hasTable)
        return (
            <Alert variant="warning" className="py-2 small">
                {t("tables.noTable")}
            </Alert>
        );
    if (column.ranges.length === 0)
        return (
            <Alert variant="warning" className="py-2 small">
                {t("tables.ageNotCovered")}
            </Alert>
        );

    return (
        <>
            {latest && latestPoints !== null && (
                <p className="small mb-2 text-center">
                    {t("tables.yourResult", {
                        value: formatResult(latest.value, exercise.unit, t),
                        points: latestPoints,
                    })}
                </p>
            )}
            <Table size="sm" striped className="small mb-0 text-center w-75 mx-auto" style={{ tableLayout: "fixed" }}>
                <thead>
                    <tr>
                        <th scope="col">{t("tables.required")}</th>
                        <th scope="col">{t("tables.points")}</th>
                    </tr>
                </thead>
                <tbody>
                    {column.ranges.map((range) => {
                        const highlight = latestPoints === range.points;
                        return (
                            <tr
                                key={range.points}
                                className={highlight ? "table-primary fw-semibold" : undefined}
                                aria-current={highlight ? "true" : undefined}
                            >
                                <td className="text-nowrap">{formatRange(range, exercise.unit, t)}</td>
                                <td>{range.points}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </Table>
        </>
    );
}
