// The west oculus is traced on Wilfredor's 2024 sheet. In the source
// coordinates used here (1130,878) is the origin at 3840 px wide.
// The neighbouring hoods have the same scroll pattern in Jastrow and
// The Cosmonaut. The obscured returns and inner depths remain estimates.
import { PI, TAU, coal } from './stonework.js'
import { nomeX as cx, shellR, material } from './nome-lead.js'

const pair=[-1,1],centre=30.958,scale=58.8
const level=v=>centre+(458-v)/scale
const front=y=>-.193+.085*(y-centre)
const point=(u,v,d=0)=>[front(level(v))-d,level(v),u/scale]
const rear=([,y,z])=>[.43+Math.max(0,y-28.9)*.37,y,z]
const side=0xb9afa0,stone=0xd9cbbb
const plate=material([0,1024,512,512],([,y,z])=>[(110+z*scale)/219,(123+(y-centre)*scale)/233],1.125)

function section(b,x,y,v,w){
  // A slightly battered face under the stepped edge of the sill.
  const p=point(-x,v),q=point(x,v),r=point(y,w),s=point(-y,w)
  b.surface([p,q,r,s],plate)
  b.surface([p,s,rear(s),rear(p)],side)
  b.surface([q,r,rear(r),rear(q)],side)
}

function sill(b){
  const flashing=material([1616,1344,112,192],([,y,z])=>[.5+z/3.64,(y-28.45)/.44])
  b.box(.025,28.664,0,.791,.437,3.67,flashing)
  section(b,106,105,581,541)
  section(b,105,109,541,538)
  section(b,109,109,538,532)
  section(b,109,103,532,527)
  section(b,103,92,527,522)
  b.box(-.337,level(535),0,.117,.079,3.672,stone)
  b.box(-.335,level(539),0,.063,.043,3.607,0xa29280)
  // The field across the front steps up twice near the centre.
  for(const [z,w,y] of [[0,2.19,555],[-1.422,.659,564],[1.422,.659,564]]){
    const a=point((z-w/2)*scale,581,.037)
    const c=point((z+w/2)*scale,581,.037)
    b.surface([a,c,point((z+w/2)*scale,y,.037),point((z-w/2)*scale,y,.037)],plate)
    b.box(front(level(y))-.014,level(y),z,.049,.027,w,side)
  }
}

const outline=[[397,80],[402,75],[405,80],[410,80],[414,74],[422,74],
  [432,75],[446,79],[455,85],[462,92],[472,92],[479,101],[485,104],
  [494,106],[505,104],[515,99],[522,92]]
function width(v){
  for(let i=1;i<outline.length;i++)if(v<=outline[i][0]){
    const [a,u]=outline[i-1],[c,w]=outline[i]
    return u+(w-u)*(v-a)/(c-a)
  }
  return outline.at(-1)[1]
}

function frame(b){
  // The dark interval spans 86 source pixels at the equator (1668–1754).
  const open=43
  // Keep a true hole. The vane blades below are behind the curved reveal.
  const rows=Array.from(new Set([...outline.map(([v])=>v),...Array.from({length:17},
    (_,i)=>458+open*Math.cos(PI*i/16))])).sort((a,b)=>b-a)
  for(const s of pair){
    let prev
    for(const v of rows){
      const p=point(s*width(v),v)
      const q=point(s*Math.sqrt(Math.max(0,open**2-(458-v)**2)),v)
      if(prev){
        b.surface(s<0?[prev.p,prev.q,q,p]:[p,q,prev.q,prev.p],plate)
        b.surface([prev.p,p,rear(p),rear(prev.p)],side)
      }
      prev={p,q}
    }
  }
  // Three concentric arrises and the dark inner return, down to mesh.
  const ring=[[58.4,.004],[57.8,.048],[55.4,.056],[54.7,.031],[53.8,.036],
    [52.8,.081],[51.6,.119],[47.6,.157],[44.1,.143],[43.61,.109],[open,.106],[open,-.318]]
  const around=(theta,[r,d])=>point(r*Math.cos(theta),458-r*Math.sin(theta),d)
  for(let j=0;j<32;j++){
    const a=j*TAU/32,c=(j+1)*TAU/32
    for(let k=1;k<ring.length;k++){
      const u=ring[k-1],v=ring[k]
      b.surface([around(a,u),around(c,u),around(c,v),around(a,v)],k===ring.length-1?0x675b51:plate)
    }
  }
  // The seam through the middle of the three metal blades is visible
  // on the west photograph. Extend their ends into the circular jamb.
  const gauze=material([1616,1144,112,112],([,y,z])=>[.5+z/1.59,.5+(y-centre)/1.59])
  b.disc(.058,centre,0,.814,.814,gauze,32)
  const metal=material([1616,1256,112,88],([,y,z])=>[.5+z/1.4,.5+(y-centre)/1.17])
  for(const v of [450,465,480]){
    const w=Math.sqrt(open**2-(v-458)**2)/scale
    const left=point(-w*scale,v,-.065),right=point(w*scale,v,-.065)
    b.beam(left,right,.107,metal,.103)
  }
  b.box(-.101,centre,0,.029,1.45,.038,0x514e45)
  b.close(()=>{
    for(const s of pair)b.box(-.11,centre,s*.628,.046,.72,.025,0x554d45)
    // Follow the actual incision, reversing handedness on the other side.
    const track=[[72,409],[71,425],[73,439],[76,448],[85,460],[85,475],[79,478],[72,484],
      [67,492],[68,502],[73,509],[81,513],[89,512],[95,507],[97,501],[96,495],
      [92,490],[87,489],[82,491],[80,495],[81,499],[84,501]]
    for(const s of pair)for(let j=1;j<track.length;j++){
      const a=track[j-1],c=track[j]
      const du=c[0]-a[0],dv=c[1]-a[1],w=1.84/Math.hypot(du,dv)
      const p=([u,v],l)=>point(s*(u+dv*w*l),v-du*w*l,l?.004:.017)
      for(const r of pair)b.surface([p(a,0),p(c,0),p(c,r),p(a,r)],plate)
    }
  },2)
}

function arch(b){
  const archY=u=>348+32*Math.min(1,(u/78)**2)
  const shape=[[0,.025],[1.6,.12],[3.2,.179],[6.4,.185],[8,.135],[11,.122],[14,.038]]
  const p=(u,[dy,d])=>point(u,archY(u)+dy,d)
  const stops=[-91,-79,...Array.from({length:21},(_,i)=>7.5*(i-10)),79,91]
  for(let j=1;j<stops.length;j++){
    const a=stops[j-1],c=stops[j]
    for(let k=1;k<shape.length;k++){
      const r=shape[k-1],s=shape[k]
      b.surface([p(a,s),p(c,s),p(c,r),p(a,r)],plate)
    }
    const low=shape.at(-1)
    b.surface([point(a*80/91,397),point(c*80/91,397),p(c,low),p(a,low)],plate)
    const u=p(a,shape[0]),v=p(c,shape[0])
    b.surface([u,v,rear(v),rear(u)],side)
  }
  for(const s of pair){
    const u=p(91*s,shape[0]),v=point(s*80,397)
    b.surface([u,v,rear(v),rear(u)],side)
    for(let j=1;j<shape.length;j++){
      const a=p(91*s,shape[j-1]),c=p(91*s,shape[j])
      b.surface([a,c,v],side)
    }
  }
}

export function dormers(b,far){
  b.around(cx,0,0,8,(_,a)=>{
    const r=shellR*(1+.032*Math.sin(a)**2)
    b.frame(-r,0,0,()=>{
      if(far){
        b.wall(-.201,28.59,0,3.34,3.555,plate)
        b.disc(-.239,centre,0,1.097,1.102,stone,12)
        b.disc(-.254,centre,0,.731,.731,coal,12)
        return
      }
      sill(b)
      frame(b)
      arch(b)
    })
  })
}
