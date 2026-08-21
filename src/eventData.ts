import { DAYH, HOUR, BLOCKS, FROZEN_NOW_HOUR } from './theme';

export type EventBlock = {
  title: string;
  emoji: string;
  time: string;
  loc: string;
  bg: [string, string]; // linear-gradient stops, top->bottom
  start: number; // 24h decimal
  end: number;
  twoAvatars?: boolean;
  active?: boolean; // happening right now — rendered brighter, not outlined
};

export type PositionedEvent = EventBlock & { top: number; height: number; key: string };

export type Friend = {
  name: string;
  badge: string;
  hasBadge: boolean;
  hasRing: boolean;
  avatarBg: [string, string];
};

export type DayColumn = {
  offset: number;
  date: Date;
  weekdayName: string;
  num: string;
  isToday: boolean;
  hasPill: boolean;
  pill: string;
  events: PositionedEvent[];
};

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function mk(start: number, end: number, o: Partial<EventBlock> & { title: string; bg: [string, string] }): EventBlock {
  return { start, end, emoji: '', time: '', loc: '', twoAvatars: false, ...o };
}

// --- recurring weekly classes (by JS weekday, 0=Sun) ---
const calc = (title: string): EventBlock =>
  mk(14, 15.5, { emoji: '🎲', title, time: '2–3:30 PM', loc: 'FS-120', bg: ['#4e8fd9', '#3568b8'] });
const engLit = (start: number, end: number, time: string): EventBlock =>
  mk(start, end, { emoji: '📚', title: 'English Lit 101', time, loc: 'PF-003', bg: ['#c2447e', '#a03468'] });
const psych = (loc: string): EventBlock =>
  mk(12, 13.5, { emoji: '🧠', title: 'Intro to Psychology 101', time: '12–1:30 PM', loc, bg: ['#d98a4e', '#b05f3c'] });

const weekly: Record<number, EventBlock[]> = {
  1: [psych('MSC-203')], // Mon
  3: [psych('MSC-203'), calc('Calculus 1 128'), engLit(15, 16.5, '3–4:30 PM')], // Wed
  4: [engLit(12, 13.5, '12–1:30 PM')], // Thu
  5: [calc('Calculus I 128')], // Fri
};

// one-off events, keyed by offset from today
const oneOffs: Record<number, EventBlock[]> = {
  0: [
    mk(19, 21, {
      emoji: '🎰',
      title: 'AEPi Casino Night',
      time: '7–9 PM',
      loc: '43 Sicar…',
      bg: ['#4a44a8', '#3a3588'],
    }),
  ],
  2: [
    mk(18, 20, {
      emoji: '💻',
      title: 'Comp Sci Club Info Session',
      time: '6–8 PM',
      loc: 'CS-300',
      bg: ['#3f4bb8', '#333d99'],
      twoAvatars: true,
    }),
  ],
};

function eventsForOffset(today: Date, offset: number): EventBlock[] {
  const d = addDays(today, offset);
  const wd = d.getDay();
  const events = [...(weekly[wd] || []), ...(oneOffs[offset] || [])];
  if (offset === 0) {
    // "Active" = whichever event covers the frozen now-time on today's
    // column — not hardcoded to a specific class, so it stays correct if
    // the schedule or the frozen time ever changes.
    return events.map((e) => ({ ...e, active: FROZEN_NOW_HOUR >= e.start && FROZEN_NOW_HOUR < e.end }));
  }
  return events;
}

export function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export function monthLabel(today: Date, offset: number): string {
  return MONTHS[addDays(today, offset).getMonth()];
}

export function buildDay(today: Date, offset: number): DayColumn {
  const d = addDays(today, offset);
  const base = eventsForOffset(today, offset);
  const events: PositionedEvent[] = [];
  for (let v = 0; v < BLOCKS; v++) {
    for (const e of base) {
      events.push({
        ...e,
        key: `${offset}-${v}-${e.title}-${e.start}`,
        top: v * DAYH + e.start * HOUR,
        height: (e.end - e.start) * HOUR - 4,
      });
    }
  }
  return {
    offset,
    date: d,
    weekdayName: WD[d.getDay()],
    num: String(d.getDate()),
    isToday: offset === 0,
    hasPill: offset === 1,
    pill: 'Add/Drop Deadline',
    events,
  };
}

export function hourLabels(nowAbsTop: number, showNow: boolean) {
  const out: { top: number; label: string }[] = [];
  for (let i = 0; i < 24 * BLOCKS; i++) {
    const h = i % 24;
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const label = h12 + (h < 12 ? ' AM' : ' PM');
    const top = i * HOUR;
    if (showNow && Math.abs(top - nowAbsTop) < 16) continue;
    out.push({ top: top - 8, label });
  }
  return out;
}

export const friends: Friend[] = [
  { name: 'nick 💫', badge: '🎲 23m', hasBadge: true, hasRing: true, avatarBg: ['#5a6a7a', '#2a3440'] },
  { name: 'Jason 🏎️', badge: '🥃 1hr 6m', hasBadge: true, hasRing: true, avatarBg: ['#7a3a3a', '#3a1c22'] },
  { name: 'ani', badge: '🐸 23m', hasBadge: true, hasRing: true, avatarBg: ['#4a5a6a', '#22282f'] },
  { name: 'Akash 🦋', badge: '', hasBadge: false, hasRing: false, avatarBg: ['#6a7a8a', '#2f3a44'] },
  { name: 'maya ✨', badge: '', hasBadge: false, hasRing: true, avatarBg: ['#5a4a6a', '#2a2234'] },
];
