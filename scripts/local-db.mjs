import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readdirSync,readFileSync} from 'node:fs';
// This adapter belongs only to the loopback preview. Production uses the Sites D1 binding.
export function localDB(filename=':memory:'){
 if(filename!==':memory:')mkdirSync('.local',{recursive:true});
 const db=new DatabaseSync(filename);db.exec('PRAGMA journal_mode=WAL');
 db.exec('CREATE TABLE IF NOT EXISTS _preview_migrations (name TEXT PRIMARY KEY)');
 for(const name of readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort())if(!db.prepare('SELECT name FROM _preview_migrations WHERE name=?').get(name)){
  db.exec('BEGIN');try{db.exec(readFileSync('drizzle/'+name,'utf8'));db.prepare('INSERT INTO _preview_migrations VALUES (?)').run(name);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }
 const bound=(sql,args=[])=>({bind:(...values)=>bound(sql,values),first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>({meta:db.prepare(sql).run(...args)})});
 return {prepare:sql=>bound(sql),close:()=>db.close()};
}
