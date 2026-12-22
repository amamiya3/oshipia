// Original close-mic mechanical keycap ASMR: short stem, housing and return impacts.
let ctx, buffers, enabled=true;
try{enabled=localStorage.getItem('iche-key-sound')!=='off'}catch{}
export function soundEnabled(){return enabled}
export function setSoundEnabled(next){enabled=!!next;try{localStorage.setItem('iche-key-sound',enabled?'on':'off')}catch{}}
function makeBuffer(context,variant){
 const rate=context.sampleRate,duration=.145,b=context.createBuffer(2,Math.ceil(rate*duration),rate);
 const l=b.getChannelData(0),r=b.getChannelData(1);
 let seed=8719+variant*997;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296*2-1};
 // A little key wobble, tactile bump, bottom-out and quieter return; no pitched beep.
 const scale=.94+variant*.015;
 const events=[
  [0,.0025,.36,1900, .25], // stem moves
  [.0055,.0048,.72,2700, .34], // tactile click
  [.013,.0105,1,970, .71], // thick plastic keycap hits housing
  [.0175,.0035,.23,3500, .12], // tiny plastic rattle
  [.066+(variant%4)*.004,.0065,.71,2150, .32], // spring return
  [.072+(variant%4)*.004,.008,.48,1250, .53] // keycap top-out
 ].map(([start,decay,level,freq,body])=>({start,decay,level,freq:freq*scale,body,low:0,mid:0,prev:0,phase:rand()*Math.PI}));
 let peak=0;
 for(let i=0;i<l.length;i++){
  const t=i/rate;let left=0,right=0;
  for(const e of events){
   const dt=t-e.start;if(dt<0||dt>e.decay*8)continue;
   const raw=rand(),a=1-Math.exp(-2*Math.PI*e.freq/rate),z=1-Math.exp(-2*Math.PI*320/rate);
   e.mid+=a*(raw-e.mid);e.low+=z*(e.mid-e.low);
   const attack=Math.min(1,dt/.00045),env=attack*Math.exp(-dt/e.decay)*e.level;
   const grit=(e.mid-e.low)*.85+(raw-e.prev)*.075;e.prev=raw;
   const shell=(Math.sin(2*Math.PI*e.freq*.57*dt+e.phase)*Math.exp(-dt/.003)+
    .56*Math.sin(2*Math.PI*e.freq*1.13*dt+e.phase)*Math.exp(-dt/.0019))*.19;
   const thock=(Math.sin(2*Math.PI*(210+variant*7)*dt)*Math.exp(-dt/.0055)+e.low*.9)*e.body*.43;
   const sample=env*(grit+shell+thock);
   left+=sample*(1+(variant%3-1)*.045);right+=sample*(1-(variant%3-1)*.045);
  }
  const fade=Math.min(1,(duration-t)/.010);l[i]=left*fade;r[i]=right*fade;
  peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
 }
 // Consistent loudness across taps without clipping.
 const norm=.78/(peak||1);
 for(let i=0;i<l.length;i++){l[i]*=norm;r[i]*=norm}
 return b;
}
let previous=-1;
export function playKey(){
 if(!enabled)return;
 try{
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 if(!ctx){ctx=new AC();buffers=Array.from({length:8},(_,i)=>makeBuffer(ctx,i))}
 const play=()=>{if(!enabled||ctx.state!=='running')return;
  const node=ctx.createBufferSource(),gain=ctx.createGain();
  const next=(previous+1+Math.floor(Math.random()*(buffers.length-1)))%buffers.length;previous=next;
  node.buffer=buffers[next];gain.gain.value=.52+Math.random()*.055;
  node.connect(gain);gain.connect(ctx.destination);node.start();
  node.onended=()=>{node.disconnect();gain.disconnect()}
 };
 if(ctx.state==='running')play();else ctx.resume().then(play).catch(()=>{});
 }catch{/* Sound never interrupts a quiz. */}
}
