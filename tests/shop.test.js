const test=require('node:test'),assert=require('node:assert/strict')
const handler=require('../api/moncash')
const headers={origin:'https://example.com','content-type':'application/json'}
async function call(body,head=headers,method='POST'){
 const r={code:200,status(n){this.code=n;return this},setHeader(){},json(v){this.data=v}}
 await handler({method,headers:head,body},r)
 return r
}
test('Checkout and verification with local mocks',async t=>{
 Object.assign(process.env,{MONCASH_MODE:'off',SITE_URL:headers.origin,MONCASH_CLIENT_ID:'fixture',MONCASH_CLIENT_SECRET:'fixture',UPSTASH_REDIS_REST_URL:'https://fixture.upstash.io',UPSTASH_REDIS_REST_TOKEN:'fixture'})
 assert.equal((await call({},headers,'GET')).data.enabled,false)
 process.env.MONCASH_MODE='sandbox'
 assert.equal((await call({},{host:"example.com"},"GET")).data.enabled,true)
 assert.equal((await call({},{host:"other.example.com"},"GET")).data.enabled,false)
 let stored,ref,amount,cost=1,paid=false
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
 let json
 if(url.includes('upstash')){
 let [cmd,key,val]=JSON.parse(opt.body)
 if(cmd==='SET')stored=val
 json={result:cmd==='GET'?stored:cmd==='INCR'?1:'OK'}
 }else if(url.endsWith('oauth/token'))json={access_token:'stub'}
 else if(url.endsWith('CreatePayment')){let b=JSON.parse(opt.body);amount=b.amount;ref=b.orderId;json={payment_token:{token:'abc'}}}
 else json={payment:{cost,reference:ref,message:paid?'successful':'pending',transaction_id:'123'}}
 return {ok:true,json:async()=>json}
 })
 const c={action:'create',cart:{shilajit:2,'apple-cider':1},amount:1,customer:{name:'Client Test',city:'Delmas',phone:'00000000'}}
 assert.equal((await call(c,{...headers,origin:'https://other.com'})).code,403)
 for(const cart of [{},{x:1},{shilajit:-1},{shilajit:21},{shilajit:1.1}])assert.equal((await call({...c,cart})).code,400)
 const created=(await call(c)).data
 assert.equal(amount,9000);assert.match(created.url,/^https:\/\/sandbox\./)
 let check={action:'check',id:created.id}
 assert.equal((await call(check)).data.paid,false)
 paid=true;assert.equal((await call(check)).data.paid,false)
 cost=amount;ref='other';assert.equal((await call(check)).data.paid,false)
 ref=created.id;assert.equal((await call(check)).data.paid,true)
 assert.equal(JSON.parse(stored).status,'paid');assert.equal((await call(check)).data.paid,true)
})
