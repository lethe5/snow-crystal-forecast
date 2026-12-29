'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs');
const code = ['model','kma'].map(n => fs.readFileSync(__dirname+'/../site/'+n+'.js','utf8')).join('\n');
const {habit, forms, kinds, analyse, blendKma, weather, denseCloud, representative, saturationRatio, iceExcess} =
  Function(code+';return {habit,forms,kinds,analyse,blendKma,weather,denseCloud,representative,saturationRatio,iceExcess}')();
const {descent,profileLevel,candidates,vaporTransfer,warmPhase,forecastProfile,refinements,heightAt,snowAmount} =
  Function(code+';return {descent,profileLevel,candidates,vaporTransfer,warmPhase,forecastProfile,refinements,heightAt,snowAmount}')();
const {weatherSources,surfaceSummary}=Function(code+';return {weatherSources,surfaceSummary}')();
const near = (actual, expected, tol = .001) =>
  assert(Math.abs(actual - expected) < tol, actual+' should be near '+expected);

// Growth regions. Test the low-supersaturation cutoff, water saturation and
// both endpoints and the midpoint of the sloping side-branch boundary.
const water = 100 * (saturationRatio(-15) - 1);
near(water, 15.852);
for (const [t,si,expected] of [
  [-.01,.01,'plate'], [-3.99,1,'plate'], [-4,1,'column'], [-5,5,'column'], [-7.99,3,'column'],
  [-8,3.8,'multiple'], [-8,3.81,'plate'], [-8,9,'sector'], [-15,.01,'multiple'],
  [-15,water-.01,'plate'], [-15,water,'sector'], [-15,water+.01,'sector'],
  [-12.69,16,'sector'], [-12.7,16,'dendrite'], [-14.9,18.49,'sector'], [-14.9,18.5,'dendrite'],
  [-17.1,21,'dendrite'], [-17.11,21,'sector'], [-20,10,'plate'], [-20,22,'sector'],
  [-20.01,10,'transition'], [-21,3.8,'multiple'], [-21.99,4,'transition'], [-22,4,'poly'],
  [-40,3.8,'multiple'], [-40,3.81,'poly'], [-40.01,8,null],
  [-15,105*saturationRatio(-15)-100,'dendrite'], [-15,105.01*saturationRatio(-15)-100,null],
  [0,2,null], [-15,0,null], [-15,-.2,null], [-5,null,null], [null,2,null], [NaN,2,null], [-15,Infinity,null]
]) {
  assert.equal(habit(t,si), expected, 'T='+t+', Si='+si);
  if (expected) assert.ok(kinds[forms[expected]?.art], 'Missing illustration details for '+expected);
}

// The only supersaturated level in the archived Seoul example.
const time = '2026-12-27T23:00';
const sample = {
  time:[time], temperature_2m:[-1.4], snowfall:[.09], weather_code:[71], surface_pressure:[1015.9],
  temperature_850hPa:[-10.9], relative_humidity_850hPa:[99], geopotential_height_850hPa:[1436],
  geopotential_height_700hPa:[2905]
};
const ifs = (fields = {}, elevation = 37) => analyse({...sample,...fields},0,elevation);
const raw = ifs();
assert.equal(raw.shape, 'multiple');
assert.equal(raw.best.form, raw.shape);
near(raw.best.si, 2.094);
near(raw.best.rhw, 91.719);
near(raw.best.excess, .04143); // g/m³
assert.equal(denseCloud(raw), null); // 99% mixed-phase RH is far below 98% RHw.
near(iceExcess(-15,99), .894);

// Higher Si in colder air can still mean less excess vapour per unit volume.
const two = ifs({temperature_700hPa:[-30],relative_humidity_700hPa:[106]});
assert.equal(two.layers.length, 2); // 106% relative to ice is below water saturation.
assert.equal(two.best.p, 850);
assert.equal(two.shape, 'multiple');
assert.equal(two.layers.find(l => l.p===700).form, 'poly');
const dry = ifs({relative_humidity_850hPa:[95],temperature_700hPa:[-30],relative_humidity_700hPa:[97]});
assert.equal(dry.shape, null);
assert.equal(dry.best.p, 850);
assert.equal(dry.best.form, null);
assert.equal(representative([{...dry,snow:2},raw]), raw);
for (const fields of [
  {surface_pressure:[850]}, {temperature_850hPa:[0]}, {geopotential_height_850hPa:[null]},
  {relative_humidity_850hPa:[null]}, {relative_humidity_850hPa:[-1]}, {relative_humidity_850hPa:[120]}
]) assert.equal(ifs(fields).layers.length, 0);
assert.equal(ifs({},1436).shape, null);
const clear = ifs({snowfall:[0],weather_code:[0]});
assert.equal(clear.shape, null);
assert.equal(denseCloud(clear), null);

// KIM supplies RH over liquid water. Two distinct valid levels are required.
const lower = {p:850,t:-6,rhw:78}, upper = {p:700,t:-15,rhw:99};
function kma(profile, pty = 3, base = raw) {
  return blendKma(base, {hours:{[time]:{source:'실황',temp:1,pty,sky:1}},upper:{[time]:profile}});
}
const sunny = kma([lower,upper],0);
assert.equal(weather(sunny), 'sun');
assert.equal(sunny.snow, 0);
assert.equal(sunny.shape, null);
const mixed = kma([lower,upper],6,clear);
assert(mixed.kim);
assert.equal(weather(mixed), 'mixed');
assert.equal(mixed.ground, 1);
assert.equal(mixed.snow, null);
assert.equal(mixed.shape, 'plate');
// An observation can sit alongside a short-term snowfall forecast and an IFS temperature.
const mergeSurface=fields=>blendKma(raw,{hours:{[time]:fields}});
const obs=mergeSurface({source:'실황',pty:3,snowText:'0.8 cm',snowCm:.8});
assert.deepEqual(weatherSources(obs),{
  precip:'기상청 실황',surface:'ECMWF IFS',snow:'기상청 단기예보',air:'ECMWF IFS'
});
assert.deepEqual(weatherSources(mixed),{
  precip:'기상청 실황',surface:'기상청',snow:'',air:'기상청 KIM'
});
assert.equal(snowAmount(sunny).amount,undefined); // PTY alone is not a measured 0 cm.
assert.equal(snowAmount(mergeSurface({source:'단기',pty:0,snowText:'0 cm',snowCm:0})).amount,0);
assert.equal(weatherSources(mergeSurface({source:'초단기',pty:6})).precip,'기상청 초단기예보');
assert.equal(weatherSources(mergeSurface({source:'단기',pty:3})).precip,'기상청 단기예보');
assert.deepEqual(weatherSources(mergeSurface({source:'실황',temp:0})),{
  precip:'ECMWF IFS',surface:'기상청',snow:'ECMWF IFS',air:'ECMWF IFS'
});
assert.deepEqual(weatherSources({known:false}),{precip:'',surface:'',snow:'',air:''});
assert.equal(surfaceSummary([mixed]),'기상청');
assert.equal(surfaceSummary([clear]),'ECMWF IFS');
assert.equal(surfaceSummary([obs]),'기상청 · ECMWF IFS');
assert.equal(surfaceSummary([mixed,clear]),'기상청 · ECMWF IFS');
assert.equal(surfaceSummary([{}]),'자료 없음');
near(mixed.best.si, 14.693);
near(mixed.best.rhw, 99);
const humid = rhw => kma([lower,{...upper,rhw}]);
assert.equal(denseCloud(humid(97.99)), null);
assert.equal(denseCloud(humid(98)).k, 'sector');
near(denseCloud(humid(99)).si, water);
assert.equal(humid(100).shape, 'sector');
assert.equal(denseCloud(humid(100)), null);
assert.equal(humid(105).shape, 'dendrite');
assert.equal(denseCloud(kma([lower,{...upper,t:-5}])), null); // Still columnar at 100% RHw.
assert.equal(denseCloud(kma([lower,{...upper,t:-21}])), null);
const dryKim = humid(70);
assert(dryKim.kim);
assert.equal(dryKim.shape, null); // Valid dry levels override a supersaturated IFS profile.
assert.equal(kma([lower,{...upper,t:-14.9,rhw:118.49/saturationRatio(-14.9)}]).shape, 'sector');
const column = kma([{p:850,t:-5,rhw:100},{p:700,t:-30,rhw:100}]);
// Water-saturated at both levels: the warmer column has more excess vapor,
// yet slower normalized deposition due to heat removal and diffusivity.
near(column.layers[0].excess, .164);
near(column.layers[0].transfer*1e9,2.1943);
near(column.layers[1].transfer*1e9,2.4924);
assert.equal(column.best.p, 700);
assert.equal(column.shape, 'poly');
assert.deepEqual(candidates(column).map(x=>x.key),['poly','column']);
near(candidates(column)[0].share,.5318);
for (const profile of [[upper],[upper,upper],[lower,{...upper,rhw:105.01}],[upper,{...lower,t:0}]]) {
  const fallback = kma(profile);
  assert(!fallback.kim);
  assert.equal(fallback.shape, raw.shape);
}
assert(!kma([lower,upper],3,ifs({},1500)).kim);
assert.equal(kma([upper],3,clear).shape, raw.shape);
assert.equal(kma([lower,upper],3,ifs({surface_pressure:[null]})).shape, null);
console.log('Snow growth regions, layer selection and forecast merging tests passed');

// Equal geometry and ventilation, independent of the direction of transfer.
near(vaporTransfer(700,-15,.138749)*1e9,2.6463);
near(vaporTransfer(700,-15,-.138749)*1e9,-2.6463);
assert.equal(warmPhase(1000,2,90),'melt');
assert.equal(warmPhase(1000,2,50),'dry');
assert.equal(profileLevel(925,0,750,20,1016,37,true).phase,'dry');
assert.equal(profileLevel(925,0,750,100,1016,37,true).phase,'neutral');
const level=(p,t,z,si,extra)=>profileLevel(p,t,z,(si+100)/saturationRatio(t),1016,37,true,extra);
const crystal=level(700,-15,2905,19.5);
const needle=level(850,-5,1436,6);
const cold=level(925,-2,733,1);
const dryLevel=level(850,-7,1436,-5);
const thaw=profileLevel(925,2,733,95,1016,37,true);
const above=level(600,-20,4060,-9,{tqc:.0002});
const drop=level(850,-6,1436,-3,{tqc:.0002,tqi:.00002,tqs:.0003,w:-.23});
const fall=forecastProfile([above,thaw,drop,crystal],true);
const way=descent(fall,fall.best);
assert.deepEqual(way.path.map(l=>l.p),[700,850,925]);
assert.deepEqual(way.melt,[thaw]);
assert.deepEqual(way.dry,[drop]);
assert.deepEqual(way.wet,[drop]);
assert.deepEqual(way.both,[drop]);
assert.equal(way.liquidKnown,false);
assert.equal(descent({...fall,ground:2,reh:85,pressure:985},fall.best).surface,'melt');
assert.equal(descent({...fall,ground:2,pressure:985},fall.best).surface,'warm');
assert.equal(descent({...fall,ground:2,mixed:true},fall.best).surface,'mixed');
assert.equal(descent(clear,raw.best),null);
assert.equal(descent(fall,null),null);
assert.deepEqual(candidates(clear),[]);
assert.deepEqual(refinements('column',needle),['needle','hollow']);
assert.deepEqual(refinements('column',level(850,-5,1436,1)),[]);
assert.deepEqual(refinements('column',level(850,-5,1436,2)),['hollow']);
assert.deepEqual(refinements('dendrite',crystal),['fern']);
assert.deepEqual(refinements('plate',crystal),[]);
assert.equal(descent(forecastProfile([cold,needle],true),needle).capped,true);
const bottom=level(1000,-2,90,1);
for(const profile of [[bottom,needle],[bottom,thaw,needle]]){
  assert.equal(descent(forecastProfile(profile,true),needle).capped,false);
}
assert.equal(forecastProfile([bottom,thaw,needle],true).integrated,false);
const full=forecastProfile([crystal,dryLevel,cold],true);
assert(full.integrated);
near(full.best.weight/full.best.transfer,(2905-1436)/2);
assert(!forecastProfile([crystal,cold],true).integrated);
const many=forecastProfile([cold,needle,level(700,-14,2905,2)],true);
const list=candidates(many);
near(list.reduce((v,x)=>v+x.share,0),1);
assert(list.every(x=>kinds[x.key]&&x.layer.form&&x.share>0));
const overlap=forecastProfile([profileLevel(925,-5,900,95.3,1016,37,true),
  profileLevel(850,-11,1600,92.5,1016,37,true)],true);
const combined=candidates(overlap);
assert.equal(combined[0].key,'short');
assert.equal(combined[0].layer.p,850);
assert(!combined.some(x=>x.key==='column'));
near(combined.reduce((v,x)=>v+x.share,0),1);
assert.equal(candidates(raw).length,3);
for(const item of candidates(raw))near(item.share,1/3,1e-12);
assert.equal(Object.keys(kinds).length,13);
assert.equal(snowAmount({known:true,snowText:'1 cm 미만'}).amount,undefined);
assert.equal(snowAmount({known:true,snow:0}).amount,0);
const interpolated=heightAt(raw,800);
assert(interpolated>1436&&interpolated<2905);
assert.equal(heightAt(raw,900),null);
const extra=kma([{p:800,t:-9,rhw:97,tqc:0,tqi:-1,tqs:.00001,w:.12},lower,upper]);
assert(extra.kim);
const middle=extra.layers.find(l=>l.p===800);
assert.equal(middle.tqc,0);
assert.equal(middle.tqi,undefined);
assert.equal(middle.tqs,.00001);
assert.equal(middle.w,.12);
assert(!extra.integrated); // A missing 750 hPa sample splits the profile.
const ifsWarm=ifs({geopotential_height_925hPa:[750],temperature_925hPa:[2],
  relative_humidity_925hPa:[90],vertical_velocity_925hPa:[-.06],relative_humidity_2m:[97]});
assert.equal(ifsWarm.layers.length,1);
assert.equal(descent(ifsWarm,ifsWarm.best).melt[0].w,-.06);
const replaced=kma([lower,upper],3,ifsWarm);
assert.equal(replaced.reh,undefined);
assert.equal(replaced.profile.length,2);
assert.equal(descent(replaced,replaced.best).melt.length,0);
assert.equal(kma([upper],3,ifsWarm).profile[0].phase,'melt');
console.log('Transfer, multi-level growth, fine shapes and descent checks passed');
