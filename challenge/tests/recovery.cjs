const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require('node:path').join(__dirname,'../backend.js'),'utf8');
const permanent={id:'a',email:'fan@example.com',is_anonymous:false,email_confirmed_at:'2026-12-19T01:00:00Z'};
const anon={id:'a',is_anonymous:true};
const saved={registered:true,points:100,max_streak:0,owned:[],frame:'none',theme:'default',cheki_frame:'none'};
const calls=[];let nextUser=permanent,nextProfile=saved,nextError=null,otpSession=true;
const result=data=>({data,error:null});
function mock(user,profile){return {auth:{
 getUser:async()=>result({user}),getSession:async()=>result({session:user?{user}:null}),
 updateUser:async arg=>{calls.push(['updateUser',arg]);return result({user})},
 signInWithOtp:async arg=>{calls.push(['otp',arg]);return {data:null,error:nextError}},
 verifyOtp:async arg=>{calls.push(['verify',arg]);return result({session:otpSession?{access_token:'test-access',refresh_token:'test-refresh'}:null})},
 setSession:async arg=>{calls.push(['adopt',arg]);return result({user:nextUser})},
 signOut:async arg=>{calls.push(['signout',arg]);return {error:null}}
 },rpc:async()=>result(profile)}}
function getBackend(enable){const w={ICHE_SHOP:[],supabase:{createClient:(_a,_b,opt)=>{calls.push(['client',opt]);return mock(nextUser,nextProfile)}}};vm.runInNewContext(enable?src.replace("const CAPTCHA_SITE_KEY=''","const CAPTCHA_SITE_KEY='mock'").replace('const RECOVERY_ENABLED=false','const RECOVERY_ENABLED=true'):src,{window:w});return w.ICHE_BACKEND}
(async()=>{
 const disabled=getBackend(false);assert.equal(disabled.recoveryEnabled,false);await assert.rejects(disabled.requestLink(mock(anon,saved),permanent.email),/recovery_unavailable/);
 const api=getBackend(true);
 assert.equal(await api.requestLink(mock(anon,saved),permanent.email),'a');
 assert.equal(calls.find(x=>x[0]==='updateUser')[1].email,permanent.email);
 await assert.rejects(api.requestLink(mock(permanent,saved),permanent.email),/already_linked/);
 await assert.rejects(api.requestRestore(permanent.email),/captcha/);
 api.captchaToken='mock-captcha';await api.requestRestore(permanent.email);
 const otp=calls.find(x=>x[0]==='otp')[1];assert.equal(otp.options.shouldCreateUser,false);assert.equal(otp.options.captchaToken,'mock-captcha');assert.equal(api.captchaToken,null);
 const restored=await api.verifyRecovery(mock(null,null),permanent.email,'123456','restore',null);assert.equal(restored.profile.points,100);
 assert.equal(calls.find(x=>x[0]==='verify')[1].type,'email');
 const count=()=>calls.filter(x=>x[0]==='adopt').length;let n=count();
 await assert.rejects(api.verifyRecovery(mock(anon,saved),permanent.email,'123456','restore',null),/account_changed/);assert.equal(count(),n);
 nextUser={...permanent,id:'b'};await assert.rejects(api.verifyRecovery(mock(anon,saved),permanent.email,'123456','link','a'),/not_confirmed/);assert.equal(count(),n);
 nextUser=permanent;nextProfile={registered:false};await assert.rejects(api.verifyRecovery(mock(null,null),permanent.email,'123456','restore',null),/no_profile/);assert.equal(count(),n);
 nextProfile=saved;otpSession=false;await assert.rejects(api.verifyRecovery(mock(null,null),permanent.email,'123456','restore',null),/not_confirmed/);
 otpSession=true;const linked=await api.verifyRecovery(mock(anon,saved),permanent.email,'123456','link','a');assert.equal(linked.user.id,'a');assert.equal(calls.filter(x=>x[0]==='verify').at(-1)[1].type,'email_change');
 await assert.rejects(api.signOutRecoverable(mock(anon,saved)),/not_confirmed/);await api.signOutRecoverable(mock(permanent,saved));assert.equal(calls.at(-1)[1].scope,'local');
 assert(calls.filter(x=>x[0]==='client').every(x=>x[1].auth.persistSession===false));
 console.log('PASS: feature gate, email link, captcha, no signup, account preservation, wrong identity rejection, missing profile rejection, safe logout');
})().catch(e=>{console.error(e);process.exit(1)});
