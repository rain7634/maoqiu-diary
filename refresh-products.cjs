const fs=require('node:fs')
const doc=fs.readFileSync(process.argv[2],'utf8')
const field=k=>doc.split('\x60'+k+'\x60 | \x60')[1]?.split('\x60')[0]
let stage='panel'
async function sync(){
 const jar=new Map()
 const cookie=()=>Array.from(jar,([k,v])=>k+'='+v).join('; ')
 async function request(path,data){
 stage=path
 const res=await fetch('https://dt.weifenpay.com/panel'+path,{redirect:'manual',headers:{cookie:cookie(),'X-Requested-With':'XMLHttpRequest'},...(data?{method:'POST',body:new URLSearchParams(data)}:{}),signal:AbortSignal.timeout(15000)})
 for(const row of res.headers.getSetCookie()){const [k,...v]=row.split(';')[0].split('=');jar.set(k,v.join('='))}
 if(!data&&res.status>=300&&res.status<400&&path.length<2){
 const next=new URL(res.headers.get('location'),res.url)
 if(next.origin==='https://dt.weifenpay.com'&&next.pathname.startsWith('/panel/')&&next.pathname!='/panel'+path)return request(next.pathname.slice(6))
 }
 if(!res.ok)throw Error('HTTP '+res.status)
 return data?res.json():res.text()
 }
 const html=await request('')
 const auth={username:field('username'),password:field('password'),rnd:html.match(/name=["']rnd["'][^>]*value=["']([^"']+)/)?.[1],returnEncData:''}
 if(!auth.username||!auth.password||!auth.rnd)throw Error('登录参数不完整')
 const check=await request('/welcome/follow',auth)
 if(check.cn!==0||+check.data?.isNeedFollowWechat===1)throw Error('需商户确认')
 if((await request('/welcome/login-action',auth)).cn!==0)throw Error('登录失败')
 stage='supplier'
 const panel=await fetch('https://dt.weifenpay.com/panel/',{headers:{cookie:cookie()},redirect:'manual'})
 for(const row of panel.headers.getSetCookie()){const [k,...v]=row.split(';')[0].split('=');jar.set(k,v.join('='))}
 const read=async (url,opt)=>{
 opt.headers.Referer='https://dt.weifenpay.com/panel/club/5830/supplier'
 opt.body.delete('isShop')
 const response=await fetch(url,opt)
 const json=await response.json()
 if(opt.body.get('pageIndex')==='0')console.log(json.cn,json.data?.total,json.data?.list?.slice(0,3).map(x=>[x.isShop,x.isShopName,x.name]))
 return {ok:response.ok,json:()=>json}
 }
 const {products}=await require('./supplier.cjs')('', '',{LM_CLUB:'5830',LM_COOKIE:cookie()},read)
 if(!products.length)throw Error('未取到在售商品');for(const p of products)delete p.owned
 fs.writeFileSync(__dirname+'/js/listed.js','window.Listed='+JSON.stringify({products,at:new Date().toISOString()})+';')
 console.log(products.length,'件在售商品')
}
sync().catch(e=>{console.error(stage,e.cause?.code||e.cause?.message||e.message);process.exitCode=1})
