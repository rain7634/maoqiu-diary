/* Local demo host. Node 24+, no npm install. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomBytes}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const db=new DatabaseSync(process.env.PET_DB||path.join(__dirname,'garden.sqlite'));
db.exec(`CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,store TEXT);
CREATE TABLE IF NOT EXISTS shops(code TEXT PRIMARY KEY,owner TEXT UNIQUE,info TEXT);
CREATE TABLE IF NOT EXISTS devices(token TEXT PRIMARY KEY,account TEXT);
CREATE TABLE IF NOT EXISTS pets(account TEXT,slot TEXT,version INTEGER,profile TEXT,PRIMARY KEY(account,slot));`);
const token=(n=24)=>randomBytes(n).toString('hex').toUpperCase();
const get=(sql,...args)=>db.prepare(sql).get(...args);
const run=(sql,...args)=>db.prepare(sql).run(...args);
const people=new Map(),links=new Map(),attempts=new Map();
const clean=(v,n=80)=>typeof v==='string'?v.trim().slice(0,n):'';
function check(ok,msg='请检查填写内容'){if(!ok)throw new Error(msg)}
function api(route,b,req,res){
  const cookie=(req.headers.cookie||'').match(/(?:^|; *)paw=([A-F0-9]{48})/);
  let device=cookie?.[1],id=get('SELECT account FROM devices WHERE token=?',device||'')?.account;
  if(!id){
    check(route==='me','请刷新页面后重试');
    id=token();device=token();
    run('INSERT INTO accounts VALUES (?,NULL)',id);
    run('INSERT INTO devices VALUES (?,?)',device,id);
    res.setHeader('Set-Cookie','paw='+device+'; HttpOnly; Path=/; SameSite=Strict; Max-Age=31536000'+(req.socket.encrypted?'; Secure':''));
  }
  const code=clean(b.code,20).toUpperCase();
  const current=()=>get('SELECT store FROM accounts WHERE id=?',id).store;
  const shop=c=>{const row=get('SELECT info FROM shops WHERE code=?',c||'');return row?JSON.parse(row.info):null};
  const owner=()=>get('SELECT code FROM shops WHERE owner=?',id)?.code;
  const me=()=>({shop:shop(current()),invite:owner()||null,linked:get('SELECT count(*) AS n FROM devices WHERE account=?',id).n>1});
  if(route==='me')return me();
  if(route==='catalog')return require('./supplier.cjs')(id,clean(b.pet)).catch(()=>({error:'门店同步失败，请检查登录会话'}));
  if(route==='publish'){
    const info={};
    for(const k of ['name','phone','address','hours'])info[k]=clean(b[k],100);
    check(info.name&&info.address&&info.phone);
    const c=owner()||token(5);
    check(!current()||current()===c,'已绑定其他门店，请先解除绑定');
    run('INSERT INTO shops VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET info=excluded.info',c,id,JSON.stringify(info));
    run('UPDATE accounts SET store=? WHERE id=?',c,id);return me();
  }
  if(['find','join','pair'].includes(route)){
    const now=Date.now(),recent=(attempts.get(device)||[]).filter(t=>now-t<60000);
    check(recent.length<20,'尝试过多，请稍后再试');attempts.set(device,[...recent,now]);
  }
  if(route==='find'||route==='join'){
    const info=shop(code);check(info,'未找到该邀请码');
    if(route==='find')return info;
    check(!current()||current()===code,'已绑定其他门店，请先解除绑定');
    run('UPDATE accounts SET store=? WHERE id=?',code,id);return me();
  }
  if(route==='leave'){
    run('UPDATE accounts SET store=NULL WHERE id=?',id);people.delete(id);return me();
  }
  if(route==='link'){
    check(!owner(),'商家管理端不参与设备配对');
    const key=token(6);links.set(key,{id,until:Date.now()+300000});return {key};
  }
  if(route==='pair'){
    const link=links.get(code);
    check(link&&link.until>Date.now()&&!owner()&&!get('SELECT code FROM shops WHERE owner=?',link.id),'配对码无效或已过期');
    check(!current()&&!me().linked,'请在未绑定的新设备输入配对码');
    links.delete(code);people.delete(id);id=link.id;
    run('UPDATE devices SET account=? WHERE token=?',id,device);return me();
  }
  if(route==='profile'){
    const slot=clean(b.slot,100);check(slot);
    const old=get('SELECT version,profile FROM pets WHERE account=? AND slot=?',id,slot);
    if(!b.data||b.version!==(old?.version||0))return {version:old?.version||0,data:old?JSON.parse(old.profile):null,conflict:!!b.data};
    const version=b.version+1;
    run('INSERT OR REPLACE INTO pets VALUES(?,?,?,?)',id,slot,version,JSON.stringify(b.data));return {version};
  }
  if(route==='off'){people.delete(id);return {}}
  if(route==='pulse'){
    const store=current();check(store,'请先绑定门店');
    check(Number.isFinite(b.x)&&Number.isFinite(b.z)&&Math.hypot(b.x,b.z)<25);
    const now=Date.now(),old=people.get(id);
    people.set(id,{store,at:now,peer:old?.peer||token(6),name:clean(b.name,18),x:b.x,z:b.z,
      coat:clean(b.coat,14),fur:clean(b.fur,7),pattern:b.pattern===true,size:Math.min(1.2,Math.max(.8,+b.size||1)),
      wave:b.wave?now:old?.wave||0});
    return {peers:[...people].filter(([key,p])=>key!==id&&p.store===store&&now-p.at<4000)
      .slice(0,8).map(([,p])=>({...p,store:undefined,wave:now-p.wave<1800}))};
  }
  throw Error('未知操作');
}
setInterval(()=>{
  const now=Date.now();
  for(const [id,p] of people)if(now-p.at>4500)people.delete(id);
  for(const [id,p] of links)if(now>p.until)links.delete(id);
  for(const [id,a] of attempts)if(now-a.at(-1)>60000)attempts.delete(id);
},5000).unref();
const mime={'.mp4':'video/mp4','.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
http.createServer(async(req,res)=>{
  try{
    const file=decodeURIComponent(req.url.split('?')[0]).slice(1)||'index.html';
    if(file.startsWith('api/')){
      res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
      check(req.method==='POST'&&req.headers['content-type']==='application/json'&&(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host));
      let raw='';req.setEncoding('utf8');
      for await(const c of req){raw+=c;check(raw.length<20000)}
      return res.end(JSON.stringify(await api(file.slice(4),JSON.parse(raw),req,res)));
    }
    const ext=path.extname(file).toLowerCase();
    if(!mime[ext]||file.includes('..')||file.includes('\\')||! /^(?:(?:assets|css|js|vendor)\/|[^/]+$)/.test(file)||!fs.existsSync(path.join(__dirname,file))){
      res.writeHead(404);return res.end();
    }
    res.setHeader('Content-Type',mime[ext]);res.setHeader('X-Content-Type-Options','nosniff');
    fs.createReadStream(path.join(__dirname,file)).on('error',()=>res.end()).pipe(res);
  }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.code?'请求失败':e.message}))}
}).listen(Number(process.env.PORT||4176),process.env.PET_HOST||'127.0.0.1',()=>{console.log('Pet garden on port '+(process.env.PORT||4176));if(process.env.PET_OPEN==='yes'&&process.platform==='win32')require('node:child_process').execFile('explorer.exe',['http://127.0.0.1:4176/']);});

