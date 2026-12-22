import {paintBrand} from './brand.js';
// The 16 collectible editions share one pearl lavender printed-card system.
const ink='#322c42',muted='#5f5670';
function mix(hex,base='#ffffff',p=.5){const a=hex.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)),b=base.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16));return '#'+a.map((v,i)=>Math.round(v*p+b[i]*(1-p)).toString(16).padStart(2,'0')).join('')}
function gradient(g,x,y,X,Y,a,b){const grad=g.createLinearGradient(x,y,X,Y);grad.addColorStop(0,a);grad.addColorStop(1,b);return grad}
function rr(g,x,y,w,h,r,fill,stroke=null,width=1){g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
function txt(g,s,x,y,font,color=ink,align='left'){g.font=font;g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y)}
const sans='-apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", sans-serif';
const serif='"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", Georgia, serif';
function fitted(g,s,x,y,width,size,min=20,weight=700,color=ink,align='left',family=sans){let f=size;while(f>min){g.font=weight+' '+f+'px '+family;if(g.measureText(s).width<=width)break;f--}txt(g,s,x,y,weight+' '+f+'px '+family,color,align)}
function lines(g,s,w){let list=[],line='';for(const c of s){if(line&&g.measureText(line+c).width>w){list.push(line);line=''}line+=c}if(line)list.push(line);return list}
function paragraph(g,s,x,y,w,size,maxLines,weight=500,color=ink,family=sans){let font=size,list;do{g.font=weight+' '+font+'px '+family;list=lines(g,s,w);if(list.length<=maxLines)break;font--}while(font>=16);const step=Math.round(font*1.4);list.slice(0,maxLines).forEach((l,i)=>txt(g,l,x,y+i*step,weight+' '+font+'px '+family,color));return y+maxLines*step}
function rule(g,x,y,w,color){g.fillStyle=color;g.fillRect(x,y,w,1)}
export function paintResultCard(g,{theme:t,profile:p,role,axes,tags,nickname,animal,blister}){
 const accent=t.color,soft=mix(accent,'#ece7f9',.10),paper=mix(accent,'#fdfbff',.035),edge=mix(accent,'#8b79ad',.35),deep=mix(accent,'#3d3452',.32);
 g.clearRect(0,0,1200,900);g.fillStyle=gradient(g,0,0,1200,900,soft,'#e3dbf2');g.fillRect(0,0,1200,900);
 for(let i=0;i<2200;i++){const x=(i*97+17)%1200,y=(i*157+13)%900;g.fillStyle=i%3?'#66567f0c':'#fff8';g.fillRect(x,y,1+(i%3),1)}
 rr(g,20,20,1160,860,22,null,edge,2);rr(g,29,29,1142,842,18,null,'#f9f6ff',2);
 // Hang-tab packaging. Theme tint and printed rules vary with every animal.
 g.save();g.shadowColor='#33294748';g.shadowOffsetY=9;g.shadowBlur=15;
 rr(g,49,50,497,798,22,gradient(g,49,50,546,848,paper,soft),edge,2);g.restore();
 rr(g,59,60,477,778,17,null,'#ffffff',3);rr(g,65,66,465,766,13,null,edge,1);
 rr(g,243,72,109,16,8,'#b8aacd');rr(g,248,76,99,9,5,'#e3d9f2');
 paintBrand(g,297.5,129,360,69);
 rule(g,89,167,417,edge);rr(g,89,174,417,8,4,accent);
 const wx=72,wy=196,ww=451,wh=451;
 rr(g,wx,wy,ww,wh,28,gradient(g,wx,wy,wx+ww,wy+wh,'#fcfbff',soft),edge,2);
 g.save();g.beginPath();g.roundRect(wx+2,wy+2,ww-4,wh-4,27);g.clip();
 const spot=g.createRadialGradient(wx+ww*.47,wy+ww*.36,24,wx+ww*.5,wy+ww*.5,ww*.60);spot.addColorStop(0,'#ffffff');spot.addColorStop(1,soft);g.fillStyle=spot;g.fillRect(wx,wy,ww,wh);
 g.beginPath();g.ellipse(wx+ww/2,wy+ww*.89,ww*.34,ww*.045,0,0,Math.PI*2);g.fillStyle='#51426924';g.fill();
 const sz=ww*.884*t.displayScale,ab=t.alphaBounds;
 g.drawImage(animal,wx+ww/2-(ab.x+ab.width/2)/768*sz,wy+ww*.90-(ab.y+ab.height)/768*sz,sz,sz);
 g.drawImage(blister,wx,wy,ww,ww);g.restore();rr(g,wx+6,wy+6,ww-12,ww-12,22,null,'#fff9',2);
 rule(g,90,666,415,edge);
 fitted(g,t.name+'タイプ',297.5,708,440,53,30,800,ink,'center',serif);
 rr(g,142,747,311,47,23,accent,edge);fitted(g,role+'版',297.5,770,285,26,20,700,ink,'center');
 rule(g,89,816,417,edge);
 // Editorial companion to the collectible card. The actual results are kept readable.
 const x=590,w=548;
 txt(g,axes.every(a=>a.tied)?'動物性格診断（参考タイプ）':axes.some(a=>a.tied)?'動物性格診断（一部同点）':'動物性格診断',x,82,'bold 26px '+serif,muted);rule(g,x,106,w,edge);
 fitted(g,p.label,x,155,w,52,28,800,deep,'left',serif);
 paragraph(g,p.catch,x,216,w,33,2,700,ink,serif);
 paragraph(g,p.description,x,314,w,28,3,500,muted);
 rule(g,x,406,w,edge);
 txt(g,'4つの性格傾向',x,432,'bold 25px '+sans,ink);
 axes.forEach((a,i)=>{
  const y=468+i*48,negative=Math.min(100,Math.max(0,a.negativeShare)),bw=260,bx=x+144;
  txt(g,a.negative+' '+negative+'%',x,y,'600 22px '+sans,ink);txt(g,a.positiveShare+'% '+a.positive,x+w,y,'600 22px '+sans,ink,'right');
  rr(g,bx,y-5,bw,10,5,mix(accent,'#eee8fa',.30));
  if(negative>0)rr(g,bx,y-5,bw*negative/100,10,5,deep);
  g.fillStyle='#ffffff';g.fillRect(bx+bw/2-1,y-5,2,10);
 });
 rule(g,x,651,w,edge);
 let px=x,py=666;
 for(const tag of tags.slice(0,5)){
  const label='#'+tag.label;g.font='600 21px '+sans;const tw=g.measureText(label).width+28;
  if(px+tw>x+w){px=x;py+=38}if(py>742)break;
  rr(g,px,py,tw,34,16,soft,edge,.7);txt(g,label,px+14,py+17,'600 21px '+sans,ink);px+=tw+8;
 }
 if(nickname?.trim())fitted(g,nickname.trim(),x,800,w,27,18,600,muted);
 txt(g,'#ミュー診断  #アイチェ  #地下アイドル',x,830,'bold 24px '+sans,deep);
}

// Pair-share edition: two color-coded figurines, with the relationship as the main result.
export function paintPairCard(g,{left,right,leftRole,rightRole,result,animalLeft,animalRight,blister}){
 const a=left.color,b=right.color,softA=mix(a,'#eee8fa',.10),softB=mix(b,'#eee8fa',.10),edge='#9a8aaf';
 g.clearRect(0,0,1200,900);g.fillStyle=gradient(g,0,0,1200,900,softA,softB);g.fillRect(0,0,1200,900);
 for(let i=0;i<1300;i++){g.fillStyle=i%2?'#fff8':'#5547680a';g.fillRect((i*97)%1200,(i*173)%900,2,1)}
 rr(g,18,18,1164,864,23,null,edge,2);rr(g,27,27,1146,846,18,null,'#fff9',2);
 paintBrand(g,600,69,280,66);
 txt(g,'動物性格診断・ふたりの相性',600,119,'700 28px '+serif,muted,'center');
 function figure(t,role,im,x){
  const w=463,y=152,h=503,tint=mix(t.color,'#ede7f8',.10),dark=mix(t.color,'#8a78a6',.30);
  g.save();g.shadowColor='#3528473d';g.shadowBlur=12;g.shadowOffsetY=7;rr(g,x,y,w,h,20,gradient(g,x,y,x+w,y+h,'#eee8fa',tint),dark,2);g.restore();
  rr(g,x+8,y+8,w-16,h-16,14,null,'#fff9',2);rr(g,x+18,y+17,w-36,6,3,t.color);
  const wx=x+46,wy=y+35,ww=371;
  rr(g,wx,wy,ww,ww,23,gradient(g,wx,wy,wx+ww,wy+ww,'#ffffff',tint),dark,1);
  g.save();g.beginPath();g.roundRect(wx+1,wy+1,ww-2,ww-2,22);g.clip();
  const sz=ww*.884*t.displayScale,ab=t.alphaBounds;
  g.drawImage(im,wx+ww/2-(ab.x+ab.width/2)/768*sz,wy+ww*.90-(ab.y+ab.height)/768*sz,sz,sz);g.drawImage(blister,wx,wy,ww,ww);g.restore();
  fitted(g,t.name+'タイプ',x+w/2,y+438,w-36,40,25,800,ink,'center',serif);
  rr(g,x+125,y+461,w-250,30,15,t.color);fitted(g,role+'版',x+w/2,y+476,w-266,22,17,700,ink,'center');
 }
 figure(left,leftRole,animalLeft,55);figure(right,rightRole,animalRight,682);
 txt(g,'×',600,395,'bold 58px Georgia','#716287','center');
 fitted(g,result.name,600,713,1080,50,32,800,ink,'center',serif);
 g.font='600 24px '+sans;const intro=lines(g,result.intro,1040);intro.slice(0,3).forEach((line,i)=>txt(g,line,600,763+i*33,'600 24px '+sans,muted,'center'));
 txt(g,'#ミュー診断  #アイチェ  #地下アイドル',600,853,'700 24px '+sans,ink,'center');
}

// Square social edition: large character and type name, designed for feed-size reading.
// The exact type artwork is reused from the corresponding collectible.
export function paintSocialCard(g,{theme:t,profile:p,role,axes,nickname,animal}){
 const W=1200,H=1200,accent=t.color,light=mix(accent,'#f5efff',.28),edge=mix(accent,'#9585b1',.55);
 const dark=mix(accent,'#191920',.10), tint=mix(accent,'#eae4f5',.30);
 g.clearRect(0,0,W,H);
 g.fillStyle=gradient(g,0,0,W,H,'#2b2834',dark);g.fillRect(0,0,W,H);
 rr(g,23,23,1154,1154,46,null,edge,2);
 rr(g,32,32,1136,1136,38,null,'#ffffff16',1);
 paintBrand(g,208,78,286,92);
 txt(g,'動物性格診断',378,78,'600 30px '+sans,'#e5deef');
 rr(g,912,48,226,58,29,light);
 txt(g,role+'版',1025,77,'800 30px '+sans,'#32283d','center');
 g.fillStyle=edge;g.fillRect(63,122,1074,2);
 const allTied=axes.every(a=>a.tied),anyTied=axes.some(a=>a.tied);
 if(anyTied) {rr(g,83,148,allTied?170:154,39,19,'#484052');txt(g,allTied?'参考タイプ':'一部同点',allTied?168:160,168,'600 24px '+sans,'#f1e9ff','center')}
 // A genuine display-stage light and a restrained radial halo, not a busy pattern.
 rr(g,60,211,1080,692,38,gradient(g,60,211,1140,903,'#f7f4fd',tint),edge,2);
 g.save();g.beginPath();g.roundRect(62,213,1076,688,36);g.clip();
 const radial=g.createRadialGradient(600,480,50,600,520,610);radial.addColorStop(0,'#ffffff');radial.addColorStop(.55,'#f7f3fc');radial.addColorStop(1,tint);g.fillStyle=radial;g.fillRect(62,213,1076,688);
 g.beginPath();g.ellipse(600,539,370,276,0,0,Math.PI*2);g.strokeStyle=mix(accent,'#fff',.36);g.lineWidth=2;g.stroke();
 // The transparent artwork already has its own terrain, so don't duplicate it with a box.
 const ab=t.alphaBounds,s=Math.min(875/ab.width,610/ab.height),dw=ab.width*s,dh=ab.height*s;
 g.save();g.shadowColor='#30253e33';g.shadowBlur=25;g.shadowOffsetY=13;
 g.drawImage(animal,ab.x,ab.y,ab.width,ab.height,600-dw/2,855-dh,dw,dh);g.restore();
 g.restore();
 rr(g,68,219,1064,676,31,null,'#ffffffc9',2);
 // High-contrast typography intentionally sits outside the artwork.
 fitted(g,t.name+'タイプ',600,169,anyTied?680:1040,76,36,850,'#faf8ff','center');
 // Type name has a prominent center-aligned region even for the longest Japanese name.
 fitted(g,p.label,600,954,1020,48,32,800,light,'center');
 fitted(g,p.catch,600,1019,1030,36,26,600,'#faf7ff','center');
 g.fillStyle='#ffffff30';g.fillRect(75,1060,1050,1);
 if(nickname?.trim()){
  fitted(g,nickname.trim(),80,1100,520,30,21,700,'#faf7ff');
  txt(g,'#ミュー診断  #地下アイドル',1120,1100,'700 30px '+sans,light,'right');
  txt(g,'あなたは何タイプ？',1120,1143,'600 26px '+sans,'#d3cadd','right');
 }else{
  txt(g,'あなたは何タイプ？',80,1113,'700 35px '+sans,'#faf7ff');
  txt(g,'#ミュー診断  #地下アイドル',1120,1113,'700 31px '+sans,light,'right');
 }
}
