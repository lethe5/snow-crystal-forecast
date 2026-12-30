'use strict';
const assert=require('node:assert/strict');
const cost=require('./budget.cjs');
const {recentlyPublished,skipReason}=cost;
const minute=60000,hour=60*minute,midnight=Date.parse('2026-12-30T00:00:00+09:00');
function batch(time,deploy='success',collect='success'){
  const started_at=new Date(time).toISOString();
  return [0,1,2,3].map(i=>({name:'collect ('+i+')',started_at,conclusion:collect}))
    .concat({name:'deploy',conclusion:deploy});
}

// The previous day's deployment can suppress a poll without using today's budget.
const lastStart=midnight-37*minute,previous=batch(lastStart);
assert.equal(cost(previous,midnight),0);
assert.equal(cost(batch(midnight-20*minute),midnight),4);
assert.equal(recentlyPublished(previous,lastStart+90*minute-1),true);
assert.equal(recentlyPublished(previous,lastStart+90*minute),false);
for(const result of ['failure','skipped']){
  assert.equal(recentlyPublished(batch(midnight,result),midnight),false);
  assert.equal(recentlyPublished(batch(midnight,'success',result),midnight),false);
  assert.equal(cost(batch(midnight,'skipped',result),midnight),result==='failure'?4:0);
}

function pollDay(deploy){
  const runs=[];
  let last=previous,used=0;
  for(let h=0;h<24;h++){
    const now=midnight+h*hour+23*minute;
    if(skipReason({now,used,scheduled:true,recent:recentlyPublished(last,now)}))continue;
    last=batch(now,deploy);
    used+=cost(last,now);
    runs.push(h);
  }
  assert.equal(used,deploy==='success'?48:52);
  return runs;
}
assert.deepEqual(pollDay('success'),[1,3,5,7,9,11,13,15,17,19,21,23]);
assert.deepEqual(pollDay('failure'),[1,2,3,4,6,8,10,12,14,16,18,20,22]);

const manual={now:midnight+23*hour,scheduled:false,recent:true};
assert.equal(skipReason({...manual,used:48}),'');
assert.ok(skipReason({...manual,used:49}));
assert.equal(skipReason({...manual,used:51,diagnostic:true}),'');
assert.ok(skipReason({...manual,used:52,diagnostic:true}));
assert.equal(cost([{name:'check',started_at:new Date(midnight).toISOString(),
  steps:[{name:'Check KMA response formats',conclusion:'success'}]}],midnight),1);
console.log('KMA collection timing and daily budget checks passed');
