const assert = require('node:assert/strict');
const { kmaSurface } = require('./kma-surface.js');
const now = clock => Date.parse('2026-12-29T' + clock + ':00+09:00');
const V = 'getVilageFcst', F = 'getUltraSrtFcst', N = 'getUltraSrtNcst';
const ok = item => ({response:{header:{resultCode:'00'},body:{items:{item}}}});
const missing = {response:{header:{resultCode:'03'}}};
const hour = (hh, fields, fcstDate='20261229') => Object.entries(fields).map(([category,fcstValue]) =>
  ({category,fcstValue,fcstDate,fcstTime:hh+'00',nx:60,ny:127}));
const obs = f => Object.entries(f).map(([category,obsrValue]) => ({category,obsrValue}));
async function run() {
  const make = (time, api) => kmaSurface(37.57,126.98,api,now(time));
  const rows = {
    [V]: [...hour('09',{PTY:'3',TMP:'-3.2',SKY:'4',SNO:'0.5cm 미만'}),
      ...hour('10',{PTY:3,SNO:'0.8cm'}), ...hour('11',{PTY:3,SNO:'5.0cm 이상'}),
      ...hour('12',{PTY:0,SNO:'적설없음'}), ...hour('13',{PTY:3,SNO:'<x>'}),
      ...hour('14',{PTY:3,SNO:'1.1cm'}), ...hour('15',{TMP:-999,PTY:-1,SKY:'-99'}),
      ...hour('24',{TMP:-2,PTY:0}),...hour('00',{SNO:'2',PTY:3},'20270101')],
    [F]: [...hour('10',{T1H:-2,PTY:'6'}),...hour('11',{T1H:-1,PTY:7}),...hour('12',{PTY:3})],
    [N]: obs({PTY:0,T1H:'-1.2',REH:'93'})
  };
  const seen = {};
  const r = await make('09:51',async (e,p)=>{
    assert.equal(p.nx,60);assert.equal(p.ny,127);assert.equal(p.base_date,'20261229');
    assert.equal(p.dataType,'JSON');assert(!('authKey' in p));
    seen[e] = p.base_time;return ok(rows[e]);
  });
  assert.deepEqual(r.errors,[]);
  assert.deepEqual(seen,{[V]:'0800',[F]:'0930',[N]:'0900'});
  const h = t => r.hours['2026-12-29T'+t+':00'];
  assert.deepEqual(h('09'),{temp:-1.2,reh:93,pty:0,sky:4,source:'실황'});
  const releases = await make('09:51', async e=>ok(e===V?
    [...hour('10',{PTY:3,TMP:1,REH:93}),...hour('11',{PTY:3,TMP:2,REH:101})]:
    e===F?hour('10',{PTY:3,T1H:2}):[]));
  assert.equal(releases.hours['2026-12-29T10:00'].reh,undefined);
  assert.equal(releases.hours['2026-12-29T11:00'].reh,undefined);
  assert.deepEqual(h('10'),{temp:-2,pty:6,source:'초단기',snowText:'0.8 cm',snowCm:0.8});
  assert.equal(h('11').snowText,'5 cm 이상');assert.equal(h('11').snowCm,undefined);
  assert.equal(h('12').snowText,undefined);assert.equal(h('13').snowText,undefined);
  assert.equal(h('14').snowCm,1.1);assert.equal(h('15'),undefined);
  assert.equal(r.hours['2026-12-30T00:00'].temp,-2);
  assert.equal(r.hours['2027-01-01T00:00'].snowText,'1 cm 이상');
  assert.equal(r.hours['2027-01-01T00:00'].snowCm,undefined);
  const dates = {};
  const early = await make('00:05',async(e,p)=>{
    dates[e] = p.base_date+p.base_time;
    return ok(e===N?obs({PTY:3}):hour('00',{PTY:'3',SNO:'0.5cm 미만'}));
  });
  assert.deepEqual(dates,{[V]:'202612282300',[F]:'202612282330',[N]:'202612282300'});
  assert.equal(early.hours['2026-12-28T23:00'].source,'실황');
  assert.equal(early.hours['2026-12-29T00:00'].snowText,'0.5 cm 미만');
  assert.equal(early.hours['2026-12-29T00:00'].source,'초단기');
  let calls=0;
  const gap = await make('08:11',async(e,p)=>{
    calls++;
    if(e===N)throw Error('secret detail');
    if(e===V&&p.base_time==='0800')return missing;
    if(e===V)assert.equal(p.base_time,'0500');
    return ok(hour('08',{PTY:'3'}));
  });
  assert.deepEqual(gap.errors,['실황 조회 실패']);assert.equal(calls,4);
  assert.equal(gap.hours['2026-12-29T08:00'].source,'초단기');
  const denied = await make('09:59',async()=>({response:{header:{resultCode:30,resultMsg:'sensitive'}}}));
  assert.equal(denied.errors.length,3);assert(!JSON.stringify(denied).includes('sensitive'));
  await kmaSurface(0,0,()=>{calls++});assert.equal(calls,4);
  console.log('KMA surface fixture tests passed');
}
run().catch(e=>{console.error(e);process.exitCode=1});
