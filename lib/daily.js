/* Which idea is "Today's idea" on a given date, and the last few that were posted.
   Order of priority for a date: an idea scheduled in Admin → Today's idea, then a
   book's dated reading plan (e.g. Advent), then the automatic pick (a new book
   idea every 2 days, from the season's books during Advent/Christmas or
   Lent, Easter… — see lib/seasons.js). */
import { BOOKS, DAILY, SETTINGS } from "../data/books";
import { todayKey } from "./content";
import { seasonsFor, allSeasons, addDays, day0 } from "./seasons";

const dayOfYear = d => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);

const inSeason = (b, id) => (b.seasons || []).includes(id);

/* A scheduled entry or a book's dated plan for a date (these always win). */
function fixedFor(d, books, daily, all) {
  const sched = (daily || {})[todayKey(d)];
  if (sched && sched.type === "custom" && sched.title) return { kind: "custom", source: "scheduled", key: "custom:" + todayKey(d), idea: sched, image: sched.image || "" };
  const picked = sched && sched.type === "idea" ? all.find(i => i.id === sched.ideaId) : null;
  if (picked) return { kind: "idea", source: "scheduled", key: picked.id + (sched.image ? "|" + sched.image : ""), idea: picked, image: sched.image || "" };
  const plan = books.find(b => b.calendar && d.getMonth() + 1 === b.calendar.month &&
    d.getDate() >= b.calendar.firstDay && d.getDate() - b.calendar.firstDay < b.ideas.length);
  if (plan) { const i = plan.ideas[d.getDate() - plan.calendar.firstDay]; return { kind: "idea", source: "plan", key: i.id, idea: i, plan }; }
  return null;
}

/* During a season: walk from the season's first day, posting a new idea from
   that season's books every 2 days and skipping any idea shown in the last 14
   days (including scheduled and dated-plan days). */
function seasonalPick(d, season, books, daily, all) {
  const pool = books.filter(b => inSeason(b, season.id)).flatMap(b => b.ideas);
  if (!pool.length) return null;
  const n = pool.length, stride = [7, 5, 3, 1].find(s => n % s !== 0 || s === 1);
  const end = day0(d), len = Math.round((day0(season.end) - season.start) / 864e5);
  /* Days already taken by schedules or dated plans, across the whole season,
     so an automatic pick doesn't repeat an idea shown shortly before or after. */
  const fixed = [], uses = new Map();
  const use = (id, i) => { if (!uses.has(id)) uses.set(id, []); uses.get(id).push(i); };
  for (let i = 0; i <= len; i++) {
    const f = fixedFor(addDays(season.start, i), books, daily, all);
    fixed[i] = f; if (f && f.kind === "idea") use(f.idea.id, i);
  }
  const gap = (id, i) => Math.min(1e9, ...(uses.get(id) || []).map(p => Math.abs(p - i)));
  let cur = null, curDay = -99, slot = 0;
  for (let i = 0, t = season.start; t <= end; i++, t = addDays(season.start, i)) {
    if (fixed[i]) { if (+t === +end) return fixed[i]; continue; }
    if (!cur || i - curDay >= 2) {
      let best = null, bestGap = -1;
      for (let j = 0; j < n; j++) {
        const c = pool[(slot * stride + j) % n], g = gap(c.id, i);
        if (g >= 14) { best = c; break; }
        if (g > bestGap) { best = c; bestGap = g; }
      }
      cur = best; curDay = i; slot++; use(cur.id, i);
    }
    if (+t === +end) return { kind: "idea", source: "season", season: season.id, key: cur.id, idea: cur };
  }
  return null;
}

/* Pure version used by the admin calendar, which works from the content being
   edited rather than the built site data. `books` = published books only. */
export function pickForDate(d, books, daily, custom = []) {
  const all = books.flatMap(b => b.ideas);
  const fixed = fixedFor(d, books, daily, all);
  if (fixed) return fixed;
  for (const season of seasonsFor(d, custom)) { const s = seasonalPick(d, season, books, daily, all); if (s) return s; }
  /* Out of season, books ticked for a season are left out. */
  const known = new Set(allSeasons(custom).map(s => s.id));
  const year = books.filter(b => !(b.seasons || []).some(id => known.has(id))).flatMap(b => b.ideas);
  const pool = year.length ? year : all;
  if (!pool.length) return null;
  const i = pool[Math.floor(dayOfYear(d) / 2) % pool.length];
  return { kind: "idea", source: "auto", key: i.id, idea: i };
}

export const ideaForDate = d => pickForDate(d, BOOKS, DAILY, (SETTINGS && SETTINGS.seasons) || []);

/* The last `max` ideas posted, newest first. An idea shown on several days in a
   row counts once, with the dates it ran (start–end). */
export function recentIdeas(max = 10, from = new Date()) {
  const out = [];
  let run = null;
  for (let k = 0; k < 180; k++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() - k);
    const e = ideaForDate(d);
    if (!e) continue;
    if (run && run.key === e.key) { run.start = d; continue; }
    if (out.length === max) break;
    run = { ...e, start: d, end: d };
    out.push(run);
  }
  return out;
}

const sameDay = (a, b) => a.toDateString() === b.toDateString();
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (d, withMonth = true) => WD[d.getDay()] + " " + d.getDate() + (withMonth ? " " + MON[d.getMonth()] : "");
export function runLabel(r, now = new Date()) {
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const one = d => sameDay(d, now) ? "Today" : sameDay(d, y) ? "Yesterday" : fmt(d);
  if (sameDay(r.start, r.end)) return one(r.end);
  if (sameDay(r.end, now)) return sameDay(r.start, y) ? "Yesterday & today" : "Since " + fmt(r.start);
  return (r.start.getMonth() === r.end.getMonth() ? fmt(r.start, false) : fmt(r.start)) + " – " + fmt(r.end);
}
