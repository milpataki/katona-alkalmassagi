import { REFERENCE_STATE, STORAGE_KEY, expect, seedState, summary, test, totalRow, wizardProgress } from './helpers';

test('without the API the app shows an error', async ({ page }) => {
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

test('a failed score table request shows an error in the table', async ({ page }) => {
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');
	await expect(totalRow(page)).toContainText('286 pont');

	await page.route('**/api/tables/**', (route) => route.abort());
	await summary(page).getByRole('button', { name: /Kar-vállöv/ }).click();
	await expect(page.getByRole('dialog', { name: 'Húzódzkodás' })).toContainText('Nem sikerült betölteni a ponttáblázatot');
});

test('nothing from the API is kept in the browser', async ({ page }) => {
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');
	await expect(totalRow(page)).toContainText('286 pont');
	const keys = await page.evaluate(() => Object.keys(localStorage));
	expect(keys.filter((key) => key.includes(':api'))).toEqual([]);

	// Without the server a reload cannot show the results any more.
	await page.route('**/api/**', (route) => route.abort());
	await page.reload();
	await expect(page.getByRole('alert')).toContainText('Nem sikerült betölteni');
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
