import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import Alert from 'react-bootstrap/Alert';
import Spinner from 'react-bootstrap/Spinner';
import { loadScoreTables } from '../data/scoreTableRepository';
import type { ScoreTables } from '../domain/types';
import { useI18n } from '../i18n/I18nContext';

const ScoreTablesContext = createContext<ScoreTables | null>(null);

type LoadState =
	| { status: 'loading' }
	| { status: 'error'; message: string }
	| { status: 'ready'; tables: ScoreTables };

/** Loads the score table CSVs at app start and renders children once they are available. */
export function ScoreTablesProvider({ children }: { children: ComponentChildren }) {
	const { t } = useI18n();
	const [state, setState] = useState<LoadState>({ status: 'loading' });

	useEffect(() => {
		let cancelled = false;
		loadScoreTables()
			.then((tables) => !cancelled && setState({ status: 'ready', tables }))
			.catch((error: unknown) =>
				!cancelled && setState({ status: 'error', message: error instanceof Error ? error.message : String(error) }),
			);
		return () => {
			cancelled = true;
		};
	}, []);

	if (state.status === 'loading') {
		return (
			<div className="d-flex align-items-center gap-2 py-5 justify-content-center" role="status">
				<Spinner animation="border" size="sm" /> {t('common.loading')}
			</div>
		);
	}
	if (state.status === 'error') {
		return <Alert variant="danger">{t('common.loadError', { message: state.message })}</Alert>;
	}
	return <ScoreTablesContext.Provider value={state.tables}>{children}</ScoreTablesContext.Provider>;
}

export function useScoreTables(): ScoreTables {
	const value = useContext(ScoreTablesContext);
	if (!value) throw new Error('useScoreTables must be used inside <ScoreTablesProvider>');
	return value;
}
