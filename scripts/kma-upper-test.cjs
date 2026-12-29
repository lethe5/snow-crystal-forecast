'use strict';
const assert = require('node:assert/strict');
const { kimProfile } = require('./kma-upper.cjs');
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
  assert.deepEqual(await get(kelvin,water),{'2026-12-29T06:00':[{p:850,t:-15,rhw:99.9}]});
  assert.deepEqual(await get(kelvin,water.replace('127.032','126.3')), {});
  assert.deepEqual(await get(kelvin,water.replace('2026122821','2026122822')), {});
  assert.deepEqual(await get(water,kelvin), {});
  const scoped=[];
  await kimProfile(37.5,127,async (id,q)=>{scoped.push([q.hf1,q.hf2]);return ''},now,
    {'2026-12-29T06:00':{pty:3},'2026-12-29T15:00':{pty:2},'2026-12-29T18:00':{pty:0}});
  assert.deepEqual(scoped,[[12,12],[12,12]]);
  assert.deepEqual(await kimProfile(37.5,127,async () => {throw Error('network');},now), {});
  console.log('KIM synthetic profile cases passed');
}
test();
