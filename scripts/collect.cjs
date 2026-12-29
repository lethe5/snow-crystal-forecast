// Only this process receives the key. The deploy artifact contains site/ only.
const fs=require('node:fs'), path=require('node:path');
const {kmaSurface}=require('./kma-surface.js');
const {collectProfiles}=require('./kma-upper.cjs');
const sonde=require('./kma-sonde.cjs');
const part=Number(process.env.REGION_PART);
if(![0,1,2,3].includes(part))throw Error('Missing region partition');
const places=require('./points.json').filter((_,i)=>i%4===part);
const out=path.resolve(__dirname,'../incoming');
const limit=360;
const byteLimit=75000000;
let bytes=0,requests=0;
const https=require('node:https');
const agent=new https.Agent({keepAlive:true,maxSockets:4,maxFreeSockets:4});
// The connection and the body share one deadline. Do not follow redirects.
function request(target,ms){
  // Keep space for the four in-flight responses and their final chunks.
  if(bytes>byteLimit-6000000)throw Error('Daily allowance');
  requests++;
  return new Promise((resolve,reject)=>{
    const req=https.get(target,{agent,signal:AbortSignal.timeout(ms)},res=>{
      const status=res.statusCode;
      const pieces=[];
      let size=0;
      res.on('data',chunk=>{
        size+=chunk.length;bytes+=chunk.length;
        if(size>1000000||bytes>=byteLimit){res.destroy(Error('size'));return}
        if(status===200)pieces.push(chunk);
      });
      res.on('error',reject);
      res.on('end',()=>resolve({status,raw:Buffer.concat(pieces).toString('utf8')}));
    });
    req.on('error',reject);
  });
}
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
  const beforeDeadline=()=>Date.now()-start<10*60000&&bytes<=byteLimit-6000000;
  const issues={};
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
      if(blocked.has(name)||sent>=limit||stopped||!beforeDeadline())throw Error('Unavailable');
      sent++;last=Math.max(Date.now(),last+950);await sleep(last-Date.now());
      if(stopped||blocked.has(name))throw Error('Stopped');
      let raw;
      try{
        const response=await request(target,upper?45000:21000);
        statuses[response.status]=(statuses[response.status]||0)+1;
        if([401,429].includes(response.status))stopped=true;
        if([403,404].includes(response.status))blocked.add(name);
        if(response.status!==200)throw Error('Service');
        raw=response.raw;
      }catch(e){
        const kind=['ABORT_ERR','ECONNRESET','ENOTFOUND','ETIMEDOUT','EAI_AGAIN'].includes(e.code)?e.code:'other';
        issues[kind]=(issues[kind]||0)+1;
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
  let noData=0;
  const soundings=part===0||part===2?sonde(query,start).catch(()=>[]):[];
  async function pool(tasks,workers,handle){
    let idx=0;
    async function each(){
      while(idx<tasks.length&&!stopped&&sent<limit&&beforeDeadline())await handle(tasks[idx++]);
    }
    await Promise.all(Array.from({length:workers},each));
  }
  // Give every region a surface forecast before spending the remaining
  // request budget on atmospheric profiles.
  await pool(places,2,async ([lat,lon])=>{
    const {hours}=await kmaSurface(lat,lon,query,start);
    const values=Object.values(hours);
    if(!values.length){if(!results.length&&++noData>5)stopped=true;return}
    const data={time:start,lat,lon,hours,upper:{}};
    results.push(data);
    if(values.some(x=>[2,3,6,7].includes(x.pty)))snowy.push(data);
    for(const entry of values)counts[entry.source]=(counts[entry.source]||0)+1;
    if(results.length%50===0)console.log('KMA checks surface',results.length,'calls',sent);
  });
  snowy.sort((a,b)=>places.findIndex(p=>p[0]===a.lat&&p[1]===a.lon)-places.findIndex(p=>p[0]===b.lat&&p[1]===b.lon));
  // Complete the temperature and humidity pass first. Remaining allowance
  // can then cover cloud liquid, cloud ice, snow and vertical wind in order.
  const withUpper=await collectProfiles(snowy,pool,query,start);
  const radios=await soundings,processed=results.length;
  agent.destroy();
  console.log('KMA checks transport',JSON.stringify(issues));
  console.log('KMA checks snow',snowy.length,'calls',sent,'errors',JSON.stringify(errors));
  console.log('KMA',processed,'/',places.length,'지점 · KIM',withUpper,'지점 · 고층관측',radios.length,'지점 · HTTP',statuses,counts);
  console.log('KMA checks requests',requests,'received bytes',bytes);
  save(path.join(out,'part-'+part+'.json'),{time:start,radios,results,requests,bytes});
}
if(require.main===module)collect().catch(()=>{console.error('기상청 자료 생성 실패. 민감한 응답은 기록하지 않습니다.');process.exitCode=1});
