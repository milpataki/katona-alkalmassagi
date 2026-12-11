import { useState } from 'preact/hooks';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Modal from 'react-bootstrap/Modal';
import { ageInTestYear, isIsoDate } from '../../domain/age';
import { getExercise } from '../../domain/exercises';
import { EXERCISE_GROUPS, type ExerciseGroup, type ExerciseResult, type Profile, type TestSession } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import { exerciseOptions, useTrainings } from '../../state/TrainingsContext';
import { ExerciseResultField } from '../common/ExerciseResultField';

interface EditSessionModalProps {
	session: TestSession;
	profile: Profile;
	onSave(session: TestSession): void;
	onClose(): void;
}

type Entries = Partial<Record<ExerciseGroup, Partial<ExerciseResult>>>;

const toEntries = (session: TestSession): Entries =>
	Object.fromEntries(session.results.map((r) => [getExercise(r.exerciseId).group, r]));

export function EditSessionModal({ session, profile, onSave, onClose }: EditSessionModalProps) {
	const { t } = useI18n();
	const [date, setDate] = useState(session.date);
	const [entries, setEntries] = useState<Entries>(() => toEntries(session));

	const age = isIsoDate(date) ? ageInTestYear(profile.birthDate, date) : undefined;
	const training = useTrainings().trainings[profile.trainingId];

	const rows = EXERCISE_GROUPS.map((group) => {
		const options = age === undefined ? [] : exerciseOptions(training, group, profile.sex, age);
		const entry = entries[group];
		// Keep the saved exercise selectable even if the rules would no longer offer it.
		const allOptions = entry?.exerciseId && !options.includes(entry.exerciseId) ? [entry.exerciseId, ...options] : options;
		const exerciseId = entry?.exerciseId ?? allOptions[0];
		return { group, options: allOptions, exerciseId, value: entry?.exerciseId === exerciseId ? entry.value : undefined };
	});

	const valid = isIsoDate(date) && rows.every((r) => r.exerciseId && r.value !== undefined && r.value >= 0);

	const save = () => {
		if (!valid) return;
		const results = rows.map((r) => ({ exerciseId: r.exerciseId!, value: r.value! }));
		onSave({ ...session, date, results });
	};

	const setEntry = (group: ExerciseGroup, patch: Partial<ExerciseResult>) =>
		setEntries((e) => ({ ...e, [group]: { ...e[group], ...patch } }));

	return (
		<Modal show onHide={onClose} centered aria-labelledby="edit-session-title">
			<Form
				onSubmit={(e: Event) => {
					e.preventDefault();
					save();
				}}
			>
				<Modal.Header closeButton closeLabel={t('common.close')}>
					<Modal.Title as="h2" className="h5" id="edit-session-title">{t('edit.title')}</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					<Form.Group className="mb-4">
						<Form.Label htmlFor="edit-date">{t('edit.date')}</Form.Label>
						<Form.Control
							id="edit-date"
							type="date"
							value={date}
							onInput={(e) => setDate((e.currentTarget as HTMLInputElement).value)}
						/>
					</Form.Group>
					{rows.map((row) =>
						row.exerciseId ? (
							<fieldset key={row.group} className="mb-4">
								<legend className="h6">{t(`group.${row.group}`)}</legend>
								<ExerciseResultField
									idPrefix={`edit-${row.group}`}
									options={row.options}
									exerciseId={row.exerciseId}
									value={row.value}
									onExerciseChange={(id) => setEntry(row.group, { exerciseId: id, value: undefined })}
									onValueChange={(value) => setEntry(row.group, { exerciseId: row.exerciseId, value })}
								/>
							</fieldset>
						) : null,
					)}
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={onClose}>
						{t('common.cancel')}
					</Button>
					<Button type="submit" variant="primary" disabled={!valid}>
						{t('common.save')}
					</Button>
				</Modal.Footer>
			</Form>
		</Modal>
	);
}
