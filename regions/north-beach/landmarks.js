// Landmarks of North Beach, Chinatown and downtown that are seen from afar: always drawn, no change of level. The rules' houses in their places are taken out in houses.js.
import { ferryBuilding } from './ferry.js';
import { sentinelBuilding } from './sentinel.js';
import { dragonGate } from './gate.js';
import { oldStMarys } from './church.js';
import { hallidie } from './hallidie.js';
import { hobartBuilding } from './hobart.js';

export default ctx => { for (const f of [ferryBuilding, sentinelBuilding, dragonGate, oldStMarys, hallidie, hobartBuilding]) try { f(ctx); } catch (e) { console.error('[north-beach]', f.name, e); } };
