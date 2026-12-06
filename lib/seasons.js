/* Church seasons used to pick Today's idea automatically.
   A book can be marked for a season in Admin → Books; during that season the
   automatic idea comes only from those books, and outside it they are skipped. */

const D = (y, m, d) => new Date(y, m, d);
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/* Easter Sunday (Western), anonymous Gregorian algorithm. */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return D(y, month - 1, day);
}
/* First Sunday of Advent: the Sunday from 27 Nov to 3 Dec. */
const adventSunday = y => { const c = D(y, 11, 25); return addDays(c, -(c.getDay() || 7) - 21); };

export const SEASONS = [
  { id: "christmas", label: "Advent & Christmas", hint: "First Sunday of Advent to 6 January",
    range: y => [adventSunday(y), D(y + 1, 0, 6)] },
  { id: "easter", label: "Lent & Easter", hint: "Ash Wednesday to Pentecost",
    range: y => { const e = easter(y); return [addDays(e, -46), addDays(e, 49)]; } },
];

const day0 = d => D(d.getFullYear(), d.getMonth(), d.getDate());

/* The season a date falls in, with its start date, or null. */
export function seasonFor(d) {
  const t = day0(d);
  for (const s of SEASONS) for (const y of [t.getFullYear() - 1, t.getFullYear()]) {
    const [a, b] = s.range(y);
    if (t >= a && t <= b) return { ...s, start: a, end: b };
  }
  return null;
}
export const seasonLabel = id => (SEASONS.find(s => s.id === id) || {}).label || id;
export { addDays, day0 };
