'use strict';
// Manual check only. Use a fixed public location. Emit structural categories and
// allow-listed field names, never response strings, headers, URLs or exceptions.
const H=3600000;
const now=Date.now();
const base=(Math.floor(now/(6*H))-1)*6*H;
const cycle=Math.floor((now-2*H)/(12*H))*12*H;
const stamp=ms=>new Date(ms).toISOString().slice(0,13).replace(/\D/g,'');
const terms=new Set(('START7777 7777END TMFC TMEF TMFT TM STN STN_ID PA GH TA TD WD WS FLAG LAT LON IX IY YYMMDDHHMI YYYYMMDDHHMI YYYYMMDDHH TM_UTC UTC KST PRESSURE PRECIP TIME VALID_TIME FCST FT HH HF FH FHR EF LEAD DATE DATE_TIME VALID BASE_TIME MODEL GROUP KIMG NAME VARN VAR VARS VAR_NAME VARIABLE DATA VALUS VALUE VAL VALUES UNIT UNITS LEVEL LEV LVL LVL_LST LAYER PRES P HPA MB K T T2 RH_LIQ RH Q X Y Z N TEMP DEWPOINT LON_LAT INDEX STATION ERROR STATUS RESULT MESSAGE FILE NOT FOUND INVALID HOUR HOURS FCST_HOUR YYYY MM DD 경도 위도 예측시간 발표시각 예보시각 변수명 기압 오류 없음 시간 고도 지점 자료').split(' '));
function category(s){
  if(!s)return '_';
  if(terms.has(s.toUpperCase()))return s.toUpperCase();
  if(/^20\d{8}(\d\d)?$/.test(s)){
    if(s.startsWith(stamp(base)))return 'base';
    if(s.startsWith(stamp(cycle)))return 'obstime';
    if(s.startsWith(stamp(base+9*H)))return 'baseKST';
    return 'date'+s.length;
  }
  if(/^[+-]?\d+(\.\d*)?([eE][+-]?\d+)?$/.test(s)){
    const x=Number(s);
    if([1000,975,950,925,900,850,800,750,700,600,500,400,300].includes(x))return 'p'+x;
    if(x>=47000&&x<=47999)return 'wmo';
    if(x>=180&&x<=340)return 'K?';
    if(x===0)return 'zero';
    if(x>=1&&x<=12&&Number.isInteger(x))return 'small';
    if(x>0&&x<160)return 'plus';
    if(x<0&&x>=-100)return 'minus';
    return 'num';
  }
  if(/^T(?:_|\b)?\d{3,4}(?:HPA)?$/i.test(s))return 'T_p';
  if(/^RH_LIQ_?\d{3,4}(?:HPA)?$/i.test(s))return 'rh_p';
  return '?';
}
function structure(line){
  const prefix=line.startsWith('#')?'#':'';
  const plain=line.replace(/^#+\s*/,'').trim();
  const csv=plain.includes(',');
  const fields=plain.split(csv?',':/\s+/);
  return prefix+fields.length+(csv?'csv ':'txt ')+fields.slice(0,16).map(f=>f.trim().split(/[^A-Za-z0-9가-힣%_.+-]+/).map(category).join('/').slice(0,32)).join(' ');
}
const key=process.env.KMA_AUTH_KEY?.trim();
// Count checks for the forecast-lead CSV without printing any individual
// value, service message, response body, or request/credential.
function pressureChecks(lines,p){
  const stats={grid:0,rows:0,cycle:0,lead:0,valid:0,level:0,index:0,point:0,value:0};
  for(const s of lines){
    const row=s.replace(/^#+\s*/,'').split(',').map(x=>x.trim().replace(/^"([^"]*)"$/,'$1'));
    if(row.join(',').toUpperCase()==='TMFC,HF,TMEF,LVL,IX,IY,LON,LAT,VALUE'){stats.grid++;continue}
    if(row.length!==9||!/^\d/.test(row[0]))continue;
    const [fc,hf,tm,l,x,y,lon,lat,v]=row;
    stats.rows++;
    if(fc===p.tmfc||fc===p.tmfc+'00')stats.cycle++;
    if(/^\+?\d{1,3}$/.test(hf)&&+hf>=p.hf1&&+hf<=p.hf2&&+hf%3===0)stats.lead++;
    if(Number.isInteger(+hf)&&+hf>=0&&+hf<1000&&tm.slice(0,10)===stamp(base+H*hf))stats.valid++;
    if(+l>=400&&+l<=1000)stats.level++;
    if(/^\d+$/.test(x)&&/^\d+$/.test(y))stats.index++;
    if(Math.abs(+lon-p.lon)<.35&&Math.abs(+lat-p.lat)<.35)stats.point++;
    if(v&&Number.isFinite(+v)&&(p.vars==='T'?+v>180&&+v<340:+v>=0&&+v<=160))stats.value++;
  }
  return stats;
}
async function check(label,params){
  if(!key)throw Error('Key required');
  const path=label.startsWith('sonde')?'typ01/url/upp_temp.php':'typ06/url/nwp_nc_tser_down.php';
  const url=new URL('https://apihub.kma.go.kr/api/'+path);
  url.search=new URLSearchParams({...params,authKey:key});
  const start=Date.now();
  try{
    const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(35000)});
    const parts=[];
    let size=0;
    for await (const chunk of res.body){
      size+=chunk.length;
      if(size>1000000)throw Error('size');
      parts.push(chunk);
    }
    const buffer=Buffer.concat(parts);
    const raw=new TextDecoder().decode(buffer);
    if(raw.includes(key)||raw.includes(encodeURIComponent(key))||/authkey=|https?:\/\//i.test(raw))return console.log('KMA Format',label,'withheld');
    const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const features=[...new Set(lines.slice(0,50).map(structure))];
    const data=lines.find(x=>/^[+-]?\d/.test(x));
    console.log('KMA Format',label,res.status,Date.now()-start,'ms',buffer.byteLength,'bytes',lines.length,'lines',data?structure(data):'no data');
    if(params.dataType==='CSV'&&!params.lvl_lst){
      console.log('KMA Format',label,'checks',JSON.stringify(pressureChecks(lines,params)));
      return raw;
    }
    for(const f of features.slice(0,12))console.log('KMA Format',label,f);
  }catch(e){
    const code=e.cause?.code;
    console.log('KMA Format',label,Date.now()-start,'ms',['ECONNRESET','ETIMEDOUT','UND_ERR_CONNECT_TIMEOUT','UND_ERR_SOCKET','EAI_AGAIN'].includes(code)?code:e.name==='TimeoutError'?'timeout':'network');
  }
}
async function run(){
  const p={group:'KIMG',vars:'T',tmfc:stamp(base),data:'P',lon:126.98,lat:37.57,hf1:0,hf2:6,hf_int:3,dataType:'CSV',help:1};
  const s={tm:stamp(cycle)+'00',stn:0,pa:0,help:0,disp:0};
  // Match the operational KIM time-series request (nonzero lead, both
  // variables, same location) and run the ordinary parser end to end.
  const hours=Object.fromEntries([60,63].map(h=>[new Date(base+(h+9)*H).toISOString().slice(0,13)+':00',{pty:3}]));
  const kimProfile=require('./kma-upper.cjs');
  const profile=await kimProfile(p.lat,p.lon,(_,q)=>check(q.vars==='T'?'tempLead':'humLead',q),now,hours);
  console.log('KMA Format tempLead matched',Object.keys(profile).length,'hours');
  for(const [label,args] of [
    ['sonde',s],['sondePrev',{...s,tm:stamp(cycle-12*H)+'00',pa:850}],
    ['temp',p],['hum',{...p,vars:'rh_liq',help:0}],
    ['levels',{...p,lvl_lst:'925,850,700,600,500',help:0}],
    ['single',{...p,lvl_lst:850,help:0,dataType:'TEXT'}]
  ])await check(label,args);
}
run().catch(()=>{console.error('KMA checks unavailable');process.exitCode=1});
