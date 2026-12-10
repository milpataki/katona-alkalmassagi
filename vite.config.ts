import preact from '@preact/preset-vite';
import { join } from 'node:path';
import { defineConfig, type Plugin, type PreviewServer, type ViteDevServer } from 'vite';
import { createApi } from './server/app.ts';
import { loadScoreTables } from './server/domain/scoreTables.ts';

/** Serves the score API at /api from the dev and preview servers, so no second process is needed. */
function scoreApi(): Plugin {
	// Must return nothing: Vite runs a returned function as a post-middleware hook.
	const mount = (server: ViteDevServer | PreviewServer): void => {
		server.middlewares.use('/api', createApi({ tables: loadScoreTables(join(server.config.root, 'server', 'data')) }));
	};
	return { name: 'score-api', configureServer: mount, configurePreviewServer: mount };
}

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [preact(), scoreApi()],
});
