import Alert from "react-bootstrap/Alert";
import Modal from "react-bootstrap/Modal";
import Table from "react-bootstrap/Table";
import { getExercise } from "../../domain/exercises";
import { rangesFor, rowsFor, scoreResult } from "../../domain/scoring";
import { TRAININGS } from "../../domain/trainings";
import type { ExerciseId, ExerciseResult, Profile } from "../../domain/types";
import { useI18n } from "../../i18n/I18nContext";
import { useScoreTables } from "../../state/ScoreTablesContext";
import { formatAgeGroup, formatRange, formatResult } from "../common/format";

interface ScoreTablesViewProps {
    /** The exercise whose table is shown; the panel is hidden when null. */
    exerciseId: ExerciseId | null;
    onHide(): void;
    profile: Profile;
    age: number;
    /** Latest result per exercise, highlighted in its table. */
    latestResults: ReadonlyMap<ExerciseId, ExerciseResult>;
}

/** Score table of one exercise, narrowed to the user's sex and age group. */
export function ScoreTablesView({ exerciseId, onHide, profile, age, latestResults }: ScoreTablesViewProps) {
    const { t } = useI18n();
    const tables = useScoreTables();
    const training = TRAININGS[profile.trainingId];
    const table = exerciseId ? tables.get(exerciseId) : undefined;
    const rows = table ? rowsFor(table, profile.sex, age) : [];
    const ageGroup = rows.length ? formatAgeGroup(rows[0].ageMin, rows[0].ageMax) : "–";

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
                                <li>{t(`training.${training.id}`)}</li>
                                <li>{t(`sex.${profile.sex}`)}</li>
                                <li>{t("tables.ageGroup", { ageGroup })}</li>
                            </ul>
                        </div>
                        <ExerciseTable
                            exerciseId={exerciseId}
                            profile={profile}
                            age={age}
                            latest={latestResults.get(exerciseId)}
                        />
                    </Modal.Body>
                </>
            )}
        </Modal>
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

    if (!table)
        return (
            <Alert variant="warning" className="py-2 small">
                {t("tables.noTable")}
            </Alert>
        );
    if (rows.length === 0)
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
                    {rangesFor(rows, exercise.higherIsBetter).map((range) => {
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
