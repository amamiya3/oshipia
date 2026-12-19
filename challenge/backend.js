'use strict';
(() => {
 const API='https://dhoszxrynbekwpwexzpp.supabase.co';
 const KEY='sb_publishable_fl99-oNGal6Xc7r0K_i6Cw_cdOFSKaO';
 // Set an approved Turnstile site key only after configuring the provider on Supabase.
 const CAPTCHA_SITE_KEY='';
 const RECOVERY_ENABLED=false;
 const SOCIAL_PROVIDERS={x:false,google:false};
 const SOCIAL_PENDING='iche-social-pending-v1',SOCIAL_SESSION='iche-social-session-v1';
 let captchaLoader=null,widget=null,captchaGeneration=0;
 const map={frame:{'01_star':'star','02_chain':'chain','03_cool':'cool','04_pixel':'pixel','05_zipper':'zipper','06_toast':'toast','07_clear_cross':'clear_cross','08_black_flame':'black_flame','09_mono_lace':'mono_lace','10_blue_frill':'blue_frill','11_crown_silver':'crown_silver','12_crown_gold':'crown_gold','13_crown_black':'crown_black'},cheki:{'01_iche_tribal':'iche_tribal','02_blue_frill':'blue_frill','03_jirai_black_pink':'jirai_black_pink','04_skeleton':'skeleton','05_fluffy_paw':'fluffy_paw','06_rainbow_pearl':'rainbow_pearl'},theme:{korean:'korean_minimal',silent:'silent',pixel:'retro_pixel',rose:'dark_rose',night:'night_sky',none:'default'}};
 const dbKey=(type,key)=>map[type]?.[key]||key;
 const localKey=(type,key)=>Object.keys(map[type]||{}).find(k=>map[type][k]===key)||key;
 const rewardItems=[['11_crown_silver','シルバークラウン',30],['12_crown_gold','ゴールドクラウン',50],['13_crown_black','ブラッククラウン',100]].map(([key,name,streak])=>({id:'frame-'+key,type:'frame',key,name,streak,src:'media/frames/'+key+'.webp',staticSrc:'media/frames/'+key+'.png'}));
 window.ICHE_REWARDS=rewardItems;
 window.ICHE_ALL_ITEMS=[...window.ICHE_SHOP,...rewardItems];
 window.ICHE_NAME_RULES={check(value){const s=String(value??'').normalize('NFKC').trim().replace(/\s+/gu,' ');return s&&[...s].length<=24&&!/[\p{Cc}\p{Cf}]/u.test(value)?'available':'invalid_name'}};
 window.ICHE_BACKEND={
  createClient(){return window.supabase.createClient(API,KEY,{auth:{storageKey:'iche-challenge-session-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}})},
  mapItem(type,key){return localKey(type,key)},
  state(s){if(!s?.registered)return s;const owned=(s.owned||[]).map(i=>i.category+'-'+localKey(i.category,i.item_key));for(const r of rewardItems)if(s.max_streak>=r.streak)owned.push(r.id);return {...s,owned,equipped:{frame:s.frame==='none'?null:localKey('frame',s.frame),cheki:s.cheki_frame==='none'?null:localKey('cheki',s.cheki_frame),theme:s.theme==='default'?null:localKey('theme',s.theme)}}},
  async rpc(client,name,args={}){
   if(name==='buy'||name==='equip'){const item=window.ICHE_ALL_ITEMS.find(x=>x.id===args.p_item);const type=item?.type||args.p_type;const key=item?.key||args.p_item;if(!type||!key)throw Error('invalid_item');args={p_category:type,p_item_key:dbKey(type,key)};if(name==='buy')name='purchase'}
   if(name==='visibility'){name='set_visibility';args={p_public:args.p_public,p_idol_id:args.p_idol_id??null}}
   const {data,error}=await client.rpc('iche_challenge_'+name,args);if(error)throw error;
   if(['fans','public_profile'].includes(name))return data;
   return data?.state?{...data,state:this.state(data.state)}:this.state(data)
  },

  // Enable only after production SMTP, both OTP templates, CAPTCHA, and device testing are complete.
  get recoveryEnabled(){return RECOVERY_ENABLED&&!!CAPTCHA_SITE_KEY},
  async accountUser(client){const {data,error}=await client.auth.getUser();if(error)throw error;return data.user},
  isRecoverable(user){return !!(user&&!user.is_anonymous&&user.email&&user.email_confirmed_at)},
  recoveryClient(){return window.supabase.createClient(API,KEY,{auth:{storageKey:'iche-recovery-transient',persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})},
  async requestLink(client,email){
   if(!this.recoveryEnabled)throw Error('recovery_unavailable');
   const user=await this.accountUser(client);
   if(!user?.is_anonymous||user.email_confirmed_at)throw Error('recovery_already_linked');
   const profile=await this.rpc(client,'state');if(!profile?.registered)throw Error('recovery_no_profile');
   const {error}=await client.auth.updateUser({email});if(error)throw error;
   return user.id;
  },
  async requestRestore(email){
   if(!this.recoveryEnabled||!this.captchaToken)throw Error('recovery_captcha');
   const token=this.captchaToken;this.captchaToken=null;
   const temp=this.recoveryClient();
   const {error}=await temp.auth.signInWithOtp({email,options:{shouldCreateUser:false,captchaToken:token}});
   // Do not expose whether an address exists. Rate limits and connectivity failures remain actionable.
   if(error&&!(error.code==='user_not_found'||error.code==='signup_disabled'||error.code==='otp_disabled'))throw error;
  },
  async verifyRecovery(client,email,token,mode,expectedId){
   if(!this.recoveryEnabled)throw Error('recovery_unavailable');
   const existing=await client.auth.getSession();if(existing.error)throw existing.error;
   const before=existing.data.session?.user?.id||null;
   if(mode==='link'&&(!expectedId||before!==expectedId))throw Error('recovery_account_changed');
   if(mode==='restore'&&before&&(await this.rpc(client,'state'))?.registered)throw Error('recovery_account_changed');
   const temp=this.recoveryClient();
   const {data,error}=await temp.auth.verifyOtp({email,token,type:mode==='link'?'email_change':'email'});
   if(error)throw error;
   if(!data.session)throw Error('recovery_not_confirmed');
   const user=await this.accountUser(temp);
   if(!this.isRecoverable(user)||user.email.toLowerCase()!==email.toLowerCase()||(mode==='link'&&user.id!==expectedId))throw Error('recovery_not_confirmed');
   const profile=await this.rpc(temp,'state');if(!profile?.registered)throw Error('recovery_no_profile');
   const current=await client.auth.getSession();if(current.error)throw current.error;
   if((current.data.session?.user?.id||null)!==before)throw Error('recovery_account_changed');
   if(mode==='restore'&&before&&(await this.rpc(client,'state'))?.registered)throw Error('recovery_account_changed');
   const adopted=await client.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
   if(adopted.error)throw adopted.error;
   if(adopted.data.user?.id!==user.id)throw Error('recovery_account_changed');
   return {user,profile};
  },
  async signOutRecoverable(client){
   if(!this.recoveryEnabled&&!this.anySocialEnabled)throw Error('recovery_unavailable');
   const user=await this.accountUser(client);if(!this.canRecover(user))throw Error('recovery_not_confirmed');
   const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;
  },

  // Provider credentials and allowlisted redirect URLs must be configured before enabling either.
  socialEnabled(provider){return SOCIAL_PROVIDERS[provider]===true},
  get anySocialEnabled(){return this.socialEnabled('x')||this.socialEnabled('google')},
  linkedSocial(user,provider){return !!(user&&!user.is_anonymous&&['x','google'].includes(provider)&&user.identities?.some(i=>i.provider===provider))},
  canRecover(user){return !!((this.recoveryEnabled&&this.isRecoverable(user))||['x','google'].some(p=>this.socialEnabled(p)&&this.linkedSocial(user,p)))},
  socialClient(){return window.supabase.createClient(API,KEY,{auth:{storageKey:SOCIAL_SESSION,storage:window.sessionStorage,persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,flowType:'pkce'}})},
  clearSocial(){for(const k of [SOCIAL_PENDING,SOCIAL_SESSION,SOCIAL_SESSION+'-code-verifier',SOCIAL_SESSION+'-user'])window.sessionStorage.removeItem(k)},
  async startSocial(client,provider,mode){
   if(!this.socialEnabled(provider)||!['link','restore'].includes(mode))throw Error('social_unavailable');
   const current=await client.auth.getSession();if(current.error)throw current.error;
   const session=current.data.session,before=session?.user?.id||null,profile=before?await this.rpc(client,'state'):null;
   if(mode==='link'&&(!before||!profile?.registered))throw Error('recovery_no_profile');
   if(mode==='restore'&&profile?.registered)throw Error('recovery_account_changed');
   this.clearSocial();
   const temp=this.socialClient();
   try{
    if(mode==='link'){
     const original=await this.accountUser(client);if(original?.id!==before)throw Error('recovery_account_changed');
     if(this.linkedSocial(original,provider))throw Error('recovery_already_linked');
     const {error}=await temp.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token});if(error)throw error;
    }
    const callback=new URL('./index.html',window.location.href);callback.search='?iche_oauth=1';callback.hash='';
    const options={redirectTo:callback.href,skipBrowserRedirect:true,...(provider==='google'?{queryParams:{prompt:'select_account'}}:{})};
    window.sessionStorage.setItem(SOCIAL_PENDING,JSON.stringify({provider,mode,before,created:Date.now()}));
    const {data,error}=mode==='link'?await temp.auth.linkIdentity({provider,options}):await temp.auth.signInWithOAuth({provider,options});
    if(error)throw error;
    const url=new URL(data.url);
    if(url.protocol!=='https:'||![new URL(API).hostname,'accounts.google.com','x.com','twitter.com','api.x.com','api.twitter.com'].includes(url.hostname))throw Error('social_invalid_redirect');
    return url.href;
   }catch(e){this.clearSocial();throw e}
  },
  hasSocialCallback(){return !!(window.location?.href&&new URL(window.location.href).searchParams.get('iche_oauth')==='1')},
  async finishSocial(client){
   if(!this.hasSocialCallback()){try{if(window.sessionStorage?.getItem(SOCIAL_PENDING))this.clearSocial()}catch{}return null;}
   const callback=new URL(window.location.href),code=callback.searchParams.get('code'),oauthError=callback.searchParams.has('error')||callback.searchParams.has('error_code')||new URLSearchParams(callback.hash.slice(1)).has('error');
   callback.search='';callback.hash='';window.history.replaceState(null,'',callback.href);
   try{
    let pending;try{pending=JSON.parse(window.sessionStorage.getItem(SOCIAL_PENDING)||'null')}catch{throw Error('social_missing_flow')}
    if(!pending||!this.socialEnabled(pending.provider)||!['link','restore'].includes(pending.mode)||!Number.isFinite(pending.created)||Date.now()-pending.created>15*60*1000||Date.now()<pending.created)throw Error('social_missing_flow');
    if(oauthError||!code)throw Error('social_cancelled');
    const getMain=async()=>{const {data,error}=await client.auth.getSession();if(error)throw error;return data.session?.user?.id||null};
    if(await getMain()!==pending.before)throw Error('recovery_account_changed');
    if(pending.mode==='restore'&&pending.before&&(await this.rpc(client,'state'))?.registered)throw Error('recovery_account_changed');
    const temp=this.socialClient();
    const {data,error}=await temp.auth.exchangeCodeForSession(code);if(error)throw error;
    const user=await this.accountUser(temp);
    if(!data.session||!this.linkedSocial(user,pending.provider)||(pending.mode==='link'&&user.id!==pending.before))throw Error('social_identity_mismatch');
    const profile=await this.rpc(temp,'state');if(!profile?.registered)throw Error('recovery_no_profile');
    if(await getMain()!==pending.before)throw Error('recovery_account_changed');
    if(pending.mode==='restore'&&pending.before&&(await this.rpc(client,'state'))?.registered)throw Error('recovery_account_changed');
    const adopted=await client.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});if(adopted.error)throw adopted.error;
    if(adopted.data.user?.id!==user.id)throw Error('recovery_account_changed');
    return {user,profile,mode:pending.mode,provider:pending.provider};
   }finally{this.clearSocial()}
  },
  get captchaConfigured(){return !!CAPTCHA_SITE_KEY},
  async mountCaptcha(node){
   const generation=++captchaGeneration;this.captchaToken=null;
   if(widget!==null&&window.turnstile){window.turnstile.remove(widget);widget=null}
   if(!CAPTCHA_SITE_KEY){node.textContent='新規登録は認証設定の完了後に開始できます。';return}
   if(!window.turnstile){
    if(!captchaLoader)captchaLoader=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=resolve;s.onerror=()=>{captchaLoader=null;s.remove();reject(Error('captcha_load_failed'))};document.head.appendChild(s)});
    await captchaLoader;
   }
   if(!node.isConnected||generation!==captchaGeneration)return;
   widget=window.turnstile.render(node,{sitekey:CAPTCHA_SITE_KEY,callback:token=>{if(node.isConnected&&generation===captchaGeneration)this.captchaToken=token},'expired-callback':()=>{if(generation===captchaGeneration)this.captchaToken=null},'error-callback':()=>{if(generation===captchaGeneration)this.captchaToken=null}})
  },
  async signIn(client){if(!CAPTCHA_SITE_KEY||!this.captchaToken)throw Error('captcha_required');const token=this.captchaToken;this.captchaToken=null;const r=await client.auth.signInAnonymously({options:{captchaToken:token}});if(r.error)throw r.error;return r}
 };
})();
