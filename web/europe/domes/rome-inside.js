// Nave geometry follows the three distinct plans in churches-of-rome.info.
// See CREDITS.txt and docs/modules/europe-domes.md for images and limits.
import { Carving, PI, TAU, tex, lit, cream, ivory, ash, coal, frame, pediment, arch, column } from './stonework.js'
import { pair, gilt, bronze, slab, annulus, ceilingView, lintel, pilaster, barrel, spandrels, door, balustrade, pews, candle, sconce, view, hall } from './sanctuary.js'
import { addFloodlights, eveningExposure } from './agnese-lighting.js'
import { impostBand } from './agnese-vaults.js'
import { agnesePlate, nomePlate, drumStrip } from './roman-drums.js'
import { loretoChapel,loretoShell } from './loreto-chapels.js'
import loretoViews from '../../../scripts/europe/domes/loreto_bays.json'
import { loretoDrum } from './loreto-drum.js'
import { agneseFloor, loretoWheel } from './roman-pavements.js'
import { romanCeiling } from './roman-ceilings.js'
import { crossArm, agneseNiche } from './agnese-interior.js'
import { loretoSanctuary, nomeSanctuary, nomeArch, nomeOrgan, twinPilaster } from './twin-altars.js'
import { bernardChapel, bernardBlocked } from './nome-bernard.js'
import { choirOpening, choirScreen, nomePiers } from './nome-orders.js'
import { nomePews } from './nome-seats.js'
import nomeApse from './nome-abside.webp'
import { apseLighting } from './nome-apse-light.js'
import { roundelRadius, nomeRoundel, nomeGallery, nomeSideArch } from './nome-returns.js'
import bernardViews from '../../../scripts/europe/domes/bernardo.json'
import apseViews from '../../../scripts/europe/domes/nomein_15.json'
import nomePavement from '../../../scripts/europe/domes/roman_floor.json'
import agnesePlates from '../../../scripts/europe/domes/agnese_stations.json'
import altarPlates from '../../../scripts/europe/domes/agnese_altars.json'

const oct=PI/8, C=Math.cos(oct), S=Math.sin(oct)
const marble=0xdfd8c7, snow=0xf5f0e3, chestnut=0x94634c
const breccia=0x916b54, serpentine=0x445248, pavonazzo=0xa89a8b

function atop(cx,a,r) {return [cx+r*Math.cos(a),r*Math.sin(a)]}

function cornice(b,x,y,r,h,n,m,zScale=1){
  const radius=n===8?r/C:r
  const rows=[
    [0,-.24],[0,.36,m],[.05,.39],[.1,.19,gilt],[.18,.18,m],[.22,0,bronze],
    [.62,0,m],[.7,.11,gilt],[.79,.16,m],[.82,.28,0x817669],[.86,.31,gilt],[1,.42,m],[1,-.15,m],
  ]
  b.lathe(x,0,rows.map(([t,d,finish=m])=>[y+t*h,radius-d,m.uv?m:finish,(radius-d)*zScale]),m,n,PI/n,false)
}

function table(b,x,y,w,marble,altar=false){
  const h=altar?1.13:.975
  b.box(x,y+.086,0,1.04,.18,w+.19,0x907054)
  b.box(x,y+h*.5,0,.82,h-.12,w,marble)
  b.box(x,y+h-.102,0,1.09,.071,w+.09,gilt)
  b.box(x,y+h,0,1.12,.13,w+.21,snow)
  for(const s of [-1,0,1]){
    const z=s*w*.308
    frame(b,x-.411,y+.224,z,w*.271,h-.414,.036,.029,gilt)
    b.wall(x-.417,y+.28,z,w*.25,h-.508,altar?serpentine:breccia)
    b.disc(x-.446,y+h/2+.02,z,.113,.115,gilt,10)
  }
  for(const s of pair){
    candle(b,x-.12,y+h+.071,w*.422*s)
    if(altar)candle(b,x+.14,y+h+.071,w*.31*s,.96)
  }
}
function frontal(b,x,base,width,h,map,m){
  b.box(x+.19,base+h*.5,0,.34,h+.13,width+.13,m)
  b.wall(x,base,0,width,h,tex(map))
  frame(b,x-.008,base-.042,0,width+.085,h+.084,.059,.072,gilt)
}
function stairs(b,x,width,num,step=.147,face=marble,tread=snow){
  for(let j=0;j<num;j++){
    const riser=step*(j+1)-.049
    b.box(x+(j+.5)*.37,riser/2,0,.378,riser,width-.046*j,face)
    b.box(x+(j+.5)*.37,step*(j+1)-.033,0,.401,.066,width-.046*j,tread)
  }
  return step*num
}
export async function insideAgnese() {
  const b=new Carving(), cx=16.02,flat=9.43,half=5.38,diag=(flat+half)/Math.SQRT2
  const blocked=[]
  agneseFloor(b,cx)
  for(let i=0;i<8;i++){
    const a=i*PI/4, isPier=i%2===1,d=isPier?diag:flat
    const width=isPier?(flat-half)*Math.SQRT2:half*2
    const coords=atop(cx,a,d)
    b.frame(...coords,a,()=>{
      if(isPier)agneseNiche(b,i,width)
      else {
        crossArm(b,i,width,i===4?4.96:i===0?5.65:6.82,stairs)
        for(const s of pair){
          const z=s*(half-.47)
          b.box(-.3,.69,z,1.64,1.38,1.68,pavonazzo)
          column(b,-.47,z,1.36,12.64,.59,breccia,pavonazzo,18)
          for(let j=0;j<24;j++){
            const p=(k,h)=>[-.47+(.594-.056*(h-2)/9)*Math.cos(k*TAU/24),h,z+(.594-.056*(h-2)/9)*Math.sin(k*TAU/24)]
            const u=(j%6)/6
            b.surface([p(j,1.91),p(j+1,1.91),p(j+1,11.78),p(j,11.78)],tex('redMarble'),[[u,0],[u+1/6,0],[u+1/6,1],[u,1]])
          }
          b.wall(-1.237,11.68,z,1.33,1.03,tex('capA'))
          lintel(b,-.071,12.67,z,1.86,.422,1.22,pavonazzo)
          impostBand(b,-.857,z,1.86)
          b.box(-.472,13.371,z,.814,.753,1.86,pavonazzo)
        }
      }
    })
  }
  // An annular masonry bed closes the eight joints of the irregular octagon.
  const ringPhoto=agnesePlate(cx)
  annulus(b,cx,0,20.396,9.454,9.111,ringPhoto)
  annulus(b,cx,0,20.878,13,9.497,pavonazzo)
  annulus(b,cx,0,20.878,9.523,8.89,ringPhoto)
  b.lathe(cx,0,[[20.892,9.559],[20.563,9.536],[20.463,9.392],[20.396,9.127],
    [20.341,9.071],[20.317,8.971],[20.84,8.913]],ringPhoto,96,0,false)
  cornice(b,cx,20.84,9.14,1.44,80,ringPhoto)
  drumStrip(b,cx,9.16,9.16,22.27,35.71,[ringPhoto])
  cornice(b,cx,35.58,9.17,.86,80,ringPhoto)
  romanCeiling(b,cx,'glory')
  for(const s of pair)for(const base of [9.61,17.32])blocked.push(pews(b,base,3.43*s,4.27,5,1.03,'pewA'))
  const canWalk=(x,z)=>{
    if(blocked.some(f=>f(x,z)))return false
    const d=Math.abs(x-cx),v=Math.abs(z)
    // Remain in front of the red cord, the low marble table and the pots.
    if(x>23.412+.423*Math.max(0,v-1.122)&&v<4.017)return false
    return (d<8.08&&v<8.1&&v+d<13.64)||(x>2.66&&x<25.23&&v<3.81)||(d<3.66&&v<9.654)||(d<3.103&&v<12.286)
  }
  const {camera:c}=agnesePlates[0]
  const {camera:oblique}=altarPlates[0]
  const views=[
    view('十字交叉厅',[3.35,1.63,0],[29.7,7.34,0]),
    {...view('圣依搦斯升天',[cx,10.48,0],[cx+.1,40,0]),fov:47},
    view('红色大理石柱',[13.75,1.63,.24],[25.17,8.1,-4.46]),
    view('铜鹰地栅',[cx-2.44,1.63,.14],[cx,0,0]),
    view('管风琴与纪念碑',[cx+4.98,1.63,0],[3.09,8.21,0]),
    {...view('主祭坛与绿色大理石柱',[18.647,1.63,-.178],[29.7,6.72,0]),fov:69},
    {...view('火焰中的圣依搦斯',[cx,1.63,5.178],[cx,6.09,15.989]),fov:62},
    {...view('圣塞巴斯蒂安',[cx,1.63,-5.671],[cx,5.764,-16.025]),fov:62},
    {...view('圣策肋济亚浮雕',[19.229,2.611,-5.736],[24.51,4.277,-8.43]),fov:72},
    {...view('教宗英诺森十世',[8.184,7.23,0],[2.294,7.47,0]),fov:62},
    ceilingView('agnese','鸽子与金色光环 · 实拍机位'),
    {name:'四德壁画与金色筒拱',eye:c.slice(0,3),target:c.slice(3,6),fov:c[6],up:c.slice(8,11)},
    {name:'从左侧廊斜望主祭坛',eye:oblique.slice(0,3),target:oblique.slice(3,6),fov:oblique[6],up:oblique.slice(8,11)},
  ]
  const evening=eveningExposure(b)
  const room=await hall(b,'纳沃纳圣依搦斯堂',views,canWalk,{hemi:1.34,key:.54,
    sky:0xeaeef9,bounce:0xd4d2da,sun:0xffeee5,lamps:[
    [cx,13,0,143,26],[23.74,5.3,.2,57,12],[cx,4.53,-6.2,53,13],[cx,4.11,6.2,53,13]
  ]})
  addFloodlights(room,evening,b.floodlightMounts)
  room.ground=(x,z)=>Math.abs(z)<9.654?0:Math.abs(z)<10.024?.147:.294
  return room
}

// Santa Maria di Loreto and Santissimo Nome occupy two very different
// footprints. The former has a regular octagon with four conchs, the latter
// is an oval, cut by a pair of axial and four diagonal chapels.
const loretoPlan = {
  cx:10,rx:7.36,rz:7.36,cornice:11.34,base:19.33,top:27.74,
  images:['altarL',null,'organL',null,null,null,null,null],
}
const nomePlan = {
  cx:12.41,rx:7.55,rz:7.81,cornice:13.08,base:25.54,top:35.71,
  // The wider and the close frontal photograph of St Anne both represent
  // bay 2. No front view of the St Aloysius canvas has been verified.
  images:['gloriaN','joseph','anne',null,null,'chapel2','chapel1','crucifixN'],
}
function apse(b,nome,w,depth,spring,rise,top) {
  // In Loreto the first riser is behind the gate, not at the arch.
  if(!nome)return loretoSanctuary(b,w,depth,spring,rise,top,.13)
  const elevation=stairs(b,-.14,w-.05,2,.147,0xb6aa9b,0xdfd9ce)
  const landing=-.14+2*.37+(.401-.37)*.5
  b.box((depth+landing)/2,elevation*.5,0,depth-landing,elevation,w,marble)
  nomeSanctuary(b,w,depth,spring,rise,top,elevation)
}
function vestibule(b,nome,main,i,w,spring,rise,depth){
  const back=depth-.07
  for(const s of pair)b.frame(depth*.5,s*w*.5,s*PI/2,()=>{
    b.wall(0,-.027,0,depth+.064,spring+.062,0xbeb4ab)
    for(let j=0;j<2;j++){
      frame(b,-.04,.47+j*3.5,0,depth*.71,2.85,.086,.089,bronze)
    }
  })
  barrel(b,0,depth,w,spring,rise,0xa48b71,gilt,3)
  b.wall(depth,-.027,0,w+.056,spring+rise+.065,0x958777)
  door(b,back,0,0,main?2.74:2.29,main?4.43:3.11,breccia)
  const y=nome?6.01:4.1
  if(!main||nome){
    b.box(.54,y-.14,0,1.41,.32,w,marble)
    balustrade(b,-.19,y,0,w,1.16,breccia,14)
    if(nome)nomeOrgan(b,y+.953,w+.18)
    else if(i===2)frontal(b,.53,y+.73,w*.91,2.78,'organL',0x80532b)
    else frontal(b,.53,y+.73,w*.91,2.56,'choirLeftL',0x80532b)
  }else{
    b.disc(back-.08,spring,0,w*.41,w*.39,0xad8d6a,24,0,PI)
    b.ring(back-.22,spring,0,w*.44,w*.41,.18,.14,gilt,24,0,PI)
  }
}

function chapel(b,i,nome,w,spring,rise,depth,photo){
  if(!nome)return loretoChapel(b,i)
  const half=w/2
  if(i===6)return bernardChapel(b,w,spring,rise,depth)
  // These chapels have very shallow elliptical saucer vaults. The four
  // doors on the diagonal sit beneath a projecting balustraded gallery.
  const mid=depth*.56
  b.wall(depth,0,0,w,spring+rise,0x7f7061)
  const vault={1:'josephVault',2:'anneVault',5:'saintsVault',7:'crucifixVault'}[i]
  const pilasters={1:'josephCurve',2:'anneCurve',5:'saintsCurve',7:'crucifixCurve'}[i]
  const h=i%2?5.242:6.865
  if(vault){
    const m=tex(vault,0xffffff,([,y,z])=>[.5+z/w,(y-h)/(spring+rise-h)],1.31)
    b.wall(depth-.051,h,0,w,Math.max(.078,spring-h),m)
    b.disc(depth-.083,spring,0,half,rise,m,32,0,PI)
  }
  if(i%2===0)lintel(b,depth-.057,h-.204,0,w,.352,.445,ivory)
  for(const s of pair){
    const z=s*(half-.298)
    b.box(depth-.161,h*.5,z,.441,h,.644,0x898375)
    if(pilasters)b.wall(depth-.389,.302,z,.561,h-.376,tex(pilasters))
    // The diagonal side rooms have chamfered rear corners. The narrow
    // faces carry inset frames rather than another altarpiece.
    b.frame(depth-.481,s*(half-.279),s*.924,()=>{
      b.wall(0,0,0,1.112,spring+.011,0x887157)
      frame(b,-.021,.733,0,.764,spring-1.423,.047,.029,gilt)
      if(pilasters)b.wall(-.039,.779,0,.684,spring-1.544,tex(pilasters))
    })
    b.frame(mid-.06,s*half,s*PI/2,()=>{
      b.wall(0,-.027,0,depth+.48,spring+.062,0x9a8270)
      pilaster(b,-.03,0,.24,spring,.68,serpentine)
      for(const k of pair)frame(b,-.045,1.57,k*depth*.33,.71,spring-2.42,.096,.14,0xc3ad86)
    })
  }
  barrel(b,0,depth,w,spring,rise,0x675a51,0x957551,2)
  if(i%2)nomeGallery(b,w,spring,rise,i===1||i===7)
  const location=depth-.29
  const pictureW=i%2?w*.624:w*.598
  const pictureH=i%2?4.16:5.53
  for(const s of pair){
    column(b,location-.12,s*(pictureW/2+.18),.43,pictureH+1.38,.116,serpentine,gilt,10)
  }
  if(photo)frontal(b,location,1.16,pictureW,pictureH,photo,0x846e54)
  else arch(b,location,1.16,0,pictureW,pictureH,.171,gilt,0x312922,.493)
  table(b,location-.73,.016,w*.626,breccia)
}
// The paving visible between the last pews and the sanctuary in Sixtus's
// photograph. No fragments of the lectern or stanchions are projected here.
function nomeThreshold(b){
  // Preserve the panel's measured corners and the unobstructed star.
  // Where the roundel overlaps the old panel, close its hidden front
  // border on a curve, blending out at x = 14.72.
  const {edge,centre,scroll}=nomePavement,end=edge[0][0]
  const stonePoint=(x,y,z)=>{
    const limit=12.41+Math.sqrt(Math.max(0,(roundelRadius+.034)**2-z*z))
    const taper=Math.max(0,1-(x-end)/1.14)
    return [x+Math.max(0,limit-end)*taper*taper,y,z]
  }
  const grey=0x706766,rosso=0x936859,ochre=0xb8946c,light=0xddd6c8
  const at=(row,col,s,u)=>{
    const a=edge[row],c=edge[row+1]
    return stonePoint(a[0]+u*(c[0]-a[0]),.0018,s*(a[col]+u*(c[col]-a[col])))
  }
  const pivot=centre.reduce((n,r)=>n+r[0],0)/centre.length
  for(const s of pair){
    for(let j=0;j<edge.length-1;j++){
      const n=j===0?16:1
      for(let i=0;i<n;i++)for(const k of [1,2]){
        const a=i/n,c=(i+1)/n
        b.surface([at(j,k,s,a),at(j,k,s,c),at(j,k+1,s,c),at(j,k+1,s,a)],k===1?grey:rosso)
      }
    }
    for(let j=1;j<scroll.length;j++){
      const part=(i,k)=>{
        const [x,v]=scroll[i],f=1-i*.046
        return stonePoint(x+k*(14.38-x)*f,.003,s*(v+k*(.66-v)*f))
      }
      const strip=(a,d,m)=>b.surface([part(j-1,a),part(j,a),part(j,d),part(j-1,d)],m)
      strip(-.064,.048,grey)
      strip(.048,.383,light)
      strip(.383,.778,rosso)
    }
    for(let j=1;j<centre.length;j++){
      const part=(i,t)=>{
        const [x,v]=centre[i]
        return stonePoint(pivot+t*(x-pivot),.0027,t*v*s)
      }
      b.surface([part(j-1,1.16),part(j,1.16),part(j,1),part(j-1,1)],ochre)
      b.surface([part(j-1,1),part(j,1),part(j,.931),part(j-1,.931)],grey)
      b.surface([part(j-1,.931),part(j,.931),part(j,0)],light)
    }
  }
  const [[x,w,z]]=edge
  for(const [a,c,h,m] of [[x,x+.152,w,grey],[x+.152,x+.269,z,rosso]]){
    for(let j=0;j<32;j++){
      const v=h*(j/16-1),t=v+h/16
      b.surface([stonePoint(a,.0034,v),stonePoint(a,.0034,t),
        stonePoint(c,.0034,t),stonePoint(c,.0034,v)],m)
    }
  }
}
function inlaidFloor(b,plan,nome){
  const {cx,rx,rz}=plan
  // Continue the bedding underneath the side altars. The Nome transept
  // reaches 11.39 m on both sides before allowance for the wall.
  slab(b,cx+1,0,-.016,26,23.19,0xd5c4b1)
  // The marble boards stay legible from ground level, including their
  // narrow joints, dark perimeter bands and concentric stone roundels.
  for(let x=-11;x<=11;x++){
    const width=nome?1.03:.82
    const off=x%2?1.81:0
    for(let z=-3;z<=3;z++){
      const color=((x*x+z*17+11)%7+7)%7
      const pale=[0xe5e1d9,0xd6d1ca,0xc9bfac,0xddd7c8,0xe5dbd3,0xdad5d1,0xd3ccc1]
      slab(b,cx+x*width,3.62*z+off,-.01,width-.012,3.608,nome?pale[color]:[0xbec0be,0xc4c0b8,0xbdbebb,0xb9b8b3,0xbcc0bc,0xbfbdb9,0xbcb9b7][color])
    }
  }
  for(const [d,t,m] of [[0,.091,serpentine],[.14,.135,0xa7937a],[1.02,.07,serpentine],[1.17,.163,breccia],[1.432,.058,serpentine]]){
    const r=(rx-d)/(nome?1:C)
    annulus(b,cx,0,-.004,r,r-t,m,nome?64:8,oct,rz/rx)
  }
  if(nome)for(const s of pair){
    const strip=1.03
    for(const [z,w,m] of [[strip+.41,.071,bronze],[strip+.31,.067,serpentine],[strip+.21,.09,0xa39382]]){
      slab(b,cx,0+s*z,-.003,rx*2,w,m)
    }
  }
  if(nome){
    nomeRoundel(b,cx)
    nomeThreshold(b)
  }else loretoWheel(b,cx)
}
function ovalTransition(b,cx,rx,rz,y0,y1){
  // Interpolate between the polygonal sill and the circular/elliptic drum.
  const point=(j,t)=>{
    const a=TAU*j/80, apothem=1/Math.cos((a+oct)%(2*oct)-oct)
    const r=(1-t)*apothem+t
    return [cx+r*rx*Math.cos(a),y0+(y1-y0)*t,r*rz*Math.sin(a)]
  }
  for(let j=0;j<80;j++)b.surface([point(j,0),point(j,1),point(j+1,1),point(j+1,0)],0xdccbaf)
}
function twinBay(b,plan,i,nome){
  const {cx,rx,rz,cornice:top,images}=plan
  const a=i*PI/4,s=Math.sin(a),c=Math.cos(a)
  const half=Math.tan(oct)*Math.hypot(rz*c,rx*s),width=2*half
  const origin=[cx+rx*c,rz*s], angle=Math.atan2(rx*s,rz*c)
  const diagonal=i%2===1, entry=i===4, main=i===0
  const shell=!nome&&diagonal
  const clear=nome?(diagonal?3.83:main?5.11:4.53):shell?loretoShell.clear:4.49
  const spring=nome?(diagonal?5.46:9.12):shell?loretoShell.spring:7.04
  const rise=clear*.5
  const depth=main?(nome?4.42:9.09):entry?(nome?4.26:2.11):diagonal?(nome?4.89:loretoShell.barrel+loretoShell.radius):nome?3.58:2.04
  const facia=nome?0xe3c8b5:ivory
  b.frame(...origin,angle,()=>{
    const choir=nome&&(i===1||i===7)
    if(choir){
      const {radius:r,spring:h}=choirOpening
      spandrels(b,0,width,2*r,h,r,0,top+.07,0x8b827b,0x82705e)
      choirScreen(b)
    }else spandrels(b,0,width,clear,spring,nome&&main?rise*.854:rise,0,top+.07,facia,nome?0xccb7a6:gilt)
    for(const side of pair){
      if(nome&&main){
        nomePiers(b,side)
        continue
      }
      if(choir&&((i===1&&side<0)||(i===7&&side>0)))continue
      const z=side*(half-.31)
      // The two diagonals share the corner with the projecting Loreto
      // piers. Leave room for their actual returns at the octagon junction.
      if(!nome&&((i===1&&side<0)||(i===7&&side>0))){
        twinPilaster(b,i,side,z,top,spring,nome,true)
        continue
      }
      if(!main||nome)pilaster(b,-.03,z,0,top,.67,nome?0xddc5b7:marble,gilt,6)
      if(nome){
        b.wall(-.347,1.23,z,.52,top-2.23,0xd3b6a6)
        frame(b,-.372,1.25,z,.57,top-2.32,.033,.04,gilt)
      }
      if(side>0&&!main&&i!==7)sconce(b,-.43,3.21,z)
      if(choir){
        twinPilaster(b,i,side,z,top,spring,nome,false,true)
        continue
      }
      b.box(-.16,spring*.5,side*(clear/2+.149),.36,spring,.279,serpentine)
      frame(b,-.35,1.43,side*(clear/2+.145),.31,spring-1.78,.043,.038,gilt)
      b.box(-.21,spring-.05,side*(clear/2+.14),.51,.21,.56,snow)
      twinPilaster(b,i,side,z,top,spring,nome)
    }
    if(!choir&&!(nome&&main))b.ring(-.22,spring,0,clear/2+.34,rise+.34,.069,.083,gilt,32,0,PI)
    if(main)apse(b,nome,clear,depth,spring,rise,top)
    else if(entry||(!nome&&!diagonal))vestibule(b,nome,entry,i,clear,spring,rise,depth)
    else chapel(b,i,nome,clear,spring,rise,depth,images[i])
    if(nome&&main)nomeArch(b,clear,spring,top)
    else if(nome&&i%2===0)nomeSideArch(b,clear,spring,top)
  })
}
async function twins(plan,nome) {
  const {cx,rx,rz,cornice:y,base}=plan
  const b=new Carving(),blocked=[]
  inlaidFloor(b,plan,nome)
  for(let i=0;i<8;i++)twinBay(b,plan,i,nome)
  cornice(b,cx,y,rx,1.36,8,nome?0xd0b9a8:0xbe9e6e,rz/rx)
  if(nome){
    ovalTransition(b,cx,rx,rz,y+1.29,y+1.74)
    const r=Math.min(rx,rz),windows=nomePlate(cx,rz,rx)
    annulus(b,cx,0,y+1.73,rz+.35,rx-.16,marble)
    drumStrip(b,cx,r,rz,y+1.71,base-.58,windows)
    cornice(b,cx,base-.69,r,.72,80,0xb7a487,rz/rx)
    romanCeiling(b,cx,'stucco')
  }else{
    loretoDrum(b,cx,rx)
    romanCeiling(b,cx,'mariani')
  }
  for(const s of pair){
    if(nome){
      blocked.push(nomePews(b,cx-4.234,2.84*s,3.07,4,1.01))
      blocked.push(nomePews(b,cx+1.393,2.84*s,3.07,4,1.01))
    }else{
      blocked.push(pews(b,cx-4.32,2.62*s,3.05,4,1.04,'pewL'))
      blocked.push(pews(b,cx+1.08,2.62*s,3.05,4,1.04,'pewL'))
    }
  }
  function canWalk(x,z){
    const d=x-cx,s=Math.abs(z),v=Math.abs(d)
    if(nome&&z<-4.66&&bernardBlocked(-z-rz,d))return false
    if(blocked.some(f=>f(x,z)))return false
    if(d<0&&x>1.29&&s<1.804)return true
    // Stay on the nave marble in front of the two tassels. The actual
    // step occurs beyond them and is never part of the walking area.
    if(!nome&&d>6.47&&x<20.31&&s<1.714)return true
    return (v<rx-.53&&s<rz-.49&&v+s<Math.SQRT2*rx-.72)
  }
  const title=nome?'圣母圣名堂':'洛雷托圣母堂'
  const views=[
    view('从门廊望向主祭坛',[2.12,1.63,.04],[cx+rx+2.4,5.91,0]),
    {...view(nome?'鎏金浮雕与圣三一':'马里亚尼的八幅穹顶画',[cx,5.11,0],[cx+.08,base+3,0]),fov:nome?46:59},
    view(nome?'圣母圣婴像':'洛雷托圣母像',[cx+4.57,1.63,0],[cx+rx+3.32,4.71,0]),
    view(nome?'圣伯尔纳铎小堂':'三贤士小堂',[cx,1.63,0],nome?[cx,4.1,-10.52]:[cx+7.21,3.99,7.21]),
    view(nome?'入口上方的管风琴':'侧门乐廊',[cx+.12,1.63,0],nome?[2.17,7.36,0]:[cx,6.35,8.1]),
    {...view(nome?'祭坛与天使群':'杜肯努瓦的圣苏撒纳',nome?[19.771,3.01,0]:[22.9,4.7,.8],nome?[23.37,4.41,0]:[24.74,4.15,-1.887]),fov:56},
    nome?ceilingView('nome','圣三一与八幅浮雕 · 实拍机位'):ceilingView('loreto','蓝色星环与八道金肋 · 实拍机位'),
    ...(nome?[...bernardViews,...apseViews]:loretoViews).map(({title,camera:c,sky})=>({
      name:title,eye:c.slice(0,3),target:c.slice(3,6),fov:c[6],up:c.slice(8,11),...(sky==null?{}:{sky})
    })),
  ]
  const room=await hall(b,title,views,canWalk,{hemi:nome?1.329:1.224,key:.461,
    sky:0xf2f1f6,bounce:0xc9c5c1,sun:0xffedd7,lamps:[
    [cx,9.01,0,98,22,0xffeadb],[cx+rx+.6,5.66,.05,33,11],
    [cx-1.04,4.76,5.41,21,9,0xffd094],[cx-1.04,4.76,-5.41,21,9,0xffd094]
  ]},nome?{nomeApse}:null)
  if(nome)apseLighting(room,b.tapers)
  return room
}
export const insideLoreto=()=>twins(loretoPlan,false)
export const insideNome=()=>twins(nomePlan,true)
