// What is asked from the city's open data portal (data.sf.gov), set by set. Only the columns written here ever reach this computer: no owner, no official, no editor, no phone number.
//   node tools/data/sfgov.mjs                    the list, with what is on disk
//   node tools/data/sfgov.mjs get roll meters    fetch these into data/raw/sfgov/<name>/ (add --fresh to ask again)
//   node tools/data/sfgov.mjs get all
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { RAW } from './lib.mjs'; import { read, socrata } from './kit.mjs';
const words = s => s.trim().split(/\s+/).join(',');
// Whether a trade name is the owner's own name is worked out on the server; what comes here is one word, never the owner's name.
const W1 = "upper(split_part(ownership_name,' ',1))", W2 = "upper(split_part(ownership_name,' ',2))", DBA = 'upper(dba_name)', FIRM = ['% INC%', '% LLC%', '% L.L.C%', '% L L C%', '% CORP%', '% CO', '% CO.%', '% COMPANY%', '% LTD%', '% LP', '% L.P%', '% LLP%', '% PC', '% P.C%', '% APC%', '%PARTNERS%', '%ASSOC%', '%TRUST%', '%FOUNDATION%', '%CHURCH%', '%UNIVERSITY%', '%SCHOOL%', '%CITY OF%', '%BANK%', '%GROUP%', '%VENTURE%', '%HOLDINGS%', '%PROPERTIES%', '%ENTERPRISE%', '%SERVICES%', '%RESTAURANT%', '%HOTEL%', '%MANAGEMENT%', '%SOCIETY%', '%CENTER%', '%CLUB%'];
const OWNER = `case(${FIRM.map(f => `upper(ownership_name) like '${f}'`).join(' or ')},'firm',true,'person') as owner`;
const SAME = `case(${DBA}=upper(ownership_name),'all',length(${W1})>2 and length(${W2})>2 and contains(${DBA},${W1}) and contains(${DBA},${W2}),'two',length(${W1})>2 and contains(${DBA},${W1}),'one',length(${W2})>2 and contains(${DBA},${W2}),'one',true,'none') as shares`;
export const ASK = {
  roll: { id: 'wv5m-vpq2', page: 50000, where: "closed_roll_year='2025'", select: words('parcel_number property_location use_code use_definition property_class_code property_class_code_definition year_property_built number_of_bathrooms number_of_bedrooms number_of_rooms number_of_stories number_of_units zoning_code construction_type lot_depth lot_frontage property_area basement_area lot_area lot_code percent_of_ownership exemption_code exemption_code_definition status_code misc_exemption_value homeowner_exemption_value current_sales_date assessed_fixtures_value assessed_improvement_value assessed_land_value assessed_personal_property_value assessor_neighborhood_code assessor_neighborhood analysis_neighborhood the_geom') },
  lotfacts: { id: 'acdm-wktn', page: 50000, where: 'active=true', select: words('blklot mapblklot odd_even zoning_code zoning_district in_asr_secured_roll analysis_neighborhood planning_district') },
  addresses: { id: 'ramy-di5m', page: 50000, select: words('eas_fullid eas_baseid eas_subid address_number address_number_suffix street_name street_type cnn unit_number parcel_number zip_code longitude latitude nhood complete_landmark_name') },
  businesses: { id: 'g8m3-pdis', page: 20000, where: "location_end_date is null and dba_end_date is null and administratively_closed is null and upper(city) like '%SAN FRANCISCO%'", select: words('uniqueid dba_name full_business_address business_zip dba_start_date location_start_date self_reported_naics_code lic_code_descriptions_list parking_tax transient_occupancy_tax location business_corridor neighborhoods_analysis_boundaries') + ',' + OWNER + ',' + SAME },
  landuse: { id: 'c5ge-t6pj', page: 50000, select: words('ludb_id centroid_l centroid_1 resunits resunits_s cie med mips retail pdr visitor total_comm parking_lo garage open_space residentia geography_type mapblklot major_mult special_jurisdiction') },
  landareas: { id: 'c5ge-t6pj', page: 1000, where: "geography_type!='parcel'", select: words('ludb_id mapblklot the_geom') },
  rents: { id: 'gdc7-dmcn', page: 50000, where: "submission_year='2026'", select: words('block_num unit_count block_address occupancy_type occupancy_or_vacancy_date_year bedroom_count bathroom_count square_footage monthly_rent base_rent_includes_water_sewer base_rent_includes_natural_gas base_rent_includes_electricity past_occupancy year_property_built point analysis_neighborhood') },
  tall: { id: '5kya-mfst', select: words('objectid name address mapblocklot date height_ft stories_above_grade stories_below_grade occupancy structural_material structural_types structural_system facade_material foundation_system typ_story_height attyp_story_height base_plan_size tower_plan_size mep_levels square_footage completion_date retrofit_date polygon') },
  energy: { id: '96ck-qcfe', page: 50000, select: words('unique_identifier parcel_number building_name building_address floor_area category property_type year_built benchmark_year site_eui electricity_use_grid_purchase natural_gas_use district_steam_use latitude longitude') },
  facilities: { id: 'nc68-ngbr', select: words('facility_id common_name address city block_lot owned_leased department_name gross_sq_ft longitude latitude') },
  landmarks: { id: 'rzic-39gi', select: words('objectid landmarkno name address yearbuilt style proptype status the_geom') },
  schools: { id: '7e7j-59qk', select: words('record_type cds_code district school status open_date charter_yesno educational_program_type entity_type low_grade high_grade public_yesno latitude longitude street_address analysis_neighborhood') },
  colleges: { id: '6adp-a5yv', select: words('institutio address campus the_geom') },
  attendance: { id: 'e6tr-sxwg', select: words('objectid_1 aaname e_aa_name e_aa_schno the_geom') },
  guards: { id: 'ujya-ewdj', select: words('objectid cnn street1 street2 street3 street4 num_guards primary_st secondary school_nam shape') },
  sweeping: { id: 'yhqp-riqs', select: words('blocksweepid cnn corridor limits cnnrightleft blockside weekday fromhour tohour week1 week2 week3 week4 week5 holidays line') },
  rules: { id: 'hi6h-neyh', select: words('objectid agency regulation days hrs_begin hrs_end regdetails rpparea1 rpparea2 rpparea3 length_ft hrlimit exceptions from_time to_time enacted shape') },
  meters: { id: '8vzz-qzz9', select: words('objectid parking_space_id post_id ms_pay_station_id ms_space_num on_offstreet_type osp_id jurisdiction pm_district_id blockface_id active_meter_flag reason_code meter_type cap_color old_rate_area street_name street_num street_seg_ctrln_id orientation longitude latitude') },
  meterhours: { id: 'qq7v-hds4', page: 100000, where: "enddate>'2026-12-31' and startdate<'2026-12-24' and scheduletype!='FREE'", select: words('postid dayofweek starttime endtime scheduletype hourlyrate timelimitminutes startdate') },
  curbzones: { id: 'wntw-x37e', page: 40000, where: "(policy_sub_category is null or policy_sub_category!='Street Cleaning')", select: words('curb_zone_id blockface_id street_cnn side_of_street length_ft num_spaces curb_start curb_end policy_category policy_sub_category curb_policy_priority days_of_week time_of_day_start time_of_day_end weeks_of_month designated_period designated_period_except max_stay max_stay_unit rate rate_unit vehicle_type vehicle_type_except vehicle_property activity purpose shape') },
  curbspaces: { id: '9ivs-nf5y', select: words('objectid cnn st_name st_type prkg_sply year shape') },
  garages: { id: 'vqzx-t7c4', select: words('objectid osp_id facility_name street_address location facility_type owner services veh_entry_lanes veh_exit_lanes capacity street_seg_ctrln_id main_entrance_lat main_entrance_long shape') },
  carparks: { id: 'mizu-nf6z', select: words('objectid off_id_1 address_1 g_l_1 primetyp_1 definiti_1 regcap_1 valetcap_1 mc_cap_1 lotgone monopen monclose satopen satclose sunopen sunclose the_geom') },
  parks: { id: 'gtr9-ntp6', select: words('objectid property_id property_name longitude latitude acres propertytype address city complex ownership shape') },
  pitches: { id: 'ib5c-xgwu', select: words('objectid facility_id facility_name facility_type squarefeet property_id property_name longitude latitude city shape') },
  restrooms: { id: 'wfq4-upmv', select: words('uid name resource_type water_fountain bottle_filler dog_fountain latitude longitude address access source') },
  signals: { id: 'ybh5-27n2', select: words('objectid cnn street1 street2 street3 street4 type ped_signal ped_actuat aps shape') },
  stopsigns: { id: '4542-gpa3', select: words('objectid street x_street direction st_facing cnn status shape') },
  speeds: { id: '3t7b-gebn', select: words('objectid cnn street st_type from_st to_st speedlimit schoolzone schoolzone_limit shape') },
  streets: { id: '3psu-pn9h', where: 'active=true', select: words('cnn lf_fadd lf_toadd rt_fadd rt_toadd streetname f_st t_st f_node_cnn t_node_cnn accepted classcode jurisdiction layer nhood oneway line') },
  buslanes: { id: 'tzh6-6j82', select: words('objectid st_name from_st to_st direction hours hrs_begin hrs_end day_type muni_route taxi redlane status shape') },
  stops: { id: 'i28k-bkz6', select: words('objectid stopid stopname onstreet atstreet position orientation shelter accessibilitymask serviceplanningstoptype latitude longitude') },
  lines: { id: '9exe-acju', select: words('objectid lineabbr route_name direction pattern pattern_type service_ca sub_type signid shape') },
  bartexits: { id: 'm2xz-p7ja', select: '*' },
  shuttles: { id: 'hnxa-ebrb', select: words('objectid stop_id location bus_zone_t zone_hours length position latitude longitude status') },
  racks: { id: 'hn4j-6fx5', select: words('objectid address location street placement racks spaces install_yr lat lon') },
  bikecounters: { id: '7j2t-hunp', select: words('objectid counter location cnn_block lat lon install_date') },
  bikecounts: { id: 'v4v2-5x7s', select: words('objectid loc_id location cnn yr2006_pm yr2007_pm yr2008_pm yr2009_pm yr2010_pm yr2011_pm yr2013_pm yr2014_pm yr2015_pm yr2016_pm yr2017_pm shape') },
  bins: { id: '5buk-jp7b', where: 'removeddate is null', select: words('objectid cantype cancolor onstreet fromstreet streetcorner latitude longitude') },
  parklets: { id: 'jczu-j2ku', select: words('permit_number permit_address street_name cross_street_1 permit_status permit_purpose permit_approval_date permit_end_date envista_facility_type envista_facility_subindicator latitude longitude') },
  nightlife: { id: '86e8-rfem', select: words('permit_number permit_status license_type dba_name street_address point') },
  events: { id: 'v9cz-kk5i', select: words('objectid case_num type status start_dt end_dt street from_st to_st cnn veh_imp shape') },
  trucks: { id: 'rqzj-sfat', where: "status in('APPROVED','ISSUED','REQUESTED')", select: words('objectid facilitytype permit address blocklot fooditems latitude longitude dayshours expirationdate') },
  truckhours: { id: 'jjew-r69b', select: words('scheduleid permit dayorder start24 end24 locationid locationdesc optionaltext latitude longitude') },
  kitchens: { id: 'tvy3-wexg', page: 50000, select: words('permit_number permit_type dba street_address_clean inspection_date facility_rating_status latitude longitude') },
  hoods: { id: 'j2bu-swwd', select: words('nhood the_geom') },
  hoodnames: { id: 'gfpk-269f', select: words('name the_geom') },
  lampreports: { id: 'vw6y-z8j6', page: 50000, where: "service_name like '%treetlight%' and lat is not null", select: words('service_request_id requested_datetime service_subtype service_details agency_responsible street lat long') },
  signposts: { id: 'm48z-6ji4', page: 50000, where: "status_code='IS' and sign_support in('OVERHEAD MAST ARM','UTILITY POLE','LIGHT POLE','MUNI POLE','SIGNAL POLE','4X4 WOOD POST')", select: words('objectid sign_code sign_support corner_side_facing intersection streetname cnn point_x point_y') },
  survey2019: { id: 'qmdj-wtj2', select: '*' }, survey2021: { id: 'b7eg-vqw2', select: '*' },
};
export const city = (name, fresh = false) => { if (!ASK[name]) throw new Error('nothing is asked under the name ' + name); return socrata(name, ASK[name], fresh); };
export const have = name => fs.existsSync(path.join(RAW, 'sfgov', name, 'about.json'));
if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), fresh = args.includes('--fresh'), asked = args.slice(1).filter(a => !a.startsWith('--')), T0 = Date.now();
  if (args[0] !== 'get') for (const [n, q] of Object.entries(ASK)) { const a = have(n) ? read(path.join(RAW, 'sfgov', n, 'about.json')) : null; console.log(n.padEnd(13), q.id, a ? `${String(a.rows).padStart(8)}  changed ${a.changed}  fetched ${a.day}  ${a.licence ?? 'no licence named'}  ${a.name}` : '       -  not here'); }
  else for (const n of asked[0] === 'all' ? Object.keys(ASK) : asked) { const t = Date.now(); try { const { about } = await city(n, fresh); console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(5) + ' s ', n.padEnd(13), about.rows, `(${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { console.error(n, 'did not come:', e.message.slice(0, 400)); process.exitCode = 1; } }
}
