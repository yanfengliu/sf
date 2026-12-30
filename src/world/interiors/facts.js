// What a building is used for, how many homes it holds and how many rooms each has. What the records say wins; the rest follows from size, year and kind, and is marked as a guess.
import { rng } from '../buildings/geo.js';
import { area } from './shape.js';

// Malls, hospitals and halls that are too large and too jagged to plan while somebody walks by: thirty in the whole city. Their windows keep the painted rooms.
export const vast = r => r.area * r.ring.length * r.h > 12e6;

// known: what a bake found out beyond the record (tools/bake/interiors/facts.mjs): { main, units, kind, homes: [[bedrooms, baths, rooms, m²]], hall: what a hall is for, build }
// S: the shell. What its fronts show wins over the records: a single floor behind shop windows is shops and nothing else, and where no shop window is to be seen there is no shop.
export function factsOf(r, known = null, S = null) {
  const A = r.area, main = known?.main ?? true, use = r.use, guess = {}, R = rng(r.seed * 31 + 7), year = r.o2?.year || r.year || (guess.year = true, r.o2?.traced ? 1915 : A > 420 ? 1927 : [1908, 1912, 1924, 1937, 1955][Math.floor(R() * 5)]);
  let kind = known?.kind ?? null, un = known?.units ?? (main ? r.un : 0) ?? 0;
  if (!kind) {
    // An outbuilding may have a large roof but only a single
    // narrow enclosed bay. Use its measured interior for the
    // cottage guess when there is no independent unit record.
    const tiny = !main && !known?.units && !known?.homes?.length &&
      S?.levels?.length === 1 && area(S.levels[0].loops) < 12;
    if (!main) { kind = tiny || r.h < 3.1 || A < 24 || A < 42 && r.h < 5.4 ? 'shed' : 'homes'; /* a cottage behind the house is a home */ un = kind === 'shed' ? 0 : Math.max(1, un); guess.kind = true; }
    else if (use === 'COMR' || use === 'COMM') kind = 'shop'; else if (use === 'COMO') kind = 'office'; else if (use === 'COMH') kind = 'hotel'; else if (use === 'MISC') kind = 'hall'; else if (use === 'IND') kind = 'works';
    else if (use) kind = 'homes'; else { guess.kind = true; kind = A < 40 || r.h < 3 ? 'shed' : A > 900 && r.h < 13 ? 'hall' : 'homes'; if (kind === 'homes' && un <= 1) un = Math.max(1, Math.round(A * Math.max(1, Math.round(r.h / 3.1)) * 0.8 / (A > 420 ? 72 : A > 190 ? 95 : 130))); guess.units = true; }
  }
  if (S?.hall) { kind = 'shop'; un = 0; } else if (S && kind === 'shop' && !S.fronts.length) kind = un > 0 ? 'homes' : 'office'; if (kind === 'homes') un = Math.max(1, un); if ((kind === 'shop' || kind === 'office') && un === 1 && A * r.h / 3.2 < 330) un = 0;
  const era = year < 1919 ? 'edwardian' : year < 1946 ? 'marina' : year < 1980 ? 'mid' : 'modern'; return { kind, units: un, fl: r.fl || 0, year, era, area: A, use, guess, homes: known?.homes ?? null,  hall: known?.hall ?? null, build: known?.build ?? null, seed: r.seed };
}

// The rooms of one home by its floor area (m² between the walls), where nobody wrote them down. Counts of big rooms: living, kitchen, dining, bedrooms.
export function homeProgram(area, era, know = null, R = () => 0.5) {
  let beds = know?.[0] ?? (know?.[2] ? (know[2] < 2 ? 0 : know[2] < 5 ? know[2] - 2 : know[2] - 3) : null), baths = know?.[1] || null; const old = era === 'edwardian' || era === 'marina'; if (beds === null) beds = area < 38 ? 0 : area < 62 ? 1 : area < 112 ? 2 : area < 186 ? 3 : area < 260 ? 4 : 5; if (area < 30) beds = 0; else if (!beds && area > 46) beds = 1; beds = Math.min(beds, Math.max(0, Math.floor((area - 14) / 13)));
  if (baths === null) baths = area < 112 ? 1 : area < 150 ? (old && R() < 0.6 ? 1 : 2) : area < 232 ? 2 : 3; const dining = old ? area > 72 : area > 95, extra = Math.max(0, Math.floor((area * 0.72 - 20 - 12 - (dining ? 14 : 0) - beds * 12.5) / 15)); return { beds, baths: Math.max(1, baths), dining, extra, big: 1 + (area > 34 ? 1 : 0) + (dining ? 1 : 0) + beds + extra };
}
