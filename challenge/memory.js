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
  const c=makeCanvas(1200,1200),x=c.getContext('2d');
  const hue=/^#[0-9a-f]{6}$/i.test(color||'')?color:'#a18ac6';
  const rgb=hue.slice(1).match(/../g).map(v=>parseInt(v,16));
  const tone=(base,p)=>'#'+rgb.map((v,i)=>Math.round(v*p+base[i]*(1-p)).toString(16).padStart(2,'0')).join('');
  const light=tone([255,255,255],.12),soft=tone([255,255,255],.24),ink=tone([35,28,47],.30);
  const font=' "Hiragino Sans", "Noto Sans CJK JP", "Yu Gothic", sans-serif';
  const text=(v,a,b,size,weight=500,color='#322b3b')=>{x.font=weight+' '+size+'px'+font;x.fillStyle=color;x.fillText(v,a,b)};
  const wrap=(v,a,b,width,size,lineHeight,max,weight=500,color='#322b3b')=>{x.font=weight+' '+size+'px'+font;x.fillStyle=color;lines(x,v,width,max).forEach((t,i)=>x.fillText(t,a,b+i*lineHeight))};
  // Square card: large day and text first, compact progress calendar second.
  x.fillStyle=light;x.fillRect(0,0,1200,1200);
  x.fillStyle='#fff';rounded(x,26,26,1148,1148,40);
  x.fillStyle=light;rounded(x,48,48,1104,260,32);
  x.fillStyle=soft;rounded(x,61,61,10,234,5);
  text('iCHÉ.',92,104,34,800,ink);
  text('100日推しチャレンジ',222,101,25,600,ink);
  x.textAlign='right';text(clean(date),1107,101,24,500,ink);x.textAlign='start';
  wrap(clean(idolName)+'との100日',92,163,1015,37,43,1,700);
  const dayText=String(Math.max(0,day||0)).padStart(2,'0');
  text('DAY',92,269,55,700,ink);
  text(dayText,245,279,104,800,ink);
  x.textAlign='right';text('連続 '+(streak||0)+' 日',1107,260,30,600,ink);x.textAlign='start';

  x.fillStyle='#f6f4f8';rounded(x,48,326,1104,190,24);
  x.fillStyle=ink;rounded(x,72,348,54,43,12);
  x.textAlign='center';text('Q',99,381,29,800,'#fff');x.textAlign='start';
  text('今日のお題',142,381,28,700,ink);
  wrap(prompt||'今日も応援おつかれさま！',75,433,1046,44,49,2,700);
  x.fillStyle=light;rounded(x,48,532,1104,256,24);
  x.fillStyle=ink;rounded(x,72,554,54,43,12);
  x.textAlign='center';text('A',99,587,29,800,'#fff');x.textAlign='start';
  text('回答',142,587,28,700,ink);
  if(clean(answer)){wrap(answer,75,638,1046,40,44,4,500)}
  else{text('回答は画像に含めていません',75,650,30,500,'#746a80')}

  text('100日スタンプカレンダー',68,834,29,700,ink);
  x.textAlign='right';text((totalDays||0)+' / 100 日',1131,834,30,700,ink);x.textAlign='start';
  const records=new Map((stamps||[]).filter(s=>Number.isInteger(s.day)&&s.day>=1&&s.day<=100&&STYLES.has(s.style)).map(s=>[s.day,s.style]));
  const images=new Map();await Promise.all([...new Set(records.values())].map(async style=>{try{images.set(style,await loadImage('media/stamps/'+style+'.png?v=4'))}catch{images.set(style,null)}}));
  const left=70,top=858,sz=47,gap=6;
  for(let n=1;n<=100;n++){
   const a=left+(n-1)%20*(sz+gap),b=top+Math.floor((n-1)/20)*(sz+gap);
   x.fillStyle=records.has(n)?soft:'#f3f0f7';rounded(x,a,b,sz,sz,9);
   if(n===day){x.strokeStyle=ink;x.lineWidth=2;x.stroke()}
   if(records.has(n)){const img=images.get(records.get(n));if(img)x.drawImage(img,a+2,b+2,sz-4,sz-4);else{x.textAlign='center';text('✓',a+sz/2,b+33,30,800,ink);x.textAlign='start'}}
   else{x.textAlign='center';text(String(n),a+sz/2,b+30,19,500,'#80748e');x.textAlign='start'}
  }
  text('まだ知らないキミに。 iCHÉ.',70,1149,23,500,ink);
  x.textAlign='right';text('iche-jp.pages.dev',1130,1149,22,500,ink);x.textAlign='start';
  return toBlob(c,'image/png');
 }
 window.ICHE_MEMORY={upload,download,remove,shareCard};
})();
