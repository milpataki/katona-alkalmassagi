import type { ExerciseGroup } from '../../domain/types';
import type { ResolvedTheme } from '../../theme/ThemeContext';

/**
 * Categorical slots 1–3 of the reference data-viz palette, one per exercise group.
 * Validated (CVD + normal-vision separation) for both the light and the dark surface.
 * Colour follows the group, never its position in the stack.
 */
const SERIES: Record<ResolvedTheme, Record<ExerciseGroup, string>> = {
	light: { endurance: '#257de0', upperBody: '#f47230', trunk: '#00b894' },
	dark: { endurance: '#338ced', upperBody: '#e76624', trunk: '#00a888' },
};

/** Chart chrome matched to Bootstrap's body colours. */
const CHROME: Record<ResolvedTheme, { surface: string; text: string; grid: string; reference: string }> = {
	light: { surface: '#ffffff', text: '#5c636a', grid: '#e9ecef', reference: '#495057' },
	dark: { surface: '#212529', text: '#adb5bd', grid: '#343a40', reference: '#ced4da' },
};

export const seriesColor = (theme: ResolvedTheme, group: ExerciseGroup): string => SERIES[theme][group];
export const chartChrome = (theme: ResolvedTheme) => CHROME[theme];
