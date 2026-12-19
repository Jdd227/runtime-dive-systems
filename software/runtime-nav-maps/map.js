/* Experimental multi-site surface-fix plot. No phone location or continuous tracking. */
'use strict';
window.SiteMap=(()=>{
 const maps=Object.freeze({
  alki:{name:'Alki Fishing Reef',west:-122.417,east:-122.399,south:47.551,north:47.568,width:1350,height:1890,detail:[47.55710,-122.4080],demoEntry:[47.5641,-122.4095],demoFix:[47.5579,-122.4089]},
  redondo:{name:'Redondo',west:-122.337,east:-122.313,south:47.341,north:47.358,width:1800,height:1890,detail:[47.3492,-122.326],demoEntry:[47.349459,-122.324190],demoFix:[47.3492,-122.326]},
  'les-davis':{name:'Les Davis',west:-122.496,east:-122.472,south:47.278,north:47.295,width:1800,height:1890,detail:[47.2855,-122.4833],demoEntry:[47.2839667,-122.4840333],demoFix:[47.2857,-122.484]}
 });
 let site='alki',bounds=maps[site],img=new Image(),loadId=0,ready=Promise.resolve(false);
 const el=id=>document.getElementById(id),canvas=el('bathyMap'),ctx=canvas.getContext('2d');
 const toPixel=(lat,lon)=>({x:(lon-bounds.west)/(bounds.east-bounds.west)*bounds.width,y:(bounds.north-lat)/(bounds.north-bounds.south)*bounds.height});
 const inBounds=p=>p.lat>=bounds.south&&p.lat<=bounds.north&&p.lon>=bounds.west&&p.lon<=bounds.east;
 let W=1,H=1,S=1,cx=bounds.width/2,cy=bounds.height/2,zoom=1,loaded=false,history=[],pointers=new Map(),gesture=null;
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const base=()=>Math.min(W/bounds.width,H/bounds.height);
 const screen=(x,y)=>[W/2+(x-cx)*S,H/2+(y-cy)*S];
 const world=(x,y)=>({x:cx+(x-W/2)/S,y:cy+(y-H/2)/S});
 function clampCenter(){
  S=base()*zoom;
  const hx=W/(2*S),hy=H/(2*S);
  cx=hx>=bounds.width/2?bounds.width/2:clamp(cx,hx,bounds.width-hx);
  cy=hy>=bounds.height/2?bounds.height/2:clamp(cy,hy,bounds.height-hy);
 }
 function resize(){const r=canvas.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);const dpr=Math.min(3,window.devicePixelRatio||1);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);clampCenter();draw();}
 function setView(x,y,z){cx=x;cy=y;zoom=clamp(z,1,14);clampCenter();draw();}
 function area(){setView(bounds.width/2,bounds.height/2,1);}
 function reef(){const p=toPixel(...bounds.detail);setView(p.x,p.y,3.8);}
 function latest(){const p=history.at(-1);if(!p||!inBounds(p))return;const a=toPixel(p.lat,p.lon);setView(a.x,a.y,Math.max(zoom,3.8));}
 function zoomAt(z,x=W/2,y=H/2){const p=world(x,y);zoom=clamp(z,1,14);S=base()*zoom;cx=p.x-(x-W/2)/S;cy=p.y-(y-H/2)/S;clampCenter();draw();}
 function label(text,x,y,color){ctx.font='700 12px system-ui,sans-serif';ctx.textAlign='center';ctx.lineJoin='round';ctx.strokeStyle='#10212a';ctx.lineWidth=4;ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);}
 function marker(p,i){
  if(!inBounds(p))return;const q=toPixel(p.lat,p.lon),[x,y]=screen(q.x,q.y);
  if(x<-30||x>W+30||y<-30||y>H+30)return;
  const first=i===0,last=i===history.length-1,color=first?'#baf479':last?'#ffc16c':'#f5fbff';
  // GPS reported accuracy only, not a diver-error radius.
  if((first||last)&&p.acc>=0){const mPerPx=111195*(bounds.north-bounds.south)/bounds.height;const radius=p.acc/1000/mPerPx*S;ctx.beginPath();ctx.arc(x,y,Math.max(0,radius),0,2*Math.PI);ctx.strokeStyle=color;ctx.globalAlpha=.7;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;}
  ctx.beginPath();ctx.arc(x,y,first||last?7:4.5,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle='#0e202b';ctx.stroke();
  if(first||last)label(first?'ENTRY':'FIX '+i,x,Math.max(14,y-12),color);
 }
 function draw(){
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#101c22';ctx.fillRect(0,0,W,H);
  if(!loaded){ctx.fillStyle='#c4d2d8';ctx.font='14px system-ui';ctx.textAlign='center';ctx.fillText('Loading offline map…',W/2,H/2);return;}
  const [x,y]=screen(0,0);ctx.drawImage(img,x,y,bounds.width*S,bounds.height*S);
  for(let i=1;i<history.length-1;i++)marker(history[i],i);
  if(history.length)marker(history[0],0);if(history.length>1)marker(history.at(-1),history.length-1);
  const mPerPx=111195*(bounds.north-bounds.south)/bounds.height,ftPerScreen=mPerPx*3.280839895/S;
  const target=65*ftPerScreen,steps=[10,20,50,100,200,500,1000,2000,5000];const ft=steps.reduce((a,b)=>Math.abs(a-target)<Math.abs(b-target)?a:b),len=ft/ftPerScreen;
  ctx.fillStyle='#10212adc';ctx.fillRect(10,H-42,Math.max(70,len+22),32);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(20,H-22);ctx.lineTo(20+len,H-22);ctx.moveTo(20,H-26);ctx.lineTo(20,H-18);ctx.moveTo(20+len,H-26);ctx.lineTo(20+len,H-18);ctx.stroke();label(ft+' ft',20+len/2,H-28,'#fff');
 }
 function updateMode(p){
  const sim=p?.mode==='RTB1',stale=p&&!sim&&Date.now()-p.utc>NavCore.FRESH_AGE;
  el('mapMode').textContent=sim?'SIMULATION':stale?'OLDER FIX':p?'SURFACE FIX':'NO FIX';el('mapMode').className='chip'+(sim||stale?' warn':p?' good':'');
 }
 function setHistory(h){
  const old=history.at(-1);history=Array.from(h);const p=history.at(-1),entry=history[0],sim=p?.mode==='RTB1',outside=history.filter(q=>!inBounds(q)).length;
  updateMode(p);
  el('mapLatest').disabled=!p||!inBounds(p);
  const prefix=sim?'SIMULATED SESSION. ':'';
  el('mapStatus').textContent=!loaded?'Map loading…':!p?'Scan the pod to plot an entry or explore the map.':prefix+(!inBounds(p)?'Latest fix is outside this map. No marker plotted.':history.length===1?'Entry marker is the pod’s recorded surface fix.':'Latest surface fix plotted. No underwater position measured.')+(outside?' '+outside+' recorded fix'+(outside===1?' is':'es are')+' outside map coverage.':'');
  if(p&&(!old||old.raw!==p.raw)&&inBounds(p)){const a=toPixel(p.lat,p.lon);setView(a.x,a.y,Math.max(zoom,history.length===1?1:3.8));}
  else if(!p&&old)area();
  else draw();
 }
 function local(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
 function startGesture(){const a=[...pointers.values()];if(a.length===1)gesture={kind:'pan',p:a[0],cx,cy};else if(a.length>=2){const [f,g]=a,mid={x:(f.x+g.x)/2,y:(f.y+g.y)/2};gesture={kind:'pinch',dist:Math.max(1,Math.hypot(f.x-g.x,f.y-g.y)),z:zoom,anchor:world(mid.x,mid.y)};}else gesture=null;}
 canvas.addEventListener('pointerdown',e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,local(e));startGesture();});
 canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,local(e));const a=[...pointers.values()];if(gesture.kind==='pan'&&a.length===1){cx=gesture.cx-(a[0].x-gesture.p.x)/S;cy=gesture.cy-(a[0].y-gesture.p.y)/S;}
  else if(gesture.kind==='pinch'&&a.length>=2){const [f,g]=a,mid={x:(f.x+g.x)/2,y:(f.y+g.y)/2};zoom=clamp(gesture.z*Math.hypot(f.x-g.x,f.y-g.y)/gesture.dist,1,14);S=base()*zoom;cx=gesture.anchor.x-(mid.x-W/2)/S;cy=gesture.anchor.y-(mid.y-H/2)/S;}
  clampCenter();draw();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(pointers.delete(e.pointerId))startGesture();});
 canvas.addEventListener('wheel',e=>{e.preventDefault();const p=local(e);zoomAt(zoom*Math.exp(-e.deltaY*.002),p.x,p.y);},{passive:false});
 el('mapPlus').onclick=()=>zoomAt(zoom*1.55);el('mapMinus').onclick=()=>zoomAt(zoom/1.55);el('mapArea').onclick=area;el('mapReef').onclick=reef;el('mapLatest').onclick=latest;
 function selectSite(id){
  if(!Object.hasOwn(maps,id))id='alki';
  site=id; bounds=maps[id]; const ticket=++loadId;
  loaded=false;history=[];img=new Image();zoom=1;cx=bounds.width/2;cy=bounds.height/2;
  el('mapTitle').textContent=bounds.name;
  el('mapBounds').textContent='Map footprint: '+bounds.south.toFixed(3)+'–'+bounds.north.toFixed(3)+'° N; '+Math.abs(bounds.west).toFixed(3)+'–'+Math.abs(bounds.east).toFixed(3)+'° W.';
  el('mapStatus').textContent='Map loading…';el('mapLatest').disabled=true;
  resize();
  ready=new Promise(resolve=>{
   img.onload=()=>{if(ticket!==loadId){resolve(false);return;}loaded=img.naturalWidth===bounds.width&&img.naturalHeight===bounds.height;resize();setHistory(history);if(!loaded)el('mapStatus').textContent='Map dimensions do not match metadata.';resolve(loaded);};
   img.onerror=()=>{if(ticket===loadId)el('mapStatus').textContent='Map unavailable. Offline map not ready.';resolve(false);};
   img.src='./'+id+'-bathy.jpg';
  });
  return ready;
 }
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);else window.addEventListener('resize',resize);
 resize();
 return {get ready(){return ready;},get bounds(){return bounds;},get site(){return site;},maps,selectSite,setHistory,updateMode,toPixel,inBounds,view:()=>({W,H,S,cx,cy,zoom})};
})();
