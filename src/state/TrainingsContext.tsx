import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import Alert from 'react-bootstrap/Alert';
import Spinner from 'react-bootstrap/Spinner';
import { fetchTrainings } from '../data/api';
import type { ExerciseGroup, ExerciseId, Sex, TrainingId, TrainingInfo } from '../domain/types';
import { useI18n } from '../i18n/I18nContext';

export type TrainingCatalog = Readonly<Record<TrainingId, TrainingInfo>>;

interface TrainingsValue {
	trainings: TrainingCatalog;
	/** The rules come from the offline cache because the API could not be reached. */
	offline: boolean;
}

const TrainingsContext = createContext<TrainingsValue | null>(null);

type LoadState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; value: TrainingsValue };

/** Loads the training rules from the API at app start and renders children once they are available. */
export function TrainingsProvider({ children }: { children: ComponentChildren }) {
	const { t } = useI18n();
	const [state, setState] = useState<LoadState>({ status: 'loading' });

	useEffect(() => {
		let cancelled = false;
		fetchTrainings()
			.then(({ data, stale }) => {
				if (cancelled) return;
				const trainings = Object.fromEntries(data.map((training) => [training.id, training])) as TrainingCatalog;
				setState({ status: 'ready', value: { trainings, offline: stale } });
			})
			.catch((error: unknown) => {
				if (!cancelled) setState({ status: 'error', message: error instanceof Error ? error.message : String(error) });
			});
		return () => {
			cancelled = true;
		};
	}, []);

	if (state.status === 'loading') {
		return (
			<div className="d-flex align-items-center gap-2 py-5 justify-content-center" role="status">
				<Spinner animation="border" size="sm" /> {t('common.loading')}
			</div>
		);
	}
	if (state.status === 'error') {
		return <Alert variant="danger">{t('common.loadError', { message: state.message })}</Alert>;
	}
	return (
		<TrainingsContext.Provider value={state.value}>
			{state.value.offline && (
				<Alert variant="warning" className="py-2 small">
					{t('common.offline')}
				</Alert>
			)}
			{children}
		</TrainingsContext.Provider>
	);
}

export function useTrainings(): TrainingsValue {
	const value = useContext(TrainingsContext);
	if (!value) throw new Error('useTrainings must be used inside <TrainingsProvider>');
	return value;
}

/** Exercises a person may choose from in a group (the first matching rule of the training). */
export function exerciseOptions(training: TrainingInfo, group: ExerciseGroup, sex: Sex, age: number): ExerciseId[] {
	const rule = training.options.find(
		(o) => o.group === group && (o.sex === 'any' || o.sex === sex) && age >= o.ageMin && age <= o.ageMax,
	);
	return rule ? rule.exercises : [];
}
