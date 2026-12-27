import {parseFeed,HOURS} from './feeds.js';

// Collection is independent of the HTTP server so it can be tested with fixture feeds.
export function createCollector({db,getSources,insertArticles,setSetting,fetchImpl=fetch,now=Date.now,log=console.log}){
 let running=false;
 return {
  get running(){return running},
  async collect(){
   if(running)return false;
   running=true;
   const started=new Date(now()).toISOString();let added=0,errors=0;
   try{
    await Promise.all(getSources().filter(s=>s.enabled).map(async s=>{
     try{
      const response=await fetchImpl(s.url,{signal:AbortSignal.timeout(20000),headers:{'User-Agent':'SignalDesk/1.0 RSS reader','Accept':'application/rss+xml, application/atom+xml, application/xml, text/xml'}});
      if(!response.ok)throw Error('HTTP '+response.status);
      const items=parseFeed(await response.text(),s,now());
      added+=insertArticles(items);
      db.prepare('UPDATE sources SET lastChecked=?,status=?,count=? WHERE id=?').run(new Date(now()).toISOString(),'Connected',items.length,s.id);
     }catch(e){
      errors++;
      db.prepare('UPDATE sources SET lastChecked=?,status=?,count=0 WHERE id=?').run(new Date(now()).toISOString(),'Unavailable',s.id);
      log(s.name,e.message);
     }
    }));
    db.prepare('INSERT INTO runs(started,finished,added,errors) VALUES (?,?,?,?)').run(started,new Date(now()).toISOString(),added,errors);
    setSetting('nextRun',now()+HOURS*3600000);
    return true;
   }finally{running=false}
  }
 };
}
