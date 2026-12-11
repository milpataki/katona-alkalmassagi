import { ageInTestYear } from '../../domain/age';
import {
	EXERCISE_GROUPS,
	type ExerciseGroup,
	type ExerciseId,
	type ExerciseResult,
	type Profile,
	type Sex,
	type TrainingId,
} from '../../domain/types';
import { exerciseOptions, type TrainingCatalog } from '../../state/TrainingsContext';

export type WizardStep =
	| { kind: 'training' }
	| { kind: 'sex' }
	| { kind: 'birthDate' }
	| { kind: 'testDate' }
	| { kind: 'exercise'; group: ExerciseGroup };

/** full: profile + test, profile: only profile questions, test: only a new test for a known profile. */
export type WizardMode = 'full' | 'profile' | 'test';

export interface GroupDraft {
	exerciseId?: ExerciseId;
	value?: number;
}

export interface WizardDraft {
	trainingId?: TrainingId;
	sex?: Sex;
	birthDate?: string;
	testDate?: string;
	results: Partial<Record<ExerciseGroup, GroupDraft>>;
}

const PROFILE_STEPS: WizardStep[] = [{ kind: 'training' }, { kind: 'sex' }, { kind: 'birthDate' }];
const TEST_STEPS: WizardStep[] = [
	{ kind: 'testDate' },
	...EXERCISE_GROUPS.map((group): WizardStep => ({ kind: 'exercise', group })),
];

export function stepsFor(mode: WizardMode): WizardStep[] {
	switch (mode) {
		case 'full':
			return [...PROFILE_STEPS, ...TEST_STEPS];
		case 'profile':
			return PROFILE_STEPS;
		case 'test':
			return TEST_STEPS;
	}
}

export function draftProfile(draft: WizardDraft): Profile | null {
	const { trainingId, sex, birthDate } = draft;
	return trainingId && sex && birthDate ? { trainingId, sex, birthDate } : null;
}

/** Exercises the user can choose from in a group, given the answers so far. */
export function groupOptions(draft: WizardDraft, group: ExerciseGroup, trainings: TrainingCatalog): ExerciseId[] {
	const profile = draftProfile(draft);
	if (!profile || !draft.testDate) return [];
	const age = ageInTestYear(profile.birthDate, draft.testDate);
	return exerciseOptions(trainings[profile.trainingId], group, profile.sex, age);
}

/** The chosen exercise of a group, falling back to the first option when the choice is no longer allowed. */
export function selectedExercise(draft: WizardDraft, group: ExerciseGroup, trainings: TrainingCatalog): ExerciseId | undefined {
	const options = groupOptions(draft, group, trainings);
	const chosen = draft.results[group]?.exerciseId;
	return chosen && options.includes(chosen) ? chosen : options[0];
}

/** The entered result of a group, only if it belongs to the currently selected exercise. */
export function groupValue(draft: WizardDraft, group: ExerciseGroup, trainings: TrainingCatalog): number | undefined {
	const entry = draft.results[group];
	return entry && entry.exerciseId === selectedExercise(draft, group, trainings) ? entry.value : undefined;
}

export function isStepComplete(step: WizardStep, draft: WizardDraft, trainings: TrainingCatalog): boolean {
	switch (step.kind) {
		case 'training':
			return draft.trainingId !== undefined;
		case 'sex':
			return draft.sex !== undefined;
		case 'birthDate':
			return !!draft.birthDate;
		case 'testDate':
			return !!draft.testDate;
		case 'exercise': {
			const value = groupValue(draft, step.group, trainings);
			return selectedExercise(draft, step.group, trainings) !== undefined && value !== undefined && value >= 0;
		}
	}
}

export function draftResults(draft: WizardDraft, trainings: TrainingCatalog): ExerciseResult[] {
	return EXERCISE_GROUPS.flatMap((group) => {
		const exerciseId = selectedExercise(draft, group, trainings);
		const value = groupValue(draft, group, trainings);
		return exerciseId && value !== undefined ? [{ exerciseId, value }] : [];
	});
}
