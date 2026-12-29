const LEVELS=[1000,925,850,700,600,500,400];
const kinds={
  dendrite:['수지상 결정','Stellar Dendrite','여섯 갈래로 뻗은 가지에 더 작은 곁가지가 자랍니다.','−15°C 부근, 높은 과포화도'],
  plate:['육각판 결정','Hexagonal Plate','옆으로 넓게 자라 얇고 평평한 육각형을 이룹니다.','−2°C 또는 −15°C 부근, 낮은 과포화도'],
  needle:['바늘형 결정','Ice Needles','길이 방향으로 빠르게 자라 가느다란 바늘 모양이 됩니다.','−5°C 부근, 높은 과포화도'],
  column:['기둥형 결정','Solid Column','육각형의 단면을 유지하면서 길쭉하게 자랍니다.','−4~−10°C 부근, 낮은 과포화도'],
  hollow:['속 빈 기둥형','Hollow Column','양 끝의 테두리가 더 빨리 자라 안쪽이 움푹 파입니다.','−7°C 부근, 비교적 높은 과포화도'],
  sector:['부채꼴 판상 결정','Sectored Plate','육각판의 여섯 모서리가 부채처럼 넓게 퍼집니다.','−10~−20°C 부근, 중간 과포화도'],
  poly:['판상 다결정','Plate Assemblage','방향이 다른 얇은 판들이 서로 교차하며 자랍니다.','−20°C보다 낮은 온도, 비교적 높은 과포화도'],
  irregular:['불규칙 결정','Irregular Crystal','작은 판과 짧은 기둥 등 여러 모양이 섞일 수 있습니다.','−20°C보다 낮은 온도, 낮은 과포화도']
};
const finite=Number.isFinite;
const round1=n=>Math.round(n*10)/10;
const KST=9*3600000;
const stamp=(value=Date.now())=>new Date(value+KST).toISOString().slice(0,16);
function present(){return stamp().slice(0,13)+':00'}
function dateText(day){const d=new Date(day.slice(0,10)+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일'}
function dayName(day){return '일월화수목금토'[new Date(day.slice(0,10)+'T00:00:00Z').getUTCDay()]}
function stampText(t){return dateText(t)+' '+Number(t.slice(11,13))+'시'}
function sourceUrl(lat,lon){
  const variables=['temperature_2m','snowfall','weather_code','surface_pressure','rain',
    ...LEVELS.flatMap(p=>['temperature','relative_humidity','geopotential_height'].map(f=>f+'_'+p+'hPa'))];
  return 'https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&hourly='+variables.join(',')+'&models=ecmwf_ifs025&timezone=Asia%2FSeoul&forecast_days=7&past_days=7';
}
// ECMWF IFS CY49R1, part IV §7.5.2. RH is supplied in percent relative to mixed-phase saturation.
function saturationRatio(t){
  const k=t+273.15;
  const ew=611.21*Math.exp(17.502*(k-273.16)/(k-32.19));
  const ei=611.21*Math.exp(22.587*(k-273.16)/(k+.7));
  return ew/ei;
}
function iceExcess(t,rh){
  const a=Math.max(0,Math.min(1,(t+273.15-250.16)/23))**2;
  return rh*(1+a*(saturationRatio(t)-1))-100;
}
function denseCloud(hour){
  const layer=hour?.best;
  if(!hour?.shape||!layer||layer.rh<98||layer.t< -20)return null;
  const si=round1(100*(saturationRatio(layer.t)-1)),k=habit(layer.t,si);
  return k&&k!==hour.shape&&si>layer.si?{si,k}:null;
}
// Qualitative bands for illustration, not a statistical fit. Only use on a snowy hour.
function habit(t,s){
  if(!finite(t)||!finite(s)||t>=0||t< -40||s<=0)return null;
  if(t< -20)return s>2?'poly':'irregular';
  if(t<= -10){
    if(t>= -18&&t<= -12&&s>=10)return 'dendrite';
    return s>=4?'sector':'plate';
  }
  if(t<= -4){
    if(t>= -6&&s>=4)return 'needle';
    return s>=2?'hollow':'column';
  }
  return 'plate';
}
function analyse(h,i,elev){
  const time=h.time[i],code=h.weather_code?.[i],snow=h.snowfall?.[i],ground=h.temperature_2m?.[i];
  const rain=h.rain?.[i],pressure=h.surface_pressure?.[i],layers=[];
  const snowy=(finite(snow)&&snow>0)||[71,73,75,77,85,86].includes(code);
  for(const p of LEVELS){
    const v=k=>h[k+'_'+p+'hPa']?.[i];
    const t=v('temperature'),rh=v('relative_humidity'),z=v('geopotential_height');
    if(![t,rh,z,pressure,elev].every(finite)||p>=pressure||z<=elev||t>=0||t< -40||rh<0||rh>160)continue;
    layers.push({p,t,z,rh,si:iceExcess(t,rh)});
  }
  const best=layers.reduce((b,l)=>!b||b.si<l.si?l:b,null);
  const shape=snowy&&best?habit(best.t,round1(best.si)):null;
  const heights=Object.fromEntries(LEVELS.map(p=>[p,h['geopotential_height_'+p+'hPa']?.[i]]));
  return {heights,elevation:elev,time,date:time.slice(0,10),code,snow,ground,rain,pressure,snowy,known:snowy||finite(snow),layers,best,shape};
}
function decode(data){
  const h=data?.hourly;
  if(!h?.time?.length||!h.time.every(t=>/^\d{4}-\d\d-\d\dT\d\d:00$/.test(t))||data.utc_offset_seconds!==32400)throw Error('format');
  const hours=h.time.map((_,i)=>analyse(h,i,data.elevation));
  if(!hours.some(a=>a.known))throw Error('empty');
  return hours;
}
function weather(a){
  const n=a.code;
  if(a.snowy)return (a.mixed||a.rain>0)?'mixed':'snow';
  if(n>=95)return 'thunder';
  if(n>=51&&n<=82||a.rain>0)return 'rain';
  if(n===45||n===48)return 'fog';
  if(n===3)return 'cloud';
  if(n===1||n===2)return 'suncloud';
  if(n===0)return 'sun';
  return 'unknown';
}
const weatherNames={sun:'맑음',cloud:'흐림',suncloud:'구름 조금',rain:'비',snow:'눈',mixed:'비와 눈',thunder:'뇌우',fog:'안개',unknown:'자료 부족'};
function representative(arr){
  const snowy=arr.filter(a=>a.snowy).sort((a,b)=>Number(!!b.shape)-Number(!!a.shape)||(b.snow||0)-(a.snow||0));
  return snowy[0]||arr.find(a=>a.time.endsWith('T12:00'))||arr[0];
}
