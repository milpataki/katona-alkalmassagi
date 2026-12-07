import { useState } from 'preact/hooks';
import Button from 'react-bootstrap/Button';
import Container from 'react-bootstrap/Container';
import Navbar from 'react-bootstrap/Navbar';
import Offcanvas from 'react-bootstrap/Offcanvas';
import { useI18n } from '../../i18n/I18nContext';
import { LoginModal } from '../auth/LoginModal';
import { AccountSection } from './AccountSection';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';

interface AppNavbarProps {
	/** Opens the profile editor; the menu item is hidden when undefined (e.g. no profile yet). */
	onEditProfile?(): void;
	/** Opens the score tables; the menu item is hidden when undefined. */
	onShowTables?(): void;
}

/** Top bar with a hamburger menu holding the settings. */
export function AppNavbar({ onEditProfile, onShowTables }: AppNavbarProps) {
	const { t } = useI18n();
	const [open, setOpen] = useState(false);
	const [loginOpen, setLoginOpen] = useState(false);

	/** Closes the menu before running a menu action. */
	const closeThen = (action?: () => void) => () => {
		setOpen(false);
		action?.();
	};

	return (
		<Navbar expand={false} className="border-bottom bg-body-tertiary mb-4">
			<Container>
				<Navbar.Brand as="h1" className="h5 mb-0">{t('app.title')}</Navbar.Brand>
				<Button
					variant="outline-secondary"
					className="navbar-toggler"
					aria-label={t('nav.openMenu')}
					aria-controls="app-menu"
					aria-expanded={open}
					onClick={() => setOpen(true)}
				>
					<span className="navbar-toggler-icon" />
				</Button>
			</Container>

			<Offcanvas id="app-menu" show={open} onHide={() => setOpen(false)} placement="end" aria-labelledby="app-menu-title">
				<Offcanvas.Header closeButton closeLabel={t('common.close')}>
					<Offcanvas.Title as="h2" className="h5" id="app-menu-title">{t('nav.menu')}</Offcanvas.Title>
				</Offcanvas.Header>
				<Offcanvas.Body className="d-flex flex-column gap-4">
					<AccountSection onLogin={closeThen(() => setLoginOpen(true))} />
					{onEditProfile && (
						<Button variant="outline-primary" onClick={closeThen(onEditProfile)}>
							{t('nav.editProfile')}
						</Button>
					)}
					{onShowTables && (
						<Button variant="outline-primary" onClick={closeThen(onShowTables)}>
							{t('nav.showTables')}
						</Button>
					)}
					<section>
						<h3 className="h6 text-body-secondary">{t('nav.language')}</h3>
						<LanguageSwitcher />
					</section>
					<section>
						<h3 className="h6 text-body-secondary">{t('nav.theme')}</h3>
						<ThemeSwitcher />
					</section>
				</Offcanvas.Body>
			</Offcanvas>

			<LoginModal show={loginOpen} onClose={() => setLoginOpen(false)} />
		</Navbar>
	);
}
