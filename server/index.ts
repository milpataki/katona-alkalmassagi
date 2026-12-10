/**
 * Production server: the score API at /api and the built app (dist/) for everything else.
 *   npm run build && npm start
 * Environment: PORT (default 3000), API_CORS_ORIGIN (only when the app is hosted on another origin).
 */
import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApi } from './app.ts';
import { loadScoreTables } from './domain/scoreTables.ts';

const port = Number(process.env.PORT ?? 3000);
const distDir = fileURLToPath(new URL('../dist/', import.meta.url));

const server = express();
server.disable('x-powered-by');
server.use('/api', createApi({ tables: loadScoreTables(), corsOrigin: process.env.API_CORS_ORIGIN }));

if (existsSync(distDir)) {
	server.use(express.static(distDir, { index: 'index.html' }));
	// The app has no client-side routes, so only the root needs index.html.
} else {
	console.warn('dist/ not found: serving the API only (run `npm run build` for the app).');
}

server.listen(port, () => {
	console.log(`Listening on http://localhost:${port} (API at /api)`);
});
