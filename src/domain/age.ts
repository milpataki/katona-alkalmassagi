/** Lowest and highest age covered by the official score tables. */
export const MIN_SUPPORTED_AGE = 18;
export const MAX_SUPPORTED_AGE = 65;

const yearOf = (isoDate: string): number => Number(isoDate.slice(0, 4));

/**
 * Age "completed in the reference year" (tárgyévben betöltött életkor, HVKF 2. § (3), 6. § (9)):
 * the age the person reaches in the calendar year of the test.
 */
export function ageInTestYear(birthDate: string, testDate: string): number {
	return yearOf(testDate) - yearOf(birthDate);
}

/** Completed years of life on the given date (the everyday "current age"). */
export function ageOn(birthDate: string, date: string): number {
	const hadBirthday = date.slice(5) >= birthDate.slice(5); // compares "mm-dd"
	return ageInTestYear(birthDate, date) - (hadBirthday ? 0 : 1);
}

export const isAgeSupported =(age: number): boolean =>
	age >= MIN_SUPPORTED_AGE && age <= MAX_SUPPORTED_AGE;

/** Today's date as yyyy-mm-dd in local time. */
export function todayIso(now: Date = new Date()): string {
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export const isIsoDate = (value: unknown): value is string =>
	typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
