import { useState } from 'preact/hooks';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Spinner from 'react-bootstrap/Spinner';
import { useAuth } from '../../auth/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { useAppState, type SyncStatus } from '../../state/AppStateContext';

interface AccountSectionProps {
	/** Opens the login dialog (the menu closes first). */
	onLogin(): void;
}

const SYNC_TEXT = {
	syncing: 'auth.sync.syncing',
	synced: 'auth.sync.synced',
	error: 'auth.sync.error',
} as const satisfies Partial<Record<SyncStatus, string>>;

/** Menu section: login button, or the signed-in account with sync state, passkey and logout. */
export function AccountSection({ onLogin }: AccountSectionProps) {
	const { t } = useI18n();
	const { status, user, passkeysSupported, registerPasskey, signOut } = useAuth();
	const { syncStatus } = useAppState();
	const [passkeyMessage, setPasskeyMessage] = useState<{ ok: boolean; text: string } | null>(null);

	if (status === 'disabled' || status === 'loading') return null;

	if (status === 'signedOut') {
		return (
			<Button variant="primary" onClick={onLogin}>
				<i className="codicon codicon-account me-2" aria-hidden="true" />
				{t('auth.login')}
			</Button>
		);
	}

	const addPasskey = async () => {
		setPasskeyMessage(null);
		const result = await registerPasskey();
		if (result.ok) setPasskeyMessage({ ok: true, text: t('auth.passkeyPrompt.saved') });
		else if (!result.cancelled) setPasskeyMessage({ ok: false, text: t('auth.passkeyPrompt.failed', { message: result.message ?? '' }) });
	};

	return (
		<section className="d-flex flex-column gap-2">
			<h3 className="h6 text-body-secondary mb-0">{t('nav.account')}</h3>
			<div className="text-break">{t('auth.signedInAs', { email: user?.email ?? '' })}</div>
			{syncStatus !== 'local' && (
				<small className={syncStatus === 'error' ? 'text-danger-emphasis' : 'text-body-secondary'} role="status">
					{syncStatus === 'syncing' && <Spinner animation="border" size="sm" className="me-1" />}
					{t(SYNC_TEXT[syncStatus])}
				</small>
			)}
			{passkeysSupported && (
				<Button variant="outline-secondary" size="sm" onClick={addPasskey}>
					<i className="codicon codicon-key me-2" aria-hidden="true" />
					{t('auth.addPasskey')}
				</Button>
			)}
			{passkeyMessage && (
				<Alert variant={passkeyMessage.ok ? 'success' : 'danger'} className="py-2 mb-0 small">{passkeyMessage.text}</Alert>
			)}
			<Button variant="outline-danger" size="sm" onClick={() => void signOut()}>
				<i className="codicon codicon-sign-out me-2" aria-hidden="true" />
				{t('auth.logout')}
			</Button>
		</section>
	);
}
