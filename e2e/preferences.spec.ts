import { REFERENCE, REFERENCE_STATE, completeWizard, expect, seedState, test, totalRow } from './helpers';

test('the language can be switched to English and is remembered', async ({ page }) => {
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('lang', 'hu');

	await page.getByRole('button', { name: 'Menü megnyitása' }).click();
	await page.locator('label[for="lang-en"]').click();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page).toHaveTitle('Military physical fitness');
	await page.getByRole('button', { name: 'Close' }).click();

	await expect(page.getByRole('heading', { name: 'Your results' })).toBeVisible();
	await expect(page.getByText('Male · Age 30')).toBeVisible();

	await page.reload();
	await expect(page.getByRole('heading', { name: 'Your results' })).toBeVisible();
});

test.describe('with an English browser', () => {
	test.use({ locale: 'en-US' });

	test('starts in English', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
	});
});

test('the theme can be switched and is remembered', async ({ page }) => {
	await page.goto('/');
	const html = page.locator('html');
	await expect(html).toHaveAttribute('data-bs-theme', 'light');

	await page.getByRole('button', { name: 'Váltás sötét témára' }).click();
	await expect(html).toHaveAttribute('data-bs-theme', 'dark');
	await expect(page.getByRole('button', { name: 'Váltás világos témára' })).toBeVisible();

	await page.reload();
	await expect(html).toHaveAttribute('data-bs-theme', 'dark');
});

test.describe('with a dark system theme', () => {
	test.use({ colorScheme: 'dark' });

	test('follows the system theme', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
	});
});

test('results survive a reload', async ({ page }) => {
	await page.goto('/');
	await completeWizard(page, REFERENCE);
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Eredményeid' })).toBeVisible();
	await expect(totalRow(page)).toContainText('286 pont');
});

test('without Supabase settings the app offers no login', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Menü megnyitása' }).click();
	await expect(page.getByRole('dialog', { name: 'Menü' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Bejelentkezés' })).toHaveCount(0);
});
