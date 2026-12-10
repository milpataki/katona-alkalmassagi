import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect };

/** Same key as src/data/storage.ts. */
export const STORAGE_KEY = 'katona-alkalmassagi:v1';

/** "Today" in every test, so ages and the date pickers' max never depend on the real date. */
export const NOW = new Date('2026-06-15T10:00:00+02:00');

/** Freezes the browser clock at NOW (timers keep running). */
export const test = base.extend({
	page: async ({ page }, use) => {
		await page.clock.setFixedTime(NOW);
		await use(page);
	},
});

type Sex = 'male' | 'female';
type TrainingId = 'f1Applicant' | 'f1Officer' | 'f2Service' | 'reserve';

export interface SeedState {
	profile: { trainingId: TrainingId; sex: Sex; birthDate: string } | null;
	sessions: { id: string; date: string; results: { exerciseId: string; value: number }[] }[];
}

/** Writes the app state to localStorage before the page loads (first load only, so reloads keep app changes). */
export async function seedState(page: Page, state: SeedState): Promise<void> {
	await page.addInitScript(
		({ key, value }) => {
			if (!sessionStorage.getItem('e2e-seeded')) {
				localStorage.setItem(key, value);
				sessionStorage.setItem('e2e-seeded', '1');
			}
		},
		{ key: STORAGE_KEY, value: JSON.stringify(state) },
	);
}

/** Date as the app shows it (Intl in the browser, so the format matches exactly). */
export function formatDate(page: Page, isoDate: string, language: 'hu' | 'en' = 'hu'): Promise<string> {
	return page.evaluate(
		({ iso, locale }) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(`${iso}T00:00:00`)),
		{ iso: isoDate, locale: language === 'hu' ? 'hu-HU' : 'en-GB' },
	);
}

export const TRAINING_NAMES: Record<TrainingId, RegExp> = {
	f1Applicant: /^F1 – Jelentkező/,
	f1Officer: /^F1 – Honvédtiszti alapképzés/,
	f2Service: /^F2 – Hivatásos \/ szerződéses állomány/,
	reserve: /^Tartalékos felmérés/,
};

/** A result as typed in the wizard: a number of reps/seconds, or minutes + seconds for timed exercises. */
export type ResultEntry = { exerciseId?: string; value: number } | { exerciseId?: string; minutes: number; seconds: number };

export interface TestEntry {
	testDate: string;
	endurance: ResultEntry;
	upperBody: ResultEntry;
	trunk: ResultEntry;
}

export interface WizardEntry extends TestEntry {
	training: TrainingId;
	sex: Sex;
	birthDate: string;
}

export const nextButton = (page: Page): Locator => page.getByRole('button', { name: 'Tovább' });

export const wizardProgress = (page: Page): Locator => page.getByText(/^\d+\. lépés \/ \d+$/);

/** Answers the profile questions of the full or profile wizard (training, sex, birth date). */
export async function fillProfileSteps(page: Page, entry: Pick<WizardEntry, 'training' | 'sex' | 'birthDate'>) {
	await page.getByRole('button', { name: TRAINING_NAMES[entry.training] }).click();
	await page.getByRole('button', { name: entry.sex === 'male' ? 'Férfi' : 'Nő', exact: true }).click();
	await page.getByRole('textbox', { name: 'Mikor születtél?' }).fill(entry.birthDate);
}

/** Fills one exercise step (choice + value) without pressing the step button. */
export async function fillExercise(page: Page, prefix: string, entry: ResultEntry) {
	if (entry.exerciseId) await page.locator(`#${prefix}-${entry.exerciseId}`).check();
	if ('minutes' in entry) {
		await page.locator(`#${prefix}-value`).fill(String(entry.minutes));
		await page.locator(`#${prefix}-value`).locator('xpath=..').getByLabel('mp', { exact: true }).fill(String(entry.seconds));
	} else {
		await page.locator(`#${prefix}-value`).fill(String(entry.value));
	}
}

/** Answers the test questions (test date and the three exercises) and saves. */
export async function fillTestSteps(page: Page, entry: TestEntry) {
	await page.getByRole('textbox', { name: 'A felmérés dátuma:' }).fill(entry.testDate);
	await nextButton(page).click();
	for (const group of ['endurance', 'upperBody', 'trunk'] as const) {
		await fillExercise(page, `wizard-${group}`, entry[group]);
		await page.getByRole('button', { name: group === 'trunk' ? 'Eredmények mentése' : 'Tovább' }).click();
	}
}

/** Runs the whole first-run wizard and waits for the results view. */
export async function completeWizard(page: Page, entry: WizardEntry) {
	await fillProfileSteps(page, entry);
	await nextButton(page).click();
	await fillTestSteps(page, entry);
	await expect(page.getByRole('heading', { name: 'Eredményeid' })).toBeVisible();
}

/** The latest-test summary card. */
export const summary = (page: Page): Locator =>
	page.locator('.card').filter({ has: page.getByText(/^Legutóbbi felmérés:/) });

/** The "Összpontszám" footer of the summary. */
export const totalRow = (page: Page): Locator => summary(page).locator('.card-footer').filter({ hasText: 'Összpontszám' });

/**
 * Reference case, checked against public/data (male, 30–34 band):
 * 3200 m 16:00 → 138 (run3200.csv), pull-up 12 → 70 (pullUp.csv), sit-up 60 → 78 (sitUp.csv) = 286, Megfelelt, Jó.
 */
export const REFERENCE: WizardEntry = {
	training: 'f2Service',
	sex: 'male',
	birthDate: '1996-03-15',
	testDate: '2026-06-01',
	endurance: { minutes: 16, seconds: 0 },
	upperBody: { exerciseId: 'pullUp', value: 12 },
	trunk: { exerciseId: 'sitUp', value: 60 },
};

/** The reference case as stored state (timed values in seconds). */
export const REFERENCE_STATE: SeedState = {
	profile: { trainingId: 'f2Service', sex: 'male', birthDate: '1996-03-15' },
	sessions: [
		{
			id: '00000000-0000-4000-8000-000000000001',
			date: '2026-06-01',
			results: [
				{ exerciseId: 'run3200', value: 960 },
				{ exerciseId: 'pullUp', value: 12 },
				{ exerciseId: 'sitUp', value: 60 },
			],
		},
	],
};
