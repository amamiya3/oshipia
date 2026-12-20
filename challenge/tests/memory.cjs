const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const loaded=[],draws=[],blobs=[];
class Image{set src(value){loaded.push(value);this.naturalWidth=2000;this.naturalHeight=1600;queueMicrotask(()=>this.onload())}}
const context={fillRect(){},drawImage(...args){draws.push(args)},beginPath(){},roundRect(){},fill(){},fillText(){},measureText(text){return {width:[...text].length*20}}};
const document={createElement(){return {getContext:()=>context,toBlob(cb,type){const b=new Blob(['test'],{type});blobs.push(b);cb(b)}}}};
const ctx={window:{},Image,document,URL,Blob,Set,Map,console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../memory.js'),'utf8'),ctx);
let actions=[];const client={async rpc(name,args){actions.push({name,args});return {data:'own/idol/1.jpg'}},storage:{from(bucket){assert.equal(bucket,'iche-challenge-memories');return {async upload(path,blob,opts){actions.push({path,blob,opts});return {}},async download(path){actions.push({download:path});return {data:new Blob(['private'],{type:'image/jpeg'})}},async remove(paths){actions.push({remove:paths});return {}}}}}};
(async()=>{
 const m=ctx.window.ICHE_MEMORY;await assert.rejects(()=>m.upload(client,'idol',1,{size:16*1024*1024,type:'image/jpeg'}),/image_size_invalid/);
 await m.upload(client,'idol',1,new Blob(['jpg'],{type:'image/jpeg'}));assert.equal(actions[0].name,'iche_challenge_memory_path');assert.equal(actions[1].opts.upsert,true);assert.equal(actions[1].opts.contentType,'image/jpeg');assert.equal(actions[1].blob.type,'image/jpeg');assert.equal(draws[0][3],1200);
 await m.download(client,'own/idol/1.jpg');await m.remove(client,'idol',1);assert.equal(actions.at(-1).remove[0],'own/idol/1.jpg');
 loaded.length=0;
 const card=await m.shareCard({idolName:'推し',totalDays:2,streak:2,day:2,date:'2026-12-19',prompt:'お題',answer:'答え',color:'#aa78dc',stamps:[{day:1,style:'heart',memory_path:'secret.jpg'},{day:2,style:'sparkle'},{day:3,style:'../../private.jpg'}],photo:'private-photo.jpg',memory_path:'secret.jpg'});
 assert.equal(card.type,'image/png');assert.deepEqual(loaded.sort(),['media/stamps/heart.png?v=4','media/stamps/sparkle.png?v=4']);console.log('PASS: image size/format handling, private storage API routing, share only loads approved stamp assets (mock canvas)');
})().catch(e=>{console.error(e);process.exit(1)});
