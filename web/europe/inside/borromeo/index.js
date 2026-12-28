// V26. The window is seen from inside the northern arm. The official
// width describes the glazing, in the plane behind the splayed reveal.
import carloPanels from './carloPanels.webp'
import carloRose from './carloRose.webp'
import tracery from './lace.bin'
import layout from './layout.json' with {type:'json'}
import {border} from './shields.js'
import {line,crown,tau} from '../stone.js'
import {respond} from '../bases.js'

export const borromeoGlass={carloPanels,carloRose}
const {x:axis,back,sill,stage,lip,pitch,step}=layout
const height=22.49,width=3.53,half=width/2,clear=width-3*step,head=2.409
const rise=sill+height-head,wallTop=29.51,iron=0x292322
const loc=(x,y,d=0)=>[axis+x,y,-38.4-back+d]
const blend=(a,b,t)=>a+(b-a)*t
const arch=(s,r=half)=>rise+crown(s,r,head+r-half)
const lower=d=>blend(sill,stage,Math.min(1,d/(back+.156)))
const bead=0xaa988a,shade=0x716156,lipColor=0xb6a799

export function borromeoBlocks(x,z){
  // The east quarter-pier already belongs to the adjoining Prassede bay.
  return z< -36.31&&(x-107.2)**2+(z+38.53)**2<2.132**2
}

export function borromeoWall(k,start,end,color){
  const a=axis-lip,b=axis+lip
  for(const [l,r,y,H] of [[start,a,0,45.6],[a,b,wallTop,45.6],[b,end,0,45.6],[a,b,0,stage]]){
    k.box('ashlar',(l+r)*.5,y,-38.842,r-l,H-y,.884,color)
  }
  k.grid('ashlar',52,3,(u,v)=>{
    const s=Math.sin(Math.PI*(u-.5)),y=blend(arch(s,lip),wallTop,v)
    return [...loc(s*lip,y,back),s*.67,y/3.76,.885]
  },color)
}

function jamb(k,rib){
  // A continuous profile. Each return rolls into the pointed soffit. It
  // follows the curved heads on the 11:51 slide, not the façade aperture.
  const profile=[
    [half-.006,.002,.47],[1.796,.046,.66],[1.842,.118,.78],
    [1.859,.159,.55],[1.906,.204,.641],[1.932,.238,.744],[1.961,.274,.88],
    [1.99,.331,.61],[2.014,.383,.498],[2.042,.418,.611],
    [2.109,.46,.738],[2.174,.527,.849],[2.211,.569,.64],
    [2.266,.611,.46],[2.282,.629,.413],[2.307,.661,.634],
    [2.35,.714,.782],[lip,back,.831]
  ]
  for(const side of [-1,1]){
    for(let j=0;j<profile.length-1;j++){
      const edge=t=>profile[j].map((v,n)=>blend(v,profile[j+1][n],t))
      k.grid('ashlar',1,11,(u,v)=>{
        const [r,d,g]=edge(u),y=blend(lower(d),rise,v)
        return [...loc(side*r,y,d),side*(r+d)/3.22,y/4,g]
      },0xb6aaa0)
      k.grid('ashlar',26,1,(u,v)=>{
        const [r,d,g]=edge(v),s=Math.sin(u*Math.PI*.5),y=arch(s,r)
        return [...loc(side*r*s,y,d),u*1.26,(r+d)*.333,g]
      },0xb9afa3)
      k.grid('ashlar',1,1,(u,v)=>{
        const [r,d,g]=edge(u),y=blend(stage-.019,lower(d),v)
        return [...loc(side*r,y,d),side*(r+d)/3.22,y/4,g*.64]
      },0xa39284)
    }
    for(const [r,d,b] of [[1.816,.127,.046],[1.953,.293,.064],[2.147,.514,.077],[2.361,.723,.068]]){
      const shaft=[[side*r,lower(d)-.034],...line(23,t=>{
        const s=Math.cos(t*Math.PI*.5)
        return [r*side*s,arch(s,r)]
      })]
      rib(shaft,d,b,shade,8)
    }
  }
  // The sloped planes are broken at four narrow horizontal joints.
  const at=[0,.203,.407,.606,.802,1]
  const plane=(u,v)=>loc((u*2-1)*blend(1.79,lip,v),blend(sill,stage,v),.004+(back+.152)*v)
  for(let i=0;i+1<at.length;i++){
    const a=at[i],b=at[i+1]
    k.grid('ashlar',11,1,(u,t)=>{
      const v=blend(a,b,t),s=u*2-1
      return [...plane(u,v),s*.751,v*.613,.81+.176*v-.35*s**8]
    },0xb0a498)
    if(i)k.rib('dusk',[plane(0,a),plane(1,a)],.0057,0x6f6056,5)
  }
  // The first pier from the corner. Reuse only its surveyed Vallardi
  // section. Here the shoulder of the engaged pier stands at 24 m.
  respond({grid:(tag,n,m,point)=>k.grid(tag,n,m,(u,v)=>{
    const [X,h,z,s,,g]=point(u,v),y=h+7.2*Math.min(1,Math.max(0,(h-1.243)/14.19))
    return [X,y,z,s,y/17.55,g*.898]
  })},107.2,-1,38.53,.938)
}

function glass(k,rib){
  // The four groups are independently UV-mapped in reading direction.
  // 16 rows of normal lights. The pointed openings are charted below
  // the upper arch on their own material, not rolled onto flat quads.
  for(let j=0;j<4;j++){
    const x=(j-1.5)*step,l=x-clear/2,r=x+clear/2
    for(let i=0;i<16;i++){
      const y=sill+i*pitch
      k.grid('carloPanels',3,2,(u,v)=>{
        const gain=(1.401-.103*(u*2-1)**6)*(1-.046*(v*2-1)**6)
        return [...loc(blend(l-.003,r+.003,u),y+v*pitch,.002),
          (j+.003+.994*u)/4,(i+v)/16,gain]
      })
      const bar=(t,radius,d)=>rib([[l-.012,y+pitch*t],[r+.012,y+pitch*t]],d,radius,iron,5,'iron')
      bar(0,.0176,.041)
      for(const t of [.16,.301,.446,.599,.741,.88])bar(t,.00445,.015)
      if(i===15)bar(1,.0192,.042)
    }
  }
  const y=sill+16*pitch,h=height-16*pitch
  k.grid('carloRose',72,7,(u,v)=>{
    const s=Math.sin((u-.5)*Math.PI),t=(arch(s)-y)*v
    return [...loc(s*half,y+t,.001),.5+s/2,t/h,1.217]
  })
}

function lace(k,rib){
  // Finite-thickness cut stone. Each triangle keeps its own normal.
  // The two halves of the moulding correspond. Glass never mirrors.
  const src=new DataView(tracery.buffer,tracery.byteOffset,tracery.byteLength)
  const n=src.getUint16(0,true),m=src.getUint16(2,true)
  const nodes=Array.from({length:n},(_,i)=>{
    const vertex=j=>src.getInt16(4+8*i+2*j,true)
    return [vertex(0)*.001,vertex(1)*.001,vertex(2)*.001,vertex(3)/1024]
  })
  for(let j=0;j<m;j++){
    const read=t=>nodes[src.getUint16(4+n*8+6*j+2*t,true)]
    const tri=[read(0),read(1),read(2)]
    for(const side of [-1,1])k.grid('stone',1,1,(u,v)=>{
      const i=v?(u?2:0):u
      const [x,h,d,g]=tri[side===1?i:2-i]
      return [...loc(side*x,sill+h,d),x*.617+side*.164,h*.417,v&&!u?0:g]
    },0x9e9185,true)
  }
  for(const j of [-1,0,1]){
    const top=sill+16*pitch+.064,x=step*j
    for(const [d,r,c] of [[.148,.053,shade],[.19,.024,bead],[.209,.009,lipColor]]){
      rib([[x,sill-.154],[x,top]],d,r,c,7)
    }
  }
  const centre=sill+16*pitch+(454-155)*width/523
  for(const [r,d,b,c] of [[1.218,.147,.048,shade],[1.263,.153,.019,bead],
        [1.163,.138,.02,bead],[1.127,.084,.012,shade]]){
    rib(line(64,t=>[r*Math.sin(t*tau),centre+r*Math.cos(t*tau)]),d,b,c,7)
  }
  // The thin stone tongue of each petal stops short of the first
  // pearl; it is not the centre of another circular window.
  for(let j=0;j<5;j++){
    const a=j*tau/5,p=r=>[r*Math.sin(a),centre+r*Math.cos(a)]
    rib([p(.256),p(.347),p(.513),p(.642)],.049,[.028,.021,.017,.005],shade,7)
  }
  for(let j=0;j<4;j++){
    const x=(j-1.5)*step,shift=(j===0||j===3)?176.9:0
    const y=b=>sill+8*pitch+(418-b-shift)*pitch/177.5
    rib([241,259,271,307,378,416,457].map(b=>[x,y(b)]),.144,[.006,.044,.023,.04,.049,.044,.015],shade,8)
    for(const d of [-1,1]){
      const stem=[[0,452],[.063,498],[.119,547],[.201,581],[.309,637],[.329,651]]
      rib(stem.map(([r,b])=>[x+d*r,y(b)]),.153,.0235,bead,6)
      for(const [b,r] of [[286,.083],[332,.095],[378,.157]]){
        rib([[x,y(b+6)],[x+d*r*.76,y(b)],[x+d*r,y(b-6)]],.144,[.032,.024,.017],bead,6)
      }
    }
  }
}
export function borromeo(k){
  const rib=(pts,d,r,c,n=7,key='stone')=>k.rib(key,pts.map(([x,y])=>loc(x,y,d)),r,c,n)
  jamb(k,rib)
  glass(k,rib)
  lace(k,rib)
  border(k,layout)
}
