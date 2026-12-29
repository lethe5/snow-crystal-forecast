'use strict';
const assert = require('node:assert/strict');
const sonde=require('./kma-sonde.cjs');
(async()=>{
  const now=Date.parse('2027-01-01T01:59:59Z');
  const calls=[];
  const result=await sonde(async(k,q)=>{
    calls.push([k,q]);
    return [
      '#START7777','# YYYYMMDDHHMI STN PA GH TA TD WD WS FLAG',
      '202612311200 47104 850 1245 -4.2 -5.1 12 3 010000001000',
      '202612311200 47104 925.0 745 1.2 -2.1 12 3 010000001000',
      '202612311200 47104 860 1210 -4.2 -6.1 12 3 010000001000',
      '202612311200 47104 700 3080 -20.0 -99.0 12 3 010000001000',
      '202612311200 47104 500 5780 -20.0 -12.0 12 3 010000001000',
      '202612310000 47104 500 5780 -20.0 -21.0 12 3 010000001000',
      '202612311200 47155 925 783 1 0 12 3 010000001000',
      '202612311200 47155 925 783 1 -2 12 3 010000001000',
      '202612311200 47155 850 1245 1 12 3 010000001000',
      '202612311200 47155 850 1245 1 NA 12 3 010000001000',
      '202612311200 47666 925 783 10 8 12 3 010000001000','#END7777'
    ].join('\r\n');
  },now);
  assert.deepEqual(calls,[['sonde',{tm:'202612311200',stn:0,pa:0,help:0,disp:0}]]);
  assert.deepEqual(result,[{time:'2026-12-31T21:00',station:'북강릉',lat:37.80456,lon:128.85535,
    layers:[{p:925,t:1.2,td:-2.1},{p:850,t:-4.2,td:-5.1}]}]);
  const fixed='#START7777\n# YYMMDDHHMI STN PA GH TA TD WD WS FLAG\n# UTC ID hPa m C C deg m/s 0\n202612311200 47104 925 745 1.2 -2.1 12 3 010000001000';
  assert.equal((await sonde(async()=>fixed,now))[0].layers[0].p,925);
  const csv='#TM,STN,LAT,LON,PA,TA,TD\n202701010000,138,36.03,129.38,700,-20,-23';
  const actual=await sonde(async()=>csv,now+1000);
  assert.deepEqual(actual,[{time:'2027-01-01T09:00',station:'포항',lat:36.03,lon:129.38,layers:[{p:700,t:-20,td:-23}]}]);
  assert.deepEqual(await sonde(async()=>csv.replace('36.03','23.22'),now+1000),[]);
  assert.deepEqual(await sonde(async()=>{throw Error('secret')},now),[]);
  assert.deepEqual(await sonde(async()=>'<html>error</html>',now),[]);
  console.log('KMA sonde fixture tests passed');
})().catch(err=>{console.error(err);process.exitCode=1});
