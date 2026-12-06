import Dropdown from 'react-bootstrap/Dropdown';
import { useI18n } from '../../i18n/I18nContext';
import { THEME_PREFERENCES, useTheme, type ThemePreference } from '../../theme/ThemeContext';

const ICONS: Record<ThemePreference, string> = { light: '☀', dark: '☾', system: '◐' };

export function ThemeSwitcher() {
	const { preference, setPreference } = useTheme();
	const { t } = useI18n();
	return (
		<Dropdown align="end">
			<Dropdown.Toggle size="sm" variant="outline-secondary" aria-label={t('nav.theme')}>
				<span aria-hidden="true">{ICONS[preference]}</span> {t(`theme.${preference}`)}
			</Dropdown.Toggle>
			<Dropdown.Menu>
				{THEME_PREFERENCES.map((p) => (
					<Dropdown.Item key={p} as="button" active={p === preference} onClick={() => setPreference(p)}>
						<span aria-hidden="true" className="me-2">{ICONS[p]}</span>
						{t(`theme.${p}`)}
					</Dropdown.Item>
				))}
			</Dropdown.Menu>
		</Dropdown>
	);
}
