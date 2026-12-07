import type { Rating } from "../../domain/types";
import { useI18n } from "../../i18n/I18nContext";
import { Icon } from "../common/Icon";

const STARS: Record<NonNullable<Rating>, number> = { adequate: 1, good: 2, excellent: 3 };

interface RatingStarsProps {
    rating: NonNullable<Rating>;
    /** Also show the rating name next to the stars. */
    withLabel?: boolean;
}

/** Rating as 1–3 filled stars out of 3 (Megfelelő / Jó / Kiváló). Screen readers get the rating name. */
export function RatingStars({ rating, withLabel = false }: RatingStarsProps) {
    const { t } = useI18n();
    const label = t(`eval.rating.${rating}`);
    const filled = STARS[rating];
    return (
        <span className="d-inline-flex align-items-center gap-2 text-nowrap">
            <span role="img" aria-label={label} title={label} className="text-warning">
                {[1, 2, 3].map((n) => (
                    <Icon key={n} name={n <= filled ? "star-full" : "star-empty"} />
                ))}
            </span>
            {withLabel && <span aria-hidden="true">{label}</span>}
        </span>
    );
}
