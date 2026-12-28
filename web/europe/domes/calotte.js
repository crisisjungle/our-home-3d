// The upper roofs of the three radial chapels. The same valley and edge
// are seen in Lupyan's street photograph and in Rhododendrites' view from the terrace.
import {PI,tex,cream,ivory,ash} from './stonework.js'
import {domeParapet} from './terrace.js'
import {caps} from './tribune-rings.js'

const C=Math.cos(PI/8),S=Math.sin(PI/8),white=0xf2ece2
const tile=tex('apseTile',0xf3f1ed,null,1.049)
const summit=tex('tribTopF',0xf9f5ed,null,.979)
const nut=0xb45c31,dark=0x85412c
function knob(b,y,far){
  b.lathe(0,0,[[y-.11,.931],[y+.257,.908,white],[y+.28,.995,dark],
    [y+.342,.998,0x956044],[y+.381,.522,0x573b2c]],ivory,8)
  if(far)return b.bead(0,y+.573,0,.432,nut,8)
  b.lathe(0,0,[[y+.381,.475],[y+.422,.511,dark],[y+.624,.474,nut],
    [y+.647,.438,dark],[y+.699,.466,nut],[y+.869,.386,nut],
    [y+.886,.336,dark],[y+.926,.357,nut],[y+1.039,.266,nut],
    [y+1.057,.177,0xbd6b3a]],nut,18)
}
function courseStrip(b,rows,j,a,c,far){
  const top=c<=10
  const index=j%2
  // The last two courses are screened by the marble gutter. Continue
  // the last visible course instead of filling the gap with one colour.
  const base=Math.min(23,a-10)
  const uv=(side,n)=>top?[(index*398+8+382*side)/796,1-(8+n*25)/266]:
    [(index*816+8+800*side)/1632,1-(8+Math.min(base+n-a,24)*32)/784]
  const [r,h]=rows[a],[r1,h1]=rows[c]
  const e=far?0:.022
  const z=(r1+e/C)*S
  const panel=[[r1*C+e,h1,-z],[r1*C+e,h1,z],[r*C,h,r*S],[r*C,h,-r*S]]
  b.surface(panel,top?summit:tile,[uv(1,c),uv(0,c),uv(0,a),uv(1,a)])
  if(!far)b.close(()=>b.surface([panel[0],panel[1],[r1*C-.008,h1,r1*S],
    [r1*C-.008,h1,-r1*S]],0x73412b),2)
}

function flower(b,z,pos,shoulder){
  // A six-lobed aperture, not a disc with a bar across it. The pale
  // horizontal strip in the central openings belongs to the gutter
  // behind them. At the corner the sky is visible through all six lobes.
  const m=tex('tribTileCrossF',0xffffff,null,1.19)
  const center=31.103,w=shoulder?.998:.912,h=1.044
  const x=shoulder?-.397:-.056
  const map=([,y,v])=>[(pos+.5+(v-z)/w)/6,.5+(y-center)/h]
  let last
  for(let i=0;i<=36;i++){
    const angle=PI*(i/18-.75),c=Math.cos(angle),s=Math.sin(angle)
    const m0=Math.max(Math.abs(c),Math.abs(s))
    const r=.309-.106*(.5+.5*Math.cos(6*angle))**3
    const p=[[x,center+.5*h*s/m0,z+.5*w*c/m0],
      [x,center-.039+.386*s,z+.386*c],
      [x-.024,center-.039+.347*s,z+.347*c],
      [x-.021,center-.039+r*s,z+r*c],[x+.102,center-.039+r*s,z+r*c]]
    if(last){
      const quad=[last[0],p[0],p[1],last[1]]
      b.surface(quad,m,quad.map(map))
      b.surface([last[1],p[1],p[2],last[2]],white)
      b.surface([last[2],p[2],p[3],last[3]],cream)
      b.surface([last[3],p[3],p[4],last[4]],ivory,null,.83)
    }
    last=p
  }
  b.box(x-.008,center,z-.5*w,.128,.969,.092,white)
}

function gallery(b){
  // The open upper screen is in front of the brick gutter. The lower
  // stone brackets sit in front of differently patterned roundels.
  b.lathe(0,0,[[27.956,11.375],[28.121,11.63,ivory],[28.258,11.518,ash],
    [30.11,11.693],[30.193,11.962,ivory],[30.612,11.925],[30.693,12.024,cream],
    [30.742,10.939,ash],[31.239,10.912,0x493b30],[31.257,11.049,0x4d4637],
    [31.435,11.051,white],[31.474,10.938,ash],[31.489,10.846,0x7a4935]],cream,8)
  b.around(0,0,11.035,8,(j)=>{
    if(j>2&&j<6)return
    const m=tex('tribCorbelsF',0xffffff,([,y,z])=>[(z/5.469+.5+1)%1,(y-28.11)/2.033])
    for(const [lo,hi,u,v]of [[-4.556,-2.734,4/6,1],[-2.734,2.734,0,1],[2.734,4.556,0,2/6]]){
      b.surface([[.184,28.11,lo],[.184,28.11,hi],[.184,30.143,hi],[.184,30.143,lo]],
        tex('tribCorbelsF',0xffffff,null,1.112),[[u,0],[v,0],[v,1],[u,1]])
      b.surface([[-.035,30.137,lo],[-.035,30.137,hi],[-.035,30.609,hi],[-.035,30.609,lo]],
        tex('tribCapF',0xffffff),[[u,0],[v,0],[v,1],[u,1]])
    }
    b.box(.184,28.103,0,.277,.122,9.045,white)
    b.box(-.014,30.589,0,.289,.116,9.23,ivory)
    b.box(-.009,31.606,0,.263,.078,9.23,white)
    for(const side of [-1,1]){
      const z=3.731*side
      // The two bays above the corner buttress project on both faces.
      b.box(-.206,30.589,z,.502,.138,2.024,ivory)
      b.box(-.215,31.608,z,.54,.105,2.042,white)
      b.box(-.205,31.102,2.755*side,.392,.948,.113,cream)
      b.box(-.202,30.352,z,.507,.354,2.005,tex('tribCapF',0xffffff,
        ([,y,v])=>[.5+(v-z)/5.465,(y-30.175)/.354]))
      b.wall(-.382,28.087,z,1.982,2.079,tex(side>0?'tribOutriggerF':'tribReturnF',0xffffff,null,1.248))
      b.box(-.063,28.118,z,.622,.093,1.994,ivory)
      for(const k of [-.993,-.005,.989]){
        b.box(-.036,29.124,z+k,.614,2.033,.079,cream)
        b.box(-.193,29.352,z+k,.441,.118,.234,white)
      }
    }
    b.close(()=>{
      for(let i=0;i<6;i++)flower(b,(i-2.5)*.911,i,false)
      for(const side of [-1,1])for(let k=0;k<2;k++)flower(b,(3.231+.998*k)*side,k,true)
      for(let i=-3;i<=3;i++){
        const z=i*.911
        b.beam([.379,28.258,z],[.051,29.356,z],.18,m,.19,[0,0,1])
        b.box(.081,29.364,z,.24,.133,.306,m)
      }
    })
  })
}
export function calotta(b,angle,far=false){
  const original=caps[angle>0?0:angle<0?2:1]
  const rows=far?original:[...original,[10.953,31.293]]
  if(far)domeParapet(b.elevation([[33.537,30.573],[34.71,31.632]]))
  else gallery(b)
  const breaks=far?[0,5,10,18,25,30,35]:Array.from({length:rows.length},(_,i)=>i)
  for(let j=0;j<8;j++){
    b.frame(0,0,j*PI/4,()=>{
      for(let i=1;i<breaks.length;i++)courseStrip(b,rows,j,breaks[i-1],breaks[i],far)
    })
  }
  knob(b,rows[0][1],far)
}
