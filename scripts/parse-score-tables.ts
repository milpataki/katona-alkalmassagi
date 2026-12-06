/**
 * Extracts the score tables (Annex 2) from the HVKF regulation HTML saved from njt.hu
 * and writes one tidy CSV per exercise into public/data.
 *
 * CSV columns: sex,ageMin,ageMax,points,value
 *   sex    – any | male | female
 *   value  – repetitions, seconds (plank) or total seconds (run times)
 *
 * Usage: node scripts/parse-score-tables.ts [input.htm] [outDir]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, type HTMLElement } from 'node-html-parser';

type CsvSex = 'any' | 'male' | 'female';

interface TableSpec {
	/** Matches the heading paragraph directly preceding the table. */
	heading: RegExp;
	exerciseId: string;
	/** Sex the whole table applies to; `any` unless the columns carry the sex. */
	sex: CsvSex;
}

/** Heading → exercise mapping. Extend this when new tables become available. */
const TABLE_SPECS: readonly TableSpec[] = [
	{ heading: /^1\.1\.\s*Ütemezett fekvőtámasz/i, exerciseId: 'pushUp', sex: 'any' },
	{ heading: /^1\.2\.\s*Térdelő fekvőtámasz/i, exerciseId: 'kneePushUp', sex: 'any' },
	{ heading: /^1\.3\.\s*Függésben karhajlítás/i, exerciseId: 'pullUp', sex: 'any' },
	{ heading: /^2\.1\.\s*Hanyatt fekvésből/i, exerciseId: 'sitUp', sex: 'any' },
	{ heading: /^2\.2\.\s*Lapockaemelés/i, exerciseId: 'scapulaRaise', sex: 'any' },
	{ heading: /^2\.3\.\s*Alkarfekvőtámasz/i, exerciseId: 'plank', sex: 'any' },
	{ heading: /^3\.1\.\s*3200 méteres.*férfi/i, exerciseId: 'run3200', sex: 'male' },
	{ heading: /^3\.2\.\s*3200 méteres.*nő/i, exerciseId: 'run3200', sex: 'female' },
];

interface CsvRow {
	sex: CsvSex;
	ageMin: number;
	ageMax: number;
	points: number;
	value: number;
}

interface ColumnDescriptor {
	ageMin: number;
	ageMax: number;
	sex: CsvSex;
	kind: 'value' | 'minutes' | 'seconds';
}

const normalize = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** Expands colspan/rowspan into a rectangular grid of cell texts. */
export function tableToGrid(table: HTMLElement): string[][] {
	const grid: string[][] = [];
	table.querySelectorAll('tr').forEach((tr, rowIndex) => {
		grid[rowIndex] ??= [];
		let col = 0;
		for (const cell of tr.querySelectorAll('td,th')) {
			while (grid[rowIndex][col] !== undefined) col++;
			const colspan = Number(cell.getAttribute('colspan') ?? 1) || 1;
			const rowspan = Number(cell.getAttribute('rowspan') ?? 1) || 1;
			const text = normalize(cell.text);
			for (let r = 0; r < rowspan; r++) {
				grid[rowIndex + r] ??= [];
				for (let c = 0; c < colspan; c++) grid[rowIndex + r][col + c] = text;
			}
			col += colspan;
		}
	});
	return grid;
}

export function parseAgeLabel(label: string): { ageMin: number; ageMax: number } {
	const below = label.match(/<\s*(\d+)/);
	if (below) return { ageMin: 0, ageMax: Number(below[1]) - 1 };
	const range = label.match(/(\d+)\s*[–-]\s*(\d+)/);
	if (range) return { ageMin: Number(range[1]), ageMax: Number(range[2]) };
	throw new Error(`Unrecognised age group label: "${label}"`);
}

function parseSubLabel(label: string): Pick<ColumnDescriptor, 'sex' | 'kind'> | null {
	const l = label.toLowerCase();
	if (l === 'ffi' || l === 'férfi') return { sex: 'male', kind: 'value' };
	if (l === 'nő') return { sex: 'female', kind: 'value' };
	if (l === 'perc') return { sex: 'any', kind: 'minutes' };
	if (l === 'mp') return { sex: 'any', kind: 'seconds' };
	return null;
}

const isNumber = (s: string | undefined): boolean => s !== undefined && /^\d+$/.test(s);

export function gridToRows(grid: string[][], tableSex: CsvSex): CsvRow[] {
	const headerCount = grid.findIndex((row) => isNumber(row[0]));
	if (headerCount < 1) throw new Error('Table has no header row');

	const width = Math.max(...grid.map((r) => r.length));
	const columns: (ColumnDescriptor | null)[] = [null];
	for (let c = 1; c < width; c++) {
		const age = parseAgeLabel(grid[0][c]);
		const sub = headerCount > 1 ? parseSubLabel(grid[headerCount - 1][c]) : null;
		columns.push({
			...age,
			sex: sub && sub.sex !== 'any' ? sub.sex : tableSex,
			kind: sub?.kind ?? 'value',
		});
	}

	const rows: CsvRow[] = [];
	for (const line of grid.slice(headerCount)) {
		if (!isNumber(line[0])) continue;
		const points = Number(line[0]);
		for (let c = 1; c < width; c++) {
			const col = columns[c]!;
			if (col.kind === 'seconds') continue; // consumed together with its minutes column
			const cell = line[c];
			if (!isNumber(cell)) continue; // empty cell: this score is not reachable in this column
			let value = Number(cell);
			if (col.kind === 'minutes') {
				const secs = line[c + 1];
				if (!isNumber(secs)) throw new Error(`Missing seconds next to minutes at points=${points}`);
				value = value * 60 + Number(secs);
			}
			rows.push({ sex: col.sex, ageMin: col.ageMin, ageMax: col.ageMax, points, value });
		}
	}
	return rows;
}

function toCsv(rows: CsvRow[]): string {
	const header = 'sex,ageMin,ageMax,points,value';
	const body = rows.map((r) => `${r.sex},${r.ageMin},${r.ageMax},${r.points},${r.value}`);
	return [header, ...body].join('\n') + '\n';
}

function main(): void {
	const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
	const input = resolve(process.argv[2] ?? join(root, 'input', 'HVKF_utasitas.njt.htm'));
	const outDir = resolve(process.argv[3] ?? join(root, 'public', 'data'));

	const doc = parse(readFileSync(input, 'utf8'));
	const byExercise = new Map<string, CsvRow[]>();
	const matched = new Set<TableSpec>();
	let lastHeading = '';

	// querySelectorAll returns elements in document order, so headings precede their tables.
	for (const el of doc.querySelectorAll('p, table')) {
		if (el.tagName === 'P') {
			const text = normalize(el.text);
			if (/^\d+\.\d+\.\s/.test(text)) lastHeading = text;
			continue;
		}
		const spec = TABLE_SPECS.find((s) => s.heading.test(lastHeading));
		if (!spec) {
			console.warn(`Skipping table with unknown heading: "${lastHeading}"`);
			continue;
		}
		if (matched.has(spec)) throw new Error(`Heading matched twice: ${spec.heading}`);
		matched.add(spec);
		const rows = gridToRows(tableToGrid(el), spec.sex);
		byExercise.set(spec.exerciseId, [...(byExercise.get(spec.exerciseId) ?? []), ...rows]);
	}

	const missing = TABLE_SPECS.filter((s) => !matched.has(s));
	if (missing.length) {
		throw new Error(`Tables not found: ${missing.map((s) => s.heading).join(', ')}`);
	}

	mkdirSync(outDir, { recursive: true });
	for (const [exerciseId, rows] of byExercise) {
		const file = join(outDir, `${exerciseId}.csv`);
		writeFileSync(file, toCsv(rows));
		console.log(`${exerciseId}.csv  ${rows.length} rows`);
	}
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	main();
}
