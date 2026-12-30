const assert=require('node:assert/strict')
const catalog=require('./supplier.cjs')
const env={LM_CLUB:'100',LM_COOKIE:'test',LM_BINDINGS:JSON.stringify(Array(2).fill({account:'a',pet:'b',recordSn:'1'}))}
let calls=0,statusName='已完成'
const fake=async(url,{body})=>{
 const index=Number(body.get('pageIndex'))
 const shop=url.includes('supplier')
 if(!shop)calls++
 const list=shop?[{name:'test'+index,isShop:1,platGoodsId:index+1,stockStatusName:'充足',costPrice:20}]:[{port:1,recordSn:'1',payTime:'2026',statusName,products:[{platGoodsId:1,num:2}],recipient:'private'}]
 return {ok:true,json:()=>({cn:0,data:{list,total:shop?2:1}})}
}
;(async()=>{
 const get=(a='a',b='b')=>catalog(a,b,env,fake)
 const result=await get()
 assert.deepEqual(result.products.map(x=>x.owned),[2,0])
 assert.equal(calls,1)
 assert(!/private|costPrice/.test(JSON.stringify(result)))
 assert.equal((await get('another')).products[0].owned,0)
 assert.equal((await get('a','another')).products[0].owned,0)
 statusName='超时取消'
 assert.equal((await get()).products[0].owned,0)
 assert.deepEqual(await catalog('a','b',{}),{demo:true})
 console.log('supplier checks passed')
})()
