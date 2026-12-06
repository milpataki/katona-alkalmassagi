import { useState } from 'preact/hooks';
import Container from 'react-bootstrap/Container';
import { newId } from './components/common/format';
import { AppNavbar } from './components/layout/AppNavbar';
import { ResultsView } from './components/results/ResultsView';
import { Wizard, type WizardResult } from './components/wizard/Wizard';
import type { WizardMode } from './components/wizard/wizardModel';
import { useI18n } from './i18n/I18nContext';
import { useAppState } from './state/AppStateContext';
import { ScoreTablesProvider } from './state/ScoreTablesContext';

type View = { kind: 'results' } | { kind: 'wizard'; mode: WizardMode };

export function App() {
	const { t } = useI18n();
	const { profile, setProfile, addSession } = useAppState();
	const [view, setView] = useState<View>(() =>
		profile ? { kind: 'results' } : { kind: 'wizard', mode: 'full' },
	);

	const handleComplete = ({ profile: nextProfile, test }: WizardResult) => {
		setProfile(nextProfile);
		if (test) addSession({ id: newId(), date: test.date, results: test.results });
		setView({ kind: 'results' });
	};

	return (
		<>
			<AppNavbar />
			<Container as="main" className="pb-5">
				<ScoreTablesProvider>
					{view.kind === 'wizard' || !profile ? (
						<Wizard
							key={view.kind === 'wizard' ? view.mode : 'full'}
							mode={view.kind === 'wizard' ? view.mode : 'full'}
							initialProfile={profile}
							onComplete={handleComplete}
							onCancel={profile ? () => setView({ kind: 'results' }) : undefined}
						/>
					) : (
						<ResultsView
							profile={profile}
							onNewTest={() => setView({ kind: 'wizard', mode: 'test' })}
							onEditProfile={() => setView({ kind: 'wizard', mode: 'profile' })}
						/>
					)}
				</ScoreTablesProvider>
				<footer className="mt-5 small text-body-secondary">{t('app.source')}</footer>
			</Container>
		</>
	);
}
