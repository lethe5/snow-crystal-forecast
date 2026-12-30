const $=id=>document.getElementById(id);
const svg=name=>'<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>';
for(const el of document.querySelectorAll('[data-i]'))el.innerHTML=svg(el.dataset.i);
const put=(id,str)=>$(id).textContent=str;
const degree=(x,n=1)=>finite(x)?(Math.abs(x)<.5*10**(-n)?0:x).toFixed(n).replace('-','−'):'—';
function measure(id,num,unit,n=1){$(id).innerHTML=finite(num)?degree(num,n)+'<span>'+unit+'</span>':'—'}
const short=x=>finite(x)?degree(x,0)+'°':'—';
const dayString=date=>dateText(date)+' ('+dayName(date)+')';
function btn(label,go,cls=''){const elem=document.createElement('button');elem.textContent=label;elem.onclick=go;elem.className=cls;return elem}
const cities=[
  ['서울특별시',37.57,126.98],['인천광역시',37.46,126.71],['수원시',37.26,127.03],
  ['춘천시',37.88,127.73],['강릉시',37.75,128.88],['대관령',37.67,128.71],
  ['대전광역시',36.35,127.38],['세종특별자치시',36.48,127.29],['청주시',36.64,127.49],
  ['광주광역시',35.16,126.85],['전주시',35.82,127.15],['목포시',34.81,126.39],
  ['대구광역시',35.87,128.6],['울산광역시',35.54,129.31],['부산광역시',35.18,129.08],
  ['창원시',35.23,128.68],['제주시',33.5,126.53],['울릉도',37.49,130.9],
  ['평창군',37.37,128.39],['원주시',37.34,127.92],['속초시',38.21,128.59],['태백시',37.16,128.99],['철원군',38.15,127.31],['화천군',38.11,127.71],['양양군',38.08,128.62],
  ['고양시',37.66,126.83],['파주시',37.76,126.78],['성남시',37.42,127.13],['용인시',37.24,127.18],['의정부시',37.74,127.03],['부천시',37.5,126.77],['안양시',37.39,126.95],['평택시',36.99,127.11],['안산시',37.32,126.83],['화성시',37.2,126.83],['가평군',37.83,127.51],
  ['천안시',36.82,127.11],['충주시',36.99,127.93],['군산시',35.97,126.74],['순천시',34.95,127.49],['여수시',34.76,127.66],['진주시',35.18,128.11],['포항시',36.02,129.34],['경주시',35.86,129.22],['서귀포시',33.25,126.56],['한라산',33.36,126.53]
];
const preferred=cities.slice();
const districts=[["서울 종로구",37.58,126.99],["서울 중구",37.56,126.99],["서울 용산구",37.53,126.98],["서울 성동구",37.55,127.04],["서울 광진구",37.55,127.09],["서울 동대문구",37.58,127.05],["서울 중랑구",37.6,127.09],["서울 성북구",37.61,127.03],["서울 강북구",37.64,127.01],["서울 도봉구",37.66,127.03],["서울 노원구",37.64,127.08],["서울 은평구",37.62,126.93],["서울 서대문구",37.58,126.93],["서울 마포구",37.55,126.92],["서울 양천구",37.52,126.85],["서울 강서구",37.56,126.82],["서울 구로구",37.5,126.85],["서울 금천구",37.46,126.9],["서울 영등포구",37.52,126.91],["서울 동작구",37.5,126.95],["서울 관악구",37.47,126.95],["서울 서초구",37.47,127.02],["서울 강남구",37.49,127.07],["서울 송파구",37.5,127.12],["서울 강동구",37.55,127.15],["부산 중구",35.11,129.03],["부산 서구",35.11,129.02],["부산 동구",35.13,129.05],["부산 영도구",35.08,129.06],["부산 부산진구",35.17,129.05],["부산 동래구",35.2,129.08],["부산 남구",35.12,129.09],["부산 북구",35.23,129.03],["부산 해운대구",35.19,129.16],["부산 사하구",35.09,128.98],["부산 금정구",35.26,129.09],["부산 강서구",35.14,128.88],["부산 연제구",35.19,129.08],["부산 수영구",35.16,129.11],["부산 사상구",35.16,128.99],["부산 기장군",35.34,129.21],["대구 중구",35.87,128.6],["대구 동구",35.93,128.68],["대구 서구",35.88,128.55],["대구 남구",35.83,128.58],["대구 북구",35.92,128.58],["대구 수성구",35.84,128.67],["대구 달서구",35.82,128.53],["대구 달성군",35.75,128.54],["대구 군위군",36.17,128.72],["인천 중구",37.48,126.48],["인천 동구",37.48,126.64],["인천 미추홀구",37.46,126.67],["인천 연수구",37.42,126.64],["인천 남동구",37.45,126.73],["인천 부평구",37.48,126.72],["인천 계양구",37.58,126.74],["인천 서구",37.55,126.65],["인천 강화군",37.71,126.43],["인천 옹진군",37.96,124.68],["광주 동구",35.12,126.96],["광주 서구",35.13,126.85],["광주 남구",35.09,126.86],["광주 북구",35.18,126.93],["광주 광산구",35.19,126.76],["대전 동구",36.35,127.47],["대전 중구",36.27,127.41],["대전 서구",36.25,127.32],["대전 유성구",36.38,127.35],["대전 대덕구",36.44,127.44],["울산 중구",35.57,129.31],["울산 남구",35.51,129.34],["울산 동구",35.53,129.43],["울산 북구",35.6,129.38],["울산 울주군",35.56,129.12],["세종 세종특별자치시",36.53,127.29],["경기 수원시 장안구",37.32,127],["경기 수원시 권선구",37.26,126.98],["경기 수원시 팔달구",37.28,127.01],["경기 수원시 영통구",37.29,127.06],["경기 성남시 수정구",37.44,127.11],["경기 성남시 중원구",37.43,127.16],["경기 성남시 분당구",37.38,127.09],["경기 의정부시",37.73,127.07],["경기 안양시 만안구",37.39,126.91],["경기 안양시 동안구",37.4,126.95],["경기 부천시",37.51,126.79],["경기 광명시",37.44,126.87],["경기 평택시",37,126.97],["경기 동두천시",37.91,127.08],["경기 안산시 상록구",37.3,126.88],["경기 안산시 단원구",37.32,126.79],["경기 고양시 덕양구",37.66,126.9],["경기 고양시 일산동구",37.69,126.82],["경기 고양시 일산서구",37.68,126.72],["경기 과천시",37.43,127],["경기 구리시",37.58,127.14],["경기 남양주시",37.65,127.23],["경기 오산시",37.18,127.03],["경기 시흥시",37.38,126.8],["경기 군포시",37.34,126.92],["경기 의왕시",37.36,126.99],["경기 하남시",37.52,127.21],["경기 용인시 처인구",37.17,127.27],["경기 용인시 기흥구",37.27,127.12],["경기 용인시 수지구",37.33,127.09],["경기 파주시",37.85,126.81],["경기 이천시",37.16,127.51],["경기 안성시",37.07,127.31],["경기 김포시",37.64,126.64],["경기 화성시",37.16,126.84],["경기 광주시",37.38,127.3],["경기 양주시",37.81,127.01],["경기 포천시",37.97,127.24],["경기 여주시",37.28,127.64],["경기 연천군",38.09,127.03],["경기 가평군",37.81,127.41],["경기 양평군",37.54,127.58],["충북 청주시 상당구",36.61,127.63],["충북 청주시 서원구",36.56,127.43],["충북 청주시 흥덕구",36.64,127.38],["충북 청주시 청원구",36.72,127.47],["충북 충주시",36.99,127.87],["충북 제천시",37.12,128.14],["충북 보은군",36.5,127.74],["충북 옥천군",36.32,127.67],["충북 영동군",36.16,127.8],["충북 증평군",36.81,127.59],["충북 진천군",36.87,127.45],["충북 괴산군",36.77,127.84],["충북 음성군",36.96,127.59],["충북 단양군",37.07,128.44],["충남 천안시 동남구",36.77,127.27],["충남 천안시 서북구",36.89,127.19],["충남 공주시",36.48,127.04],["충남 보령시",36.39,126.6],["충남 아산시",36.78,126.97],["충남 서산시",36.81,126.48],["충남 논산시",36.2,127.16],["충남 계룡시",36.26,127.24],["충남 당진시",36.88,126.66],["충남 금산군",36.13,127.47],["충남 부여군",36.27,126.89],["충남 서천군",36.1,126.72],["충남 청양군",36.44,126.85],["충남 홍성군",36.57,126.61],["충남 예산군",36.68,126.78],["충남 태안군",36.78,126.24],["전북 전주시 완산구",35.79,127.14],["전북 전주시 덕진구",35.85,127.13],["전북 군산시",35.95,126.71],["전북 익산시",36.05,127],["전북 정읍시",35.61,126.91],["전북 남원시",35.42,127.47],["전북 김제시",35.79,126.91],["전북 완주군",35.92,127.21],["전북 진안군",35.84,127.47],["전북 무주군",35.94,127.73],["전북 장수군",35.61,127.5],["전북 임실군",35.62,127.26],["전북 순창군",35.44,127.17],["전북 고창군",35.44,126.59],["전북 부안군",35.69,126.7],["전남 목포시",34.81,126.41],["전남 여수시",34.82,127.65],["전남 순천시",35.01,127.37],["전남 나주시",34.97,126.71],["전남 광양시",35.05,127.66],["전남 담양군",35.29,126.98],["전남 곡성군",35.25,127.24],["전남 구례군",35.22,127.5],["전남 고흥군",34.62,127.34],["전남 보성군",34.83,127.19],["전남 화순군",35.02,127.03],["전남 장흥군",34.65,126.96],["전남 강진군",34.64,126.78],["전남 해남군",34.6,126.48],["전남 영암군",34.76,126.54],["전남 무안군",34.98,126.46],["전남 함평군",35.12,126.54],["전남 영광군",35.28,126.47],["전남 장성군",35.33,126.77],["전남 완도군",34.34,126.69],["전남 진도군",34.46,126.24],["전남 신안군",35.07,126.21],["경북 포항시 남구",35.98,129.43],["경북 포항시 북구",36.17,129.19],["경북 경주시",35.82,129.26],["경북 김천시",36.06,128.12],["경북 안동시",36.56,128.73],["경북 구미시",36.21,128.36],["경북 영주시",36.84,128.61],["경북 영천시",36.02,128.92],["경북 상주시",36.45,128.1],["경북 문경시",36.69,128.13],["경북 경산시",35.82,128.83],["경북 의성군",36.36,128.59],["경북 청송군",36.29,129.05],["경북 영양군",36.69,129.14],["경북 영덕군",36.47,129.29],["경북 청도군",35.68,128.78],["경북 고령군",35.73,128.31],["경북 성주군",35.92,128.23],["경북 칠곡군",36.02,128.48],["경북 예천군",36.67,128.47],["경북 봉화군",36.91,128.9],["경북 울진군",36.96,129.25],["경북 울릉군",37.5,130.86],["경남 창원시 의창구",35.33,128.65],["경남 창원시 성산구",35.2,128.67],["경남 창원시 마산합포구",35.12,128.47],["경남 창원시 마산회원구",35.23,128.54],["경남 창원시 진해구",35.15,128.7],["경남 진주시",35.2,128.13],["경남 통영시",34.9,128.36],["경남 사천시",35.1,128.04],["경남 김해시",35.27,128.86],["경남 밀양시",35.49,128.77],["경남 거제시",34.86,128.6],["경남 양산시",35.4,129.05],["경남 의령군",35.36,128.26],["경남 함안군",35.28,128.44],["경남 창녕군",35.54,128.47],["경남 고성군",35.01,128.32],["경남 남해군",34.8,127.95],["경남 하동군",35.17,127.79],["경남 산청군",35.35,127.92],["경남 함양군",35.56,127.72],["경남 거창군",35.76,127.87],["경남 합천군",35.6,128.17],["제주 제주시",33.43,126.52],["제주 서귀포시",33.34,126.6],["강원 춘천시",37.86,127.76],["강원 원주시",37.27,127.99],["강원 강릉시",37.66,128.9],["강원 동해시",37.52,129.04],["강원 태백시",37.14,128.99],["강원 속초시",38.17,128.52],["강원 삼척시",37.24,129.17],["강원 홍천군",37.73,128.11],["강원 횡성군",37.52,128.04],["강원 영월군",37.17,128.57],["강원 평창군",37.61,128.5],["강원 정선군",37.41,128.7],["강원 철원군",38.29,127.49],["강원 화천군",38.12,127.67],["강원 양구군",38.22,127.98],["강원 인제군",38.01,128.27],["강원 고성군",38.37,128.39],["강원 양양군",37.94,128.63]];
for(const area of districts){
  const name=area[0].split(' ').slice(1).join(' ');
  const same=preferred.find(c=>c[0]===name);
  if(same){area[1]=same[1];area[2]=same[2]}
  cities.push(area)
}
const archive={"time":["2026-12-27T23:00"],"temperature_2m":[-1.4],"snowfall":[0.09],"weather_code":[71],"surface_pressure":[1015.9],"rain":[0],"temperature_1000hPa":[-1.4],"relative_humidity_1000hPa":[77],"geopotential_height_1000hPa":[163],"temperature_925hPa":[-5.4],"relative_humidity_925hPa":[83],"geopotential_height_925hPa":[779],"temperature_850hPa":[-10.9],"relative_humidity_850hPa":[99],"geopotential_height_850hPa":[1436],"temperature_700hPa":[-15.7],"relative_humidity_700hPa":[67],"geopotential_height_700hPa":[2905],"temperature_600hPa":[-20.8],"relative_humidity_600hPa":[58],"geopotential_height_600hPa":[4057],"temperature_500hPa":[-28.9],"relative_humidity_500hPa":[50],"geopotential_height_500hPa":[5383],"temperature_400hPa":[-39.8],"relative_humidity_400hPa":[37],"geopotential_height_400hPa":[6943.21],"elevation":37};
const modal=$('modal'), inside=$('inside');
function openPanel(title){
  put('dialogTitle',title);inside.replaceChildren();if(!modal.open)modal.showModal();modal.scrollTop=0;$('closeBtn').focus();
}
$('closeBtn').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target!==modal)return;const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()});
let locationEpoch=0,searchTimer,searchCtl;
modal.onclose=()=>{locationEpoch++;clearTimeout(searchTimer);searchCtl?.abort()};
function choosePlace(){
  openPanel('지역 선택');
  const epoch=++locationEpoch;
  inside.innerHTML='<button id="gps">'+svg('locate')+' 내 위치 사용</button><p id="gpsNote" class="small" role="status">선택하면 위치를 소수점 둘째 자리로 반올림해 Open-Meteo로 보냅니다.</p><label class="search">'+svg('search')+'<input id="query" type="search" placeholder="시·군·구 검색" aria-label="국내 지역 검색" maxlength="50" autocomplete="off"></label><div id="found" role="status"></div><div class="places" id="choices"></div>';
  const select=point=>{
    modal.close();city=point;
    try{const i=cities.indexOf(point);if(i<0)localStorage.removeItem('snow.last');else localStorage.setItem('snow.last',String(i))}catch{}
    requestData();
  };
  const choices=$('choices'),query=$('query'),found=$('found');
  const list=arr=>choices.replaceChildren(...arr.map(p=>btn(p[0],()=>select(p))));
  list(cities.slice(0,18));
  $('gps').onclick=()=>{
    const fail=()=>{if(locationEpoch!==epoch||!$('gps'))return;$('gps').disabled=false;put('gpsNote','위치를 확인하지 못했어요. 위치 권한을 허용하거나 지역을 선택해 주세요.')};
    if(!navigator.geolocation)return fail();
    $('gps').disabled=true;put('gpsNote','현재 위치를 확인하고 있어요.');
    navigator.geolocation.getCurrentPosition(({coords:c})=>{
      if(locationEpoch!==epoch||!modal.open||!$('gps'))return;
      if(c.latitude<32||c.latitude>39.1||c.longitude<124||c.longitude>132.5){fail();put('gpsNote','국내 지역만 지원합니다. 아래에서 지역을 선택해 주세요.');return}
      select(['내 위치',Number(c.latitude.toFixed(2)),Number(c.longitude.toFixed(2))])
    },fail,{enableHighAccuracy:false,maximumAge:120000,timeout:9000})
  };
  query.oninput=()=>{
    clearTimeout(searchTimer);searchCtl?.abort();found.replaceChildren();
    const q=query.value.trim();
    if(!q)return list(cities.slice(0,18));
    const norm=s=>s.replace(/특별자치시|특별시|광역시|특별자치도|\s+/g,'').replace('경기도','경기');
    const token=norm(q);
    const quick=preferred.filter(p=>p[0].includes(q)||token&&norm(p[0]).includes(token));
    const local=districts.filter(p=>token&&norm(p[0]).includes(token)&&!quick.some(c=>p[0].endsWith(' '+c[0]))).sort((a,b)=>Number(b[0].endsWith(' '+q))-Number(a[0].endsWith(' '+q)));
    const matched=quick.concat(local);list(matched);
    if(matched.length)return;
    if(q.length<2){if(!matched.length)found.textContent='지역명을 두 글자 이상 입력해 주세요.';return}
    found.textContent='지역을 찾고 있어요.';
    searchTimer=setTimeout(async()=>{
      const ctl=searchCtl=new AbortController();const timeout=setTimeout(()=>ctl.abort(),8000);
      try{
        const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=8&language=ko&countryCode=KR',{signal:ctl.signal});
        if(!r.ok)throw Error('search');
        const results=(await r.json()).results||[];
        if(query.value.trim()!==q||searchCtl!==ctl)return;
        found.replaceChildren();
        for(const p of results){
          if(!finite(p.latitude)||!finite(p.longitude)||!p.name||(/[시군구]$/.test(q)&&!p.name.endsWith(q)))continue;
          const coord=[p.name,Number(p.latitude.toFixed(2)),Number(p.longitude.toFixed(2))];
          const b=btn(p.name,()=>select(coord),'result'), sub=document.createElement('small');
          sub.textContent=[p.admin1,p.admin2].filter(s=>s&&s!==p.name).join(' ');b.append(sub);found.append(b)
        }
        if(!found.childElementCount&&!matched.length)found.textContent='일치하는 지역이 없어요. 가까운 도시를 검색해 보세요.';
      }catch{if(query.value.trim()===q&&searchCtl===ctl)found.textContent=matched.length?'':'검색에 연결할 수 없어요. 가까운 도시를 선택해 주세요.'}
      finally{clearTimeout(timeout)}
    },450)
  };
  query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&query.value.trim()&&choices.children.length+found.children.length===1)(choices.querySelector('button')||found.querySelector('button'))?.click()};
}
function iconFor(w){
  let s='';
  const sun='<path d="M19 10c9-1 10 13 1 14-9 1-10-13-1-14Z M19 3l.3 4 M19 27l-.1 4M5 17l4-.2M29 17l4-.4M9 7l3 3m14 14 3 3M9 27l3-3M26 10l3-3"/><path stroke-width=".7" d="M13 18q0 4 5 5m-3-2 2 1m-7-5h1M28 17h2M19 7v1"/>';
  const cloud='<path fill="#fdfdfc" d="M15 26C6 26 6 14 15 14c.2-8 14-11 17 .4 9-1 12 11 2 11.6-7.1.2-12.5-.2-19 0Z"/><path stroke-width=".86" d="M12 18q2-4 7-2m10-5q2 2 2 5m-20 5q1 4 6 3m-2-1.5 1.7.2m17-5q4-.6 3 3M17 26l-3 2m6-2-3 2m7-2-3 2"/>';
  if(w==='sun')s='<g transform="translate(4 1) scale(1.07) rotate(8 19 17)">'+sun+'</g>';
  else if(w==='unknown')s='<path d="M18 20h12"/>';
  else{
    if(w==='suncloud')s='<g transform="translate(-2 0) scale(.88)">'+sun+'</g>';
    s+='<g transform="translate(0 '+(['cloud','suncloud'].includes(w)?4:-2)+')">'+cloud+'</g>';
    if(w==='fog')s+='<path d="M8 28h24m-19 4h28m-33 4h23"/>';
    if(w==='rain'||w==='mixed')s+='<path d="M17 28l-3 6m11-6-2.5 5m10-5-3.5 7"/>';
    if(w==='thunder')s+='<path d="M24 26l-4 6h6l-4 6"/>';
    if(w==='snow'||w==='mixed')for(let [x,y] of w==='snow'?[[15,31],[23,35],[32,30]]:[[20,34],[29,32]])s+='<path transform="translate('+x+' '+y+')" stroke-width="1.28" d="M0-3v6m-2.6-4.6 5.2 3.2m-5.2 0 5.2-3.2"/>';
  }
  return '<svg class="weather" viewBox="0 0 48 40" aria-hidden="true">'+s+'</svg>'
}
function showPlate(kind,alternative){
  const v=kinds[kind];
  openPanel(v[0]);inside.innerHTML='<div class="plateInfo"><canvas class="large" id="big" role="img" aria-label="'+v[0]+'"></canvas><div class="script" lang="en">'+v[1]+'</div><p>'+v[2]+'</p><p class="small">'+v[3]+'</p></div>';
  inkPlate($('big'),kind);
  if(alternative){
    put('dialogTitle','물방울로 포화된 경우');
    inside.querySelector('.plateInfo p').textContent=kinds[kind][0]+' · 얼음 기준 과포화도 '+degree(alternative.si)+'%';
    inside.querySelector('.plateInfo .small').textContent='선택한 상층 기온('+degree(selected.best.t)+'°C)에서 물 기준 상대습도가 100%라고 가정한 비교 예시입니다. 실제 구름이 이 상태인지는 알 수 없습니다.';
  }
  inside.firstChild.append(btn('결정 도감 보기',showAtlas,'under'))
}
function showAtlas(){
  openPanel('결정 도감');
  const groups=[
    ['여섯 가지 성장 방식의 예',['plate','column','sector','dendrite','poly','rosette']],
    ['기둥과 곁가지의 다양한 모양',['short','needle','hollow','fern']],
    ['그 밖에 볼 수 있는 모양',['irregular','capped','rimed']]
  ];
  for(const [title,keys] of groups){
    const section=document.createElement('section'),heading=document.createElement('h3');
    section.className='catalog';
    heading.textContent=title;
    section.append(heading);
    for(const key of keys){
      const button=btn(kinds[key][0],()=>showPlate(key)),canvas=document.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');
      inkPlate(canvas,key,396);
      button.prepend(canvas);
      section.append(button);
    }
    inside.append(section);
  }
  inside.append($('atlasSources').content.cloneNode(true));
}
function showMethod(){
  openPanel('예측 원리');inside.append($('how').content.cloneNode(true));
  if(selected?.layers.length){
    const b=viewLayer||selected.best;
    const growth=selected.snowy;
    const rows=selected.layers.slice().reverse().map(l=>'<tr class="'+(l===b?'best':'')+'">'+
      '<td>'+l.p+'<small>'+Math.round(l.z)+' m</small></td><td>'+degree(l.t)+'°</td>'+
      '<td>'+degree(l.rhw)+'%</td><td>'+excessText(l.si)+'</td>'+
      (growth?'<td>'+(forms[l.form]?.label||'—')+'</td>':'')+'</tr>').join('');
    const reason=b.form
      ?b.p+' hPa 층이 '+(growth?'선택한 그림에 가장 크게 기여합니다.':'성장에 가장 유리합니다.')+
        (selected.integrated?' 층 간 고도 차를 반영했습니다.':' 연속된 고도 자료가 부족해 층별 성장 지표만 비교했습니다.')
      :'얼음 기준 과포화도가 가장 높은 층을 강조했습니다. 결정이 자랄 과포화층은 찾지 못했습니다.';
    const missing=selected.known?'강설 표시가 없어':'강설 여부를 알 수 없어';
    $('profile').innerHTML='<table class="layers"><caption>'+(demo?'서울 과거 예시 · ':'')+stampText(selected.time)+
      ' · '+weatherSources(selected).air+'</caption><thead><tr><th>기압<small>hPa</small></th><th>기온<small>°C</small></th>'+
      '<th>습도<small>물 기준</small></th><th>과포화도<small>자체 계산</small></th>'+(growth?'<th>성장<small>자체 추정</small></th>':'')+
      '</tr></thead><tbody>'+rows+'</tbody></table><p class="small">'+reason+
      (growth?'':' '+missing+' 모양은 추정하지 않습니다.')+'</p>';
  }
  if(selected)sourceDetails(selected);
}
function pickHour(){
  const day=selected.date;openPanel(dayString(day)+' 시간별 날씨');
  inside.innerHTML='<p class="small">한국 시간 기준입니다. 각 시각 아래에 강설 여부의 출처를 표시합니다. 결정 모양과 종류 수는 이 사이트의 자체 추정입니다.</p><div class="hours"></div>';
  let active;
  for(const a of hours.filter(a=>a.date===day)){
    const b=btn(a.time.slice(11,16),()=>{modal.close();choose(a)});
    const desc=document.createElement('small');desc.textContent=weatherNames[weather(a)]+' '+short(a.ground);b.append(desc);
    const extra=document.createElement('small');
    const options=candidates(a);
    const kind=options.length>1?options.length+'종':shortNames[options[0]?.key]||'미정';
    extra.textContent=a.snowy?snowAmount(a).description+' · '+kind:'';
    const source=document.createElement('small');
    source.textContent=weatherSources(a).precip||'강설 자료 없음';
    b.append(extra,source);
    b.title=hourDescription(a,options.map(c=>c.key));
    b.setAttribute('aria-label',b.title);
    b.setAttribute('aria-current',a===selected?'true':'false');if(a===selected)active=b;
    inside.lastChild.append(b)
  }
  active?.scrollIntoView({block:'nearest'})
}
// Use the same drawings at both scales. Cache the small versions, not personal weather data.
const thumbs=new Map();
function thumbnail(key,width){
  const canvas=document.createElement('canvas');
  // Pre-filter the fine ink lines so they stay continuous on small screens.
  const size=Math.round(width*Math.min(3,window.devicePixelRatio||1));
  canvas.width=canvas.height=size;
  if(!thumbs.has(key)){
    const original=document.createElement('canvas');
    inkPlate(original,key,180);thumbs.set(key,original);
  }
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(thumbs.get(key),0,0,size,size);
  canvas.setAttribute('aria-hidden','true');
  return canvas;
}
function chooseReal(a,anchor=$('hourly')){
  if(!a)return;
  // Keep the controls in place when the result above them changes height.
  const mobile=matchMedia('(max-width:760px), (pointer:coarse)').matches;
  const top=mobile?anchor.getBoundingClientRect().top:0;
  demo=false;
  choose(a);
  if(mobile){
    let shift=anchor.getBoundingClientRect().top-top;
    if(anchor===$('week')){
      const time=$('hourTrack').querySelector('[aria-pressed=true] time');
      if(time)shift=Math.min(shift,time.getBoundingClientRect().top-8);
    }
    if(Math.abs(shift)>=1)window.scrollBy(0,shift);
  }
}
function stepHour(delta,focus=false){
  if(!selected||demo)return;
  const next=hours[hours.indexOf(selected)+delta];
  if(!next)return;
  chooseReal(next);
  if(focus)$('hourTrack').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
}
$('hourBack').onclick=()=>stepHour(-1);
$('hourNext').onclick=()=>stepHour(1);
$('hourTrack').onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();stepHour(e.key==='ArrowLeft'?-1:1,true);
  }
};
function hourDescription(a,keys){
  const src=weatherSources(a);
  return [stampText(a.time),weatherNames[weather(a)],'강설 여부 '+(src.precip||'자료 없음'),
    '기온 '+short(a.ground)+' '+src.surface,'신적설 '+snowAmount(a).description+' '+src.snow,
    keys.length?'자체 추정 '+keys.map(k=>kinds[k][0]).join(', '):''].filter(Boolean).join(' · ');
}
function hourColumn(a,max){
  const amount=snowAmount(a),keys=candidates(a).map(c=>c.key);
  const w=weather(a),button=btn('',()=>chooseReal(a),'slot');
  const glyph=document.createElement('span');glyph.className='glyph';
  if(keys.length){
    if(keys.length>1)glyph.classList.add('duo');
    for(const key of keys.slice(0,2))glyph.append(thumbnail(key,keys.length>1?24:34));
  }else glyph.innerHTML=iconFor(w);
  const hint=document.createElement('span');hint.className='hint';
  hint.textContent=keys.length>1?keys.length+'종':keys.length?shortNames[keys[0]]:a.snowy?'미정':weatherNames[w];
  const plot=document.createElement('span');plot.className='plot';
  const value=document.createElement('b');value.textContent=amount.label;
  if(!finite(amount.amount))value.className='mark';
  plot.append(value);
  if(amount.amount>0){
    const bar=document.createElement('i');bar.style.height=(amount.amount/max*72)+'%';plot.append(bar);
  }
  const time=document.createElement('time'),temp=document.createElement('span');
  time.textContent=a.time.slice(11,13)+'시';
  temp.textContent=short(a.ground);temp.className='temp';
  const desc=hourDescription(a,keys);
  button.setAttribute('aria-label',desc);button.title=desc;
  button.dataset.time=a.time;
  button.append(glyph,hint,plot,time,temp);
  return button;
}
function showHours(a){
  const track=$('hourTrack'),section=$('hourly');
  section.hidden=demo||!hours.length;
  if(section.hidden)return;
  if(track.dataset.date!==a.date){
    const day=hours.filter(h=>h.date===a.date);
    const max=Math.max(0,...day.map(h=>snowAmount(h).amount||0));
    const snow=day.some(h=>h.snowy);
    const compact=!snow&&!max;
    section.classList.toggle('dry',compact);
    track.dataset.date=a.date;
    track.replaceChildren(...day.map(h=>hourColumn(h,max)));
    track.scrollLeft=0;
    $('chartTitle').innerHTML=compact?'시간별 날씨':'시간별 신적설 <small>cm</small>';
    put('chartNote','지상 자료 · '+surfaceSummary(day));
    const notes=[];
    if(compact)notes.push(day.every(h=>h.known)?'이날은 눈 표시가 없어요.':'일부 시간의 자료가 없어요.');
    if(day.some(h=>h.shape))notes.push(day.some(h=>candidates(h).length>1)?'결정 그림과 후보 수는 자체 추정':'결정 그림은 자체 추정');
    if(!compact&&day.some(h=>snowAmount(h).label==='—'))notes.push('— 양 미제공');
    if(snow&&day.some(h=>h.snowy&&!h.shape))notes.push('미정은 형태 판단 보류');
    put('chartKey',notes.join(' · '));
  }
  put('chartDay',a.date.slice(5).replace('-','.')+' · '+a.time.slice(11,13)+'시');
  $('hourBack').disabled=a===hours[0];$('hourNext').disabled=a===hours.at(-1);
  let active;
  for(const b of track.children){
    const chosen=b.dataset.time===a.time;
    b.setAttribute('aria-pressed',String(chosen));b.tabIndex=chosen?0:-1;
    if(chosen)active=b;
  }
  if(active&&(active.offsetLeft<track.scrollLeft-1||active.offsetLeft+active.offsetWidth>track.scrollLeft+track.clientWidth+1)){
    track.scrollLeft=active.offsetLeft-(track.clientWidth-active.offsetWidth)/2;
  }
}
function displayWeek(){
  const days=$('days'),today=present().slice(0,10);days.replaceChildren();
  const dates=[...new Set(hours.map(a=>a.date))].filter(d=>d>=today).slice(0,7);
  put('weekSource',surfaceSummary(hours.filter(a=>dates.includes(a.date)))+' 시간별 자료 요약');
  for(const d of dates){
    const all=hours.filter(a=>a.date===d);
    const rem=all.filter(a=>a.time>=present());
    const pool=rem.length?rem:all, r=representative(pool);
    const significant=pool.find(a=>weather(a)==='thunder')||pool.find(a=>weather(a)==='rain');
    const w=weather(r.snowy?r:significant||r);
    const temps=all.map(a=>a.ground).filter(finite);
    const lo=short(Math.min(...temps)),hi=short(Math.max(...temps));
    const b=btn('',()=>chooseReal(d===today&&!pool.some(a=>a.snowy)?pool[0]:r,$('week')),'day');
    b.dataset.date=d;
    const source=surfaceSummary(all);
    b.setAttribute('aria-label',dayString(d)+' '+weatherNames[w]+', 최저 '+lo+' 최고 '+hi+' · '+source+' 시간별 자료 요약');
    b.title=weatherNames[w]+' · '+source+' · 시간별 자료 보기';
    b.innerHTML='<span class="dateLabel"><b>'+(d===today?'오늘':dayName(d))+'</b><em>'+Number(d.slice(5,7))+'.'+Number(d.slice(8,10))+'</em><svg class="oval" preserveAspectRatio="none" viewBox="0 0 90 38" aria-hidden="true"><path d="M70 4C47-1 2 5 2.8 21S55 39 78 28C98 19 84 3 61 3Q35 2 21 9" fill="none" stroke="#111" stroke-width="1.28" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg></span>'+iconFor(w)+'<span class="temps"><span class="low">'+lo+'</span><span>'+hi+'</span></span>';
    days.append(b)
  }
  $('week').hidden=days.children.length===0;
}
let city=cities[0],hours=[],selected=null,drawn='',demo=false,cacheMsg='',ticket=0,controller,loadTime=0;
let nextKmaCheck=Infinity;
try{city=cities[Number(localStorage.getItem('snow.last'))]||cities[0]}catch{}
function illustrate(key,count=1){
  const estimate=!!key;
  key=key||'dendrite';
  const v=kinds[key];
  if(drawn!==key){
    const width=$('art').getBoundingClientRect().width;
    const size=Math.min(1350,Math.max(350,Math.round(width*Math.max(window.devicePixelRatio||1,2))));
    inkPlate($('art'),key,size);drawn=key;
  }
  put('latin',v[1]);put('caption',estimate?v[0]+' · 자체 추정'+(count>1?' ('+count+'종 중 하나)':''):v[0]+' · 참고 그림');
  $('art').setAttribute('aria-label',$('caption').textContent)
}
$('whyShare').onclick=()=>{
  openPanel('성장 조건 비중 · 자체 추정');
  inside.innerHTML='<article class="detail"><p>기온과 기압, 수증기가 얼음 포화량을 얼마나 넘는지에 따라 각 층에서 결정이 자라기 좋은 정도를 비교합니다. 연속된 자료가 있으면 고도 간격도 반영합니다. 한 층에 후보가 여럿이면 그 층의 몫을 똑같이 나눕니다. 후보마다 모든 층에서 받은 몫을 합쳐 비중을 구합니다.</p><p>이 수치는 구름 속 조건을 비교하는 데 쓰입니다. 지상에서 그 모양의 눈을 볼 확률을 뜻하지 않습니다. 모든 후보의 비중이 같으면 공동 후보로 표시합니다.</p></article>';
};
// The selected picture and the displayed sounding refer to the same layer.
let viewLayer=null;
function showOrigin(a,key,l){
  viewLayer=l;
  measure('air',l?.t,'°C');put('airSource',l?weatherSources(a).air+' · '+l.p+'\u00a0hPa':'');
  put('iceSource',l?'얼음 기준 · 자체 계산':'');
  if(l&&Math.abs(l.si)<.05)put('ice',excessText(l.si));
  else measure('ice',l?.si,'%');
  const variations=$('variants');
  variations.replaceChildren();
  const shapes=refinements(key,l);
  if(shapes.length){
    variations.append('세부 예시');
    for(const k of shapes)variations.append(btn(kinds[k][0],()=>showPlate(k),'inline'));
  }
  const d=descent(a,l);
  $('journey').hidden=!d;
  if(!d)return;
  const changes=fallExamples(d);
  const first=changes[0];
  const preview=$('fallPreview');
  preview.hidden=!first;
  if(first){
    inkPlate($('fallStart'),key,360);
    inkDescent($('fallEnd'),$('fallStart'),first.id);
  }
  put('routeNote',first?first.note:fallUncertain(d));
  $('journey').onclick=()=>showDescent(a,key,l,d,changes);
}
// Illustrate each possible process separately. A column of weather data does
// not tell us the order of collisions, the final shape or the amount of ice lost.
function fallExamples(d){
  const items=[];
  if(d.melt.length||d.surface==='melt')items.push({
    id:'melt',name:'일부 녹음',label:'일부 녹은 결정',note:'가장자리가 녹을 수 있습니다.',
    text:'기온이 영상이고 공기가 충분히 습한 곳에서는 얼음이 녹기 쉽습니다. 뾰족한 끝이 둥글어지고 표면에 물방울이 맺힐 수 있습니다.'});
  if(d.capped)items.push({
    id:'capped',name:'양 끝에 판이 자람',label:'양끝 판상 결정',note:'양 끝에 판이 자랄 수 있습니다.',
    text:'기둥형 결정이 판이 자라기 좋은 층을 지나면 양 끝에 얇은 육각판이 하나씩 자랄 수 있습니다.'});
  if(d.wet.length)items.push({
    id:'wet',name:'물방울이 얼어붙음',label:'얼음 알갱이가 붙은 결정',note:'표면이 거칠어질 수 있습니다.',
    text:'영하에서도 얼지 않고 떠 있는 물방울이 눈 결정에 부딪혀 얼어붙으면 표면에 작은 얼음 알갱이가 생깁니다.'});
  if(d.both.length)items.push({
    id:'both',name:'서로 엉김',label:'여러 결정이 엉긴 눈송이',note:'서로 엉겨 커질 수 있습니다.',
    text:'구름얼음과 눈이 같은 높이에 있을 것으로 예상됩니다. 결정들이 부딪혀 서로 붙으면 더 큰 눈송이가 될 수 있습니다.'});
  if(d.dry.length||d.surface==='dry')items.push({
    id:'dry',name:'작아짐',label:'작아진 결정',note:'크기가 작아질 수 있습니다.',
    text:'건조한 공기에서는 얼음이 녹지 않고 바로 수증기로 변할 수 있습니다. 그러면 결정이 작아지고 모서리가 둥글어집니다. 점선은 원래 크기를 나타냅니다.'});
  return items;
}
function fallUncertain(d){
  if(!d.below.length)return '아래쪽 대기 자료가 부족합니다.';
  if(d.surface==='warm')return '녹는 정도를 판단하기 어렵습니다.';
  if(!d.liquidKnown||!d.iceKnown||d.surface==='mixed')return '모양 변화를 판단하기 어렵습니다.';
  return '뚜렷한 변화가 예상되는 층이 없습니다.';
}
function showDescent(a,key,l,d,changes,index=0){
  openPanel('눈송이가 내려오는 동안');
  const article=document.createElement('article');
  article.className='detail fall';
  inside.append(article);
  const heading=text=>{const h=document.createElement('h3');h.textContent=text;article.append(h)};
  const para=(text,cls='')=>{const p=document.createElement('p');p.className=cls;p.textContent=text;article.append(p);return p};
  para(stampText(a.time)+' · '+kinds[key][0]+' · 낙하 중 변화는 자체 추정입니다.','small');
  if(changes.length){
    const options=document.createElement('div');
    options.className='effects';
    options.setAttribute('role','group');
    options.setAttribute('aria-label','변화 예시 선택');
    if(changes.length>1)article.append(options);
    const pair=document.createElement('div');
    pair.className='fallPair';
    pair.innerHTML='<canvas role="img"></canvas><span aria-hidden="true">→</span><canvas role="img"></canvas><b>구름 속 결정</b><b>변화 예시</b>';
    article.append(pair);
    const [start,end]=pair.querySelectorAll('canvas');
    inkPlate(start,key,540);
    start.setAttribute('aria-label',kinds[key][0]);
    const message=para('');
    message.setAttribute('aria-live','polite');
    function select(i){
      index=i;
      const change=changes[i];
      for(const [n,b] of Array.from(options.children).entries())b.setAttribute('aria-pressed',String(n===i));
      inkDescent(end,start,change.id);
      end.setAttribute('aria-label',change.label);
      pair.lastChild.textContent=change.label;
      message.textContent=change.text;
    }
    if(changes.length>1)changes.forEach((c,i)=>options.append(btn(c.name,()=>select(i))));
    select(index);
    para((changes.length>1?'각 변화는 따로 그린 예시입니다. ':'오른쪽은 변화 예시입니다. ')+'실제 눈송이의 모양과 크기는 땅에 닿기까지 어떤 곳을 지나는지에 따라 달라집니다.','small');
  }else{
    para(fallUncertain(d)+' 그림은 구름 속에서 자랄 수 있는 모양입니다. 땅에 닿을 때까지 그 모양이 유지될지는 알 수 없습니다.');
  }
  const src=weatherSources(a);
  heading(src.surface?'지상 부근 · '+src.surface:'지상 부근');
  const nearGround={mixed:'비와 눈이 섞여 내릴 수 있습니다.',melt:'지상 부근에서 눈이 녹기 쉽습니다.',
    dry:'기온이 영상이어도 공기가 건조하면 눈이 수증기로 변하면서 작아질 수 있습니다.',
    warm:'습도와 낙하 시간에 따라 눈이 녹는 정도가 달라집니다.'};
  const obs=finite(a.ground)?'기온 '+degree(a.ground)+'°C'+(finite(a.reh)?' · 습도 '+degree(a.reh,0)+'%':''):'지상 기온 자료가 없습니다.';
  para(obs+(nearGround[d.surface]?'\n'+nearGround[d.surface]:''));
  const art=refinements(key,l);
  if(d.capped)art.push('capped');
  if(d.wet.length)art.push('rimed');
  if(art.length){
    heading('관련 도감 그림');
    const group=document.createElement('div');group.className='samples';
    for(const k of art){
      const b=btn(kinds[k][0],()=>{
        showPlate(k);
        const link=inside.querySelector('.under');
        link.textContent='눈송이 변화 설명으로 돌아가기';
        link.onclick=()=>showDescent(a,key,l,d,changes,index);
      });
      const canvas=document.createElement('canvas');inkPlate(canvas,k,320);
      b.prepend(canvas);group.append(b);
    }
    article.append(group);
  }
  const fmt=x=>!finite(x)?'—':x===0?'0':x<.000001?'<0.001':String(+(x*1000).toFixed(3));
  const steps=document.createElement('details');
  const head=document.createElement('summary');head.textContent='높이별 자료 · '+src.air;
  const table=document.createElement('table');table.className='layers';
  table.innerHTML='<thead><tr><th>기압<small>hPa</small></th><th>기온<small>°C</small></th><th>구름물</th><th>얼음</th><th>눈</th><th>연직풍<small>m/s</small></th></tr></thead>';
  const body=table.createTBody();
  for(const v of d.path){
    const row=body.insertRow();
    for(const x of [v.p,degree(v.t),fmt(v.tqc),fmt(v.tqi),fmt(v.tqs),degree(v.w,3)])row.insertCell().textContent=x;
  }
  const units=document.createElement('p');units.className='small';
  units.textContent='구름물·구름얼음·눈은 g/kg 단위입니다. 연직풍은 위로 향할 때 양수이며, —는 자료가 없다는 뜻입니다.';
  const info=document.createElement('p');
  info.textContent='결정이 자라기 좋은 층은 '+l.p+' hPa(해발 약 '+Math.round(l.z)+' m)입니다. 기온은 '+degree(l.t)+'°C, 얼음 기준 과포화도는 '+excessText(l.si)+'입니다.';
  steps.append(head,info);
  const levels=document.createElement('ul');
  for(const [label,rows] of [['녹기 쉬운 층',d.melt],['과냉각 물방울',d.wet],['구름얼음과 눈',d.both],['건조한 층',d.dry]]){
    if(!rows.length)continue;
    const item=document.createElement('li');
    item.textContent=label+' · '+rows.map(v=>v.p).join('·')+' hPa';
    levels.append(item);
  }
  if(levels.children.length)steps.append(levels);
  steps.append(table,units);article.append(steps);
  if(!d.below.length&&changes.length)para('결정이 자라는 층 아래의 기온과 습도 자료가 부족합니다.','small');
  if(!d.liquidKnown||!d.iceKnown){
    const terms=[!d.liquidKnown&&'물방울이 얼어붙는지',!d.iceKnown&&'결정들이 엉기는지'].filter(Boolean);
    para('구름 자료가 부족한 높이에서는 '+terms.join(', ')+' 판단하기 어렵습니다.','small');
  }
  para('같은 지점과 시각의 높이별 기상자료를 비교했습니다. 실제 눈송이의 이동 경로는 알 수 없습니다.','small');
}
function showCandidates(a){
  const list=candidates(a),group=$('choicesArt');
  group.replaceChildren();$('alternatives').hidden=list.length<2;
  if(list.length<2){illustrate(list[0]?.key);showOrigin(a,list[0]?.key,list[0]?.layer||a.best);return}
  const tied=Math.abs(list[0].share-list.at(-1).share)<1e-9;
  put('shareNote',tied?'동일 조건 · 순위 없음':'관측 확률과 다릅니다');
  const percentages=list.map(item=>Math.round(item.share*100));
  // Only absorb small rounding remainders in a clearly distinct leading share. Never break ties.
  const leading=100-percentages.slice(1).reduce((sum,p)=>sum+p,0);
  if(!tied&&list[0].share>list[1].share&&leading>percentages[1])percentages[0]=leading;
  const select=key=>{
    for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.key===key));
    illustrate(key,list.length);
    showOrigin(a,key,list.find(item=>item.key===key).layer);
    put('headline',kinds[key][0]);
    put('summary',a.mixed||a.rain>0?'비와 섞여 내리며 지상에서 모양이 달라질 수 있어요.':kinds[key][2]);
  };
  for(const [i,{key,share}] of list.entries()){
    const b=btn(shortNames[key],()=>select(key));
    const value=document.createElement('b');
    value.textContent=tied?'공동 후보':share<.005?'1% 미만':percentages[i]>=100?'99% 초과':percentages[i]+'%';
    b.dataset.key=key;
    b.setAttribute('aria-label',kinds[key][0]+' 그림 보기 · 자체 추정 비중 '+value.textContent);
    b.prepend(thumbnail(key,window.innerWidth<=760?36:47));b.append(value);group.append(b);
  }
  select(list[0].key);
}
function action(label,go){
  $('jump').textContent=label;$('jump').hidden=!label;$('jump').onclick=go||null;
}
function excessText(si){
  if(si>EPS&&si<.05)return '+0.05% 미만';
  if(si< -EPS&&si>-.05)return '−0.05% 초과';
  return degree(si)+'%';
}
function showWeather(a){
  const src=weatherSources(a);
  $('localSource').hidden=!a.kma;
  put('localSource',a.kim?'기상청 · KIM':'기상청');
  $('globalSource').hidden=!a.heights;
  put('precipSource',src.precip);
  put('precip',!a.known?'—':!a.snowy?'눈 없음':weatherNames[weather(a)]);
  put('surfaceSource',src.surface);measure('surface',a.ground,'°C');
  put('snowSource',src.snow);
  $('snow').classList.toggle('unavailable',!src.snow);
  if(!src.snow)put('snow',a.known?'양 미제공':'—');
  else if(a.snowText)put('snow',a.snowText);
  else measure('snow',a.snow,'cm',a.snow===0?0:2);
}
function choose(a){
  if(!a)return;
  selected=a;
  if(!demo)note([cacheMsg,kmaDelayNotice(a)].filter(Boolean).join(' '));
  showWeather(a);
  const now=present(),past=a.time<now,live=a.time===now;
  const layer=a.best,kind=a.shape;
  const date=dayString(a.date);
  put('date',(demo?'예시 · ':past?'지난 자료 · ':'')+date);
  put('time',a.time.slice(11,16));
  $('pick').disabled=demo;$('now').hidden=live&&!demo;put('now',demo?'내 지역으로':'현재로');
  $('estimate').hidden=!kind;
  let title,text;
  if(!a.known){title='강설 자료 부족';text='강설 여부를 알 수 없어 모양을 추정하기 어려워요.'}
  else if(!a.snowy){
    title=live?'지금은 눈 소식이 없어요':'눈 소식이 없어요';
    const next=hours.find(h=>h.time>a.time&&h.snowy);
    text=next?'다음 눈 소식 · '+stampText(next.time)+' ('+weatherSources(next).precip+')':hours.some(h=>h.time>=a.time&&!h.known)?'일부 시간의 강설 자료가 없어요.':'이후 자료에도 눈 소식이 없어 참고 그림을 보여 드려요.';
    if(past)text='당시 자료에 눈이 표시되지 않아 결정 모양을 추정하지 않아요.';
  }else if(!kind){
    title='결정 예측이 어려워요';
    text=layer?'강설 자료는 있지만 상층에서 과포화된 곳을 찾지 못했어요.':'강설 자료는 있지만 분석 가능한 상층 자료가 부족해요.';
  }else{
    const form=forms[kind],art=kinds[form.art];
    title=form.title||art[0];
    text=form.text||art[2];
    if(a.mixed||a.rain>0)text='비와 눈이 섞여 내리면 지상에서는 모양이 달라질 수 있어요.';
  }
  put('headline',title);put('summary',text);showCandidates(a);
  const other=denseCloud(a);
  if(other&&$('alternatives').hidden&&!a.mixed&&!(a.rain>0)&&!demo){
    const art=forms[other.k].art;
    put('summary','물 기준 습도가 100%에 이르면 ');
    $('summary').append(btn(kinds[art][0],()=>showPlate(art,other),'inline'),'도 가능해요.');
  }
  if(demo)action('현재 기상자료 다시 조회',()=>requestData());
  else if(kind)action('');
  else{
    const future=hours.filter(h=>h.time>a.time&&h.time>=now&&h.snowy);
    const target=future[0];
    const prev=hours.filter(h=>h.time<now&&h.shape).at(-1);
    if(target){
      const next=target.shape||!a.snowy?target:future.find(h=>h.shape)||target;
      action(next.shape?'다음 눈 결정 보기':'다음 강설 자료 보기',()=>choose(next));
    }
    else if(prev)action('지난 눈 결정 보기',()=>choose(prev));
    else action('서울 강설 예시 보기',()=>showSample(false));
  }
  showHours(a);
  for(const day of $('days').children){
    const current=day.dataset.date===a.date&&!demo;
    day.setAttribute('aria-pressed',String(current));
    day.querySelector('.oval').style.display=current?'':'none'
  }
}
function note(t){put('notice',t);$('notice').hidden=!t}
function showSample(failed){
  demo=true;
  note((failed?'현재 자료에 연결할 수 없어 ':'')+'서울의 '+archive.time[0].slice(0,4)+'년 '+stampText(archive.time[0])+' ECMWF IFS 자료로 계산한 예시입니다. 현재 날씨와는 다릅니다.');
  choose(analyse(archive,0,archive.elevation));
  if(failed){$('now').hidden=true;put('updated','다시 조회')}
}
function showCurrent(){
  if(!hours.length){requestData();return}
  demo=false;
  choose(hours.find(a=>a.time===present())||hours.find(a=>a.time>present())||hours.at(-1))
}
function freshState(){
  demo=false;hours=[];selected=null;note('');cacheMsg='';
  viewLayer=null;$('variants').replaceChildren();$('journey').hidden=true;
  $('hourly').hidden=$('alternatives').hidden=true;
  $('hourTrack').replaceChildren();delete $('hourTrack').dataset.date;
  $('choicesArt').replaceChildren();
  $('localSource').hidden=$('globalSource').hidden=$('estimate').hidden=true;
  put('placeName',city[0]);put('headline','기상자료를 불러오는 중');put('summary','상층 기온과 습도를 확인하고 있어요.');
  put('date','한국 표준시');put('time','');put('updated','자료 조회 중');action('');
  $('now').hidden=$('week').hidden=$('pick').disabled=true;
  for(const key of ['precip','surface','snow','air','ice']){put(key,'—');put(key+'Source','')}
  illustrate(null)
}
async function requestData(preserve=false){
  const choice=preserve&&!demo?selected?.time:null;
  const url=sourceUrl(city[1],city[2]),id=++ticket;controller?.abort();
  const ctl=controller=new AbortController();
  const timer=setTimeout(()=>ctl.abort(),14500);
  const key='snow.data.v2.'+cities.indexOf(city),mayStore=cities.includes(city);
  $('reload').disabled=true;document.body.classList.add('busy');
  freshState();let savedAt=Date.now();
  const local=localData(city,cities);
  try{
    const r=await fetch(url,{signal:ctl.signal,cache:'no-store'});
    if(!r.ok)throw Error('weather');
    const data=await r.json();if(id!==ticket)return;
    const list=decode(data);
    if(!list.some(a=>a.time===present()))throw Error('expired');
    hours=list;savedAt=Date.now();
    if(mayStore)try{localStorage.setItem(key,JSON.stringify({data,savedAt}))}catch{}
  }catch{
    if(id!==ticket)return;
    if(mayStore)try{
      const cached=JSON.parse(localStorage.getItem(key));
      if(cached&&Date.now()>=cached.savedAt&&Date.now()-cached.savedAt<6*3600000){
        const list=decode(cached.data);
        if(list.some(a=>a.time===present())){
          hours=list;savedAt=cached.savedAt;cacheMsg='ECMWF IFS에 연결하지 못해 '+stampText(stamp(savedAt))+'에 저장한 IFS 자료를 사용합니다.'
        }
      }
    }catch{}
  }finally{
    clearTimeout(timer);if(id===ticket){$('reload').disabled=false;document.body.classList.remove('busy')}
  }
  if(id!==ticket)return;
  const kma=await local;
  if(id!==ticket)return;
  nextKmaCheck=Infinity;
  if(kma){
    nextKmaCheck=kma.time+(Date.now()-kma.time<=kmaAges.notice?kmaAges.notice:kmaAges.forecast);
    if(hours.length)hours=hours.map(row=>blendKma(row,kma));
    else{
      hours=kmaOnly(kma);savedAt=kma.time;
      cacheMsg='ECMWF IFS 자료를 불러오지 못해 기상청 지상 자료만 표시합니다.';
    }
  }
  loadTime=Date.now();
  if(!hours.length){
    put('headline','기상자료를 불러올 수 없어요');put('summary','인터넷 연결을 확인한 뒤 다시 조회해 주세요.');
    put('date','자료 연결 실패');put('updated','다시 조회');action('서울 강설 예시 보기',()=>showSample(true));return
  }
  displayWeek();put('updated',stamp(savedAt).slice(11)+' 조회');
  const same=hours.find(a=>a.time===choice);
  if(same)choose(same);else showCurrent();
}
$('place').onclick=choosePlace;$('atlas').onclick=showAtlas;$('enlarge').onclick=()=>showPlate(drawn);
$('explain').onclick=showMethod;$('now').onclick=showCurrent;$('pick').onclick=pickHour;
$('reload').onclick=()=>requestData(true);
let lastHour=present();
function wake(){
  if(document.hidden||modal.open||$('reload').disabled)return;
  const t=present();
  if(t!==lastHour||Date.now()-loadTime>30*60000||Date.now()>nextKmaCheck){
    const keep=selected?.time!==lastHour&&t.slice(0,10)===lastHour.slice(0,10);
    lastHour=t;requestData(keep)
  }
}
setInterval(wake,60000);document.addEventListener('visibilitychange',wake);window.addEventListener('online',()=>requestData(true));
inkPlate($('logo'),'dendrite',156);
requestData();
