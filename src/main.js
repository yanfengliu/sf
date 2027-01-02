import * as THREE from 'three';
import { Engine } from './engine/renderer.js';
import { Bounce, APPLY } from './engine/bounce.js';
import { ahead, record } from './engine/shaders.js';
import { drafts } from './engine/drafts.js';
import { early, load, picture, diary } from './world/load.js';
import { unpack } from './world/pack.js';
import { roads as curbs, openFar } from './world/city.js';
import { Photos } from './world/photos.js';
import { Terrain } from './world/terrain.js';
import { Sheets } from './world/ground/sheets.js';
import { gridOf, heightIn } from './world/heights.js';
import { Town } from './world/town/index.js';
import { buildStreets } from './world/streets.js';
import { buildWater } from './world/water.js';
import { Ponds } from './world/ponds/index.js';
import { Surf } from './world/surf.js';
import { FogBank } from './engine/fogbank.js';
import { VIEWS } from './app/views.js';
import { runtime } from './app/runtime.js';
import { Solids } from './world/solids.js';
import { Houses } from './world/buildings/index.js';
import { zoomOf } from './world/buildings/near.js';
import { Selection, buildingFinder } from './app/select.js';
import { Panel } from './app/panel.js';
import { Things, prepareObjects, prepareRails } from './world/objects.js';
import { prepareCars } from './world/assets/cars.js';
import { treeModels } from './world/assets/trees.js';
import { loadCast } from './world/assets/folk/cast.js';
import { openSheet, openPictures, ownPictures, drawn } from './world/decals.js';
import * as dress from './world/dress.js';
import { spend, turns } from './engine/batch.js';
import { EXT } from './world/places.js';
import { treeFinder, bedFinder, landmarkFinder, famous, shipFinder, boatFinder, doorFinder } from './app/finders.js';

const sf = window.sf = { ready: false, THREE, diary }, Q = new URLSearchParams(location.search), STILL = Q.has('still'), canvas = document.getElementById('c');
const skip = new Set((Q.get('skip') || '').split(',')), first = VIEWS[Q.get('view')] ?? VIEWS.hyde;

// An ordinary visit by day begins on Hyde Street and looks at the bay. The city behind that view and the freeways are not in the picture: they are made while it already stands, and dissolve into view.
// Still pictures, films, other views, visits at night and the tools that record something have everything before the first picture, and so has ?all.
const RECORD = Q.get('shaders') === 'record', hour = +(Q.get('t') || 10.4), day = hour > 7.5 && hour < 18.5, FIRST = !STILL && !RECORD && day && first === VIEWS.hyde && !['film', 'prepare', 'clear', 'flat', 'all'].some(k => Q.has(k)), LATER = FIRST ? ['freeways'] : [];
const seen = () => { const x = first.look[0] - first.at[0], z = first.look[2] - first.at[1], l = Math.hypot(x, z); return { x: first.at[0], z: first.at[1], u: [x / l, z / l], wide: Math.tan(first.fov * Math.PI / 360) * innerWidth / innerHeight }; };

// Everything the city is made of starts on its way at once, before anything else is done, in the order in which it is needed. Files are unpacked and models built by helpers off the main thread.
const view = FIRST ? seen() : null, town = new Town(view), homes = new Houses({ x: first.at[0], z: first.at[1], y: first.y, h: first.h ?? 1.7, zoom: zoomOf(first.fov), view });
sf.first = view ? { ...first, wide: view.wide } : first; // give landmarks the same horizontal field as the houses
const file = { shaders: Q.has('shaders') ? null : fetch('/world/shaders.bin').then(async r => (await unpack(await r.arrayBuffer()))[0]).catch(() => null), /* small, and everything waits for it: read here instead of queueing for a helper */ decals: Q.has('prepare') ? null : load('decals.bin').catch(() => null), lee: Q.has('prepare') ? null : load('lee.bin').catch(() => null), streets: load('streets.bin', 'streets'), land: load('land.bin', 'land'), lines: load('lines.bin'), sheets: load('sheets/all.bin'), buildings: load('buildings.bin'), tone: load('tone.bin'), roads: load('roads.bin', 'roads'), ponds: load('ponds.bin').catch(() => []), surf: load('surf.bin').catch(() => null), fog: load('fog.bin').catch(() => null) };
for (const [n, job] of [['dress.bin'], ['things.bin'], ['trees.bin'], ['bay.bin', 'bay'], ['parked.bin'], ['folk/cast.bin', 'cast'], ['folk/moves.bin'], ['grown.bin', 'grown'], ['photos.bin', 'photos'], ['clear.bin', 'clear']]) early(n, job); dress.fetchCode(LATER);
const image = Object.fromEntries(['soft.avif', 'ground-road.webp', 'ground-walk.webp', 'ground-kind.webp'].map(n => [n.split('.')[0], picture(n)]));
const texture = sf.texture = (b, { srgb = true, aniso = 16, wrap = THREE.ClampToEdgeWrapping } = {}) => { if (!b) return null; const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.wrapS = t.wrapT = wrap; t.needsUpdate = true; return spend(t); };

// Progress while the city is put together, and a notice when a newer version is waiting, so nobody keeps testing an old page.
const PARTS = ['shores', 'landmarks', 'freeways', 'waterfront', 'boats', 'trees', 'gardens', 'cars', 'parked', 'objects', 'things', 'traffic', 'people'], ALONE = ['landmarks', 'waterfront', 'boats', 'shores', 'cars', 'objects'], TOTAL = PARTS.length + 8 - LATER.length, bar = document.getElementById('load'), t0 = performance.now(), lap = sf.laps = {}; let steps = 0;
const breathe = () => new Promise(r => setTimeout(r, 0)), mark = async n => { lap[n] = Math.round(performance.now() - t0); steps++; sf.engine?.send(); if (STILL) return; bar.querySelector('b').style.width = Math.min(100, Math.round(steps / TOTAL * 100)) + '%'; await breathe(); };
if (STILL) bar.remove(); else { const get = () => fetch('/stamp.txt', { cache: 'no-store' }).then(r => r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.text() : null).catch(() => null), chip = document.getElementById('fresh'), go = () => location.reload(); chip.onclick = go; addEventListener('keydown', ev => { if (ev.code === 'KeyR' && chip.classList.contains('on') && !ev.ctrlKey && !ev.metaKey) go(); }); get().then(v0 => v0 && setInterval(async () => { const v = await get(); if (v && v !== v0) chip.classList.add('on'); }, 6000)); }

// Compile the dissolves, lakes, surf and ground sheets after the first picture. The daytime Hyde view
// also gets its freeways, yards, street-name plates and dogs then, before their first use.
const NIGHT = /^(lamps|lamp-points|far-traffic|stars|beams|beam-lamps|shore-lights|ropes|columns)$/, later = n => /-turn|^grown|^pond|^reeds|^surf$|^jets$|^falls$|^fog bank|^washing|^steam|^yard/.test(n) || day && NIGHT.test(n) || FIRST && /^(freeway|fence|turf|things-plate|dogs|leash|moving stairs)/.test(n);
// The largest shaders open in a light version (engine/drafts.js) if this browser has not built the whole ones before. A still picture always has the whole ones; the tool that lists the shaders needs both.
const built = l => { try { return localStorage.getItem('shaders') === l; } catch { return false; } }, note = l => { try { localStorage.setItem('shaders', l); } catch {} };
async function start() {
  if (RECORD) sf.shaders = record();
  const want = k => !skip.has(k), e = new Engine(canvas, { shadowSize: 3072 }); e.send();
  { let l = await file.shaders; const light = RECORD || !STILL && !(l?.stamp && built(l.stamp)); if (light) drafts.begin(); // the graphics driver starts on everything the first picture needs
    if (l) { const two = new Set(l.list.filter(q => q.d?.LITE).map(q => q.n)), now = q => !later(q.n) && (!two.has(q.n) || !!q.d?.LITE === light); const { painted } = ahead(e, l, now), soon = q => /^(town|house|freeway)/.test(q.n) ? 0 : 1;
      // Only a deferred freeway dissolves into view. Keep those programs in the recorded list.
      const after = q => !now(q) && !q.d?.LITE && (FIRST || RECORD || !/^freeway.*-turn$/.test(q.n));
      // Share a running batch and release the recording after it succeeds.
      let request;
      sf.rest = () => request ??= ahead(e, { ...l, list: [...l.list].sort((a, b) => soon(a) - soon(b)) } /* the city behind the visitor before lakes, surf and lamps */, after).done().then(() => { painted(); note(l.stamp ?? ''); l = null; }, err => { request = null; throw err; }); } }
  e.resize(innerWidth, innerHeight, STILL ? 1 : Math.min(devicePixelRatio, 2)); const glow = new Bounce(e, { box: EXT }); if (!Q.has('flat')) e.setBounce(glow, APPLY); e.compile(); sf.photos = new Photos(e, texture); await mark('engine');
  // Models that take long to build start growing now; whoever needs them reports a problem.
  { const d = await file.decals; if (d) { openPictures(d.slice(1)); openSheet(d[0]).catch(e => console.error('[sf] lettering', e)); } else sf.made = { sheet: drawn, pictures: ownPictures }; } // see tools/prepare.mjs
  if (want('trees')) treeModels(e).catch(() => {}); if (want('people')) loadCast(e).catch(() => {}); if (want('cars') || want('traffic') || want('parked')) prepareCars().catch(() => {}); if (want('objects')) { prepareObjects().catch(() => {}); file.lines.then(([{ lines }]) => prepareRails(lines.rails)).catch(() => {}); } if (want('traffic')) dress.prepareCableCars().catch(() => {});
  const photos = Promise.all([sf.photos.opened,
    image.soft.then(b => { const t = curbs.tSoft.value = texture(b, { srgb: false, aniso: 1 }); t.format = THREE.RedFormat; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }),
    Promise.all([file.roads, file.sheets]).then(([c, [all]]) => {
      const south = all.data.south?.array;
      if (south) {
        c.edge.set(south, c.edge.length - south.length);
        c.H = c.edge.length / (2 * c.W);
        delete all.data.south;
      }
      const t = curbs.tRoads.value = spend(new THREE.DataTexture(c.edge, c.W, c.H, THREE.RGFormat, THREE.UnsignedByteType));
      t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    })]);
  if (LATER.includes('freeways')) e.decks = 0; /* cars wait for their freeway (world/freeways) */ sf.engine = e; sf.select = new Selection(sf, e, document.getElementById('card')); sf.things = new Things(sf); sf.panel = new Panel(sf, document.getElementById('panel')); sf.pick = f => sf.select.add(f); sf.pick(sf.things.find); sf.onClick = (x, y) => sf.select.click(x, y); const D = sf.dress = new dress.Dresser(sf, e, PARTS); sf.tick = (dt, clock) => { D.update(dt, clock); if (D.boats) sf.water.wakes(D.boats.boats, clock); sf.jets?.update(clock); sf.later?.(dt, clock); sf.controls?.follow.place(dt); sf.select.update(dt); sf.panel.update(); }; /* the camera that follows somebody, outline and label come after everybody has moved */
  const part = async (k, after) => { await after; if (want(k)) await D.part(k, () => dress[k](sf, e)); await mark(k); };
  // Things with their own surveyed heights go first; meanwhile the ground arrives, on which everything else stands.
  const plan = file.lines.then(([{ lines }]) => { sf.info = lines; }), alone = ALONE.map(k => part(k, k === 'objects' ? plan : null));
  let [land, streets, , [{ list: records }], [tone], ...maps] = await Promise.all([file.land, file.streets, plan, file.buildings, file.tone, image['ground-road'], image['ground-walk'], image['ground-kind']]); await mark('ground files');
  sf.houses = records; sf.solids = new Solids(records.filter(h => !h.gone)); sf.pick(buildingFinder(sf)); sf.pick(doorFinder(sf)); sf.grid = gridOf(streets.hero); sf.outer = gridOf(streets.outer); sf.steps = gridOf(streets.steps); // the ground meshes as they are drawn, then the survey
  sf.coarse = (x, z) => heightIn(land.city, x, z); // cars, trees and houses give their exact height above this one
  const lie = (x, z) => x > -9600 && z > -3600 && x < 5760 && z < 11760 ? sf.grid.at(x, z) ?? sf.outer.at(x, z) ?? sf.sheets.at(x, z) ?? Math.max(0.95, heightIn(x > -229 && x < 359 && z > -359 && z < 199 ? land.near : land.city, x, z)) : Math.max(0.95, D.shores?.at(x, z) ?? 0); sf.groundAt = (x, z, from = 1e9) => { const y = lie(x, z), o = sf.ponds?.waters.at(x, z); const w = o && o.level > y ? o.level : y, k = sf.ponds?.waters.deck(x, z), f = z < -900 ? sf.dress?.people?.residents?.floor(x, z) : NaN /* the boards of Pier 39 beyond the last sheet of ground */; if (f > w && from > f - 0.4) return f; const d = sf.dress?.landmarks?.works?.deck?.(x, z, from), base = k > w && from > k - 0.4 ? k : w; return d != null && d > base ? d : base; }; /* from: height of whoever asks; below a bridge its deck is no ground */
  sf.streets = buildStreets(e, streets, sf.info, tone, maps.map((b, i) => texture(b, { srgb: false, aniso: i < 2 ? 8 : 4 })));
  // The meshes and the road job in photos own the pending uploads. Avoid
  // holding their arrays in start() and the load promises after transfer.
  streets = file.streets = file.roads = null;
  const swell = file.surf, mist = file.fog, sea = async () => { sf.surf = (await swell ?? []).map((beach, i) => new Surf(e, sf.water, beach, i)); for (const s of sf.surf) await s.open(); const [field] = await mist ?? []; if (field) { sf.fog = new FogBank(e, field); sf.fog.clock(sf.time); await sf.fog.open(STILL); } }; /* its shader is the largest of all, and nobody sees the ocean from here */ const springs = async () => { const [a, b] = await Promise.all([import('./world/jets.js'), import('./world/jets.list.js')]), j = new a.Jets(e, b.fountains(sf.ponds?.list ?? [])); await j.open(); sf.jets = j; }; /* fountains and waterfalls */ const brush = async () => { if (!Q.has('flat') && sf.dress?.trees) sf.dress.bushes = await dress.bushes(sf, e).catch(err => { console.warn('[sf] bushes', err); return null; }); }; { const [all] = await file.sheets; openFar(all); sf.terrain = new Terrain(e, land); sf.water = buildWater(e); if (STILL) await sea(); { const l = await file.ponds; if (l.length) { sf.ponds = new Ponds(e, sf.water, l); sf.pick(sf.ponds.find); } } sf.sheets = new Sheets(e, sf.terrain, all.names, sf.ponds); }
  // Only an already checked pair lets the photograph omit raw depths.
  // If the file is late or fails, take the full photograph without waiting.
  let sheltered = false;
  if (e.bounce && file.lee) file.lee = file.lee.then(m => { if (sf.water.shelterIssue(m)) return null; sheltered = true; return m; });
  runtime(sf, e, { views: VIEWS, still: STILL }); sf.setTime(+(Q.get('t') || 10.4), +(Q.get('day') || 179)); if (!STILL) e.sky.prepare().catch(err => console.warn('[sf] sky', err)); /* ahead of the last steps, which would have to stand still for it */ // late June, mid-morning: the sun reaches both sides of the block and the hydrangeas are out
  sf.setView(first); await mark('ground');
  // Then all the rest side by side, each part as soon as what it needs is there. The riders of the cable cars wait for the cars.
  const traffic = part('traffic');
  await Promise.all([homes.build(e, records.filter(h => !h.gone)).then(async h => { sf.homes = h; await mark('houses'); }), town.build(e, land.city).then(async t => { sf.solids.town = sf.town = t; t.begin(e.camera.position, zoomOf(e.camera.fov)); await mark('city'); }), photos, traffic, ...alone, ...PARTS.filter(k => k !== 'traffic' && !ALONE.includes(k) && !LATER.includes(k)).map(k => part(k, k === 'people' ? traffic : null))]);
  // The helpers are free now and go on with what the first picture does without. It reaches the graphics card, bit by bit, once the picture stands.
  let stands; const up = new Promise(ok => { stands = ok; }), soon = FIRST ? Promise.all([town.rest(up, () => { sf.solids.change([], []); arrange(e); }), ...LATER.filter(want).map(k => D.part(k, () => dress[k](sf, e, up)))]).then(() => { arrange(e); e.afar.again(); }) : null;
  soon?.catch(() => {}); // A distant share can fail before sf.whole starts observing it below.
  if (D.trees) sf.pick(treeFinder(D.trees.forest));
  if (D.landmarks) {
    sf.pick(landmarkFinder(e));
    D.landmarks.listed.then(() => {
      const works = D.landmarks.works;
      const play = D.people?.residents?.F.play;
      play?.link(works.list);
      famous(sf, works);
    });
  }
  if (D.waterfront) sf.pick(shipFinder); if (D.boats) sf.pick(boatFinder(D.boats)); sf.pick(bedFinder(sf)); if (D.parked) sf.pick(D.parked.find); if (D.freeways?.find) sf.pick(D.freeways.find); if (D.things) sf.pick(D.things.find); console.log('[sf] parts', JSON.stringify(D.laps), D.problems.join('; '));
  // Street lamps shine as soon as it gets dark. By day they can wait until the picture stands.
  const lights = async () => { try { e.stars = await new (await import('./engine/stars.js')).Stars(e).build(); { const [{ Beams }, { drive }, F, { Ropes }, { ShoreLights }, far] = await Promise.all([import('./engine/beams.js'), import('./world/things/headlights.js'), import('./world/things/floods.js'), import('./engine/ropes.js'), import('./world/things/shorelights.js'), D.shores ? load('nightlights.bin') : null]), b = new Beams(e), L = D.landmarks?.ctx.lights; drive(sf, b); if (L) { b.sources.push(F.floodLights(e, L, sf.town ? F.roofLamps(sf.town.T) : [])); if (L.ropes.length) e.glows.push(await new Ropes(e, L.ropes, [1.12, 0.98, 0.80]).build()); } if (far) e.glows.push(await new ShoreLights(e, far[0]).build()); e.beams = await b.build(); }  if (D.things && sf.town) { e.lamps = await (await import('./world/things/lamps.js')).light(sf, D.things); e.lamps.shade.whole = STILL; /* a still picture waits until every lamp has its shadows */ } } catch (err) { console.error('[sf] street lamps', err); } }, dark = STILL || e.sky.sun.y < 0.12; if (dark) await lights();
  if (STILL) { await D.things?.detail(false).catch(err => console.error('[sf] detailed things', err)); await sf.ponds?.open().catch(err => console.error('[sf] lakes', err)); await springs().catch(err => console.error('[sf] fountains', err)); await brush(); }
  arrange(e);
  const compiling = e.compile();
  // Around Hyde the hill and street grids are already in place. Sample them
  // while the last programs build. A still waits for the nearby sheets.
  if (FIRST && e.bounce) glow.ground(sf.groundAt);
  await compiling; await mark('shaders'); await sf.settle(!STILL); for (const s of e.sets) s.flush?.(); await mark('settled');
  // Bring the controls in while the first picture draws. Report any error when attaching them below.
  const input = STILL ? null : Promise.all([import('./app/controls.js'), import('./app/pacer.js'), import('./app/sundial.js'), import('./app/exit.js'), import('./app/navigation.js'), import('./app/levels.js')]);
  input?.catch(() => {});
  if (e.bounce) {
    if (!FIRST) glow.ground(sf.groundAt);
    glow.photograph(new Set(Object.values(D.trees?.forest.view ?? {}).filter(Boolean)), o => /^(asset|folk|wire|spars|glass)/.test(o.material?.name || ''), STILL, reach(), sheltered);
    // The shelter map can fail to load even when the lettering arrived. Only the preparation page needs a copy.
    const lee = await file.lee ?? sf.water.survey(sf.groundAt, glow);
    sf.water.setShelter(lee);
    if (sf.made) sf.made.lee = lee;
  }
  if (!Q.has('flat')) { e.afar.measure(o => /golden|^bay |wire|spars|folk|asset|garden|beam|impostor|leaf|bark/.test(`${o.name} ${o.material?.name}`), D.trees?.forest, o => /^(ground|city|bay|grown|alcatraz ground)$|^terrain/.test(o.name)); e.afar.relight(true); } await mark('light'); if (STILL && !RECORD && !Q.has('prepare') && want('later')) await (await import('./world/later.js')).open(sf, { soft: false }); // washing, roofs, animals: a visitor gets them after the first picture
  sf.step(1); await breathe(); sf.step(1); await mark('picture'); if (STILL && Q.has('rooms')) await (await import('./world/interiors/page.js')).open(sf); console.log('[sf] ready in', Math.round(performance.now() - t0), 'ms', JSON.stringify(lap)); sf.ready = true; stands();
  if (FIRST) {
    turns(e).hurry(homes.far.soft).then(() => homes.all());
    sf.sheets.prepare(e.camera.position);
  }
  for (const o of [file, image]) for (const k in o) delete o[k]; /* everything in them is on the graphics card by now */ (D.people?.draw.L.sharpen() ?? Promise.resolve()).catch(() => {}).finally(() => sf.photos.sharpen()); /* one after the other: both at once make the picture stutter */ sf.whole = Promise.resolve(sf.rest?.()).then(() => Promise.all([drafts.finish(e, STILL), turns(e).open(), sf.ponds?.open(), STILL ? null : sea()])).then(() => STILL ? null : brush()).then(() => STILL ? null : springs()).then(() => soon).catch(err => console.error('[sf] dissolves', err)).then(() => { sf.soft = true; if (!STILL) return D.things?.detail(true); }).then(() => { if (!dark) return lights(); }).catch(err => console.error('[sf] detailed things', err)); load('addresses.bin').then(([a]) => { sf.town.names = a; }).catch(() => {});
  if (Q.has('clear')) sf.scan = async say => (await import('./world/clear.scan.js')).scan(sf, say); // tools/prepare.mjs
  if (!STILL) {
    const [{ Controls }, { Pacer }, { SunDial }, { Exit }, { Navigator }, { Levels }] = await input; const c = sf.controls = new Controls(sf, canvas, Object.values(VIEWS));
    const hint = document.getElementById('hint'); hint.classList.add('on'); sf.onUse = () => setTimeout(() => hint.classList.remove('on'), 1800); setTimeout(() => hint.classList.remove('on'), 9000); if (c.used) sf.onUse();
    sf.navigation = new Navigator(sf);
    sf.sun = new SunDial(sf, document.getElementById('clock')); sf.exit = new Exit(sf, document.getElementById('out')); /* out of the houses again */ sf.cinema = async () => sf.film ??= new (await import('./app/film/index.js')).Film(sf); // films: V, or ?film=name
    const cinema = () => import('./app/film/desk.js').then(m => m.toggle(sf, Q.get('film'))).catch(err => console.error('[sf] film', err)); addEventListener('keydown', ev => { if (ev.code === 'KeyV' && !ev.repeat && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName)) cinema(); }); if (Q.get('film')) setTimeout(() => cinema().then(desk => { if (Q.has('play')) desk?.toggle(); }), 900); // &play=1: it starts by itself
    const flyHint = hint.innerHTML;
    let hideHelp;
    sf.onMode = mode => {
      clearTimeout(hideHelp);
      if (mode === 'walk') {
        hint.innerHTML = '<b>W A S D</b> move<i>·</i><b>Shift</b> run<i>·</i><b>Right-drag</b> look<i>·</i><b>C</b> ' +
          (c.firstPerson ? 'third person' : 'first person') + '<i>·</i><b>F</b> fly';
      } else hint.innerHTML = flyHint;
      hint.classList.add('on');
      hideHelp = setTimeout(() => hint.classList.remove('on'), 4800);
    };
    const pace = sf.pacer = new Pacer(e); sf.levels = new Levels(sf, pace, Q.get('level')); // prototype, browsing, film: L, or the button at the bottom right
    let seen = 0;
    const loop = now => {
      requestAnimationFrame(loop);
      const dt = pace.advance(now);
      if (!dt) return;
      if (sf.film?.leads) { const live = sf.film.live; if (live) pace.begin(); sf.film.frame(dt); if (live) pace.end(now); return; }
      c.update(dt); if (sf.levels.still(dt)) { sf.navigation.update(now); return; } c.shoulder?.place(c, dt); sf.sun.update(dt, c.keys); sf.stream(); pace.begin(); sf.step(1, dt); pace.end(now); sf.exit.update(dt); sf.navigation.update(now);
      if (++seen === 6) { reveal(); setTimeout(() => import('./world/interiors/page.js').then(m => m.open(sf)).catch(err => console.error('[sf] insides', err)).then(() => want('later') && import('./world/later.js')).then(m => m && m.open(sf)).catch(err => console.error('[sf] later', err)), 1200); /* rooms behind the panes, and walking in; then all that comes into a city that stands */ }
    };
    requestAnimationFrame(loop);
  }
}
// The picture that stood in for the city makes way for it.
function reveal() { const p = document.getElementById('poster'); bar.classList.add('done'); p?.classList.add('done'); setTimeout(() => { p?.remove(); bar.remove(); }, 800); }
// How high the houses and the trees of the detailed area reach at most.
function reach() { const inside = (x, z) => x > EXT[0] && z > EXT[1] && x < EXT[2] && z < EXT[3], F = sf.dress.trees?.forest; let a = 60, b = 60; for (const h of sf.houses) if (inside(...h.o)) { a = Math.max(a, h.y + h.h + 8); for (const u of h.up ?? []) a = Math.max(a, h.y + (u[5] ?? h.h) + u[4] + 2); } if (F) for (let i = 0; i < F.n; i++) if (inside(F.C[i * 4], F.C[i * 4 + 2])) b = Math.max(b, F.C[i * 4 + 1] + F.C[i * 4 + 3]); return [a, b]; }
// What is drawn first hides what comes later, so big solid things go first and leaves, which cost most, go last. Parts arrive in any order.
const ORDER = [/^house/, /^town/, /^ground/, /^terrain/, /^(asset|parked)/, /^garden/, /bark/, /leaf|impostor/, /^folk/];
function arrange(e) { const rank = o => { const n = `${o.name || o.material?.name || ''}`, i = ORDER.findIndex(r => r.test(n) || r.test(o.material?.name || '')); return i < 0 ? 3.5 : i; }; for (const s of [e.opaque, e.casters]) { const c = s.children, w = new Map(c.map((o, i) => [o, rank(o) * 1e5 + i])); c.sort((a, b) => w.get(a) - w.get(b)); } }

start().catch(err => { console.error(err); sf.failed = String(err.stack || err); });
