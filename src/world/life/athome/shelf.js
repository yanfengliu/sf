// The files of a day that the helper has at hand (helper.worker.js): who is at home on a sheet of the map, who sits in its restaurants. Only a few of them, and of one day only: whoever flies across the city or goes to another day leaves the others behind.
//   const S = new Shelf(read)                  read(what, day, sheet) → promise of the decoded file ({ day, sheet, houses }) or null if there is none
//   await S.get('home', 179, 'J3')             the file or null; a file that is about another day or sheet than its name says counts as none, and says so. If read() fails, so does get(), and whoever asks next has it read again
export class Shelf {
  constructor(read, { most = 10 /* two files a sheet */, say = console.error } = {}) { Object.assign(this, { read, most, say, day: null, files: new Map() }); }
  get(what, day, sheet) {
    if (day !== this.day) { this.files.clear(); this.day = day; } const k = what + '/' + sheet, L = this.files; let q = L.get(k); if (q) L.delete(k); // whatever was asked for last stands last
    else q = this.read(what, day, sheet).then(D => { if (!D || D.day === day && D.sheet === sheet) return D; this.say('[sf] people at home', what, day, sheet, `this file is about ${D.sheet} on day ${D.day}`); return null; }, e => { if (L.get(k) === q) L.delete(k); throw e; });
    L.set(k, q); while (L.size > this.most) L.delete(L.keys().next().value); return q;
  }
}
