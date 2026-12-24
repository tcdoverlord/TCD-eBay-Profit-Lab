require('dotenv').config({path:require('node:path').join(__dirname,'.env')});
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {Pool}=require('pg');
const sales=require('./sales-ledger');
const inventory=require('./inventory-api');
const integration=require('./inventory-link');
const sync=require('./inventory-sync');
const {execFile}=require('node:child_process');
let backupRunning=false,lastBackup=null,backupError=null;
function backup(){if(backupRunning)return;backupRunning=true;execFile('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'Backup-Alpha50.ps1')],{cwd:__dirname,timeout:300000},(err,stdout)=>{backupRunning=false;if(err){backupError=err.message;console.error('Backup failed:',err.message)}else{lastBackup=new Date().toISOString();backupError=null;console.log(stdout.trim())}})}
const config=JSON.parse(fs.readFileSync(path.join(__dirname,'database-alpha50.json'),'utf8'));
const makePool=n=>new Pool({host:'127.0.0.1',port:55437,...config[n],connectionTimeoutMillis:5000,idleTimeoutMillis:30000,max:5});
const pool=makePool('planning'), salesPool=makePool('sales'), inventoryPool=makePool('inventory'), corePool=makePool('core');
const core=require('./core-controller').create(corePool,pool,salesPool,inventoryPool);
for(const p of [pool,salesPool,inventoryPool,corePool])p.on('error',e=>console.error('Idle database connection error:',e.message));
const root=path.join(__dirname,'public'), port=Number(process.env.PORT||18750);
const routes={'/system-health':'system-health.html','/js/system-health.js':'js/system-health.js','/inventory-manager':'inventory-manager.html','/js/inventory-manager.js':'js/inventory-manager.js','/js/sale-lookup.js':'js/sale-lookup.js','/js/inventory-link-ui.js':'js/inventory-link-ui.js','/sales':'sales.html','/js/sales.js':'js/sales.js','/facebook':'facebook.html','/js/facebook.js':'js/facebook.js','/':'index.html','/index.html':'index.html','/css/app.css':'css/app.css','/js/app.js':'js/app.js'};
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};
async function main(){
 await inventory.init(inventoryPool);
 await integration.init(inventoryPool);
 await sales.init(salesPool);
 await pool.query('CREATE TABLE IF NOT EXISTS lab_state (id integer PRIMARY KEY CHECK(id=1), payload jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
 await pool.query('CREATE TABLE IF NOT EXISTS lab_history (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, payload jsonb NOT NULL, saved_at timestamptz NOT NULL DEFAULT now())');
 await pool.query('CREATE TABLE IF NOT EXISTS facebook_deck_state (id integer PRIMARY KEY CHECK(id=1), payload jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
 await pool.query("INSERT INTO facebook_deck_state(id,payload) VALUES(1,'{\"items\":[],\"sales\":[],\"settings\":{\"feeRate\":0,\"reserve\":40,\"defaultPackaging\":0}}'::jsonb) ON CONFLICT DO NOTHING");
 let seed=[];try{seed=JSON.parse(fs.readFileSync(path.join(__dirname,'data','inventory.local.json'),'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
 await pool.query('INSERT INTO lab_state(id,payload) VALUES(1,$1) ON CONFLICT DO NOTHING',[JSON.stringify({rows:seed,settings:{}})]);
 let syncing=false,syncError=null;async function tick(){if(syncing)return;syncing=true;try{await sync.sync(pool,inventoryPool);syncError=null}catch(e){syncError=e.message;console.error("Inventory sync:",e.message)}finally{syncing=false}}
 const syncTimer=setInterval(tick,5000);await tick();
 await core.init();await core.tick();const coreTimer=setInterval(core.tick,30000);
 const server=http.createServer(async(req,res)=>{res.on('error',e=>console.error('Response error:',e.message));req.on('error',e=>console.error('Request error:',e.message));res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');const url=new URL(req.url,'http://localhost').pathname;
 const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
 try{
 if(url==='/api/integration/sync-health'&&req.method==='GET')return reply(200,{syncing,error:syncError});
 if(await core.route(req,reply,url))return;
 if(await integration.route(inventoryPool,salesPool,req,reply,url))return;
 if(await inventory.route(inventoryPool,req,reply,url))return;
 if(await require('./sales-estimates').route(pool,salesPool,req,reply,url))return;
 if(await sales.route(salesPool,req,reply,url))return;
 if(url==='/api/facebook-state'&&req.method==='GET'){return reply(200,(await pool.query('SELECT payload FROM facebook_deck_state WHERE id=1')).rows[0].payload)}
 if(url==='/api/facebook-state'&&req.method==='PUT'){
 if(req.headers.origin!=='http://'+req.headers.host||!String(req.headers['content-type']).startsWith('application/json'))return reply(403,{error:'Invalid origin or content type'});
 let chunks=[],size=0;for await(const c of req){size+=c.length;if(size>5000000)return reply(413,{error:'Too large'});chunks.push(c)}
 let state;try{state=JSON.parse(Buffer.concat(chunks).toString())}catch{return reply(400,{error:'Invalid JSON'})}
 if(!state||typeof state!=='object'||!Array.isArray(state.items)||!Array.isArray(state.sales)||!state.settings||typeof state.settings!=='object'||Array.isArray(state.settings)||state.items.length>10000||state.sales.length>100000)return reply(400,{error:'Invalid Facebook deck state'});
 if(!state.items.every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&typeof x.id==='string'&&typeof x.title==='string'&&x.title.length<=240&&Number.isSafeInteger(x.qty)&&x.qty>=0&&['pickup','shipped'].includes(x.method)&&['cost','inbound','price','packaging'].every(k=>Number.isFinite(Number(x[k]))&&Number(x[k])>=0)))return reply(400,{error:'Invalid Facebook inventory row'});
 if(!state.sales.every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&typeof x.id==='string'&&typeof x.title==='string'&&typeof x.date==='string'&&/^\\d{4}-\\d{2}-\\d{2}$/.test(x.date)&&Number.isSafeInteger(x.qty)&&x.qty>0&&Number.isFinite(Number(x.gross))&&Number.isFinite(Number(x.expenses))&&Number.isFinite(Number(x.profit))))return reply(400,{error:'Invalid Facebook sale row'});
 const settings={feeRate:Number(state.settings.feeRate),reserve:Number(state.settings.reserve),defaultPackaging:Number(state.settings.defaultPackaging)};
 if(!Number.isFinite(settings.feeRate)||settings.feeRate<0||settings.feeRate>100||!Number.isFinite(settings.reserve)||settings.reserve<0||settings.reserve>100||!Number.isFinite(settings.defaultPackaging)||settings.defaultPackaging<0)return reply(400,{error:'Invalid Facebook settings'});
 await pool.query('UPDATE facebook_deck_state SET payload=$1::jsonb,updated_at=now() WHERE id=1',[JSON.stringify({items:state.items,sales:state.sales,settings})]);return reply(200,{saved:true});
 }
 if(url==='/api/health'&&req.method==='GET'){await Promise.all([pool,salesPool,inventoryPool,corePool].map(p=>p.query('SELECT 1')));return reply(200,{databases:4,database:'connected',backupRunning,lastBackup,backupError})}
 if(url==='/api/state'&&req.method==='GET'){return reply(200,(await pool.query('SELECT payload FROM lab_state WHERE id=1')).rows[0].payload)}
 if(url==='/api/state'&&req.method==='PUT'){
 if(req.headers.origin!==`http://${req.headers.host}`||!String(req.headers['content-type']).startsWith('application/json'))return reply(403,{error:'Invalid origin or content type'});
 let chunks=[],size=0;for await(const c of req){size+=c.length;if(size>10000000)return reply(413,{error:'Too large'});chunks.push(c)}
 let state;try{state=JSON.parse(Buffer.concat(chunks).toString())}catch{return reply(400,{error:'Invalid JSON'})}if(!state||typeof state!=='object')return reply(400,{error:'Invalid state'});if(!Array.isArray(state.rows)||!state.rows.every(r=>r&&typeof r==='object'&&!Array.isArray(r))||!state.settings||typeof state.settings!=='object'||Array.isArray(state.settings))return reply(400,{error:'Invalid state'});
 const db=await pool.connect();try{await db.query('BEGIN');await db.query('SELECT id FROM lab_state WHERE id=1 FOR UPDATE');const expected=state.expected;delete state.expected;const match=await db.query('SELECT payload=$1::jsonb AS same, payload=$2::jsonb AS expected FROM lab_state WHERE id=1',[JSON.stringify(state),JSON.stringify(expected??null)]);if(match.rows[0].same){await db.query('COMMIT');return reply(200,{saved:true,unchanged:true});}if(expected!==undefined&&!match.rows[0].expected){await db.query('ROLLBACK');return reply(409,{error:'State changed'});}await db.query('INSERT INTO lab_history(payload) SELECT payload FROM lab_state WHERE id=1');await db.query('UPDATE lab_state SET payload=$1,updated_at=now() WHERE id=1',[JSON.stringify(state)]);await db.query('COMMIT')}catch(e){try{await db.query('ROLLBACK')}catch(rollbackError){console.error('Rollback failed:',rollbackError.message)}throw e}finally{db.release()}return reply(200,{saved:true});}
 if(url==='/inventory.js'&&req.method==='GET'){res.setHeader('Content-Type',types['.js']);return res.end('window.TCD_SEED = '+JSON.stringify(seed)+';')}
 if(req.method!=='GET'||!Object.hasOwn(routes,url))return reply(404,{error:'Not found'});
 const file=path.join(root,routes[url]);res.setHeader('Content-Type',types[path.extname(file)]);fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
 }catch(e){console.error(e);if(!res.headersSent)reply(500,{error:'Database or request failure'});else res.end()}
 }).listen(port,'127.0.0.1',()=>console.log('Profit Lab: http://127.0.0.1:'+port));
 server.on('error',e=>{console.error('HTTP startup failed:',e.message);process.exit(1)});
 const timer=setInterval(backup,15*60*1000);backup();
 let stopping=false;function shutdown(){if(stopping)return;stopping=true;clearInterval(timer);clearInterval(syncTimer);clearInterval(coreTimer);server.close(async()=>{await Promise.all([pool,salesPool,inventoryPool,corePool].map(p=>p.end()));process.exit(0)});setTimeout(()=>process.exit(1),15000).unref()}
 process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
}main().catch(e=>{console.error(e);process.exit(1)});
