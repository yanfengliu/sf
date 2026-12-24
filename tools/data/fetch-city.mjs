// City open data (DataSF, public domain dedication) paged into data/raw/datasf/*.json.
import { cached, get, pool } from './lib.mjs';
const HERO = 'within_box(%g,37.8085,-122.4235,37.7985,-122.4125)';
const sets = {
  footprints: { id: 'ynuv-fyni', page: 12000, n: 180000, sel: 'sf16_bldgid,mblr,gnd_min_m,median_1st_m,hgt_median_m,hgt_maxcm,hgt_mincm,peak_1st_m,p2010_zminn88ft,p2010_zmaxn88ft,shape' },
  curbs: { id: 'emxt-b6yg', page: 4000, n: 24000 },
  trees: { id: 'tkzw-k3nq', page: 50000, n: 250000, sel: 'treeid,species,description,siteinfo,mapdbh,dbhrange,plotsize,latitude,longitude' },
  parcels: { id: 'acdm-wktn', page: 5000, n: 5000, where: 'active=true AND ' + HERO.replace('%g', 'shape'), sel: 'blklot,mapblklot,from_address_num,to_address_num,street_name,street_type,zoning_code,shape' },
  lots: { id: 'acdm-wktn', par: 1, /* the server turns away more than that */ page: 5000, n: 240000, where: 'active=true', sel: 'blklot,mapblklot,from_address_num,to_address_num,street_name,street_type,zoning_code,shape' }, // every lot of the city; `parcels` above is the part around Lombard Street that the first area was built from
  assessor: { id: 'wv5m-vpq2', page: 50000, n: 250000, where: "closed_roll_year='2025'", sel: 'parcel_number,property_location,use_code,property_class_code,year_property_built,number_of_stories,number_of_units,construction_type,lot_frontage,lot_depth,property_area' },
  streets: { id: '3psu-pn9h', page: 20000, n: 20000 },
  signs: { id: 'm48z-6ji4', page: 20000, n: 20000, where: HERO.replace('%g', 'shape') },
  crosswalks: { id: 'g9zy-srvv', page: 20000, n: 20000 },
};
const only = process.argv.slice(2);
await Promise.all(Object.entries(sets).filter(([k]) => !only.length || only.includes(k)).map(async ([k, s]) => {
  const t = Date.now(), pages = Math.ceil(s.n / s.page);
  try {
    const parts = await pool(Array.from({ length: pages }, (_, i) => i), s.par ?? 5, async i => {
      const q = new URLSearchParams({ $limit: s.page, $offset: i * s.page, $order: ':id' });
      if (s.sel) q.set('$select', s.sel); if (s.where) q.set('$where', s.where);
      const b = await cached(`datasf/${k}/${i}.json`, () => get(`https://data.sfgov.org/resource/${s.id}.json?${q}`, { timeout: 55000 }));
      return JSON.parse(b).length;
    });
    console.log(k, parts.reduce((a, b) => a + b, 0), ((Date.now() - t) / 1000).toFixed(1) + 's');
  } catch (e) { console.log(k, 'ERR', e.message); }
}));
