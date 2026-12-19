const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../live.html','utf8');const a=html.indexOf('let challengeAdminData=');const b=html.indexOf('let idolAdminQuery=',a);
const calls=[], els={challengeUserSearch:{value:'foo'},challengeUserFilter:{value:'all'}};
let renders=0;
const c=vm.createContext({admin:true,epoch:0,tab:6,render(){renders++},$:x=>els[x],esc:x=>String(x??'').replaceAll('<','&lt;').replaceAll('>','&gt;'),metric:(k,v)=>k+':'+v,window:{confirm:()=>true},isAdmin:async()=>true,api:async(path,method,body)=>{calls.push({path,method,body});return path.endsWith('admin_users')?{registered:1,active_today:1,hidden:0,total:1,users:[{public_id:'abc',display_name:'<img>',points:10,oshi_count:1,owned_count:0,total_days:1,max_streak:1,is_public:true,admin_hidden:false}]}:true}});
vm.runInContext(html.slice(a,b),c);
(async()=>{await vm.runInContext('loadChallengeUsers()',c);let ui=vm.runInContext('challengeUsersPanel()',c);assert(ui.includes('&lt;img&gt;'));assert(!ui.includes('<img>'));assert(ui.includes('公開を停止'));assert(ui.includes('10 pt'));await vm.runInContext('challengeSetHidden(0)',c);assert(calls.some(x=>x.path.endsWith('admin_set_hidden')&&x.body.p_hidden===true));assert(renders>0);console.log('PASS: safe user listing, moderation call, reloading data')})().catch(e=>{console.error(e);process.exit(1)});
