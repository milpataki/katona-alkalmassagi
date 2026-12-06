import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useCallback, useContext, useEffect, useMemo, useState } from 'preact/hooks';
import { preferences } from '../data/storage';

export type Theme = 'light' | 'dark';

export const THEMES: readonly Theme[] = ['light', 'dark'];

interface ThemeValue {
	theme: Theme;
	setTheme(theme: Theme): void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

const DARK_QUERY = '(prefers-color-scheme: dark)';

const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark';

/** The operating system's colour scheme, kept up to date. */
function useSystemTheme(): Theme {
	const [systemDark, setSystemDark] = useState(() => window.matchMedia(DARK_QUERY).matches);
	useEffect(() => {
		const media = window.matchMedia(DARK_QUERY);
		const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
		media.addEventListener('change', onChange);
		return () => media.removeEventListener('change', onChange);
	}, []);
	return systemDark ? 'dark' : 'light';
}

/**
 * Light or dark theme. Until the user picks one, the theme silently follows the system;
 * an explicit choice is saved and wins from then on.
 */
export function ThemeProvider({ children }: { children: ComponentChildren }) {
	const [chosen, setChosen] = useState<Theme | null>(() => {
		const saved = preferences.get('theme');
		return isTheme(saved) ? saved : null;
	});
	const system = useSystemTheme();
	const theme = chosen ?? system;

	useEffect(() => {
		document.documentElement.setAttribute('data-bs-theme', theme);
	}, [theme]);

	const setTheme = useCallback((next: Theme) => {
		preferences.set('theme', next);
		setChosen(next);
	}, []);

	const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
	const value = useContext(ThemeContext);
	if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
	return value;
}
