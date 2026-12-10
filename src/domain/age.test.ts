import { describe, expect, it } from 'vitest';
import { ageInTestYear, ageOn } from './age';

describe('ageOn', () => {
	it('counts completed years, including the birthday itself', () => {
		expect(ageOn('1990-06-15', '2026-06-14')).toBe(35);
		expect(ageOn('1990-06-15', '2026-06-15')).toBe(36);
		expect(ageOn('1990-12-31', '2026-12-06')).toBe(35);
	});
});

describe('ageInTestYear', () => {
	it('uses the age reached in the calendar year of the test', () => {
		expect(ageInTestYear('2000-12-31', '2026-01-01')).toBe(26);
	});
});
