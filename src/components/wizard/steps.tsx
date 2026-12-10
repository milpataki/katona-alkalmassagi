import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import ListGroup from 'react-bootstrap/ListGroup';
import { ageInTestYear, isAgeSupported, todayIso } from '../../domain/age';
import { TRAINING_IDS } from '../../domain/trainingIds';
import type { ExerciseGroup, Sex } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import { useTrainings } from '../../state/TrainingsContext';
import { ExerciseResultField } from '../common/ExerciseResultField';
import { groupOptions, selectedExercise, type WizardDraft } from './wizardModel';

interface StepProps {
	draft: WizardDraft;
	update(patch: Partial<WizardDraft>): void;
	/** Moves to the next step (used by steps that answer with a single click). */
	advance(patch?: Partial<WizardDraft>): void;
}

export function TrainingStep({ draft, advance }: StepProps) {
	const { t } = useI18n();
	return (
		<ListGroup>
			{TRAINING_IDS.map((id) => (
				<ListGroup.Item
					key={id}
					action
					as="button"
					type="button"
					active={draft.trainingId === id}
					onClick={() => advance({ trainingId: id })}
				>
					<div className="fw-semibold">{t(`training.${id}`)}</div>
					<small>{t(`training.${id}.desc`)}</small>
				</ListGroup.Item>
			))}
		</ListGroup>
	);
}

const SEXES: readonly Sex[] = ['male', 'female'];

export function SexStep({ draft, advance }: StepProps) {
	const { t } = useI18n();
	return (
		<div className="d-grid gap-2 d-sm-flex">
			{SEXES.map((sex) => (
				<Button
					key={sex}
					size="lg"
					className="flex-fill"
					variant={draft.sex === sex ? 'primary' : 'outline-primary'}
					onClick={() => advance({ sex })}
				>
					{t(`sex.${sex}`)}
				</Button>
			))}
		</div>
	);
}

export function BirthDateStep({ draft, update }: StepProps) {
	const { t } = useI18n();
	const age = draft.birthDate ? ageInTestYear(draft.birthDate, draft.testDate ?? todayIso()) : undefined;
	return (
		<Form.Group>
			<Form.Control
				type="date"
				autoFocus
				max={todayIso()}
				value={draft.birthDate ?? ''}
				aria-label={t('wizard.birthDate.question')}
				onInput={(e) => update({ birthDate: (e.currentTarget as HTMLInputElement).value || undefined })}
			/>
			{age !== undefined && !isAgeSupported(age) && (
				<Form.Text className="text-warning-emphasis">{t('wizard.birthDate.ageWarning', { age })}</Form.Text>
			)}
		</Form.Group>
	);
}

export function TestDateStep({ draft, update, advance }: StepProps) {
	const { t } = useI18n();
	return (
		<div className="d-flex gap-2">
			<Form.Control
				type="date"
				value={draft.testDate ?? ''}
				aria-label={t('wizard.testDate.question')}
				onInput={(e) => update({ testDate: (e.currentTarget as HTMLInputElement).value || undefined })}
			/>
			<Button variant="primary" onClick={() => advance({ testDate: todayIso() })}>
				{t('wizard.testDate.today')}
			</Button>
		</div>
	);
}

export function ExerciseStep({ draft, update, group }: StepProps & { group: ExerciseGroup }) {
	const { trainings } = useTrainings();
	const options = groupOptions(draft, group, trainings);
	const exerciseId = selectedExercise(draft, group, trainings);
	if (!exerciseId) return null;
	const current = draft.results[group] ?? {};
	const setGroup = (patch: typeof current) =>
		update({ results: { ...draft.results, [group]: { ...current, exerciseId, ...patch } } });

	return (
		<ExerciseResultField
			key={group}
			idPrefix={`wizard-${group}`}
			options={options}
			exerciseId={exerciseId}
			value={current.exerciseId === exerciseId ? current.value : undefined}
			onExerciseChange={(id) => setGroup({ exerciseId: id, value: undefined })}
			onValueChange={(value) => setGroup({ value })}
			autoFocus
		/>
	);
}
