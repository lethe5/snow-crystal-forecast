// KMA is collected server-side. Browser requests are for sanitized public weather files only.
// The publisher and the browser both age a forecast from its original collection.
const kmaAges={forecast:12*3600000,notice:4*3600000,sonde:4*3600000};
if(typeof module!=='undefined')module.exports=kmaAges;
function kmaDelayNotice(a,now=Date.now()){
  if(!a.kma||!finite(a.kmaTime)||now-a.kmaTime<=kmaAges.notice)return '';
  const t=stamp(a.kmaTime);
  return '기상청 자료 갱신이 늦어져 '+dateText(t)+' '+t.slice(11)+'에 수집한 자료를 표시합니다.';
}
function distanceTo(a,b){
  return Math.hypot((a[1]-b[1])*111.2,(a[2]-b[2])*111.2*Math.cos(a[1]*Math.PI/180));
}
async function localData(city,points){
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),5500);
  const get=async file=>{
    const res=await fetch('./'+file,{signal:ctl.signal,cache:'no-cache'});
    if(!res.ok)throw Error('Weather unavailable');
    return res.json();
  };
  try{
    // Refresh the pointer at most once per minute in a shared CDN cache. Use
    // its publication time to keep a location file tied to the same snapshot.
    const head=await get('latest.json?m='+Math.floor(Date.now()/60000));
    const now=Date.now();
    const recent=(t,limit)=>Number.isSafeInteger(t)&&t<=now+300000&&now-t<=limit;
    if(!head.enabled||!recent(head.time,kmaAges.forecast))return null;
    const near=points.reduce((a,b)=>distanceTo(city,b)<distanceTo(city,a)?b:a);
    const km=distanceTo(city,near);
    if(km>8)return null;
    const key=near[1].toFixed(2)+'_'+near[2].toFixed(2);
    const collected=head.locations?head.locations[key]:head.time;
    if(!recent(collected,kmaAges.forecast))return null;
    const data=await get('data/'+key+'.json?v='+head.time);
    if(!data.hours||data.lat!==near[1]||data.lon!==near[2]||data.time!==collected)return null;
    const radios=recent(head.sondeTime??head.time,kmaAges.sonde)?head.radios:[];
    const stations=(radios||[]).map(s=>({...s,km:distanceTo(city,[s.station,s.lat,s.lon])})).sort((a,b)=>a.km-b.km);
    return {...data,km,point:near[0],sonde:stations[0]?.km<150?stations[0]:null};
  }catch{return null}
  finally{clearTimeout(timer)}
}
// KIM reports more pressure levels than the IFS height grid. Interpolate
// log pressure strictly between neighboring IFS heights, never across gaps.
function heightAt(row,p){
  if(LEVELS.includes(p))return row.heights?.[p];
  const i=LEVELS.findIndex(q=>q<p);
  if(i<=0||!KIM_LEVELS.includes(p))return null;
  const a=LEVELS[i-1],b=LEVELS[i],base=row.heights?.[a],top=row.heights?.[b];
  if(!finite(base)||!finite(top)||top<=base)return null;
  return base+(top-base)*Math.log(a/p)/Math.log(a/b);
}
function blendKma(row,data){
  if(!data)return row;
  const s=data.hours[row.time];
  if(!s)return row;
  const a={...row,kma:s.source,kmaTime:data.time,point:data.point,km:data.km,sonde:data.sonde};
  if(finite(s.temp)){a.kmaTemp=true;a.ground=s.temp;a.reh=s.reh}
  const p=s.pty;
  if(Number.isInteger(p)){
    a.kmaPrecip=true;
    a.snowy=[2,3,6,7].includes(p);
    a.known=true;
    a.mixed=[2,6].includes(p);
    a.rain=0;
    const sky=({1:0,3:2,4:3})[s.sky];
    a.ifsSky=p===0&&sky==null&&[0,1,2,3,45,48].includes(row.code);
    a.code=a.snowy?71:p===0?(sky??(a.ifsSky?row.code:null)):61;
    a.snow=a.snowy?null:0;
  }
  if(s.snowText&&/^[0-9.]+ cm( 이상| 미만)?$/.test(s.snowText)){
    a.snowText=s.snowText;
    a.snow=finite(s.snowCm)?s.snowCm:null;
  }
  // Compare pressure levels that are above local terrain. Heights and surface pressure come from IFS.
  const profile=data.upper?.[a.time];
  if(a.snowy&&Array.isArray(profile)&&finite(row.pressure)){
    const levels=new Map();
    for(const entry of profile){
      const {p,t,rhw}=entry||{};
      const layer=profileLevel(p,t,heightAt(row,p),rhw,row.pressure,row.elevation,true,entry);
      if(layer)levels.set(p,layer);
    }
    if([...levels.values()].filter(l=>l.t<0).length>=2){
      a.profile=[...levels.values()];
      a.kim=true;
    }
  }
  // Surface observations can change the snow flag even with the original IFS profile.
  return {...a,...forecastProfile(a.profile||a.layers,a.snowy,a.kim)};
}
function kmaOnly(data){
  if(!data?.hours)return [];
  const start=Date.parse(present().slice(0,10)+'T00:00:00+09:00');
  return Array.from({length:168},(_,i)=>{
    const time=stamp(start+i*3600000);
    return blendKma({time,date:time.slice(0,10),layers:[],best:null,shape:null,known:false,snowy:false},data)
  });
}
// PTY, temperature and SNO may come from three different releases.
// Only PTY carries a release label. SNO is always from the short-term forecast.
const kmaLabels={실황:'기상청 실황',초단기:'기상청 초단기예보',단기:'기상청 단기예보'};
function weatherSources(a){
  const ifs='ECMWF IFS';
  const precip=a.kmaPrecip?(kmaLabels[a.kma]||'기상청'):a.known?ifs:'';
  const surface=finite(a.ground)?(a.kmaTemp?'기상청':ifs):'';
  const snow=a.snowText?kmaLabels.단기:!a.kmaPrecip&&finite(a.snow)?ifs:'';
  const air=a.best?(a.kim?'기상청 KIM':ifs):'';
  return {precip,surface,snow,air};
}
function surfaceSummary(rows){
  const kma=rows.some(a=>a.kmaPrecip||a.kmaTemp||a.snowText);
  const ifs=rows.some(a=>a.ifsSky||(!a.kmaPrecip&&(a.known||finite(a.code)))||(!a.kmaTemp&&finite(a.ground)));
  return [kma&&'기상청',ifs&&'ECMWF IFS'].filter(Boolean).join(' · ')||'자료 없음';
}
function sourceDetails(a){
  const intro=document.createElement('p');
  const src=weatherSources(a);
  intro.textContent='강설 여부 · '+(src.precip||'자료 없음')+' / 지상 기온 · '+(src.surface||'자료 없음')+' / 신적설 · '+(src.snow||'자료 없음');
  intro.className='small';
  $('profile').prepend(intro);
  const detail=document.createElement('p');
  detail.textContent=(a.kma?'기상청 자료는 '+a.point+' 대표 지점'+(a.km>=.5?' (약 '+Math.round(a.km)+' km 거리)':'')+'에서 '+stamp(a.kmaTime).slice(5).replace('T',' ')+'에 수집했습니다. ':'')+
    (a.kim?'상층은 기상청 KIM 전구모델의 기온과 물 기준 상대습도입니다. 지면 기압과 고도는 ECMWF 자료이며 중간 고도는 기압의 로그값으로 보간합니다.':a.best?'상층 기온과 습도는 ECMWF IFS 자료입니다.':'이 시각에 분석 가능한 영하의 상층 자료가 없습니다.');
  intro.after(detail);
  if(a.kim){
    const fields=[['tqc','구름물'],['tqi','구름얼음'],['tqs','눈 함량'],['w','연직풍']];
    const available=fields.filter(([key])=>a.profile.some(l=>finite(l[key]))).map(([,label])=>label);
    const coverage=document.createElement('p');coverage.className='small';
    coverage.textContent='지형 위 KIM 자료 '+a.profile.length+'개 층을 확인했습니다. '+
      (available.length?'추가 자료 · '+available.join(' · '):'이 시각은 구름물·얼음·눈 함량과 연직풍 자료가 없습니다.');
    detail.after(coverage);
  }
  const s=a.sonde;
  if(!s||!Array.isArray(s.layers)||!s.layers.length)return;
  const note=document.createElement('details'),title=document.createElement('summary');
  title.textContent='인근 고층 관측 · '+s.station+' (약 '+Math.round(s.km)+' km)';
  note.append(title);
  const body=document.createElement('p');body.className='small';
  body.textContent=stampText(s.time)+' 레윈존데 관측입니다. 선택한 시각과 다를 수 있어 모양 추정에는 사용하지 않습니다.';
  note.append(body);
  const t=document.createElement('table');
  const header=t.insertRow();
  for(const item of ['기압','기온','이슬점'])header.insertCell().textContent=item;
  for(const l of s.layers){
    const r=t.insertRow();
    for(const item of [l.p+' hPa',degree(l.t)+'°C',degree(l.td)+'°C'])r.insertCell().textContent=item;
  }
  note.append(t);$('profile').append(note);
}
