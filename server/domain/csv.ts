import type { ScoreRow } from '../../src/domain/types.ts';

/** Parses a simple comma-separated file (no quoting) into header-keyed records. */
export function parseCsv(text: string): Record<string, string>[] {
	const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
	if (lines.length === 0) return [];
	const header = lines[0].split(',').map((h) => h.trim());
	return lines.slice(1).map((line, i) => {
		const cells = line.split(',');
		if (cells.length !== header.length) {
			throw new Error(`CSV line ${i + 2}: expected ${header.length} cells, got ${cells.length}`);
		}
		return Object.fromEntries(header.map((h, c) => [h, cells[c].trim()]));
	});
}

const SEX_VALUES = new Set(['any', 'male', 'female']);

function toNumber(record: Record<string, string>, key: string): number {
	const n = Number(record[key]);
	if (record[key] === undefined || record[key] === '' || !Number.isFinite(n)) {
		throw new Error(`Invalid number in column "${key}": "${record[key]}"`);
	}
	return n;
}

/** Converts parsed CSV records into typed score rows. */
export function toScoreRows(records: Record<string, string>[]): ScoreRow[] {
	return records.map((r) => {
		if (!SEX_VALUES.has(r.sex)) throw new Error(`Invalid sex value: "${r.sex}"`);
		return {
			sex: r.sex as ScoreRow['sex'],
			ageMin: toNumber(r, 'ageMin'),
			ageMax: toNumber(r, 'ageMax'),
			points: toNumber(r, 'points'),
			value: toNumber(r, 'value'),
		};
	});
}
