import {MathUtils,Vector3} from 'three'
import {stations,zones} from './chart.js'
import {descentFilm} from './evidence.js'
import {watchLink} from './footage.js'
import {fraction,depthAt,sectionX,sectionZ,maxDepth,extent,zoneIndex,landform,moorings,seafloor} from './shelf.js'
const {min,max,abs,round,ceil,floor,sin,cos,atan2,PI,hypot}=Math
const {clamp}=MathUtils
const honey='#ffdb8c',white='#f5fbff',thin='rgba(209,233,255,.32)'
const depthTicks=[0,10,50,200,500,1000,2000,4000,6000,8336]
const bigTicks=[0,3,10,20,50,100,200,500,1000,2000,3000,4000,5000,6000,7000,8336]
const formats=[0,1,2].map(d=>new Intl.NumberFormat('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}))
const numeric=(n,d=0)=>formats[d].format(n)
export const precision=n=>n.toFixed(1).replace(/\.0$/,'')
export const depthLabel=d=>d<0?'海面上':numeric(d,round(d*10)%10?1:0)+' m'
export const distance=n=>n>=1000?numeric(n/1000,2)+' km':numeric(n,n<10?1:0)+' m'
const angle=a=>((round(a)%360)+360)%360
const rad=PI/180
const closest=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
const font=(n,strong=500)=>strong+' '+n+'px "Helvetica Neue",Arial,"PingFang SC",sans-serif'

export function profile(){
  return `<section class="chart">
    <div class="strip"><div><small id="sheet"></small><h2 id="mapTitle">海底剖面</h2></div>
      <div class="choices"><button id="cut" aria-pressed="true">剖面</button><button id="plan">俯视</button></div>
    </div>
    <div id="plotArea">
      <canvas id="plot" aria-label="当前位置的海底地形剖面，可点选目的地"></canvas>
      <div id="mapScale" hidden>
        <button id="mapIn" aria-label="放大海图">＋</button>
        <button id="mapOut" aria-label="缩小海图">−</button>
      </div>
      <output id="pickDepth" hidden></output>
    </div>
    <div class="strip mapData"><span id="mapRead"></span><span id="logbook"></span></div>
    <p class="minor chartGuide"><span id="chartHelp"></span>
      <a id="descentFilm" href="${watchLink(descentFilm)}" title="${descentFilm.title} · YouTube"
        rel="noopener noreferrer" target="_blank">下潜实拍 ↗</a></p>
    <form id="setDepth"><label for="depthInput">目标水深</label>
      <input id="depthInput" type="number" step="0.1" min="0" max="8336" required inputmode="decimal"><span>m</span>
      <button class="primary">前往</button></form>
    </section>
    <section class="routes">
      <div class="chartLabel">观测坐标</div>
      <div class="bands">${zones.map((z,i)=>`<button data-band="${i}">${z.name}</button>`).join('')}</div>
      <div class="pick"><h3></h3><p></p></div>
      <div id="ports">${[...stations].sort((a,b)=>a.depth-b.depth).map(s=>`
        <button data-leg="${s.id}" class="port">
          <small>${numeric(s.depth)} <i>m</i></small><strong>${s.title}</strong><span>${s.subject}</span>
        </button>`).join('')}</div>
      <div class="choices mapEnd"><button id="depthTrip">连续下潜</button>
      <button id="tour">自动巡游</button><button id="surface">浮出水面</button></div>
    </section>`
}

function layer(el){
  const w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return
  const dpr=clamp(devicePixelRatio,1,2.5)
  if(el.width!==round(w*dpr)||el.height!==round(h*dpr)){
    el.width=round(w*dpr);el.height=round(h*dpr)
  }
  const c=el.getContext('2d')
  c.setTransform(el.width/w,0,0,el.height/h,0,0)
  c.clearRect(0,0,w,h)
  c.lineWidth=1
  return {w,h,c}
}
function line(c,x,y,a,b,color=thin,width=1){
  c.strokeStyle=color;c.lineWidth=width
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
}
function marker(c,x,y,r,color,filled=false){
  c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath()
  c.lineWidth=1.2;c.strokeStyle=color;c.fillStyle=filled?color:'#081a2ed0';c.fill();c.stroke()
}
function circle(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=color;c.fill()
}
function label(c,text,x,y,color=white,align='center',size=12,weight=500){
  c.fillStyle=color;c.font=font(size,weight);c.textAlign=align;c.textBaseline='middle'
  c.fillText(text,x,y)
}
function compass(el,yaw,bearing){
  const a=layer(el)
  if(!a)return
  const {c,w}=a
  const k=w/147,heading=-yaw/rad
  const sides=['N','NE','E','SE','S','SW','W','NW']
  const major=round(heading/5)*5
  for(let i=major-75;i<=major+75;i+=5){
    const dx=(i-heading)*k
    if(abs(dx)<6)continue
    const x=w*.5+dx,card=i%45===0
    c.globalAlpha=clamp((w*.5-abs(dx))/(w*.165),0,1)
    const h=card?9:i%15===0?6:3.3
    line(c,x,24,x,24+h,card?white:'#ebf5ffbb',card?1.32:.86)
    if(card&&abs(dx)>29)label(c,sides[angle(i)/45],x,11,white,'center',11,600)
  }
  c.globalAlpha=1
  if(Number.isFinite(bearing)){
    const dx=clamp(closest(bearing,-yaw)/rad*k,-.482*w,.482*w)
    marker(c,w*.5+dx,28,3.6,honey)
  }
  label(c,('00'+angle(heading)).slice(-3),w*.5,11,white,'center',14,650)
  c.fillStyle=honey;c.beginPath();c.moveTo(w*.5-3.5,21);c.lineTo(w*.5+3.5,21);c.lineTo(w*.5,26);c.fill()
}
function layout(w,h,p,mini){
  const l=mini?(w<100?31:39):47,r=mini?5:14,t=mini?9:15,b=mini?10:23
  const width=w-l-r,height=h-t-b
  const ex=max(1,sectionX(-p.z+200))
  const X=s=>l+clamp(sectionX(s)/ex,0,1)*width
  const Y=d=>t+fraction(clamp(d,0,maxDepth))*height
  const Z=u=>u*ex>1?extent+(u*ex-1)/((sectionX(extent+1)-1)):sectionZ(u*ex)
  return {l,t,width,height,X,Y,Z}
}

function section(a,p,goal,preview,mini){
  const {c,w,h}=a,{l,t,width,height,X,Y,Z}=layout(w,h,p,mini)
  const small=h<265
  const ix=X(-p.z),iy=Y(-p.y),bx=l+width,by=t+height
  const sea=c.createLinearGradient(0,0,0,h)
  sea.addColorStop(0,mini?'#6abde224':'#5cabd042')
  sea.addColorStop(.49,mini?'#28678d16':'#23588a45')
  sea.addColorStop(1,mini?'#13223a2e':'#0309149c')
  c.fillStyle=sea;c.fillRect(l,t,width,height)
  const hot=[0,200,1000,4000,6000,maxDepth]
  const ticks=small?hot:mini||h<410?depthTicks:bigTicks
  for(let i=0;i<=48;i++){
    const y=t+i/48*height
    line(c,l-2,y,l+1,y,'#ffffff80',.72)
  }
  for(let i=1;i<=5;i++){
    const x=l+i/5*width
    line(c,x,t,x,by,'#d1ebff29',.76)
  }
  line(c,l,t,l,by,'#ffffffc9',1)
  let py=-15
  for(const d of ticks){
    const y=Y(d)
    if(y-py<12&&d!==maxDepth)continue
    line(c,l-5,y,l+4,y,'#ffffffdc',1)
    if(hot.includes(d)){
      c.setLineDash(d===0?[]:[3,4])
      line(c,l+4,y,bx,y,mini?'#c0daeb5c':'#95badb85',.81)
      c.setLineDash([])
    }
    label(c,mini?d:numeric(d),l-7,y,d===maxDepth?honey:white,'right',mini?(w<100?9.6:11.4):11.5)
    py=y
  }
  c.save()
  const stroke=new Path2D(),bottom=new Path2D()
  bottom.moveTo(l,by)
  const n=mini?ceil(width*1.7):ceil(width*1.24)
  let flag=false
  for(let i=0;i<=n;i++){
    const x=l+width*i/n
    if(!flag&&x>=ix){
      const y=Y(-seafloor(p.x,p.z));flag=true
      bottom.lineTo(ix,y);if(i)stroke.lineTo(ix,y)
    }
    const y=Y(-seafloor(p.x,-Z(i/n)))
    if(!i)stroke.moveTo(x,y);else stroke.lineTo(x,y)
    bottom.lineTo(x,y)
  }
  bottom.lineTo(bx,by);bottom.closePath()
  const earth=c.createLinearGradient(0,t,width,by)
  earth.addColorStop(0,mini?'#e0edff32':'#456075a8')
  earth.addColorStop(1,mini?'#adc4db16':'#15223180')
  c.fillStyle=earth;c.fill(bottom)
  c.clip(bottom)
  for(let x=-h;x<w;x+=mini?6:9)line(c,x,by,x+height,t,mini?'#d4ecff33':'#d4ecff19',.82)
  c.restore()
  c.strokeStyle=mini?'#fff6dac7':'#f2d494';c.lineWidth=mini?1.21:1.62;c.stroke(stroke)
  if(!mini){
    for(const [s,txt] of [[34,'大陆架'],[565,'大陆坡'],[3880,'深海平原'],[7320,'海沟']]){
      const x=X(s),y=clamp(Y(-seafloor(p.x,-s))+27,27,by-10)
      label(c,txt,Math.min(bx-15,Math.max(l+25,x)),y,'#dbedffb0','center',11)
    }
    for(const [i,z] of zones.entries()){
      const y=(Y(hot[i])+Y(hot[i+1]))*.5
      if(i<4)label(c,z.name,bx-9,y,'#dceeff99','right',11)
    }
    label(c,'岸',l,h-7,'#c6deef','left',11)
    label(c,'外海',bx,h-7,'#c6deef','right',11)
    label(c,'水深 / m',l+width*.5,h-7,'#c6deef','center',11)
    for(const m of moorings)marker(c,X(-m.z),Y(-m.y),2.65,'#e5f6ff')
  }
  if(goal||preview!=null){
    const d=preview??-goal.y,gy=Y(d)
    c.setLineDash([3,3]);line(c,l,gy,bx,gy,honey,1.3);c.setLineDash([])
    if(goal)marker(c,X(-goal.z),Y(-goal.y),4.35,honey)
  }
  line(c,l-5,iy,ix,iy,honey,1.27)
  line(c,ix,iy,ix,Y(-seafloor(p.x,p.z)),honey,1.55)
  circle(c,ix,iy,mini?7:10,'#efad413f')
  circle(c,ix,iy,mini?4.7:6,'#101d32')
  circle(c,ix,iy,mini?3:4.4,honey)
  if(!mini)label(c,'你在这里',ix+(ix>w-89?-12:12),clamp(iy-12,14,by-12),honey,ix>w-89?'right':'left',12,640)
  return {l,t,width,height,X,Y,Z}
}


function overhead({w,h,c},p,yaw,span){
  // Share every sounding between adjacent cells. Interpolating contour
  // crossings avoids little rectangular steps on gently sloping banks.
  const step=max(2,span>390?2.7:2.1,w/291),nx=ceil(w/step)+1,ny=ceil(h/step)+1
  const s=span/w,h0=-seafloor(p.x,p.z)
  const levels=new Float32Array(nx*ny)
  let low=h0,high=h0
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const d=-seafloor(p.x+(i*step-w*.5)*s,p.z+(j*step-h*.5)*s)
    levels[j*nx+i]=d
    low=min(low,d);high=max(high,d)
  }
  const q=max(3,high-low),interval=q>1600?200:q>700?100:q>250?25:q>85?10:q>17?2:q>6?1:.25
  const tile=document.createElement('canvas')
  tile.width=nx;tile.height=ny
  const paint=tile.getContext('2d'),bitmap=paint.createImageData(nx,ny)
  const topology=new Path2D(),major=new Path2D(),dest=bitmap.data
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const r=j*nx+i,d=levels[r],k=clamp((d-low)/q,0,1)
    const l=i?levels[r-1]:d,t=j?levels[r-nx]:d
    const relief=clamp((t-l)/(step*s*.8),-1,1)
    dest[4*r]=d<0?162:27-19*k+11*relief
    dest[4*r+1]=d<0?134:110-83*k+19*relief
    dest[4*r+2]=d<0?85:135-78*k+17*relief
    dest[4*r+3]=255
    if(!i||!j)continue
    const a=levels[r-nx-1],x=i*step,y=j*step
    const minH=floor(min(l,t,a,d)/interval)+1,maxH=floor(max(l,t,a,d)/interval)
    for(let b=minH;b<=maxH;b++){
      const v=b*interval
      const path=b%5===0?major:topology
      const top=(a<v)!==(t<v),left=(a<v)!==(l<v),right=(t<v)!==(d<v),bottom=(l<v)!==(d<v)
      const tx=x-step*(t-v)/(t-a),ly=y-step*(l-v)/(l-a)
      const bx=x-step*(d-v)/(d-l),ry=y-step*(d-v)/(d-t)
      if(top&&bottom&&left&&right){
        const swap=(a<v)===((a+t+l+d)/4<v)
        path.moveTo(tx,y-step);path.lineTo(swap?x:x-step,swap?ry:ly)
        path.moveTo(bx,y);path.lineTo(swap?x-step:x,swap?ly:ry)
      }else{
        if(top)path.moveTo(tx,y-step)
        else if(left)path.moveTo(x-step,ly)
        else path.moveTo(bx,y)
        if(right)path.lineTo(x,ry)
        else if(bottom)path.lineTo(bx,y)
        else path.lineTo(x-step,ly)
      }
    }
  }
  paint.putImageData(bitmap,0,0)
  c.drawImage(tile,-step*.5,-step*.5,nx*step,ny*step)
  c.strokeStyle='#97d3ea7c';c.lineWidth=.85;c.stroke(topology)
  c.strokeStyle='#bbe8ffc9';c.lineWidth=1.13;c.stroke(major)
  line(c,0,h*.5,w,h*.5);line(c,w*.5,0,w*.5,h)
  for(const m of moorings){
    const x=w*.5+(m.x-p.x)/s,y=h*.5+(m.z-p.z)/s
    if(x<0||x>=w||y<0||y>=h)continue
    marker(c,x,y,4.5,white,false)
    if(span<=390&&hypot(x-w*.5,y-h*.5)>20)label(c,m.leg.title,x,y-12,white,'center',11,620)
  }
  c.save()
  c.translate(w*.5,h*.5);c.rotate(-yaw)
  c.fillStyle='#ffdd8c43';c.beginPath();c.moveTo(0,0);c.arc(0,0,47,-PI*.7,-PI*.3);c.fill()
  c.fillStyle=honey;c.beginPath();c.moveTo(0,-11);c.lineTo(7,8);c.lineTo(0,5);c.lineTo(-7,8);c.fill()
  c.restore()
  line(c,14,h-15,14+w*.2,h-15,white,2)
  label(c,precision(span*.2)+' m',14,h-28,white,'left',12)
  label(c,'N ↑',w-15,18,white,'right',13,670)
  label(c,'等深线间隔 '+interval+' m',w-14,h-14,white,'right',11)
}

// One depth controller drives the pressure scale, the section, typed orders
// and pointer input. A target and the vehicle use different marks in transit.
// The diamonds use the same nonlinear pressure scale as the draggable
// sounder, with a separate hit area so a drag never triggers a visit.
const stops=[[1,'浅礁'],[8,'观鲸'],[9,'鳐鱼'],[10,'栉水母'],[15,'管水母'],[19,'热泉'],[21,'玻璃海绵'],[23,'海沟鱼']]
export function sonar(ui,pilot,passage,order,plot,visit){
  const {$}=ui
  const gauge=$('#waterLine'),mini=$('#sounder'),full=$('#plot'),wish=$('#wish')
  const markers=stops.map(([id,name])=>{
    const b=document.createElement('button'),{depth}=stations[id-1]
    b.textContent=name;b.dataset.stop=id
    b.title='前往'+name+'　'+numeric(depth)+' 米'
    b.setAttribute('aria-label',b.title)
    b.style.top=fraction(depth)*100+'%'
    b.onclick=()=>{preview=null;visit(id)}
    $('#landmarks').append(b)
    return b
  })
  let markerId=-1
  const target=$('#depthInput'),hover=$('#pickDepth'),atlas=$('#atlas')
  let preview=null,lastTarget=null,pressed=null,dwell,plan=false,span=156
  let oldKey='',oldCompass='',oldMap='',lastSlice=null,miniHeight=0
  let readout=''
  function depthPointer(e){
    const r=gauge.getBoundingClientRect()
    return round(depthAt(clamp((e.clientY-r.y)/r.height,0,1))*10)/10
  }
  function push(e,force){
    const d=depthPointer(e)
    preview=d
    // Track the finger every frame. Commit only the point held or released,
    // so a long scrub won't brake and launch a fresh dive at each tick.
    clearTimeout(dwell)
    if(d===lastTarget)return
    const commit=()=>{order(d);lastTarget=d}
    if(force)commit()
    else dwell=setTimeout(commit,164)
  }
  gauge.onpointerdown=e=>{
    if(pressed!=null||e.button!==0)return
    e.preventDefault();pressed=e.pointerId
    gauge.setPointerCapture(pressed);lastTarget=null
    push(e,false)
  }
  gauge.onpointermove=e=>{
    if(e.pointerId===pressed){e.preventDefault();push(e,false)}
    else if(e.pointerType!=='touch')preview=depthPointer(e)
  }
  gauge.onpointerleave=()=>{if(pressed==null)preview=null}
  gauge.onpointerup=e=>{
    if(e.pointerId!==pressed)return
    e.preventDefault();push(e,true);pressed=null;preview=null
    gauge.releasePointerCapture(e.pointerId)
  }
  gauge.onlostpointercapture=()=>{clearTimeout(dwell);pressed=null;preview=null}
  gauge.oninput=()=>{order(gauge.valueAsNumber)}
  gauge.onkeydown=e=>{
    const d=passage.active?max(0,passage.target):pilot.depth
    const unit=e.shiftKey?100:d<20?.5:d<200?5:d<1000?20:50
    const to={Home:0,End:maxDepth,PageUp:d-200,PageDown:d+200,
      ArrowUp:d-unit,ArrowLeft:d-unit,ArrowRight:d+unit,ArrowDown:d+unit}[e.code]
    if(to!=null){e.preventDefault();e.stopPropagation();order(clamp(to,0,maxDepth))}
  }
  $('#setDepth').onsubmit=e=>{e.preventDefault();order(target.valueAsNumber)}
  $('#cut').onclick=()=>{plan=false;drawMap(true)}
  $('#plan').onclick=()=>{plan=true;drawMap(true)}
  const mapCoord=e=>{
    const p=pilot.position,r=full.getBoundingClientRect()
    const x=e.clientX-r.x,y=e.clientY-r.y
    if(plan){
      const X=p.x+(x-r.width*.5)*span/r.width,Z=p.z+(y-r.height*.5)*span/r.width
      const bed=seafloor(X,Z)
      const m=moorings.find(m=>hypot(m.x-X,m.z-Z)<min(8,span/r.width*10))
      return {x,y,person:m,goal:new Vector3(X,max(p.y,bed+1.08),Z),bed}
    }
    const {l,t,X,Y,Z,width,height}=layout(r.width,r.height,p,false)
    const d=depthAt((y-t)/height)
    const s=Z(clamp((x-l)/width,0,1))
    const bed=seafloor(p.x,-s)
    let person,limit=8
    for(const m of moorings){
      const gap=hypot(x-X(-m.z),y-Y(-m.y))
      if(gap<limit){person=m;limit=gap}
    }
    return {x,y,person,goal:new Vector3(p.x,max(-d,bed+.66),-s),bed}
  }
  full.onpointermove=e=>{
    const {x,y,person,goal,bed}=mapCoord(e)
    hover.hidden=false
    hover.textContent=person?person.leg.title+' · '+depthLabel(-person.y):
      bed>-.85?'浅滩':depthLabel(-goal.y)+'　海底 '+distance(-bed)
    hover.style.left=clamp(x+13,5,max(5,full.clientWidth-hover.offsetWidth-6))+'px'
    hover.style.top=clamp(y-36,4,max(4,full.clientHeight-32))+'px'
  }
  full.onpointerleave=()=>hover.hidden=true
  full.onclick=e=>{
    const {person,goal,bed}=mapCoord(e)
    if(person){plot(person);return}
    if(bed<-.85)plot(null,goal)
    else ui.toast('岸边水浅，请在海面以内选择目标')
  }
  const zoom=k=>{
    const next=clamp(span*k,48,3000)
    if(span!==next){span=next;drawMap(true)}
  }
  $('#mapIn').onclick=()=>zoom(1/1.65)
  $('#mapOut').onclick=()=>zoom(1.65)
  full.onwheel=e=>{
    if(!plan)return
    e.preventDefault()
    span=clamp(span*expWheel(e.deltaY),48,3000)
  }
  function expWheel(v){return Math.exp(clamp(v,-180,180)*.0038)}
  function drawMap(force=false){
    if(!atlas.open)return
    const p=pilot.position
    const key=[plan,span,full.clientWidth,full.clientHeight,p.x,p.y,p.z,pilot.yaw].join('/')
    if(!force&&oldMap===key)return
    oldMap=key
    const a=layer(full)
    if(!a)return
    hover.hidden=true
    ui.press($('#plan'),plan);ui.press($('#cut'),!plan)
    $('#mapScale').hidden=!plan
    $('#mapIn').disabled=span<=48
    $('#mapOut').disabled=span>=3000
    full.setAttribute('aria-label',plan?'周边海床俯视图，可点选目的地':'当前位置的海底地形剖面，可点选目的地')
    $('#mapTitle').textContent=plan?'周边海床':'海底剖面'
    $('#sheet').textContent='沿岸 '+(p.x<0?'西':'东')+' '+distance(abs(p.x))+'　　离岸 '+distance(max(0,34-p.z))
    $('#chartHelp').textContent=plan?'箭头指向当前航向。浅色为高地，深色为低地，点选水中任意位置即可前往。':
      '沿当前位置向外海剖切。点选水中任意位置或菱形观测点前往。浅层已放大，地形为综合示意。'
    $('#mapRead').textContent=landform(p.x,p.z)+'　水深 '+depthLabel(pilot.depth)+'　海床 '+depthLabel(-seafloor(p.x,p.z))
    if(plan)overhead(a,p,pilot.yaw,span)
    else section(a,p,passage.active?passage.goal:null,null,false)
  }
  function open(){
    target.value=pilot.depth.toFixed(1)
    drawMap(true)
  }
  function tick(near){
    const p=pilot.position,d=pilot.depth,yaw=pilot.yaw
    const b=seafloor(p.x,p.z),a=passage.active,goal=a?passage.goal:null
    const other=goal||near.mark.point
    const dx=other.x-p.x,dz=other.z-p.z
    const bearing=(a||p.y<=0)&&hypot(dx,dz)>.9?atan2(dx,-dz):undefined
    const head=[round(yaw*400),round(bearing*400),$('#compass').clientWidth].join(':')
    if(head!==oldCompass){
      compass($('#compass'),yaw,bearing)
      oldCompass=head
    }
    const highlighted=passage.mark?.leg.id??(near.range<4.2?near.mark.leg.id:0)
    if(highlighted!==markerId){
      markerId=highlighted
      markers.forEach(b=>b.toggleAttribute('data-here',+b.dataset.stop===highlighted))
    }
    const out=[p.x.toFixed(1),p.z.toFixed(1),p.y.toFixed(2),preview,a?passage.target:'',mini.clientWidth,mini.clientHeight].join('/')
    if(out!==oldKey){
      oldKey=out
      const layerInfo=layer(mini)
      if(layerInfo){
        lastSlice=section(layerInfo,p,goal,preview,true)
        miniHeight=lastSlice.height
      }
      gauge.value=String(d);gauge.setAttribute('aria-valuenow',d.toFixed(1))
      gauge.setAttribute('aria-valuetext',depthLabel(d))
      const wanted=preview??(a?passage.target:null)
      wish.hidden=wanted==null
      if(wanted!=null){
        wish.style.top=(9+miniHeight*fraction(max(0,wanted)))+'px'
        wish.textContent=depthLabel(wanted)
      }
      $('#depth').textContent=precision(p.y>.25?p.y:d)
      $('#alt').textContent=p.y-b>=100?String(round(p.y-b)):precision(max(0,p.y-b))
      $('#ground').textContent=landform(p.x,p.z,b)
      $('#bottom').title='海床 '+distance(-b)+'　查看剖面及地形 G'
      $('#region').textContent=p.y>.25?'海面高度':p.y>-.07?'海面':zones[zoneIndex(d)].name
      $('#seafloor').textContent='海床 '+distance(-b)
    }
    const speed=passage.paused?0:pilot.speed
    const progress=speed.toFixed(1)
    if(progress!==readout){
      $('#speed').textContent=progress
      $('#throttle').style.width=(min(1,speed/20)*100)+'%'
      readout=progress
    }
    drawMap()
  }
  return {open,tick,drawMap}
}

