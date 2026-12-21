const {randomUUID,createHash}=require('node:crypto')
const {products}=require('../catalog.json')
const env=process.env
function cfg(){
 const test=env.MONCASH_MODE==='sandbox'
 const base='https://'+(test?'sandbox.':'')+'moncashbutton.digicelgroup.com'
 const enabled=!!((test||env.MONCASH_MODE==='live')&&env.MONCASH_CLIENT_ID&&env.MONCASH_CLIENT_SECRET&&env.UPSTASH_REDIS_REST_TOKEN&&/^https:\/\/[a-z0-9-]+\.upstash\.io$/i.test(env.UPSTASH_REDIS_REST_URL)&&/^https:\/\/[a-z0-9.-]+$/i.test(env.SITE_URL))
 return {enabled,test,base}
}
async function post(url,auth,data,type='application/json'){
 const r=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(6500),headers:{Authorization:auth,Accept:'application/json','Content-Type':type},body:typeof data==='string'?data:JSON.stringify(data)})
 if(!r.ok)throw Error('upstream')
 return r.json()
}
async function db(...cmd){
 const r=await post(env.UPSTASH_REDIS_REST_URL,'Bearer '+env.UPSTASH_REDIS_REST_TOKEN,cmd)
 if(r.error||!Object.hasOwn(r,'result'))throw Error('storage')
 return r.result
}
async function mc(base,path,body){
 const token=await post(base+'/Api/oauth/token','Basic '+Buffer.from(env.MONCASH_CLIENT_ID+':'+env.MONCASH_CLIENT_SECRET).toString('base64'),'scope=read%2Cwrite&grant_type=client_credentials','application/x-www-form-urlencoded')
 if(!token.access_token)throw Error('token')
 return post(base+'/Api/v1/'+path,'Bearer '+token.access_token,body)
}
function validate(cart,customer){
 if(!cart||typeof cart!=='object'||Array.isArray(cart)||!Object.keys(cart).length)return
 let amount=0
 for(const [k,v] of Object.entries(cart)){
 if(!Object.hasOwn(products,k)||!Number.isInteger(v)||v<1||v>20)return
 amount+=products[k].price*v
 }
 const {name,city,phone}=customer||{}
 if(![name,city,phone].every(s=>typeof s==='string'&&s.trim().length>=2&&s.length<=80&&!/[<>\x00-\x1f]/.test(s)))return
 const tel=phone.replace(/[+ ()-]/g,'')
 if(!/^(509)?[0-9]{8}$/.test(tel))return
 return {cart,amount,customer:{name:name.trim(),city:city.trim(),phone:tel.slice(-8)}}
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const {enabled,test,base}=cfg()
 const fail=n=>res.status(n).json({error:'indisponible'})
 if(req.method==='GET'){
 const host=req.headers.host
 return res.json({enabled:enabled&&(!host||'https://'+host===env.SITE_URL),test})
 }
 if(req.method!=='POST')return fail(405)
 if(!enabled)return fail(503)
 if(req.headers.origin!==env.SITE_URL)return fail(403)
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return fail(415)
 try{
 if(Buffer.byteLength(JSON.stringify(req.body||{}))>2400)return fail(413)
 const key='viva:'+env.MONCASH_MODE+':'
 const ip=req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'other'
 const throttle=key+'rate:'+createHash('sha256').update(String(ip)).digest('hex').slice(0,24)+':'+Math.floor(Date.now()/60000)
 const count=await db('INCR',throttle)
 if(count===1)await db('EXPIRE',throttle,120)
 if(count>18)return fail(429)
 const data=req.body||{}
 if(data.action==='create'){
 const order=validate(data.cart,data.customer)
 if(!order)return fail(400)
 const id=randomUUID().replaceAll('-','')
 const record={...order,id,created:new Date().toISOString(),status:'pending'}
 if(await db('SET',key+id,JSON.stringify(record),'EX',7776000,'NX')!=='OK')throw Error('order')
 const result=await mc(base,'CreatePayment',{amount:order.amount,orderId:id})
 const t=result.payment_token?.token
 if(typeof t!=='string'||!t)throw Error('payment')
 return res.json({id,url:base+'/Moncash-middleware/Payment/Redirect?token='+encodeURIComponent(t)})
 }
 if(data.action!=='check'||typeof data.id!=='string'||!/^[0-9a-f]{32}$/.test(data.id))return fail(400)
 const id=data.id
 const order=JSON.parse(await db('GET',key+id))
 if(!order||order.id!==id)return fail(404)
 if(order.status==='paid')return res.json({paid:true,test})
 const {payment:p}=await mc(base,'RetrieveOrderPayment',{orderId:id})
 if(!p||p.message!=='successful'||String(p.reference)!==id||Number(p.cost)!==order.amount||!p.transaction_id)return res.json({paid:false,test})
 const record={...order,status:'paid',transaction:String(p.transaction_id),confirmed:new Date().toISOString()}
 if(await db('SET',key+id,JSON.stringify(record),'XX','KEEPTTL')!=='OK')throw Error('update')
 return res.json({paid:true,test})
 }catch{return fail(502)}
}
