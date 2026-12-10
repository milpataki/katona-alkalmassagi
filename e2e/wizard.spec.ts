import {
	REFERENCE,
	completeWizard,
	expect,
	fillProfileSteps,
	nextButton,
	summary,
	test,
	totalRow,
	wizardProgress,
} from './helpers';

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('a first visit starts the wizard', async ({ page }) => {
	await expect(page.getByRole('heading', { name: 'Katonai fizikai alkalmasság' })).toBeVisible();
	await expect(wizardProgress(page)).toHaveText('1. lépés / 7');
	await expect(page.getByRole('heading', { name: 'Milyen felmérésre készülsz?' })).toBeVisible();
	// Nothing to go back to and nothing to cancel on the first run.
	await expect(page.getByRole('button', { name: 'Vissza' })).toBeDisabled();
});

test('"Tovább" stays disabled until the step is answered', async ({ page }) => {
	await page.getByRole('button', { name: /^F2 – / }).click();
	await page.getByRole('button', { name: 'Férfi', exact: true }).click();
	await expect(wizardProgress(page)).toHaveText('3. lépés / 7');
	await expect(nextButton(page)).toBeDisabled();
	await page.getByRole('textbox', { name: 'Mikor születtél?' }).fill('1996-03-15');
	await expect(nextButton(page)).toBeEnabled();
});

test('an age outside the score tables shows a warning', async ({ page }) => {
	await fillProfileSteps(page, { ...REFERENCE, birthDate: '2015-01-01' });
	await expect(page.getByText(/A ponttáblázatok 18–65 év közötti korra vonatkoznak/)).toBeVisible();
});

test('"Vissza" goes to the previous step and keeps the answer', async ({ page }) => {
	await fillProfileSteps(page, REFERENCE);
	await nextButton(page).click();
	await expect(page.getByRole('textbox', { name: 'A felmérés dátuma:' })).toBeVisible();
	await page.getByRole('button', { name: 'Vissza' }).click();
	await expect(page.getByRole('textbox', { name: 'Mikor születtél?' })).toHaveValue('1996-03-15');
});

test('a passing F2 test shows its points, verdict and rating', async ({ page }) => {
	await completeWizard(page, REFERENCE);

	await expect(page.getByText('F2 – Hivatásos / szerződéses állomány', { exact: true })).toBeVisible();
	await expect(page.getByText('Férfi · 30 éves')).toBeVisible();

	const card = summary(page);
	await expect(card.getByRole('button', { name: /Állóképesség/ })).toContainText('138 pont');
	await expect(card.getByRole('button', { name: /Kar-vállöv/ })).toContainText('70 pont');
	await expect(card.getByRole('button', { name: /Törzs-láb/ })).toContainText('78 pont');
	await expect(totalRow(page)).toContainText('286 pont');
	await expect(card.locator('.badge')).toHaveText('✓ Megfelelt');
	await expect(card.getByRole('img', { name: 'Jó' })).toBeVisible();
});

test('a group below its minimum fails the test', async ({ page }) => {
	// 6 pull-ups is below the lowest threshold (7 → 30 points), so the group scores 0.
	await completeWizard(page, { ...REFERENCE, upperBody: { exerciseId: 'pullUp', value: 6 } });

	const card = summary(page);
	await expect(card.getByRole('button', { name: /Kar-vállöv/ }).locator('.text-danger-emphasis')).toHaveText('0 pont');
	await expect(totalRow(page)).toContainText('216 pont');
	await expect(card.locator('.badge')).toHaveText('✗ Nem felelt meg');
});

test('the reserve assessment is scored without a verdict', async ({ page }) => {
	await completeWizard(page, { ...REFERENCE, training: 'reserve' });
	await expect(totalRow(page)).toContainText('286 pont');
	await expect(summary(page).locator('.badge')).toHaveText('– Nincs minimum');
});
