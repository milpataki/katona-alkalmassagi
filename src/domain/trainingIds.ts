import type { TrainingId } from './types.ts';

/** All trainings, in the order the wizard offers them. Their rules come from the API. */
export const TRAINING_IDS: readonly TrainingId[] = ['f1Applicant', 'f1Officer', 'f2Service', 'reserve'];

export const isTrainingId = (value: unknown): value is TrainingId =>
	typeof value === 'string' && (TRAINING_IDS as readonly string[]).includes(value);
