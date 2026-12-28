import hudStyles from '../hud.css' with {type:'text'}
import styles from './deck.css' with {type:'text'}
import {stations,zones} from './chart.js'
import {forms} from './bodies.js'
import {profile} from './profile.js'
import {icon as basic,crest} from './panel.js'

const art={
  navigator:'M3 11l18-8-7 18-2.4-8.5z M11.6 12.5L21 3',
  fish:'M4 8C9 4 15 6 19 12C15 18 9 20 4 16L1 12Z M19 12l4-5v10z M6.5 10.5h.2 M8 6l3-3 4 4 M8 18l3 3 4-4',
  camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  accelerate:'M4 5l7 7-7 7m8-14 7 7-7 7',
  layers:'M4 6l8 5 8-5M4 13l8 5 8-5',
  silent:'M3 10h4l5-5v14l-5-5H3z M16 9l6 6m-6 0l6-6',
  bolt:'M14 2L4 14h7l-1 8 10-13h-8z',
  chart:'M2 6h5l4 6h4l3 6h4 M2 11l6 8h5',
  diamond:'M12 3l7 9-7 9-7-9z',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16',
  back:'M15 5l-7 7 7 7',forward:'M9 5l7 7-7 7',
  setup:'M4 5h5m4 0h7M4 12h9m4 0h3M4 19h1m4 0h11M9 3v4M16 10v4M6 17v4',
  view:'M2 12Q12-4 22 12Q12 28 2 12z M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  film:'M3 6q0-2 2-2h9q2 0 2 2v12q0 2-2 2H5q-2 0-2-2z M16 10l5-4v12l-5-4',
  search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0M15 15l6 6M10 7v6m-3-3h6',
  close:'M5 5l14 14M5 19L19 5',
  turn:'M9 4L4 9l5 5M4 9h10a6 6 0 1 1 0 12h-2',
  info:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 11v5m0-9v.3',
  day:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  origin:'M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0M12 1v5m0 12v5M1 12h5m12 0h5',
  lifebuoy:'M3 17q2 2 4 0t5 0 5 0 4 0M3 21q2 2 4 0t5 0 5 0 4 0M12 12V2m-4 4l4-4 4 4',
  skip:'M4 6l11 6-11 6zM19 5v14',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  dot:'M3 12h.4m8.6 0h.4m8.2 0h.4',
  step:'M6 6l8 6-8 6zM18 6v12',
  prior:'M18 6l-8 6 8 6zM6 6v12'
}
const icon=k=>art[k]?`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${art[k]}"/></svg>`:basic(k)
const btn=(id,k,title,label='',cls='')=>`<button class="${cls}" id="${id}" title="${title}" aria-label="${title}">${icon(k)}${label?'<span>'+label+'</span>':''}</button>`
const pop=(id,contents,label)=>`<dialog id="${id}" aria-label="${label}">${contents}<button class="close" aria-label="关闭">${icon('close')}</button></dialog>`

export function deck(){
  const touch=matchMedia('(pointer:coarse)').matches
  const host=document.createElement('div')
  host.id='dive'
  for(const el of document.body.children)if(el.tagName!=='SCRIPT')el.hidden=true
  document.body.append(host)
  document.title='潜水小屋 · 遨游深海'
  const root=host.attachShadow({mode:'open'})
  const $=s=>root.querySelector(s)
  const all=s=>Array.from(root.querySelectorAll(s))
  root.innerHTML=`<style>${hudStyles}
${styles}</style>
    <main>
    <section id="glass">
      <canvas id="world" aria-label="潜水小屋三维海景"></canvas>
      <div class="shade"></div><i id="pin" hidden></i>
      <div class="hud">
        <header>
          <div id="crest">
            <div id="body">
              ${crest}
              <span id="playerName">潜水小屋</span>
            </div>
            <button id="notes" aria-label="查看附近生物笔记" title="附近的生物笔记">
              <span id="title">浪下礁坪</span>
              <i id="signals" aria-hidden="true">${[0,1,2,3,4].map(()=>'<b></b>').join('')}</i>
            </button>
          </div>
          <div id="heading">
            <canvas id="compass" aria-label="航向罗盘"></canvas>
            <div id="beacon"><b></b><span id="bearing"></span></div>
          </div>
          <nav id="control" aria-label="航行工具">
            ${btn('go','navigator','自动巡游 R')}
            ${btn('photo','camera','拍照并保存图片 O')}
            ${btn('lamp','lamp','切换探照灯 L')}
            ${btn('more','setup','驾驶选项与操作说明')}
          </nav>
        </header>
        <section id="stream" aria-label="水深和地形剖面">
          <button id="readDepth" title="输入目标水深，查看航图 G">
            <span class="caption" id="region">日照层</span>
            <span class="meter"><b id="depth">3</b> m</span>
          </button>
          <div id="axis">
            <canvas id="sounder" aria-label="实际水深、海床和目标位置"></canvas>
            <input type="range" id="waterLine" min="0" max="8336" step=".1" value="3"
              aria-orientation="vertical" aria-label="拖动设定水深，向上上浮，向下下潜" title="上下拖动，前往任意深度">
            <div id="landmarks" aria-label="快速前往观赏点"></div>
            <output id="wish" hidden></output>
          </div>
          <div id="tripRow">
            ${btn('plunge','layers','沿大陆坡连续下潜 J','下潜')}
            ${btn('air','lifebuoy','浮到水面看天空 X','出水')}
          </div>
          <small id="gaugeHint">拖动潜航　点选抵达</small>
        </section>
        <div id="crosshair"><i></i></div>
        <footer>
          <div id="velocity">
            <span class="caption">${icon('bolt')}<span id="pace">航速</span></span>
            <div class="meter"><b id="speed">0.0</b> m/s</div>
            <div id="rev"><i id="throttle"></i></div>
          </div>
          <div id="helm">
            <div id="prompt" hidden></div>
            <div id="navigation">
              <button id="drift" title="暂停或继续航行 P">${icon('stop')}<span>悬停</span></button>
              <button id="moor" title="停止航行，在原地自由探索 J">停止航行</button>
            </div>
            <div id="tips">
              <span class="hint" id="riseHint"><kbd>空格</kbd>上升</span><span class="hint" id="sinkHint"><kbd>C</kbd>下降</span>
              <button id="boost" title="按住 Shift 加速"><kbd>Shift</kbd>加速</button>
              <button id="species" title="选择游动身份 B"><kbd>B</kbd>化身</button>
              <button id="view" title="切换视角 F"><kbd>F</kbd><span id="lensName">跟随</span></button>
            </div>
          </div>
          <div id="bottom">
            <span class="caption">离底高度 ${icon('chart')}</span>
            <span class="meter"><b id="alt">0</b> m</span>
            <span id="ground"></span><span id="seafloor" hidden></span>
          </div>
        </footer>
        <div class="touch">
          <div id="pad" aria-label="方向摇杆"><b></b></div>
          <div class="touchRack">${btn('up','up','上浮')+btn('dash','accelerate','按住加速')+btn('down','down','下潜')}</div>
        </div>
        <div id="zoom">
          ${btn('reset','origin','视角回正 K')}
          ${btn('in','plus','放大模型')}
          ${btn('out','minus','缩小模型')}
        </div>
        <div id="observatory">
          ${btn('leave','turn','返回游动','返回')}
          <select id="subject" aria-label="选择近观生物"></select>
          ${btn('freeze','stop','暂停或继续模型运动 P')}
          ${btn('frame','step','模型前进 1/30 秒')}
        </div>
        <button id="spawn" hidden>演示产卵</button>
        <div id="arrival">
          <div class="entry">
            <span id="opName">拖动旋转 · 滚轮或双指缩放</span><b id="phase">潜水小屋</b>
          </div>
          ${btn('skip','turn','继续驾驶','继续驾驶')}
        </div>
      </div>
      <div id="safety">
        <button id="safe" aria-label="立即回明亮浅海 Esc" title="立即回明亮浅海 Esc" hidden>${icon('lifebuoy')}浅海 <kbd>Esc</kbd></button>
        ${btn('show','hide','显示界面 Z')}
      </div>
      <div id="toast" role="status" hidden></div>
    </section>
    <aside id="compare" hidden>
      <section>
        <div class="between"><h2>实拍对照</h2>${btn('closeFilm','close','关闭对照')}</div>
        <label id="chooseFilm">YouTube<select id="films" aria-label="选择实拍片段"></select></label>
        <div id="player"></div>
        <h3 id="compareTitle"></h3><p id="observation"></p>
        <p id="review" class="minor"></p>
        <div id="cueList" aria-label="选择原片时间和模型姿态"></div>
        <p id="cueNote" class="minor" role="status"></p>
        <div id="replay" hidden>
          <div class="between">
            <button id="loop" aria-pressed="false">循环 5 秒</button>
            <span id="timecode"></span>
            <button id="anchor">回到定格</button>
          </div>
          <div class="between">
            ${btn('prior','prior','模型后退 1/30 秒')}
            <input id="scrub" aria-label="回看这段模型动作" type="range" min="0" max="150" step="1">
            ${btn('advance','step','模型前进 1/30 秒')}
          </div>
        </div>
        <div id="rate"><span>模型速度</span>
          <button data-rate=".25">¼×</button><button data-rate=".5">½×</button>
          <button data-rate="1">1×</button>${btn('rewind','turn','模型回到起点')}</div>
        <p class="minor">拖动看一圈，滚轮或双指缩放。P 暂停模型，逗号后退、句号前进，每次 1/30 秒。原片使用 YouTube 控件单独播放。</p>
        <p id="sourceDepth" class="minor"></p>
      </section>
    </aside>
    ${pop('atlas',profile(),'海底航图')}
    ${pop('forms',`
      <small>游动身份${touch?'':'　/　B'}</small>
      <h2>成为海里的谁</h2>
      <div id="school">${forms.map((f,i)=>`
        <button data-form="${i}"><canvas width="300" height="166" aria-hidden="true"></canvas>
          <strong>${f.name}</strong><span>${f.style}</span></button>`).join('')}</div>
      <p>化身座头鲸，靠近海面时${touch?'点右侧的上箭头':'按空格'}跃出。松开再按，可以再跃一次。</p>
      <p class="minor">${touch?'点底部的「视角」':'按 F'}切换第一视角与跟随。跨深度游动是想象玩法。</p>`,'选择游动身份')}
    ${pop('settings',`
      <small>潜水小屋　/　驾驶台</small>
      <h2>驾驶与视角</h2>
      <div class="choices" aria-label="选择舱位">
        <button data-seat="3">跟随</button><button data-seat="2">第一视角</button>
        <button data-seat="0">窗前</button><button data-seat="1">客厅</button><button id="ship">看艇身</button>
      </div>
      <div class="choices">
        ${btn('bright','day','切换深水亮度','明亮海域')}
        <button id="assist">增强补光</button>${btn('pause','stop','暂停或继续','暂停')}
        <button id="shallow">回浅海</button>
      </div>
      <div class="choices">
        ${btn('map','map','打开海底航图 G','海图')}
        ${btn('sound','silent','开启水声 M','水声')}
        ${btn('hide','hide','收起界面 Z','隐藏界面')}
        ${btn('inspect','search','近观生物 I','近观')}
        ${btn('film','film','并排查看 YouTube 实拍 V','实拍对照')}
      </div>
      <p id="comfort">明亮海域会持续补光。选择自然暗海后，深水中主要靠探照灯照明。</p>
      <hr>
      <dl class="keys">
        ${touch?`
        <dt>移动</dt><dd>左下摇杆控制方向，拖动画面转向，双指缩放。</dd>
        <dt>升降</dt><dd>按住右侧上下箭头穿过海面，小屋自动变形。按住双箭头加速。</dd>
        <dt>水深尺</dt><dd>拖动设定深度，点菱形直达观赏点。「下潜」沿坡游览，「出水」快速上浮。</dd>
        <dt>化身</dt><dd>点底部「化身」选动物，点「视角」切换第一视角与跟随。</dd>
        <dt>右上角</dt><dd>纸飞机巡游，相机拍照，灯光切换照明。点水中位置瞄准。</dd>
        <dt>隐藏后</dt><dd>轻点画面恢复仪表。</dd>`:`
        <dt>W A S D</dt><dd>前后左右移动，拖动画面转向。按住 Shift 加速。</dd>
        <dt>空格　C</dt><dd>上升、下降。穿过海面时小屋自动变形，按 X 可快速上浮。</dd>
        <dt>G　J　R</dt><dd>海图、连续下潜、沿观赏点巡游。移动可接管驾驶。</dd>
        <dt>B　F　K</dt><dd>变身、切换镜头、回正。滚轮或双指缩放。</dd>
        <dt>L　M　Z</dt><dd>探照灯、水声、隐藏界面。点选海中位置可瞄准。</dd>
        <dt>O　P　Esc</dt><dd>拍照、暂停或继续、退出近观或返回浅海。</dd>
        <dt>I　V</dt><dd>近观附近生物、对照实拍。</dd>`}
      </dl>
      <div class="choices"><button id="return">升空</button>
        <button id="classic">旧版潜游</button>${btn('home','home','退出潜航','回家')}</div>`,'驾驶与视角')}
    ${pop('diary',`<small id="location"></small><h2 id="logTitle"></h2><p id="logText"></p>
      <p id="logDepth"></p><div id="specimens"></div><button id="logFilm" class="primary">看实拍对照</button>`,'附近的生物笔记')}
    <div id="loading">正在准备潜水小屋…</div>
    </main>`

  let timeout
  const toast=(s,ms=2450)=>{
    clearTimeout(timeout)
    $('#toast').textContent=s;$('#toast').hidden=!s
    if(s)timeout=setTimeout(()=>$('#toast').hidden=true,ms)
  }
  const press=(el,value)=>el.setAttribute('aria-pressed',!!value)
  const glyph=(id,k,label)=>{
    const el=$(id)
    const name=el.querySelector('span')
    if(k)el.querySelector('svg').outerHTML=icon(k)
    if(name&&label)name.textContent=label
  }
  function band(index){
    all('[data-band]').forEach(b=>press(b,Number(b.dataset.band)===index))
    $('.pick h3').textContent=zones[index].name
    $('.pick p').textContent=zones[index].range+'　'+zones[index].note
    all('.port').forEach(el=>{el.hidden=stations[el.dataset.leg-1].zone!==index})
  }
  all('[data-band]').forEach(b=>b.onclick=()=>band(+b.dataset.band))
  all('dialog').forEach(d=>{
    d.querySelector('.close').onclick=()=>d.close()
    d.onclick=e=>{if(e.target===d){
      const r=d.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
    }}
  })
  return {$,all,glyph,press,toast,band,host,touch}
}

