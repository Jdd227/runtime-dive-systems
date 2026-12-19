/* RunTime NAV V1: offline surface fix math and protocol validation. */
(function(root,factory){const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api;else root.NavCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const R=6371008.8, RAD=Math.PI/180, FT=3.280839895, MAX_ENTRY_AGE=120000, MAX_UPDATE_AGE=900000, FRESH_AGE=60000, FUTURE_TOL=30000;
function parse(raw){
  const a=String(raw).trim().split(',');
  if(a.length!==6||!['RT1','RTB1'].includes(a[0]))throw Error('This is not a RunTime GPS QR code.');
  const re=/^-?\d+(?:\.\d+)?$/;const integer=/^-?\d+$/;
  if(!re.test(a[1])||!re.test(a[2])||!/^\d{14}$/.test(a[3])||!integer.test(a[4])||!integer.test(a[5]))throw Error('Invalid packet format.');
  const lat=Number(a[1]),lon=Number(a[2]),acc=Number(a[4]),sv=Number(a[5]),t=a[3];
  const iso=t.slice(0,4)+'-'+t.slice(4,6)+'-'+t.slice(6,8)+'T'+t.slice(8,10)+':'+t.slice(10,12)+':'+t.slice(12,14)+'Z',utc=Date.parse(iso);
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180||!Number.isSafeInteger(acc)||acc< -1||acc>15000||!Number.isSafeInteger(sv)||sv<4||sv>255||Number(t.slice(0,4))<2020||Number(t.slice(0,4))>2099||!Number.isFinite(utc)||new Date(utc).toISOString().slice(0,19)!==iso.slice(0,19))throw Error('Invalid or unsupported GPS values.');
  return {mode:a[0],lat,lon,acc,sv,utc,raw:a.join(',')};
}
function compute(entry,fix){
 const p=entry.lat*RAD,q=fix.lat*RAD,d=(fix.lat-entry.lat)*RAD,l=(fix.lon-entry.lon)*RAD;
 const a=Math.sin(d/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(l/2)**2;
 const feet=2*R*Math.asin(Math.sqrt(Math.min(1,Math.max(0,a))))*FT;
 const dl=(entry.lon-fix.lon)*RAD;
 const bearing=(Math.atan2(Math.sin(dl)*Math.cos(p),Math.cos(q)*Math.sin(p)-Math.sin(q)*Math.cos(p)*Math.cos(dl))/RAD+360)%360;
 const uncertainty=entry.acc<0||fix.acc<0?null:(entry.acc+fix.acc)*FT/1000;
 const bearingUsable=feet>=1&&uncertainty!==null&&feet>uncertainty;
 return {feet,bearing:bearingUsable?bearing:null,uncertainty};
}
function validate(p,intent,session,now=Date.now()){
 if(intent==='entry'&&session.length)throw Error('Entry is already locked. Reset session to change it.');
 if(intent==='update'&&!session.length)throw Error('Set your entry first.');
 if(session.length&&p.mode!==session[0].mode)throw Error('Live and simulated fixes cannot be mixed.');
 if(session.length&&p.utc<=session[session.length-1].utc)throw Error('Duplicate or older fix. Wait for a new surface acquisition.');
 if(p.mode==='RT1'){
  const age=now-p.utc;
  if(age< -FUTURE_TOL)throw Error('Fix is in the future. Check the phone clock.');
  if(age>(intent==='entry'?MAX_ENTRY_AGE:MAX_UPDATE_AGE))throw Error(intent==='entry'?'Entry fix is more than 2 minutes old. Wait for a fresh GPS fix.':'Fix is more than 15 minutes old. Acquire a new surface fix.');
 }
 return p;
}
function demoPacket(lat,lon,utc){return 'RTB1,'+lat.toFixed(6)+','+lon.toFixed(6)+','+new Date(utc).toISOString().slice(0,19).replace(/[-:T]/g,'')+',2500,18';}
return {parse,compute,validate,demoPacket,FT,FRESH_AGE,MAX_ENTRY_AGE,MAX_UPDATE_AGE,FUTURE_TOL};
});
