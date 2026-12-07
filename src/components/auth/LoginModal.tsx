import { useState } from 'preact/hooks';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Modal from 'react-bootstrap/Modal';
import { useAuth, type AuthResult } from '../../auth/AuthContext';
import { useI18n } from '../../i18n/I18nContext';

interface LoginModalProps {
	show: boolean;
	onClose(): void;
}

type Step = { kind: 'choose' } | { kind: 'sent'; email: string };

/** Login: passkey (when the browser supports it) or a one-time link sent by email. */
export function LoginModal({ show, onClose }: LoginModalProps) {
	const { t } = useI18n();
	const { passkeysSupported, sendLoginEmail, signInWithPasskey } = useAuth();
	const [step, setStep] = useState<Step>({ kind: 'choose' });
	const [email, setEmail] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const close = () => {
		setStep({ kind: 'choose' });
		setError(null);
		onClose();
	};

	const report = (result: AuthResult) => {
		if (!result.ok && !result.cancelled) setError(t('auth.login.failed', { message: result.message ?? '' }));
	};

	const loginWithPasskey = async () => {
		setError(null);
		setBusy(true);
		const result = await signInWithPasskey();
		setBusy(false);
		if (result.ok) close();
		else report(result);
	};

	const sendLink = async (e: Event) => {
		e.preventDefault();
		setError(null);
		setBusy(true);
		const address = email.trim();
		const result = await sendLoginEmail(address);
		setBusy(false);
		if (result.ok) setStep({ kind: 'sent', email: address });
		else report(result);
	};

	return (
		<Modal show={show} onHide={close} centered>
			<Modal.Header closeButton closeLabel={t('common.close')}>
				<Modal.Title as="h2" className="h5">{t('auth.login.title')}</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				{error && <Alert variant="danger" className="py-2">{error}</Alert>}

				{step.kind === 'sent' ? (
					<>
						<Alert variant="success" role="status">{t('auth.login.sent', { email: step.email })}</Alert>
						<Button variant="link" className="px-0" onClick={() => setStep({ kind: 'choose' })}>
							{t('auth.login.resend')}
						</Button>
					</>
				) : (
					<>
						<p className="text-body-secondary">{t('auth.login.intro')}</p>
						{passkeysSupported && (
							<>
								<Button variant="primary" className="w-100" disabled={busy} onClick={loginWithPasskey}>
									<i className="codicon codicon-key me-2" aria-hidden="true" />
									{t('auth.login.passkey')}
								</Button>
								<p className="text-center text-body-secondary small my-3">{t('auth.login.or')}</p>
							</>
						)}
						<Form onSubmit={sendLink}>
							<Form.Group className="mb-3" controlId="login-email">
								<Form.Label>{t('auth.login.email')}</Form.Label>
								<Form.Control
									type="email"
									required
									autoComplete="email webauthn"
									value={email}
									onInput={(e) => setEmail((e.currentTarget as HTMLInputElement).value)}
								/>
							</Form.Group>
							<Button
								type="submit"
								variant={passkeysSupported ? 'outline-primary' : 'primary'}
								className="w-100"
								disabled={busy || email.trim() === ''}
							>
								<i className="codicon codicon-mail me-2" aria-hidden="true" />
								{busy ? t('auth.login.sending') : t('auth.login.sendLink')}
							</Button>
						</Form>
					</>
				)}
			</Modal.Body>
		</Modal>
	);
}
