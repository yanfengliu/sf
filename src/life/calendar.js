// The calendar of the page: day 1 is January 1, a Saturday (as in 2022 and 2033); day 179 is Tuesday, June 28. A day of the simulation runs from 04:00 to 04:00; clock times in here are minutes after midnight.
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const LENGTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], START = 4 * 60;
export const weekday = day => (((day + 4) % 7) + 7) % 7; // 0 is Monday
const dayOf = (m, d) => LENGTH.slice(0, m - 1).reduce((s, n) => s + n, 0) + d, nth = (m, wd, n) => { let d = dayOf(m, 1); while (weekday(d) !== wd) d++; return d + (n - 1) * 7; }, last = (m, wd) => { let d = dayOf(m, LENGTH[m - 1]); while (weekday(d) !== wd) d--; return d; };
export const EVENTS = { newYear: 1, king: nth(1, 0, 3), lunar: dayOf(2, 1), presidents: nth(2, 0, 3), chavez: dayOf(3, 31), memorial: last(5, 0), juneteenth: dayOf(6, 20), pride: last(6, 6), independence: dayOf(7, 4), labor: nth(9, 0, 1), indigenous: nth(10, 0, 2), veterans: dayOf(11, 11), thanks: nth(11, 3, 4), christmas: dayOf(12, 25) };
const OFF = new Map([['newYear', "New Year's Day"], ['king', 'Martin Luther King Jr. Day'], ['presidents', "Presidents' Day"], ['memorial', 'Memorial Day'], ['juneteenth', 'Juneteenth'], ['independence', 'Independence Day'], ['labor', 'Labor Day'], ['thanks', 'Thanksgiving'], ['christmas', 'Christmas Day']].map(([k, n]) => [EVENTS[k], n]));
const SCHOOL = [[dayOf(1, 4), dayOf(6, 1)], [dayOf(8, 17), dayOf(12, 16)]];

// Sun over San Francisco, minutes after midnight on the clock of that day (within a few minutes).
function sun(d) {
  const a = 2 * Math.PI * (d - 81) / 365, decl = 23.45 * Math.PI / 180 * Math.sin(a), eq = 9.87 * Math.sin(2 * a) - 7.53 * Math.cos(a) - 1.5 * Math.sin(a), lat = 37.78 * Math.PI / 180, summer = d >= 71 && d < 309, noon = 720 - eq + (122.42 - 120) * 4 + (summer ? 60 : 0);
  const half = Math.acos((Math.sin(-0.833 * Math.PI / 180) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl))) * 720 / Math.PI; return { rise: Math.round(noon - half), set: Math.round(noon + half) };
}
export function dateOf(day) {
  const d = ((day - 1) % 365 + 365) % 365 + 1; let m = 0, n = d; while (n > LENGTH[m]) n -= LENGTH[m++]; const wd = weekday(day), holiday = OFF.get(d) ?? null, school = SCHOOL.some(([a, b]) => d >= a && d <= b) && !holiday && wd < 5 && !(d >= EVENTS.thanks - 3 && d <= EVENTS.thanks + 1) && !(d >= dayOf(3, 28) && d <= dayOf(4, 1));
  return { day, d, wd, month: m + 1, date: n, weekday: DAYS[wd], weekend: wd > 4, holiday, off: wd > 4 || !!holiday, school, summer: d > SCHOOL[0][1] && d < SCHOOL[1][0], tourists: SEASON[m], ...sun(d), words: `${DAYS[wd]}, ${MONTHS[m]} ${n}` };
}
const SEASON = [0.66, 0.72, 0.85, 0.92, 0.98, 1.08, 1.18, 1.15, 1.02, 1.0, 0.82, 0.8]; // visitors by month against the mean of the year (hotel nights and airport arrivals)
// Seconds after 04:00 to words and back.
export const clock = s => { const m = Math.floor(s / 60) + START; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const at = (h, m = 0) => ((h < 4 ? h + 24 : h) - 4) * 3600 + m * 60; // clock time → seconds after 04:00
export const ofMin = m => (m - START) * 60; // minutes after midnight (from 04:00 on, past 1440 for the small hours) → seconds after 04:00
export const DAY = 86400;
