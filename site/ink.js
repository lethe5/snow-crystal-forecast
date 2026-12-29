// Original pen drawings in a 500-unit square. The clock strip gets simpler outlines.
function inkPlate(canvas,kind='dendrite',size=1350){
  const c=canvas.getContext('2d'),tiny=size<=192;
  canvas.width=canvas.height=size;
  c.setTransform(size/500,0,0,size/500,size/2,size/2);
  c.lineJoin='round';c.lineCap='round';
  const black='#121211',paper='#ffffff',rad=Math.PI/180;
  let seed=582+kind.length;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const jitter=a=>a*(random()*2-1);
  const lerp=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
  const inner=(ps,k,center=[0,0])=>ps.map(p=>lerp(center,p,k));
  const polar=(r,a)=>[r*Math.cos(a*rad),r*Math.sin(a*rad)];
  const hex=(r,turn=0)=>Array.from({length:6},(_,i)=>polar(r,i*60+turn));
  function at(x,y,a,sx,sy,draw){
    c.save();c.translate(x,y);c.rotate(a*rad);c.scale(sx,sy);draw();c.restore();
  }
  const rays=draw=>{for(let i=0;i<6;i++)at(0,0,60*i,1,1,()=>draw(i))};
  const mirror=draw=>{for(let s of [-1,1])at(0,0,0,1,s,()=>draw(s))};
  function line(points,w=1,opacity=1,fill='',closed=false){
    let [x,y]=points[0];
    c.beginPath();c.moveTo(x,y);
    for(let i=1;i<points.length+(closed?1:0);i++){
      const [u,v]=points[i%points.length];
      const steps=tiny?1:Math.ceil(Math.hypot(u-x,v-y)/7);
      for(let j=1;j<steps;j++)c.lineTo(x+(u-x)*j/steps+jitter(.31),y+(v-y)*j/steps+jitter(.31));
      c.lineTo(u,v);x=u;y=v;
    }
    if(closed)c.closePath();
    c.globalAlpha=opacity;
    if(fill){c.fillStyle=fill;c.fill()}
    if(w>0){c.lineWidth=tiny?Math.max(5,w*3.4):w;c.strokeStyle=black;c.stroke()}
    c.globalAlpha=1;
  }
  const polygon=(ps,w=2,fill=paper,alpha=1)=>line(ps,w,alpha,fill,true);
  function nib(a,b,w=1,alpha=1){
    const x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y)||1;
    const m=lerp(a,b,.33),n=(tiny?Math.max(7,w):w)*.56/d;
    polygon([a,[m[0]-y*n,m[1]+x*n],b,[m[0]+y*n,m[1]-x*n]],0,black,alpha);
  }
  function dot(x,y,r,alpha=1){
    c.globalAlpha=alpha;c.fillStyle=black;c.beginPath();
    c.ellipse(x,y,r,r*(1+jitter(.31)),jitter(2),0,Math.PI*2);c.fill();c.globalAlpha=1;
  }
  // Short parallel cuts along the edge of a facet.
  function hatch(a,b,delta,count,intensity=1){
    if(tiny)return;
    for(let j=0;j<count;j++){
      const p=lerp(a,b,(j+random())/count),k=.2+random()*.82;
      nib(p,[p[0]+delta[0]*k+jitter(.9),p[1]+delta[1]*k+jitter(.8)],(.5+random()*1.13)*intensity,.82);
    }
  }
  function center(r){
    polygon(hex(r),2.3);
    if(tiny){polygon(hex(r*.48),1.3,black);return}
    polygon(hex(r*.9),1.1);
    polygon(hex(r*.68,30),1.15);
    rays(()=>{
      nib([r*.24,0],[r*.9,0],r*.105);
      line([[r*.88,0],[r*.55,r*.12],[r*.36,0]],.86);
      nib([r*.55,r*.12],[r*.57,r*.36],1.3);
    });
    polygon(hex(r*.32),2.1);polygon(hex(r*.18),1.1,black);polygon(hex(r*.09),.6);
  }
  function basal(){
    const outline=hex(211);
    polygon(outline,2.75);
    if(tiny){polygon(hex(176),1.6);polygon(hex(67),2);return}
    for(const r of [206,200,197,189,164,159,90])polygon(hex(r),r===189?1.38:.84,'',.71);
    rays(i=>{
      const [a,b]=outline;
      hatch(lerp([0,0],a,.976),lerp([0,0],b,.976),[-8,-1],86,i===0||i===1?1.5:.82);
      nib(lerp(a,b,.03),lerp(a,b,.86),i<2?3.3:1.8);
      line([[167,0],[141,45],[109,77]],.9,.8);
      for(const x of [60,69,92,115,135,160,174]){
        line([[x,0],[x*.79,x*.36]],.83,.52);
      }
      polygon([[39,0],[130,-8],[170,-7],[188,0],[170,7],[130,8]],1.2);
      nib([39,0],[188,0],2);
      nib([154,1],[174,6],2.1);
      hatch([133,-7],[167,-7],[-10,6],14,.85);
      polygon([[43,0],[86,13],[63,26],[32,20]],.92,'',.8);
      for(let j=0;j<14;j++)dot(126+jitter(34),37+jitter(14),random()*.69,.45);
    });
    center(45);
  }
  function sector(){
    rays(()=>{
      const edge=[[22,0],[53,-23],[73,-23],[84,-42],[109,-42],[121,-62],
        [143,-62],[154,-81],[180,-81],[227,0]];
      const shape=[...edge,...edge.slice(1,-1).reverse().map(([x,y])=>[x,-y])];
      polygon(shape,2.5);
      if(tiny){line([[39,0],[195,0]],1.9);return}
      polygon(inner(shape,.937,[124,0]),.96,'');
      mirror(s=>{
        for(let [x,h] of [[217,74],[211,74],[206,73],[191,73],[164,61],[155,55],[136,41],[117,36],[98,20]]){
          const u=x-h*.577;
          line([[x,0],[u,h],[u-8,h]],x===191?1.46:.94,.91);
          nib([u+4,h-7],[x,0],x===191?2.35:1.38,.76);
        }
        for(const [x,y] of [[54,22],[87,40],[121,60],[156,79]]){
          line([[x-6,y-3],[x+13,y-4],[x+12,3]],.82,.84);
          nib([x+6,y-4],[x-15,2],1.86);
        }
        hatch([222,1],[178,76],[-14,-1],40,s>0?1.28:.72);
        hatch([155,76],[179,76],[-5,-7],12,.9);
        polygon([[36,0],[135,11],[202,5],[223,0]],1.35);
        nib([37,0],[190,5],2.63);
        nib([175,2],[206,3],1.6);
      });
      line([[31,0],[224,0]],1.5);
    });
    center(43);
  }
  // Six primary arms, with secondary and tertiary branches along the hexagonal axes.
  function sprig(length,width,level){
    const w=width,l=length;
    const tip=Math.min(1.15*w,l*.21);
    polygon([[0,-w*.61],[l*.39,-w*.94],[l-tip,-w],[l,0],[l-tip,w],[l*.44,w*.9],[0,w*.6]],
      level===0?2.2:level===1?1.7:.96);
    if(tiny)return;
    nib([0,0],[l-.8,0],Math.max(1.1,w*.44));
    if(level===2)return;
    if(w<4.25){line([[1,0],[l-tip,w*.73],[l,0]],.72);return}
    line([[1,-w*.35],[l*.58,-w*.67],[l-tip,-w*.66],[l-.8,0],[l-tip,w*.64],[l*.44,w*.55]],.78);
    hatch([l*.18,w*.76],[l-tip,w*.94],[-w*.72,-w*.87],Math.floor(l/4),.91);
    for(let i=0;i<l/18;i++){
      const x=l*.08+random()*l*.78;
      nib([x,-w*.74],[x+9,-w*.51],1.1,.81);
    }
  }
  function stellar(fern=false){
    const sparse=[[36,19],[57,32],[81,56],[103,23],[126,64],[149,29],[174,44],[196,27],[213,13]];
    const dense=[[27,14],[45,26],[62,41],[78,54],[94,64],[110,72],[126,66],[141,56],[156,53],[170,45],[183,38],[196,26],[208,19],[219,10]];
    rays(()=>{
      const stretch=1+jitter(.016);
      at(0,0,jitter(.65),stretch,1,()=>{
        mirror(()=>{
          const pairs=tiny?[[57,27],[81,51],[126,62],[174,45],[203,19]]:fern?dense:sparse;
          for(const [x,len] of pairs){
            const l=len*(1+jitter(fern?.095:.05));
            at(x,1,60+jitter(.85),1,1,()=>{
              if(!tiny&&l>29){
                const step=fern?9.4:14;
                for(let p=l*.26;p<l-7;p+=step){
                  const sideLen=Math.min(p*.88,(l-p)*.7,fern?11.8:18);
                  at(p,2,60,1,1,()=>sprig(sideLen,fern?1.58:2.82,2));
                  if(!fern&&p>l*.6)at(p,-1,-60,1,1,()=>sprig(sideLen*.68,2.2,2));
                }
              }
              sprig(l,tiny?7:fern?3.28:Math.min(7,2.55+l*.067),1);
            });
          }
        });
        at(18,0,0,1,1,()=>sprig(216,fern?6.65:10.2,0));
        if(!tiny)mirror(()=>{
          for(const x of fern?[48,87,121,154,192]:[38,61,84,111,132,155,177,194]){
            const w=fern?9:14;
            line([[x,0],[x+w*.66,w],[x+w,w],[x+7,1]],1.13);
            nib([x,0],[x+w*.66,w],2.76);
          }
          nib([189,0],[218,4],2.5);
        });
      });
    });
    center(fern?31:38);
  }

  // Look slightly down the axis of a prism. Three long facets face the viewer.
  function prism(left,right,r,tilt,type='solid'){
    const bullet=type==='bullet',hollow=type==='hollow',cap=type==='cap';
    const x0=bullet?left+1.46*r:left,len=right-x0;
    const face=x=>hex(r,30).map(([u,v])=>[x+tilt*u,v]);
    const far=face(x0),near=face(right);
    const w=bullet?1.85:2.35;
    if(bullet){
      for(let i=1;i<4;i++){
        const a=far[i],b=far[i+1];
        polygon([[left,0],a,b],1.95,i===1?'#e4e4e3':paper);
        hatch(a,b,[-r*.94,-a[1]*.68],12);
      }
    }
    for(let i=1;i<4;i++){
      const a=far[i],b=far[i+1],u=near[i],v=near[i+1];
      const darker=i===1;
      polygon([a,b,v,u],w,darker?'#efefec':paper);
      if(tiny)continue;
      const plane=(s,t)=>lerp(lerp(a,u,s),lerp(b,v,s),t);
      const stroke=(s,t,S,T,w=1,op=1)=>nib(plane(s,t),plane(S,T),w,op);
      line([plane(.025,.08),plane(.976,.08),plane(.976,.94),plane(.025,.94),plane(.025,.08)],1);
      for(const s of [.045,.07,.91,.95])stroke(s,.08,s,.96,.93,.73);
      for(let k=0;k<(darker?42:15);k++){
        const t=.06+random()*.89,s=.008+random()*.68;
        stroke(s,t,s+random()*.34,t+jitter(.033),.61+random()*.83,darker?.88:.51);
      }
      hatch(a,u,[darker?16:8,-r*(darker?.32:.14)],Math.floor(len/(darker?2.5:4)));
      hatch(b,a,[Math.min(len*.29,51),-r*.09],Math.ceil(r*.41));
      hatch(u,v,[-Math.min(len*.31,43),r*.058],Math.ceil(r*.39));
      for(const t of [0,.066,.92])stroke(.02,t,.87,t,t===0?2.75:1.56);
      if(!cap&&!bullet&&r>25){
        for(const s of [.14,.21,.33,.69,.86]){
          stroke(s,.18,s,.76,1.4,.78);stroke(s+.008,.18,s+.008,.54,.92,.6);
        }
      }
    }
    // Hollow columns grow recesses in both basal faces.
    if(hollow){
      for(const sign of [1,-1]){
        const x=sign===1?left:right,end=x+(right-left)*sign*.435;
        const ring=inner(face(x),.728,[x,0]);
        const tip=inner(face(end),.15,[end,0]);
        for(let i=1;i<4;i++){
          polygon([ring[i],tip[i],tip[i+1],ring[i+1]],1.47,'#fafaf8',.89);
          hatch(ring[i],ring[i+1],[sign*64,-ring[i][1]*.54],26,1.12);
          for(let k=0;k<8;k++){
            const t=random();
            nib(lerp(ring[i],ring[i+1],t),lerp(tip[i],tip[i+1],t),.5+random()*1.34,.72);
          }
        }
        polygon(tip,1.38,'#dddcd8');
      }
    }
    polygon(near,w);
    if(tiny)return;
    const inset=k=>inner(near,k,[right,0]);
    polygon(inset(.9),1.03,'');
    polygon(inset(.81),1.16,'');
    const inside=inset(hollow?.74:.75);
    for(let i=0;i<6;i++){
      const j=(i+1)%6;
      const a=near[i],b=near[j];
      nib(a,b,i<3?2.6:1.63);
      const d=lerp(a,b,.5);
      hatch(a,b,[(right-d[0])*.24,-d[1]*.14],Math.ceil(r*.34));
      nib(inside[i],[right,0],1.35,.67);
    }
    if(hollow){
      polygon(inside,2.1,'#c4c4c1');
      for(let i=0;i<6;i++){
        const a=inside[i],b=inside[(i+1)%6],d=lerp(a,b,.5);
        hatch(a,b,[(right-d[0])*.86,-d[1]*.89],26,i>=4?2.6:1.4);
        nib(a,[right,0],2.3);
      }
      polygon(inset(.33),1.98,'#51514e');
      polygon(inset(.21),1.3,black);
    }else if(r>20){
      for(let k of [.67,.53,.25,.15])polygon(inset(k),k===.25?1.34:.8,'',.85);
      for(let i=0;i<20;i++)dot(right+jitter(r*tilt*.45),jitter(r*.54),random()*.88,.72);
    }
  }
  function capped(){
    const plate=x=>at(x,0,0,.435,1,()=>{
      const outline=hex(154,30);
      polygon(outline,3.84);
      if(!tiny){
        for(const k of [.975,.94,.914,.85,.75,.38])polygon(inner(outline,k),1.6,'');
        rays(()=>{
          const [a,b]=hex(154,30);
          nib(a,[0,0],3.8);
          hatch(a,b,[-6,-18],55,1.88);
          line([[47,27],[100,45],[133,77],[93,60],[47,27]],1.7);
          nib([99,47],[131,76],4.2);
        });
      }
      polygon(hex(47,30),2.6,tiny?paper:'#efefed');
      if(!tiny)polygon(hex(35,30),2.1,'');
    });
    plate(-113);
    prism(-113,113,47,.435,'cap');
    plate(113);
  }
  function rosette(){
    // The tapered ends join in the middle. The short, end-on bullet is closest.
    for(const [angle,length,r,tilt] of [[-107,202,32,.33],[114,179,36,.39],[-166,207,33,.25],
      [-38,196,38,.4],[158,153,30,.51],[61,209,34,.3],[9,200,36,.4],[-69,104,34,.81]]){
      at(0,0,angle,1,1,()=>prism(0,length,r,tilt,'bullet'));
    }
  }
  function crossed(){
    // Four half plates meet along a common axis, seen obliquely.
    const half=(length,dx,dy,depth)=>{
      const path=[[-length,0],[-length*.5+dx,dy],[length*.5+dx,dy],[length,0]];
      const rim=path.map(([x,y])=>[x+2,y+4]);
      polygon(rim,1.93,'#ddddda');
      polygon(path,2.5,depth?'#fcfcfb':paper);
      if(tiny){line([[0,0],path[1]],1.5);line([[0,0],path[2]],1.5);return}
      c.save();c.beginPath();for(const [x,y] of path)c.lineTo(x,y);c.closePath();c.clip();
      for(let k of [.967,.938,.862,.837,.64,.34])line(inner(path,k),k===.862?1.38:.89,.92);
      for(let i=0;i<3;i++){
        const a=path[i],b=path[i+1],m=lerp(a,b,.5);
        nib(a,b,3.1);
        hatch(a,b,[-m[0]*.14,-m[1]*(depth?.26:.11)],60,1.22);
        if(i===1&&depth)hatch(a,b,[-24,-m[1]*.48],50,1.05);
      }
      for(let i of [1,2]){
        const [x,y]=path[i];
        const tri=[[0,0],[x*.69-7,y*.69],[x*.966,y*.966],[x*.78+7,y*.78]];
        polygon(tri,1.02,paper);
        nib([0,0],[x,y],2.85);
        nib([x*.32,y*.32],[x*.75+5,y*.75],1.56);
        for(let j=0;j<17;j++)dot(x*.54+jitter(16),y*.54+jitter(16),random()*.9,.6);
      }
      hatch(path[0],path[3],[dx*.12,dy*.24],64,.8);c.restore();
    };
    half(108,125,-101,true);half(108,111,115,true);
    half(108,-125,101,false);half(108,-111,-115,false);
    line([[-108,0],[108,0]],2.8);
    if(!tiny){line([[-106,-5],[96,-5]],1.36);line([[-106,4],[96,4]],1.23)}
  }

  function irregular(){
    // Unequal, broken faces and offset growth steps around a single core.
    const facet=(points,origin,shade,focus)=>{
      polygon(points,2.34,shade);
      if(tiny)return;
      for(const k of [.94,.82,.78,.59])polygon(inner(points,k,origin),.93,'',.78);
      points.forEach((a,i)=>{
        const b=points[(i+1)%points.length],d=lerp(a,b,.5);
        const strong=focus.includes(i),factor=strong?.42:.16;
        hatch(a,b,[(origin[0]-d[0])*factor,(origin[1]-d[1])*factor],Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2.57),strong?1.52:.92);
        nib(a,b,strong?3.73:1.54);nib(a,origin,1.46,.81);
        if(strong)nib(lerp(a,b,.062),origin,2.37);
      });
      for(let i=0;i<29;i++)dot(origin[0]+jitter(21),origin[1]+jitter(17),random()*1.06,.88);
    };
    facet([[-172,-38],[-142,-82],[-74,-89],[-32,-159],[45,-153],[74,-111],[32,-11],[-61,52]],[-47,-63],paper,[1,5]);
    facet([[48,0],[106,-96],[183,-72],[177,-29],[199,3],[150,50],[78,69]],[137,-5],'#f3f3f0',[4,5]);
    facet([[-154,-19],[-36,-48],[40,85],[4,152],[-71,162],[-116,110],[-168,107],[-192,42]],[-86,64],'#f6f6f3',[4,5,6]);
    facet([[-114,-35],[-74,-102],[13,-110],[82,-64],[89,27],[29,65],[-47,62]],[-16,-27],paper,[1,5]);
    facet([[-49,61],[20,2],[99,-4],[132,55],[77,137],[6,129]],[47,68],paper,[2,3,4]);
    facet([[-73,4],[-41,-29],[10,-19],[29,31],[-9,57],[-57,61]],[-22,17],'#f5f5f2',[4]);
  }
  function rimed(){
    stellar();
    function bead(x,y,r){
      const outline=Array.from({length:10},(_,i)=>polar(r*(1+jitter(.13)),i*36).map((t,j)=>t+(j?y:x)));
      polygon(outline,1.55);
      if(tiny)return;
      nib(outline[1],outline[3],r*.42);
      nib(outline[0],outline[2],r*.26);
      for(let i=0;i<5;i++)dot(x+jitter(r*.61),y+.19*r+jitter(.41*r),.38+random()*.94,.91);
    }
    rays(()=>{
      for(let i=0;i<(tiny?12:42);i++){
        const x=23+random()*190;
        bead(x,jitter(13),tiny?14:3+random()*7.72);
      }
      if(!tiny)mirror(()=>{
        for(const [x,len] of [[57,32],[81,56],[126,64],[174,44]]){
          at(x,0,60,1,1,()=>{
            for(let k=0;k<len*.21;k++)bead(random()*len,jitter(12),2.8+random()*6.35);
          });
        }
      });
    });
    if(!tiny)for(let i=0;i<24;i++)bead(jitter(24),jitter(24),3+random()*8.43);
  }
  switch(kind){
    case 'plate':at(0,0,-11,1,1,basal);break;
    case 'sector':at(0,0,-10,1,1,sector);break;
    case 'column':at(0,0,-32,1,1,()=>prism(-191,191,73,.50));break;
    case 'short':at(0,0,-32,1,1,()=>prism(-118,118,114,.59));break;
    case 'needle':at(0,0,-42,1,1,()=>prism(-224,224,tiny?19:12,.42));break;
    case 'hollow':at(0,0,-32,1,1,()=>prism(-174,174,82,.55,'hollow'));break;
    case 'poly':at(0,0,-64,1.02,1.02,crossed);break;
    case 'rosette':rosette();break;
    case 'irregular':at(0,0,-17,1,1,irregular);break;
    case 'capped':at(0,0,-31,1,1,capped);break;
    case 'rimed':at(0,0,-10,.933,.933,rimed);break;
    case 'fern':at(0,0,-9,1,1,()=>stellar(true));break;
    default:at(0,0,-9,1,1,()=>stellar());
  }
}

// Illustrative changes only. Keep the selected crystal's orientation, line work
// and proportions. The amount of shrinkage and number of beads are schematic.
function inkDescent(canvas,source,change){
  const size=source.width;
  if(change==='capped')return inkPlate(canvas,'capped',size);
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d'),tau=2*Math.PI;
  c.setTransform(size/500,0,0,size/500,size/2,size/2);
  c.lineCap=c.lineJoin='round';c.strokeStyle='#171716';c.imageSmoothingQuality='high';
  function crystal(x,y,scale,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
    c.drawImage(source,-250,-250,500,500);c.restore();
  }
  if(change==='both'){
    crystal(-71,-80,.64,.48);
    crystal(69,-31,.64,-.96);
    crystal(-18,90,.66);
    return;
  }
  // The original has opaque white faces and clear space between its branches.
  // A small mask lets us place rime on the ice and follow the actual outline.
  const mask=document.createElement('canvas'),n=160,step=500/n;
  mask.width=mask.height=n;
  const m=mask.getContext('2d',{willReadFrequently:true});
  m.drawImage(source,0,0,n,n);
  const pixels=m.getImageData(0,0,n,n).data;
  const solid=(x,y)=>pixels[(y*n+x)*4+3]>110;
  if(change==='wet'){
    crystal(0,0,1);
    let seed=737;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const contacts=[];
    for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
      if(!solid(x,y))continue;
      const edge=!solid(x-1,y)||!solid(x,y-1)||!solid(x+1,y)||!solid(x,y+1);
      if(edge||random()<.14)contacts.push([x,y]);
    }
    for(let i=0;i<100&&contacts.length;i++){
      const [x,y]=contacts[Math.floor(random()*contacts.length)];
      for(let j=0;j<4;j++){
        const u=j?x+Math.round(11*random()-5.5):x,v=j?y+Math.round(11*random()-5.5):y;
        if(!solid(u,v))continue;
        const r=4+random()*7;
        c.save();c.translate((u+.5)*step-250,(v+.5)*step-250);c.rotate(random()-.5);
        c.beginPath();c.ellipse(0,0,r,r*(.8+.4*random()),0,0,tau);
        c.fillStyle='#fff';c.fill();c.lineWidth=2.3;c.stroke();
        c.beginPath();c.arc(0,0,r*.58,0,1.87);c.lineWidth=.34*r;c.stroke();
        c.restore();
      }
    }
    return;
  }
  // Walk the exterior, rounding short facets. Interior engraving and any
  // pinholes in the drawing should never turn into extra outlines.
  let start=0;
  while(start<n*n&&!solid(start%n,Math.floor(start/n)))start++;
  if(start===n*n)return;
  const x0=start%n,y0=Math.floor(start/n),edge=[];
  let x=x0,y=y0,dx=1,dy=0;
  do{
    edge.push([x*step-250,y*step-250]);
    // Turn left at diagonal junctions so fine, oblique branches stay connected.
    const aheadX=x+(dx+dy>0?0:-1),aheadY=y+(dy-dx>0?0:-1);
    if(solid(aheadX,aheadY))[dx,dy]=[dy,-dx];
    else if(!solid(x+(dx-dy>0?0:-1),y+(dy+dx>0?0:-1)))[dx,dy]=[-dy,dx];
    x+=dx;y+=dy;
  }while((x!==x0||y!==y0)&&edge.length<n*n);
  const dry=change==='dry',outline=new Path2D();
  const stride=dry?3:9;
  for(let i=0;i<edge.length;i+=stride){
    const [a,b]=edge[i],[u,v]=edge[(i+stride)%edge.length];
    if(!i)outline.moveTo(a,b);
    outline.quadraticCurveTo(a,b,(a+u)/2,(b+v)/2);
  }
  outline.closePath();
  if(dry){
    c.save();c.setLineDash([8,9]);c.strokeStyle='#93938e';c.lineWidth=2.8;
    c.stroke(outline);c.restore();
    c.scale(.64,.64);c.clip(outline);crystal(0,0,1);
    c.lineWidth=4;c.stroke(outline);
    return;
  }
  // Translucent film with a dark meniscus, a fine inner rim and droplets.
  c.save();c.translate(0,-30);c.scale(.87,.87);
  c.fillStyle='#fafafa';c.fill(outline);
  c.lineWidth=24;c.stroke(outline);c.strokeStyle='#fff';c.lineWidth=18;c.stroke(outline);
  c.clip(outline);c.globalAlpha=.8;crystal(0,0,1);c.restore();
  function drop(x,y,r,neck){
    c.save();c.translate(x,y);c.scale(r,r);
    c.beginPath();c.moveTo(0,-neck);
    c.bezierCurveTo(.18,-.9,1,-.55,1,.15);
    c.bezierCurveTo(1,1.39,-1,1.39,-1,.15);
    c.bezierCurveTo(-1,-.55,-.18,-.9,0,-neck);
    c.fillStyle='#fff';c.fill();c.lineWidth=.12;c.stroke();
    c.beginPath();c.arc(0,.11,.69,-.13,1.91);c.lineWidth=.22;c.stroke();
    c.beginPath();c.moveTo(-.65,-.12);c.lineTo(-.41,-.53);c.lineWidth=.1;c.stroke();
    c.restore();
  }
  const lowest=edge.reduce((a,b)=>b[1]>a[1]?b:a);
  const right=edge.reduce((a,b)=>b[0]+b[1]>a[0]+a[1]?b:a);
  drop(lowest[0]*.87,lowest[1]*.87-3,22,1.57);
  if(Math.abs(right[0]-lowest[0])>60)drop(right[0]*.87,right[1]*.87-13,15,1.52);
  drop(lowest[0]*.87+1,Math.min(lowest[1]*.87+43,236),12,1.65);
}
