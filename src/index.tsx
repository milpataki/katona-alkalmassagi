import { render } from 'preact';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@vscode/codicons/dist/codicon.css';
import { App } from './App';
import { I18nProvider } from './i18n/I18nContext';
import { AppStateProvider } from './state/AppStateContext';
import { ThemeProvider } from './theme/ThemeContext';

render(
	<ThemeProvider>
		<I18nProvider>
			<AppStateProvider>
				<App />
			</AppStateProvider>
		</I18nProvider>
	</ThemeProvider>,
	document.getElementById('app')!,
);
