import * as THREE from 'three';
import { Engine } from './engine/renderer.js';
import { Bounce, APPLY } from './engine/bounce.js';
import { unpack } from './world/pack.js';
import { naip, roads as curbs } from './world/city.js';
import { Terrain, heightIn, openLand, openRoads } from './world/terrain.js';
import { Town } from './world/town/index.js';
import { buildStreets, heightGrid } from './world/streets.js';
import { buildWater } from './world/water.js';
import { VIEWS } from './app/views.js';
import { runtime } from './app/runtime.js';
import { Solids } from './world/solids.js';
import { Houses } from './world/buildings/index.js';
import { Selection, buildingFinder } from './app/select.js';
import { Things } from './world/objects.js';
import * as dress from './world/dress.js';
import { treeFinder, bedFinder, landmarkFinder, shipFinder, boatFinder } from './app/finders.js';

const sf = window.sf = { ready: false, THREE }; const Q = new URLSearchParams(location.search), STILL = Q.has('still');
const canvas = document.getElementById('c');
const grab = async n => { const r = await fetch('/world/' + n); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(`${n} is missing: run its script in tools/bake`); return r; };
const load = async n => unpack(await (await grab(n)).arrayBuffer()), json = async n => (await grab(n)).json();
const texture = async (n, { srgb = true, aniso = 16, wrap = THREE.ClampToEdgeWrapping } = {}) => { const r = await fetch('/world/' + n); if (!r.ok || !/image/.test(r.headers.get('content-type') || '')) return null; const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', imageOrientation: 'flipY' }); const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.wrapS = t.wrapT = wrap; t.needsUpdate = true; return t; }; sf.texture = texture;

// Progress while the city is put together, and a notice when a newer version is waiting, so nobody keeps testing an old page.
const STEPS = ['download', 'heights', 'cuts', 'streets', 'city', 'houses', 'setup', 'shores', 'landmarks', 'waterfront', 'boats', 'trees', 'gardens', 'cars', 'parked', 'objects', 'traffic', 'people', 'compile', 'light', 'frame 1'], bar = document.getElementById('load'); let at = 0;
const breathe = () => new Promise(r => setTimeout(r, 0)), progress = async n => { at = Math.max(at, STEPS.indexOf(n) + 1); if (STILL) return; bar.querySelector('b').style.width = Math.round(at / STEPS.length * 100) + '%'; await breathe(); };
if (STILL) bar.remove(); else { const get = () => fetch('/stamp.txt', { cache: 'no-store' }).then(r => r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.text() : null).catch(() => null), chip = document.getElementById('fresh'), go = () => location.reload(); chip.onclick = go; addEventListener('keydown', ev => { if (ev.code === 'KeyR' && chip.classList.contains('on') && !ev.ctrlKey && !ev.metaKey) go(); }); get().then(v0 => v0 && setInterval(async () => { const v = await get(); if (v && v !== v0) chip.classList.add('on'); }, 6000)); }

async function start() {
  const e = new Engine(canvas, { shadowSize: 3072 }); e.resize(innerWidth, innerHeight, 1); const glow = new Bounce(e, { box: [-420, -900, 620, 420] }); if (!Q.has('flat')) e.setBounce(glow, APPLY); e.compile(); if (!new Set((Q.get('skip') || '').split(',')).has('people')) import('./world/assets/folk/cast.js').then(m => m.loadCast(e)).catch(() => {}); const t0 = performance.now(); // people take longest to unpack, on other threads: start now
  let tl = t0; const lap = sf.laps = {}; const mark = n => { const t = performance.now(); lap[n] = Math.round(t - tl); tl = t; return progress(n); };
  const [[land, close], homes, roads, info, houses, nc, nn, nh, nr, tone, ...maps] = await Promise.all([load('land.bin').then(l => Promise.all(l.map(openLand))), grab('homes.bin').then(r => r.arrayBuffer()), load('streets.bin'), json('streets.json'), json('buildings.json'), texture('naip_city.jpg'), texture('naip_near.jpg'), texture('naip_hero.jpg'), load('roads.bin').then(l => openRoads(l[0])), grab('tone.bin').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null), texture('ground-road.webp', { srgb: false, aniso: 8 }), texture('ground-walk.webp', { srgb: false, aniso: 8 }), texture('ground-kind.png', { srgb: false, aniso: 4 })]);
  await mark('download'); const flat = new THREE.DataTexture(new Uint8Array([128, 124, 112, 255]), 1, 1); flat.colorSpace = THREE.SRGBColorSpace; flat.needsUpdate = true; naip.tCity.value = nc || flat; naip.tNear.value = nn || naip.tCity.value; naip.tHero.value = nh || naip.tNear.value; curbs.tRoads.value = nr.edge; curbs.tSoft.value = nr.soft; naip.tBay.value = naip.tAngel.value = naip.tYbi.value = flat;
  sf.info = info; sf.houses = houses; sf.solids = new Solids(houses); sf.grid = heightGrid(roads, [-230, -360, 360, 200], 0.2); sf.outer = heightGrid(roads, [-420, -900, 620, 420], 0.5); // the ground meshes as they are drawn, then the survey
  sf.groundAt = (x, z) => sf.grid.at(x, z) ?? sf.outer.at(x, z) ?? Math.max(0.95, heightIn(x > -229 && x < 359 && z > -359 && z < 199 ? close : land, x, z));
  await mark('heights'); { // leave out what the detailed models replace
    const r = await dress.replacements(); dress.cut(roads, r.wharf, r.covers); sf.gone = r.gone; }
  await mark('cuts'); sf.streets = buildStreets(e, roads, info, tone, maps); await mark('streets'); sf.terrain = new Terrain(e, land); { const { x0, z0, res, W, H, a, k, b } = land; sf.town = await new Town(e).load(homes, { x0, z0, res, W, H, a, k, b }, sf.gone); sf.solids.town = sf.town; } await mark('city'); sf.water = buildWater(e); sf.select = new Selection(sf, e, document.getElementById('card')).add(buildingFinder(sf)); sf.things = new Things(sf); sf.pick = f => sf.select.add(f); sf.pick(sf.things.find); sf.roads = roads; sf.tick = (dt, clock) => { sf.dress?.update(dt, clock); if (sf.dress?.boats) sf.water.wakes(sf.dress.boats.boats, clock); }; sf.onClick = (x, y) => sf.select.click(x, y);
  runtime(sf, e, { views: VIEWS, still: STILL }); sf.setTime(+(Q.get('t') || 10.4), +(Q.get('day') || 179)); // late June, mid-morning: the sun reaches both sides of the block and the hydrangeas are out
  sf.setView(Q.get('view') || 'hyde');
  e.compile(); sf.homes = await new Houses(e, houses.filter(h => !h.gone)).load(); await mark('houses'); e.compile(); await sf.settle(); await mark('setup');
  { const D = sf.dress = new dress.Dresser(sf, e), skip = new Set((Q.get('skip') || '').split(',')); for (const k of ['shores', 'landmarks', 'waterfront', 'boats', 'trees', 'gardens', 'cars', 'parked', 'objects', 'traffic', 'people']) { if (!skip.has(k)) await D.part(k, () => dress[k](sf, e)); if (/landmarks|trees|gardens|cars|objects|traffic/.test(k)) e.compile(); await progress(k); } // the driver compiles on its own threads: give it each part as soon as it exists
    mark('dress'); if (D.trees) sf.pick(treeFinder(D.trees.forest)); if (D.landmarks) sf.pick(landmarkFinder(e)); if (D.waterfront) sf.pick(shipFinder); if (D.boats) sf.pick(boatFinder(D.boats)); sf.pick(bedFinder(sf)); if (D.parked) sf.pick(D.parked.find); console.log('[sf] parts', JSON.stringify(D.laps), D.problems.join('; ')); } await e.compile(); await mark('compile'); if (e.bounce) { glow.ground(sf.groundAt); glow.photograph(new Set(Object.values(sf.dress.trees?.forest.view ?? {}).filter(Boolean)), o => /^(asset|people|wire|spars|glass)/.test(o.material?.name || ''), STILL); sf.water.setShelter(sf.groundAt, glow); } if (!Q.has('flat')) { e.afar.measure(o => /golden|^bay |wire|spars|people|asset|garden|beam|impostor|leaf|bark/.test(`${o.name} ${o.material?.name}`), sf.dress.trees?.forest); e.afar.relight(true); } await mark('light'); sf.step(1); await mark('frame 1'); sf.step(1); mark('frame 2'); console.log('[sf] ready in', Math.round(performance.now() - t0), 'ms', JSON.stringify(lap)); sf.ready = true; bar.classList.add('done'); grab('addresses.txt').then(r => sf.town.read(r)).catch(() => {});
  if (!STILL) {
    const [{ Controls }, { Pacer }, { SunDial }] = await Promise.all([import('./app/controls.js'), import('./app/pacer.js'), import('./app/sundial.js')]); const c = sf.controls = new Controls(sf, canvas, Object.values(VIEWS)), pace = sf.pacer = new Pacer(e); let last = 0;
    const hint = document.getElementById('hint'); hint.classList.add('on'); sf.onUse = () => setTimeout(() => hint.classList.remove('on'), 1800); setTimeout(() => hint.classList.remove('on'), 9000); if (c.used) sf.onUse();
    sf.sun = new SunDial(sf, document.getElementById('clock')); const loop = now => { requestAnimationFrame(loop); if (!pace.due(now)) return; const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now; c.update(dt); sf.sun.update(dt, c.keys); sf.select.update(dt); sf.stream(); pace.begin(); sf.step(1, dt); pace.end(now); }; requestAnimationFrame(loop);
  }
}
start().catch(err => { console.error(err); sf.failed = String(err.stack || err); });
