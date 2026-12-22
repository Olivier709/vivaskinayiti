'use strict'
const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s)
const money=n=>new Intl.NumberFormat('fr-FR').format(n)+' G'
const menu=$('#menu'),bag=$('#bag'),pay=$('#pay'),statusBox=$('#status')
function toggle(on){$('#navigation').classList.toggle('open',on);menu.setAttribute('aria-expanded',String(on))}
menu.onclick=()=>toggle(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus()}
})
document.addEventListener('click',e=>{if(!e.target.closest('header'))toggle(false)})

all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
all('dialog').forEach(d=>d.onclick=e=>{if(e.target===d&&e.clientX<d.getBoundingClientRect().left)d.close()})
const zoom=$('#zoom')
if(zoom){
 const light=$('#light'),views=[...all('[data-img]')]
 let current=0
 function selectPhoto(index){
  current=(index+views.length)%views.length
  const photo=views[current]
  views.forEach(el=>el.setAttribute('aria-pressed',String(el===photo)))
  $('#position').textContent=$('#view').textContent=(current+1)+' sur '+views.length
  const img=$('#zoom img')
  img.src='/assets/'+photo.dataset.img+'-1600.jpg'
  img.alt=$('h1').textContent+' Ausreson vue '+(current+1)
  if(light.open){
   $('#light img').src=img.src
   $('#light img').alt=img.alt
  }
 }
 views.forEach((b,i)=>b.onclick=()=>selectPhoto(i))
 zoom.onclick=()=>{light.showModal();selectPhoto(current)}
 all('[data-step]').forEach(b=>b.onclick=()=>selectPhoto(current+Number(b.dataset.step)))
 for(const area of [light,$('.gallery')]){
  area.addEventListener('keydown',e=>{
   if(!['ArrowRight','ArrowLeft'].includes(e.key))return
   e.preventDefault()
   selectPhoto(current+(e.key==='ArrowRight'?1:-1))
   if(views.includes(e.target))views[current].focus()
  })
 }
 for(const surface of [zoom,$('#light img')]){
  let touch
  surface.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
  surface.addEventListener('touchend',e=>{
   if(!touch)return
   const dx=e.changedTouches[0].clientX-touch.clientX
   if(Math.abs(dx)<48||Math.abs(dx)<Math.abs(e.changedTouches[0].clientY-touch.clientY))return
   if(e.cancelable)e.preventDefault()
   selectPhoto(current+(dx<0?1:-1))
  })
 }
}
let quantity=1
function updateQuantity(){
 $('#quantity').value=quantity
 $('#unit').textContent=quantity===1?'1 flacon':quantity+' flacons'
 $('#subtotal').textContent=money(quantity*Number(add.dataset.price))
 $('#quickPrice').textContent=$('#unit').textContent+'  '+$('#subtotal').textContent
 all('[data-q]').forEach(b=>b.disabled=quantity+Number(b.dataset.q)<1||quantity+Number(b.dataset.q)>20)
}
all('[data-q]').forEach(b=>b.onclick=()=>{quantity=Math.max(1,Math.min(20,quantity+Number(b.dataset.q)));updateQuantity()})
let catalog,cart={},pending=false,ready=false
const params=new URLSearchParams(location.search)
const valid=n=>Number.isInteger(n)&&n>0&&n<=20
function sync(){
 try{localStorage.setItem('vs-cart',JSON.stringify(cart))}catch{}
 $('#count').textContent=Object.values(cart).reduce((a,b)=>a+b,0)
}
const direct=$('#direct'),fallback=$('.fallback')
function resetPayment(){
 pay.hidden=true
 direct.hidden=!ready
 direct.setAttribute('aria-expanded','false')
 pay.querySelector('[type=checkbox]').checked=false
}
direct.onclick=()=>{
 if(!ready||pending)return
 direct.hidden=true
 direct.setAttribute('aria-expanded','true')
 pay.hidden=false
 pay.elements.name.focus()
}
function render(){
 if(!pending)resetPayment()
 $('#limit').textContent=''
 $('#copyResult').textContent=''
 $('#orderText').hidden=true
 const entries=Object.entries(cart)
 $('#lines').innerHTML=entries.map(([k,q])=>`<div class="line"><img src="/assets/${catalog[k].images[0]}-190.jpg" alt=""><div><b>${catalog[k].name}</b><br>${money(q*catalog[k].price)}<div class="qty"><button aria-label="Diminuer ${catalog[k].name}" data-key="${k}" data-change="-1">Moins</button><output>${q}</output><button aria-label="Augmenter ${catalog[k].name}" data-key="${k}" data-change="1">Plus</button></div></div><button data-key="${k}" data-change="-20">Retirer</button></div>`).join('')||'<p>Votre panier est vide</p><a href="/#collection" class="btn black">Voir les produits</a>'
 $('#checkout').hidden=!entries.length
 $('#sum').textContent=money(entries.reduce((a,[k,q])=>a+q*catalog[k].price,0))
 sync()
}
$('#lines').onclick=e=>{
 const b=e.target.closest('[data-key]')
 if(!b||pending)return
 const k=b.dataset.key
 cart[k]=Math.min(20,cart[k]+Number(b.dataset.change))
 if(cart[k]<=0)delete cart[k]
 render()
}
function openBag(){
 toggle(false)
 if(!catalog){$('#checkout').hidden=true;$('#lines').textContent='Catalogue en cours de chargement\nRéessayez dans un instant'}
 else render()
 if(!bag.open){bag.showModal();bag.scrollTop=0}
}
$('#basket').onclick=openBag
const add=$('[data-add]')
if(add){
 updateQuantity()
 $('#quickAdd').onclick=()=>add.click()
 const quick=$('.quick')
 function updateQuick(){
  quick.hidden=add.getBoundingClientRect().bottom>0||$('.related').getBoundingClientRect().top<innerHeight*0.65
 }
 window.addEventListener('scroll',updateQuick,{passive:true})
 window.addEventListener('resize',updateQuick)
 updateQuick()
}
if(add)add.onclick=()=>{
 if(!catalog||pending)return openBag()
 const k=add.dataset.add
 const total=(cart[k]||0)+quantity
 cart[k]=Math.min(20,total)
 openBag()
 if(total>20)$('#limit').textContent='Maximum 20 par produit\nContactez VivaSkin pour une commande en gros'
}
function orderSummary(){
 const lines=Object.entries(cart).map(([k,q])=>q+' '+catalog[k].name+'  '+money(q*catalog[k].price))
 return ['Bonjour VivaSkin Ayiti','Je souhaite commander',...lines,'Total hors livraison  '+$('#sum').textContent,'Merci de confirmer la disponibilité et les frais de livraison'].join('\n')
}
$('#copyOrder').onclick=async()=>{
 const text=orderSummary(),manual=$('#orderText')
 try{
  await navigator.clipboard.writeText(text)
  manual.hidden=true
  $('#copyResult').textContent='Commande copiée  Collez le texte dans un message privé et ajoutez votre commune'
 }catch{
  manual.hidden=false;manual.value=text;manual.select()
  $('#copyResult').textContent='Copiez le texte et ajoutez votre commune dans votre message privé'
 }
}
const form=$('#contact')
function initContact(){
 if(!form)return
 if(['livraison','gros','info','suivi'].includes(params.get('objet')))form.elements.objet.value=params.get('objet')
 const keys=Object.keys(cart)
 if(keys.length===1)form.elements.produit.value=catalog[keys[0]].name
 if(keys.length&&params.get('objet')==='livraison'){
 form.elements.message.value='Bonjour VivaSkin Ayiti\nJe souhaite commander '+keys.map(k=>cart[k]+' '+catalog[k].name).join(' et ')+'\nMerci de confirmer le stock et les frais de livraison pour la commune de '
 }
 form.onsubmit=async e=>{
 e.preventDefault()
 const {message,objet,produit}=form.elements
 const text=objet.selectedOptions[0].text+'  '+produit.value+'\n'+message.value.trim()
 try{await navigator.clipboard.writeText(text);$('#copied').textContent='Demande copiée\nCollez votre demande dans un message privé à VivaSkin sur Instagram'}
 catch{$('#manual').hidden=false;$('#manual').value=text;$('#manual').select();$('#copied').textContent='Copiez le texte puis envoyez votre message sur Instagram'}
 }
}
async function api(data){
 const r=await fetch('/api/moncash',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!r.ok)throw Error('unavailable')
 return r.json()
}
pay.onsubmit=async e=>{
 e.preventDefault()
 if(pending||!ready)return
 const customer=Object.fromEntries(new FormData(pay))
 if(!/^(509)?[0-9]{8}$/.test(customer.phone.replace(/[+ ()-]/g,''))||customer.name.trim().length<2||customer.city.trim().length<2){statusBox.textContent='Vérifiez votre nom ainsi que votre commune et les 8 chiffres du numéro haïtien';return}
 pending=true
 $('#paybtn').disabled=true
 statusBox.textContent='Ouverture de MonCash'
 try{
 const {url,id}=await api({action:'create',cart,customer})
 sessionStorage.setItem('vs-order',JSON.stringify({id,cart}))
 location.assign(url)
 }catch{statusBox.textContent='MonCash indisponible\nContactez VivaSkin avant de réessayer';pending=false;$('#paybtn').disabled=false}
}
async function receipt(){
 if(params.get('retour')!=='moncash'&&!params.has('transactionId'))return
 const area=$('#receipt')
 area.hidden=false
 area.textContent='Vérification du paiement auprès de MonCash'
 try{
 const order=JSON.parse(sessionStorage.getItem('vs-order'))
 const result=await api({action:'check',id:order.id})
 if(!result.paid)throw Error()
 if(JSON.stringify(order.cart)===JSON.stringify(cart)){cart={};render()}
 area.textContent=(result.test?'TEST  ':'')+'Paiement confirmé  Commande '+order.id+'\nConservez cette référence pour le suivi'
 }catch{area.textContent='Paiement non confirmé\nVérifiez votre historique MonCash et contactez VivaSkin avant de payer à nouveau'}
}
async function start(){
 catalog=await (await fetch('/catalog.json')).json()
 try{const saved=JSON.parse(localStorage.getItem('vs-cart'));for(const k of Object.keys(catalog))if(valid(saved?.[k]))cart[k]=saved[k]}catch{}
 render();initContact();receipt()
 statusBox.textContent='Vérification de la disponibilité de MonCash'
 try{
 const config=await (await fetch('/api/moncash')).json()
 if(config.enabled!==true)throw Error('disabled')
 ready=true;direct.hidden=false
 fallback.classList.add('outline')
 fallback.textContent='Vérifier la livraison'
 const method=$('[data-method]')
 if(method)method.textContent=config.test?'MonCash en mode test':'Paiement par MonCash dans le panier'
 statusBox.textContent=config.test?'Mode test MonCash  Aucun paiement réel':''
 if(config.test)direct.textContent='Tester MonCash'
 }catch{
 $('#orderCopy').hidden=false
 const method=$('[data-method]')
 if(method)method.textContent='Commande par message Instagram et livraison à convenir'
 statusBox.textContent='Copiez votre commande puis envoyez le texte à VivaSkin en message privé sur Instagram'
 }
}
start().catch(()=>{$('#lines').textContent='Catalogue indisponible\nContactez VivaSkin'})
