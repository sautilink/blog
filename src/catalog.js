import { rowToPost } from "./studio.js";
import { articleDate, sitemapIndex, sitemapResponse, sitemapUrlSet } from "./seo.js";
const categories=["Product Updates","Guides","Creators","Privacy","Security","Company","Press","Research","Community"];
export function catalogFilters(u){const get=k=>u.searchParams.get(k)||"",rawPage=Number(get("page")||1);return {q:get("q").trim().slice(0,200),topic:categories.includes(get("topic"))?get("topic"):"",language:["en","sw"].includes(get("lang"))?get("lang"):"",tag:get("tag").trim().toLowerCase().slice(0,32),order:get("sort")==="newest"?"newest":"relevance",mode:get("mode")==="fulltext"?"fulltext":"standard",page:Number.isSafeInteger(rawPage)&&rawPage>0?rawPage:1}}
export const categoryRoutes={news:"",updates:"Product Updates",guides:"Guides",creators:"Creators",privacy:"Privacy",security:"Security",company:"Company",press:"Press",community:"Community",research:"Research",changelog:"",stories:""};
const base=posts=>JSON.stringify(posts.map(p=>({slug:p.slug,title:p.title,description:p.desc,category:p.category,type:p.type,art:p.art,body_json:JSON.stringify({paragraphs:p.body,language:p.language||"en",tags:p.tags||[]}),published_at:p.iso?p.iso+"T00:00:00.000Z":null,updated_at:null})));
const cte="WITH bundled AS (SELECT json_extract(value,'$.slug') slug,json_extract(value,'$.title') title,json_extract(value,'$.description') description,json_extract(value,'$.category') category,json_extract(value,'$.type') type,json_extract(value,'$.art') art,json_extract(value,'$.body_json') body_json,json_extract(value,'$.published_at') published_at,json_extract(value,'$.updated_at') updated_at,1 bundled FROM json_each(?)), source AS (SELECT slug,title,description,category,type,art,body_json,published_at,updated_at,0 bundled FROM articles WHERE status='published' AND published_at IS NOT NULL AND published_at<=? AND slug NOT IN (SELECT slug FROM bundled) UNION ALL SELECT * FROM bundled), filtered AS (SELECT * FROM source WHERE (?='' OR category=?) AND (?='' OR COALESCE(json_extract(body_json,'$.language'),'en')=?) AND (?='' OR EXISTS(SELECT 1 FROM json_each(body_json,'$.tags') WHERE value=?)))";
const fields=["lower(title)","lower(COALESCE(description,''))","lower(category)","lower(COALESCE(json_extract(body_json,'$.tags'),''))","lower(COALESCE(json_extract(body_json,'$.paragraphs'),body_json))"];
const weights=[8,4,2,6,1];
export function fullTextExpression(value){return [...new Set((String(value).match(/[\p{L}\p{N}]+/gu)||[]).map(s=>s.slice(0,64)))].slice(0,20).map(s=>'"'+s+'"*').join(" AND ")}
export function catalogQuery(filters,posts,now,kind){const q=kind==="search"?filters.q.toLowerCase():"",words=[...new Set(q.split(/\s+/).filter(Boolean))].slice(0,20),params=[base(posts),now,filters.topic,filters.topic,filters.language,filters.language,filters.tag,filters.tag,JSON.stringify(words)],prefix=cte+", words AS (SELECT value AS term FROM json_each(?))",where=" WHERE NOT EXISTS(SELECT 1 FROM words WHERE NOT ("+fields.map(f=>"instr("+f+",term)>0").join(" OR ")+"))"+(kind==="changelog"?" AND published_at IS NOT NULL":kind==="guides"?" AND (category='Guides' OR type='GUIDE')":""),score="COALESCE((SELECT SUM("+fields.map((f,i)=>"(CASE WHEN instr("+f+",term)>0 THEN "+weights[i]+" ELSE 0 END)").join("+")+") FROM words),0)+(CASE WHEN ?<>'' AND instr(lower(title),?)>0 THEN 15 ELSE 0 END)";return {countSQL:prefix+" SELECT COUNT(*) AS total FROM filtered"+where,countArgs:params,pageSQL:prefix+" SELECT *, "+score+" AS score FROM filtered"+where+" ORDER BY "+(kind==="search"&&filters.order!=="newest"?"score DESC, ":"")+"published_at DESC, slug ASC LIMIT ? OFFSET ?",pageArgs:[...params,q,q]}}
export function ftsQuery(filters,initial,now){const expression=fullTextExpression(filters.q);if(!expression)return null;const params=[base(initial),now,filters.topic,filters.topic,filters.language,filters.language,filters.tag,filters.tag,expression];const prefix=cte+", matches AS (SELECT slug FROM newsroom_search WHERE newsroom_search MATCH ?)";const where=" WHERE (bundled=0 AND slug IN(SELECT slug FROM matches)) OR (bundled=1 AND NOT EXISTS(SELECT 1 FROM json_each(?) AS word WHERE NOT ("+fields.map(f=>"instr("+f+",word.value)>0").join(" OR ")+")))";const words=JSON.stringify((filters.q.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).slice(0,20));const order=filters.order==="newest"?"published_at DESC,slug ASC":"score DESC,published_at DESC,slug ASC";const title=filters.q.toLowerCase();return {countSQL:prefix+" SELECT COUNT(*) AS total FROM filtered"+where,countArgs:[...params,words],pageSQL:prefix+" SELECT *, (CASE WHEN instr(lower(title),?)>0 THEN 15 ELSE 0 END) AS score FROM filtered"+where+" ORDER BY "+order+" LIMIT ? OFFSET ?",pageArgs:[...params,title,words]}}
export async function catalogPage(db,initial,filters,kind){const now=new Date().toISOString(),effective=Object.hasOwn(categoryRoutes,kind)?{...filters,q:"",topic:kind==="guides"?"":categoryRoutes[kind],language:"",tag:""}:filters;let fallback=false;const execute=async q=>{const count=await db.prepare(q.countSQL).bind(...q.countArgs).first(),total=Number(count?.total||0),pages=Math.max(1,Math.ceil(total/24)),page=Math.min(filters.page,pages);const {results}=await db.prepare(q.pageSQL).bind(...q.pageArgs,24,(page-1)*24).all();const bySlug=new Map(initial.map(x=>[x.slug,x]));return {items:results.map(x=>x.bundled?bySlug.get(x.slug):rowToPost(x)).filter(Boolean),count:total,page,pages}};if(kind==="search"&&filters.mode==="fulltext"&&filters.q){const q=ftsQuery(effective,initial,now);if(q){try{return {...await execute(q),mode:"fulltext"}}catch(e){if(!/no such table:\s*(?:main\.)?newsroom_search/i.test(String(e?.message)))throw e;fallback=true}}}return {...await execute(catalogQuery(effective,initial,now,kind)),mode:"standard",fallback}}
export async function discoverTopics(db,initial){const now=new Date().toISOString(),{results}=await db.prepare(cte+" SELECT category,COUNT(*) AS total FROM filtered GROUP BY category ORDER BY total DESC,category ASC").bind(base(initial),now,"","","","","","").all();const {results:tags}=await db.prepare(cte+" SELECT t.value AS tag,COUNT(*) AS total FROM filtered JOIN json_each(filtered.body_json,'$.tags') t WHERE t.type='text' GROUP BY t.value ORDER BY total DESC,t.value ASC LIMIT 30").bind(base(initial),now,"","","","","","").all();return {topics:results,tags}}

const publicWhere = "status='published' AND published_at IS NOT NULL AND published_at<=?";
const sitemapWhere = publicWhere + " AND slug NOT IN (SELECT value FROM json_each(?))";
const sitemapParams = bundled => [new Date().toISOString(), JSON.stringify(bundled.map(post => post.slug))];
const SITEMAP_CHUNK = 1000;

export async function sitemapArticleTopics(db, bundled) {
  const { results } = await db.prepare(
    "SELECT DISTINCT category,type FROM articles WHERE " + sitemapWhere
  ).bind(...sitemapParams(bundled)).all();
  return results;
}

export async function sitemapCatalog(req, db, bundled) {
  const path = new URL(req.url).pathname;
  const params = sitemapParams(bundled);
  const count = await db.prepare("SELECT COUNT(*) AS total FROM articles WHERE " + sitemapWhere).bind(...params).first();
  const pages = Math.ceil(Number(count?.total || 0) / SITEMAP_CHUNK);
  if (path === "/sitemap.xml") {
    const articleMaps = Array.from({ length: pages }, (_, index) => "/sitemap-articles-" + (index + 1) + ".xml");
    return sitemapResponse(sitemapIndex(["/sitemap-pages.xml", ...articleMaps]));
  }
  const page = Number(path.match(/^\/sitemap-articles-([1-9]\d*)\.xml$/)?.[1]);
  if (!Number.isSafeInteger(page) || page < 1 || page > pages) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const { results } = await db.prepare(
    "SELECT slug,published_at,updated_at FROM articles WHERE " + sitemapWhere + " ORDER BY published_at DESC,slug ASC LIMIT ? OFFSET ?"
  ).bind(...params, SITEMAP_CHUNK, (page - 1) * SITEMAP_CHUNK).all();
  return sitemapResponse(sitemapUrlSet(results.map(article => ({
    path: "/article/" + article.slug,
    modified: articleDate(article.updated_at) || articleDate(article.published_at),
  }))));
}

export async function trendingPosts(db,initial,days=7){const now=new Date().toISOString(),start=new Date(Date.now()-(days-1)*86400000).toISOString().slice(0,10),end=now.slice(0,10);const sql=cte+", hits AS (SELECT slug,SUM(views) AS requests FROM article_daily_views WHERE day>=? AND day<=? GROUP BY slug) SELECT filtered.*,hits.requests FROM filtered JOIN hits ON hits.slug=filtered.slug WHERE hits.requests>0 ORDER BY hits.requests DESC,published_at DESC,filtered.slug ASC LIMIT 8";const {results}=await db.prepare(sql).bind(base(initial),now,"","","","","","",start,end).all();const bySlug=new Map(initial.map(x=>[x.slug,x]));return results.map(x=>x.bundled?bySlug.get(x.slug):rowToPost(x)).filter(Boolean)}
