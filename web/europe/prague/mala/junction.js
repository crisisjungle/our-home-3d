// Malostranské náměstí. MHMP supplies the bases, not the boom ends,
// brackets or dial. See junction.py for the image measurements.
import {frame,mix,lerp,TAU} from '../vitus/mesh.js'
import spans from './spans.json'
const black='signalGreen',red='ember'
const globes=[
  [100679,-490.146,-163.756,2],[100680,-489.029,-179.022,2],
  [100681,-487.862,-196.275,2],[100682,-485.781,-211.583,2],
  [100683,-511.811,-217.406,4],[100688,-516.684,-175.385,4]]
const clock=[-508.258,-214.403]
const longArm=[-487.843,-211.605],shortArm=[-482.57,-232.555]
const nearCross=[-505.267,-228.64],hotelCross=[-472.83,-231.37],back=[-502.681,-216.269]
const feet=[...spans.poles.map(([x,,z])=>[x,z,.356]),...globes.map(([,x,z])=>[x,z,.361]),[...clock,.31],[...longArm,.341],[...shortArm,.33],
  [...nearCross,.299],[...hotelCross,.299],[...back,.247]]
export function junctionBlocked(x,z){
  if(x< -518||x> -472||z< -234||z> -161)return false
  return feet.some(([a,c,r])=>(x-a)**2+(z-c)**2<r*r)
}
export const junctionLights=globes.map(([,x,z])=>[x,z,6.7])
const facing=(x,z,a)=>frame([x,z],[x+Math.cos(a),z-Math.sin(a)])

function lights(b,walk){
  for(const [id,x,z,n] of globes){
    const y=walk(x,z)
    b.lathe(black,x,y,z,[[-.025,.128],[.095,.14],[.11,.121],[.61,.112],[.693,.096],[.752,.085],
      [2.679,.076],[2.701,.091],[2.778,.091],[2.801,.072],[4.68,.06],[4.704,.077],[4.783,.077],[4.803,.059],
      [6.419,.054],[6.446,.067],[6.997,.062],[7.059,.024],[7.07,0]],10)
    // Four opaline globes on the west bank of the tracks. East lamps
    // have two visible arms in mT9 and mT35. Rear hardware is unresolved.
    for(let i=0;i<n;i++){
      const a=TAU*i/n+(n===4?-.24:.091),dx=Math.cos(a),dz=-Math.sin(a)
      const p=(r,h)=>[x+r*dx,y+h,z+r*dz]
      b.rail(black,[[.059,6.297],[.15,6.872],[.185,6.993],[.222,7.05],[.286,7.081],[.436,7.082]].map(([r,h])=>p(r,h)),.033,6,1.11)
      b.line(black,p(.056,6.351),p(.112,6.971),.019,5)
      const [u,h,v]=p(.421,6.7)
      b.lathe(black,u,h,v,[[.191,.085],[.222,.067],[.281,.027],[.383,.024],[.399,.009]],8)
      b.lathe('glassMilk',u,h,v,Array.from({length:11},(_,j)=>{
        const w=Math.PI*j*.1
        return [-.225*Math.cos(w),.225*Math.sin(w)]
      }),14,.935)
    }
  }
}

// Historic three-faced public clock. Hands follow the long and short
// silhouettes in Kmínek's Sept 2012 plate, close to its EXIF time.
export function dialTexture(){
  const c=document.createElement('canvas')
  c.width=c.height=384
  const g=c.getContext('2d')
  g.fillStyle='#18211f';g.fillRect(0,0,384,384)
  g.translate(192,192)
  g.beginPath();g.arc(0,0,184,0,TAU);g.fillStyle='#e7e7dc';g.fill()
  g.fillStyle='#142025';g.strokeStyle='#142025'
  g.font='bold 37px sans-serif'
  g.textAlign='center';g.textBaseline='middle'
  for(let i=0;i<60;i++){
    g.save()
    const a=i*TAU/60
    g.rotate(a)
    g.fillRect(i%5?-1:-2.7,-178,i%5?2:5.4,i%5?8:15)
    g.restore()
    if(i%5===0)g.fillText(String(i===0?12:i/5),134*Math.sin(a),-134*Math.cos(a)+1,50)
  }
  for(const [a,r,w]of [[(5+33/60)/12,98,13],[33/60,155,8]]){
    g.save();g.rotate(a*TAU);g.fillRect(-w/2,-r,w,r+11);g.restore()
  }
  g.beginPath();g.arc(0,0,10,0,TAU);g.fill()
  return c
}
function timepiece(b,walk){
  const [x,z]=clock,y=walk(x,z)
  b.lathe(black,x,y,z,[[-.03,.127],[.165,.117],[.393,.089],[.459,.063],[3.279,.049],
    [3.289,.092],[3.382,.096],[3.411,.157]],10,.859)
  const r=.276,H=y+3.84,w=r*Math.sqrt(3),start=.469
  for(let j=0;j<3;j++){
    const f=facing(x,z,start+TAU*j/3)
    b.prism(black,f,-w,w,H-.471,H+.47,r-.045,r,.742)
    b.face(black,f(-w,H+.47,r),f(w,H+.47,r),[x,H+.47,z])
    b.face(black,f(-w,H-.471,r),[x,H-.471,z],f(w,H-.471,r))
    b.ring(black,f,0,H,r+.012,.409,.022,40,1.426)
    b.grid('streetDial',1,1,(u,v)=>f((u-.5)*.847,H+(v-.5)*.847,r+.007),(u,v)=>[u,1-v])
  }
  b.lathe(black,x,H+.47,z,[[0,.083],[.049,.099],[.071,.081],[.135,.041],[.149,.01]],9)
}
function roundel(b,f,u,h,d,r,mat,shade=1,n=16){
  const t=(i)=>f(u+r*Math.cos(i*TAU/n),h+r*Math.sin(i*TAU/n),d)
  const center=f(u,h,d)
  for(let i=0;i<n;i++)b.face(mat,center,t(i),t(i+1),null,shade)
}
function lantern(b,f,u,y,d,r,signal,pedestrian=false){
  b.prism(black,f,u-r*1.29,u+r*1.29,y-r*1.28,y+r*1.28,d-.227,d,.552)
  b.ring(black,f,u,y,d+.009,r*1.054,.011,14,1.54)
  roundel(b,f,u,y,d+.011,r,signal&&!pedestrian?red:'iron',signal&&!pedestrian?1:.264)
  b.grid(black,11,1,(s,t)=>{
    const a=Math.PI*(s*1.143-.0715)
    return f(u+1.123*r*Math.cos(a),y+1.122*r*Math.sin(a),d+.004+t*(.097+.106*Math.sin(a)))
  },null,.766)
  if(signal&&pedestrian){
    roundel(b,f,u,y+.62*r,d+.018,.173*r,red)
    b.prism(red,f,u-r*.191,u+r*.191,y-.15*r,y+.396*r,d+.014,d+.019)
    for(const i of [-1,1]){
      b.line(red,f(u+i*r*.136,y-.1*r,d+.019),f(u+i*r*.148,y-.733*r,d+.018),.009,6)
      b.line(red,f(u+i*r*.23,y+.325*r,d+.02),f(u+i*r*.306,y-.059*r,d+.019),.007,6)
    }
  }
}
function pair(b,x,y,z,angle,side=false){
  const f=facing(x,z,angle)
  for(const i of [-1,1]){
    for(let j=0;j<3;j++)lantern(b,f,i*.154,y+.285*(1-j),.176,.105,j===0)
    b.prism(black,f,-.087,.087,y+i*.318-.044,y+i*.318+.044,-.125,-.03,.64)
  }
  if(side)b.prism(black,f,-.045,.045,y-.245,y+.245,-.115,-.07)
}
function boom(b,walk,base,end,angle,north){
  const [x,z]=base,h=walk(x,z),[a,y,c]=end,side=frame(base,[a,c])
  b.lathe(north?black:'foundation',x,h,z,[[-.041,.127],[.249,.117],[.339,.089],[1.18,.089],[1.201,.103],
    [1.244,.085],[3.132,.078],[3.16,.086],[3.214,.078],[y-h-1.18,.069]],10,.82)
  const curve=[side(0,y-1.18,0)]
  const ctrl=side(0,y-.083,0),tip=side(1.239,y+.018,0)
  for(let i=1;i<=8;i++){
    const t=i/8
    curve.push(lerp(lerp(curve[0],ctrl,t),lerp(ctrl,tip,t),t))
  }
  curve.push([a,y,c])
  b.rail(north?black:'foundation',curve,v=>.073-.021*v,8,.866)
  pair(b,a,y,c,angle)
  if(north)return
  const f=facing(x,z,angle)
  const Y=12.976
  for(const [r,d,key] of [[.435,.152,'sash'],[.412,.157,'signalRed'],[.297,.162,'sash']]){
    b.face(key,f(0,Y-r,d),f(r*.866,Y+r*.5,d),f(-r*.866,Y+r*.5,d))
  }
  b.face('zincPost',f(-.376,Y+.218,.143),f(.376,Y+.218,.143),f(0,Y-.435,.143))
  b.line('iron',f(0,Y,0),f(0,Y,.147),.033,6)
  pair(b,x,Y-1.08,z,angle,true)
}
function pedestrian(b,walk,base,y,angle,hotel){
  const [x,z]=base,h=walk(x,z),f=facing(x,z,angle)
  const top=hotel?13.459:y+.406
  b.lathe(black,x,h,z,[[-.011,.091],[.12,.092],[.495,.067],[1.128,.064],[1.149,.055],[top-h-.03,.048],[top-h,.001]],9)
  const offset=hotel?-.146:.0
  for(const n of [0,1]){
    lantern(b,f,offset,y-n*.276,.335,.102,n===0,true)
    b.line(black,f(0,y-n*.276,0),f(offset,y-n*.276,.119),.031,6)
  }
  for(const j of [-1,1]){
    const d=.023*j
    b.prism('iron',f,-.075,.075,h+.963,h+1.23,d-.075,d+.075,.674)
    b.prism('sandgold',f,-.061,.061,h+.979,h+1.213,d-.081,d+.082)
  }
  roundel(b,f,0,h+1.134,.108,.04,'signalGreen',.821,10)
  if(hotel){
    b.rail(black,[f(0,top-.142),f(0,top-.023),f(.023,top+.006),f(.076,top-.013),f(.172,top-.089)],.028,6)
    b.prism(black,f,-.037,.137,top-.82,top-.132,-.13,-.08,.744)
  }
}
export function junction(b,walk){
  suspension(b,walk)
  lights(b,walk)
  timepiece(b,walk)
  boom(b,walk,longArm,[-494.617,15.404,-207.73],-.251,false)
  boom(b,walk,shortArm,[-478.217,15.359,-232.422],Math.PI+.063,true)
  pedestrian(b,walk,nearCross,12.57,.164,false)
  pedestrian(b,walk,hotelCross,11.4,-.076,true)
  const [x,z]=back,y=walk(x,z)
  b.post('zincPost',x,z,.028,y-.014,12.55,9)
  const f=facing(x,z,-.19)
  roundel(b,f,0,12.39,.04,.34,'zincPost',.836,24)
  b.ring('zincPost',f,0,12.39,.039,.339,.014,22,.721)
  b.prism('zincPost',f,-.212,.212,11.788,12.015,.028,.048,.811)
  for(const d of [12.185,12.521])b.prism('iron',f,-.059,.059,d-.015,d+.015,-.03,.052)
}

// Straight contact chords between paired clamps. The span wires turn
// up towards insulators at masonry studs or the three independent poles.
function suspension(b,walk){
  const {rows,poles,spur}=spans
  const shade=.587
  const offset=(a,b,d)=>{
    const u=Math.hypot(...a.map((x,k)=>x-b[k]))
    return lerp(a,b,d/u)
  }
  const hold=(a,c,r=.012)=>b.line(black,a,c,r,5,shade)
  for(const [x,top,z] of poles){
    const y=walk(x,z)
    b.lathe('fern',x,y,z,[[-.027,.163],[.19,.167],[1.881,.151],[1.961,.148],[2.011,.096],
      [top-y-.144,.084],[top-y-.119,.141],[top-y-.083,.141],[top-y-.044,.111],[top-y,.086],[top-y+.061,.083],[top-y+.151,.01]],12)
    for(const h of [1.984,2.083,top-y-.21])b.post(black,x,z,.114,y+h,y+h+.039,10)
  }
  for(const i of [1,2])b.rail(black,rows.map(row=>row[i]),.0098,6,shade)
  for(const [j,row] of rows.entries()){
    const [left,a,q,right]=row
    const eyes=[a,q].map((p,i)=>{
      const dir=rows[j?j-1:1][1+i]
      const pin=offset(p,dir,.157)
      const h=[p[0],p[1]+(j===9?.267:.201),p[2]]
      hold(pin,offset(p,dir,-.103),.023)
      hold(p,h,.016)
      b.post('zincPost',p[0],p[2],.026,p[1]+.068,h[1]-.064,7,.57)
      return h
    })
    hold(...eyes,.0061)
    const arms=[j===2?[spur,eyes[0]]:[left,eyes[0]],[right,eyes[1]]]
    if(j===2)arms.push([left,spur],[rows[1][0],spur])
    for(const [p,v] of arms){
      const end=offset(v,p,.562)
      const site=offset(p,v,Math.min(1.17,Math.hypot(p[0]-v[0],p[2]-v[2])*.27))
      const clamp=offset(site,p,.323)
      hold(p,v,.0059)
      hold(clamp,site,.025)
      for(const k of [.016,.286]){
        const e=offset(clamp,site,k)
        hold(e,offset(e,site,.028),.043)
      }
      if(!poles.some(([x,,z])=>x===p[0]&&z===p[2])&&p!==spur){
        hold(p,offset(p,v,.21),.033)
        hold([p[0],p[1]-.17,p[2]],offset(p,v,.164),.015)
        hold([p[0],p[1]-.206,p[2]],[p[0],p[1]+.182,p[2]],.051)
      }
      if(v===spur)continue
      const k=v===eyes[0]?1:2,t=row[k]
      const near=j>0?rows[j-1][k]:rows[1][k]
      hold(end,offset(t,near,.231),.0095)
      if(j<rows.length-1)hold(end,offset(t,rows[j+1][k],.203),.0095)
    }
  }
}
