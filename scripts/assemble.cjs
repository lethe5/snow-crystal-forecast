'use strict';
const fs=require('node:fs'),path=require('node:path');
const site=path.resolve(__dirname,'../site');
const incoming=path.resolve(__dirname,'../incoming');
const points=require('./points.json');
const kmaAges=require('../site/kma.js');
const url='https://lethe5.github.io/snow-crystal-forecast/';
const name=(lat,lon)=>lat.toFixed(2)+'_'+lon.toFixed(2);
const valid=new Set(points.map(p=>name(...p)));
const now=Date.now();
const recent=(t,limit=kmaAges.forecast)=>Number.isSafeInteger(t)&&t<=now+60000&&now-t<=limit;
async function previous(file,v){
  try{
    const res=await fetch(url+file+'?v='+v,{redirect:'error',signal:AbortSignal.timeout(6500)});
    if(!res.ok)return null;
    const raw=await res.text();
    if(raw.length>100000||/authKey|api\/typ0|[<>]/i.test(raw))return null;
    return JSON.parse(raw);
  }catch{return null}
}
async function publish(){
  const results=new Map();
  const usage={requests:0,responseBytes:0};
  let radios=[],sondeTime=0;
  for(let i=0;i<4;i++){
    const file=path.join(incoming,'part-'+i+'.json');
    if(!fs.existsSync(file))continue;
    const part=JSON.parse(fs.readFileSync(file,'utf8'));
    usage.requests+=part.requests;
    usage.responseBytes+=part.bytes;
    if(!recent(part.time))continue;
    if(recent(part.time,kmaAges.sonde)&&part.radios.length>radios.length){radios=part.radios;sondeTime=part.time}
    for(const data of part.results){
      const key=name(data.lat,data.lon);
      if(valid.has(key)&&data.time===part.time&&Object.keys(data.hours).length)results.set(key,data);
    }
  }
  const fresh=results.size;
  if(process.env.GITHUB_STEP_SUMMARY){
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
      '이번 기상청 수집에서 총 '+usage.requests+'회 요청했고 응답 본문 '+(usage.responseBytes/1e6).toFixed(2)+' MB를 받았습니다. 재시도와 일부만 받은 응답을 포함합니다. API허브 공식 사용량과 차이가 있을 수 있습니다.\n');
  }
  if(!fresh)throw Error('No new forecasts');
  // Carry a missing region only until its ORIGINAL collection expires.
  // Keep this independent of the authentication step and never extend the age.
  const head=await previous('latest.json',now);
  if(head?.enabled&&recent(head.time)){
    if(!radios.length&&recent(head.sondeTime??head.time,kmaAges.sonde)&&Array.isArray(head.radios)){
      radios=head.radios;sondeTime=head.sondeTime??head.time;
    }
    const missing=points.filter(p=>{
      const key=name(...p);
      return !results.has(key)&&(!head.locations||recent(head.locations[key]));
    });
    let i=0;
    async function restore(){
      while(i<missing.length&&Date.now()-now<60000){
        const [lat,lon]=missing[i++],key=name(lat,lon);
        const old=await previous('data/'+key+'.json',head.time);
        if(!old||old.lat!==lat||old.lon!==lon||!recent(old.time)||!old.hours)continue;
        if(old.time!==(head.locations?.[key]??head.time))continue;
        results.set(key,old);
      }
    }
    await Promise.all(Array.from({length:5},restore));
  }
  const locations={};
  fs.mkdirSync(path.join(site,'data'),{recursive:true});
  let kim=0;
  for(const [key,data] of results){
    locations[key]=data.time;
    if(Object.keys(data.upper||{}).length)kim++;
    fs.writeFileSync(path.join(site,'data',key+'.json'),JSON.stringify(data));
  }
  fs.writeFileSync(path.join(site,'latest.json'),JSON.stringify({enabled:true,time:now,locations,radios,sondeTime,usage}));
  console.log('KMA checks published',results.size,'fresh',fresh,'previous',results.size-fresh,'KIM',kim,'stations',radios.length);
}
publish().catch(()=>{console.error('::error::기상청 자료 생성 실패. 이전 배포를 유지합니다.');process.exitCode=1});
