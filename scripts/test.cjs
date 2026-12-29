'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs');
const code = ['model','kma'].map(n => fs.readFileSync(__dirname+'/../site/'+n+'.js','utf8')).join('\n');
const {habit, forms, kinds, analyse, blendKma, weather, denseCloud, representative, saturationRatio, iceExcess} =
  Function(code+';return {habit,forms,kinds,analyse,blendKma,weather,denseCloud,representative,saturationRatio,iceExcess}')();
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
assert.equal(column.best.p, 850);
assert.equal(column.shape, 'column');
near(column.best.excess, .164);
for (const profile of [[upper],[upper,upper],[lower,{...upper,rhw:105.01}],[upper,{...lower,t:0}]]) {
  const fallback = kma(profile);
  assert(!fallback.kim);
  assert.equal(fallback.shape, raw.shape);
}
assert(!kma([lower,upper],3,ifs({},1500)).kim);
assert.equal(kma([upper],3,clear).shape, raw.shape);
assert.equal(kma([lower,upper],3,ifs({surface_pressure:[null]})).shape, null);
console.log('Snow growth regions, layer selection and forecast merging tests passed');
