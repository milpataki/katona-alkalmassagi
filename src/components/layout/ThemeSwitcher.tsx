import Button from 'react-bootstrap/Button';
import { useI18n } from '../../i18n/I18nContext';
import { useTheme } from '../../theme/ThemeContext';
import { Icon } from '../common/Icon';

/** Navbar button that switches between the light and dark theme. */
export function ThemeSwitcher() {
	const { theme, setTheme } = useTheme();
	const { t } = useI18n();
	const next = theme === 'dark' ? 'light' : 'dark';
	const label = t(`theme.switchTo.${next}`);
	return (
		<Button variant="outline-secondary" aria-label={label} title={label} onClick={() => setTheme(next)}>
			<Icon name="color-mode" />
		</Button>
	);
}
