import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useCallback, useContext, useEffect, useMemo, useState } from 'preact/hooks';
import { preferences } from '../data/storage';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system'];

interface ThemeValue {
	preference: ThemePreference;
	resolved: ResolvedTheme;
	setPreference(preference: ThemePreference): void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

const DARK_QUERY = '(prefers-color-scheme: dark)';

function initialPreference(): ThemePreference {
	const saved = preferences.get('theme');
	return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
}

function useSystemTheme(): ResolvedTheme {
	const [systemDark, setSystemDark] = useState(() => window.matchMedia(DARK_QUERY).matches);
	useEffect(() => {
		const media = window.matchMedia(DARK_QUERY);
		const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
		media.addEventListener('change', onChange);
		return () => media.removeEventListener('change', onChange);
	}, []);
	return systemDark ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ComponentChildren }) {
	const [preference, setPreferenceState] = useState<ThemePreference>(initialPreference);
	const system = useSystemTheme();
	const resolved: ResolvedTheme = preference === 'system' ? system : preference;

	useEffect(() => {
		document.documentElement.setAttribute('data-bs-theme', resolved);
	}, [resolved]);

	const setPreference = useCallback((next: ThemePreference) => {
		preferences.set('theme', next);
		setPreferenceState(next);
	}, []);

	const value = useMemo(() => ({ preference, resolved, setPreference }), [preference, resolved, setPreference]);
	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
	const value = useContext(ThemeContext);
	if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
	return value;
}
