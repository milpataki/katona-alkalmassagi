import Form from 'react-bootstrap/Form';
import { getExercise } from '../../domain/exercises';
import type { ExerciseId } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import { ResultInput } from './ResultInput';

interface ExerciseResultFieldProps {
	/** Unique prefix for input ids. */
	idPrefix: string;
	options: readonly ExerciseId[];
	exerciseId: ExerciseId;
	value: number | undefined;
	onExerciseChange(id: ExerciseId): void;
	onValueChange(value: number | undefined): void;
	autoFocus?: boolean;
}

/** Exercise choice (when there are alternatives) plus the result input. Shared by the wizard and the edit modal. */
export function ExerciseResultField({
	idPrefix,
	options,
	exerciseId,
	value,
	onExerciseChange,
	onValueChange,
	autoFocus,
}: ExerciseResultFieldProps) {
	const { t } = useI18n();
	const exercise = getExercise(exerciseId);
	const noTable = !exercise.dataFile;

	return (
		<>
			{options.length > 1 ? (
				<Form.Group className="mb-3">
					<Form.Label>{t('wizard.exercise.choose')}</Form.Label>
					{options.map((id) => (
						<Form.Check
							key={id}
							type="radio"
							id={`${idPrefix}-${id}`}
							name={`${idPrefix}-exercise`}
							label={t(`exercise.${id}`)}
							checked={id === exerciseId}
							onChange={() => onExerciseChange(id)}
						/>
					))}
				</Form.Group>
			) : (
				<p className="mb-3">
					<strong>{t(`exercise.${exerciseId}`)}</strong>
					<br />
					<small className="text-body-secondary">{t('wizard.exercise.fixed')}</small>
				</p>
			)}
			<Form.Group>
				<Form.Label htmlFor={`${idPrefix}-value`}>{t('wizard.exercise.result')}</Form.Label>
				<ResultInput
					id={`${idPrefix}-value`}
					unit={exercise.unit}
					value={value}
					onChange={onValueChange}
					autoFocus={autoFocus}
				/>
				{noTable && <Form.Text className="text-warning-emphasis">{t('eval.incompleteHint')}</Form.Text>}
			</Form.Group>
		</>
	);
}
