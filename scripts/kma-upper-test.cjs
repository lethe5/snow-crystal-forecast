'use strict';
const assert = require('node:assert/strict');
const { kimProfile, collectProfiles } = require('./kma-upper.cjs');
// Synthetic parser fixtures only. No API key or network access.
const now = Date.parse('2026-12-29T05:51Z');
const calls = [];
function get(T, rh_liq) {
  return kimProfile(37.5, 127, async (id, params) => {
    calls.push([id, params]);
    return { T, rh_liq }[params.vars];
  }, now);
}
async function test() {
  const h = '#START7777\n# TMFC TMEF VARN LEVEL VALUS NAME\n';
  const a = '2026122818 2026122821 ';
  const T = h + a + '16 850 2.58150e+02 T(K)\n' + a + '16 925 265.38 T(K)\n#7777END';
  const r = '# TMFC,HF,LEVEL(hPa),rh_liq(%)\n2026122818,3,925,96.3\n2026122818,3,850,99.9';
  const expected = { '2026-12-29T06:00': [{p:925,t:-7.77,rhw:96.3},{p:850,t:-15,rhw:99.9}] };
  assert.deepEqual(await get(T, r), expected);
  assert.equal(calls.length, 2);
  for (const [id,p] of calls) {
    assert.equal(id, 'kim');
    assert.equal(p.group, 'KIMG');
    assert.equal(p.tmfc, '2026122818');
    assert.equal(p.data, 'P');
    assert.equal(p.hf_int, 3);
    assert.equal(p.authKey, undefined);
  }
  assert.deepEqual(await get('# variable=T, unit=K\nHF,925,850,700\n003,265.38,258.15,255.2',r), expected);
  assert.deepEqual(await get('HF,LEVEL,T\n3,850,258.15\n3,925,265.38',r), expected);
  assert.deepEqual(await get(T, h + a + '17 850 99.9 rh_liq(%)'), {
    '2026-12-29T06:00': [{p:850,t:-15,rhw:99.9}] });
  for (const invalid of [
    '# 오류: abc\n' + r, 'error', '{}', '', null, r.replace('rh_liq','rh'),
    r.replace('%', 'kg/kg'), r.replaceAll(',3,', ',6,'), r.replaceAll('2026122818','2026122812'),
    r.replaceAll(',3,', ',4,'), r.replace('HF','TIME'), '3,850,99.9\n3,925,96.3',
    'TMEF,LEVEL,rh_liq\n2026122822,850,99.9', 'HF,LEVEL,rh_liq\n3,850,99.9\n3,850,99.8'
  ]) assert.deepEqual(await get(T, invalid), {});
  assert.deepEqual(await get(T.replaceAll('T(K)', 'T(C)'),r), {});
  assert.deepEqual(await get('HF,LEVEL,T\n3,850,-10.5',r), {});
  const csv = 'TMFC,HF,TMEF,LVL,IX,IY,LON,LAT,VALUE\n';
  const point = '2026122818,3,2026122821,850,442,625,127.032,37.52,';
  const kelvin = csv + point + '258.15', water = csv + point + '99.90';
  assert.deepEqual(await get(kelvin.toLowerCase(),water.replace('VALUE','Value')),
    {'2026-12-29T06:00':[{p:850,t:-15,rhw:99.9}]});
  assert.deepEqual(await get(kelvin,water.replace('LON,LAT','LAT,LON')), {});
  assert.deepEqual(await get(kelvin,water.replace('VALUE','RH')), {});
  assert.deepEqual(await get(kelvin,water),{'2026-12-29T06:00':[{p:850,t:-15,rhw:99.9}]});
  assert.deepEqual(await get(kelvin,water.replace('127.032','126.3')), {});
  // Two nearby grid cells are not interchangeable, even inside the search radius.
  assert.deepEqual(await get(kelvin,water.replace('442','443')), {});
  assert.deepEqual(await get(kelvin,water.replace('127.032','127.132')), {});
  assert.deepEqual(await get(kelvin,water.replace('2026122821','2026122822')), {});
  assert.deepEqual(await get(water,kelvin), {});
  const scoped=[];
  await kimProfile(37.5,127,async (id,q)=>{scoped.push([q.hf1,q.hf2]);return ''},now,
    {'2026-12-29T06:00':{pty:3},'2026-12-29T15:00':{pty:2},'2026-12-29T18:00':{pty:0}});
  assert.deepEqual(scoped,[[12,12],[12,12]]);
  assert.deepEqual(await kimProfile(37.5,127,async () => {throw Error('network');},now), {});
  await testExtraFields(csv);
  console.log('KIM synthetic profile cases passed');
}

async function testExtraFields(csv) {
  const first='2026-12-29T15:00', dry='2026-12-29T18:00', last='2026-12-29T21:00';
  const hours = { [first]:{pty:3}, [dry]:{pty:0}, [last]:{pty:2} };
  const place = lon => ({lat:37.5,lon,hours,upper:{}});
  const levels = [1000,975,950,925,900,875,850,800,750,700,650,600,550,500,450,400];
  const sites = [place(127),place(128),place(129)];
  const order = [], calls = [];
  let stillReading = 0;
  const pool = async (tasks, workers, handler) => {
    assert.equal(workers, 2);
    for (let i=0;i<tasks.length;i+=workers) {
      await Promise.all(tasks.slice(i,i+workers).map(handler));
    }
  };
  const query = async (id, q) => {
    const {lon,vars} = q;
    calls.push([id,q]);
    order.push(vars);
    const row = (p,v,lead=12) => {
      const utc = {12:'2026122906',15:'2026122909',18:'2026122912'}[lead];
      return [q.tmfc,lead,utc,p,442,625,lon,37.5,v].join(',')+'\n';
    };
    if (vars==='T' || vars==='rh_liq') {
      if (lon===129 && vars==='T') throw Error('Failure of one mandatory field');
      stillReading++;
      await new Promise(resolve=>setImmediate(resolve));
      stillReading--;
      const value = vars==='T' ? 263.15 : 98;
      return csv + [...levels,300].map(p=>row(p,value)).join('') + row(850,value,15) + row(700,value,18);
    }
    assert.equal(stillReading,0);
    if (lon===128 && vars==='tqc') throw Error('Optional field unavailable');
    if (vars==='tqc') return csv + row(850,'3e-4') + row(925,'0') + row(900,-1) + row(875,'') +
      row(800, 9.999e20) + row(750,'1e999') + row(650,'.0001') + row(600,'nan') +
      row(550,'0.004') + row(550,'0.005') + row(500,0.3) + row(700,0.01,15) + row(700,0.002,18);
    if (vars==='tqi') return csv + row(700,0.0003).replace('2026122818','2026122812') +
      row(650,0.0005).replace('2026122906','2026122912') + row(850,0.0006) + row(850,0.003,18);
    if (vars==='tqs') return csv + row(850,0.001).replace('442',lon===127?'443':'442');
    if (vars==='w') return csv + row(700,-0.4) + row(600,0) + row(550,0.5) + row(500,-999) + row(450,100);
  };
  assert.equal(await collectProfiles(sites,pool,query,now),2);
  assert.equal(stillReading,0);
  assert.deepEqual(order,['T','rh_liq','T','rh_liq','T','rh_liq','tqc','tqc','tqi','tqi','tqs','tqs','w','w']);
  for (const [id,q] of calls) {
    assert.equal(id,'kim');
    assert.deepEqual(q, {group:'KIMG',data:'P',tmfc:'2026122818',hf1:12,hf2:18,hf_int:3,
      lon:q.lon,lat:37.5,dataType:'CSV',help:1,vars:q.vars});
  }
  const extras = {925:{tqc:0},850:{tqc:0.0003,tqi:0.0006},700:{w:-0.4},600:{w:0},550:{w:0.5}};
  const layer = (p,extra) => ({p,t:-10,rhw:98,...extra});
  assert.deepEqual(sites[0].upper,{
    [first]: levels.map(p=>layer(p,extras[p])),
    [last]: [layer(700,{tqc:.002})]
  });
  assert.deepEqual(sites[1].upper[first].find(l=>l.p===850),layer(850,{tqi:.0006,tqs:.001}));
  assert.deepEqual(sites[2].upper,{});

  const named = place(127);
  await collectProfiles([named],pool,async (id,q)=>{
    const name = {
      T:'T(K)',rh_liq:'rh_liq(%)',tqc:'tqc(g/kg)',tqi:'tqi[kg/kg]',tqs:'tqc(kg/kg)',w:'w(Pa/s)'
    }[q.vars];
    const v = {T:263.15,rh_liq:98}[q.vars] ?? 0.001;
    return 'HF,LEVEL,'+name+'\n12,700,'+v;
  },now);
  assert.deepEqual(named.upper,{[first]:[layer(700,{tqi:0.001})]});

  // A depleted collector budget cuts off enrichment without affecting T/RH.
  const limited = place(127);
  let remaining = 2;
  await collectProfiles([limited],async (tasks,workers,handler)=>{
    if (remaining>0) await pool(tasks,workers,handler);
  },async(id,q)=>{remaining--;return query(id,q)},now);
  assert.equal(remaining,0);
  assert.deepEqual(limited.upper[first],levels.map(p=>layer(p)));

  const batches = [127,128,130,131,132].map(place);
  order.length=0;
  await collectProfiles(batches,pool,query,now);
  assert.deepEqual(order.slice(0,10),Array(5).fill(['T','rh_liq']).flat());
  assert.deepEqual(order.slice(10),['tqc','tqi','tqs','w'].flatMap(v=>Array(4).fill(v))
    .concat(['tqc','tqi','tqs','w']));
}
test();
