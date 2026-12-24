// Map layers that departments of the city show to everyone on their public map server (services.arcgis.com, organization of the City and County of San Francisco): lamps, buried wires, hydrants, signals for bicycles, news racks, flower stands.
//   node tools/data/layers.mjs                      the list, with what is on disk
//   node tools/data/layers.mjs get lamps hydrants   fetch these into data/raw/layers/<name>/ (add --fresh to ask again; `get all`)
// Only the columns written here are asked for, never who drew or changed a thing. A layer whose department has closed it for reading is left alone (the low-pressure hydrants of July 2026 are such a one).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { RAW, get, pool } from './lib.mjs'; import { CLIENT, TODAY, read } from './kit.mjs';
const SF = 'https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/', NONE = 'no licence stated; public map layer of a city department', words = s => s.trim().split(/\s+/).join(',');
export const LAYERS = {
  lamps2019: { url: SF + 'Streetlights/FeatureServer/0', id: 'FID', title: 'Street lights of the Public Utilities Commission with their lamps (state of 2019)', fields: words('ASSETNUM POLE_TYPE POLE_NUMBE MATERIAL L1_WATT L1_TYPE L1_LUMINAI L1_SIDE L2_WATT L2_TYPE L2_LUMINAI L2_SIDE L3_WATT L3_TYPE L3_LUMINAI L3_SIDE STREET_NAM STREET_TYP STREET_BLO STATUS') },
  lamps: { url: SF + 'SFPUC_Streetlights/FeatureServer/0', id: 'objectid', title: 'Street lights of the Public Utilities Commission (state of 2026)', fields: words('assetnum pole_type pole_number material street_name street_type status') },
  buried: { url: SF + 'Undergrounded_Streets/FeatureServer/0', id: 'FID', title: 'Streets whose wires are under the ground (state of 2019)', fields: words('CNN Status STREETNAME LAYER'), flat: true },
  hydrants: { url: SF + 'Firefighting_ESF_4/FeatureServer/4', id: 'objectid_12', title: 'Low-pressure hydrants (state of 2018)', fields: words('gis_id hyd_id hyd_size smbl_rotat elevation pr_system hydranttyp hydrantsta outlet1 outlet2 emerg_wtr_ year_instl area') },
  hydrants2: { url: SF + 'Firefighting_ESF_4/FeatureServer/3', id: 'objectid', title: 'High-pressure hydrants (state of 2018)', fields: words('hydrant_id layer type installedy intername') },
  cisterns: { url: SF + 'Firefighting_ESF_4/FeatureServer/2', id: 'objectid_1', title: 'Cisterns under the streets (state of 2018)', fields: words('cnn location') },
  alarms: { url: SF + 'Firefighting_ESF_4/FeatureServer/1', id: 'objectid', title: 'Fire alarm boxes (state of 2018)', fields: words('box address intersecti call_type status') },
  bikesignals: { url: SF + 'Bike_Signal_Inventory_Final/FeatureServer/0', id: 'OBJECTID', title: 'Signals for bicycles (state of 2026)', fields: words('phase_ID cnn_intersection street1 street2 signal_type phase_serving_direction exclusive_phase phase_install_year') },
  flowers: { url: SF + 'Flower_Stands_2026__Active_and_Inactive_Sites/FeatureServer/0', id: 'ObjectId', title: 'Places of flower stands (state of 2026)', fields: words('Description') },
  newsracks: { url: SF + 'News%20Rack%20Locations/FeatureServer/0', id: 'OBJECTID', title: 'News racks on pedestals (state of 2022)', fields: words('Active CNN Columns Rows Dimensions Location RemovalDate AdUnit DigitalAdUnit numUnits PedestalID') },
};
export async function layer(name, fresh = false) {
  const L = LAYERS[name]; if (!L) throw new Error('no layer is known under the name ' + name); const dir = path.join(RAW, 'layers', name), done = path.join(dir, 'about.json'); if (!fresh && fs.existsSync(done)) { const a = read(done); if (a.fields === L.fields) return { about: a, rows: read(path.join(dir, 'rows.json')) }; }
  const ask = async o => { const r = await get(`${L.url}${o ? '/query' : ''}?${new URLSearchParams({ f: 'json', ...o })}`, { type: 'json', tries: 6, timeout: 60000, headers: { 'user-agent': CLIENT } }); if (r.error) throw new Error(`${name}: ${r.error.code} ${r.error.message} ${(r.error.details ?? []).join(' ')}`); return r; };
  const v = await ask(null); if (!/Query/.test(v.capabilities ?? '')) throw new Error(`${name}: its department has closed it for reading`); const n = (await ask({ where: '1=1', returnCountOnly: true })).count, page = Math.min(2000, v.maxRecordCount || 1000), key = v.objectIdField ?? L.id;
  const parts = await pool(Array.from({ length: Math.ceil(n / page) }, (_, i) => i), 2, async i => (await ask({ where: '1=1', outFields: L.fields, returnGeometry: !L.flat, outSR: 4326, orderByFields: key, resultOffset: i * page, resultRecordCount: page })).features.map(f => ({ ...f.attributes, ...(L.flat ? {} : { at: f.geometry && Number.isFinite(f.geometry.x) ? [f.geometry.x, f.geometry.y] : null }) }))), rows = parts.flat(); if (rows.length !== n) console.log(`${name}: ${rows.length} rows came, ${n} were announced`);
  const last = v.editingInfo?.dataLastEditDate ?? v.editingInfo?.lastEditDate, about = { name: L.title, licence: NONE, url: L.url.replace(/\/\d+$/, ''), changed: last ? new Date(last).toISOString().slice(0, 10) : null, day: TODAY, rows: rows.length, fields: L.fields }; fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'rows.json'), JSON.stringify(rows)); fs.writeFileSync(done, JSON.stringify(about, null, 1)); return { about, rows };
}
if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), fresh = args.includes('--fresh'), asked = args.slice(1).filter(a => !a.startsWith('--'));
  if (args[0] !== 'get') for (const [n, q] of Object.entries(LAYERS)) { const p = path.join(RAW, 'layers', n, 'about.json'), a = fs.existsSync(p) ? read(p) : null; console.log(n.padEnd(11), a ? `${String(a.rows).padStart(6)}  changed ${a.changed}  fetched ${a.day}` : '     -  not here', q.title); }
  else for (const n of asked[0] === 'all' ? Object.keys(LAYERS) : asked) try { const { about, rows } = await layer(n, fresh); console.log(n.padEnd(11), about.rows, JSON.stringify(rows[0]).slice(0, 400)); } catch (e) { console.error(n, 'did not come:', e.message.slice(0, 300)); process.exitCode = 1; }
}
