import assert from 'node:assert/strict';
import test from 'node:test';
import { profileCalendar } from '../src/lib/profileCalendar.mjs';

test('grade changes each April in Tokyo, through the fourth year of university', () => {
  const grades = ['h1','h2','h3','u1','u2','u3','u4',null];
  grades.forEach((grade, offset) => {
    const april = Date.parse(`${2026 + offset}-04-01T00:00:00+09:00`);
    assert.equal(profileCalendar(april - 1).gradeKey, grades[offset - 1] ?? null);
    assert.equal(profileCalendar(april).gradeKey, grade);
  });
});

test('development years count from 2024 each January in Tokyo', () => {
  const newYear = Date.parse('2027-01-01T00:00:00+09:00');
  assert.equal(profileCalendar(newYear - 1).years, 2);
  assert.equal(profileCalendar(newYear).years, 3);
});
