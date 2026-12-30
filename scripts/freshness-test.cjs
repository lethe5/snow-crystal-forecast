'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs');
const code = ['model','kma'].map(n => fs.readFileSync(__dirname+'/../site/'+n+'.js','utf8')).join('\n');
const H = 3600000, now = Date.parse('2026-12-30T09:23:00+09:00');
const city = ['서울',37.57,126.98], key = '37.57_126.98';
const row = {time:'2026-12-30T09:00',layers:[],ground:2};
const radios = [{station:'서울',lat:city[1],lon:city[2]}];
const files = new Map();
const fetch = async url => ({ok:true,json:async () => files.get(url.split('?')[0])});
class Clock extends Date { static now(){return now} }
const {localData,blendKma,kmaDelayNotice} =
  Function('fetch','Date',code+';return {localData,blendKma,kmaDelayNotice}')(fetch,Clock);

function load(age, publicationAge=age, sondeAge=age) {
  const time = now-age;
  files.set('./latest.json', {enabled:true,time:now-publicationAge,locations:{[key]:time},
    radios,sondeTime:now-sondeAge});
  files.set('./data/'+key+'.json', {lat:city[1],lon:city[2],time,
    hours:{[row.time]:{source:'단기',temp:-1,pty:0}}});
  return localData(city,[city]);
}

async function test() {
  const fresh = await load(4*H);
  assert.equal(fresh.sonde.station,'서울');
  const current = blendKma(row,fresh);
  assert.equal(kmaDelayNotice(current),'');
  assert.ok(kmaDelayNotice(current,now+1));

  // A new publication must not reset the collection time of a reused location.
  const reused = await load(8*H,H,4*H+1);
  assert.equal(reused.sonde,null);
  const delayed = blendKma(row,reused);
  assert.equal(delayed.ground,-1);
  assert.match(kmaDelayNotice(delayed),/01:23/);
  assert.equal(kmaDelayNotice(blendKma({...row,time:'2026-12-30T10:00'},reused)),'');

  assert.match(kmaDelayNotice(blendKma(row,await load(12*H))),/21:23/);
  assert.equal(await load(12*H+1,H),null);
  assert.equal(await load(12*H+1),null);
  console.log('KMA forecast freshness and radiosonde checks passed');
}
test().catch(error => {console.error(error);process.exitCode=1});
