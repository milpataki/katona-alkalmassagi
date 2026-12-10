import { defineConfig } from 'vitest/config';

// Tests cover the pure domain/data layers, the score API and the build script, so they need neither the
// Preact plugin nor the app's Vite config (this keeps test runs independent of the dev server).
export default defineConfig({
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts', 'server/**/*.test.ts', 'scripts/**/*.test.ts'],
	},
});
