// Server only. Never expose supplier credentials, customer data or cost prices.
module.exports=async function catalog(account,pet,env=process.env,send=fetch){
 const club=env.LM_CLUB, cookie=env.LM_COOKIE
 if(!club&&!cookie)return {demo:true}
 if(!/^\d+$/.test(club)||!cookie)throw Error('请检查门店配置')
 async function rows(path,params){
 const result=[]
 for(let index=0;index<100;index++){
 const response=await send('https://dt.weifenpay.com/panel/club/'+club+'/'+path+'/get-list',{
 method:'POST',headers:{Cookie:cookie,'X-Requested-With':'XMLHttpRequest'},redirect:'error',
 body:new URLSearchParams({...params,pageSize:50,pageIndex:index}),signal:AbortSignal.timeout(8000)})
 const body=await response.json()
 if(!response.ok||body.cn!==0||!Array.isArray(body.data?.list))throw Error()
 result.push(...body.data.list)
 if(!body.data.list.length||result.length>=Number(body.data.total))return result
 }
 throw Error()
 }
 const qty=new Map(),orders=JSON.parse(env.LM_BINDINGS||'[]').filter(x=>x.account===account&&x.pet===pet&&x.recordSn)
 for(const recordSn of new Set(orders.map(x=>String(x.recordSn)))){
 const matches=await rows('delivery',{port:1,recordSn})
 const order=matches.find(o=>String(o.recordSn)===recordSn&&+o.port===1)
 if(!order||!order.payTime||!['待发货','待收货','已完成','已发货','已签收'].includes(order.statusName))continue
 for(const item of order.products||[]){
 const k=String(item.platGoodsId||item.barcode||'')
 if(k&&Number.isSafeInteger(+item.num)&&item.num>0)qty.set(k,(qty.get(k)||0)+Number(item.num))
 }
 }
 const products=(await rows('supplier',{})).filter(p=>+p.isShop===1).map(p=>{
 const src=p.picture||p.image||p.preview
 return {name:String(p.name),spec:String(p.goodsModel||''),price:p.price??'—',image:typeof src==='string'&&/^https:\/\//i.test(src)?src:'',stock:String(p.stockStatusName||'库存未知'),owned:qty.get(String(p.platGoodsId||p.barcode))||0}
 })
 return {products,checkout:/^https:\/\//.test(env.LM_STORE_URL)?env.LM_STORE_URL:null}
}
