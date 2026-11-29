// Account deletion endpoint. Deploy with service-role secret available server-side only.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const URL=Deno.env.get("SUPABASE_URL")!; const SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type"};
Deno.serve(async(req)=>{
 if(req.method=== "OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 try{
  const auth=req.headers.get("Authorization")??""; const token=auth.replace(/^Bearer\\s+/i,""); if(!token)return json({error:"unauthorized"},401);
  const client=createClient(URL,SERVICE); const {data,error}=await client.auth.getUser(token); if(error||!data.user)return json({error:"unauthorized"},401);
  const body=await req.json(); if(body?.confirmation!=="DELETE")return json({error:"confirmation_required"},400);
  const {error:del}=await client.auth.admin.deleteUser(data.user.id,false); if(del)return json({error:del.message},500);
  return json({ok:true});
 }catch(e){return json({error:e instanceof Error?e.message:"unknown_error"},500)}
});
function json(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}})}
