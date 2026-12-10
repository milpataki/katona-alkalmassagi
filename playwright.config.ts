import { defineConfig, devices } from '@playwright/test';

const PORT = 5174;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	// On GitHub Actions failures also show up as annotations on the PR.
	reporter: process.env.CI
		? [['list'], ['github'], ['html', { open: 'never' }]]
		: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL,
		locale: 'hu-HU',
		colorScheme: 'light',
		timezoneId: 'Europe/Budapest',
		trace: 'on-first-retry',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		// Own port, and --bypass-lock so it can run next to a normal `npm run dev`.
		command: `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
		url: baseURL,
		reuseExistingServer: !process.env.CI,
		// The tests cover the local-only app: empty values override .env.local, so login stays off.
		env: { VITE_PUBLIC_SUPABASE_URL: '', VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' },
	},
});
