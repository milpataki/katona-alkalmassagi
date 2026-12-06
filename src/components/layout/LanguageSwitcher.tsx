import ToggleButton from 'react-bootstrap/ToggleButton';
import ToggleButtonGroup from 'react-bootstrap/ToggleButtonGroup';
import { LANGUAGES, useI18n, type Language } from '../../i18n/I18nContext';

export function LanguageSwitcher() {
	const { language, setLanguage, t } = useI18n();
	return (
		<ToggleButtonGroup
			type="radio"
			name="language"
			size="sm"
			value={language}
			onChange={(value: Language) => setLanguage(value)}
			aria-label={t('nav.language')}
		>
			{LANGUAGES.map((lang) => (
				<ToggleButton key={lang} id={`lang-${lang}`} value={lang} variant="outline-secondary">
					{lang.toUpperCase()}
				</ToggleButton>
			))}
		</ToggleButtonGroup>
	);
}
