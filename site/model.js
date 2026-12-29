const LEVELS=[1000,925,850,700,600,500,400];
const KIM_LEVELS=[1000,975,950,925,900,875,850,800,750,700,650,600,550,500,450,400];
const kinds={
  plate:['육각판 결정','Hexagonal Plate','옆으로 넓게 자라 얇고 평평한 육각형을 이룹니다.','어는점 근처나 −8~−20°C의 판상 성장 구역에서 볼 수 있습니다.'],
  column:['기둥형 결정','Solid Column','육각형의 단면을 유지하면서 길쭉하게 자랍니다.','−8°C보다 높고 −4°C 이하인 층에서 기둥형으로 자라기 쉽습니다.'],
  sector:['부채꼴 판상 결정','Sectored Plate','육각판의 여섯 꼭짓점에서 넓은 가지가 부채처럼 퍼집니다.','−20~−8°C에서 물 기준 상대습도가 100%에 이르면 가지가 발달할 수 있습니다.'],
  dendrite:['수지상 결정','Stellar Dendrite','여섯 갈래로 뻗은 가지에 더 작은 곁가지가 자랍니다.','−15°C 부근에서 수증기가 특히 풍부할 때 나타나는 곁가지 성장의 예입니다.'],
  poly:['판상 다결정','Crossed Plates','하나의 축을 따라 얇은 판들이 서로 다른 방향으로 자라며 교차합니다.','−22°C 이하의 추운 층에서 나타나는 판상 다결정의 한 예입니다.'],
  rosette:['기둥형 다결정','Bullet Rosette','총알 모양의 얼음 기둥 여러 개가 한 중심에서 방사상으로 뻗습니다.','주로 약 −45°C보다 낮은 온도에서 자랍니다. 이 사이트는 −40°C까지만 분석하므로 도감에서만 볼 수 있습니다.'],
  short:['짧은 기둥형','Short Column','육각기둥의 길이가 폭보다 조금 더 깁니다.','얼음 기준 과포화도가 낮아 천천히 자랄 때 나타날 수 있는 모양입니다.'],
  needle:['바늘형 결정','Ice Needle','폭에 비해 길이가 아주 길어 가느다란 바늘처럼 보입니다.','−5°C 부근에서 볼 수 있는 기둥형 결정의 한 예입니다.'],
  hollow:['속 빈 기둥형','Hollow Column','기둥 양쪽 끝의 테두리가 더 빨리 자라 안쪽이 움푹 파입니다.','−5°C 부근의 실험에서 관찰된 형태입니다. 기온과 습도만으로 끝이 얼마나 패일지는 알 수 없습니다.'],
  fern:['고사리형 수지상','Fernlike Dendrite','곁가지가 촘촘히 갈라져 고사리 잎처럼 보입니다.','한 결정에서 가지가 여러 번 갈라진 모양입니다. 이 사이트에서는 수지상 결정에 포함합니다.'],
  irregular:['불규칙 결정','Irregular Crystal','면마다 크기와 모양이 달라 한눈에 대칭을 찾기 어렵습니다.','−8°C 이하에서 과포화도가 낮을 때 가능한 여러 형태 중 하나입니다.'],
  capped:['양끝 판상 결정','Capped Column','짧은 기둥의 양 끝에 얇은 판이 하나씩 자랍니다.','먼저 기둥형으로 자란 결정이 판이 자라기 좋은 층으로 이동하면 생길 수 있습니다.'],
  rimed:['착빙 결정','Rimed Crystal','가지에 작은 얼음 알갱이가 맺혀 있습니다.','영하에서도 액체로 남아 있던 구름 속 물방울이 결정에 부딪혀 얼어붙은 모습입니다.']
};
// The diagram identifies growth forms. Each plate in the atlas is just one example.
const forms={
  plate:{label:'판상',art:'plate'},
  column:{label:'기둥',art:'column'},
  sector:{label:'가지',art:'sector'},
  dendrite:{label:'곁가지',art:'dendrite'},
  poly:{label:'다결정',art:'poly'},
  multiple:{label:'복수',art:'irregular'},
  transition:{label:'전이',art:'poly',title:'판상과 다결정의 전이 구간',text:'얇은 판 하나로 자라거나 여러 방향의 판이 교차하는 다결정이 될 수 있어요.'}
};
const shortNames={plate:'육각판',column:'기둥형',short:'짧은 기둥',irregular:'불규칙',sector:'부채꼴',poly:'다결정',dendrite:'수지상'};
// Illustrations compatible with each growth region. These are examples, not outcomes of independent trials.
function examples(layer){
  if(layer.form==='multiple')return layer.t<=-20?['plate','short','irregular','poly']:['plate','short','irregular'];
  if(layer.form==='transition')return [layer.rhw>=100?'sector':'plate','poly'];
  return layer.form?[forms[layer.form].art]:[];
}
// Distribute each sampled layer's contribution once. Equal splits within a
// single broad regime are a display convention, not calibrated probabilities.
function candidates(hour){
  if(!hour?.shape)return [];
  const weights=new Map();
  let total=0;
  for(const l of hour.layers){
    if(!l.form||!(l.weight>0))continue;
    const keys=examples(l);
    for(const key of keys){
      const amount=l.weight/keys.length;
      const item=weights.get(key)||{key,amount:0,peak:0};
      if(amount>item.peak){item.layer=l;item.peak=amount}
      item.amount+=amount;
      weights.set(key,item);
    }
    total+=l.weight;
  }
  if(weights.has('column')&&weights.has('short')){
    const col=weights.get('column'),short=weights.get('short');
    const [keep,other]=short.peak>col.peak?[short,col]:[col,short];
    keep.amount+=other.amount;
    weights.delete(other.key);
  }
  return Array.from(weights.values(),({key,layer,amount})=>({key,layer,share:amount/total}))
    .sort((a,b)=>b.share-a.share);
}
// Libbrecht: conditions for examples, not extra boundaries in the habit diagram.
// The ±0.5°C padding represents nearby integer-temperature examples.
function refinements(key,l){
  if(!l)return [];
  if(key==='column'&&l.form==='column'&&l.t>=-6.5&&l.t<=-4.5){
    const detailed=[];
    if(l.rhw>=100-EPS)detailed.push('needle');
    if(l.si>1.5+EPS)detailed.push('hollow');
    return detailed;
  }
  if(key==='dendrite'&&l.form==='dendrite'&&l.t>=-15.5&&l.t<=-13.5)return ['fern'];
  return [];
}
// Ranges and missing values have no measurable bar height.
function snowAmount(a){
  if(!a.known&&!a.snowText)return {label:'—',description:'자료 없음'};
  if(a.kmaPrecip&&!a.snowText)return {label:'—',description:'양 미제공'};
  if(a.snowText&&/(미만|이상)$/.test(a.snowText)){
    return {label:a.snowText.replace(' cm ',''),description:a.snowText};
  }
  if(!finite(a.snow)||a.snow<0)return {label:'—',description:'양 미제공'};
  const label=a.snow>0&&a.snow<.01?'<0.01':String(Number(a.snow.toFixed(2)));
  return {label,description:label+' cm',amount:a.snow};
}
const finite=Number.isFinite;
const KST=9*3600000;
const stamp=(value=Date.now())=>new Date(value+KST).toISOString().slice(0,16);
function present(){return stamp().slice(0,13)+':00'}
function dateText(day){const d=new Date(day.slice(0,10)+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일'}
function dayName(day){return '일월화수목금토'[new Date(day.slice(0,10)+'T00:00:00Z').getUTCDay()]}
function stampText(t){return dateText(t)+' '+Number(t.slice(11,13))+'시'}
function sourceUrl(lat,lon){
  const variables=['temperature_2m','relative_humidity_2m','snowfall','weather_code','surface_pressure','rain',
    ...LEVELS.flatMap(p=>['temperature','relative_humidity','geopotential_height','vertical_velocity'].map(f=>f+'_'+p+'hPa'))];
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
// Welss et al. (2024) eq. 4 divided by 4π C f_v. This compares air
// properties at fixed particle geometry and ventilation, in kg/(m s).
// Diffusivity and thermal conductivity from Bier et al. (2022) A1–A2.
function vaporTransfer(p,t,excess){
  const T=t+273.15,Rv=461.5,Ls=2.834e6;
  const D=2.11e-5*(1013.25/p)*(T/273.15)**1.94;
  const K=.02381+7.113e-5*t;
  return D*(excess/1000)/(1+Ls**2*D*icePressure(t)/(K*Rv**2*T**3));
}
// The ice-bulb 0°C boundary of Heymsfield et al. (2021), pressures in hPa.
function warmPhase(p,t,rhw){
  const vapor=icePressure(t)*saturationRatio(t)*rhw/10000;
  return vapor>6.11-.000582*p*t?'melt':'dry';
}
function profileLevel(p,t,z,rh,pressure,elev,waterBased,extra={}){
  if(![p,t,z,rh,pressure,elev].every(finite)||!(waterBased?KIM_LEVELS:LEVELS).includes(p)||
     p>=pressure||z<=elev||t< -40||t>45||rh<0||rh>160)return null;
  const si=waterBased?rh*saturationRatio(t)-100:iceExcess(t,rh);
  const rhw=(si+100)/saturationRatio(t);
  if(rhw>105+EPS)return null;
  const layer={p,t,z,rh,rhw};
  for(const key of ['tqc','tqi','tqs','w']){
    const x=extra[key];
    if(finite(x)&&(key==='w'?Math.abs(x)<=80:x>=0&&x<=.1))layer[key]=x;
  }
  // Retain warm levels for descent only, never for ice growth or KIM validity.
  if(t===0)return {...layer,phase:rhw<100-EPS?'dry':'neutral'};
  if(t>0)return {...layer,phase:warmPhase(p,t,rhw)};
  const excess=1000*icePressure(t)*(si/100)/(461.5*(t+273.15));
  const transfer=Math.abs(si)<=EPS?0:vaporTransfer(p,t,excess);
  return {...layer,si,excess,transfer,form:habit(t,si),phase:transfer<0?'dry':transfer>0?'growth':'neutral'};
}
function growthLayer(...args){
  const layer=profileLevel(...args);
  return layer?.t<0?layer:null;
}
function forecastProfile(profile,snowy,kim=false){
  const levels=profile.filter(Boolean).slice().sort((a,b)=>a.z-b.z);
  const layers=levels.filter(l=>l.t<0);
  // Trapezoidal weights on the sampled subfreezing column only. Do not
  // integrate through a warm inversion or a missing pressure interval.
  const grid=kim||levels.some(l=>!LEVELS.includes(l.p))?KIM_LEVELS:LEVELS;
  const contiguous=layers.length>1&&layers.every((l,i)=>{
    if(i===0)return true;
    const below=layers[i-1];
    return l.z>below.z&&grid.indexOf(l.p)===grid.indexOf(below.p)+1;
  });
  const totals=new Map();
  const weighted=layers.map((l,i)=>{
    const depth=contiguous?((layers[i+1]?.z??l.z)-(layers[i-1]?.z??l.z))/2:1;
    const weight=l.form?l.transfer*depth:0;
    if(l.form)totals.set(l.form,(totals.get(l.form)||0)+weight);
    return {...l,weight};
  });
  // Pick the strongest sample of the strongest growth region for the readout.
  let best=null;
  for(const l of weighted){
    const score=totals.get(l.form)||0,prev=totals.get(best?.form)||0;
    if(!best||score>prev||(score===prev&&(score?l.weight>best.weight:l.si>best.si)))best=l;
  }
  return {layers:weighted,profile:levels,integrated:contiguous,best,shape:snowy&&best?best.form:null};
}
// One vertical snapshot. No assumed air parcel, fall speed or collision rate.
function descent(hour,origin){
  if(!hour?.shape||!origin?.form)return null;
  const path=(hour.profile||hour.layers).filter(l=>l.z<=origin.z).sort((a,b)=>b.z-a.z);
  const below=path.filter(l=>l.z<origin.z);
  const wet=path.filter(l=>l.t<0&&l.tqc>0);
  const both=path.filter(l=>l.t<0&&l.tqi>0&&l.tqs>0);
  const cold=path.filter(l=>l.t<0);
  const melt=below.filter(l=>l.phase==='melt'),dry=below.filter(l=>l.phase==='dry');
  let surface='';
  if(hour.mixed||hour.rain>0)surface='mixed';
  else if(hour.ground>0)surface=finite(hour.reh)&&hour.reh>=0&&hour.reh<=100&&
    finite(hour.pressure)&&hour.pressure>0?warmPhase(hour.pressure,hour.ground,hour.reh):'warm';
  const grid=hour.kim?KIM_LEVELS:LEVELS;
  let capped=false,prior=origin;
  if(origin.form==='column')for(const l of below){
    if(l.t>=0||grid.indexOf(l.p)!==grid.indexOf(prior.p)-1)break;
    if(['plate','sector','dendrite'].includes(l.form)){capped=true;break}
    prior=l;
  }
  return {path,below,wet,both,melt,dry,surface,capped,
    liquidKnown:cold.every(l=>finite(l.tqc)),iceKnown:cold.every(l=>finite(l.tqi)&&finite(l.tqs))};
}
function analyse(h,i,elev){
  const time=h.time[i],code=h.weather_code?.[i],snow=h.snowfall?.[i],ground=h.temperature_2m?.[i];
  const rain=h.rain?.[i],pressure=h.surface_pressure?.[i],reh=h.relative_humidity_2m?.[i],layers=[];
  const snowy=(finite(snow)&&snow>0)||[71,73,75,77,85,86].includes(code);
  for(const p of LEVELS){
    const v=k=>h[k+'_'+p+'hPa']?.[i];
    const layer=profileLevel(p,v('temperature'),v('geopotential_height'),v('relative_humidity'),pressure,elev,false,{w:v('vertical_velocity')});
    if(layer)layers.push(layer);
  }
  const heights=Object.fromEntries(LEVELS.map(p=>[p,h['geopotential_height_'+p+'hPa']?.[i]]));
  return {heights,elevation:elev,time,date:time.slice(0,10),code,snow,ground,rain,pressure,reh,snowy,known:snowy||finite(snow),...forecastProfile(layers,snowy)};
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
