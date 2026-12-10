import { REFERENCE_STATE, STORAGE_KEY, expect, fillTestSteps, seedState, summary, test, totalRow, wizardProgress } from './helpers';

test('without the API and without a cache the app shows an error', async ({ page }) => {
	await page.route('**/api/**', (route) => route.abort());
	await page.goto('/');
	await expect(page.getByRole('alert')).toContainText('Nem sikerült betölteni a ponttáblázatokat');
});

test('an API error message is shown', async ({ page }) => {
	await page.route('**/api/evaluate', (route) => route.fulfill({ status: 500, json: { error: 'Internal error' } }));
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');
	await expect(page.getByRole('alert')).toHaveText('Nem sikerült kiszámítani az eredményeket: Internal error');
});

test.describe('offline after a visit', () => {
	test.beforeEach(async ({ page }) => {
		await seedState(page, REFERENCE_STATE);
		await page.goto('/');
		await expect(totalRow(page)).toContainText('286 pont');
		// Opening a table caches that column too.
		await summary(page).getByRole('button', { name: /Kar-vállöv/ }).click();
		await expect(page.getByRole('dialog', { name: 'Húzódzkodás' })).toContainText('12 db → 70 pont');
		await page.keyboard.press('Escape');

		await page.route('**/api/**', (route) => route.abort());
		await page.reload();
	});

	test('shows the cached results and tables', async ({ page }) => {
		await expect(page.getByText('A szerver nem érhető el')).toBeVisible();
		await expect(totalRow(page)).toContainText('286 pont');
		await summary(page).getByRole('button', { name: /Kar-vállöv/ }).click();
		await expect(page.getByRole('dialog', { name: 'Húzódzkodás' })).toContainText('12 db → 70 pont');
	});

	test('a new test waits until the server is back', async ({ page }) => {
		await page.getByRole('button', { name: 'Új felmérés' }).click();
		await fillTestSteps(page, {
			testDate: '2026-06-12',
			endurance: { minutes: 15, seconds: 0 },
			upperBody: { value: 15 },
			trunk: { value: 70 },
		});
		await expect(page.getByText('1 felmérés pontozása akkor készül el')).toBeVisible();
		// The cached test is still shown as the latest scored one.
		await expect(totalRow(page)).toContainText('286 pont');

		await page.unroute('**/api/**');
		await page.reload();
		await expect(page.getByText('1 felmérés pontozása')).toHaveCount(0);
		await expect(summary(page)).not.toContainText('2026. jún. 1.');
	});
});

test('broken saved data falls back to the first-run wizard', async ({ page }) => {
	await page.addInitScript((key) => localStorage.setItem(key, '{not json'), STORAGE_KEY);
	await page.goto('/');
	await expect(wizardProgress(page)).toHaveText('1. lépés / 7');
});

test('an invalid saved profile is ignored', async ({ page }) => {
	await page.addInitScript(
		(key) => localStorage.setItem(key, JSON.stringify({ profile: { trainingId: 'nope', sex: 'x' }, sessions: 'bad' })),
		STORAGE_KEY,
	);
	await page.goto('/');
	await expect(wizardProgress(page)).toHaveText('1. lépés / 7');
});
