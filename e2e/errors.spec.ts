import { STORAGE_KEY, expect, test, wizardProgress } from './helpers';

test('a failed score table download shows an error', async ({ page }) => {
	await page.route('**/data/*.csv', (route) => route.abort());
	await page.goto('/');
	await expect(page.getByRole('alert')).toContainText('Nem sikerült betölteni a ponttáblázatokat');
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
