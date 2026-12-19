const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.resolve(__dirname,'..');
const nodes={};function node(id){return nodes[id]??={innerHTML:'',textContent:'',hidden:false,dataset:{},style:{setProperty(){}},handlers:{},setAttribute(){},removeAttribute(){},querySelector(){return {disabled:false}},querySelectorAll(){return []},addEventListener(n,f){this.handlers[n]=f}}}
const document={getElementById:node,documentElement:node('html'),body:node('body'),addEventListener(){},visibilityState:'visible'};
const catalog=[{id:'a',name:'推しA',color_hex:'#aa78dc'},{id:'b',name:'推しB',color_hex:'#5195cf'}];
let s={registered:false,today:'2026-12-19'},lastCall=null;
function oshi(id){return {...catalog.find(x=>x.id===id),idol_id:id,available:true,total_days:0,streak:0,is_public:false}}
const client={auth:{async getSession(){return {data:{session:{}}}}},from(){return {select(){return this},eq(){return this},order(){return this},async limit(){return {data:catalog}}}},async rpc(n,p){
lastCall={n,p};
switch(n){
case 'iche_challenge_state':return {data:s};
case 'iche_challenge_setup':s={registered:true,today:s.today,display_name:p.p_display_name,public_id:'self-id',avatar:p.p_avatar,stamp_style:p.p_stamp_style,frame:'none',cheki_frame:'none',theme:'default',points:200,owned:[],max_streak:30,streak:0,is_public:false,stamped_today:false,oshis:[oshi(p.p_idol_id)],stamps:[]};break;
case 'iche_challenge_purchase':assert.equal(p.p_category,'avatar');assert.equal(p.p_item_key,'blackcat');s.points-=150;s.owned.push({category:'avatar',item_key:'blackcat'});break;
case 'iche_challenge_equip':if(p.p_category==='avatar')s.avatar=p.p_item_key;else if(p.p_category==='frame')s.frame=p.p_item_key;else if(p.p_category==='stamp')s.stamp_style=p.p_item_key;break;
case 'iche_challenge_stamp':s.points+=10;s.stamped_today=true;s.oshis[0].total_days=1;s.stamps.push({idol_id:'a',date:s.today,day:1,style:s.stamp_style,points:10});return {data:{already_stamped:false,state:s,day:1,earned:10}};
case 'iche_challenge_save_answer':s.stamps[0].answer=p.p_answer;break;
case 'iche_challenge_fans':return {data:[{public_id:'fan-id',display_name:'テストファン',avatar:'cat',frame:'none',total_days:7,streak:3}]};
case 'iche_challenge_public_profile':return {data:{display_name:'テストファン',avatar:'cat',frame:'none',oshis:[oshi('a')]}};
case 'iche_challenge_set_visibility':if(p.p_idol_id)s.oshis[0].is_public=p.p_public;else s.is_public=p.p_public;break;
default:throw Error(n);
}return {data:s}}};
let sharedPayload=null;const memoryMock={async upload(c,id,day,file){s.stamps.find(r=>r.day===day).memory_path='private/'+id+'/'+day+'.jpg'},async remove(c,id,day){s.stamps.find(r=>r.day===day).memory_path=null},async shareCard(p){sharedPayload=p;return new Blob(['png'],{type:'image/png'})}};
const ctx={document,window:{supabase:{createClient:()=>client},ICHE_MEMORY:memoryMock,addEventListener(){},scrollTo(){},matchMedia(){return {matches:true}}},console,URL,confirm:()=>true,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dir,'prompts.json')))}),setInterval(){},setTimeout(fn){fn()},Intl,Date};
vm.createContext(ctx);for(const f of ['shop.js','backend.js','app.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx);
const pause=()=>new Promise(r=>setImmediate(r));const html=()=>node('app').innerHTML;
async function click(action,value){node('app').handlers.click({target:{closest:()=>({dataset:{action,value},disabled:false})}});await pause()}
function input(id,value){node('app').handlers.input({target:{id,value,setAttribute(){}}})}
(async()=>{
 await pause();assert(html().includes('ニックネームを設定'));assert(html().includes('以前のデータを引き継ぐ'));await click('account-restore');assert(html().includes('現在準備中'));assert(html().includes('Googleで引き継ぐ'));assert(html().includes('Xで引き継ぐ'));await click('account-back');assert(html().includes('ニックネームを設定'));input('nickname','543');await click('next');await click('avatar','cat');await click('next');await click('style','sparkle');await click('next');await click('idol','a');await click('next');assert.equal((html().match(/class="cell /g)||[]).length,100);
 await click('shop-open');assert(!html().includes('試遊用'));await click('shop-cat','avatar');await click('shop-detail','avatar-blackcat');await click('shop-buy');assert.equal(s.points,50);await click('shop-dismiss');await click('shop-close');
 await click('my-profile');assert(html().includes('着せ替え'));await click('account-open');assert(html().includes('現在準備中'));assert(html().includes('Googleと連携'));assert(html().includes('Xと連携'));await click('account-back');assert(html().includes('着せ替え'));assert(html().includes('黒猫'));await click('ward-equip','avatar-blackcat');assert.equal(s.avatar,'blackcat');await click('ward-free','bear');assert.equal(s.avatar,'bear');assert.equal(s.points,50);
 await click('ward-cat','frame');assert(html().includes('シルバークラウン'));await click('ward-equip','frame-11_crown_silver');assert.equal(s.frame,'crown_silver');await click('ward-cat','stamp');await click('ward-free','heart');assert.equal(s.stamp_style,'heart');
 await click('ward-public');await click('public-global');assert.equal(s.is_public,true);await click('public-oshi','a');assert.equal(s.oshis[0].is_public,true);await click('profile-back');await click('dashboard-back');
 await click('fans-open');assert(html().includes('テストファン'));assert(!html().includes('架空'));await click('fan-profile','fan-id');assert(html().includes('テストファン'));await click('profile-back');await click('dashboard-back');
 await click('stamp');assert(html().includes('今日のお題'));input('answer','歌声が好き');await click('finish');assert.equal(s.stamps[0].answer,'歌声が好き');assert.equal(s.points,60);
 await click('album-open');assert(html().includes('思い出アルバム'));assert(html().includes('歌声が好き'));
 await click('album-edit','1');assert(html().includes('写真を選ぶ'));node('app').handlers.change({target:{id:'memory-file',files:[{size:1}]}});await pause();assert.equal(s.stamps[0].memory_path,'private/a/1.jpg');assert(html().includes('写真を変更'));
 await click('share-open');await pause();assert(html().includes('共有画像のプレビュー'));assert.equal(sharedPayload.answer,'');assert(!JSON.stringify(sharedPayload).includes('private/'));
 node('app').handlers.change({target:{id:'share-answer',checked:true}});await pause();assert.equal(sharedPayload.answer,'歌声が好き');assert(!JSON.stringify(sharedPayload).includes('private/'));
 await click('share-back');await click('memory-remove');assert.equal(s.stamps[0].memory_path,null);await click('finish');assert(html().includes('思い出アルバム'));
 assert.equal(ctx.window.ICHE_SHOP.length,37);for(const item of ctx.window.ICHE_ALL_ITEMS)assert(fs.existsSync(path.join(dir,item.src.split('?')[0])),item.src);
 console.log('PASS: production RPC mapping, wardrobe, purchase, reward, public fans, 100 cells, stamp/answer, and asset paths (mocked API)');
})().catch(e=>{console.error(e);process.exit(1)});
