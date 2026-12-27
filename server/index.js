import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {join,dirname,extname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {db,getSetting,setSetting,getSources,insertArticles,snapshot} from './db.js';
import {HOURS} from './feeds.js';
import {createCollector} from './collector.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const dev=process.argv.includes('--dev');
const vite=dev?await (await import('vite')).createServer({root,server:{middlewareMode:true},appType:'spa'}):null;
const interval=HOURS*3600000;
const collector=createCollector({db,getSources,insertArticles,setSetting});
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>10000)throw Error('Request too large')}return s?JSON.parse(s):{}}
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');const path=url.pathname;
  if(path==='/api/dashboard'&&req.method==='GET')return json(res,200,{...snapshot(),running:collector.running});
  if(path==='/api/refresh'&&req.method==='POST'){if(collector.running)return json(res,409,{error:'Collection already running'});await collector.collect();return json(res,200,{...snapshot(),running:collector.running})}
  if(path==='/api/settings'&&req.method==='POST'){
   const b=await body(req);if(typeof b.enabled==='boolean'){setSetting('enabled',b.enabled?'1':'0');if(b.enabled)setSetting('nextRun',Date.now()+interval)}
   if(typeof b.sourceId==='string'&&typeof b.sourceEnabled==='boolean')db.prepare('UPDATE sources SET enabled=? WHERE id=?').run(b.sourceEnabled?1:0,b.sourceId);
   return json(res,200,{...snapshot(),running:collector.running});
  }
  if(path.startsWith('/api/articles/')&&req.method==='POST'){
   const id=path.split('/').pop();const b=await body(req);
   if(typeof b.saved==='boolean')db.prepare('UPDATE articles SET saved=? WHERE id=?').run(b.saved?1:0,id);
   if(typeof b.read==='boolean')db.prepare('UPDATE articles SET read=? WHERE id=?').run(b.read?1:0,id);
   return json(res,200,{...snapshot(),running:collector.running});
  }
  if(path.startsWith('/api/'))return json(res,404,{error:'Not found'});
  if(vite)return vite.middlewares(req,res);
  const dist=join(root,'dist');let file=resolve(dist,'.'+decodeURIComponent(path));
  if(!file.startsWith(dist+'\\')&&file!==dist&&!file.startsWith(dist+'/'))return json(res,400,{error:'Invalid path'});
  try{if(!(await stat(file)).isFile())file=join(dist,'index.html')}catch{file=join(dist,'index.html')}
  const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(bytes);
 }catch(e){console.error(e);if(!res.headersSent)json(res,500,{error:'Request failed'});else res.end()}
});
const tick=()=>{if(getSetting('enabled','1')==='1'&&Date.now()>=Number(getSetting('nextRun','0'))&&!collector.running)collector.collect().catch(console.error)};
const port=Number(process.env.PORT||5174);
server.listen(port,'127.0.0.1',()=>{console.log('SignalDesk running at http://localhost:'+port);tick()});
setInterval(tick,30000).unref();


