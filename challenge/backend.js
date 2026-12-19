'use strict';
(() => {
 const API='https://dhoszxrynbekwpwexzpp.supabase.co';
 const KEY='sb_publishable_fl99-oNGal6Xc7r0K_i6Cw_cdOFSKaO';
 // Set an approved Turnstile site key only after configuring the provider on Supabase.
 const CAPTCHA_SITE_KEY='';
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
