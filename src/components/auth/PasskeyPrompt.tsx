import { useEffect, useState } from 'preact/hooks';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Modal from 'react-bootstrap/Modal';
import { useAuth } from '../../auth/AuthContext';
import { preferences } from '../../data/storage';
import { useI18n } from '../../i18n/I18nContext';

const dismissKey = (userId: string) => `passkeyPromptDismissed:${userId}`;

type State = 'hidden' | 'asking' | 'saving' | 'saved' | { error: string };

/**
 * After a login, offers to store a passkey when the browser supports it and the account
 * has none yet. "Not now" is remembered per account in this browser.
 */
export function PasskeyPrompt() {
	const { t } = useI18n();
	const { user, passkeysSupported, countPasskeys, registerPasskey } = useAuth();
	const [state, setState] = useState<State>('hidden');
	const userId = user?.id ?? null;

	useEffect(() => {
		setState('hidden');
		if (!userId || !passkeysSupported || preferences.get(dismissKey(userId))) return;
		let cancelled = false;
		countPasskeys().then((count) => {
			if (!cancelled && count === 0) setState('asking');
		});
		return () => {
			cancelled = true;
		};
		// countPasskeys changes identity with every auth render; the user id is what matters.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [userId, passkeysSupported]);

	const later = () => {
		if (userId) preferences.set(dismissKey(userId), '1');
		setState('hidden');
	};

	const save = async () => {
		setState('saving');
		const result = await registerPasskey();
		if (result.ok) setState('saved');
		else if (result.cancelled) setState('asking');
		else setState({ error: result.message ?? '' });
	};

	return (
		<Modal show={state !== 'hidden'} onHide={state === 'saved' ? () => setState('hidden') : later} centered>
			<Modal.Header closeButton closeLabel={t('common.close')}>
				<Modal.Title as="h2" className="h5">
					<i className="codicon codicon-key me-2" aria-hidden="true" />
					{t('auth.passkeyPrompt.title')}
				</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				{state === 'saved' ? (
					<Alert variant="success" role="status" className="mb-0">{t('auth.passkeyPrompt.saved')}</Alert>
				) : (
					<>
						{typeof state === 'object' && (
							<Alert variant="danger" className="py-2">{t('auth.passkeyPrompt.failed', { message: state.error })}</Alert>
						)}
						<p className="mb-0">{t('auth.passkeyPrompt.body')}</p>
					</>
				)}
			</Modal.Body>
			<Modal.Footer>
				{state === 'saved' ? (
					<Button variant="primary" onClick={() => setState('hidden')}>{t('common.close')}</Button>
				) : (
					<>
						<Button variant="outline-secondary" onClick={later} disabled={state === 'saving'}>
							{t('auth.passkeyPrompt.later')}
						</Button>
						<Button variant="primary" onClick={save} disabled={state === 'saving'}>
							{t('auth.passkeyPrompt.save')}
						</Button>
					</>
				)}
			</Modal.Footer>
		</Modal>
	);
}
