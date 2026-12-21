'use strict'
function setTheme(mode){
 const light=mode==='light'
 document.documentElement.dataset.theme=light?'light':'dark'
 document.querySelector('meta[name="theme-color"]').content=light?'#fbf8f1':'#000000'
 const control=document.getElementById('theme')
 if(control)control.textContent=light?'Mode sombre':'Mode clair'
}
try{setTheme(localStorage.getItem('vs-theme'))}catch{setTheme('dark')}
document.addEventListener('DOMContentLoaded',()=>{
 setTheme(document.documentElement.dataset.theme)
 document.getElementById('theme').onclick=()=>{
  setTheme(document.documentElement.dataset.theme==='light'?'dark':'light')
  try{localStorage.setItem('vs-theme',document.documentElement.dataset.theme)}catch{}
 }
})
