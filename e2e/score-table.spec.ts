import { REFERENCE_STATE, expect, seedState, summary, test } from './helpers';

test.beforeEach(async ({ page }) => {
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');
});

test('an exercise opens its score table with the result highlighted', async ({ page }) => {
	await summary(page).getByRole('button', { name: /Kar-vállöv/ }).click();

	const dialog = page.getByRole('dialog', { name: 'Húzódzkodás' });
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText('F2 – Hivatásos / szerződéses állomány');
	await expect(dialog).toContainText('Korcsoport: 30–34');
	await expect(dialog).toContainText('A legutóbbi eredményed: 12 db → 70 pont');

	const current = dialog.locator('tbody tr[aria-current="true"]');
	await expect(current).toHaveCount(1);
	await expect(current.locator('td').nth(1)).toHaveText('70');

	await dialog.getByRole('button', { name: 'Bezárás' }).click();
	await expect(dialog).toBeHidden();
});

test('a timed exercise table shows minutes and seconds', async ({ page }) => {
	await summary(page).getByRole('button', { name: /Állóképesség/ }).click();

	const dialog = page.getByRole('dialog', { name: '3200 m síkfutás' });
	await expect(dialog).toContainText('A legutóbbi eredményed: 16:00 → 138 pont');
	await expect(dialog.locator('tbody tr[aria-current="true"] td').nth(1)).toHaveText('138');

	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
});
