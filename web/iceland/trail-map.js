import {MathUtils} from 'three'
import {dialog,close,icon} from '../ui.js'
import {chartRoads,chartHouses} from './chart-roads.js'
import {berths,en,findMooring,flightRadius,threshold} from './mooring.js'
import {directions,guidance,landmarks} from './guide.js'
import {retrace} from './footprints.js'
import plan from './overlook.json'
import walks from './walks.json'
import river from './river.json'
import streams from '../../scripts/iceland/reconstruction/river-edge.json'

const {clamp}=MathUtils
const distance=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
const markers=[
  ['教会山',221,1521,680,10000],['红屋牧场',-90,645,160,5800],
  ['格伦达菲厄泽',2257,45,900,9600],['双瀑',36,6,560,6200],
  ['Mýrar',-835,618,540,4900],['旧桥',-10.38,-1.935,0,540],
  ['上瀑',5,0,0,260],['下瀑',60,7,0,540],['观景台',15,-31,0,420],
  ['停车场',-38,184,0,800],['54 号公路',102,231,210,880],
  ['马场',1432,-565,0,2900],['马术厅',1624,-539,0,515],['堤后浅水',790,-381,0,1740]
]
const platforms=Object.keys(plan).filter(k=>/_(steel|concrete|stair)$/.test(k)).map(k=>plan[k])
const channel=[...river.filter(([e])=>e< -30).map(([e,n,r])=>[e,n+r]),
  ...streams.north,...streams.south.slice().reverse(),...river.filter(([e])=>e< -30).reverse().map(([e,n,r])=>[e,n-r])]

// Offline hillshade. Reproject the same height lattice as the player's feet.
// Use metres for roads, houses, the player, the destination and the scale.
function hillshade(terrain){
  const image=document.createElement('canvas')
  const w=image.width=410,h=image.height=268
  const ctx=image.getContext('2d'),pixels=ctx.createImageData(w,h)
  const alt=new Float32Array((w+2)*(h+2))
  return (e,n,span)=>{
    const u=span/w,stride=w+2
    for(let j=-1,k=0;j<=h;j++)for(let i=-1;i<=w;i++,k++)
      alt[k]=terrain.elevation(e+(i+.5-w*.5)*u,n-(j+.5-h*.5)*u)
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
      const m=(j+1)*stride+i+1,v=alt[m]
      if(v<.11){
        const s=Math.max(0,1+v/13)
        pixels.data.set([94+44*s,147+43*s,158+35*s,255],k)
        continue
      }
      const dx=(alt[m+1]-alt[m-1])*.5/u,dz=(alt[m+stride]-alt[m-stride])*.5/u
      const tilt=(.48*dx+.27*dz+.66)/Math.sqrt(1+dx*dx+dz*dz)
      let s=clamp(.66+tilt*.47,.3,1.2)
      const spacing=u>4?50:u>1?20:5
      if(Math.floor(v/spacing)!==Math.floor(alt[m-1]/spacing)||Math.floor(v/spacing)!==Math.floor(alt[m-stride]/spacing))s*=.92
      const high=clamp(v/405,0,1)
      pixels.data[k]=(185+40*high)*s
      pixels.data[k+1]=(201+13*high)*s
      pixels.data[k+2]=(164+34*high)*s
      pixels.data[k+3]=255
    }
    ctx.putImageData(pixels,0,0)
    return image
  }
}
export function trailMap(land,f,{go,mark,face,target}){
  const p=f.hike,site=f.berth?.site,here=p||{e:18-f.x,n:f.z-44}
  const flight=!site,walking=!!p
  const choices=walking?landmarks(here):berths
  const back=retrace(p)
  // A shortcut home is a navigation choice. It must never erase a full
  // lap, a spur or a viewpoint detour from the brown map trace.
  const walked=p?.prints?.length>1?p.prints:null
  const panel=dialog('教会山与峡湾',`<div class="atlas ice-chart">
    <div class="chart-frame">
      <canvas id="hiking-chart" width="1230" height="804" aria-label="冰岛地形图，点选位置或拖动查看"></canvas>
      <div><button id="chart-in" aria-label="放大地图">＋</button><button id="chart-out" aria-label="缩小地图">−</button></div>
    </div>
    <div class="chart-bar"><button class="soft" id="chart-center">${icon('nav')}我的位置</button><button class="soft" id="chart-region">全景</button>
      ${walked?'<button class="soft" id="chart-trace">足迹</button>':''}
      ${walking?'<button class="soft" id="chart-home">'+(back?'原路回家':'回看飞屋')+'</button>':''}</div>
    <div class="chart-places">${choices.map((q,i)=>`<button class="soft" data-berth="${i}">${q.name}</button>`).join('')}</div>
    <p id="chart-text" role="status"></p>
    <div class="at-row"><button class="soft" id="chart-done">${walking?'继续漫步':flight?'继续飞行':'返回'}</button>
      ${walking||flight?'<button class="main" id="chart-go"></button>':''}</div>
    <div class="chart-credit">© OpenStreetMap 贡献者 · ODbL　Náttúrufræðistofnun</div>
  </div>`)
  const el=id=>panel.querySelector('#'+id)
  const modal=panel.closest('dialog')
  function toggle(e){
    if(e.code==='KeyM'&&!e.repeat){
      e.stopPropagation();e.preventDefault();close()
    }
  }
  modal.addEventListener('keydown',toggle)
  modal.addEventListener('close',()=>modal.removeEventListener('keydown',toggle),{once:true})
  const canvas=el('hiking-chart'),ctx=canvas.getContext('2d')
  const shade=hillshade(land.terrain)
  const W=410,H=268
  let cx=here.e,cy=here.n,span=walking?165:2350
  let selected=null,request=null,index=-1,point=target||null,drag=null
  const scale=()=>W/span
  const xy=([e,n])=>[(e-cx)*scale()+W*.5,(cy-n)*scale()+H*.5]
  function poly(points,ink,fill,width){
    ctx.beginPath()
    for(let i=0;i<points.length;i++){
      const [x,y]=xy(points[i])
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
    }
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    if(width){ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.stroke()}
  }
  function badge(x,y,w,h,color,r=7){
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
  }
  function dot(x,y,r,color){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill()
    ctx.strokeStyle='#fffbf1';ctx.lineWidth=2;ctx.stroke()
  }
  function text(t,x,y,size=12,color='#203e36'){
    ctx.font=`600 ${size}px system-ui,sans-serif`
    ctx.textBaseline='middle';ctx.textAlign='center'
    ctx.lineWidth=3
    ctx.strokeStyle='#fff9e1d9';ctx.strokeText(t,x,y)
    ctx.fillStyle=color;ctx.fillText(t,x,y)
  }
  function draw(){
    ctx.setTransform(3,0,0,3,0,0)
    ctx.lineJoin=ctx.lineCap='round'
    ctx.drawImage(shade(cx,cy,span),0,0)
    poly(channel,'#6ba4aa','#79b2b5',.83)
    const s=scale()
    for(const {coords,width} of chartRoads){
      if(width<3&&span>1900)continue
      const pen=Math.max(width<3?.86:1.55,s*width)
      poly(coords,'#727f70a1',null,pen+1)
      poly(coords,'#faf4ddeb',null,pen)
    }
    for(const polyline of platforms)poly(polyline,'#78462d','#a97050',.52)
    poly(walks.bridge.slice(0,2),'#8e664a',null,walks.bridge[2]*s)
    for(const [,e,n,w,d,a] of chartHouses){
      const [x,y]=xy([e,n])
      if(x< -35||x>W+35||y< -35||y>H+35)continue
      ctx.save();ctx.translate(x,y);ctx.rotate(-a);ctx.fillStyle='#965845';ctx.fillRect(-w*s/2,-d*s/2,w*s,d*s);ctx.restore()
    }
    ctx.beginPath();ctx.arc(...xy([18,-44]),s*flightRadius,0,Math.PI*2)
    ctx.setLineDash([3,4]);ctx.strokeStyle='#fff4c6';ctx.lineWidth=1.75;ctx.stroke();ctx.setLineDash([])
    const [u,v]=xy([here.e,here.n])
    if(site){
      poly([[-3.64,-6],[3.64,-6],[3.64,6],[-3.64,6]].map(q=>en(site,...q)),'#6f4238','#b33924',.7)
      poly([en(site,threshold,-6),en(site,threshold,-site.end)],'#7d3321',null,2*s)
      const [x,y]=xy([site.e,site.n])
      if(Math.hypot(x-u,y-v)>12)dot(x,y,5,'#a0452f')
    }
    const dest=flight?selected:point
    if(walked){
      ctx.setLineDash([2.85,2.54])
      poly(walked,'#88471e',null,1.91)
      ctx.setLineDash([])
    }
    if(dest){
      const [x,y]=xy([dest.e,dest.n])
      if(dest.path){
        const line=[[here.e,here.n],...dest.path]
        poly(line,'#fff5d9',null,4)
        poly(line,'#127060',null,2.33)
      }else{
        ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y)
        ctx.setLineDash([3,4]);ctx.strokeStyle='#245548bc';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([])
      }
      if(!request)dot(x,y,6,'#db702d')
    }
    const heading=p?Math.PI-p.yaw-f.yaw:-f.yaw
    ctx.save();ctx.translate(u,v);ctx.rotate(heading)
    ctx.fillStyle='#1454516b';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,22,-2.16,-.98);ctx.fill()
    dot(0,0,6,'#164f4b')
    ctx.restore()
    if(request){
      const [x,y]=xy([request.e,request.n]),[a,b]=xy([selected.e,selected.n])
      if(Math.hypot(a-x,b-y)>12){
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b)
        ctx.strokeStyle='#fff8e4';ctx.lineWidth=3;ctx.stroke()
        ctx.strokeStyle='#a44515';ctx.lineWidth=1.4;ctx.stroke()
        dot(x,y,4.4,'#fffdf4')
        ctx.lineWidth=1.8;ctx.strokeStyle='#823e22';ctx.stroke()
      }
      dot(a,b,6,'#db702d')
    }
    const step=[2,5,10,20,50,100,200,500,1000,2000].find(t=>t*s>=37)||2000
    const bar=step*s
    const hits=([x,y])=>x<bar+42&&y>H-51
    const moveBar=hits([u,v])||site&&hits(xy([site.e,site.n]))||dest&&hits(xy([dest.e,dest.n]))
    const bx=moveBar?W-bar-30:10
    // The zoom controls stay at a fixed CSS size. Reserve their
    // actual area in chart units before placing the town or house.
    const px=W/Math.max(1,canvas.clientWidth),controls=canvas.nextElementSibling
    const w=controls.offsetWidth*px,h=controls.offsetHeight*px
    const regions=[[u,v,9,9],[25,19,20,10],[bx+bar/2+10,H-17,bar/2+12,11],
      [controls.offsetLeft*px+w/2,controls.offsetTop*px+h/2,w/2+4,h/2+4]]
    if(dest)regions.push([...xy([dest.e,dest.n]),8,8])
    if(request)regions.push([...xy([request.e,request.n]),7,7])
    if(site)regions.push([...xy([site.e,site.n]),6,6])
    function name(t,e,n,size,offsets){
      const [x,y]=xy([e,n])
      if(x<0||x>W||y<0||y>H)return
      const r=t.length*size*.5+4
      for(const shift of [0,-r*.72,r*.72])for(const offset of offsets){
        const l=x+shift,k=y+offset
        if(l<r||l>W-r||k<size*.5+3||k>H-size*.5-3)continue
        if(regions.some(([a,b,w,h])=>Math.abs(a-l)<r+w&&Math.abs(b-k)<size*.5+2+h))continue
        text(t,l,k,size);regions.push([l,k,r,size*.5+2])
        return
      }
    }
    if(walking)name('家',site.e,site.n,12,[17,-17,26,-26])
    for(const [t,e,n,min,max] of markers)if(span>=min&&span<=max)
      name(t,e,n,t==='教会山'?16:13,[-13,15,-26,28])
    badge(bx,H-26,bar+20,19,'#0d332fd6',5)
    ctx.fillStyle='#fffcf0';ctx.fillRect(bx+10,H-12,bar,1.5)
    ctx.font='500 9px system-ui';ctx.textAlign='center';ctx.fillText(distance(step),bx+9+bar/2,H-19)
    text('北 ↑',25,19)
    for(const b of panel.querySelectorAll('[data-berth]'))b.setAttribute('aria-pressed',+b.dataset.berth===index)
    if(back)el('chart-home').setAttribute('aria-pressed',!!point?.returning)
  }
  const goButton=el('chart-go')
  function caption(){
    let msg='降落后可从玄关出门。起飞后可在地图上选择另一处落点。'
    if(flight){
      const where=request?'橙色落点距所选处 '+distance(request.shift):'落点 · '+(selected?.name||'空地')
      msg=selected?[where,'距飞屋 '+distance(Math.hypot(here.e-selected.e,here.n-selected.n)),'海拔 '+Math.round(selected.h)+' m']:
        '点选地图或下方目的地，寻找附近可降落的空地。'
      goButton.disabled=!selected
      goButton.textContent='飞往此处降落'
    }else if(walking){
      msg=point?.returning?'沿脚印走约 '+distance(guidance(here,point).left)+' 回到楼梯口。箭头指向下一处转弯。':
        point?.vista&&point.path?(point.name===point.vista?'':point.name+' · ')+'沿绿线走约 '+distance(guidance(here,point).left)+'，到达后点「'+point.vista+'」或按 C 取景。':
        point?.path?point.name+' · 沿绿线步行约 '+distance(guidance(here,point).left)+'，箭头指向下一处转弯。':
        point?'直线距离 '+distance(Math.hypot(here.e-point.e,here.n-point.n))+' · 虚线只指方向，请沿路绕开河水和围栏。':
        back?'棕色虚线是你走过的路。选「原路回家」可沿脚印走回楼梯口。':
        '选择步行目的地，或点地图标记方向。红色标记是家。'
      goButton.textContent=point?.returning?'指引我回家':point?'步行标记':'看向家'
    }
    const status=el('chart-text')
    if(Array.isArray(msg)){
      // Keep a distance and its unit together on short landscape screens.
      status.replaceChildren()
      for(const part of msg){
        const line=document.createElement('span')
        line.style.whiteSpace='nowrap'
        line.textContent=part
        if(status.firstChild)status.append('　')
        status.append(line)
      }
    }else status.textContent=msg
  }
  function center(e,n,width){
    cx=clamp(e,-4140,4140);cy=clamp(n,-4160,4160);span=clamp(width,76,13200)
    draw()
  }
  function fitWalk(line){
    let l=Infinity,r=-Infinity,t=-Infinity,b=Infinity
    for(const [x,z] of line){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.max(t,z);b=Math.min(b,z)
    }
    // Keep both ends outside the scale and the zoom controls on phones.
    const padding=Math.max(0,50*W/canvas.clientWidth-46)
    const width=Math.max(91,(r-l)*W/(W-113-padding),2.47*(t-b))
    center((l+r)*.5+width*(.021+padding*.5/W),(t+b)*.5-width*.017,width)
  }
  function pick(dest,i=-1){
    index=i
    if(flight){
      selected=findMooring(land.paths,dest.e,dest.n,dest.yaw??f.yaw)
      if(selected)selected.name=dest.name
      const shift=selected&&Math.hypot(selected.e-dest.e,selected.n-dest.n)
      request=i<0&&shift>.5?{...dest,shift}:null
    }else if(walking){
      if(Math.hypot(dest.e-18,dest.n+44)>flightRadius){
        el('chart-text').textContent='标记在漫步范围外，请在虚线圆内选择。'
        return
      }
      point=dest.returning?{...dest,path:dest.path.slice()}:directions(land.paths,site,here,dest)
    }
    if(walking&&point.path){
      fitWalk([[here.e,here.n],...point.path])
    }else if(request){
      // Even on a 76 m chart the nearest dry clearing may be 142 m away.
      // Show both ends before the pilot confirms, clear of the zoom buttons.
      const d=request.shift
      center((dest.e+selected.e)*.5,(dest.n+selected.n)*.5,clamp(span,d*3.3,d*14))
    }else if(i>=0)center(dest.e,dest.n,walking?176:i===0?254:i===1?294:i===2?246:520)
    else draw()
    caption()
    if(flight&&!selected)el('chart-text').textContent='这里离岸太远或地面太陡。请在别处选一块空地。'
  }
  canvas.onpointerdown=e=>{
    if(drag)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,cx,cy,id:e.pointerId}
  }
  let redraw=0
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,u=span/canvas.clientWidth
    if(!drag.pan&&Math.hypot(dx,dy)<=6)return
    drag.pan=[drag.cx-dx*u,drag.cy+dy*u]
    if(!redraw)redraw=requestAnimationFrame(()=>{
      redraw=0
      if(drag?.pan)center(...drag.pan,span)
    })
  }
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,u=span/canvas.clientWidth
    if(drag.pan||Math.hypot(dx,dy)>6)center(drag.cx-dx*u,drag.cy+dy*u,span)
    else if(walking||flight){
      const r=canvas.getBoundingClientRect()
      pick({e:cx+(e.clientX-r.x-r.width/2)*u,n:cy-(e.clientY-r.y-r.height/2)*u})
    }
    drag=null
  }
  canvas.onpointercancel=()=>{drag=null}
  canvas.onwheel=e=>{e.preventDefault();center(cx,cy,span*(e.deltaY>0?1.6:.625))}
  el('chart-in').onclick=()=>center(cx,cy,span*.5)
  el('chart-out').onclick=()=>center(cx,cy,span*2)
  el('chart-region').onclick=()=>center(18,-44,13200)
  if(walked)el('chart-trace').onclick=()=>{
    fitWalk(walked)
    el('chart-text').textContent='本次已走 '+distance(p.travel)+'。棕色虚线保留了绕行的足迹。'+
      (point?.returning?'绿线是回家的路。':point?.path?'绿线是前往标记的路。':'')
  }
  el('chart-center').onclick=()=>center(here.e,here.n,walking?165:420)
  if(walking)el('chart-home').onclick=()=>{
    if(back){pick(back);return}
    point=null;index=-1;center(site.e,site.n,184);caption()
  }
  for(const b of panel.querySelectorAll('[data-berth]'))b.onclick=()=>pick(choices[+b.dataset.berth],+b.dataset.berth)
  el('chart-done').onclick=close
  if(goButton)goButton.onclick=()=>{
    close()
    if(flight&&selected)go(selected)
    if(walking){mark(point);if(!point)face()}
  }
  if(walking&&Math.hypot(here.e,here.n)<112){cx=27;cy=-6;span=222}
  if(flight&&Math.hypot(here.e,here.n)<140){cx=460;cy=690;span=3600}
  let width=canvas.clientWidth
  const resize=new ResizeObserver(()=>{
    if(!canvas.clientWidth||width===canvas.clientWidth)return
    width=canvas.clientWidth
    draw()
  })
  resize.observe(canvas)
  modal.addEventListener('close',()=>resize.disconnect(),{once:true})
  caption();draw()
}
