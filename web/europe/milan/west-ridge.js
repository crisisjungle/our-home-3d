// Central western tracery shared by the piazza and the summit. Heights
// from the repeated tips and the tops of the openwork in DC110 / Z44.
// Local +Z faces the square. The rung behind each flower is a metal tie.
import {arch,marble,trim,lintel,CARVE,CAND,METAL} from './stone.js'
import {relief,threeFigures} from './finials.js'

export const screenAxis=-.022,screenPitch=1.201,screenCourse=44.017
export const screenBase=43.283
export const screenWaist=k=>48.89-1.119*k
export const screenTip=k=>53.933-1.119*k
const signs=[-1,1]
const iron=0x534940

// The head of the pear-shaped opening is angular. A smaller lobe points
// into the carved rosette shared by the two curved openings below.
export const crestHoles=[
  [[0,2.954],[.132,2.489],[.138,2.396],[.107,2.324],[.147,2.245],
    [.139,2.166],[.082,2.072],[0,2.041],[-.082,2.072],[-.139,2.166],
    [-.147,2.245],[-.107,2.324],[-.138,2.396],[-.132,2.489]],
  ...signs.map(s=>[[.038,1.668],[.061,1.801],[.141,1.884],[.222,1.888],
    [.302,1.848],[.346,1.745],[.34,1.678],[.421,1.607],[.429,1.221],
    [.057,1.55]].map(([x,y])=>[s*x,y]))
]

export function roofLight(b,slot,central,frame,clover){
  const half=screenPitch/2-.079
  const n=b.level===2?7:4
  const sill=slot?[[-half,-1.11],[-.491,-.891],[-.382,-.828],[-.202,-.842],
    [-.186,-.689],[-.113,-.579],[0,-.546],[.113,-.579],[.186,-.689],
    [.202,-.842],[.382,-.828],[.491,-.891],[half,-1.11]]:[[-half,-.42],[half,-.42]]
  const outline=[...sill,[half,1.942],[.291,3.091],[.114,3.761],[.089,4.192],
    [-.089,4.192],[-.114,3.761],[-.291,3.091],[-half,1.942]]
  const open=b.level?crestHoles.slice():crestHoles.map((p,i)=>i?[p[1],p[4],p[8],p[9]]:[p[0],p[5],p[9]])
  const blade=arch(0,central?.018:.222,.927,central?.998:.827,n)
  if(central){
    const bowl=arch(0,.018,.927,.319,n).map(([x,y])=>[x,.036-y])
    open.push([...blade,...bowl.slice(1,-1).reverse()])
  }else{
    open.push([...blade,[.358,.261],[.22,.414],[0,.46],[-.22,.414],[-.358,.261]])
    open.push(slot?clover(n):[[-.382,-.134],[0,.103],[.382,-.134]])
  }
  frame(b,outline,open)
  if(!b.level)return
  const lip=arch(0,central?.028:.207,1.034,central?1.114:.931,n)
  const gable=[[-.472,1.034],[0,1.471],[.472,1.034]]
  for(const face of [1,-1]){
    const z=face>0?.058:-.283
    b.band(lip,z,.035,.078,marble,CARVE)
    b.band(gable,z,.041,.082,marble,CARVE)
    for(const s of signs){
      const ridge=[[s*(half-.073),1.496],[s*.359,2.332],[s*.184,3.012],[s*.014,3.56]]
      b.band(ridge,z,.056,.091,marble,CARVE)
      if(b.level===2){
        b.band(ridge.map(([u,h])=>[u+s*.038,h-.03]),z+.044*face,.015,.038,trim,CARVE)
        b.band(ridge.map(([u,h])=>[u-s*.041,h-.103]),z+.025*face,.022,.047,lintel,CARVE)
      }
    }
    if(b.level===2){
      b.band(gable.map(([x,y])=>[x,y-.092]),z,.021,.064,lintel,CARVE)
      for(const q of crestHoles)b.band([...q,q[0]],z,.013,.04,trim,CARVE)
    }
  }
  if(slot)b.band(sill,.048,.024,.053,trim,CARVE)
  if(slot&&!central){
    const ring=Array.from({length:4*n+1},(_,j)=>[.443*Math.sin(Math.PI*j/(2*n)),.443*Math.cos(Math.PI*j/(2*n))])
    b.band(ring,.062,.031,.083,trim,CARVE)
    if(b.level===2){
      const q=clover(n)
      b.band([...q,q[0]],.049,.016,.051,marble,CARVE)
    }
  }
}

function crown(b,centre){
  if(!b.level){
    b.shaft(0,0,-.061,[[-1.391,.075],[-.783,.129],[-.67,.068],
      [-.528,.25],[-.344,.254],[-.31,.068],[0,.031]],5,marble)
    return
  }
  // Preserve the open area above the lancet and the two stone offsets
  // below the sculpture. The old plain pin passed through the group.
  b.shaft(0,0,-.066,[[-1.544,.203],[-1.11,.119],[-.912,.114],[-.902,.132],
    [-.87,.133],[-.859,.196],[-.795,.204],[-.77,.207],[-.734,.119],[-.711,.104]],
    4,marble,Math.PI/4,CARVE)
  if(centre){
    threeFigures(b)
  }else relief(b,'cross',0,0,-.067,.558,.741,.145)
  if(!centre&&b.level===2){
    b.pin(0,-.006,-.064,.049,.014,.012,iron,5,METAL)
  }
  // In the rear photograph the centre rake has five figures in different
  // poses on each side. The other rakes have crocket and grape motifs.
  const angels=[[.173,-1.215,.211,.344],[.293,-1.552,.245,.36],
    [.407,-1.902,.249,.401],[.466,-2.295,.218,.396],[.533,-2.714,.118,.214]]
  for(const s of signs){
    for(let i=0;i<5;i++){
      const [x,y,w,h]=angels[i]
      if(centre&&b.level===2){
        const dx=x-.018
        b.rod([s*(dx-.137),y-h*.63,-.139],[s*dx,y-h*.39,-.197],.047,lintel,6,.035,CARVE)
        relief(b,'wing'+i,dx*s,y,-.216,w,h,.096,s)
      }
      else{
        const r=i===0?.072:i===4?.044:.059
        const p=(dx,dy,z)=>[s*(x+dx-.032),y+dy,z]
        b.sweep([p(-.082,-h*.683,-.09),p(-.006,-h*.441,-.131),
          p(.028,-h*.203,-.157),p(-.034,-h*.091,-.18),p(-.049,-h*.221,-.177)],
        [r*.43,r,r*1.061,r*.71,r*.27],marble,CARVE,5,1)
        if(b.level===2){
          b.sweep([p(-.09,-h*.67,.028),p(.018,-h*.39,.054),p(.048,-h*.21,.06),
            p(.024,-h*.052,.035),p(-.037,-h*.107,.054)],[r*.4,r*.798,r,r*.86,r*.357],trim,CARVE,5,1)
        }
      }
    }
  }
  b.shaft(0,-3.059,-.299,[[0,.028],[.012,.051],[.053,.06],[.094,.018]],6,lintel,0,CARVE)
}

function pier(b){
  // Slender paired terminal at the top of each common mullion.
  b.shaft(0,0,-.067,[[-2.22,.134],[-1.034,.139],[-.986,.168],
    [-.939,.166],[-.706,.101],[-.602,.113],[-.584,.086],[-.493,.07],
    [-.452,.096],[-.414,.09],[-.396,.066],[-.329,.052]],6,marble,0,CARVE)
  if(!b.level)return b.pin(0,-.364,-.061,.364,.113,.039,trim,5)
  relief(b,'finial',0,0,-.067,.269,.353,.112)
  if(b.level===2){
    for(const s of signs){
      b.band([[s*.128,-.983],[0,-.656],[s*-.128,-.983]],s>0?.051:-.186,.025,.059,trim,CARVE)
      for(let i=0;i<3;i++){
        const y=-.531-.179*i
        b.rod([s*.051,y-.091,-.053],[s*(.115+.024*i),y,-.117],.031,lintel,5,.041,CARVE)
      }
    }
  }
}

export function screenCrowns(b){
  for(let j=-4;j<=4;j++){
    const x=screenAxis+j*screenPitch,k=Math.abs(j),h=screenTip(k)
    b.repeat(k?'西屏卷叶花顶':'西屏中央群像',x,h,0,0,t=>crown(t,!k))
    if(k&&b.level){
      const d=Math.sign(j),a=x-screenPitch*d*.5,y=h-.842
      b.box((x+a)/2,y,-.082,Math.abs(x-a),.043,.037,iron,METAL)
      if(b.level===2)for(const z of [.183,.245,.309,.371]){
        b.pin(x-d*z,y+.011,-.082,.104,.0024,.0017,iron,3,METAL)
        b.rod([x-d*z,y,-.097],[x-d*z,y,-.113],.009,trim,5,.008,METAL)
      }
    }
  }
  for(let i=-4.5;i<5;i++){
    const x=screenAxis+i*screenPitch,h=screenTip(Math.abs(i)-.5)
    b.repeat('西屏分隔小尖柱',x,h-.575,0,0,pier)
  }
}
