/** Name of a VS Code codicon, e.g. "edit" or "trash" (see @vscode/codicons). */
export type IconName = 'edit' | 'trash' | 'color-mode' | 'star-full' | 'star-empty';

/**
 * Decorative codicon glyph. Hidden from assistive technology: the surrounding
 * control must carry the accessible name (e.g. aria-label on an icon-only button).
 */
export function Icon({ name }: { name: IconName }) {
	return <i className={`codicon codicon-${name}`} aria-hidden="true" />;
}
