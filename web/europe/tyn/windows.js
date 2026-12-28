// Interior window lights. The northern and southern clerestories differ:
// their lobes were traced separately on Jan Sommer's 2022 survey photos.
import { PI,tex } from '../domes/stonework.js'
import { archPoint,archivolt,signs,mix,stone } from './masonry.js'

const glazing=0x696453,edge=0xd6c8ad,shadow=0xafa38f
export function windowAt(b,x,y,z,width,height,count,kind){
  const top=y+height,r=width/2,west=kind==='west'
  const dx=-b.c,dz=-b.s
  // Store sample centroids on the inside of the glazing for the daylight bake.
  const emit=b.emitters||(b.emitters=[])
  const slices=Math.max(1,Math.round(height/6))
  for(let i=0;i<slices;i++){
    const h=y+(i+.482)*height/slices
    const area=width*(height-.35*width)/slices*(kind==='colour'?.59:.81)
    emit.push([b.ox+(x-.214)*b.c-z*b.s,h,b.oz+(x-.214)*b.s+z*b.c,dx,dz,area])
  }
  const apse=kind==='choir',upper=kind==='north'||kind==='south'
  const rise=r*(upper?.916:west?1.26:1.12),spring=top-rise
  const aperture=rise*(west?1.34:upper?1.39:1.12)
  const bar=spring-(aperture-rise)
  const color=apse?0xffe4c7:west?0xffedd8:0xffdfce
  const glass=upper||west?tex('eastQuarry',color,null,2.05):
    tex('sideGlass',apse?0xfffdee:0xfff7f3,null,apse?1.11:1.028)
  const trace=apse?'eastRose':west?'westWindow':kind==='north'?'archNorth':
    kind==='south'?'archSouth':kind==='colour'?'sideLobes':'sideRose'
  // Splayed stone jambs stand clear of the glass, with a narrow dark rebate.
  for(const s of signs){
    const frame=z+s*(r+.13)
    b.box(x-.055,(y+spring)/2,frame,.21,spring-y,.244,shadow)
    b.cylinder(x-.135,frame,y,spring,.083,edge,8)
  }
  b.box(x-.095,y-.118,z,.36,.237,width+.586,edge)
  b.box(x-.183,y-.056,z,.318,.067,width+.479,stone)
  b.wall(x-.045,y,z,width,bar-y,glass)
  const paneHeight=apse?1.493:west?1.169:1.311
  const rows=Math.max(1,Math.round((bar-y)/paneHeight))
  for(let j=0;j<rows;j++){
    const bottom=mix(y,bar,j/rows),h=(bar-y)/rows
    if(j)b.box(x-.089,bottom,z,.062,.038,width,glazing)
    for(let k=0;k<count;k++){
      b.wall(x-.056,bottom,z+width*((k+.5)/count-.5),width/count,h,
             kind==='colour'?tex('sideSalmon',0xffefe4,null,1.11):glass)
    }
  }
  for(let i=1;i<count;i++){
    const center=z-r+i*width/count
    b.box(x-.118,(y+bar)/2,center,.135,bar-y,west?.126:.084,glazing)
    b.cylinder(x-.183,center,y,bar,.034,stone,7)
  }
  const point=upper?.20:.312
  const photo=tex(trace,0xfffbec,null,apse?1.31:west?2.047:upper?2.527:1.146)
  b.grid(36,1,(u,v)=>{
    const [a,h]=archPoint(u,r,rise,point)
    return [x-.049,mix(bar-.014,spring+h,v),z+a]
  },photo,(u,v,p)=>[.5+(p[2]-z)/width,(p[1]-bar)/aperture])
  for(const [extra,d,finish]of [[0,.116,shadow],[.101,.194,edge],[.174,.22,0xece5d4]]){
    archivolt(b,x-.013,spring,z,r+extra,rise+extra,.081,d,finish,point)
  }
  if(apse){
    for(let k=0;k<count;k++){
      const w=width/count
      b.ring(x-.125,bar,z-r+(k+.5)*w,w*.5,.417,.056,.048,glazing,12,0,PI)
    }
    for(const s of signs)b.ring(x-.115,bar+.634,z+s*r*.408,.269,.295,.052,.066,glazing,12)
    b.ring(x-.124,bar+.943,z,.219,.233,.041,.056,glazing,12)
  }
}
