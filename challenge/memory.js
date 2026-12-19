'use strict';
(() => {
 const BUCKET='iche-challenge-memories', MAX_BYTES=512*1024;
 const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const toBlob=(canvas,kind,quality)=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('image_encode_failed')),kind,quality));
 const loadImage=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('image_decode_failed'));img.src=src});
 async function jpeg(file){
  if(!file||!file.size||file.size>15*1024*1024)throw Error('image_size_invalid');
  if(file.type&&!/^image\//i.test(file.type))throw Error('image_format_invalid');
  const url=URL.createObjectURL(file);let img;try{img=await loadImage(url)}finally{URL.revokeObjectURL(url)}
  const sw=img.naturalWidth,sh=img.naturalHeight;if(!sw||!sh||sw*sh>40000000)throw Error('image_size_invalid');
  let scale=Math.min(1,1200/Math.max(sw,sh));
  for(let i=0;i<5;i++){
   const c=makeCanvas(Math.max(1,Math.round(sw*scale)),Math.max(1,Math.round(sh*scale))),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
   for(const q of [.84,.72,.60,.48]){const b=await toBlob(c,'image/jpeg',q);if(b.size<=MAX_BYTES)return b}
   scale*=.78;
  }
  throw Error('image_size_invalid');
 }
 async function memoryPath(client,id,day){const {data,error}=await client.rpc('iche_challenge_memory_path',{p_idol_id:id,p_day:day});if(error)throw error;if(!data)throw Error('stamp_not_found');return data}
 async function upload(client,id,day,file){const blob=await jpeg(file),path=await memoryPath(client,id,day);const {error}=await client.storage.from(BUCKET).upload(path,blob,{upsert:true,contentType:'image/jpeg',cacheControl:'0'});if(error)throw error;return path}
 async function download(client,path){const {data,error}=await client.storage.from(BUCKET).download(path);if(error)throw error;return data}
 async function remove(client,id,day){const path=await memoryPath(client,id,day);const {error}=await client.storage.from(BUCKET).remove([path]);if(error)throw error}
 // Share rendering receives only the explicit text/calendar fields below. Never accepts a memory path, photo, or avatar.
 const clean=s=>String(s??'').replace(/[\u0000-\u001F\u007F]/g,' ').trim();
 const rounded=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r);x.fill()};
 function lines(x,value,width,max){const result=[];let line='';const chars=[...clean(value)];let truncated=false;for(let i=0;i<chars.length;i++){const proposed=line+chars[i];if(x.measureText(proposed).width>width&&line){result.push(line);line=chars[i];if(result.length===max){truncated=true;break}}else line=proposed}if(result.length<max&&line)result.push(line);if(truncated&&result.length){let last=result[max-1];while(last.length&&x.measureText(last+'…').width>width)last=[...last].slice(0,-1).join('');result[max-1]=last+'…'}return result}
 const STYLES=new Set(['paw','check','sparkle','heart','crown','mooncloud','diamond','ghost','saturn','lightning','music','star','gamepad','cross','wings']);
 async function shareCard({idolName,totalDays,streak,stamps,day,prompt,answer,color,date}){
  const c=makeCanvas(1200,800),x=c.getContext('2d');const hue=/^#[0-9a-f]{6}$/i.test(color||'')?color:'#a18ac6';
  x.fillStyle='#f9f7fc';x.fillRect(0,0,1200,800);x.fillStyle=hue+'25';rounded(x,24,24,1152,752,34);x.fillStyle='#fff';rounded(x,42,42,1116,716,28);
  x.fillStyle='#514663';x.font='bold 36px sans-serif';x.fillText('iCHÉ.  100日推しチャレンジ',75,94);
  x.fillStyle='#756980';x.font='22px sans-serif';x.fillText(clean(date),76,135);
  x.fillStyle='#322b3b';x.font='bold 36px sans-serif';lines(x,clean(idolName)+'との100日',430,2).forEach((t,i)=>x.fillText(t,75,200+i*45));
  x.fillStyle=hue;x.font='bold 94px sans-serif';x.fillText(String(Math.max(0,totalDays||0)),72,332);
  x.fillStyle='#6e6279';x.font='bold 26px sans-serif';x.fillText('/ 100 日',75,378);
  x.fillStyle='#322b3b';x.font='bold 28px sans-serif';x.fillText('連続 '+(streak||0)+'日',76,426);
  const records=new Map(stamps.filter(s=>Number.isInteger(s.day)&&s.day>=1&&s.day<=100&&STYLES.has(s.style)).map(s=>[s.day,s.style]));
  const images=new Map();await Promise.all([...new Set(records.values())].map(async style=>{try{images.set(style,await loadImage('media/stamps/'+style+'.png?v=4'))}catch{images.set(style,null)}}));
  const left=566,top=142,sz=45,gap=6;for(let n=1;n<=100;n++){const a=left+(n-1)%10*(sz+gap),b=top+Math.floor((n-1)/10)*(sz+gap);x.fillStyle=records.has(n)?hue+'24':'#f3f0f7';rounded(x,a,b,sz,sz,10);if(records.has(n)){const img=images.get(records.get(n));if(img)x.drawImage(img,a+1,b+1,sz-2,sz-2);else{x.fillStyle=hue;x.font='bold 27px sans-serif';x.fillText('✓',a+10,b+31)}}else{x.fillStyle='#80748e';x.font='15px sans-serif';x.textAlign='center';x.fillText(String(n),a+sz/2,b+28);x.textAlign='start'}}
  x.fillStyle='#f4f1f8';rounded(x,66,470,460,232,22);x.fillStyle='#6c5b87';x.font='bold 25px sans-serif';x.fillText('DAY '+String(day).padStart(2,'0')+' のお題',86,510);
  x.fillStyle='#322b3b';x.font='bold 24px sans-serif';lines(x,prompt||'今日も応援おつかれさま！',420,3).forEach((t,i)=>x.fillText(t,86,544+i*28));
  if(answer){x.fillStyle='#6a5d77';x.font='21px sans-serif';lines(x,answer,420,3).forEach((t,i)=>x.fillText(t,86,635+i*26))}
  x.fillStyle='#756980';x.font='18px sans-serif';x.fillText('まだ知らないキミに。 iCHÉ.',75,738);
  return toBlob(c,'image/png');
 }
 window.ICHE_MEMORY={upload,download,remove,shareCard};
})();
