const schoolGrades = ['h1', 'h2', 'h3', 'u1', 'u2', 'u3', 'u4'];

/** @param {number} timestamp Unix time in milliseconds */
export function profileCalendar(timestamp) {
  const jst = new Date(timestamp + 9 * 60 * 60 * 1000);
  const year = jst.getUTCFullYear();
  const schoolYear = year - (jst.getUTCMonth() < 3 ? 1 : 0);
  return {
    gradeKey: schoolGrades[schoolYear - 2026] ?? null,
    years: Math.max(0, year - 2024),
  };
}
