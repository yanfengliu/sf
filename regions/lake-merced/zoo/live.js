// What the zoo has besides its buildings: the meadow of the African Savanna with its grass (field/) and the animals on it (src/world/assets/zoo.js). One part of src/world/later.js. Nothing of it is fetched before somebody comes within some hundred metres; then it stays.
const MEADOW = [-7490, 7722], HALF = 75, NEAR = 230, CLOSE = 70;
export class Zoo {
  constructor(sf, soft) { this.sf = sf; this.soft = soft; }
  gap() { const e = this.sf.engine.camera.position; return Math.hypot(e.x - MEADOW[0], e.y - 8, e.z - MEADOW[1]) - HALF; }
  fetch() {
    return this.coming ??= (async () => {
      const [{ Field, errand }, { rise }, { SAVANNA }] = await Promise.all([import('./field/index.js'), import('./rise.js'), import('./places.js')]), sf = this.sf; this.field = new Field(sf); const made = errand('make', []), [{ Things }] = await Promise.all([import('./savanna/own.js'), this.field.open(this.soft)]); this.things = new Things(sf); await this.things.open(await made);
      const { savanna } = await import('../../../src/world/assets/zoo.js'); if (savanna) { this.herd = await savanna(sf, SAVANNA, { ground: (x, z) => sf.groundAt(x, z) + rise(x, z) }); await this.herd.ready; }
    })().catch(e => console.error('[sf] the zoo', e)).then(() => { this.done = true; });
  }
  // A film asks what is still to come before it takes its first picture of a place (src/app/film/clock.js); it gets all of it at once.
  missing() { if (this.gap() > NEAR) return 0; this.fetch(); if (this.field?.here) this.field.live = 1; return this.done ? this.herd?.missing?.() ?? 0 : 1; }
  update(dt, clock) { if (!this.coming && this.gap() < NEAR) this.fetch(); this.field?.update(dt); this.things?.update(this.gap() < CLOSE); this.herd?.update?.(dt, clock); }
}
export async function open(sf, soft) { const zoo = sf.zoo = new Zoo(sf, soft); if (!soft && zoo.gap() < NEAR) await zoo.fetch(); return (dt, clock) => zoo.update(dt, clock); }
