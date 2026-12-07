import { useEffect, useState } from 'preact/hooks';
import Container from 'react-bootstrap/Container';
import { PasskeyPrompt } from './components/auth/PasskeyPrompt';
import { AppNavbar } from './components/layout/AppNavbar';
import { ResultsView } from './components/results/ResultsView';
import { Wizard, type WizardResult } from './components/wizard/Wizard';
import type { WizardMode } from './components/wizard/wizardModel';
import { newId } from './domain/id';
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

	const [showTables, setShowTables] = useState(false);

	// A profile can arrive later, from the account after logging in: leave the first-run wizard then.
	useEffect(() => {
		if (profile && view.kind === 'wizard' && view.mode === 'full') setView({ kind: 'results' });
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [profile]);

	const editProfile = () => setView({ kind: 'wizard', mode: 'profile' });
	// Profile actions only from the results view: the wizard asks the profile questions itself.
	const onResults = profile !== null && view.kind === 'results';

	const handleComplete = ({ profile: nextProfile, test }: WizardResult) => {
		setProfile(nextProfile);
		if (test) addSession({ id: newId(), date: test.date, results: test.results });
		setView({ kind: 'results' });
	};

	return (
		<>
			<AppNavbar
				onEditProfile={onResults ? editProfile : undefined}
				onShowTables={onResults ? () => setShowTables(true) : undefined}
			/>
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
							showTables={showTables}
							onHideTables={() => setShowTables(false)}
						/>
					)}
				</ScoreTablesProvider>
				<PasskeyPrompt />
				<footer className="mt-5 small text-body-secondary">{t('app.source')}</footer>
			</Container>
		</>
	);
}
