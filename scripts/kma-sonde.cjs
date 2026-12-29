'use strict';
// IDs: KMA 고층기상관측지침 (2026.1), table 2.1. Approximate station positions
// https://www.ncei.noaa.gov/pub/data/igra/igra2-station-list.txt
// https://minwon.kma.go.kr/main/obvStn.do (102 and 104)
const stations = {
  47102: ['백령도',37.97396,124.71237], 47104: ['북강릉',37.80456,128.85535],
  47122: ['오산',37.1000,127.0333], 47138: ['포항',36.0320,129.3800],
  47155: ['창원',35.1702,128.5728], 47158: ['광주',35.1167,126.8000],
  47169: ['흑산도',34.6872,125.4510], 47186: ['국가태풍센터',33.3315,126.6784],
  47230: ['덕적도',37.2645,126.1030], 47269: ['안마도',35.3469,126.0305]
};
const standard = new Set([1000,925,850,700,600,500,400]);
const numeric = s => /^[-+]?\d+(?:\.\d+)?$/.test(s) ? Number(s) : NaN;

module.exports = async function sonde(query, now=Date.now()) {
  try {
    const H=3600000, cycle=Math.floor((now-2*H)/(12*H))*12*H;
    const tm=new Date(cycle).toISOString().slice(0,16).replace(/\D/g,'');
    const time=new Date(cycle+9*H).toISOString().slice(0,16);
    const raw=await query('sonde',{tm,stn:0,pa:0,help:0,disp:0});
    if (typeof raw!=='string' || raw.length>4e6) return [];
    // Fixed-width and CSV. Require a matching report cycle, known station and complete T/Td.
    const reports=new Map();
    let schema=null;
    for(const line of raw.split(/\r?\n/)){
      const body=line.replace(/^\s*#*\s*/,'').trim();
      if(!body || body.length>512) continue;
      const fields=body.includes(',') ? body.split(',').map(s=>s.trim()) : body.split(/\s+/);
      if(fields.includes('STN') && fields.includes('PA') && fields.includes('TA') && fields.includes('TD')){
        schema=fields.map(k=>/^(?:YY(?:YY)?MMDDHH(?:MI)?|TM)(?:\(UTC\))?$/.test(k)?'TM':k);
        if(!schema.includes('TM') || ['STN','PA','TA','TD'].some(k=>schema.indexOf(k)!==schema.lastIndexOf(k))) schema=[];
        continue;
      }
      if(/^\s*#/.test(line))continue;
      // Official API허브 OpenAPI UppTempOutput field order if the header is omitted.
      const columns=schema ?? ['TM','STN','PA','GH','TA','TD','WD','WS','FLAG'];
      if(fields.length!==columns.length)continue;
      const cell=k=>fields[columns.indexOf(k)];
      if(cell('TM')!==tm && cell('TM')!==tm.slice(0,10))continue;
      const id=String(cell('STN')).replace(/^(\d{3})$/,'47$1');
      if(!/^47\d{3}$/.test(id)||!stations[id]) continue;
      const [station,refLat,refLon]=stations[id];
      const lat=columns.includes('LAT')?numeric(cell('LAT')):refLat;
      const lon=columns.includes('LON')?numeric(cell('LON')):refLon;
      if(!(Math.abs(lat-refLat)<0.25 && Math.abs(lon-refLon)<0.25))continue;
      const p=numeric(cell('PA')), t=numeric(cell('TA')), td=numeric(cell('TD'));
      if(!standard.has(p)||!(t>=-80 && t<=50 && td>=-85 && td<=t+0.2))continue;
      if(!reports.has(id))reports.set(id,{time,station,lat,lon,levels:new Map()});
      const {levels}=reports.get(id);
      const old=levels.get(p);
      if(!levels.has(p)) levels.set(p,{p,t,td});
      else if(!old || old.t!==t || old.td!==td)levels.set(p,null);
    }
    return Array.from(reports.values(),({levels,...meta})=>({
      ...meta,layers:Array.from(levels.values()).filter(Boolean).sort((a,b)=>b.p-a.p)
    })).filter(r=>r.layers.length);
  } catch { return []; }
};
