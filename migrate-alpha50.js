require('dotenv').config({path:require('path').join(__dirname,'.env')});
const {Client}=require('pg'), fs=require('fs'), path=require('path'), crypto=require('crypto');
const names=['planning','sales','inventory'];
const base={host:'127.0.0.1',port:55437,user:'profitlab',password:process.env.POSTGRES_PASSWORD};
const ident=s=>'"'+s.replace(/"/g,'""')+'"';
async function main(){
 const config=path.join(__dirname,'database-alpha50.json');if(fs.existsSync(config))throw Error('Already configured; refusing repeat migration');
 const src=new Client({...base,database:'profitlab'});await src.connect();let targets=[];
 try{
 await src.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const tables=[['lab_state','lab_history'],['lab_sales'],[]];
 const schemas={lab_state:'id integer PRIMARY KEY CHECK(id=1), payload jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()',lab_history:'id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, payload jsonb NOT NULL, saved_at timestamptz NOT NULL DEFAULT now()',lab_sales:'id uuid PRIMARY KEY, payload jsonb NOT NULL, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now()'};
 const admin=new Client({...base,database:'postgres'});await admin.connect();const creds={};
 try{
 for(const n of names){const db='profitlab_'+n, user=db+'_app';if((await admin.query('SELECT 1 FROM pg_database WHERE datname=$1',[db])).rowCount||(await admin.query('SELECT 1 FROM pg_roles WHERE rolname=$1',[user])).rowCount)throw Error('Target already exists: '+db+'; no overwrite');}
 for(const n of names){const db='profitlab_'+n,user=db+'_app',password=crypto.randomBytes(32).toString('hex');await admin.query(`CREATE ROLE ${ident(user)} LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT`);await admin.query(`CREATE DATABASE ${ident(db)} OWNER ${ident(user)}`);await admin.query(`REVOKE CONNECT ON DATABASE ${ident(db)} FROM PUBLIC`);creds[n]={database:db,user,password};}
 }finally{await admin.end()}
 for(let i=0;i<names.length;i++){const n=names[i],dst=new Client({...base,...creds[n]});await dst.connect();targets.push(dst);await dst.query('BEGIN');for(const t of tables[i]){await dst.query(`CREATE TABLE ${t} (${schemas[t]})`);const cols=t==='lab_state'?['id','payload','updated_at']:t==='lab_history'?['id','payload','saved_at']:['id','payload','created_at','updated_at'];const select=cols.map(c=>c==='payload'?'payload::text AS payload':c==='id'?'id::text AS id':`${c}::text AS ${c}`).join(',');const rows=(await src.query(`SELECT ${select} FROM ${t} ORDER BY id`)).rows;for(const r of rows)await dst.query(`INSERT INTO ${t} (${cols.join(',')}) ${t==='lab_history'?'OVERRIDING SYSTEM VALUE':''} VALUES (${cols.map((_,j)=>'$'+(j+1)).join(',')})`,cols.map(c=>r[c]));const actual=(await dst.query(`SELECT ${select} FROM ${t} ORDER BY id`)).rows;if(JSON.stringify(rows)!==JSON.stringify(actual))throw Error('Verification failed '+t);if(t==='lab_history')await dst.query("SELECT setval(pg_get_serial_sequence('lab_history','id'), COALESCE(MAX(id),1), COUNT(*)>0) FROM lab_history");console.log(t+': '+rows.length+' records verified');}if(n==='inventory')await dst.query('CREATE TABLE inventory_schema_version (version integer PRIMARY KEY, installed_at timestamptz NOT NULL DEFAULT now()); INSERT INTO inventory_schema_version(version) VALUES(1)');await dst.query('COMMIT');}
 // Explicitly verify cross-database access is denied for each new application role.
 for(const n of names)for(const other of names.filter(x=>x!==n)){const c=new Client({...base,...creds[n],database:creds[other].database});try{await c.connect();throw Error('Unexpected cross database access')}catch(e){if(e.code!=='42501')throw e}finally{await c.end().catch(()=>{})}}
 await src.query('COMMIT');fs.writeFileSync(config,JSON.stringify(creds,null,2),{flag:'wx',mode:0o600});console.log('Migration verified; original database retained.');
 }finally{await Promise.all(targets.map(c=>c.end()));await src.end()}
}main().catch(e=>{console.error(e.message);process.exitCode=1});
