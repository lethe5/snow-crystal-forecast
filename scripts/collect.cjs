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
  const start=Date.now(),blocked=new Set(),counts={},statuses={},errors={},failures={};
  const beforeDeadline=()=>Date.now()-start<15*60000;
  let last=0,sent=0,stopped=false;
  const save=(file,value)=>{
    const json=JSON.stringify(value);
    if(json.includes(key)||json.includes(encodeURIComponent(key))||/authKey=|KMA_AUTH_KEY|api\/typ0/.test(json))throw Error('Unexpected data');
    fs.writeFileSync(file,json);
  };
  async function query(name,params){
    if(!Object.hasOwn(endpoint,name))throw Error('Unknown service');
    const target=new URL('https://apihub.kma.go.kr/api/'+endpoint[name]);
    target.search=new URLSearchParams({...params,authKey:key});
    const upper=name==='kim'||name==='sonde';
    for(let attempt=0;attempt<2;attempt++){
      if(blocked.has(name)||sent>=1450||stopped||!beforeDeadline())throw Error('Unavailable');
      sent++;last=Math.max(Date.now(),last+225);await sleep(last-Date.now());
      if(stopped||blocked.has(name))throw Error('Stopped');
      let raw;
      try{
        const response=await fetch(target,{redirect:'error',signal:AbortSignal.timeout(upper?60000:18000)});
        statuses[response.status]=(statuses[response.status]||0)+1;
        if([401,429].includes(response.status))stopped=true;
        if([403,404].includes(response.status))blocked.add(name);
        if(!response.ok)throw Error('Service');
        raw=await response.text();
      }catch{
        errors[name]=(errors[name]||0)+1;
        failures[name]=(failures[name]||0)+1;
        // An unavailable upper-air service must not stop the other feeds.
        if(failures[name]>=(upper?8:24))blocked.add(name);
        if(attempt||stopped||blocked.has(name)||name==='kim')throw Error('Service');
        await sleep(3200+Math.random()*1500);
        continue;
      }
      failures[name]=0;
      if(!raw||raw.length>5000000||raw.includes(key))throw Error('Invalid data');
      if(upper)return raw;
      const result=JSON.parse(raw);
      if(Number(result.resultCode)===401)stopped=true;
      if(Number(result.resultCode)===403)blocked.add(name);
      return result;
    }
  }
  fs.mkdirSync(out,{recursive:true});
  const results=[],snowy=[];
  let withUpper=0,noData=0;
  const soundings=sonde(query,start).catch(()=>[]);
  async function pool(tasks,workers,handle){
    let idx=0;
    async function each(){
      while(idx<tasks.length&&!stopped&&sent<1450&&beforeDeadline())await handle(tasks[idx++]);
    }
    await Promise.all(Array.from({length:workers},each));
  }
  // Give every region a surface forecast before spending the remaining
  // request budget on atmospheric profiles.
  await pool(places,3,async ([lat,lon])=>{
    const {hours}=await kmaSurface(lat,lon,query,start);
    const values=Object.values(hours);
    if(!values.length){if(!results.length&&++noData>9)stopped=true;return}
    const data={time:start,lat,lon,hours,upper:{}};
    results.push(data);
    if(values.some(x=>[2,3,6,7].includes(x.pty)))snowy.push(data);
    for(const entry of values)counts[entry.source]=(counts[entry.source]||0)+1;
    if(results.length%50===0)console.log('KMA checks surface',results.length,'calls',sent);
  });
  await pool(snowy,3,async data=>{
    data.upper=await kimProfile(data.lat,data.lon,query,start,data.hours).catch(()=>({}));
    if(Object.keys(data.upper).length)withUpper++;
  });
  const radios=await soundings,processed=results.length;
  for(const data of results)save(path.join(out,data.lat.toFixed(2)+'_'+data.lon.toFixed(2)+'.json'),data);
  console.log('KMA checks snow',snowy.length,'calls',sent,'errors',JSON.stringify(errors));
  console.log('KMA',processed,'/',places.length,'지점 · KIM',withUpper,'지점 · 고층관측',radios.length,'지점 · HTTP',statuses,counts);
  if(!processed){console.warn('::warning::기상청 예보를 가져오지 못했습니다. 이전 배포를 유지합니다.');process.exitCode=1;return}
  save(path.join(site,'latest.json'),{enabled:true,time:start,radios});
}
if(require.main===module)collect().catch(()=>{console.error('기상청 자료 생성 실패. 민감한 응답은 기록하지 않습니다.');process.exitCode=1});
