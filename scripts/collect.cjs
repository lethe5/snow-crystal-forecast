// Only this process receives the key. The deploy artifact contains site/ only.
const fs=require('node:fs'), path=require('node:path');
const {kmaSurface}=require('./kma-surface.js');
const kimProfile=require('./kma-upper.cjs');
const sonde=require('./kma-sonde.cjs');
const places=require('./points.json');
const site=path.resolve(__dirname,'../site');
const out=path.join(site,'data');
const endpoint={
  getVilageFcst:'typ02/openApi/VilageFcstInfoService_2.0/getVilageFcst',
  getUltraSrtFcst:'typ02/openApi/VilageFcstInfoService_2.0/getUltraSrtFcst',
  getUltraSrtNcst:'typ02/openApi/VilageFcstInfoService_2.0/getUltraSrtNcst',
  kim:'typ06/url/nwp_nc_tser_down.php',
  sonde:'typ01/url/upp_temp.php'
};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function collect(){
  const key=process.env.KMA_AUTH_KEY?.trim();
  if(!key){console.log('KMA_AUTH_KEY 미등록 · ECMWF 공개 예보를 사용합니다.');return}
  const start=Date.now(),blocked=new Set(),counts={},statuses={};
  let last=0,sent=0,consecutive=0,stopped=false;
  const save=(file,value)=>{
    const json=JSON.stringify(value);
    if(json.includes(key)||json.includes(encodeURIComponent(key))||/authKey=|KMA_AUTH_KEY|api\/typ0/.test(json))throw Error('Unexpected data');
    fs.writeFileSync(file,json);
  };
  async function query(name,params){
    if(!Object.hasOwn(endpoint,name)||blocked.has(name)||sent>=1320||stopped||Date.now()-start>900000)throw Error('Unavailable');
    sent++;last=Math.max(Date.now(),last+220);await sleep(last-Date.now());
    if(stopped||blocked.has(name))throw Error('Stopped');
    const target=new URL('https://apihub.kma.go.kr/api/'+endpoint[name]);
    target.search=new URLSearchParams({...params,authKey:key});
    let response;
    try{
      response=await fetch(target,{redirect:'error',signal:AbortSignal.timeout(13500)});
    }catch{
      if(++consecutive>=9)stopped=true;
      throw Error('Network');
    }
    statuses[response.status]=(statuses[response.status]||0)+1;
    if([401,429].includes(response.status))stopped=true;
    if([403,404].includes(response.status))blocked.add(name);
    if(!response.ok){if(++consecutive>=10)stopped=true;throw Error('Service')}
    const raw=await response.text();
    if(!raw||raw.length>5000000||raw.includes(key))throw Error('Invalid data');
    consecutive=0;
    if(name==='kim'||name==='sonde')return raw;
    const result=JSON.parse(raw);
    if(Number(result.resultCode)===401)stopped=true;
    if(Number(result.resultCode)===403)blocked.add(name);
    return result;
  }
  fs.mkdirSync(out,{recursive:true});
  let processed=0,withUpper=0,idx=0,firstFailures=0;
  const radios=await sonde(query,start).catch(()=>[]);
  async function each(){
    while(idx<places.length&&!stopped&&Date.now()-start<900000){
      const [lat,lon]=places[idx++];
      const {hours}=await kmaSurface(lat,lon,query,start);
      const values=Object.values(hours);
      if(!values.length){if(!processed&&++firstFailures>5)break;continue}
      const hasSnow=values.some(x=>[2,3,6,7].includes(x.pty));
      const upper=hasSnow?await kimProfile(lat,lon,query,start).catch(()=>({})):{};
      if(Object.keys(upper).length)withUpper++;
      for(const entry of values)counts[entry.source]=(counts[entry.source]||0)+1;
      save(path.join(out,lat.toFixed(2)+'_'+lon.toFixed(2)+'.json'),{time:start,lat,lon,hours,upper});
      processed++;
    }
  }
  await Promise.all(Array.from({length:3},each));
  console.log('KMA',processed,'/',places.length,'지점 · KIM',withUpper,'지점 · 고층관측',radios.length,'지점 · HTTP',statuses,counts);
  if(!processed){console.warn('::warning::기상청 예보를 가져오지 못했습니다. 키와 4.1–4.3 활용 승인을 확인하세요. ECMWF를 사용합니다.');return}
  save(path.join(site,'latest.json'),{enabled:true,time:start,radios});
}
if(require.main===module)collect().catch(()=>{console.error('기상청 자료 생성 실패. 민감한 응답은 기록하지 않습니다.');process.exitCode=1});
