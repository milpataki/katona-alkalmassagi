import ToggleButton from 'react-bootstrap/ToggleButton';
import ToggleButtonGroup from 'react-bootstrap/ToggleButtonGroup';
import { LANGUAGES, useI18n, type Language } from '../../i18n/I18nContext';

/** Each language is named in itself, so it can be found whatever the current language is. */
const NATIVE_NAMES: Record<Language, string> = { hu: 'Magyar', en: 'English' };

export function LanguageSwitcher() {
	const { language, setLanguage, t } = useI18n();
	return (
		<ToggleButtonGroup
			type="radio"
			name="language"
			value={language}
			onChange={(value: Language) => setLanguage(value)}
			aria-label={t('nav.language')}
			className="w-100"
		>
			{LANGUAGES.map((lang) => (
				<ToggleButton key={lang} id={`lang-${lang}`} value={lang} variant="outline-secondary" lang={lang}>
					{NATIVE_NAMES[lang]}
				</ToggleButton>
			))}
		</ToggleButtonGroup>
	);
}
