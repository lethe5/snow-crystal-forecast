// Illustration plates. Seeded, layered strokes keep each drawing stable as the viewport changes.
function inkPlate(canvas,kind='dendrite',size=1350){
  const c=canvas.getContext('2d');
  canvas.width=canvas.height=size;
  c.setTransform(size/500,0,0,size/500,size/2,size/2);
  c.lineJoin='round'; c.lineCap='round';
  let seed=335325;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const noise=(v=1)=>(rnd()-.5)*2*v;
  const rad=Math.PI/180, black='#141414';
  function at(x,y,deg,sx,sy,draw){c.save();c.translate(x,y);c.rotate(deg*rad);c.scale(sx,sy);draw();c.restore()}
  function ray(fn){for(let i=0;i<6;i++)at(0,0,60*i,1,1,()=>fn(i))}
  function sides(fn){for(let s of [-1,1])at(0,0,0,1,s,fn)}
  function mark(x,y,r,opacity=1) { c.fillStyle=black;c.globalAlpha=opacity;c.beginPath();c.ellipse(x,y,r,r*(.6+rnd()),noise(3),0,7);c.fill() }
  function path(pts,w=1,alpha=1,fill=null,rough=.3) {
    let x=pts[0],y=pts[1]; c.beginPath();c.moveTo(x,y);
    for(let j=2;j<pts.length;j+=2){
      const X=pts[j],Y=pts[j+1],n=Math.ceil(Math.hypot(X-x,Y-y)/10);
      for(let t=1;t<n;t++)c.lineTo(x+(X-x)*t/n+noise(rough),y+(Y-y)*t/n+noise(rough));
      c.lineTo(X,Y);x=X;y=Y;
    }
    c.globalAlpha=alpha;
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(w>0){c.lineWidth=w;c.strokeStyle=black;c.stroke()}
  }
  function ink(x,y,u,v,w=1,a=1) {
    const d=Math.hypot(u-x,v-y)||1,ox=w*(v-y)/d,oy=w*(x-u)/d;
    path([x,y,x+(u-x)*.28+ox*.55,y+(v-y)*.28+oy*.55,u,v,x+(u-x)*.4-ox*.6,y+(v-y)*.4-oy*.6],0,a,black,w*.14);
  }
  function hex(r,w=1,fill='white',rot=0){
    let p=[];for(let i=0;i<6;i++)p.push(Math.cos((rot+60*i)*rad)*r,Math.sin((rot+60*i)*rad)*r);
    path(p,w,1,fill)
  }
  function core(){
    hex(41,1.9);hex(38,.9);hex(33,1);hex(28,2);hex(21,1,'white',30);
    ray(()=>{
      ink(12,0,39,0,2.7);
      path([15,0,27,-5,34,0,27,5,15,0],.9);
      for(let k=0;k<5;k++)ink(31-k,4+k*1.2,36-k,6+k*1.2,.95);
      path([28,5,29,13,23,14],.8);
    });
    hex(14,1.4);hex(10,.7);hex(5,1.4,black);hex(3,.5)
  }
  // Faceted shafts, split tips and tapering hatches along the shaded edge.
  function spine(L,W,detail){
    const a=W*.67,b=L*.79,d=L-W*.9;
    path([0,-a,L*.15,-W*.88,b,-W,d,-a,L,0,d,a,b,W,L*.22,W,0,a],detail?1.9:1.4,1,'white');
    path([1,0,L*.5,noise(.56),L-1,0],.8,.96);
    sides(()=>{
      ink(0,0,L*.86,W*.36,W*.34,.98);
      path([3,a*.9,b,W*.76,d,a*.62,L-1,0],.66,.94);
      ink(L*.26,W*.85,b,W*.94,1.3,.92);
      for(let k=0;k<(detail?23:6);k++){
        const x=L*(.06+rnd()*.83);
        ink(x,W*.82,x+W*.6,W*rnd()*.49,.48+rnd()*.6,.97);
      }
      path([b-3,W*.87,b+W,0,d,a*.7],.73);
      ink(b,0,d,W*.21,W*.22);
    });
  }
  function dendrite(){
    at(0,0,-77,1,1,()=>{
      ray(()=>{
        const stretch=1+noise(.013);
        at(0,0,noise(.35),stretch,1,()=>{
          sides(()=>{
            for (let [x,L,W] of [[27,18,3.5],[46,28,4],[62,42,5],[76,23,3.6],[94,79,6.5],[113,48,3.8],[127,28,3.3],[144,57,5.5],[161,36,3.6],[178,23,3],[193,29,4.3],[211,13,2.5]]){
              L*=1+noise(.055);
              at(x,1,59+noise(1.7),1,1,()=>{
                if(L>34){
                  for(let k=0;k<Math.floor(L/16);k++){
                    const xx=L*.31+k*12.7;
                    if(xx>L-7)break;
                    const len=(L-xx)*(.37+noise(.055));
                    at(xx,1,60+noise(1.5),1,1,()=>spine(len,Math.min(2.6,1.2+len*.08),false));
                  }
                  if(L>48)at(L*.61,-1,-60,1,1,()=>spine(18,2.5,false));
                }
                spine(L,W,false);
              })
            }
          });
          at(20,0,0,1,1,()=>spine(214,9.3,true));
          sides(()=>{
            for(let [x,off] of [[34,20],[53,18],[80,16],[96,15],[128,20],[140,12],[168,14],[191,11],[204,9]]){
              path([x,0,x+off*.57,off,x+off*.9,off*1.14,x+7,1],.89,1,'white');
              ink(x,0,x+off*.65,off,2.15);
              ink(x+4,0,x+off*.68,off*.97,1.1);
            }
            path([183,0,204,6,218,6,234,0,216,2,208,2,195,0],1.12,1,'white');
            ink(192,0,229,0,1.79);
            for(let k=0;k<20;k++)mark(25+rnd()*188,rnd()*8,.31+rnd()*.57,.87)
          });
        })
      });core()
    })
  }
  function plate(sector=false,small=false){
    if(!sector){
      hex(205,2.2);hex(201,.92);hex(195,1.2);hex(183,1.1);
      ray(()=>{
        for(let i=0;i<68;i++){
          let x=rnd()*185;
          ink(195-x*.5,x*.866,189-x*.5-rnd()*10,x*.866+noise(3),rnd()+.45,.72)
        }
        for(let x of [170,164,161,150,139,133,115,101,95,87,83,76,65]){
          path([x,1,x*.5,.866*x],.45+rnd()*.48,.68);
          ink(x,-1,x*.8,x*.35,1.2,.82)
        }
        path([24,0,141,-15,180,-11,193,0,179,11,144,15],1.45,1,'white');
        sides(()=>{
          ink(20,0,183,0,1.6);
          ink(74,2,146,15,1.68);
          path([36,0,139,9,175,6,192,0],.78);
          for(let k=0;k<17;k++)ink(145+k,14-k*.14,154+k,9-k*.12,1,.87)
        })
      });
    }else{
      ray(()=>{
        sides(()=>{
          path([25,0,69,32,92,31,100,45,120,45,133,63,152,62,164,83,174,84,224,0],2,1,'white');
          for(let i of [0,5,12,22,27,42,54,58,76,82,96,105,108,123]){
            let l=Math.min(77,(210-i)*.38);
            path([219-i,0,219-i-l*.575,l,204-i-l*.58,l-1],.8,.91);
            ink(218-i,0,211-i,13,2.3)
          }
          for(let k=0;k<56;k++){
            let t=rnd()*77;ink(221-t*.577,t,221-t*.577-rnd()*20,t+rnd()*10,.86,.83)
          }
          for(let x of [60,87,115,140]){
            ink(x,0,x+35,48,1.65);
            path([x,0,x+34,49,x+27,43,x+5,0],.84);
          }
          path([25,0,150,10,180,7,218,0],1.5);
          ink(25,0,217,0,2.7)
        });
      })
    }
    if(!small)core()
  }
  function column(L,W,hollow){
    const d=W*.55,points=[];
    for(let i=0;i<6;i++)points.push([Math.cos((30+i*60)*rad)*d,Math.sin((30+i*60)*rad)*W]);
    const end=(x,z)=>points.flatMap(([u,v])=>[x+u*z,v*z]);
    path(end(-L,1),1.9,1,'white');
    path([-L,-W,L,-W,L,W,-L,W,-L-d*.866,W*.5,-L-d*.866,-W*.5],1.9,1,'white');
    for(let i of [1,2,3,4]){
      let [u,v]=points[i];path([-L+u,v,L+u,v],1.85);
      path([-L+u,v+2,L+u,v+2],.84);
      for(let k=0;k<15;k++){
        const t=rnd()*L*1.5;ink(-L+u+t,v+noise(5),u+t-L+rnd()*80,v+noise(3),rnd()*1.4+.55)
      }
    }
    for(let k=0;k<190;k++){
      const x=-L+rnd()*2*L;
      ink(x-d*.86,W*.49,x-d*.53,W*.84+rnd()*W*.15,.72+rnd()*.6,.92);
    }
    for(let k=0;k<62;k++){
      let t=rnd()*2*L;
      ink(t-L-d*.8,W*.39,t-L-d*.87,W*.42-rnd()*W*.65,1.35,.65)
    }
    if(hollow)for(let s of [-1,1]){
      path([s*L,-W*.82,s*L*.28,0,s*L,W*.82],1.29,.88);
      for(let k=0;k<8;k++)ink(s*L,W*noise(.7),s*L*.28,0,1.22,.81)
    }
    path(end(L,1),2,1,'white');path(end(L,.89),.95);
    if(hollow){
      path(end(L,.74),1.53,1,black);path(end(L,.61),.78,1,'white');
      for(let i=0;i<23;i++)ink(L-d*.54,W*.34-i*W*.031,L+.1*W,W*.46-i*W*.03,1.45);
    }else{
      path(end(L,.67),.64);
      for(let k=0;k<28;k++)ink(L-d*.85,W*.5-k*.034*W,L-d*rnd()*.7,W*.46-k*.036*W,.9)
    }
  }
  if(kind==='dendrite')dendrite();
  else if(kind==='plate'||kind==='sector')at(0,0,-12,1,1,()=>plate(kind==='sector'));
  else if(kind==='column'||kind==='hollow')at(0,0,-34,1,1,()=>column(168,71,kind==='hollow'));
  else if(kind==='needle'){
    for(let [x,y,angle,l,w] of [[-44,-13,-65,188,8],[31,12,-34,186,10],[0,0,-51,220,13]])at(x,y,angle,1,1,()=>column(l,w,false));
  }else if(kind==='poly'){
    for(let [a,b] of [[-76,.45],[21,.57],[-26,.29]])at(0,0,a,1,b,()=>plate(false,true));
  }else {
    for(let [x,y,angle,l,w] of [[-61,24,-52,88,50],[58,-44,35,98,42],[64,55,-28,69,54]])at(x,y,angle,1,1,()=>column(l,w,false));
  }
  for(let i=0;i<350;i++){
    let theta=rnd()*6.28,r=Math.sqrt(rnd())*241;
    mark(Math.cos(theta)*r,Math.sin(theta)*r,(rnd()**4)*1.18+.15,rnd()*.74+.16);
  }
  c.globalAlpha=1
}
