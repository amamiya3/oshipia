import {createClient} from "npm:@supabase/supabase-js@2.49.4";
const db=createClient(Deno.env.get("SUPABASE_URL"),Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false,autoRefreshToken:false}});
const allowed=new Set(["https://iche-jp.pages.dev","https://amamiya3.github.io","https://iche-100day-test.totalvine5.chatgpt.site"]);
const known=new Set(["withdraw_admin_protected","withdraw_other_data","withdraw_missing","withdraw_photo_pending","withdraw_not_prepared"]);
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const cors={"Access-Control-Allow-Origin":allowed.has(origin)?origin:"https://iche-jp.pages.dev","Vary":"Origin","Access-Control-Allow-Headers":"apikey, authorization, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
 const out=(status,data)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return out(405,{error:"withdraw_invalid"});
 if(origin&&!allowed.has(origin))return out(403,{error:"withdraw_invalid"});
 try{
  const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if(!token)return out(401,{error:"withdraw_auth"});
  const {data:{user},error:authError}=await db.auth.getUser(token);
  if(authError||!user||!user.id)return out(401,{error:"withdraw_auth"});
  const raw=await req.text();
  if(raw.length>256)return out(400,{error:"withdraw_invalid"});
  let body;try{body=JSON.parse(raw)}catch{return out(400,{error:"withdraw_invalid"})}
  if(!body||Object.keys(body).length!==1||body.confirmation!=="退会")return out(400,{error:"withdraw_invalid"});
  const id=user.id;
  const first=await db.rpc("iche_challenge_withdraw",{p_user_id:id,p_phase:"prepare"});
  if(first.error)return out(409,{error:known.has(first.error.message)?first.error.message:"withdraw_failed"});
  const paths=first.data?.paths;
  if(!Array.isArray(paths)||paths.some(p=>typeof p!=="string"||!p.startsWith(id+"/")))return out(503,{error:"withdraw_photo_pending"});
  for(let i=0;i<paths.length;i+=50){
   const {error}=await db.storage.from("iche-challenge-memories").remove(paths.slice(i,i+50));
   if(error)return out(503,{error:"withdraw_photo_pending"});
  }
  const last=await db.rpc("iche_challenge_withdraw",{p_user_id:id,p_phase:"finish"});
  if(last.error)return out(409,{error:known.has(last.error.message)?last.error.message:"withdraw_failed"});
  if(last.data?.deleted!==true)return out(503,{error:"withdraw_failed"});
  return out(200,{deleted:true});
 }catch{return out(503,{error:"withdraw_failed"})}
});