'use strict';
(()=>{
const API='https://dhoszxrynbekwpwexzpp.supabase.co',KEY='sb_publishable_fl99-oNGal6Xc7r0K_i6Cw_cdOFSKaO';
const PENDING='iche-prod-challenge-pkce-v1',SESSION='iche-prod-challenge-session-v1';
const RETURN='https://iche-jp.pages.dev/challenge/index.html';
const read=k=>{try{return JSON.parse((k===SESSION?localStorage:sessionStorage).getItem(k)||'null')}catch{return null}};
const b64=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
let refreshing=null,activeUser=null;
async function request(path,{method='GET',body,access,headers={},blob=false,timeoutMs=15000}={}){
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),timeoutMs);
 try{
 const r=await fetch(API+path,{method,signal:ctrl.signal,headers:{apikey:KEY,...(access?{Authorization:'Bearer '+access}:{}),...(body&&!(body instanceof Blob)?{'Content-Type':'application/json'}:{}),...headers},body:body==null?undefined:body instanceof Blob?body:JSON.stringify(body)});
 if(!r.ok){let error={};try{error=await r.json()}catch{}const e=Error(error.message||error.msg||error.error_description||(typeof error.error==='string'?error.error:'')||'通信エラー ('+r.status+')');e.code=error.code||error.error_code;e.status=r.status;throw e}
 if(blob)return await r.blob();if(r.status===204)return null;const t=await r.text();return t?JSON.parse(t):null;
 }finally{clearTimeout(timeout)}
}
function save(s){if(!s?.access_token||!s.refresh_token)throw Error('認証セッションが取得できません');const safe={access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+s.expires_in,user:{id:s.user?.id,is_anonymous:s.user?.is_anonymous===true}};if(!safe.user.id||!Number.isFinite(safe.expires_at))throw Error('認証セッションが取得できません');localStorage.setItem(SESSION,JSON.stringify(safe));return safe}
async function session(){const s=read(SESSION);if(!s)return null;if(s.expires_at>Date.now()/1000+60)return s;if(!refreshing){const refresh=async()=>{const latest=read(SESSION);if(!latest)return null;if(activeUser&&latest.user?.id!==activeUser)throw Error('session_changed');if(latest.expires_at>Date.now()/1000+60)return latest;try{const next=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:latest.refresh_token}});if(read(SESSION)?.refresh_token!==latest.refresh_token)throw Error('session_changed');return save({...next,user:next.user||latest.user})}catch(e){if(e.status===400||e.status===401){if(read(SESSION)?.refresh_token===latest.refresh_token)localStorage.removeItem(SESSION);return null}throw e}};refreshing=(navigator.locks?navigator.locks.request(SESSION,refresh):refresh()).finally(()=>{refreshing=null})}return refreshing}
async function access(){const s=await session();if(!s||!activeUser||s.user?.id!==activeUser)throw Error('session_changed');return s.access_token}
const result=async fn=>{try{return {data:await fn(),error:null}}catch(error){return {data:null,error}}};
const pathKey=s=>s.split('/').map(encodeURIComponent).join('/');
const client={
 auth:{
 getSession:()=>result(async()=>{const s=await session();if(s&&activeUser&&activeUser!==s.user?.id)throw Error('session_changed');if(s)activeUser=s.user?.id;return {session:s}}),
 getUser:()=>result(async()=>({user:await request('/auth/v1/user',{access:await access()})})),
 signOut:()=>result(async()=>{try{await request('/auth/v1/logout?scope=local',{method:'POST',access:await access()})}finally{if(read(SESSION)?.user?.id===activeUser)localStorage.removeItem(SESSION);activeUser=null}})
 },
 rpc:(name,body)=>result(async()=>request('/rest/v1/rpc/'+encodeURIComponent(name),{method:'POST',body,access:await access()})),
 from(table){const q=new URLSearchParams();const chain={select(s){q.set('select',s);return chain},eq(k,v){q.set(k,'eq.'+v);return chain},order(k){q.set('order',k+'.asc');return chain},limit(n){q.set('limit',n);return result(async()=>request('/rest/v1/'+encodeURIComponent(table)+'?'+q,{access:await access()}))}};return chain},
 storage:{from(bucket){const base='/storage/v1/object/'+encodeURIComponent(bucket);return {
 upload:(name,data,options)=>result(async()=>request(base+'/'+pathKey(name),{method:'POST',body:data,access:await access(),headers:{'Content-Type':options.contentType,'x-upsert':String(options.upsert),'cache-control':'max-age=0'}})),
 download:name=>result(async()=>request('/storage/v1/object/authenticated/'+encodeURIComponent(bucket)+'/'+pathKey(name),{blob:true,access:await access()})),
 remove:prefixes=>result(async()=>request(base,{method:'DELETE',body:{prefixes},access:await access()}))
 } }}
};
window.ICHE_AUTH={
 createClient:()=>client,
 async guest(){
  const existing=await session();if(existing){if(activeUser&&activeUser!==existing.user.id)throw Error('session_changed');activeUser=existing.user.id;return existing}
  const s=await request('/auth/v1/signup',{method:'POST',body:{data:{},gotrue_meta_security:{}}});
  if(!s.user?.id||s.user.is_anonymous!==true)throw Error('social_identity_mismatch');
  // Do not overwrite a session created in another tab.
  if(read(SESSION))throw Error('session_changed');
  const saved=save(s);activeUser=saved.user.id;return saved
 },
 async withdraw(){
  const id=activeUser;
  const response=await request('/functions/v1/iche-challenge-withdraw',{method:'POST',access:await access(),body:{confirmation:'退会'},timeoutMs:90000});
  if(response?.deleted!==true)throw Error('withdraw_failed');
  if(read(SESSION)?.user?.id===id)localStorage.removeItem(SESSION);
  if(activeUser===id)activeUser=null;
  sessionStorage.removeItem(PENDING);
 },
 async start(link=false){
  const verifier=b64(crypto.getRandomValues(new Uint8Array(32)));
  const challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  const existing=await session();
  if(link&&(!existing?.user?.is_anonymous||existing.user.id!==activeUser))throw Error('session_changed');
  if(!link&&existing)throw Error('session_changed');
  sessionStorage.setItem(PENDING,JSON.stringify({verifier,created:Date.now(),linkUser:link?existing.user.id:null}));
  const u=new URL(API+(link?'/auth/v1/user/identities/authorize':'/auth/v1/authorize'));
  for(const [k,v] of Object.entries({provider:'google',redirect_to:RETURN,code_challenge:challenge,code_challenge_method:'s256',prompt:'select_account'}))u.searchParams.set(k,v);
  if(link){u.searchParams.set('skip_http_redirect','true');const data=await request(u.pathname+u.search,{access:await access()});const target=new URL(data.url);if(target.protocol!=='https:'||!['accounts.google.com',new URL(API).hostname].includes(target.hostname))throw Error('social_identity_mismatch');location.assign(target.href)}else location.assign(u.href)
 },
 async finish(){
  const u=new URL(location.href),p=u.searchParams,hash=new URLSearchParams(u.hash.slice(1));
  const code=p.get('code'),failed=p.has('error')||p.has('error_code')||hash.has('error')||hash.has('error_code');
  if(!code&&!failed)return;
  const pending=read(PENDING);sessionStorage.removeItem(PENDING);
  history.replaceState(null,'',u.pathname);
  if(failed||!code){const reason=['error','error_code','error_description'].map(k=>p.get(k)||hash.get(k)||'').join(' ');throw Error(/email_exists|user_already_exists|identity_already_exists|already (?:been registered|registered|exists)/i.test(reason)?'social_email_conflict':/access_denied|cancelled|canceled/i.test(reason)?'social_cancelled':'social_provider_failed')}
  if(!pending||typeof pending.verifier!=='string'||!Number.isFinite(pending.created)||Date.now()-pending.created>900000||Date.now()<pending.created)throw Error('social_missing_flow');
  if(pending.linkUser&&read(SESSION)?.user?.id!==pending.linkUser)throw Error('session_changed');
  if(!pending.linkUser&&read(SESSION))throw Error('session_changed');
  const s=await request('/auth/v1/token?grant_type=pkce',{method:'POST',body:{auth_code:code,code_verifier:pending.verifier}});
  const user=await request('/auth/v1/user',{access:s.access_token});
  if(user.is_anonymous||!user.identities?.some(i=>i.provider==='google'))throw Error('social_identity_mismatch');
  if(pending.linkUser&&(user.id!==pending.linkUser||read(SESSION)?.user?.id!==pending.linkUser))throw Error('social_identity_mismatch');
  if(!pending.linkUser&&read(SESSION))throw Error('session_changed');
  save({...s,user});activeUser=user.id
 }
};
})();
