import { useState } from 'preact/hooks';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import ProgressBar from 'react-bootstrap/ProgressBar';
import type { ExerciseResult, Profile } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import type { TranslationKey } from '../../i18n/hu';
import { useTrainings } from '../../state/TrainingsContext';
import { BirthDateStep, ExerciseStep, SexStep, TestDateStep, TrainingStep } from './steps';
import {
	draftProfile,
	draftResults,
	isStepComplete,
	stepsFor,
	type WizardDraft,
	type WizardMode,
	type WizardStep,
} from './wizardModel';

export interface WizardResult {
	profile: Profile;
	test?: { date: string; results: ExerciseResult[] };
}

interface WizardProps {
	mode: WizardMode;
	initialProfile?: Profile | null;
	onComplete(result: WizardResult): void;
	onCancel?(): void;
}

const QUESTION_KEYS: Record<Exclude<WizardStep['kind'], 'exercise'>, TranslationKey> = {
	training: 'wizard.training.question',
	sex: 'wizard.sex.question',
	birthDate: 'wizard.birthDate.question',
	testDate: 'wizard.testDate.question',
};

/** Asks one question at a time and returns the collected profile and/or test results. */
export function Wizard({ mode, initialProfile, onComplete, onCancel }: WizardProps) {
	const { t } = useI18n();
	const { trainings } = useTrainings();
	const steps = stepsFor(mode);
	const [index, setIndex] = useState(0);
	const [draft, setDraft] = useState<WizardDraft>(() => ({ ...initialProfile, results: {} }));

	const step = steps[index];
	const isLast = index === steps.length - 1;
	const canContinue = isStepComplete(step, draft, trainings);

	const finish = (final: WizardDraft) => {
		const profile = draftProfile(final);
		if (!profile) return;
		const test = mode === 'profile' || !final.testDate ? undefined : { date: final.testDate, results: draftResults(final, trainings) };
		onComplete({ profile, test });
	};

	const goNext = (patch?: Partial<WizardDraft>) => {
		const next = patch ? { ...draft, ...patch } : draft;
		if (patch) setDraft(next);
		if (!isStepComplete(step, next, trainings)) return;
		if (isLast) finish(next);
		else setIndex(index + 1);
	};

	const update = (patch: Partial<WizardDraft>) => setDraft((d) => ({ ...d, ...patch }));

	const goBack = () => (index === 0 ? onCancel?.() : setIndex(index - 1));

	const question =
		step.kind === 'exercise'
			? t('wizard.exercise.question', { group: t(`group.${step.group}`) })
			: t(QUESTION_KEYS[step.kind]);

	const stepProps = { draft, update, advance: goNext };

	return (
		<Card className="mx-auto shadow-sm" style={{ maxWidth: '36rem' }}>
			<Card.Header className="bg-transparent">
				<small className="text-body-secondary">{t('wizard.progress', { current: index + 1, total: steps.length })}</small>
				<ProgressBar now={((index + 1) / steps.length) * 100} style={{ height: '4px' }} className="mt-2" />
			</Card.Header>
			<Card.Body>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						goNext();
					}}
				>
					<h2 className="h5 mb-3" id="wizard-question">
						{question}
					</h2>
					<div key={index} role="group" aria-labelledby="wizard-question">
						{step.kind === 'training' && <TrainingStep {...stepProps} />}
						{step.kind === 'sex' && <SexStep {...stepProps} />}
						{step.kind === 'birthDate' && <BirthDateStep {...stepProps} />}
						{step.kind === 'testDate' && <TestDateStep {...stepProps} />}
						{step.kind === 'exercise' && <ExerciseStep {...stepProps} group={step.group} />}
					</div>
					<div className="d-flex justify-content-between mt-4">
						<Button
							variant="outline-secondary"
							onClick={goBack}
							disabled={index === 0 && !onCancel}
						>
							{index === 0 && onCancel ? t('common.cancel') : t('common.back')}
						</Button>
						<Button type="submit" variant="primary" disabled={!canContinue}>
							{isLast ? t(mode === 'profile' ? 'common.save' : 'wizard.finish') : t('common.next')}
						</Button>
					</div>
				</form>
			</Card.Body>
		</Card>
	);
}
