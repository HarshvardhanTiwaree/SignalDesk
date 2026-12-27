import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {sources} from './feeds.js';
const dir=process.env.SIGNALDESK_DATA_DIR||join(dirname(fileURLToPath(import.meta.url)),'..','data');mkdirSync(dir,{recursive:true});
export const db=new DatabaseSync(join(dir,'signaldesk.sqlite'));
db.exec(`
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS articles(id TEXT PRIMARY KEY,url TEXT UNIQUE NOT NULL,title TEXT NOT NULL,summary TEXT,source TEXT,sourceId TEXT,topic TEXT,published TEXT,fetched TEXT,saved INTEGER DEFAULT 0,read INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS sources(id TEXT PRIMARY KEY,enabled INTEGER DEFAULT 1,lastChecked TEXT,status TEXT DEFAULT 'Waiting',count INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
 CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY AUTOINCREMENT,started TEXT,finished TEXT,added INTEGER,errors INTEGER);
`);
for(const s of sources)db.prepare('INSERT OR IGNORE INTO sources(id) VALUES (?)').run(s.id);
export const getSetting=(key,fallback)=>db.prepare('SELECT value FROM settings WHERE key=?').get(key)?.value??fallback;
export const setSetting=(key,value)=>db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run(key,String(value));
export const getSources=()=>sources.map(s=>({...s,...db.prepare('SELECT * FROM sources WHERE id=?').get(s.id)}));
export function insertArticles(items){
 const stmt=db.prepare('INSERT OR IGNORE INTO articles(id,url,title,summary,source,sourceId,topic,published,fetched) VALUES (?,?,?,?,?,?,?,?,?)');
 let added=0;for(const a of items)added+=Number(stmt.run(a.id,a.url,a.title,a.summary,a.source,a.sourceId,a.topic,a.published,new Date().toISOString()).changes);return added;
}
export function snapshot(){
 const articles=db.prepare('SELECT * FROM articles ORDER BY published DESC LIMIT 1000').all();
 return {articles,sources:getSources(),enabled:getSetting('enabled','1')==='1',nextRun:Number(getSetting('nextRun','0')),lastRun:db.prepare('SELECT * FROM runs ORDER BY id DESC LIMIT 1').get()||null};
}
