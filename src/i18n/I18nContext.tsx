import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useCallback, useContext, useEffect, useMemo, useState } from 'preact/hooks';
import { preferences } from '../data/storage';
import { en } from './en';
import { hu, type Dictionary, type TranslationKey } from './hu';

export type Language = 'hu' | 'en';

export const LANGUAGES: readonly Language[] = ['hu', 'en'];

const DICTIONARIES: Record<Language, Dictionary> = { hu, en };

type Params = Record<string, string | number>;

interface I18nValue {
	language: Language;
	setLanguage(language: Language): void;
	t(key: TranslationKey, params?: Params): string;
	formatDate(isoDate: string): string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function interpolate(template: string, params?: Params): string {
	if (!params) return template;
	return template.replace(/\{(\w+)\}/g, (match, name: string) =>
		name in params ? String(params[name]) : match,
	);
}

function initialLanguage(): Language {
	const saved = preferences.get('language');
	if (saved === 'hu' || saved === 'en') return saved;
	return navigator.language.toLowerCase().startsWith('hu') ? 'hu' : 'en';
}

export function I18nProvider({ children }: { children: ComponentChildren }) {
	const [language, setLanguageState] = useState<Language>(initialLanguage);

	useEffect(() => {
		document.documentElement.lang = language;
		document.title = DICTIONARIES[language]['app.title'];
	}, [language]);

	const setLanguage = useCallback((next: Language) => {
		preferences.set('language', next);
		setLanguageState(next);
	}, []);

	const value = useMemo<I18nValue>(() => {
		const dictionary = DICTIONARIES[language];
		const dateFormat = new Intl.DateTimeFormat(language === 'hu' ? 'hu-HU' : 'en-GB', { dateStyle: 'medium' });
		return {
			language,
			setLanguage,
			t: (key, params) => interpolate(dictionary[key], params),
			formatDate: (isoDate) => dateFormat.format(new Date(`${isoDate}T00:00:00`)),
		};
	}, [language, setLanguage]);

	return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
	const value = useContext(I18nContext);
	if (!value) throw new Error('useI18n must be used inside <I18nProvider>');
	return value;
}
