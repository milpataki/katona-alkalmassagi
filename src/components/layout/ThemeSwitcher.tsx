import ToggleButton from 'react-bootstrap/ToggleButton';
import ToggleButtonGroup from 'react-bootstrap/ToggleButtonGroup';
import { useI18n } from '../../i18n/I18nContext';
import { THEMES, useTheme, type Theme } from '../../theme/ThemeContext';

// U+FE0E forces the text (monochrome) glyph, so both icons match.
const ICONS: Record<Theme, string> = { light: '☀︎', dark: '☾︎' };

export function ThemeSwitcher() {
	const { theme, setTheme } = useTheme();
	const { t } = useI18n();
	return (
		<ToggleButtonGroup
			type="radio"
			name="theme"
			value={theme}
			onChange={(value: Theme) => setTheme(value)}
			aria-label={t('nav.theme')}
			className="w-100"
		>
			{THEMES.map((option) => (
				<ToggleButton key={option} id={`theme-${option}`} value={option} variant="outline-secondary">
					<span aria-hidden="true" className="me-1">{ICONS[option]}</span>
					{t(`theme.${option}`)}
				</ToggleButton>
			))}
		</ToggleButtonGroup>
	);
}
