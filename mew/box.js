import {brandReady,paintBrand} from './brand.js';
// One consistent printed box with two real hinged flaps, and the actual result package.
export async function boxScene(canvas,theme=null,animal=null,blister=null,play=false,reduced=false,onDone=()=>{}){
 await brandReady;if(!canvas.isConnected)return;
 const W=450,H=430,dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
 canvas.width=W*dpr;canvas.height=H*dpr;const g=canvas.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 const S=107,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)},out=x=>1-Math.pow(1-cl(x),3),lerp=(a,b,t)=>a+(b-a)*t;
 const palette=['#a391ce','#c5b8e5','#e9e3f6','#aab0c4','#faf8ff'];
 let bob=0;
 const p=([x,y,z])=>[225+S*(x*.91-z*.37),340+S*(-y*.98+x*.14+z*.29)+bob];
 function path(pts){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()}
 function polygon(points,color,outline='#55496e65'){path(points.map(p));g.fillStyle=color;g.fill();if(outline){g.strokeStyle=outline;g.lineWidth=1;g.stroke()}}
 function grad(x,y,X,Y,a,b){let v=g.createLinearGradient(x,y,X,Y);v.addColorStop(0,a);v.addColorStop(1,b);return v}
 function rr(x,y,w,h,r,fill,stroke=null,line=1){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke()}}
 function ellipse(x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill()}
 function text(s,x,y,size,color='#553765',font='900 sans-serif',stroke=null,sw=1){g.font=font.replace(' sans-serif',' '+size+'px sans-serif').replace(' Georgia',' '+size+'px Georgia');g.textAlign='center';g.textBaseline='middle';if(stroke){g.strokeStyle=stroke;g.lineJoin='round';g.lineWidth=sw;g.strokeText(s,x,y)}g.fillStyle=color;g.fillText(s,x,y)}
 function star(x,y,r,c,angle=0){g.save();g.translate(x,y);g.rotate(angle);g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(r*.18,-r*.18,r,0);g.quadraticCurveTo(r*.18,r*.18,0,r);g.quadraticCurveTo(-r*.18,r*.18,-r,0);g.quadraticCurveTo(-r*.18,-r*.18,0,-r);g.fillStyle=c;g.fill();g.restore()}
 function faceTransform(face,w,h){const [a,b,,d]=face.map(p);g.transform((b[0]-a[0])/w,(b[1]-a[1])/w,(d[0]-a[0])/h,(d[1]-a[1])/h,a[0],a[1]);g.beginPath();g.rect(0,0,w,h);g.clip()}
 function printFront(face){
   g.save();faceTransform(face,220,220);
   rr(0,0,220,220,0,grad(0,0,220,220,'#fdfcff','#d6cbea'));
   // Printed double rule, fine paper texture and a lavender foil-style label.
   for(let i=0;i<85;i++){const x=(i*73)%220,y=(i*37)%220;rr(x,y,1+(i%4),.45,0,'#56436f13')}
   rr(10,9,200,202,3,'#fdfaff1a','#9b8bb7',1.8);rr(15,14,190,192,2,'#ffffff00','#bcb0d1',.65);
   paintBrand(g,110,38,155,40);
   rr(36,61,148,1,0,'#a99cbe');text('ANIMAL TYPE',110,73,11,'#514568','900 sans-serif');
   text('COLLECTION',110,87,10,'#514568','900 sans-serif');
   rr(64,100,92,72,6,grad(64,100,156,172,'#a694d0','#6b598f'),'#8b79af',2);rr(69,105,82,62,3,'#ffffff00','#e5dcf7',.75);
   text('?',110,137,57,'#ffffff','900 Georgia');
   rr(35,184,150,1,0,'#b2a3c6');text('16 TYPES',110,195,11,'#514568','900 sans-serif');
   g.restore();
 }
 function printSide(face){
   g.save();faceTransform(face,100,220);
   rr(0,0,100,220,0,grad(0,0,100,220,'#b3a5d1','#786b99'));
   rr(8,10,84,200,2,'#f3efff3b','#e1d9f6',1.5);rr(12,14,76,192,2,'#ffffff00','#cdc1e6',.6);
   paintBrand(g,50,37,80,27);
   rr(20,54,60,1,0,'#e7dff7');
   text('ANIMAL',50,70,10,'#ffffff','900 sans-serif');text('TYPE',50,84,10,'#ffffff','900 sans-serif');
   text('?',50,132,53,'#ffffff','900 Georgia');text('16 TYPES',50,167,9,'#ffffff','900 sans-serif');
   for(let i=0;i<17;i++){const w=i%3===0?2.2:1;rr(28+i*2.5,182,w,13,0,'#483d60')}
   g.restore()
 }
 function packageCard(x,y,w,h,glint=0){
   g.save();g.shadowColor='#37304455';g.shadowBlur=15;g.shadowOffsetY=7;
   rr(x,y,w,h,19,grad(x,y,x+w,y+h,'#fdfcff','#ddd4f0'),'#9c8bb7',2);g.shadowBlur=0;g.shadowOffsetY=0;
   rr(x+5,y+5,w-10,h-10,15,'#fff8','#fff',2);
   rr(x+w*.40,y+7,w*.20,9,5,'#bfb3d4');paintBrand(g,x+w/2,y+30,w*.64,29);
   rr(x+11,y+45,w-22,6,3,theme.color);
   const wx=x+10,wy=y+57,ww=w-20;rr(wx,wy,ww,ww,17,grad(wx,wy,wx+ww,wy+ww,'#ffffff','#e8e2f4'));
   const sz=ww*.884*theme.displayScale,bb=theme.alphaBounds;
   g.drawImage(animal,wx+ww/2-(bb.x+bb.width/2)/768*sz,wy+ww*.90-(bb.y+bb.height)/768*sz,sz,sz);g.drawImage(blister,wx,wy,ww,ww);
   // A real reflection travels across the clear blister, clipped to its window.
   if(glint>0&&glint<1){g.save();g.beginPath();g.roundRect(wx,wy,ww,ww,17);g.clip();const gx=wx-ww*.6+ww*2.2*glint;const shine=g.createLinearGradient(gx-30,wy,gx+35,wy+ww*.25);shine.addColorStop(0,'#fff0');shine.addColorStop(.38,'#fff2');shine.addColorStop(.56,'#fff9');shine.addColorStop(.7,'#fff3');shine.addColorStop(1,'#fff0');g.fillStyle=shine;g.fillRect(wx,wy,ww,ww);g.restore()}
   rr(x+16,y+h-20,12,2,1,theme.color);rr(x+w-28,y+h-20,12,2,1,theme.color);
   text(theme.name,x+w/2,y+h-18,Math.min(15,(w-45)/(theme.name.length||1)),'#413653','900 sans-serif');g.restore();
 }
 function burst(t,originX,originY){const a=ease((t-1.05)/.38)*(1-ease((t-2.50)/.85));if(a<=0)return;g.save();g.globalAlpha=a*.65;let rad=g.createRadialGradient(originX,originY,5,originX,originY,182);rad.addColorStop(0,'#fdfaff');rad.addColorStop(.32,'#dcd0ff');rad.addColorStop(1,'#e8dfff00');ellipse(originX,originY,182,182,rad);
 for(let i=0;i<12;i++){const ang=i*Math.PI/6+t*.1,r=155+12*Math.sin(i*3);path([[originX+14*Math.cos(ang-.04),originY+14*Math.sin(ang-.04)],[originX+r*Math.cos(ang-.10),originY+r*Math.sin(ang-.10)],[originX+r*Math.cos(ang+.10),originY+r*Math.sin(ang+.10)]]);g.fillStyle=i%2?'#ded3ff90':'#f9f6ff65';g.fill()}g.restore()}
 function shimmer(t){const a=ease((t-1.12)/.36)*(1-ease((t-3.45)/.62));if(a<=0)return;g.save();
   for(let i=0;i<24;i++){const angle=i*2.399963,rad=80+(i%7)*13,u=cl((t-1.15-i*.012)/1.2),x=225+Math.cos(angle)*rad*u,y=185+Math.sin(angle)*rad*u-24*u;const flicker=.45+.55*Math.sin(t*5+i)**2;g.globalAlpha=a*flicker;star(x,y,(2+(i%4)*1.4)*flicker,i%3?'#f7f3ff':'#b7a6e7',angle*.22)}
   g.restore()
 }
 function particles(t){const u=t-1.14;if(u<0)return;for(let i=0;i<22;i++){let ang=i*2.399963,vel=56+(i%8)*15,x=225+Math.cos(ang)*vel*u,y=190+Math.sin(ang)*vel*u-88*u+46*u*u;let alpha=cl((3.8-t)/.65)*Math.min(1,u*6);g.save();g.globalAlpha=alpha;g.translate(x,y);g.rotate(ang+u*2);rr(-3,-5,6,10,1,palette[i%palette.length],'#fff9',.7);g.restore()}}
 function frame(t){
   g.clearRect(0,0,W,H);const lift=ease((t-.12)/.42),land=ease((t-.54)/.34),peel=ease((t-.55)/.48),opening=out((t-1.05)/.58),ang=opening*Math.PI*.83,rise=out((t-1.36)/.98),exit=ease((t-2.34)/.62),finish=ease((t-2.85)/.65);
   bob=-37*lift*(1-land)+4*Math.sin((t-.85)*16)*(1-ease((t-.85)/.3))*(t>.85&&t<1.15?1:0);
   const moveDown=exit*300;bob+=moveDown;
   const boxAlpha=1-ease((exit-.78)/.22);
   const front=[[-1,2,1],[1,2,1],[1,0,1],[-1,0,1]],side=[[1,2,1],[1,2,-1],[1,0,-1],[1,0,1]],back=[[-1,2,-1],[1,2,-1],[1,0,-1],[-1,0,-1]],left=[[-1,2,-1],[-1,2,1],[-1,0,1],[-1,0,-1]];
   const shadow=1-.35*lift*(1-land);g.save();g.globalAlpha=boxAlpha;g.filter='blur(8px)';ellipse(222,390,118*shadow,14*shadow,'#0c091b55');g.restore();
   burst(t,225,185);shimmer(t);g.save();
   const shake=(t>0&&t<1.05?Math.sin(t*26)*.025*Math.sin(Math.PI*cl(t/1.05)):0);g.translate(225,245);g.rotate(shake);g.translate(-225,-245);g.globalAlpha=boxAlpha;
   if(opening>0.001){
     polygon(back,'#716284');polygon(left,'#ab9bc5');polygon([[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1]],'#a295b8');
     polygon([[-1,2,-1],[1,2,-1],[1,2+Math.sin(ang),-1+Math.cos(ang)],[-1,2+Math.sin(ang),-1+Math.cos(ang)]],grad(70,30,360,240,'#f0eafa','#ad9fc9'));
     if(theme&&animal&&blister){
       // Draw the collectible between the rear and front walls. Clip all of it
       // to the moving opening so neither the bottom nor shadow can leak out.
       const [rimL,rimR]=front.map(p),rimBackR=p([1,2,-1]);
       g.save();g.globalAlpha=1;
       path([[-20,-20],[W+20,-20],[W+20,rimBackR[1]],rimBackR,rimR,rimL,[-20,rimL[1]]]);
       g.clip();
       const ww=lerp(148+rise*46,270,exit),hh=ww+70;
       const xx=225-ww/2,yy=lerp(lerp(235,36,rise),39,exit)-Math.sin(Math.PI*finish)*4;
       const turn=Math.sin(Math.PI*exit)*-.035;
       g.translate(225,yy+hh/2);g.rotate(turn);g.translate(-225,-yy-hh/2);
       packageCard(xx,yy,ww,hh,cl((t-2.95)/.75));g.restore();
     }
   }
   printSide(side);polygon(side,'#48395e0b');printFront(front);polygon(front,'#ffffff08');
   polygon([[-1,2,1],[1,2,1],[1,2+Math.sin(ang),1-Math.cos(ang)],[-1,2+Math.sin(ang),1-Math.cos(ang)]],grad(100,50,340,180,'#faf8ff','#cfc3e8'));
   if(opening<.001){
     polygon([[-1,2,-1],[1,2,-1],[1,2,0],[-1,2,0]],'#e4dcf2');
     // The identical printed seal crosses the lid and wraps down the front.
     g.save();g.globalAlpha*=1-peel;polygon([[-.23,2.01,-1],[.23,2.01,-1],[.23,2.01,1],[-.23,2.01,1]],'#8f7bbf');polygon([[-.23,2,1.005],[.23,2,1.005],[.23,1.89,1.005],[-.23,1.89,1.005]],'#8f7bbf');
     const center=p([0,1.95,1.012]);ellipse(center[0],center[1],3,3,'#f2ecff');g.restore()
   }
   if(peel>0&&peel<.999){const q=p([0,2,.75]);g.save();g.globalAlpha*=1-peel*.5;g.lineWidth=20;g.lineCap='round';g.strokeStyle='#8f7bbf';g.beginPath();g.moveTo(q[0],q[1]);g.bezierCurveTo(q[0]+10,q[1]-40*peel,q[0]+55*peel,q[1]-60*peel,q[0]+90*peel,q[1]-24*peel);g.stroke();g.restore()}
   g.restore();
   if(finish>0&&theme&&animal&&blister){const ww=lerp(194,270,exit),hh=ww+70,xx=225-ww/2,yy=lerp(36,39,exit)-Math.sin(Math.PI*finish)*4;
     g.save();g.globalAlpha=Math.sin(finish*Math.PI)*.85;star(xx+ww-11,yy+21,12,'#f7f0ff');star(xx+6,yy+hh-28,7,'#e5dbff');g.restore()}
   particles(t);
 }
 if(!play){frame(0);return}if(reduced){frame(4.15);onDone();return}
 let start=performance.now();function step(now){const t=Math.min(4.15,(now-start)/1000);frame(t);if(t<4.15&&canvas.isConnected)requestAnimationFrame(step);else if(canvas.isConnected)onDone()}requestAnimationFrame(step)
}
