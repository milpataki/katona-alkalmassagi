import { render } from 'preact';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@vscode/codicons/dist/codicon.css';
import './index.css';
import { App } from './App';
import { AuthProvider } from './auth/AuthContext';
import { I18nProvider } from './i18n/I18nContext';
import { AppStateProvider } from './state/AppStateContext';
import { ThemeProvider } from './theme/ThemeContext';

render(
	<ThemeProvider>
		<I18nProvider>
			<AuthProvider>
				<AppStateProvider>
					<App />
				</AppStateProvider>
			</AuthProvider>
		</I18nProvider>
	</ThemeProvider>,
	document.getElementById('app')!,
);
