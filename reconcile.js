// Rapprochement manuel privé. Utilise les mêmes contrôles que le retour navigateur.
const api=require('./api/moncash')
const id=process.argv[2]
if(!/^[a-f0-9]{32}$/.test(id||'')){console.error('Indiquez une référence de commande à 32 caractères.');process.exit(1)}
api({method:'POST',headers:{origin:process.env.SITE_URL,'content-type':'application/json'},body:{action:'check',id}},{
 setHeader(){},status(n){this.code=n;return this},json(v){
 console.log(v.paid?(v.test?'Test confirmé':'Paiement confirmé'):'Non confirmé, vérifier le portail marchand',this.code||'')
 if(!v.paid)process.exitCode=1
 }
})
