import {XMLParser,XMLValidator} from 'fast-xml-parser';
import {createHash} from 'node:crypto';
export const HOURS=2;
export const sources=[
 {id:'tc-saas',name:'TechCrunch SaaS',url:'https://techcrunch.com/tag/saas/feed/',topic:'SaaS'},
 {id:'tc-enterprise',name:'TechCrunch Enterprise',url:'https://techcrunch.com/category/enterprise/feed/',topic:'Enterprise'},
 {id:'saastr',name:'SaaStr',url:'https://www.saastr.com/feed/',topic:'SaaS'},
 {id:'infoq',name:'InfoQ Development',url:'https://feed.infoq.com/development/',topic:'Software'},
 {id:'ms365',name:'Microsoft 365 Blog',url:'https://www.microsoft.com/en-us/microsoft-365/blog/feed/',topic:'Enterprise'},
 {id:'verge',name:'The Verge',url:'https://www.theverge.com/rss/index.xml',topic:'Software'}
];
const parser=new XMLParser({ignoreAttributes:false,attributeNamePrefix:'@_',removeNSPrefix:true,processEntities:true});
const list=x=>x==null?[]:Array.isArray(x)?x:[x];
const str=x=>typeof x==='string'?x:typeof x==='number'?String(x):x&&typeof x==='object'?String(x['#text']||''):'';
export function cleanText(value){
 return str(value).replace(/&#(\d+);|&#x([0-9a-f]+);/gi,(_,dec,hex)=>{const n=parseInt(dec||hex,dec?10:16);return n>0&&n<=0x10ffff?String.fromCodePoint(n):''}).replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
}
export function parseFeed(xml,source,now=Date.now()){
 const valid=XMLValidator.validate(xml);if(valid!==true)throw Error('Invalid XML feed');
 const doc=parser.parse(xml);if(!doc.rss&&!doc.feed&&!doc.RDF)throw Error('Unrecognized feed format');const items=list(doc.rss?.channel?.item || doc.feed?.entry || doc.RDF?.item);
 return items.flatMap(item=>{
  const links=list(item.link);const link=links.find(l=>typeof l==='object'&&(!l['@_rel']||l['@_rel']==='alternate'))||links[0];
  const rawUrl=typeof link==='object'?link?.['@_href']||str(link):str(link);
  let url;try{url=new URL(rawUrl);if(!['http:','https:'].includes(url.protocol))return [];for(const k of [...url.searchParams.keys()])if(k.startsWith('utm_')||['ref','source'].includes(k))url.searchParams.delete(k);url.hash=''}catch{return []}
  const published=Date.parse(str(item.pubDate||item.published||item.date));
  if(!Number.isFinite(published)||published<now-24*3600000||published>now)return [];
  const title=cleanText(item.title);const summary=cleanText(item.description||item.summary||item.content||item.encoded).slice(0,320);
  if(!title)return [];
  if(source.id==='verge'&&!/software|app\b|apps\b|cloud|saas|developer|platform|microsoft|google|openai|automation|enterprise|operating system|windows|android|ios\b/i.test(title+' '+summary))return [];
  const href=url.toString();return [{id:createHash('sha256').update(href).digest('hex').slice(0,24),url:href,title,summary,source:source.name,sourceId:source.id,topic:source.topic,published:new Date(published).toISOString()}];
 });
}
