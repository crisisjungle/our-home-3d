// Rome, S. Maria di Loreto. Bay numbers 1, 3, 5, 7 correspond to 5, 3,
// 12 and 10 in the Churches of Rome legend. All four recesses have curved
// backs. Only the Magi and Crucifix vaults have complete source photographs.
import { PI, tex, frame } from './stonework.js'
import { pair } from './sanctuary.js'
import evidence from '../../../scripts/europe/domes/loreto_conches.json'

export const loretoShell=evidence.shell
const {barrel:e,radius:r,spring:h,clear,top,bottom,dado,shelf}=loretoShell
const edge=clear/2,half=PI/2
const gilt=0xc59a5e,pale=0xe2d4b9,cream=0xcbbaa4,bronze=0x88603d
const stone=0xb59174,dark=0x483529,rose=0x75493a,grey=0x766759
const blend=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.min(1,Math.max(0,x))
const picture=(map,gain=1)=>tex(map,0xffffff,null,gain)
const knots=(u,rows)=>{
  for(let i=1;i<rows.length;i++)if(u<=rows[i][0]){
    const a=rows[i-1],c=rows[i],t=clamp((u-a[0])/(c[0]-a[0]))
    return c.slice(1).map((v,k)=>blend(a[k+1],v,t))
  }
  return rows[rows.length-1].slice(1)
}
function grid(b,nu,nv,point,m){
  let prev
  for(let i=0;i<=nu;i++){
    const row=[]
    for(let j=0;j<=nv;j++){
      const p=point(i/nu,j/nv)
      row.push(p)
      if(i&&j){
        const q=[prev[j-1],row[j-1],p,prev[j]]
        b.surface(q.map(t=>t[0]),m,q.map(t=>t[1]))
      }
    }
    prev=row
  }
}
const wall=(a,y,d=0)=>[e+(r-d)*Math.cos(a),y,(r-d)*Math.sin(a)]
const conch=(a,t,d=0)=>[e+(r-d)*Math.cos(a)*Math.cos(t),h+(r-d)*Math.sin(t),(r-d)*Math.sin(a)*Math.cos(t)]
const local=(rect,x,y)=>[(x-rect[0])/(rect[2]-rect[0]),1-(y-rect[1])/(rect[3]-rect[1])]
function curved(b,a,c,low,high,d,m,n=16){
  grid(b,n,1,(s,t)=>[wall(blend(a,c,s),blend(low,high,t),d),[s,t]],m)
}
function cornice(b,lo,hi,d,m,a=-half,c=half){
  curved(b,a,c,lo,hi,d,m,32)
  for(const y of [lo,hi]){
    grid(b,32,1,(s,t)=>[wall(blend(a,c,s),y,t*d),[s,t]],m)
  }
}
// Reproject the two independent photographs, including the original roll.
// Do not reuse the Magi fresco on a different vault, even in the distance.
function lens(j){
  const {camera:[x,y,z,a,p,f,w],size:[u,v]}=evidence.portraits[j]
  const A=Math.sin(a),B=Math.cos(a),C=Math.sin(p),D=Math.cos(p),E=Math.sin(w),F=Math.cos(w)
  return q=>{
    const X=q[0]-x,Y=q[1]-y,Z=q[2]-z
    const depth=B*X+A*Z,right=-A*X+B*Z,up=D*Y-C*depth
    const k=f/(D*depth+C*Y)
    return [u/2+(F*right+E*up)*k,v/2-(F*up-E*right)*k]
  }
}
const lenses=[lens(0),lens(1)]
const fields=[
  {vault:'marzettiVault',vRect:[111,79,442,308],wall:'marzettiWall',wRect:[136,281,409,564]},
  {vault:'croceVault',vRect:[108,47,428,290],wall:'croceWall',wRect:[127,258,403,578]}
]

function arch(b,i){
  const j=i===1?0:i===7?1:-1,photo=fields[j]
  // The front ring and back of the barrel use the exact same 24 segments
  // as the spandrels and the two edges of the hemispherical ceiling.
  const path=(a,t)=>{
    const x=e*t,radius=blend(edge,r,t)
    return [x,h+radius*Math.sin(a),radius*Math.cos(a)]
  }
  grid(b,24,5,(s,t)=>{
    const point=path(s*PI,t)
    if(!photo)return [point,[s,t]]
    const [u,v]=lenses[j](point)
    return [point,local(photo.vRect,u,v)]
  },photo?picture(photo.vault,1.15):stone)
  for(const [x,rad,t,d,m]of [
    [.034,edge+.032,.078,.108,pale],[.086,edge-.036,.046,.089,gilt],
    [e-.045,r+.192,.083,.137,bronze],[e+.014,r+.115,.103,.093,pale],
    [e+.023,r+.041,.052,.046,gilt]
  ])b.ring(x,h,0,rad,rad,t,d,m,24,0,PI)
  for(const s of pair){
    b.surface([path(s<0?PI:0,0),path(s<0?PI:0,1),[e,-.045,r*s],[0,-.045,edge*s]],cream)
    b.frame(e*.5,s*(r+edge)*.5,s*(half-Math.atan((edge-r)/e)),()=>{
      b.wall(-.037,.197,0,.674,dado-.256,picture('marzettiBase',1.2))
      b.wall(-.025,dado+.127,0,.654,h-dado-.237,cream)
      b.wall(-.047,dado+.176,0,.251,h-dado-.354,picture('marzettiAcanthus',1.15))
      frame(b,-.048,dado+.117,0,.416,h-dado-.236,.034,.041,gilt)
      b.box(-.051,dado+.015,0,.237,.118,.771,pale)
      b.box(-.019,h-.106,0,.274,.167,.781,bronze)
    })
  }
}
function dome(b,i){
  const j=i===1?0:i===7?1:-1,photo=fields[j]
  const radial=(a,t)=>{
    const p=conch(a,t)
    if(!photo)return [p,[(a+half)/PI,t/half]]
    const [u,v]=lenses[j](p)
    return [p,local(photo.vRect,u,v)]
  }
  grid(b,40,12,(s,t)=>radial(PI*s-half,t*half),photo?picture(photo.vault,1.12):0xb6997b)
  for(const s of pair){
    // Follow both edges of the two ribs. A slender raised thread preserves
    // the observed division between the three separate paintings.
    for(const angle of [.429,.595]){
      const a=angle*s
      for(let k=0;k<10;k++){
        const t=k*half/12,u=(k+1)*half/12
        b.beam(conch(a,t,.013),conch(a,u,.013),.016,gilt,.017)
      }
    }
  }
  if(i===3){
    // Only the central dove and the blue border are visible in the crop.
    grid(b,18,10,(s,t)=>{
      const a=(s-.5)*.986
      return [conch(a,.048+t*.643,.033),[s,t]]
    },picture('rossettiBlue',1.35))
  }
  if(j<0){
    const map=i===3?'rossettiRib':'carloGold'
    for(const s of pair)grid(b,5,10,(u,v)=>[
      conch((.44+.14*u)*s,v*10*half/12,.026),[u,v]
    ],picture(map,1.34))
  }
}

// The first four controls are the ends of the cornice and dado at the
// flanking jambs. The remaining controls follow the changes of curvature
// at the vertical pilasters and the altarpiece. Units are preview pixels.
const ruled=[
  [[-half,139,262,125,548],[-1.3,148,286,143,550],[-1.08,163,298,158,551],
    [-.8,182,306,181,555],[-.679,196,310,191,554],[-.49,213,312,208,557],
    [-.391,224,314,221,558],[0,270,316,268,558],[.391,315,314,319,558],
    [.49,325,312,330,557],[.679,344,310,350,554],[.8,359,306,361,554],
    [1.08,383,298,387,551],[1.3,399,286,404,548],[half,408,262,422,546]],
  [[-half,121,238,110,563],[-1.25,122,258,119,563],[-.85,132,276,127,563],
    [-.679,141,282,135,563],[-.49,155,289,154,566],[-.391,166,293,165,567],
    [0,210,301,213,567],[.391,254,301,256,566],[.49,266,300,268,565],
    [.679,286,295,290,564],[.8,302,292,305,562],[1.08,336,286,339,562],
    [1.28,360,276,365,561],[half,384,263,395,561]]
]
function mural(b,j){
  const photo=fields[j],project=lenses[j],cap=h-.284
  const map=picture(photo.wall,1.12)
  function sample(a,y,d){
    const p=wall(a,y,d)
    const [u,v]=project(p)
    const [x0,y0]=project(wall(a,dado,d)),[x1,y1]=project(wall(a,cap,d))
    const [U,V,R,T]=knots(a,ruled[j])
    const k=(v-y0)/(y1-y0)
    return [p,local(photo.wRect,u+blend(R-x0,U-x1,k),blend(T,V,k))]
  }
  const along=(a,c,base,d,n)=>grid(b,n,9,(s,t)=>sample(blend(a,c,s),blend(base,cap,t),d),map)
  // No portions of the visiting congregation, lectern, or the small
  // framed images on the mensa are included in the curved wall.
  const skirt=2.478
  along(-.545,.545,skirt,0,18)
  curved(b,-.545,.545,dado,skirt,.002,pale)
  for(const s of pair){
    const end=j&&s<0?.762:half
    along(.545*s,end*s,dado,0,18)
    for(const a of [.551,.678,1.269]){
      if(a>end)continue
      curved(b,(a-.009)*s,(a+.009)*s,dado+.021,cap,.012,gilt,1)
    }
    if(j&&s<0){
      curved(b,-half,-end,dado,cap,0,cream)
      curved(b,-1.285,-.799,2.491,4.714,.03,picture('croceLeft',1.91))
    }
  }
}

// Eight reliquaries, the wooden crucifix and its recessed cross-shaped
// opening. Profile heights are estimated from the 2008 frontal view. The
// varying depth keeps the dark gaps and the gilded outlines in register.
function crucifix(b){
  const amp=(x,y,w,h)=>clamp(Math.min(w-Math.abs(x),h-Math.abs(y))/4)
  const body=[
    [174,139,0],[187,147,18],[201,150,21],[228,160,21],[240,169,33],
    [270,175,31],[303,179,26],[333,177,31],[358,175,29],[376,181,25],
    [401,187,20],[420,182,16],[448,180,12],[469,186,12],[496,183,9],[506,180,0]
  ]
  const reliquaries=[[69,98,43,37],[286,98,38,38],[75,287,39,53],[286,287,38,50],
    [79,446,39,47],[284,446,38,47],[83,586,58,36],[287,586,55,36]]
  function relief(x,y){
    let d=.088
    const dist=Math.max(Math.min(39-Math.abs(x-182),250-Math.abs(y-311)),
                        Math.min(155-Math.abs(x-178),36-Math.abs(y-193)))
    d-=.077*clamp(dist/4)
    const post=amp(x-178,y-295,18,221),arm=amp(x-178,y-204,116,13)
    d+=.083*Math.max(post,arm)
    if(x>69&&x<278)d+=.049*clamp((8-Math.abs(y-249+.00083*(x-171)**2))/4)
    const [mid,w]=knots(y,body)
    if(w>0)d+=.112*Math.sqrt(1-clamp(Math.abs(x-mid)/w)**2)
    for(const [cx,cy,u,v]of reliquaries){
      const a=amp(x-cx,y-cy,u,v)
      if(a>0)d+=a*.087-.035*amp(x-cx,y-cy,u*.54,v*.551)
    }
    return d
  }
  grid(b,59,83,(s,t)=>{
    const a=(s-.5)*.79,y=blend(bottom-.014,top+.011,t)
    return [wall(a,y,relief(350*s,614*(1-t))),[s,t]]
  },picture('croceReliquie',.932))
  for(const s of pair){
    const a=s*.704,c=s*.771
    curved(b,a,c,1.873,5.782,.037,picture('croceFlank',1.62))
  }
}

function portrait(b,i){
  // The reverse chapels have reliable central portraits. Their unseen
  // flanks and the missing portions of the conches retain plain stucco.
  const mosaic=i===3
  const border=mosaic?'rossettiRib':'carloGold'
  curved(b,-half,half,dado,h-.284,0,mosaic?0xd1b891:0xb59b7d,32)
  if(mosaic){
    // Keep the mosaic signature and dove in their original orientation.
    for(const s of pair){
      curved(b,.607*s,.702*s,dado,h-.375,.039,picture(border,1.17))
    }
    curved(b,-.543,.543,2.376,5.947,.011,picture('rossetti',1.126),24)
  }else{
    curved(b,-.397,.397,2.541,5.185,.032,picture('carlo',1.834),20)
    for(const s of pair)curved(b,.52*s,.695*s,dado,h-.374,.042,picture(border,2.24))
  }
  for(const s of pair){
    const a=.803*s,c=1.27*s
    curved(b,a,c,2.47,4.274,.014,stone)
    for(const k of [a,c])curved(b,k-.015,k+.015,2.312,4.572,.058,gilt,2)
    for(const y of [2.312,2.392])curved(b,a,c,y,y+.04,.048,bronze)
    for(let j=0;j<18;j++){
      const p=(k,t)=>wall((1.037+(.233-t*.019)*Math.cos(k*PI/18))*s,
        4.572+(.473-.039*t)*Math.sin(k*PI/18),.044)
      b.surface([p(j,0),p(j+1,0),p(j+1,1),p(j,1)],gilt)
    }
  }
}

function back(b,i){
  // A continuous curved masonry backing supports the stone courses and
  // the painted plaster. Close their two thin returns at the entrance.
  curved(b,-half,half,-.046,h,-.071,cream,40)
  for(const s of pair)b.box(e+.013,(h-.033)/2,s*(r-.022),.03,h+.055,.194,pale)
  grid(b,40,1,(s,t)=>[wall(PI*s-half,h,-.071*t),[s,t]],cream)
  for(const [low,high,d,m] of [
    [-.04,.273,0,grey],[.273,.356,.063,pale],[.356,dado,.006,cream],
    [dado-.081,dado,.102,pale],[dado,dado+.048,.079,bronze],
    [h-.284,h-.26,.018,gilt],[h-.26,h-.185,.031,cream],[h-.185,h-.134,.055,gilt],
    [h-.134,h-.056,.068,pale],[h-.056,h-.014,.052,bronze],[h-.014,h,.044,cream]
  ])cornice(b,low,high,d,m)
  for(const s of pair){
    curved(b,s*.735,s*1.45,.525,dado-.16,.042,picture(i===7?'croceDado':'marzettiBase'))
    for(const y of [.456,dado-.158])curved(b,s*.705,s*1.465,y,y+.053,.055,pale)
  }
  if(i===1||i===7)mural(b,i===1?0:1)
  else portrait(b,i)
  if(i===7)crucifix(b)
  const a=i===3?.547:.397,lo=i===3?2.407:bottom,hi=i===3?5.922:i===5?5.21:top
  // Relief mouldings around the centre and across the three panels.
  for(const s of pair){
    for(const [k,d,t,m]of [[0,.117,.008,gilt],[.016,.052,.008,pale],[.042,.038,.005,bronze]]){
      curved(b,s*(a+k),s*(a+k+t),lo,hi,d,m,1)
    }
    for(const u of [.49,.582,.709,1.337]){
      if(i===3&&u===.49)continue
      curved(b,(u-.008)*s,(u+.008)*s,dado+.053,h-.316,.064,gilt,2)
    }
  }
  for(const y of [lo,hi]){
    curved(b,-a-.011,a+.011,y-.019,y+.019,.147,gilt,24)
  }
}

// A small wooden statue in the St Charles chapel, below the foot of the
// painting. The contours and rays come from Diana Ringo's lower plate.
// The feet are outside the photo. No carved detail is added at the base.
function carloFigure(b){
  const x=.92,z=-.624,base=.982
  const data=[[44,97,143],[57,83,158],[76,78,163],[90,65,163],[110,65,157],
    [126,63,165],[151,38,168],[173,33,178],[184,32,193],[202,22,202],
    [224,23,200],[247,21,207],[265,19,207],[287,26,198],[308,41,183],
    [325,58,187],[336,63,189],[352,62,189],[401,62,188],[453,55,195],[509,54,197]]
  const m=picture('carloSaint',1.41)
  const point=(j,s)=>{
    const [y,l,r]=data[j],u=blend(l,r,s)
    const a=Math.PI*s
    return [[x-.145*Math.sin(a),base+(509-y)*.00254,z+(u-111)*.00254],[u/216,1-y/511]]
  }
  grid(b,8,data.length-1,(s,t)=>point(Math.round(t*(data.length-1)),s),m)
  for(let j=1;j<data.length;j++){
    const corners=[point(j,0)[0],point(j,1)[0],point(j-1,1)[0],point(j-1,0)[0]]
    b.surface(corners,0x231c19)
  }
  b.ring(x+.012,base+1.139,z+.023,.155,.153,.009,.012,0x30221c,28)
  b.box(x+.01,base-.05,z,.292,.097,.463,0x2b201b)
  b.box(x+.01,base*.5-.06,z,.241,base-.113,.407,0x2d2321)
}

function sacredHeart(b){
  // Use the unobscured side of the fan to estimate the width of the
  // rays behind the foreground figure. Do not transfer its silhouette.
  const x=1.996,z=.022,y=2.22
  const mat=picture('carloRays',1.18)
  for(let i=0;i<56;i++){
    const q=j=>{
      const a=j*2*PI/56,c=Math.cos(a),s=Math.sin(a)
      const end=(j%2?.265:.297)*(s>0?1.08:.93)
      const v=z+end*c,H=y+end*s*1.391
      const u=151+end*c*359,b=245-end*s*1.391*393
      return [[x-.027,H,v],[clamp((u<85?302-u:u)/300),1-clamp(b/476)]]
    }
    const [a,s]=q(i),[c,t]=q(i+1)
    b.surface([[x,y,z],a,c],mat,[[.505,.479],s,t])
  }
  const oval=tex('carloRays',0xffffff,([,H,v])=>[(151+(v-z)*365)/300,1-(245-(H-y)*398)/476],1.16)
  b.disc(x-.077,y,z,.159,.234,oval,36)
  b.ring(x-.063,y,z,.177,.252,.02,.031,gilt,36)
  b.box(x,1.823,z,.182,.241,.455,0x43503d)
  b.box(x,1.924,z,.204,.045,.456,gilt)
}

function smallIcon(b,i){
  if(i===5)return sacredHeart(b)
  const mag=i===1,w=mag?.551:.446,hh=mag?.963:.796,x=1.924
  const pic=mag?'marzettiRelief':i===3?'rossettiPortrait':'croceMini'
  b.box(x+.061,shelf+hh/2,0,.122,hh,w,0x68412c)
  b.wall(x-.011,shelf,0,w,hh,picture(pic,i===7?1.011:1.078))
  b.box(x,shelf+.032,0,.247,.051,w+.078,gilt)
}

function candlestick(b,i,z){
  const x=1.846
  const brass=0x79512e,cone=0x9d754b
  const profile=[[0,.081],[.041,.087,gilt],[.076,.063,brass],[.122,.032],
    [.146,.043,gilt],[.211,.033],[.251,.071,brass],[.319,.067,cone],
    [.378,.036],[.403,.038,brass],[.447,.045,gilt],[.504,.033,brass],
    [.544,.051],[.603,.047,brass],[.651,.021],[.681,.026],
    [.702,.084,brass],[.716,.073],[.742,.071,gilt],[.756,.102,cone],[.785,.103,gilt]]
  const map=i===5?'carloTaper':'marzettiTaper'
  b.lathe(x,z,profile.map(([y,w,m])=>[y+shelf,w,m]),brass,9)
  // Only the front centre of the carved stem is clear in the reference.
  const theme=tex(map,0xffffff,([,y,v])=>[.5+(v-z)*5.38,(y-shelf)/.785],1.29)
  for(let j=1;j<profile.length;j++){
    const p=(k,s)=>{
      const [dy,radius]=profile[k],r=radius+.004
      return [x-Math.cos(s)*r,shelf+dy,z+Math.sin(s)*r]
    }
    for(const s of pair)b.surface([p(j,0),p(j,s*.738),p(j-1,s*.738),p(j-1,0)],theme)
  }
  b.cylinder(x,z,shelf+.76,shelf+1.335,.017,0xebe3cd,7,.014)
  b.cylinder(x,z,shelf+1.334,shelf+1.347,.005,dark,5)
}
function altar(b,i){
  b.box(2.176,.835,0,.454,1.528,2.231,stone)
  b.box(2.115,1.454,0,.403,.281,2.322,rose)
  b.wall(1.907,1.367,0,2.301,.192,picture(i===5?'carloVein':'marzettiRose'))
  b.box(2.071,shelf-.038,0,.514,.073,2.376,pale)
  b.box(1.511,.73,0,.636,.967,2.108,i===7?0x6c5440:0x927766)
  b.box(1.478,1.241,0,.749,.111,2.282,pale)
  if(i===1){
    for(const s of pair){
      const relief=tex('marzettiAltar',0xffffff,([,y,v])=>[.5+(v-s*.503)*s/.987,(y-.381)/.798],1.04)
      b.wall(1.186,.381,s*.503,.987,.798,relief)
      frame(b,1.177,.374,s*.503,.978,.815,.042,.042,gilt)
    }
    b.wall(1.096,1.154,0,2.283,.124,picture('marzettiGold'))
  }else{
    b.wall(1.096,1.021,0,2.264,.292,i===7?picture('croceFrontal',1.068):pale)
    for(const s of pair){
      b.box(1.172,.704,s*.943,.113,.769,.158,grey)
      b.box(1.177,.365,s*.943,.147,.105,.188,pale)
    }
    b.box(1.488,1.32,0,.817,.025,2.302,0xd7d0c7)
  }
  smallIcon(b,i)
  for(const s of pair)for(const z of [.451,.687,.918])candlestick(b,i,z*s)
  if(i===5)carloFigure(b)
}

// There is a centre opening. Five turned balusters stand on each side.
// The Magi and Crucifix chapel photographs give different gaps and sill
// heights. Keep each reading in its own bay.
function rail(b,i){
  const {front:f,height:H,mid,gap,edge:outside,pitch}=evidence.portraits[i===7?1:0].rail
  const x=f+.147,base=.093,post=base+.147,cap=H-.129
  // The first pale nosing turns below the end posts; the second tread
  // continues behind the rail. Only the central opening exposes it fully.
  for(const [x,y,d,w,t,m] of [
    [.042,.028,.948,4.328,.076,cream],[.052,.079,.992,4.378,.028,pale],
    [.47,.129,.905,4.021,.076,cream],[.468,.18,.958,4.033,.027,pale],
    [1.118,.208,1.12,3.135,.052,cream],[1.145,.25,1.177,3.163,.032,pale],
    [1.93,.26,1.314,2.455,.113,stone]
  ])b.box(x,y,0,d,t,w,m)
  for(const [x,y,w,t,key]of [[-.448,.002,4.322,.062,'croceStep'],[-.449,.065,4.36,.026,'croceStone'],
    [-.015,.097,4.011,.067,'croceStep'],[-.016,.165,4.044,.027,'croceStone']]){
    const map=picture(key,1.23)
    for(let n=0;n<3;n++)b.wall(x,y,(n-1)*w/3,w/3,t,map)
  }
  for(const s of pair){
    const length=outside-gap,z=mid+s*(gap+length/2)
    for(const [y,h,d,m]of [[base,.036,.314,pale],[base+.036,.076,.247,cream],
      [base+.112,.035,.289,pale],[cap,.044,.266,stone],[cap+.044,.085,.292,pale]]){
      b.box(x,y+h/2,z,d,h,length,m)
    }
    b.wall(f-.004,cap+.014,z,length,.114,picture('croceRail',1.29))
    b.wall(f+.018,base+.04,z,length,.068,picture('croceStep',1.29))
    const stemHeight=cap-post
    for(const t of pair){
      const u=z+t*(length/2-.132)
      b.box(x,post+stemHeight*.5,u,.231,stemHeight,.273,cream)
      b.wall(f+.022,post+.026,u,.191,stemHeight-.046,picture(i===7?'crocePillar':'marzettiCut',1.21))
      frame(b,f+.022,post+.019,u,.207,stemHeight-.038,.022,.028,pale)
    }
    for(let j=-2;j<=2;j++){
      const u=z+j*pitch
      const waist=0x59392f,gloss=0xb89679,red=0x724434
      b.lathe(x,u,[[0,.072],[.049,.077,gloss],[.107,.075],[.143,.064,gloss],[.167,.05],
        [.241,.038],[.271,.047,gloss],[.324,.071],[.346,.069,gloss],[.366,.064,waist],
        [.427,.079],[.466,.068,gloss],[.532,.045],[.551,.048,waist],[.59,.06,gloss],
        [.649,.072],[.685,.076,gloss],[.701,.064],[.73,.054,waist],[.834,.036],
        [.87,.043],[.913,.072,gloss],[.951,.068],[1,.078,waist]]
        .map(([a,r,m])=>[post+a*stemHeight,r,m]),red,10)
    }
  }
}

// The portraits over the two arches are individual marble roundels. Keep
// each side in the original photograph. The oblique view is cropped above
// the left portrait, so the topmost strip remains plain marble.
function face(b,i){
  const mag=i===1,j=mag?0:1
  const photo=i===7||mag
  const project=lenses[j]
  const rect=mag?[73,14,474,230]:[81,0,454,244]
  const art=picture(mag?'marzettiShoulder':'croceShoulder',1.087)
  const finish=photo?art:pale
  const sample=(p,base=p)=>{
    let [u,v]=project(base)
    const sign=p[2]<0?-1:1
    const range=Math.hypot(p[1]-loretoShell.head,Math.abs(p[2])-2.054)
    if(range<.62){
      const anchors=mag?[[130,81],[422,78]]:[[126,35],[406,89]]
      const [x,y]=anchors[sign<0?0:1]
      const expected=project([-.14,loretoShell.head,sign*2.054])
      const t=clamp((.62-range)/.274)
      u+=t*(x-expected[0])
      v+=t*(y-expected[1])
    }
    return [p,local(rect,u,v)]
  }
  const outer=2.497,cap=8.921
  const anchor=a=>[-.352,h+outer*Math.sin(a),outer*Math.cos(a)]
  if(photo){
    for(let j=0;j<24;j++){
      const a=anchor(j*PI/24),c=anchor((j+1)*PI/24)
      grid(b,1,8,(u,v)=>{
        const p=u===1?c:a
        const y=blend(p[1],cap,v)
        // Low relief for each portrait. The stepped surround projects
        // above the field but does not replace it with a second portrait.
        const d=Math.hypot(y-loretoShell.head,Math.abs(p[2])-2.054)
        return sample([p[0]-.043*clamp((.361-d)/.103),y,p[2]],[-.14,y,p[2]])
      },art)
    }
    for(const s of pair)b.ring(-.391,loretoShell.head,2.054*s,.341,.352,.027,.032,pale,34)
  }
  for(const [r,t,d,m]of [[edge-.016,.096,.093,finish],[edge+.08,.028,.119,gilt],
    [edge+.108,.164,.114,finish],[edge+.272,.034,.135,pale],
    [edge+.306,.071,.113,finish],[edge+.377,.031,.128,gilt]]){
    const x=-.317-d
    grid(b,24,1,(s,v)=>{
      const rad=r+t*v,Y=h+rad*Math.sin(s*PI),Z=rad*Math.cos(s*PI)
      const plane=-.035-.111*clamp((rad-edge)/.363)
      return sample([x,Y,Z],[plane,Y,Z])
    },m)
    for(const z of [r,r+t])grid(b,24,1,(s,v)=>[
      [blend(x,-.312,v),h+z*Math.sin(s*PI),z*Math.cos(s*PI)],[s,v]
    ],m===gilt?bronze:cream)
  }
  for(const [off,t,d,m]of [[0,.041,.352,pale],[.041,.071,.422,bronze],[.112,.142,.468,cream],
    [.254,.062,.517,gilt],[.316,.124,.463,pale],[.44,.053,.532,cream]]){
    b.box(-d/2,cap+off+t*.5,0,d,t,5.092,m)
  }
  b.wall(-.472,cap+.115,0,5.053,.14,picture('marzettiPearl',1.09))
}

export function loretoChapel(b,i){
  arch(b,i)
  face(b,i)
  dome(b,i)
  back(b,i)
  altar(b,i)
  rail(b,i)
}
