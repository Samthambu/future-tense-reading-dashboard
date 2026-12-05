/* Which idea is "Today's idea" on a given date, and the last few that were posted.
   Order of priority for a date: an idea scheduled in Admin → Today's idea, then a
   book's dated reading plan (e.g. Advent), then the automatic pick (a new book
   idea every 2 days). */
import { BOOKS, DAILY } from "../data/books";
import { todayKey } from "./content";

const dayOfYear = d => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);

/* Pure version used by the admin calendar, which works from the content being
   edited rather than the built site data. `books` = published books only. */
export function pickForDate(d, books, daily) {
  const all = books.flatMap(b => b.ideas);
  const sched = (daily || {})[todayKey(d)];
  if (sched && sched.type === "custom" && sched.title) return { kind: "custom", source: "scheduled", key: "custom:" + todayKey(d), idea: sched, image: sched.image || "" };
  const picked = sched && sched.type === "idea" ? all.find(i => i.id === sched.ideaId) : null;
  if (picked) return { kind: "idea", source: "scheduled", key: picked.id + (sched.image ? "|" + sched.image : ""), idea: picked, image: sched.image || "" };
  const plan = books.find(b => b.calendar && d.getMonth() + 1 === b.calendar.month &&
    d.getDate() >= b.calendar.firstDay && d.getDate() - b.calendar.firstDay < b.ideas.length);
  if (plan) { const i = plan.ideas[d.getDate() - plan.calendar.firstDay]; return { kind: "idea", source: "plan", key: i.id, idea: i, plan }; }
  if (!all.length) return null;
  const i = all[Math.floor(dayOfYear(d) / 2) % all.length];
  return { kind: "idea", source: "auto", key: i.id, idea: i };
}

export const ideaForDate = d => pickForDate(d, BOOKS, DAILY);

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
