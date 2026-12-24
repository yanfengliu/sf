// Opening hours as they are written in OpenStreetMap, as far as they occur in San Francisco: 'Mo-Fr 08:00-18:00; Sa,Su 10:00-02:00; PH off'.
//   week(text) → for Monday to Sunday (and [7], public holidays) a list of [opens, closes] in minutes after midnight; closing after midnight counts on: 02:00 is 1560
const D = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su', 'PH'], kept = new Map();
const PIECE = /((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)\b(?:\s*[-–,]\s*)?)+)?\s*:?\s*((?:\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2}(?:\s*,\s*(?=\d))?)+|off|closed|24\/7)/g;
function daysOf(s) { if (!s) return [0, 1, 2, 3, 4, 5, 6]; const out = []; for (const part of s.split(',')) { const [a, b] = part.split(/[-–]/).map(q => D.indexOf(q.trim())); if (a < 0) continue; if (b === undefined || b < 0) out.push(a); else for (let i = a; ; i = (i + 1) % 7) { out.push(i); if (i === b) break; } } return out; }
export function week(text) {
  const hit = kept.get(text); if (hit) return hit; const w = Array.from({ length: 8 }, () => []); let end = 0, first = true, t = text.replace(/"[^"]*"/g, ''); w[7] = null;
  t = t.split(';').filter(r => !/^\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/.test(r) || !/off|closed/.test(r)).join(';').replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*(\s*\d+)?(\s*[-–]\s*((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*)?(\s*\d+)?)?\s*:?/g, '');
  for (const m of t.matchAll(PIECE)) {
    const between = t.slice(end, m.index), add = !first && !between.includes(';') && !t.slice(end - 1, end).includes(';'); end = m.index + m[0].length; first = false; const days = daysOf(m[1]);
    if (m[2] === '24/7') { for (const d of days) w[d] = [[0, 1440]]; continue; } if (/off|closed/.test(m[2])) { for (const d of days) w[d] = []; continue; }
    const times = [...m[2].matchAll(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/g)].map(q => { const a = +q[1] * 60 + +q[2]; let b = +q[3] * 60 + +q[4]; if (b <= a) b += 1440; return [a, b]; }); for (const d of days) w[d] = add && w[d] ? [...w[d], ...times] : times;
  }
  for (const d of w) d?.sort((a, b) => a[0] - b[0]);
  // 'Fr 16:00-24:00; Sa 00:00-02:00' is one long Friday night.
  const small = w.slice(0, 7).map(l => l.length && l[0][0] === 0 && l[0][1] <= 300 ? l[0] : null); small.forEach((q, d) => { if (!q) return; w[d] = w[d].filter(x => x !== q); }); small.forEach((q, d) => { if (!q) return; const l = w[(d + 6) % 7], last = l[l.length - 1]; if (last && last[1] >= 1440) l[l.length - 1] = [last[0], Math.max(last[1], 1440 + q[1])]; });
  kept.set(text, w); return w;
}
// The hours of one day of the calendar. Many places keep shorter or no hours on public holidays; without a word about it a shop opens like on a Sunday, an office stays closed.
export function hoursOn(text, date, kind = '') { const w = week(text); if (!date.holiday) return w[date.wd]; if (w[7]) return w[7]; if (/bank|post|clinic|dental|physio|school|camp|nursery|library|consulate|agency|office|garage|center|college/.test(kind)) return []; return date.holiday === 'Christmas Day' || date.holiday === 'Thanksgiving' ? (/hotel|motel|hospital|carehome|watch|depot|sight|park|beach|playground|dogpark|corner|fuel/.test(kind) ? w[date.wd] : []) : w[date.wd].length ? w[date.wd] : []; }
export const always = text => /24\/7/.test(text);
