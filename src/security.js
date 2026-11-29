// Identifiers returned to clients are derived separately from stored bearer hashes.
const digest=async t=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t))),x=>x.toString(16).padStart(2,"0")).join("");
const publicId=hash=>digest("newsroom-session-id:v1:"+hash);
const editorRoles=["owner","admin","editor"];
export async function securityRoute(req,db,user,d,json){
 const path=new URL(req.url).pathname,now=new Date().toISOString();
 if(path==="/studio/api/security"&&req.method==="GET"){
  if(user.role==="owner"){const {results}=await db.prepare("SELECT a.id,a.name,a.role,COUNT(s.token_hash) AS sessions FROM staff_accounts a LEFT JOIN staff_sessions s ON s.staff_id=a.id AND s.expires_at>? WHERE a.active=1 GROUP BY a.id ORDER BY a.name LIMIT 200").bind(now).all();return json({owner:true,accounts:results,sessions:[]})}
  const current=await digest((req.headers.get("Authorization")||"").slice(7));
  const {results}=await db.prepare("SELECT token_hash,created_at,expires_at FROM staff_sessions WHERE staff_id=? AND expires_at>? ORDER BY created_at DESC LIMIT 100").bind(user.id,now).all();
  return json({owner:false,sessions:await Promise.all(results.map(async x=>({id:await publicId(x.token_hash),created_at:x.created_at,expires_at:x.expires_at,current:x.token_hash===current})))})
 }
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(path==="/studio/api/security/revoke-other"){
  if(user.role==="owner")return json({error:"Owner uses the deployment credential, not a staff session"},400);
  const current=await digest((req.headers.get("Authorization")||"").slice(7));
  const result=await db.prepare("DELETE FROM staff_sessions WHERE staff_id=? AND token_hash<>?").bind(user.id,current).run();return json({revoked:result.meta?.changes||0})
 }
 if(path==="/studio/api/security/revoke"){
  if(user.role==="owner")return json({error:"Use staff session management"},400);
  const id=d?.id;if(typeof id!=="string"||!/^[a-f0-9]{64}$/.test(id))return json({error:"Invalid session"},400);
  const current=await digest((req.headers.get("Authorization")||"").slice(7));
  const {results}=await db.prepare("SELECT token_hash FROM staff_sessions WHERE staff_id=? AND expires_at>? ORDER BY created_at DESC LIMIT 100").bind(user.id,now).all();
  for(const x of results){if(await publicId(x.token_hash)!==id)continue;if(x.token_hash===current)return json({error:"Use Sign out to close this session"},400);const result=await db.prepare("DELETE FROM staff_sessions WHERE staff_id=? AND token_hash=? AND token_hash<>?").bind(user.id,x.token_hash,current).run();return result.meta?.changes?json({ok:true}):json({error:"Session no longer active"},404)}
  return json({error:"Session no longer active"},404)
 }
 if(path==="/studio/api/security/revoke-staff"){
  if(user.role!=="owner")return json({error:"Permission denied"},403);
  const id=String(d?.id||"");if(!/^[a-f0-9-]{36}$/.test(id))return json({error:"Invalid staff ID"},400);
  const result=await db.prepare("DELETE FROM staff_sessions WHERE staff_id=?").bind(id).run();return json({revoked:result.meta?.changes||0})
 }
 return json({error:"Not found"},404)
}
export async function notifications(db,user,json){
 const now=new Date().toISOString(),soon=new Date(Date.now()+7*86400000).toISOString(),items=[];
 if(editorRoles.includes(user.role)){
  const {results}=await db.prepare("SELECT id,title,author_name,created_at FROM editorial_submissions WHERE status='pending' ORDER BY created_at DESC LIMIT 25").all();
  for(const r of results)items.push({id:"review:"+r.id,title:"Submission awaiting review",detail:r.title+" · "+r.author_name,date:r.created_at,target:"review"});
  const {results:scheduled}=await db.prepare("SELECT slug,title,published_at FROM articles WHERE status='published' AND published_at>? AND published_at<=? ORDER BY published_at LIMIT 25").bind(now,soon).all();
  for(const r of scheduled)items.push({id:"schedule:"+r.slug,title:"Upcoming publication",detail:r.title,date:r.published_at,target:"articles"})
 }
 if(user.role!=="owner"&&["admin","editor","author"].includes(user.role)){
  const {results}=await db.prepare("SELECT id,title,status,reviewed_at FROM editorial_submissions WHERE author_id=? AND status IN ('approved','rejected') ORDER BY reviewed_at DESC LIMIT 25").bind(user.id).all();
  for(const r of results)items.push({id:"decision:"+r.id,title:r.status==="approved"?"Submission approved":"Submission rejected",detail:r.title,date:r.reviewed_at,target:"review"})
 }
 if(["owner","admin","recruiter"].includes(user.role)){
  const {results}=await db.prepare("SELECT slug,title,closes_at FROM jobs WHERE status='open' AND closes_at>=? AND closes_at<=? ORDER BY closes_at LIMIT 25").bind(now.slice(0,10),soon.slice(0,10)).all();
  for(const r of results)items.push({id:"job:"+r.slug,title:"Vacancy closing soon",detail:r.title,date:r.closes_at+"T23:59:59Z",target:"jobs"})
 }
 return json({items:items.sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,75)})
}
