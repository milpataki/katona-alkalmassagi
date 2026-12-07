import { defineConfig } from 'vitest/config';

// Tests cover the pure domain/data layers and the build script, so they need neither the
// Preact plugin nor the app's Vite config (this keeps test runs independent of the dev server).
export default defineConfig({
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
	},
});
