import Badge from 'react-bootstrap/Badge';
import type { Verdict } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';

const STYLE: Record<Verdict, { bg: string; text?: string; icon: string }> = {
	fit: { bg: 'success', icon: '✓' },
	unfit: { bg: 'danger', icon: '✗' },
	incomplete: { bg: 'warning', text: 'dark', icon: '?' },
	unrated: { bg: 'secondary', icon: '–' },
};

/** Status is never conveyed by colour alone: icon + label. */
export function VerdictBadge({ verdict }: { verdict: Verdict }) {
	const { t } = useI18n();
	const style = STYLE[verdict];
	return (
		<Badge bg={style.bg} text={style.text}>
			<span aria-hidden="true">{style.icon}</span> {t(`eval.verdict.${verdict}`)}
		</Badge>
	);
}
