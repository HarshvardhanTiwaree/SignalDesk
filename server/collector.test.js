import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
const dir=mkdtempSync(join(tmpdir(),'signaldesk-test-'));
process.env.SIGNALDESK_DATA_DIR=dir;
const {db,getSources,insertArticles,setSetting,getSetting,snapshot}=await import('./db.js');
const {createCollector}=await import('./collector.js');
const now=Date.parse('2026-12-27T12:00:00Z');
const xml='<rss><channel><item><title>New SaaS product</title><link>https://example.com/story?utm_source=feed</link><pubDate>Sun, 27 Dec 2026 10:00:00 GMT</pubDate><description>Product launch</description></item><item><title>Old story</title><link>https://example.com/old</link><pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>';
const chosen=getSources().filter(s=>['tc-saas','tc-enterprise','saastr'].includes(s.id)).map(s=>({...s,enabled:s.id!=='saastr'}));
let calls=0;
const collector=createCollector({db,getSources:()=>chosen,insertArticles,setSetting,now:()=>now,log:()=>{},fetchImpl:async url=>{
 calls++;if(url.includes('enterprise'))throw Error('Simulated publisher timeout');
 return {ok:true,text:async()=>xml};
}});
after(()=>{db.close();rmSync(dir,{recursive:true,force:true})});
test('collection persists recent links, records failures, and deduplicates on repeat',async()=>{
 assert.equal(await collector.collect(),true);
 assert.equal(calls,2);
 let view=snapshot();assert.equal(view.articles.length,1);assert.equal(view.articles[0].url,'https://example.com/story');
 assert.equal(view.articles[0].published,'2026-12-27T10:00:00.000Z');
 assert.equal(view.lastRun.added,1);assert.equal(view.lastRun.errors,1);
 assert.equal(getSetting('nextRun',''),String(now+7200000));
 assert.equal(view.sources.find(s=>s.id==='tc-enterprise').status,'Unavailable');
 assert.equal(view.sources.find(s=>s.id==='saastr').status,'Waiting');
 await collector.collect();view=snapshot();assert.equal(view.articles.length,1);assert.equal(view.lastRun.added,0);
 const reopened=new DatabaseSync(join(dir,'signaldesk.sqlite'));
 try{assert.equal(reopened.prepare('SELECT count(*) AS n FROM articles').get().n,1)}finally{reopened.close()}
});
test('overlapping collection requests do not start a second run',async()=>{
 let release;const gate=new Promise(r=>release=r);
 const slow=createCollector({db,getSources:()=>[chosen[0]],insertArticles,setSetting,now:()=>now,log:()=>{},fetchImpl:async()=>{await gate;return {ok:true,text:async()=>xml}}});
 const first=slow.collect();assert.equal(slow.running,true);assert.equal(await slow.collect(),false);
 release();assert.equal(await first,true);assert.equal(slow.running,false);
});
