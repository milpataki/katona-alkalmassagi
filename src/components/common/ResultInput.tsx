import Form from 'react-bootstrap/Form';
import InputGroup from 'react-bootstrap/InputGroup';
import type { Unit } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';

interface ResultInputProps {
	id: string;
	unit: Unit;
	value: number | undefined;
	onChange(value: number | undefined): void;
	autoFocus?: boolean;
}

const toNumber = (raw: string): number | undefined => {
	if (raw.trim() === '') return undefined;
	const n = Number(raw);
	return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
};

/** Number input for reps/seconds, minutes + seconds inputs for elapsed times. */
export function ResultInput({ id, unit, value, onChange, autoFocus }: ResultInputProps) {
	const { t } = useI18n();

	if (unit !== 'time') {
		return (
			<InputGroup>
				<Form.Control
					id={id}
					type="number"
					inputMode="numeric"
					min={0}
					step={1}
					value={value ?? ''}
					autoFocus={autoFocus}
					onInput={(e) => onChange(toNumber((e.currentTarget as HTMLInputElement).value))}
				/>
				<InputGroup.Text>{t(unit === 'reps' ? 'unit.reps' : 'unit.seconds')}</InputGroup.Text>
			</InputGroup>
		);
	}

	const minutes = value === undefined ? undefined : Math.floor(value / 60);
	const seconds = value === undefined ? undefined : value % 60;
	const update = (m: number | undefined, s: number | undefined) =>
		onChange(m === undefined && s === undefined ? undefined : (m ?? 0) * 60 + Math.min(s ?? 0, 59));

	return (
		<InputGroup>
			<Form.Control
				id={id}
				type="number"
				inputMode="numeric"
				min={0}
				value={minutes ?? ''}
				autoFocus={autoFocus}
				aria-label={t('unit.minutes')}
				onInput={(e) => update(toNumber((e.currentTarget as HTMLInputElement).value), seconds)}
			/>
			<InputGroup.Text>{t('unit.minutes')}</InputGroup.Text>
			<Form.Control
				type="number"
				inputMode="numeric"
				min={0}
				max={59}
				value={seconds ?? ''}
				aria-label={t('unit.seconds')}
				onInput={(e) => update(minutes, toNumber((e.currentTarget as HTMLInputElement).value))}
			/>
			<InputGroup.Text>{t('unit.seconds')}</InputGroup.Text>
		</InputGroup>
	);
}
