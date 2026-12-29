'use strict';

// KMA API Hub, numerical models §1.6.2. KIMG is case-sensitive.
// The KIM variable list (p. 3) specifies T in K and rh_liq in % over water.
// Neither 'rh' (phase unspecified) nor 'q' (specific humidity) is interchangeable.
const LEVELS = [1000, 975, 950, 925, 900, 875, 850, 800, 750, 700, 650, 600, 550, 500, 450, 400];
// Broad sanity bounds, not thresholds for classifying a cloud. The optional
// fields retain their native units and are omitted if missing or invalid.
const VARIABLES = {
  T: ['K', 180, 340], rh_liq: ['%', 0, 160],
  tqc: ['kg/kg', 0, .1], tqi: ['kg/kg', 0, .1], tqs: ['kg/kg', 0, .1],
  w: ['m/s', -80, 80]
};
const EXTRA = ['tqc', 'tqi', 'tqs', 'w'];
const HOUR = 3600000;
const MAX_LEAD = 84;
const compact = ms => new Date(ms).toISOString().slice(0, 13).replace(/\D/g, '');
const kst = ms => new Date(ms + 9 * HOUR).toISOString().slice(0, 13) + ':00';

function fields(line) {
  // Numeric CSV or the equivalent whitespace-delimited table. Preserve missing cells.
  const cells = line.includes(',') ? line.split(',') : line.trim().split(/\s+/);
  return cells.map(s => s.trim().replace(/^"([^"]*)"$/, '$1').trim());
}

function parseProfile(raw, variable, base, request) {
  const result = new Map();
  if (typeof raw !== 'string' || raw.length > 2e6 ||
      /^\s*[[{<]/.test(raw) || /^\s*#?\s*(?:오류|error)\s*:/im.test(raw)) return result;
  const [unit, min, max] = VARIABLES[variable];
  const named = s => [variable, variable + '(' + unit + ')', variable + '[' + unit + ']'].includes(s);
  const validTimes = new Map();
  for (let lead = 0; lead <= MAX_LEAD; lead += 3) validTimes.set(compact(base + lead * HOUR), lead);
  const utc = s => /^(\d{10})(?:00)?$/.exec(s)?.[1];
  let header, meta;
  for (const source of raw.split(/\r?\n/)) {
    const line = source.trim();
    if (!line) continue;
    const comment = line.startsWith('#');
    const content = line.replace(/^#+\s*/, '');
    const declaration = /^(?:vars?|name|variable|변수명)\s*[:=]\s*([^,\s]+)/i.exec(content);
    if (comment && declaration) {
      const u = /\bunits?\s*[:=]\s*([^,\s]+)/i.exec(content);
      meta = named(declaration[1]) && (!u || u[1] === unit);
      continue;
    }
    const cells = fields(content);
    const names = cells.map(c => c.toUpperCase().replace(/[(\[](?:UTC|HPA|H)[)\]]$/, ''));
    const index = (...opts) => names.findIndex(x => opts.includes(x));
    const lead = index('HF', 'FH', 'FHR', 'FORECAST_HOUR', 'LEAD_HOUR', 'EF');
    const valid = index('TMEF', 'VALID_TIME', 'VALID_UTC');
    if (lead >= 0 || valid >= 0) {
      if (content.includes(':')) continue; // help text, e.g. "# TMEF : ..."
      const level = index('LEVEL', 'LEV', 'LVL', 'PRES', 'PRESSURE', 'HPA');
      const direct = cells.findIndex(named);
      // The related KIM NC point format spells its numeric column VALUS.
      const value = direct >= 0 ? direct : index('VALUE', 'VAL', 'VALUS', 'VALUES', 'DATA');
      const label = index('NAME', 'VAR', 'VARS', 'VARIABLE', 'VAR_NAME');
      const levels = names.map(c => /^(\d{3,4})(?:HPA)?$/.exec(c)?.[1]).map(Number);
      // The API's pressure-level CSV does not repeat the requested variable.
      // Trust VALUE only for this exact schema and the matching fixed request.
      // KIM varies the case of CSV labels. The requested variable itself
      // must still match exactly (in particular T and rh_liq).
      const gridCSV = cells.join(',').toUpperCase() === 'TMFC,HF,TMEF,LVL,IX,IY,LON,LAT,VALUE' &&
        request.vars === variable && request.group === 'KIMG' && request.data === 'P';
      header = { lead, valid, level, value, label, levels, direct, gridCSV, base: index('TMFC', 'BASE_TIME'),
        lon: index('LON', 'LONGITUDE'), lat: index('LAT', 'LATITUDE'), ix: index('IX'), iy: index('IY'),
        unit: index('UNIT', 'UNITS'), count: cells.length };
      continue;
    }
    if (!header || comment || cells.length !== header.count || meta === false) continue;
    if (header.base >= 0 && utc(cells[header.base]) !== compact(base)) continue;
    if (header.unit >= 0 && cells[header.unit] !== unit) continue;
    if (header.label >= 0 && !named(cells[header.label])) continue;
    if (!header.gridCSV && !meta && header.label < 0 && header.direct < 0) continue;
    const hasCoords = header.lon >= 0 || header.lat >= 0, hasGrid = header.ix >= 0 || header.iy >= 0;
    if (hasCoords && !(Math.abs(Number(cells[header.lon]) - request.lon) < .35 &&
        Math.abs(Number(cells[header.lat]) - request.lat) < .35)) continue;
    if (hasGrid && (!/^\d+$/.test(cells[header.ix]) || !/^\d+$/.test(cells[header.iy]))) continue;
    const point = [header.ix, header.iy, header.lon, header.lat].map(i => i < 0 ? '' : Number(cells[i])).join('/');
    let hour;
    if (header.valid >= 0) {
      hour = validTimes.get(utc(cells[header.valid]));
      if (hour === undefined) continue;
    }
    if (header.lead >= 0) {
      const hf = cells[header.lead];
      if (!/^\+?\d{1,3}$/.test(hf) || +hf > MAX_LEAD || +hf % 3 ||
          (hour !== undefined && +hf !== hour)) continue;
      hour = +hf;
    }
    if (hour < request.hf1 || hour > request.hf2) continue;
    function add(p, v) {
      if (!LEVELS.includes(p) || !/^[+-]?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?$/.test(v)) return;
      const n = Number(v);
      if (!Number.isFinite(n) || n < min || n > max) return;
      if (result.point === undefined) result.point = point;
      if (result.point !== point) result.conflict = true;
      if (!result.has(hour)) result.set(hour, new Map());
      const row = result.get(hour);
      // Discard conflicting duplicates, never resolve them by row order.
      row.set(p, row.has(p) && row.get(p) !== n ? NaN : n);
    }
    if (header.level >= 0 && header.value >= 0) add(Number(cells[header.level]), cells[header.value]);
    else if (header.level < 0) header.levels.forEach((p, i) => add(p, cells[i]));
  }
  return result.conflict ? new Map() : result;
}

async function readProfile(lat, lon, query, now, hours) {
  if (![lat, lon, now].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180 ||
      now < 0 || now > 4102444800000) return null;
  // Use the latest six-hourly UTC run at least six hours old. Omit lvl_lst
  // to request the full pressure profile, then retain only the specified levels.
  const base = (Math.floor(now / (6 * HOUR)) - 1) * 6 * HOUR;
  const leads = [];
  for(let lead=0;lead<=MAX_LEAD;lead+=3){
    const time = base + lead * HOUR;
    if (!hours || (time>=Math.floor(now/HOUR)*HOUR && [2,3,6,7].includes(hours[kst(time)]?.pty))) leads.push(lead);
  }
  if (!leads.length) return null;
  const params = { group: 'KIMG', data: 'P', tmfc: compact(base), hf1: leads[0], hf2: leads.at(-1),
    hf_int: 3, lon, lat, dataType: 'CSV', help: 1 };
  async function field(vars) {
    const req = { ...params, vars };
    try { return parseProfile(await query('kim', req), vars, base, req); }
    catch { return new Map(); }
  }
  // Wait for both requests even if one fails, before allowing another pass.
  const [temp, humidity] = await Promise.all([field('T'), field('rh_liq')]);
  if (!temp.size || !humidity.size || temp.point !== humidity.point) return null;
  const upper = {};
  for (const hr of leads) {
    const layers = [];
    for (const p of LEVELS) {
      const kelvin = temp.get(hr)?.get(p), rhw = humidity.get(hr)?.get(p);
      if (Number.isFinite(kelvin) && Number.isFinite(rhw)) {
        layers.push({ p, t: Math.round((kelvin - 273.15) * 100) / 100, rhw });
      }
    }
    if (layers.length) upper[kst(base + hr * HOUR)] = layers;
  }
  if (!Object.keys(upper).length) return null;
  // Bind optional requests to this location, model cycle and forecast window.
  const point = temp.point;
  async function enrich(variable) {
    const extra = await field(variable);
    if (extra.point !== point) return;
    for (const hr of leads) {
      const values = extra.get(hr);
      if (!values) continue;
      for (const layer of upper[kst(base + hr * HOUR)] || []) {
        const value = values.get(layer.p);
        if (Number.isFinite(value)) layer[variable] = value;
      }
    }
  }
  return { upper, enrich };
}

async function kimProfile(lat, lon, query, now = Date.now(), hours = null) {
  const profile = await readProfile(lat, lon, query, now, hours);
  return profile?.upper || {};
}

// Each pass uses the collector's existing request, byte and time limits.
// Keep the priority of the input list even when responses arrive out of order.
async function collectProfiles(snowy, pool, query, now) {
  const jobs = snowy.map(data => ({ data }));
  await pool(jobs, 2, async job => {
    const { data } = job;
    const profile = await readProfile(data.lat, data.lon, query, now, data.hours);
    if (profile) {
      data.upper = profile.upper;
      job.enrich = profile.enrich;
    }
  });
  const ready = jobs.filter(job => job.enrich);
  // With widespread snowfall, spending all remaining calls on just the
  // first field leaves no paired cloud-ice/snow values anywhere. Complete
  // the four optional passes in small batches, in existing regional order.
  for (let i=0; i<ready.length; i+=4) {
    const batch=ready.slice(i,i+4);
    for (const variable of EXTRA) await pool(batch, 2, job => job.enrich(variable));
  }
  return ready.length;
}

module.exports = kimProfile;
module.exports.kimProfile = kimProfile;
module.exports.collectProfiles = collectProfiles;
