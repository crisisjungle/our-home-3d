// Shared by the home, airship, Iceland and standalone city builds.
// Keep this independent of the apartment DOM and the WebGL scene graph.
const paths={
 code:'M7 6 1 12l6 6M17 6l6 6-6 6M14 3l-4 18',
 lights:'M9 18H15M10 21H14M9 15C9 13 5 12 5 8.7a7 7 0 0 1 14 0c0 3.3-4 4.3-4 6.3Z',
 trash:'M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17',
 star:'M12 2 15 8.5 22 9.5 17 14.5 18.2 21.6 12 18.2 5.8 21.6 7 14.5 2 9.5 9 8.5Z',
  lift:'M12 17C6 17 4.5 11.6 4.5 8.8a7.5 7.5 0 0 1 15 0c0 2.8-1.5 8.2-7.5 8.2Zm0 0-1.6 2h3.2zm0 2c1.8 1.6-2.7 2.3-1 4M8.7 9h6.6M12 5.7v6.6',
  snip:'M9 6a3.25 3.25 0 1 1-6.5 0A3.25 3.25 0 1 1 9 6Zm0 12a3.25 3.25 0 1 1-6.5 0A3.25 3.25 0 1 1 9 18ZM8.4 8l12.8 11M8.4 16 21.2 5M12 12h.2',
  air:'M2 9h12a3 3 0 1 0-3-3M4 13h14a3 3 0 1 1-3 3M2 17h5a2.5 2.5 0 1 1-2.5 2.5',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5m0-15.6-1.5 1.5M5.7 18.3l-1.5 1.5',
  frame:'M3 9V4h6m6 0h6v5M3 15v5h6m6 0h6v-5M4 16l5-5 4 4 3-3 4 4',
  ascend:'M5 12l7-7 7 7M12 5v14',boost:'M5 13l7-7 7 7M5 19l7-7 7 7',
  back:'M4 8h10a6 6 0 1 1 0 12h-4M9 3 4 8l5 5',
  hold:'M8 5v14M16 5v14',play:'M7 4l13 8-13 8z',
  yoke:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM3 10l9 3 9-3M12 13v8M10 8h4',
  house:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
  center:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M12 8v8m-4-4h8',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  invite:'M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 20a6 6 0 0 1 12 0m4-13v8m-4-4h8',
  guide:'M3 11l18-8-7 18-2.4-8.5zM11.6 12.5L21 3',
  skim:'M2 16q2 2 4 0t4 0 4 0 4 0 4 0M3 9h17M15 4l5 5-5 5',
  dive:'M4 5l8 6 8-6M4 12l8 6 8-6M5 22h14',
  bolt:'M14 2L4 14h7l-1 8 10-13h-8z',alt:'M2 18h20M5 13l7-8 7 8',
  roof:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M8 13l4-4 4 4',
  settings:'M2 6h4m6 0h10M2 18h10m6 0h4M12 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  flow:'M3 17q2 2 4.5 0t4.5 0 4.5 0 4.5 0M3 21q2 2 4.5 0t4.5 0 4.5 0 4.5 0M12 2C10 6 7 8 7 10a5 5 0 0 0 10 0c0-2-3-4-5-8Z',
  window:'M3 20V5h18v15zM12 5v15M3 11h18M1 20h22',
  walk:'M16 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5 13l2-4 5-2 4 5 4 1M12 7l-2 8-5 6m5-7 5 3 1 5',
  run:'M18 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5 10l4-3 5 1 3 5 5-2m-8-3-5 7-7-1m7 1 5 2-3 5',
  land:'M2 20h20M12 2v13M5 8l7 7 7-7',
  shutter:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 2l5 9m4 5H11m1 6-5-9M3 8h10M3 16l5-8m8 8 5-8',
  close:'M5 5l14 14M19 5 5 19',
  sky:'M3 5Q3 3 5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19ZM3 16L9 10L14 15L17 12L21 16M15 7a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
 flight:'M9 16C-6 0 30 0 15 16H9ZM8 12H16M10 16V19M14 16V19M9 19H15V22H9ZM12 4C8 7 10 12 12 16C14 12 16 7 12 4',
 pulse:'M2 13H7L10 4L14 20L17 10L19 13H22',
 shop:'M5 7H19L21 21H3ZM9 9V6A3 3 0 0 1 15 6V9M9 14H15M12 11V17',
 bin:'M3 6H21M5 6L6 21H18L19 6M9 6V3H15V6M10 10V17M14 10V17',
 home:'M3 10 12 3 21 10V20H15V14H9V20H3Z M7 4V7',
 nav:'M9 20 3 17V4L9 7 15 4 21 7V20L15 17Z M9 7V20 M15 4V17',
 camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 down:'M6 9 12 15 18 9',
 first:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15M9 12a3 3 0 1 1 6 0a3 3 0 1 1-6 0',
 third:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15M9 10a3 3 0 1 1 6 0a3 3 0 0 1-6 0M7 18C7 12 17 12 17 18',
 face:'M19 11V15C19 23 5 23 5 15V9C5 5 8 3 12 3M5 11C8 11 10 9 11 7L14 10M9 13V14M15 13V14M10 17Q12 18 14 17M18 2Q18 6 22 6Q18 6 18 10Q18 6 14 6Q18 6 18 2Z',
 reset:'M4 5V11H10M4 11A8 8 0 1 1 6 18',
 box:'M12 2 21 7 21 17 12 22 3 17 3 7ZM3 7 12 12 21 7M12 12V22M7 4.8 16 9.8',
 help:'M3 12a9 9 0 1 1 18 0a9 9 0 1 1-18 0M9 9C9 5 16 5 15 9S12 11 12 14M12 17V17.2',
 mute:'M3 9H7L12 4V20L7 15H3ZM16 10 21 15M16 15 21 10',
 sound:'M3 9H7L12 4V20L7 15H3ZM15 9Q18 12 15 15M18 5Q24 12 18 19'
}
const $=id=>document.getElementById(id)
export function glyph(id){
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[id]}"/></svg>`
}
export const wings=`<svg class="wings" aria-hidden="true" viewBox="0 0 48 40">
      <path d="M14 14 2 10l6 9 12 6m-14-9 9 3M10 23l5 5 5 1M34 14l12-4-6 9-12 6m14-9-9 3m5 4-5 5-5 1"/>
      <path d="M20 24C5 1 43 1 28 24M22 21Q17 8 24 7q7 1 2 14M18 28l6-6 6 6m-10 0v5h8v-5"/>
      <path class="spark" d="m24 1 2 2-2 2-2-2zm0 25 2 2-2 2-2-2z"/>
    </svg>`

export const keyHints=pairs=>pairs.map(([key,label])=>`<span><kbd>${key}</kbd>${label}</span>`).join('')
export const action=(id,icon,title,label='',attributes='')=>
  `<button id="${id}" title="${title}" aria-label="${title}" ${attributes}>${glyph(icon)}${id==='park'?glyph('play'):''}<span data-caption>${label}</span></button>`

// Repeat a quarter turn beyond each end so crossing north is seamless.
// The marks move under a fixed index. No layout reads on a turn.
export function compassTape(id='compass'){
  const names=['N','NE','E','SE','S','SW','W','NW']
  const marks='<i></i>'.repeat(9)
  return `<div class="heading">
    <div class="scale"><div id="direction-tape" aria-hidden="true">
      ${[...names.slice(6),...names,...names.slice(0,2)].map(side=>`<span data-side="${side}">${marks}</span>`).join('')}
    </div></div>
    <output class="bearing" id="${id}" aria-label="航向" aria-live="off"></output>
  </div>`
}

export function setBearing(angle,id='compass',text=String(angle).padStart(3,'0')+'°',root=document){
  const output=root.getElementById(id)
  if(output.textContent===text)return
  output.textContent=text
  root.getElementById('direction-tape').style.transform='translateX('+(-angle/1.5)+'%)'
}

export function write(id,value){
  const el=$(id)
  const node=el?.tagName==='BUTTON'?el.querySelector('[data-caption]')||el:el
  if(node&&node.textContent!==value)node.textContent=value
}
export function labelAction(id,title){
  const el=$(id)
  el.title=title
  if(el.hasAttribute('aria-label'))el.setAttribute('aria-label',title)
}
