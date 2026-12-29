const LEVELS=[1000,925,850,700,600,500,400];
const kinds={
  dendrite:['수지상 결정','Stellar Dendrite','여섯 갈래로 뻗은 가지에 더 작은 곁가지가 자랍니다.','−15°C 부근에서 수증기가 특히 풍부할 때 나타나는 곁가지 성장의 예입니다.'],
  plate:['육각판 결정','Hexagonal Plate','옆으로 넓게 자라 얇고 평평한 육각형을 이룹니다.','어는점 근처나 −8~−20°C의 판상 성장 구역에서 볼 수 있습니다.'],
  needle:['바늘형 결정','Ice Needles','길이 방향으로 빠르게 자라 가느다란 바늘 모양이 됩니다.','기둥형의 한 예로, 예보에서는 기둥형으로 묶어 표시합니다.'],
  column:['기둥형 결정','Solid Column','육각형의 단면을 유지하면서 길쭉하게 자랍니다.','−4~−8°C 부근에서 자라며 바늘처럼 가늘거나 속이 빌 수도 있습니다.'],
  hollow:['속 빈 기둥형','Hollow Column','양 끝의 테두리가 더 빨리 자라 안쪽이 움푹 파입니다.','기둥형의 한 예로, 예보에서는 속이 비었는지 구분하지 않습니다.'],
  sector:['부채꼴 판상 결정','Sectored Plate','육각판의 여섯 모서리가 부채처럼 넓게 퍼집니다.','−8~−20°C 부근에서 물에 대한 포화에 이르면 가지가 발달할 수 있습니다.'],
  poly:['판상 다결정','Plate Assemblage','방향이 다른 얇은 판들이 서로 교차하며 자랍니다.','−22°C 이하의 추운 층에서 나타나는 다결정의 예입니다.'],
  irregular:['불규칙 결정','Irregular Crystal','작은 판과 짧은 기둥 등 여러 모양이 섞일 수 있습니다.','−8°C 이하에서 과포화도가 낮을 때 가능한 여러 형태 중 하나입니다.']
};
// The diagram identifies growth forms. Each plate in the atlas is just one example.
const forms={
  plate:{label:'판상',art:'plate'},
  column:{label:'기둥',art:'column'},
  sector:{label:'가지',art:'sector'},
  dendrite:{label:'곁가지',art:'dendrite'},
  poly:{label:'다결정',art:'poly'},
  multiple:{label:'여러 형태',art:'irregular',title:'여러 형태가 가능해요',text:'과포화도가 낮아 작은 판이나 짧은 기둥, 불규칙한 결정이 함께 나타날 수 있어요.'},
  transition:{label:'전이',art:'poly',title:'판상과 다결정의 전이 구간',text:'얇은 판 하나로 자라거나 여러 방향의 판이 교차하는 다결정이 될 수 있어요.'}
};
const finite=Number.isFinite;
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
function icePressure(t){
  const k=t+273.15;
  return 611.21*Math.exp(22.587*(k-273.16)/(k+.7));
}
function saturationRatio(t){
  const k=t+273.15;
  const ew=611.21*Math.exp(17.502*(k-273.16)/(k-32.19));
  return ew/icePressure(t);
}
function iceExcess(t,rh){
  const a=Math.max(0,Math.min(1,(t+273.15-250.16)/23))**2;
  return rh*(1+a*(saturationRatio(t)-1))-100;
}
function denseCloud(hour){
  const layer=hour?.best;
  if(!hour?.shape||!layer||layer.rhw<98||layer.rhw>=100||layer.t< -20)return null;
  const si=100*(saturationRatio(layer.t)-1),k=habit(layer.t,si);
  return k&&k!==hour.shape&&si>layer.si?{si,k}:null;
}
// Hueholt, Yuter & Miller (2022), Figs. 1–3, https://doi.org/10.1175/BAMS-D-21-0271.1
// Approximate coordinates from https://osf.io/g9vzj/ (Jan 2023), limited to our −40..0°C profile.
// The tolerance only absorbs floating-point noise from humidity conversions.
const EPS=1e-10;
function habit(t,si){
  if(!finite(t)||!finite(si)||t>=0||t< -40||si<=EPS)return null;
  const rhw=(si+100)/saturationRatio(t);
  if(rhw>105+EPS)return null;
  if(t> -4)return 'plate';
  if(t> -8)return 'column';
  if(si<=3.8+EPS)return 'multiple';
  if(t<= -22)return 'poly';
  if(t< -20)return 'transition';
  if(rhw<100-EPS)return 'plate';
  // Interpolate the lower edge of the side-branched region in (°C, % over ice).
  if(t>= -17.1&&t<= -12.7&&si>=16+(-12.7-t)*5/4.4-EPS)return 'dendrite';
  return 'sector';
}
function growthLayer(p,t,z,rh,pressure,elev,waterBased){
  if(![p,t,z,rh,pressure,elev].every(finite)||!LEVELS.includes(p)||p>=pressure||
     z<=elev||t< -40||t>=0||rh<0||rh>160)return null;
  const si=waterBased?rh*saturationRatio(t)-100:iceExcess(t,rh);
  const rhw=waterBased?rh:(si+100)/saturationRatio(t);
  if(rhw>105+EPS)return null;
  // Vapor density excess over ice in g/m³. The profile ranking is a site heuristic.
  const excess=1000*icePressure(t)*(si/100)/(461.5*(t+273.15));
  return {p,t,z,rh,rhw,si,excess,form:habit(t,si)};
}
function forecastProfile(layers,snowy){
  const growing=layers.filter(l=>l.form);
  const best=growing.length
    ?growing.reduce((a,b)=>b.excess>a.excess?b:a)
    :layers.reduce((a,b)=>!a||b.si>a.si?b:a,null);
  return {layers,best,shape:snowy&&best?best.form:null};
}
function analyse(h,i,elev){
  const time=h.time[i],code=h.weather_code?.[i],snow=h.snowfall?.[i],ground=h.temperature_2m?.[i];
  const rain=h.rain?.[i],pressure=h.surface_pressure?.[i],layers=[];
  const snowy=(finite(snow)&&snow>0)||[71,73,75,77,85,86].includes(code);
  for(const p of LEVELS){
    const v=k=>h[k+'_'+p+'hPa']?.[i];
    const layer=growthLayer(p,v('temperature'),v('geopotential_height'),v('relative_humidity'),pressure,elev,false);
    if(layer)layers.push(layer);
  }
  const heights=Object.fromEntries(LEVELS.map(p=>[p,h['geopotential_height_'+p+'hPa']?.[i]]));
  return {heights,elevation:elev,time,date:time.slice(0,10),code,snow,ground,rain,pressure,snowy,known:snowy||finite(snow),...forecastProfile(layers,snowy)};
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
