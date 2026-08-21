export const COLW = 116; // fallback/initial day-column width, before the real width is measured — see CalendarGrid's colWidth
export const VISIBLE_DAYS = 3; // exactly this many day columns must fit the screen width, always
export const GUTTER_W = 52; // width of the time gutter — must fit "12 PM" on one line
export const HOUR = 56; // px per hour
export const DAYH = 24 * HOUR; // px per 24h block (1344)
export const BLOCKS = 3; // stacked 24h blocks, enables the seamless vertical loop
export const TOTAL_H = DAYH * BLOCKS;

// Time is frozen to match the design reference exactly, rather than
// following the live clock. 3:07 PM in 24h decimal.
export const FROZEN_NOW_HOUR = 15 + 7 / 60;
export const FROZEN_NOW_LABEL = '3:07';

export const colors = {
  bgTop: '#14141f',
  bgMid: '#0e0e17',
  bgBottom: '#0a0a10',
  sheet: '#101018',
  tabBar: '#0c0c13',
  text: '#ffffff',
  textDim: '#b9b9c6',
  hourLabel: '#8a8a98',
  gridLine: 'rgba(255,255,255,0.06)',
  todayPill: '#7b6cf6',
  deadlinePill: '#b99d5e',
  deadlineText: '#f2e3b3', // a lighter tint of deadlinePill's gold, not black
  inactiveIcon: '#6e6e7c',
};
