import hudStyles from '../hud.css' with {type:'text'}
import {keyHints,compassTape} from '../hud.js'

export const crest=`<svg viewBox="0 0 46 38" class="emblem" aria-hidden="true">
                <path d="M3 13l10 2 10 7 10-7 10-2-6 7-9 4-5 7-5-7-9-4zM7 10l8 2L23 6l8 6 8-2M24 28v6M23 3v1"/>
                <path class="solid" d="M18 14l5-4 5 4v3l-5 3-5-3Z"/>
              </svg>`

const icons={
  lamp:'M4 5h4l5 4v6l-5 4H4z M16 8l4-3 M17 12h5 M16 16l4 3',
  sound:'M3 10h4l5-5v14l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  hide:'M3 9V4h5 M16 4h5v5 M21 15v5h-5 M8 20H3v-5',
  home:'M3 11l9-8 9 8 M5 10v10h5v-6h4v6h5V10',
  go:'M6 4l13 8-13 8z',stop:'M8 5v14 M16 5v14',
  up:'M5 16l7-8 7 8',down:'M5 8l7 8 7-8'
}
export const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
const button=(id,title)=>`<button id="${id}" aria-label="${title}" title="${title}">${icon(id)}</button>`
export function panel(){
  const host=document.createElement('div')
  host.id='dive'
  for(const el of document.body.children)if(el.tagName!=='SCRIPT')el.hidden=true
  document.body.append(host)
  document.title='遨游深海 · 我们的家'
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>${hudStyles}
  :host{position:fixed;inset:0;background:#010e1b;color:var(--paper);font:14px/1.45 var(--sans);touch-action:none}
  [hidden]{display:none!important}
  *{box-sizing:border-box}
  canvas,.hud,.shade{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
  canvas{cursor:grab}canvas:active{cursor:grabbing}
  .shade{pointer-events:none;background:linear-gradient(#00142965,transparent 21%,transparent 75%,#00091675)}
  .hud{transition:opacity .25s}
  .quiet{opacity:0;visibility:hidden}
  .hud .emblem{width:42px;height:38px}
  .emblem .solid{stroke:none;fill:var(--gold)}
  .hud .row,nav,#keys,#depth-gauge,#go{position:absolute}
  .row{display:flex;top:var(--top);right:calc(var(--edge) - 7px)}
  .row button{width:var(--cell);padding:0}
  button[aria-pressed=true]::after{content:"";position:absolute;bottom:1px;left:50%;width:10px;height:1px;background:var(--gold);transform:translateX(-50%)}
  #keys{top:calc(var(--top) + 41px);left:50%;transform:translateX(-50%)}
  #depth-gauge{bottom:var(--base);left:var(--edge);display:grid;gap:6px}
  #go{bottom:var(--base);right:calc(var(--edge) - 7px)}
  #go svg{width:17px}
  nav{display:flex;align-items:center;justify-content:center;bottom:var(--base);left:50%;transform:translateX(-50%);gap:12px}
  #pad,#vertical{display:none}
  #loading{position:absolute;inset:0;display:grid;place-content:center;background:#001426;letter-spacing:.22em}
  @media(pointer:coarse),(max-width:940px){
    #keys{display:none}
    #pad,#vertical{display:grid;position:absolute;bottom:max(22px,var(--base))}
    #pad{pointer-events:auto;touch-action:none;place-items:center;left:var(--edge);width:86px;height:86px;border-radius:50%;background:#0c18292e;border:1px solid #ffffff8a}
    #pad b{width:34px;height:34px;background:#f7fafde0;border-radius:50%;box-shadow:0 2px 15px #0a101f59}
    #vertical{right:var(--edge);gap:5px}
    #vertical button{touch-action:none;height:43px;width:46px}
    #depth-gauge{bottom:calc(var(--base) + 118px)}
    #go{bottom:calc(var(--base) + 44px);right:50%;transform:translateX(50%)}
    nav{gap:2px}
  }
  @media(max-width:610px){
    .hud .emblem{width:30px}
    .hud .scene-title{max-width:none}
    .hud .heading{top:calc(var(--top) + 58px);width:200px}
    #pad,#vertical{bottom:calc(var(--base) + 54px)}
    #depth-gauge{bottom:calc(var(--base) + 159px)}
    #go{right:calc(var(--edge) - 6px);bottom:calc(var(--base) + 159px);transform:none}
    nav{gap:5px}
  }
  @media(max-height:465px){
    #depth-gauge{gap:1px}
    #depth-gauge .reading output{font-size:26px}
    #depth-gauge .throttle{display:none}
    #pad,#vertical{bottom:var(--base)}
    #depth-gauge,#go{bottom:calc(var(--base) + 95px)}
    .hud .heading{top:var(--top)}
    @media(max-width:610px){.hud .heading{display:none}}
  }
  @media(prefers-reduced-motion:reduce){.hud{transition:none}}
  </style>
  <canvas aria-label="深海三维漫游"></canvas><div class="shade"></div>
  <div class="hud scene-ui">
    <div class="logbook">${crest}<div><b class="scene-title">遨游深海</b><div class="miles" id="station"></div></div></div>
    ${compassTape()}
    <div class="row">${button('sound','水听器 · M')}${button('lamp','探照灯 · L')}${button('hide','隐藏界面 · Z 或轻点画面恢复')}${button('home','回家')}</div>
    <div id="keys" class="key-hints">${keyHints([['WASD','游动'],['空格 / C','升降'],['Shift','加速'],['拖动','环视']])}</div>
    <div id="depth-gauge">
      <span class="caption">${icon('down')}水深</span>
      <div class="reading"><output id="depth" aria-live="off" aria-label="水深，米">15.0</output> m</div>
      <div class="throttle"><i id="depth-bar" class="meter-fill"></i></div>
    </div>
    <nav aria-label="直达潜点"><button>鲸歌</button><button>水母</button><button>螺旋</button><button>黑烟囱</button></nav>
    <button id="go" title="开始或停止自动潜航 · R"></button>
    <div id="pad"><b></b></div><div id="vertical">${button('up','上浮')}${button('down','下潜')}</div>
  </div><div id="loading">正在入水…</div>`
  return id=>root.querySelector(id)
}
