/* Church seasons used to pick Today's idea automatically.
   A book can be ticked for seasons in Admin → Books; during a season the
   automatic idea comes only from books ticked for it, and outside its seasons
   a ticked book is skipped. Built-in seasons are worked out each year (Easter
   included); custom seasons (e.g. Harvest Festival) are set in
   Admin → Today's idea and stored in settings.json as `seasons`. */

const D = (y, m, d) => new Date(y, m, d);
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const day0 = d => D(d.getFullYear(), d.getMonth(), d.getDate());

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
const E = (y, a, b) => { const e = easter(y); return [addDays(e, a), addDays(e, b)]; };

export const SEASONS = [
  { id: "christmas", label: "Advent & Christmas", hint: "First Sunday of Advent to 6 January", range: y => [adventSunday(y), D(y + 1, 0, 6)] },
  { id: "newyear", label: "New Year", hint: "31 December to 7 January", range: y => [D(y, 11, 31), D(y + 1, 0, 7)] },
  { id: "epiphany", label: "Epiphany", hint: "7 January to the day before Ash Wednesday", range: y => [D(y, 0, 7), addDays(easter(y), -47)] },
  { id: "lent", label: "Lent", hint: "Ash Wednesday to the day before Palm Sunday", range: y => E(y, -46, -8) },
  { id: "holyweek", label: "Holy Week", hint: "Palm Sunday to Holy Saturday", range: y => E(y, -7, -1) },
  { id: "easter", label: "Easter", hint: "Easter Sunday to the day before Pentecost", range: y => E(y, 0, 48) },
  { id: "pentecost", label: "Pentecost", hint: "Pentecost Sunday to Trinity Sunday", range: y => E(y, 49, 56) },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const md = s => { const m = /^(\d{1,2})-(\d{1,2})$/.exec(s || ""); return m ? [Number(m[1]) - 1, Number(m[2])] : null; };
export const mdLabel = s => { const p = md(s); return p ? p[1] + " " + MONTHS[p[0]] : ""; };

/* Custom seasons from settings: { id, label, from: "MM-DD", to: "MM-DD" }, every year. */
export function customSeasons(list) {
  return (list || []).filter(s => s && s.id && s.label && md(s.from) && md(s.to)).map(s => {
    const [fm, fd] = md(s.from), [tm, td] = md(s.to);
    const wraps = tm < fm || (tm === fm && td < fd);
    return { id: s.id, label: s.label, custom: true, hint: mdLabel(s.from) + " to " + mdLabel(s.to),
      range: y => [D(y, fm, fd), D(wraps ? y + 1 : y, tm, td)] };
  });
}
export const allSeasons = custom => [...SEASONS, ...customSeasons(custom)];

/* Every season a date falls in: your own seasons first, then the shortest. */
export function seasonsFor(d, custom) {
  const t = day0(d), out = [];
  for (const s of allSeasons(custom)) for (const y of [t.getFullYear() - 1, t.getFullYear()]) {
    const [a, b] = s.range(y);
    if (t >= a && t <= b) { out.push({ ...s, start: a, end: b }); break; }
  }
  return out.sort((a, b) => (b.custom ? 1 : 0) - (a.custom ? 1 : 0) || (a.end - a.start) - (b.end - b.start));
}
export const seasonFor = (d, custom) => seasonsFor(d, custom)[0] || null;

/* This season's current dates, or its next ones if it isn't on now. */
export function nextDates(s, from = new Date()) {
  const t = day0(from);
  for (const y of [t.getFullYear() - 1, t.getFullYear(), t.getFullYear() + 1]) { const [a, b] = s.range(y); if (b >= t) return [a, b]; }
  return s.range(t.getFullYear());
}
export const seasonLabel = (id, custom) => (allSeasons(custom).find(s => s.id === id) || {}).label || "";
