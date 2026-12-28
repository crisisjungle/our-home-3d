// Sv. Jiří, 70151. Coordinates from the two separate IPR footprints.
// Do not mirror or scale one tower onto the other. Both spire tips are
// from the 2023 surface, including the iron crosses above the stone.
import {frame,mix,lerp} from './mesh.js'

const towers=[
  {name:'Eva',base:[[-636.50,-539.20],[-634.50,-534.35],[-629.05,-536.65],[-631.05,-541.45]],
    tip:[-633.007,111.478,-538.030],bands:9,upper:98.126,shoulder:1.258},
  {name:'Adam',base:[[-629.70,-521.50],[-627.40,-515.45],[-620.85,-517.95],[-623.10,-524]],
    tip:[-625.550,111.505,-519.986],bands:11,upper:98.224,shoulder:1.471},
]
const highStone=(u,y)=>[u/2.793,(97.728-y)/.688]
const ledges=[
  [97.742,.000,.92],[97.788,.047,.75],[97.814,.049,.81],[97.872,.090,.76],
  [97.94,.144,.64],[98.036,.147,.87],[98.084,.220,.77],[98.128,.206,.97],[98.138,-.072,1.05],
]
function ashlar(b,f,x,y,a,t,d=0,s=1){
  b.grid('ashlar',1,1,(u,v)=>f(mix(x,a,u),mix(y,t,v),d),
    (u,v)=>highStone(mix(x,a,u),mix(y,t,v)),s)
}

function corbels(b,f,l,h,n,level) {
  // Nine corbels per register on Eva, eleven on Adam. Each little
  // blind arcade has an actual soffit and a separate dentil band.
  const span=(h-l)/n
  const base=level-.438
  const r=span*.425
  for(let k=0;k<n;k++){
    const centre=l+span*(k+.5)
    const foot=u=>base+.076+r*Math.sin(u*Math.PI)
    const x=u=>centre-span*.5*Math.cos(u*Math.PI)
    b.grid('joints',7,1,(u,v)=>f(x(u),mix(foot(u),level-.146,v),.041),null,.71)
    b.grid('joints',7,1,(u,v)=>f(x(u),foot(u),mix(-.05,.041,v)),null,.29)
    const u=l+span*k
    b.prism('joints',f,u-.029,u+.029,base,base+.134,-.041,.038,.77)
  }
  b.prism('joints',f,l-.02,h+.02,level-.164,level-.123,-.046,.065,.78)
  const m=Math.floor((h-l)/.154)
  for(let k=0;k<m;k++){
    const a=mix(l,h,(k+.5)/m)
    b.prism('joints',f,a-.033,a+.033,level-.126,level+.002,-.046,.068,.98)
  }
  b.prism('joints',f,l-.02,h+.02,level,level+.033,-.046,.083,.92)
}

function trifora(b,f,mid,sill,peak,width){
  const r=width*.5-.027,top=peak-r
  const left=mid-width-r,right=mid+width+r
  const screen=(x,y,d)=>f(x,y,d)
  b.panel('shade',f,left,right,sill,peak,-.513)
  // Recessed bell louvres. Stops follow the three crown arcs and
  // leave a shadow gap behind the colonnettes.
  for(const side of [-1,0,1]){
    const c=mid+width*side
    for(let y=sill+.059;y<peak-.019;y+=.124){
      const d=y<=top?r:Math.sqrt(Math.max(0,r*r-(y-top)**2))
      b.face('louvre',f(c-d,y,-.399),f(c+d,y,-.399),
        f(c+d,y+.079,-.481),f(c-d,y+.079,-.481),side?.66:1)
    }
    const arch=(s,h,d,dr=0)=>f(c-(r+dr)*Math.cos(s*Math.PI),top+(r+dr)*Math.sin(s*Math.PI)+h,d)
    b.grid('joints',18,1,(s,v)=>arch(s,0,mix(-.52,-.026,v)),null,.5)
    b.grid('joints',18,1,(s,v)=>arch(s,0,mix(-.031,.014,v),v*.052),null,.86)
    b.grid('joints',18,1,(s,v)=>arch(s,0,.014,mix(.052,.136,v)),null,1.06)
    // Stone web between crown and next horizontal course.
    b.grid('ashlar',18,1,(s,v)=>{
      const a=arch(s,0,-.041)
      return [a[0],mix(a[1],peak+.295,v),a[2]]
    },(s,v)=>highStone(c-r*Math.cos(s*Math.PI),mix(top+r*Math.sin(s*Math.PI),peak+.295,v)))
    if(side<1){
      const u=c+width*.5
      const [x,z]=f.plan(u,-.118)
      const capital=top-.394-sill
      b.lathe('joints',x,sill,z,[[0,.113],[.08,.114],[.112,.085],[.158,.069],
        [capital-.080,.067],[capital-.065,.079],[capital-.024,.083],
        [capital,.08],[capital+.11,.132],[capital+.156,.138]],9,.93)
      b.prism('joints',f,u-.136,u+.136,top-.253,top-.196,-.324,.034,.82)
      b.prism('joints',f,u-.09,u+.09,top-.21,top+.018,-.51,.011,.97)
      ashlar(b,f,u-.028,top,u+.028,peak+.295,-.041,.9)
      b.prism('joints',f,u-.118,u+.118,sill,sill+.098,-.303,-.019,.83)
    }
  }
  for(const x of [left,right]){
    b.face('joints',screen(x,sill,-.515),screen(x,top,-.515),
      screen(x,top,-.038),screen(x,sill,-.038),.74)
  }
  b.prism('lead',f,left-.091,right+.091,sill-.064,sill,-.524,.037,1.01)
}

function belfry(b,f,side,tower) {
  const adam=tower.name==='Adam'
  const mid=f.w*.5+(side===0&&!adam?.074:0)
  const half=f.w*.5-(adam?.885:.861)
  const bay=adam?.796:.824
  const l=mid-half,h=mid+half,lo=90.748
  const a=mid-1.5*bay+.027,c=mid+1.5*bay-.027
  b.grid('rubble',2,6,(u,v)=>f(u*f.w,mix(68.736,lo,v)),(u,v)=>[f.w*u/6.01,(1-v)*3.12],1)
  // Three slit windows on the south face, at measured IPR stations.
  if(side===1&&adam)for(const [x,y]of [[4.33,84.52],[3.434,79.03],[1.57,77.65]]){
    b.prism('joints',f,x-.15,x+.15,y-.238,y+.238,.002,.018,.91)
    b.panel('shade',f,x-.088,x+.088,y-.191,y+.191,.021)
  }
  for(const [x,z]of [[0,l],[h,f.w]]){
    ashlar(b,f,x,lo,z,97.765)
    const u=x?h:l
    b.face('joints',f(u,lo),f(u,97.751),f(u,97.751,-.046),f(u,lo,-.046),.78)
  }
  ashlar(b,f,l,lo,a,97.75,-.042)
  ashlar(b,f,c,lo,h,97.75,-.042)
  trifora(b,f,mid,lo+.071,92.712,bay)
  ashlar(b,f,a,lo,c,lo+.072,-.041)
  ashlar(b,f,a,93.006,c,94.083,-.042,.85)
  corbels(b,f,l,h,tower.bands,93.968)
  trifora(b,f,mid,94.083,96.002,bay)
  ashlar(b,f,a,96.293,c,97.753,-.042,.94)
  corbels(b,f,l,h,tower.bands,97.714)
  b.grid('joints',1,ledges.length-1,(u,v,i,j)=>{
    const [y,d]=ledges[j]
    return f(mix(-d,f.w+d,u),tower.upper-98.136+y,d)
  },null,(u,v,p,i,j)=>ledges[j][2])
  if(adam)ashlar(b,f,0,97.754,f.w,97.887)
}

// W3 and T31 show dark capped terminals with trifid ends on the four
// small pyramids, and a larger trefoil cross at the centre of each roof.
function cross(b,f,tip,small) {
  const [x,h,z]=tip
  const local=(u,y,d=0)=>[x+f.dx*u-f.dz*d,h+y,z+f.dz*u+f.dx*d]
  const scale=small?.51:1
  const point=(u,y,d=0)=>local(u*scale,y*scale,d*scale)
  const joint=(p,q,r)=>b.line('patina',point(...p),point(...q),scale*r,6)
  b.lathe('patina',x,h,z,[[-2.17,.283],[-2.013,.275],[-1.743,.17],[-1.47,.162],
    [-1.405,.243],[-1.329,.251],[-1.269,.21],[-1.208,.119],[-1.178,.098]]
    .map(([t,r])=>[t*scale,r*scale]),10)
  joint([0,-1.28],[0,0],.083)
  joint([-.439,-.423],[.439,-.423],.081)
  for(const side of [-1,1]){
    joint([side*.203,-.423],[side*.315,-.295],.056)
    joint([side*.203,-.423],[side*.315,-.544],.056)
    joint([side*.315,-.544],[side*.405,-.422],.049)
    joint([side*.315,-.295],[side*.403,-.412],.049)
    if(!small){
      joint([side*.043,-.247],[side*.111,-.133],.051)
      joint([side*.107,-.133],[0,-.035],.048)
      joint([side*.22,-.517],[0,-.735],.056)
    }
  }
  if(!small)joint([0,-.559],[0,.55],.011)
}

function roof(b,tower){
  const {base,tip,upper,shoulder}=tower
  const center=tip.slice(),master=frame(base[0],base[1])
  center[1]-=1.40
  function pyramid(square,peak,small) {
    const h=peak[1]
    // The IPR height sections at 101.8 and 103 m have eight edges:
    // the upper shaft cuts across each corner just behind its pinnacle.
    const perimeter=small?square:square.flatMap((p,j)=>{
      const q=square[(j+1)%4]
      return [lerp(p,q,.272),lerp(p,q,.728)]
    })
    for(let j=0;j<perimeter.length;j++){
      const p=perimeter[j],q=perimeter[(j+1)%perimeter.length]
      const w=Math.hypot(p[0]-q[0],p[1]-q[1])
      const tone=small?.87:[.96,.93,.98,.91,.96,.89,.82,.78][j]
      b.grid('spireBlocks',1,small?3:11,(u,v)=>lerp(lerp(p,q,u),peak,v),
        (u,v)=>[(u-.5)*w*(1-v)/1.449,(h-upper)*(1-v)/5.931],tone)
    }
    b.face('joints',...square,.74)
  }
  const corners=base.map((p,i)=>{
    const f=frame(p,base[(i+1)%4])
    return f(-.112,upper,.112)
  })
  pyramid(corners,center,false)
  cross(b,master,tip,false)
  for(let i=0;i<4;i++){
    const f=frame(base[i],base[(i+1)%4])
    const w=shoulder
    const q=(a,c)=>f(a-.082,upper+.001,.082-c)
    const p=f(w*.5-.08,upper+2.802,.078-w*.5)
    pyramid([q(0,0),q(w,0),q(w,w),q(0,w)],p,true)
    cross(b,master,[p[0],p[1]+.688,p[2]],true)
  }
}

// Add clearance above the simplified municipal spires only. The
// lower part stays controlled by the matching roof and floor query.
export function spireHeight(x,z) {
  for(const {tip:[a,y,c],upper,base}of towers){
    if(Math.abs(x-a)>5||Math.abs(z-c)>5)continue
    const d=Math.hypot(x-a,z-c)
    let top=d<.48?y+.56:null
    for(const p of base){
      const r=Math.hypot(x-p[0],z-p[1])
      if(r<1.564)top=Math.max(top??0,upper+3.55)
    }
    if(d<4.48)top=Math.max(top??0,y-1.25-(y-upper-1.25)*d/4.48)
    return top
  }
  return null
}

export function belfries(b) {
  for(const tower of towers){
    for(let i=0;i<4;i++)belfry(b,frame(tower.base[i],tower.base[(i+1)%4]),i,tower)
    roof(b,tower)
  }
}
