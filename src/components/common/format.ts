import type { Unit } from "../../domain/types";
import type { TranslationKey } from "../../i18n/hu";

type Translate = (key: TranslationKey) => string;

/** mm:ss representation of a duration in seconds. */
export function formatDuration(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.round(totalSeconds % 60);
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatResult(value: number, unit: Unit, t: Translate): string {
    switch (unit) {
        case "time":
            return formatDuration(value);
        case "seconds":
            return `${value} ${t("unit.seconds")}`;
        case "reps":
            return `${value} ${t("unit.reps")}`;
    }
}

/**
 * A result range such as "55–58 reps" or "9:31–10:00"; the unit is written once.
 * Open ends: "104 reps" (no upper bound), "– 15:02" / "15:03 –" for times.
 */
export function formatRange(range: { min?: number; max?: number }, unit: Unit, t: Translate): string {
    const num = (v: number) => (unit === "time" ? formatDuration(v) : String(v));
    const { min, max } = range;
    const text =
        min === undefined
            ? `– ${num(max ?? 0)}`
            : max === undefined
              ? unit === "time"
                  ? `${num(min)} –`
                  : `${num(min)}`
              : min === max
                ? num(min)
                : `${num(min)}–${num(max)}`;
    return unit === "time" ? text : `${text} ${t(unit === "reps" ? "unit.reps" : "unit.seconds")}`;
}

export function formatAgeGroup(ageMin: number, ageMax: number): string {
    return ageMin === 0 ? `<${ageMax + 1}` : `${ageMin}–${ageMax}`;
}
