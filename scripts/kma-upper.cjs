'use strict';

// KMA API Hub, numerical models §1.6.2. KIMG is case-sensitive.
// The KIM variable list (p. 3) specifies T in K and rh_liq in % over water.
// Neither 'rh' (phase unspecified) nor 'q' (specific humidity) is interchangeable.
const LEVELS = [925, 850, 700, 600, 500];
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
  const unit = variable === 'T' ? 'K' : '%';
  const named = s => [variable, variable + '(' + unit + ')', variable + '[' + unit + ']'].includes(s);
  const validTimes = new Map();
  for (let lead = 0; lead <= MAX_LEAD; lead += 3) validTimes.set(compact(base + lead * HOUR), lead);
  const utc = s => /^(\d{10})(?:00)?$/.exec(s)?.[1];
  let header, meta = false;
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
      const gridCSV = cells.join(',') === 'TMFC,HF,TMEF,LVL,IX,IY,LON,LAT,VALUE' &&
        request.vars === variable && request.group === 'KIMG' && request.data === 'P';
      header = { lead, valid, level, value, label, levels, direct, gridCSV, base: index('TMFC', 'BASE_TIME'),
        unit: index('UNIT', 'UNITS'), count: cells.length };
      continue;
    }
    if (!header || comment || cells.length !== header.count) continue;
    if (header.base >= 0 && utc(cells[header.base]) !== compact(base)) continue;
    if (header.unit >= 0 && cells[header.unit] !== unit) continue;
    if (header.label >= 0 && !named(cells[header.label])) continue;
    if (header.gridCSV) {
      if (!/^\d+$/.test(cells[4]) || !/^\d+$/.test(cells[5]) ||
          !(Math.abs(Number(cells[6])-request.lon)<0.35 && Math.abs(Number(cells[7])-request.lat)<0.35)) continue;
    } else if (!meta && header.label < 0 && header.direct < 0) continue;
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
      if (variable === 'T' ? n < 180 || n > 340 : n < 0 || n > 160) return;
      if (!result.has(hour)) result.set(hour, new Map());
      const row = result.get(hour);
      // Discard conflicting duplicates, never resolve them by row order.
      row.set(p, row.has(p) && row.get(p) !== n ? NaN : n);
    }
    if (header.level >= 0 && header.value >= 0) add(Number(cells[header.level]), cells[header.value]);
    else if (header.level < 0) header.levels.forEach((p, i) => add(p, cells[i]));
  }
  return result;
}

async function kimProfile(lat, lon, query, now = Date.now(), hours = null) {
  if (![lat, lon, now].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180 ||
      now < 0 || now > 4102444800000) return {};
  // Use the latest six-hourly UTC run at least six hours old. Omit lvl_lst
  // to request the full pressure profile, then retain only the specified levels.
  const base = (Math.floor(now / (6 * HOUR)) - 1) * 6 * HOUR;
  const leads = [];
  for(let lead=0;lead<=MAX_LEAD;lead+=3){
    const time = base + lead * HOUR;
    if (!hours || (time>=Math.floor(now/HOUR)*HOUR && [2,3,6,7].includes(hours[kst(time)]?.pty))) leads.push(lead);
  }
  if (!leads.length) return {};
  const params = { group: 'KIMG', data: 'P', tmfc: compact(base), hf1: leads[0], hf2: leads.at(-1),
    hf_int: 3, lon, lat, dataType: 'CSV', help: 1 };
  try {
    const [temp, humidity] = await Promise.all(['T', 'rh_liq'].map(async vars => {
      const req={...params,vars};
      return parseProfile(await query('kim',req),vars,base,req);
    }));
    const out = {};
    for (const hr of leads) {
      const layers = [];
      for (const p of LEVELS) {
        const kelvin = temp.get(hr)?.get(p), rhw = humidity.get(hr)?.get(p);
        if (Number.isFinite(kelvin) && Number.isFinite(rhw)) {
          layers.push({ p, t: Math.round((kelvin - 273.15) * 100) / 100, rhw });
        }
      }
      if (layers.length) out[kst(base + hr * HOUR)] = layers;
    }
    return out;
  } catch { return {}; }
}

module.exports = kimProfile;
module.exports.kimProfile = kimProfile;
