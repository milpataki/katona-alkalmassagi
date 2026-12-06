import type { Unit } from '../../domain/types';
import type { TranslationKey } from '../../i18n/hu';

type Translate = (key: TranslationKey) => string;

/** mm:ss representation of a duration in seconds. */
export function formatDuration(totalSeconds: number): string {
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = Math.round(totalSeconds % 60);
	return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatResult(value: number, unit: Unit, t: Translate): string {
	switch (unit) {
		case 'time':
			return formatDuration(value);
		case 'seconds':
			return `${value} ${t('unit.seconds')}`;
		case 'reps':
			return `${value} ${t('unit.reps')}`;
	}
}

export function formatAgeGroup(ageMin: number, ageMax: number): string {
	return ageMin === 0 ? `<${ageMax + 1}` : `${ageMin}–${ageMax}`;
}

export const newId = (): string =>
	typeof crypto !== 'undefined' && 'randomUUID' in crypto
		? crypto.randomUUID()
		: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
