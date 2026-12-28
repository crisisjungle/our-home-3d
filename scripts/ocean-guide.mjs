// Build the two offline field guides from the public single-file application.
// Preview pixels come only from our WebGL canvas, with networking disabled.
import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {stations,zones} from '../web/ocean/chart.js'
import {watchLink} from '../web/ocean/footage.js'
import {posePairs,stamp} from '../web/ocean/cues.js'
const file=n=>new URL('../'+n,import.meta.url)
const book='潜水小屋·场景与实拍图册.html',list='潜水小屋·实拍看片单.html'
const css=await readFile(new URL('ocean-guide.css',import.meta.url),'utf8')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(s,focus,f,cue)=>'我们的家.html?'+esc(new URLSearchParams({
  station:s.id,...(Number.isInteger(focus)?{focus}:{}),...(f?{video:f.video}:{}),...(Number.isInteger(cue)?{cue}:{})
}).toString())+'#ocean'
const openLink=(url,txt,cls='')=>`<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${url}">${esc(txt)}</a>`
const films=stations.flatMap(s=>s.films)
const verified=films.filter(f=>f.checked)
const stats={
  films:films.length,reviewed:verified.length,points:verified.flatMap(f=>posePairs(f.video)).length,
  samples:verified.reduce((a,f)=>a+f.checked.split('、').length,0)
}
const depth=s=>s.depth.toLocaleString('en-US')+' m'
const depthKind=s=>s.record||'航图示意水深'
const note=s=>[s.remote?'远程记录':'',s.big?'大型动物远景':''].filter(Boolean).join(' · ')
// Select poses by actual linkage travel on a piloted descent. No timed intro.
const frames=[
  [0,'飞屋临海'],[.91,'展开浮筒'],[1.96,'收拢气球'],[3.22,'放下螺旋桨'],[4.56,'升起潜望镜'],[9.97,'潜入珊瑚礁']
]
const leap=[[.1,'水下蓄力'],[.55,'破开水面'],[1.03,'展开胸鳍'],[1.84,'侧身腾空'],[2.63,'俯身回扎'],[3.31,'浪花散开']]
// Selected frames favour the orientation of the body or the spacing of a school.
const clock=[0,0,1.8,.05,.52,5.9,.24,.25,.45,1.48,2.5,4,0,1.35,2.5,2.5,.5,2.1,3,3,2,0,2.57,4.75]
const focusTime={'1/1':1,'2/0':2.1,'2/1':.41,'2/3':3.2,'3/0':0,'4/4':7.2,
  '5/0':0,'5/2':3,'6/0':.2,'6/4':0,'7/5':0,'8/1':4,'8/2':0,'9/1':1,'13/1':3.4,'22/1':19}
const lead=[0,-1,0,0,4,-1,1,-1,-1,-1,0,0,0,0,-1,-1,0,0,-1,-1,0,0,-1,0]
async function capture(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const errors=[],views=[],intro=[],jump=[],poses={}
  try{
    const p=await browser.newPage({viewport:{width:720,height:450},deviceScaleFactor:1})
    await p.context().setOffline(true)
    p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
    await p.goto(file('我们的家.html').href+'#ocean-qa')
    await p.waitForFunction(()=>window.ocean)
    const current=await p.evaluate(async()=>{
      ocean.run(false);await ocean.home
      return ocean.stations
    })
    assert.deepEqual(JSON.parse(JSON.stringify(current)),JSON.parse(JSON.stringify(stations)),'Rebuild the single-file home before generating the atlas')
    await p.evaluate(()=>{ocean.goto(1);ocean.changeSeat(3)})
    await p.keyboard.down('Space')
    const airborne=await p.evaluate(()=>{
      for(let i=0;i<110&&ocean.pilot.position.y<2.8;i++)ocean.step(1/24)
      return ocean.pilot.gear.flying
    })
    assert.ok(airborne)
    await p.keyboard.up('Space')
    await p.keyboard.down('c')
    for(const [stroke,name] of frames){
      const src=await p.evaluate(stroke=>{
        for(let i=0;ocean.gear<stroke&&i<192;i++)ocean.step(1/36)
        if(ocean.gear<stroke)throw Error('Unreachable travel '+stroke)
        ocean.draw()
        return ocean.renderer.domElement.toDataURL('image/webp',.83)
      },stroke)
      assert.ok(src.length>2800,name)
      intro.push({src,name})
    }
    await p.keyboard.up('c')
    await p.evaluate(()=>{ocean.goto(1);ocean.become(6);ocean.draw()})
    await p.keyboard.down('Space')
    for(const [t,name] of leap){
      const src=await p.evaluate(t=>{
        while(ocean.time<t-1e-6)ocean.step(1/30)
        return ocean.renderer.domElement.toDataURL('image/webp',.83)
      },t)
      assert.ok(src.length>2800,name)
      jump.push({src,name})
    }
    await p.keyboard.up('Space')
    await p.evaluate(()=>{ocean.goto(1);ocean.become(0);ocean.changeSeat(2)})
    for(const station of stations){
      const {id}=station
      const cues=station.films.flatMap(f=>posePairs(f.video).map(([start])=>[f.video,start]))
      const {items:group,pictures}=await p.evaluate(({id,time,focusTime,cues})=>{
        const capture=()=>ocean.renderer.domElement.toDataURL('image/webp',.846)
        ocean.goto(id);ocean.changeSeat(2);ocean.pose(time)
        const items=[{label:'周边全景',src:capture(),focus:-1,film:id===7?1:0}]
        const targets=ocean.patch.targets
        targets.forEach(({label,source},i)=>{
          ocean.look(i);ocean.pose(focusTime[id+'/'+i]??time)
          items.push({label,src:capture(),focus:i,film:source})
        })
        if(id===6){
          ocean.match('fp4KhFJzliI',39)
          items.push({label:'卵束上浮',src:capture(),focus:2,film:3,cue:39})
        }
        if(id===1){
          ocean.look(-1);ocean.changeSeat(1);ocean.pose(1)
          items.push({label:'客厅观景窗',src:capture(),seat:1,focus:-1,film:0})
        }
        const screen=document.createElement('canvas')
        screen.width=448;screen.height=280
        const ctx=screen.getContext('2d'),pictures={}
        ocean.changeSeat(2)
        for(const [video,start] of cues){
          ocean.match(video,start)
          ctx.drawImage(ocean.renderer.domElement,0,0,screen.width,screen.height)
          pictures[video+'/'+start]=screen.toDataURL('image/webp',.81)
        }
        return {items,pictures}
      },{id,time:clock[id],focusTime,cues})
      Object.assign(poses,pictures)
      for(const v of group){
        assert.ok(v.src.startsWith('data:image/webp;base64,')&&v.src.length>1250,id+' '+v.label)
        assert.ok(station.films[v.film]?.checked,id+' '+v.label)
      }
      views.push(group)
    }
    assert.deepEqual(errors,[])
    assert.equal(Object.keys(poses).length,stats.points)
    return {intro,jump,views,poses}
  }finally{await browser.close()}
}

const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const icons={
  route:svg('M3 11l18-8-7 18-2.4-8.5z M11.6 12.5L21 3'),
  search:svg('M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0M15 15l6 6'),
  target:svg('M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0M12 1v5m0 12v5M1 12h5m12 0h5'),
  play:svg('M6 4v16l13-8z'),
  open:svg('M5 9l7 7 7-7'),
  film:svg('M2 5h13v14H2z M15 10l7-4v12l-7-4')
}
function toolbar(gallery){
  return `<nav aria-label="手册导航"><div>
    <a class="brand" href="${book}" aria-label="潜水小屋图册">
      <svg viewBox="0 0 46 38" aria-hidden="true">
        <path d="M3 13l10 2 10 7 10-7 10-2-6 7-9 4-5 7-5-7-9-4zM7 10l8 2L23 6l8 6 8-2M24 28v6M23 3v1"/>
        <path fill="currentColor" stroke="none" d="M18 14l5-4 5 4v3l-5 3-5-3Z"/>
      </svg><span>潜水小屋</span>
    </a>
    <a href="${book}" ${gallery?'aria-current="page"':''}>潜航图册</a>
    <a href="${list}" ${gallery?'':'aria-current="page"'}>实拍片单</a>
    <a class="go" target="_blank" rel="noopener noreferrer" href="遨游深海.html">${icons.route}开始潜航</a>
  </div></nav>`
}
function cover(gallery,art){
  const station=stations[gallery?3:0],view=art.views[station.id-1].find(v=>v.focus===(gallery?4:0))
  const copy=gallery?`<small>${zones.length} 个深度带　/　${stations.length} 个观测坐标</small>
    <h1>从礁坪到海沟</h1>
    <p>驾驶小屋穿过海面，化身座头鲸纵身跃起，或沿着大陆架游向 8,336 米深的海沟。</p>
    <a class="jump" href="#chart">按水深探索 ${icons.open}</a>`:
    `<small>YouTube　/　${stats.films} 条参考录像</small>
    <h1>实拍看片单</h1>
    <p>点时码看 YouTube 原片，点图定格三维模型。选<span>「循环 5 秒」</span>反复看动作。原片和模型各自计时。</p>
    <div class="counts"><span><b>${stats.reviewed}</b> 条已抽查</span><span><b>${stats.samples}</b> 处时间记录</span><span><b>${stats.points}</b> 组姿态对照</span></div>`
  return `<header class="hero"><div>${copy}</div>
    <a class="cover" href="${link(station,view.focus)}" target="_blank" rel="noopener" aria-label="进入模型，${view.label}">
      <img width="720" height="450" src="${view.src}" alt="${view.label}的三维模型">
      <span>${icons.target}模型 · ${view.label}　/　${depth(station)} ↗</span>
    </a>
  </header>`
}
function guide(gallery,art){
  const strip=(label,shots)=>`<div class="strip" aria-label="${label}">${shots.map(({src,name},i)=>
    `<figure><img loading="lazy" src="${src}" width="720" height="450" alt="${name}"><figcaption>0${i+1}　${name}</figcaption></figure>`).join('')}</div>`
  const intro=gallery?`${strip('飞屋穿过海面',art.intro)}
    <p>空格上升，<kbd>C</kbd> 下降。按住 <kbd>W</kbd> 向前飞，穿过海面时小屋自动变形。变到一半也能调头。按 <kbd>Shift</kbd> 加速，<kbd>X</kbd> 快速上浮。</p>
    <p>拖左侧水深尺升降，点菱形直达观赏点。按 <kbd>G</kbd> 看全部 23 个坐标，<kbd>R</kbd> 逐站巡游，<kbd>J</kbd> 沿坡下潜。沿途有 13 处会减速，拖动画面就能自己转向。按 <kbd>WASD</kbd>、空格或 <kbd>C</kbd> 接管。</p>
    <p>按 <kbd>B</kbd> 选小屋或八种动物。按 <kbd>F</kbd> 换视角，<kbd>O</kbd> 拍照，<kbd>L</kbd> 切换灯光，<kbd>M</kbd> 开关声音，<kbd>P</kbd> 暂停或继续。</p>`:
    `<p>先看鱼鳍、触手与躯体的连接，再看转向、摆尾和随流弯曲。时间来自建模时的 YouTube 实播抽查，缓冲或剪辑可能带来几秒偏差。看不清运动细节的镜头只比较外形或生境。</p>`
  const source='https://www.youtube.com/watch?v=y-j_T9d0o5g&amp;t='
  const maui=(s,text)=>openLink(source+s+'s',text+' ↗')
  return `<details class="guide">
    <summary>${gallery?icons.film:icons.target}<strong>${gallery?'飞屋入海与鲸跃':'怎样比对实拍和模型'}</strong>
      <span>${gallery?'查看操作和两组实机连拍。':'图片均为模型定格，原片需联网观看。'}</span>${icons.open}</summary>
    <div>${intro}
      <p class="leap"><strong>座头鲸出水</strong>　${openLink('我们的家.html?body=whale#ocean','化身座头鲸 ↗')}　靠近海面时按空格起跳，松开后可以再跃。点左侧「观鲸」能看到幼鲸跃出，游回母鲸身边。</p>
      ${strip('座头鲸破浪腾跃',art.jump)}
      <p>补充动作参考 · 毛伊岛座头鲸慢镜头（Fplus J）。${maui(87,'1:27 吻端破水')}、${maui(96,'1:36 胸鳍带水')}、${maui(114,'1:54 侧翻')}、${maui(129,'2:09 白浪展开')}。原片中鲸侧身落水，游戏加大腾跃高度，让鲸头先入水。该片单列在观测点录像之外。</p>
      <p>这条虚构航线把不同海域的观测坐标连在一起。图中分别标明航图示意水深和有记录的实拍水深。跨深度游动属于想象玩法。单一机位无法确定背面、精确大小和运动速度。</p>
    </div>
  </details>`
}
function filter(){
  return `<section class="filters" id="chart" aria-label="筛选观测坐标">
    <div id="bands">${['全部',...zones.map(s=>s.name)].map((l,i)=>`<button type="button" data-zone="${i-1}" aria-pressed="${i===0}">${l}</button>`).join('')}</div>
    <label>${icons.search}<input type="search" placeholder="物种、水深、影片" aria-label="搜索观测坐标、物种、影片或水深"></label>
    <span class="summary" role="status" aria-live="polite"></span>
  </section>
  <p id="empty" hidden>这个范围里没有匹配的观测坐标。<button type="button">清除筛选</button></p>`
}

// Keep recorded ranges intact. A link to a range seeks to its opening second.
function checks(f){
  return f.checked.split('、').map(label=>{
    const [,minutes,seconds]=label.match(/^(\d+):([0-5]\d)/)
    return openLink(esc(watchLink({...f,start:Number(minutes)*60+Number(seconds)})),label)
  }).join('、')
}
function research(s,poses){
  const reviewed=s.films.filter(f=>f.checked)
  const short=s.films.filter(f=>!f.checked)
  return `<article class="reference" id="s${s.id}" data-station="${s.id}">
    <header><div><small>${s.number}　/　${s.site}</small><h3>${s.title}</h3></div>
      <span class="tag">${[note(s),depthKind(s)].filter(Boolean).join(' · ')}　<b>${depth(s)}</b></span></header>
    <p class="desc">${s.detail}</p>
    ${reviewed.map(f=>`<section class="video">
      <div class="refTitle">
        <h4>${openLink(esc(watchLink(f)),f.title+' ↗')}</h4>
        <p>${esc(f.compare)}</p>
        <small>实播抽查　${checks(f)}</small>
        ${openLink(link(s,null,f),'打开模型对照 ↗','model')}
      </div>
      <div class="cues">${posePairs(f.video).map(([start,t,,title])=>
        `<span><a class="pair" href="${link(s,null,f,start)}" target="_blank" rel="noopener">
           <img loading="lazy" width="448" height="280" src="${poses[f.video+'/'+start]}" alt="${esc(title)}的模型定格">
           <b>模型 ${t} 秒</b></a>
           <a class="watch" target="_blank" rel="noopener noreferrer" href="${esc(watchLink({...f,start}))}">${icons.play}原片 ${stamp(start)}</a>
           ${openLink(link(s,null,f,start),title+' ↗','pause')}</span>`).join('')}</div>
    </section>`).join('')}
    ${short.length?`<details><summary>补充片目 · ${short.length} 条，尚未核对相关动作</summary>${short.map(f=>openLink(esc(watchLink(f)),f.title+' ↗')).join('')}</details>`:''}
    <aside><a href="${book}#s${s.id}">看对应图册</a>${openLink(link(s),'前往观测点 ↗')}</aside>
  </article>`
}
function plate(s,arr){
  const chosen=lead[s.id]+1
  return `<article class="plate" id="s${s.id}" data-station="${s.id}">
    <div class="picture">
      ${arr.map((v,i)=>{
        const f=s.films[v.film]
        const paired=Number.isInteger(v.cue)
        const ref=link(s,paired?null:v.focus,f,v.cue)
        const target=v.seat?link(s).replace('#ocean','&amp;seat=1#ocean'):paired?ref:link(s,v.focus)
        const original=watchLink(paired?{...f,start:v.cue}:f)
        return `<a href="${target}" data-ref="${ref}" data-watch="${esc(original)}" target="_blank" rel="noopener" ${i===chosen?'':'hidden'}><img loading="lazy" width="720" height="450" src="${v.src}" alt="${s.title} · ${v.label}的三维模型"><b>${v.label} ↗</b></a>`
      }).join('')}
      <span>${s.number}　/　${depth(s)}</span>
    </div>
    <section class="copy"><small>${[s.site,depthKind(s),note(s)].filter(Boolean).join('　·　')}</small>
      <h3>${s.title}</h3><p>${s.detail}</p>
      <div class="options" aria-label="切换${s.title}的模型视角">${arr.map((v,i)=>`<button data-focus="${i}" aria-pressed="${i===chosen}">${v.label}</button>`).join('')}</div>
      <aside>${openLink(link(s),'进入视角 ↗','visit')}${openLink(link(s),'实拍对照','model')}<a class="yt" href="${esc(watchLink(s.films[0]))}" target="_blank" rel="noopener noreferrer">YouTube ↗</a><a href="${list}#s${s.id}">片单 ${s.films.length}</a></aside>
    </section></article>`
}

function interactive(){
  const one=(s,root=document)=>root.querySelector(s)
  const many=(s,root=document)=>Array.from(root.querySelectorAll(s))
  const press=(sel,arr)=>arr.forEach(b=>b.setAttribute('aria-pressed',b===sel))
  const bands=many('[data-zone]'),areas=many('[data-area]'),search=one('input')
  const tidy=s=>s.toLowerCase().replace(/(\d)\s*(?:米|m\b)/g,'$1').replace(/[，,·\s]/g,'')
  const corpus=new Map(many('article').map(a=>[a,tidy(a.textContent+' '+a.dataset.terms)]))
  let current=-1
  function narrow(fromInput=false){
    let count=0
    const term=tidy(search.value)
    areas.forEach(area=>{
      let n=0
      const include=current<0||+area.dataset.area===current
      for(const article of many('article',area)){
        article.hidden=!include||!corpus.get(article).includes(term)
        if(!article.hidden)n++
      }
      area.hidden=!n;count+=n
    })
    one('.summary').textContent=count+' 个坐标'
    one('#empty').hidden=!!count
    // The sticky filter itself never moves off screen. Its preceding sibling
    // stays in flow, so it can take a scrolled reader to the first result.
    if(fromInput){
      const offset=one('.guide').getBoundingClientRect().bottom-one('nav').offsetHeight
      if(offset<0)scrollBy(0,offset)
    }
  }
  function reset(){
    search.value=''
    current=-1
    press(bands[0],bands)
    narrow()
  }
  search.oninput=()=>narrow(true)
  bands.forEach(b=>b.onclick=()=>{press(b,bands);current=+b.dataset.zone;narrow(true)})
  one('#empty button').onclick=()=>{reset();search.focus()}
  many('article.plate').forEach(plate=>{
    const options=many('[data-focus]',plate),slides=many('.picture a',plate)
    function show(button){
      press(button,options)
      const view=slides[+button.dataset.focus]
      slides.forEach(el=>{el.hidden=el!==view})
      one('.visit',plate).href=view.href
      one('.model',plate).href=view.dataset.ref
      one('.yt',plate).href=view.dataset.watch
    }
    options.forEach(b=>b.onclick=()=>show(b))
    show(options.find(b=>b.getAttribute('aria-pressed')==='true'))
  })
  function goToArticle(){
    if(!/^#s\d+$/.test(location.hash))return
    const article=one(location.hash)
    if(article?.hidden)reset()
    article?.scrollIntoView()
  }
  narrow()
  goToArticle()
  addEventListener('hashchange',goToArticle)
}
function page(mode,art){
  const gallery=mode==='book'
  const sub=gallery?'潜航图册':'实拍看片单'
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>潜水小屋 · ${sub}</title><style>${css}</style>
</head><body class="${mode}">
${toolbar(gallery)}
<main>
  ${cover(gallery,art)}
  ${guide(gallery,art)}
  ${filter()}
  ${zones.map((z,i)=>`<section class="area" data-area="${i}"><header class="zone">
    <small>0${i+1}</small><h2>${z.name}</h2><span>${z.range}</span><p>${z.note}</p></header>
    <div class="collection">${stations.filter(s=>s.zone===i).sort((a,b)=>a.depth-b.depth).map(s=>{
      const html=gallery?plate(s,art.views[s.id-1]):research(s,art.poses)
      const terms=[z.name,s.depth,s.subject,...art.views[s.id-1].map(x=>x.label),...s.films.map(f=>f.title+' '+f.video)]
      return html.replace('data-station=',`data-terms="${esc(terms.join(' '))}" data-station=`)
    }).join('')}</div></section>`).join('')}
</main>
<footer><p>图册与三维模型可离线查看。联网后可在 YouTube 看原片，离线文件不含原片或抽帧。</p><a href="#">回到顶部 ↑</a></footer>
<script>(${interactive.toString()})()</script>
</body></html>`
}
const data=await capture()
for(const [name,mode] of [[book,'book'],[list,'list']]){
  const html=page(mode,data)
  assert.equal((html.match(/<article /g)||[]).length,stations.length)
  assert.ok(!/src="https?:/.test(html))
  await writeFile(file(name),html)
  console.log(name,Math.round(Buffer.byteLength(html)/1024),'KiB')
}
console.log(stats)
