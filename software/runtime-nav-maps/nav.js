'use strict';
const $=id=>document.getElementById(id), C=NavCore;
const SITE_KEY='rtnav-multi-v12-site', memorySessions=new Map();
let site='alki';try{const saved=localStorage.getItem(SITE_KEY);if(Object.hasOwn(SiteMap.maps,saved))site=saved;}catch(e){}
const storeKey=()=> 'rtnav-multi-v12-session-'+site;
let history=[], storageOk=true, candidate=null, intent='entry', stream=null, scanning=false, scannerGeneration=0, toastTimer=0;
const fmtFeet=n=>Math.round(n).toLocaleString('en-US'), acc=p=>p.acc<0?'Unknown':(p.acc*C.FT/1000).toFixed(1)+' ft';
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,5500);}
function save(){memorySessions.set(site,history.slice());try{localStorage.setItem(storeKey(),JSON.stringify(history.map(p=>p.raw)));storageOk=true;}catch(e){storageOk=false;toast('Session is in memory only. Device storage is unavailable.');}}
function restore(){storageOk=true;try{if(memorySessions.has(site)){history=memorySessions.get(site).slice();return;}const raw=JSON.parse(localStorage.getItem(storeKey())||'[]');if(!Array.isArray(raw)||raw.length>1000)throw Error();const parsed=raw.map(C.parse);if(parsed.some((p,i)=>i&&(p.mode!==parsed[0].mode||p.utc<=parsed[i-1].utc)))throw Error();history=parsed;memorySessions.set(site,history.slice());}catch(e){storageOk=false;history=memorySessions.get(site)?.slice()||[];}}
function fixAge(p){if(p.mode==='RTB1')return 'SIM';let n=Math.max(0,Math.floor((Date.now()-p.utc)/1000));return n<60?n+'s':n<3600?Math.floor(n/60)+'m '+n%60+'s':Math.floor(n/3600)+'h '+Math.floor(n%3600/60)+'m';}
function dateLabel(p){return new Date(p.utc).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'});}
function display(){
 const entry=history[0],fix=history.at(-1);$('entryBtn').disabled=!!entry;$('scanBtn').disabled=!entry;$('manualEntry').disabled=!!entry;$('manualUpdate').disabled=!entry;$('demoBtn').disabled=!!entry;$('demoNext').disabled=!entry||entry.mode!=='RTB1';$('exportBtn').disabled=!entry;$('resetBtn').disabled=!entry;
 $('storageStatus').textContent=storageOk?'Session saved for '+SiteMap.bounds.name+'.':'Storage unavailable. Export before closing.';
 $('mode').className='chip';$('needle').hidden=true;
 SiteMap.updateMode(fix);
 if(!entry){$('mode').textContent='NO ENTRY';$('distance').textContent='—';$('bearing').textContent='—';$('bearingNote').textContent='Not a live compass';$('age').textContent='—';$('accuracy').textContent='—';$('entryAccuracy').textContent='—';$('sats').textContent='—';$('navWarning').textContent='Scan a fresh surface fix to set your entry.';return;}
 const m=C.compute(entry,fix),sim=entry.mode==='RTB1',age=Date.now()-fix.utc, stale=!sim&&age>C.FRESH_AGE;
 $('mode').textContent=sim?'SIMULATION':stale?'OLDER FIX':'SURFACE FIX';$('mode').classList.add(sim||stale?'warn':'good');
 $('distance').textContent=fmtFeet(m.feet);$('age').textContent=fixAge(fix);$('accuracy').textContent=acc(fix);$('entryAccuracy').textContent=acc(entry);$('sats').textContent=fix.sv;
 if(m.bearing!==null){const deg=Math.round(m.bearing)%360;$('bearing').textContent=String(deg).padStart(3,'0')+'° T';$('needle').hidden=false;$('needle').style.transform='rotate('+m.bearing+'deg)';$('bearingNote').textContent='North-up · not live heading';}
 else{$('bearing').textContent='—';$('bearingNote').textContent=history.length===1?'Entry position locked':'Too close or accuracy unknown';}
 let warning=sim?'SIMULATION ONLY. ':stale?'Older surface fix. Acquire a new one; this does not track your movement. ':'Last scanned surface position, not diver position. ';
 if(history.length===1)warning+='Entry locked. Scan a new deployment to calculate distance.';
 else if(m.uncertainty===null)warning+='GPS uncertainty unknown; bearing withheld.';
 else if(m.bearing===null)warning+='Separation is within combined estimated GPS error ('+fmtFeet(m.uncertainty)+' ft); bearing withheld.';
 else warning+='Combined GPS error estimates: '+fmtFeet(m.uncertainty)+' ft (not a guaranteed error bound).';
 $('navWarning').textContent=warning;
}
function renderHistory(){SiteMap.setHistory(history);const list=$('history');list.replaceChildren();$('historyEmpty').hidden=history.length>0;for(let i=history.length-1;i>=0;i--){const p=history[i],m=C.compute(history[0],p),li=document.createElement('li');li.className='history-item';
 const title=document.createElement('span');title.className='history-title';title.textContent=i===0?'ENTRY':'DEPLOYMENT '+String(i).padStart(2,'0');
 const val=document.createElement('span');val.className='history-value';val.textContent=i===0?'Locked':fmtFeet(m.feet)+' ft'+(m.bearing===null?'':' · '+String(Math.round(m.bearing)%360).padStart(3,'0')+'° T');
 const meta=document.createElement('span');meta.className='history-meta';meta.textContent=dateLabel(p)+' · '+p.lat.toFixed(6)+', '+p.lon.toFixed(6)+' · '+acc(p)+' · '+p.sv+' SV'+(p.mode==='RTB1'?' · SIM':'');
 li.append(title,val,meta);list.append(li);}}
function add(p,what){if(history.length>=1000)throw Error('History limit reached. Export and reset.');C.validate(p,what,history);history.push(p);save();display();renderHistory();toast(what==='entry'?'Entry locked.':'Surface fix saved.');}
function manual(what){try{add(C.parse($('raw').value),what);$('raw').value='';}catch(e){toast(e.message);}}
$('manualEntry').onclick=()=>manual('entry');$('manualUpdate').onclick=()=>manual('update');
$('resetBtn').onclick=()=>{if(confirm('Clear entry and all recorded fixes for this site?')){history=[];save();display();renderHistory();toast('Session reset.');}};
$('demoBtn').onclick=()=>{try{add(C.parse(C.demoPacket(...SiteMap.bounds.demoEntry,Date.now()-1000)),'entry');}catch(e){toast(e.message);}};
$('demoNext').onclick=()=>{try{const i=history.length;add(C.parse(C.demoPacket(SiteMap.bounds.demoFix[0]+0.00005*((i-1)%5),SiteMap.bounds.demoFix[1]+0.00005*((i-1)%5),Math.max(Date.now(),history.at(-1).utc+1000))),'update');}catch(e){toast(e.message);}};
$('exportBtn').onclick=()=>{const rows=['type,number,mode,utc,latitude,longitude,accuracy_mm,satellites,distance_ft,true_bearing_deg'];history.forEach((p,i)=>{const m=C.compute(history[0],p);rows.push([i?'deployment':'entry',i,p.mode,new Date(p.utc).toISOString(),p.lat,p.lon,p.acc,p.sv,m.feet.toFixed(1),m.bearing===null?'':m.bearing.toFixed(1)].join(','));});const file=new Blob([rows.join('\n')+'\n'],{type:'text/csv'}),a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='RunTime-NAV-'+site+'-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);};
const video=$('video'),canvas=$('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
function stopCamera(){scannerGeneration++;scanning=false;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;}
function closeScanner(){stopCamera();candidate=null;$('scanner').hidden=true;$('candidate').hidden=true;}
function decodeImage(source,w,h,max=960){if(!w||!h||!ctx||typeof jsQR!=='function')return null;const scale=Math.min(1,max/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));ctx.drawImage(source,0,0,canvas.width,canvas.height);const img=ctx.getImageData(0,0,canvas.width,canvas.height);return jsQR(img.data,img.width,img.height,{inversionAttempts:'attemptBoth'});}
function onDecoded(raw){try{const p=C.parse(raw);C.validate(p,intent,history);candidate=p;stopCamera();$('cameraBox').hidden=true;$('candidate').hidden=false;$('scanStatus').textContent='QR decoded. Verify and save this fix.';$('candidateInfo').textContent=(p.mode==='RTB1'?'SIMULATED FIX':'SURFACE GPS FIX')+'\nFix time: '+dateLabel(p)+'\nAge: '+fixAge(p)+' · Accuracy: '+acc(p)+'\nSatellites: '+p.sv+'\n'+p.lat.toFixed(6)+', '+p.lon.toFixed(6);if(p.mode==='RT1'&&Date.now()-p.utc>C.FRESH_AGE)$('candidateInfo').textContent+='\nOlder fix: check that it represents this deployment.';return true;}catch(e){$('scanStatus').textContent=e.message;return false;}}
function scanLoop(g){if(!scanning||g!==scannerGeneration)return;try{if(video.readyState>=2){const qr=decodeImage(video,video.videoWidth,video.videoHeight);if(qr&&onDecoded(qr.data))return;}}catch(e){$('scanStatus').textContent='Camera read error. Try the photo option.';stopCamera();return;}setTimeout(()=>scanLoop(g),170);}
async function startCamera(){stopCamera();const g=scannerGeneration;candidate=null;$('candidate').hidden=true;$('cameraBox').hidden=false;$('scanStatus').textContent='Point the rear camera at the QR code.';
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){$('scanStatus').textContent='Live camera requires HTTPS. Use the photo or paste option.';return;}
 try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});if(g!==scannerGeneration||$('scanner').hidden){s.getTracks().forEach(t=>t.stop());return;}stream=s;video.srcObject=s;await video.play();if(g!==scannerGeneration)return;scanning=true;scanLoop(g);}catch(e){if(g!==scannerGeneration)return;stopCamera();$('scanStatus').textContent='Camera unavailable or permission denied. Try the photo option.';}}
function openScanner(what){intent=what;$('scannerTitle').textContent=what==='entry'?'Set entry':'Scan pod';$('scanner').hidden=false;$('photo').value='';startCamera();}
$('entryBtn').onclick=()=>openScanner('entry');$('scanBtn').onclick=()=>openScanner('update');$('closeScan').onclick=closeScanner;$('rescan').onclick=startCamera;
$('acceptFix').onclick=()=>{try{if(!candidate)throw Error('No QR fix selected.');add(candidate,intent);closeScanner();}catch(e){$('scanStatus').textContent=e.message;}};
$('manualFallback').onclick=()=>{closeScanner();$('tools').open=true;$('raw').focus();};
$('photo').addEventListener('change',()=>{const f=$('photo').files[0];if(!f)return;stopCamera();const g=scannerGeneration,url=URL.createObjectURL(f),img=new Image();$('scanStatus').textContent='Reading QR from photo…';img.onload=()=>{try{if(g!==scannerGeneration||$('scanner').hidden)return;let qr=decodeImage(img,img.naturalWidth,img.naturalHeight,1600);if(!qr)qr=decodeImage(img,img.naturalWidth,img.naturalHeight,960);if(!qr)$('scanStatus').textContent='No QR code found. Take a closer, sharp photo of the complete code.';else onDecoded(qr.data);}catch(e){$('scanStatus').textContent='Could not read photo. Try another image.';}finally{URL.revokeObjectURL(url);}};img.onerror=()=>{URL.revokeObjectURL(url);$('scanStatus').textContent='Could not open photo. Try a JPEG or PNG.';};img.src=url;$('photo').value='';});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scanning){stopCamera();$('scanStatus').textContent='Camera paused. Close and reopen scan to resume.';}});window.addEventListener('pagehide',stopCamera);
async function offline(){const badge=$('offline');if(!('serviceWorker' in navigator)||!window.isSecureContext){badge.textContent='OFFLINE NOT INSTALLED';badge.className='chip warn';return;}
 try{await navigator.serviceWorker.register('./sw.js',{scope:'./'});const ready=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Offline installation timeout')),20000))]);
  const cache=await caches.open('rtnav-multi-cache-v1.2.0');const files=['./','./index.html','./nav.css','./core.js','./nav.js','./map.js','./alki-bathy.jpg','./redondo-bathy.jpg','./les-davis-bathy.jpg','./jsQR.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];const present=await Promise.all(files.map(p=>cache.match(new URL(p,location.href).href)));if(ready.active&&present.every(Boolean)&&await SiteMap.ready){badge.textContent='OFFLINE READY';badge.className='chip good';}else throw Error('Cache incomplete');
 }catch(e){badge.textContent='OFFLINE NOT READY';badge.className='chip warn';}}
async function changeSite(id){
 if(!Object.hasOwn(SiteMap.maps,id))return;
 if(!$('scanner').hidden)closeScanner();
 site=id;$('siteSelect').value=site;
 try{localStorage.setItem(SITE_KEY,site);}catch(e){}
 const ready=SiteMap.selectSite(site);
 restore();display();renderHistory();$('raw').value='';
 if(!await ready&&site===id){$('offline').textContent='MAP NOT READY';$('offline').className='chip warn';}
}
$('siteSelect').onchange=e=>changeSite(e.target.value);
changeSite(site);setInterval(display,1000);offline();
