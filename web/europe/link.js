// This city is a separate, local, self-contained release. Avoid adding its
// measured mesh and photo atlases to the regular home or the LAN page.
export function cityLink(tour=false,helm=false){
  if(typeof __CITY_LOCAL__==='undefined'||!__CITY_LOCAL__||location.protocol!=='file:')return ''
  let query=helm?'?cockpit':tour?'?tour':''
  if(document.body.classList.contains('code-world'))query+=(query?'&amp;':'?')+'code=1'
  return '<a class="soft" data-europe href="./教堂之城·飞屋旅行.html'+query+'" target="_blank" rel="noopener">教堂之城 · '+(helm?'驾驶舱':tour?'空中漫游':'布拉格与米兰')+' ↗</a>'
}

// The house stays live behind the G / T sheet. Once the player opens
// the local city in another tab, hold its last composited frame. Two
// active WebGL renderers can stall texture uploads for over a minute.
// Keep the house simulation, input, saving and networking untouched.
export function cityDeparture(dialog){
  if(typeof __CITY_LOCAL__==='undefined'||!__CITY_LOCAL__||location.protocol!=='file:')return ()=>false
  let link=null
  const resume=()=>{link=null}
  dialog.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
    link=e.target.closest?.('a[data-europe]')||null
  })
  dialog.addEventListener('close',resume)
  window.addEventListener('focus',resume)
  window.addEventListener('pageshow',resume)
  window.addEventListener('pointerdown',resume,true)
  window.addEventListener('keydown',resume,true)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()})
  return ()=>dialog.open&&!!link?.isConnected
}
