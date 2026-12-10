import {
	REFERENCE_STATE,
	expect,
	fillExercise,
	fillTestSteps,
	formatDate,
	nextButton,
	seedState,
	summary,
	test,
	totalRow,
	wizardProgress,
	type SeedState,
} from './helpers';

const TWO_TESTS: SeedState = {
	...REFERENCE_STATE,
	sessions: [
		...REFERENCE_STATE.sessions,
		{
			id: '00000000-0000-4000-8000-000000000002',
			date: '2026-06-10',
			// 6 pull-ups: 0 points → 216, Nem felelt meg.
			results: [
				{ exerciseId: 'run3200', value: 960 },
				{ exerciseId: 'pullUp', value: 6 },
				{ exerciseId: 'sitUp', value: 60 },
			],
		},
	],
};

const sessionRows = (page: import('@playwright/test').Page) =>
	page.locator('.card').filter({ hasText: 'Korábbi felmérések' }).locator('tbody tr');

test('saved tests open on the results view', async ({ page }) => {
	await seedState(page, TWO_TESTS);
	await page.goto('/');

	await expect(page.getByRole('heading', { name: 'Eredményeid' })).toBeVisible();
	await expect(summary(page)).toContainText(`Legutóbbi felmérés: ${await formatDate(page, '2026-06-10')}`);
	await expect(totalRow(page)).toContainText('216 pont');

	// Newest first.
	const rows = sessionRows(page);
	await expect(rows).toHaveCount(2);
	await expect(rows.nth(0)).toContainText(await formatDate(page, '2026-06-10'));
	await expect(rows.nth(0)).toContainText('216');
	await expect(rows.nth(1)).toContainText('286');
	await expect(rows.nth(1).getByRole('img', { name: 'Jó' })).toBeVisible();
	await expect(page.getByRole('img', { name: /Halmozott oszlopdiagram/ })).toBeVisible();
});

test('a profile without tests shows the empty state', async ({ page }) => {
	await seedState(page, { ...REFERENCE_STATE, sessions: [] });
	await page.goto('/');
	await expect(page.getByText('Még nincs mentett felmérés.')).toBeVisible();
});

test('"Új felmérés" adds a test that becomes the latest', async ({ page }) => {
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');

	await page.getByRole('button', { name: 'Új felmérés' }).click();
	await expect(wizardProgress(page)).toHaveText('1. lépés / 4');
	await fillTestSteps(page, {
		testDate: '2026-06-12',
		endurance: { minutes: 16, seconds: 0 },
		// Push-ups instead of the default pull-ups.
		upperBody: { exerciseId: 'pushUp', value: 40 },
		trunk: { exerciseId: 'sitUp', value: 60 },
	});

	await expect(summary(page)).toContainText(`Legutóbbi felmérés: ${await formatDate(page, '2026-06-12')}`);
	await expect(summary(page).getByRole('button', { name: /Kar-vállöv/ })).toContainText('Ütemezett fekvőtámasz · 40 db');
	await expect(sessionRows(page)).toHaveCount(2);
});

test('"Mégse" in the new-test wizard returns to the results unchanged', async ({ page }) => {
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');

	await page.getByRole('button', { name: 'Új felmérés' }).click();
	await page.getByRole('button', { name: 'Mégse' }).click();
	await expect(page.getByRole('heading', { name: 'Eredményeid' })).toBeVisible();
	await expect(sessionRows(page)).toHaveCount(1);
});

test('deleting asks for confirmation', async ({ page }) => {
	await seedState(page, TWO_TESTS);
	await page.goto('/');
	const date = await formatDate(page, '2026-06-10');
	const deleteButton = page.getByRole('button', { name: `Törlés – ${date}` });

	page.once('dialog', (dialog) => dialog.dismiss());
	await deleteButton.click();
	await expect(sessionRows(page)).toHaveCount(2);

	page.once('dialog', (dialog) => {
		expect(dialog.message()).toContain(date);
		return dialog.accept();
	});
	await deleteButton.click();
	await expect(sessionRows(page)).toHaveCount(1);
	// The remaining test is the latest again.
	await expect(totalRow(page)).toContainText('286 pont');
});

test('editing a test updates its score', async ({ page }) => {
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');

	await page.getByRole('button', { name: `Szerkesztés – ${await formatDate(page, '2026-06-01')}` }).click();
	const dialog = page.getByRole('dialog', { name: 'Felmérés szerkesztése' });
	await expect(dialog).toBeVisible();
	await expect(page.locator('#edit-upperBody-value')).toHaveValue('12');

	await fillExercise(page, 'edit-upperBody', { value: 6 });
	await dialog.getByRole('button', { name: 'Mentés' }).click();

	await expect(dialog).toBeHidden();
	await expect(totalRow(page)).toContainText('216 pont');
	await expect(summary(page).locator('.badge')).toHaveText('✗ Nem felelt meg');
});

test('an emptied value cannot be saved', async ({ page }) => {
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');

	await page.getByRole('button', { name: `Szerkesztés – ${await formatDate(page, '2026-06-01')}` }).click();
	const dialog = page.getByRole('dialog', { name: 'Felmérés szerkesztése' });
	await page.locator('#edit-trunk-value').fill('');
	await expect(dialog.getByRole('button', { name: 'Mentés' })).toBeDisabled();
	await dialog.getByRole('button', { name: 'Mégse' }).click();
	await expect(dialog).toBeHidden();
	await expect(totalRow(page)).toContainText('286 pont');
});

test('the profile can be changed from the menu', async ({ page }) => {
	await seedState(page, REFERENCE_STATE);
	await page.goto('/');

	await page.getByRole('button', { name: 'Menü megnyitása' }).click();
	await page.getByRole('button', { name: 'Adatok módosítása' }).click();
	await expect(wizardProgress(page)).toHaveText('1. lépés / 3');

	await page.getByRole('button', { name: /^F2 – / }).click();
	await page.getByRole('button', { name: 'Nő', exact: true }).click();
	await page.getByRole('textbox', { name: 'Mikor születtél?' }).fill('1990-01-01');
	await page.getByRole('button', { name: 'Mentés' }).click();

	await expect(page.getByText('Nő · 36 éves')).toBeVisible();
	// The same results now score against the female 35–39 tables.
	await expect(totalRow(page)).not.toContainText('286 pont');
	await expect(sessionRows(page)).toHaveCount(1);
});

test('the menu offers no profile editing during the first-run wizard', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Menü megnyitása' }).click();
	await expect(page.getByRole('dialog', { name: 'Menü' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Adatok módosítása' })).toHaveCount(0);
	await expect(nextButton(page)).toBeAttached();
});
