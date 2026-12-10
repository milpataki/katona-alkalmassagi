import { describe, expect, it } from 'vitest';
import { parseCsv, toScoreRows } from './csv.ts';

describe('csv', () => {
	it('parses score rows', () => {
		const rows = toScoreRows(parseCsv('sex,ageMin,ageMax,points,value\r\nany,0,24,100,60\nfemale,25,29,30,8\n'));
		expect(rows).toEqual([
			{ sex: 'any', ageMin: 0, ageMax: 24, points: 100, value: 60 },
			{ sex: 'female', ageMin: 25, ageMax: 29, points: 30, value: 8 },
		]);
	});

	it('rejects malformed rows', () => {
		expect(() => toScoreRows(parseCsv('sex,ageMin,ageMax,points,value\nx,0,24,100,60'))).toThrow(/sex/);
		expect(() => parseCsv('a,b\n1')).toThrow(/expected 2 cells/);
	});
});
