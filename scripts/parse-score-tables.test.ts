import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';
import { gridToRows, parseAgeLabel, tableToGrid } from './parse-score-tables';

const table = (html: string) => parse(`<table>${html}</table>`).querySelector('table')!;

describe('parseAgeLabel', () => {
	it('parses open and closed ranges', () => {
		expect(parseAgeLabel('<25 év')).toEqual({ ageMin: 0, ageMax: 24 });
		expect(parseAgeLabel('60–65 év')).toEqual({ ageMin: 60, ageMax: 65 });
	});
});

describe('table parsing', () => {
	it('handles sex sub-columns and empty cells', () => {
		const grid = tableToGrid(table(`
			<tr><td rowspan="2">Pont</td><td colspan="2">&lt;25 év</td></tr>
			<tr><td>ffi</td><td>nő</td></tr>
			<tr><td>100</td><td>20</td><td>16</td></tr>
			<tr><td>95</td><td>19</td><td></td></tr>`));
		expect(gridToRows(grid, 'any')).toEqual([
			{ sex: 'male', ageMin: 0, ageMax: 24, points: 100, value: 20 },
			{ sex: 'female', ageMin: 0, ageMax: 24, points: 100, value: 16 },
			{ sex: 'male', ageMin: 0, ageMax: 24, points: 95, value: 19 },
		]);
	});

	it('combines minutes and seconds into seconds', () => {
		const grid = tableToGrid(table(`
			<tr><td rowspan="2">Pont</td><td colspan="2">25–29 év</td></tr>
			<tr><td>perc</td><td>mp</td></tr>
			<tr><td>160</td><td>13</td><td>30</td></tr>`));
		expect(gridToRows(grid, 'male')).toEqual([{ sex: 'male', ageMin: 25, ageMax: 29, points: 160, value: 810 }]);
	});

	it('skips empty minute/second pairs', () => {
		const grid = tableToGrid(table(`
			<tr><td rowspan="2">Pont</td><td colspan="2">&lt;25 év</td><td colspan="2">50–54 év</td></tr>
			<tr><td>perc</td><td>mp</td><td>perc</td><td>mp</td></tr>
			<tr><td>160</td><td></td><td></td><td>11</td><td>6</td></tr>`));
		expect(gridToRows(grid, 'female')).toEqual([{ sex: 'female', ageMin: 50, ageMax: 54, points: 160, value: 666 }]);
	});

	it('reads decimal-comma values', () => {
		const grid = tableToGrid(table(`
			<tr><td rowspan="2">Pont</td><td>&lt;25 év</td></tr>
			<tr><td>watt/kg</td></tr>
			<tr><td>160</td><td>3,24</td></tr>`));
		expect(gridToRows(grid, 'male')).toEqual([{ sex: 'male', ageMin: 0, ageMax: 24, points: 160, value: 3.24 }]);
	});
});
