const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../backend.js'),'utf8');
const result=data=>({data,error:null});
const stored=new Map(),sessionStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)};
const original={id:'a',is_anonymous:true},social=(id,provider)=>({id,is_anonymous:false,identities:[{provider}]});
const profile={registered:true,points:250,max_streak:0,owned:[],frame:'none',theme:'default',cheki_frame:'none'};
const calls=[];let user=social('a','google'),targetProfile=profile,authError=null,redirect='https://dhoszxrynbekwpwexzpp.supabase.co/auth/v1/authorize';
function session(u){return u?{user:u,access_token:'mock-access',refresh_token:'mock-refresh'}:null}
function client(u,p){return {auth:{
 getSession:async()=>result({session:session(u)}),getUser:async()=>result({user:u}),
 setSession:async tokens=>{calls.push(['adopt',tokens]);return result({user})},
 signOut:async o=>{calls.push(['signout',o]);return result({})}
},rpc:async()=>result(p)}}
const temp={auth:{setSession:async t=>{calls.push(['seed',t]);return result({user:original})},linkIdentity:async p=>{calls.push(['link',p]);return result({url:redirect})},signInWithOAuth:async p=>{calls.push(['login',p]);return result({url:redirect})},exchangeCodeForSession:async c=>{calls.push(['exchange',c]);return {data:{session:session(user)},error:authError}},getUser:async()=>result({user})},rpc:async()=>result(targetProfile)};
const win={ICHE_SHOP:[],sessionStorage,location:{href:'https://iche-jp.pages.dev/challenge/'},history:{replaceState(_a,_b,url){win.location.href=url}},supabase:{createClient(_a,_b,opt){calls.push(['temp',opt]);return temp}}};
const context={window:win,URL,URLSearchParams,Date};vm.createContext(context);vm.runInContext(source.replace('const SOCIAL_PROVIDERS={x:false,google:false}','const SOCIAL_PROVIDERS={x:true,google:true}'),context);
const api=win.ICHE_BACKEND;function returnCode(){win.location.href='https://iche-jp.pages.dev/challenge/index.html?iche_oauth=1&code=mock-code'}
const count=()=>calls.filter(x=>x[0]==='adopt').length;
(async()=>{
 assert.equal(api.canRecover(original),false);assert.equal(api.canRecover(social('a','x')),true);
 let url=await api.startSocial(client(original,profile),'google','link');assert.equal(url,redirect);assert.equal(calls.find(x=>x[0]==='link')[1].options.redirectTo,'https://iche-jp.pages.dev/challenge/index.html?iche_oauth=1');assert.equal(calls.find(x=>x[0]==='temp')[1].auth.flowType,'pkce');
 returnCode();let linked=await api.finishSocial(client(original,profile));assert.equal(linked.user.id,'a');assert.equal(linked.profile.points,250);assert.equal(stored.size,0);assert(!win.location.href.includes('code='));
 await assert.rejects(api.startSocial(client(original,profile),'x','restore'),/account_changed/);
 user=social('b','x');await api.startSocial(client(original,profile),'x','link');returnCode();let n=count();await assert.rejects(api.finishSocial(client(original,profile)),/identity_mismatch/);assert.equal(count(),n);assert.equal(stored.size,0);
 await api.startSocial(client(null,null),'x','restore');returnCode();let restored=await api.finishSocial(client(null,null));assert.equal(restored.user.id,'b');
 targetProfile={registered:false};await api.startSocial(client(null,null),'x','restore');returnCode();n=count();await assert.rejects(api.finishSocial(client(null,null)),/no_profile/);assert.equal(count(),n);targetProfile=profile;
 await api.startSocial(client(null,null),'x','restore');returnCode();await assert.rejects(api.finishSocial(client(original,profile)),/account_changed/);assert.equal(stored.size,0);
 returnCode();await assert.rejects(api.finishSocial(client(null,null)),/missing_flow/);
 await api.startSocial(client(null,null),'x','restore');const pending=JSON.parse(stored.get('iche-social-pending-v1'));pending.created-=16*60*1000;stored.set('iche-social-pending-v1',JSON.stringify(pending));returnCode();await assert.rejects(api.finishSocial(client(null,null)),/missing_flow/);assert.equal(stored.size,0);
 await api.startSocial(client(null,null),'x','restore');win.location.href='https://iche-jp.pages.dev/challenge/index.html?iche_oauth=1&error=access_denied';await assert.rejects(api.finishSocial(client(null,null)),/cancelled/);
 redirect='https://evil.example/';await assert.rejects(api.startSocial(client(null,null),'x','restore'),/invalid_redirect/);assert.equal(stored.size,0);
 await assert.rejects(api.signOutRecoverable(client(original,profile)),/not_confirmed/);await api.signOutRecoverable(client(user,profile));assert.equal(calls.at(-1)[1].scope,'local');
 console.log('PASS: Google and X OAuth PKCE, callback and cancellation, original user preservation, mismatched identity and unregistered profile rejection, existing session guard, cleanup and safe signout');
})().catch(e=>{console.error(e);process.exit(1)});
