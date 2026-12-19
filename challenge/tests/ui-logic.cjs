const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const nodes={}, handlers={};
function node(id){return nodes[id]??=( {innerHTML:'',textContent:'',hidden:false,style:{setProperty(){}},setAttribute(){},removeAttribute(){},querySelector(){return {disabled:false}},querySelectorAll(){return []},addEventListener(n,f){handlers[n]=f}} )}
const document={getElementById:node,documentElement:node('html'),addEventListener(){},visibilityState:'visible'};
let session=false,s={registered:false,today:'2026-12-18'},catalog=[{id:'a',name:'推しA',color_hex:'#aa78dc'},{id:'b',name:'推しB',color_hex:'#5195cf'},{id:'c',name:'推しC',color_hex:'#e778a0'},{id:'d',name:'推しD',color_hex:'#e6bd4c'}];
function oshi(id){return {...catalog.find(x=>x.id===id),idol_id:id,available:true,total_days:0,streak:0}}
const client={auth:{async getSession(){return {data:{session:session?{}:null}}},async signInAnonymously(){session=true;return {data:{session:{}}}}},from(){return {select(){return this},eq(){return this},order(){return this},async limit(){return {data:catalog}}}},async rpc(n,p){switch(n){
case 'iche_challenge_state':return {data:s};
case 'iche_challenge_setup':s={registered:true,today:s.today,points:0,streak:0,stamped_today:false,stamp_style:p.p_stamp_style,oshis:[oshi(p.p_idol_id)],stamps:[]};break;
case 'iche_challenge_add_oshi':s.oshis.push(oshi(p.p_idol_id));break;
case 'iche_challenge_stamp':if(s.stamped_today)return {data:{already_stamped:true,state:s}};let o=s.oshis.find(o=>o.idol_id===p.p_idol_id);s.points+=10;s.stamped_today=true;s.streak=1;o.total_days=1;o.streak=1;s.stamps.push({idol_id:o.idol_id,date:s.today,day:1,style:s.stamp_style,points:10});return {data:{already_stamped:false,day:1,earned:10,state:s}};
case 'iche_challenge_save_answer':s.stamps[0].answer=p.p_answer;break;
default:throw Error(n);
}return {data:s}}};
const ctx={document,window:{supabase:{createClient:()=>client},addEventListener(){}},console,URL,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('challenge/prompts.json'))}),setInterval(){},Intl,Date};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('challenge/assets.js','utf8'),ctx);vm.runInContext(fs.readFileSync('challenge/app.js','utf8'),ctx);
const pause=()=>new Promise(r=>setImmediate(r));
const html=()=>node('app').innerHTML;
async function click(action,value){handlers.click({target:{closest:()=>({dataset:{action,value},disabled:false})}});await pause()}
function input(id,value){handlers.input({target:{id,value}})}
(async()=>{await pause();assert(html().includes('ニックネームを設定'));input('nickname','543');await click('next');assert(html().includes('アイコンを選ぶ'));await click('avatar','cat');await click('next');assert(html().includes('スタンプを選ぶ'));await click('style','sparkle');await click('next');await click('idol','a');await click('next');assert.equal((html().match(/class="cell /g)||[]).length,100);await click('stamp');assert(html().includes('ほかの推しに押せません'));await click('stamp-confirm');assert(html().includes('推しを好きになったきっかけは？'));input('answer','歌声が好き');await click('finish');assert(html().includes('本日のスタンプは完了しました'));assert.equal(s.points,10);assert.equal(s.stamps[0].answer,'歌声が好き');await click('open-answer');assert(html().includes('歌声が好き'));await click('finish');for(const id of ['b','c']){await click('add');await click('idol',id);await click('add-confirm');assert(html().includes('data-action="stamp" disabled'))}assert(!html().includes('data-action="add"'));assert.equal(s.oshis.length,3);console.log('PASS: mocked DOM/client setup, 100 cells, answer, daily lock and 3 slots; no live data written')})().catch(e=>{console.error(e);process.exit(1)});
