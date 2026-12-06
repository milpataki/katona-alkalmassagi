import Container from 'react-bootstrap/Container';
import Navbar from 'react-bootstrap/Navbar';
import { useI18n } from '../../i18n/I18nContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';

export function AppNavbar() {
	const { t } = useI18n();
	return (
		<Navbar className="border-bottom bg-body-tertiary mb-4">
			<Container>
				<Navbar.Brand as="h1" className="h5 mb-0">{t('app.title')}</Navbar.Brand>
				<div className="d-flex gap-2">
					<LanguageSwitcher />
					<ThemeSwitcher />
				</div>
			</Container>
		</Navbar>
	);
}
