import * as T from 'three'
import {frame} from '../vitus/mesh.js'
import {axes} from './skin.js'
import {courtPoint} from './court.js'

// Immobile rim only. Control points from the view in museum.py,
// intersected at an estimated lip height. No figures from the modern
// installation or visitors from the photos are used as model assets.
const plan=[
  [-89.026,-177.812],[-88.884,-177.579],[-88.778,-177.236],[-88.738,-176.843],
  [-88.633,-176.697],[-88.612,-176.36],[-88.681,-176.084],[-88.631,-175.796],
  [-88.55,-175.562],[-88.471,-175.166],[-88.799,-174.777],[-89.075,-174.479],
  [-89.721,-174.243],[-89.801,-174.534],[-89.933,-174.798],[-89.929,-175.024],
  [-89.928,-175.237],[-90.221,-175.48],[-90.137,-175.577],[-90.205,-175.804],
  [-89.98,-176.135],[-89.852,-176.431],[-89.476,-176.574],[-89.572,-176.775],
  [-89.597,-176.921],[-89.567,-177.192],[-89.358,-177.265],[-89.397,-177.485],
  [-89.229,-177.666]
]
const edges=plan.map((p,i)=>frame(p,plan[(i+1)%plan.length]))
const surface=T.ShapeUtils.triangulateShape(plan.map(([x,z])=>new T.Vector2(x,z)),[])
const level=7.098
const oxidized=[.104,.137,.102]
const metal=[.096,.072,.043]
const brass=[.245,.174,.066]
const drains=[[6.783,16.301,.231],[6.834,12.153,.108],[9.336,6.146,.11]]
export function basinTop(x,z,r=.01){
  if(x< -91||x> -88||z< -178.34||z> -173.82)return -Infinity
  let inside=false
  for(const f of edges){
    const dx=x-f.a[0],dz=z-f.a[1]
    if((dz>0)!==(z>f.b[1])&&dx<f.dx*dz/f.dz)inside=!inside
    const u=Math.max(0,Math.min(f.w,dx*f.dx+dz*f.dz))
    if((dx-f.dx*u)**2+(dz-f.dz*u)**2<(.062+r)**2)return level
  }
  return inside?level:-Infinity
}
export function waterBasin(b){
  const pt=i=>[plan[i][0],level-.045,plan[i][1]]
  for(const tri of surface)b.face('still',...tri.map(pt),null,1)
  for(const [i,f]of edges.entries()){
    const color=[oxidized,metal,metal,brass][i%4]
    b.prism('bronze',f,-.022,f.w+.022,6.858,level,-.037,.037,color)
    b.prism('bronze',f,-.022,f.w+.022,level-.019,level+.006,-.047,.047,brass)
  }
  for(const [u,v,r]of drains){
    const f=axes.Q2
    const [x,z]=f.plan(u,v),y=courtPoint(x,z)
    b.lathe('solid',x,y,z,[[-.013,r],[.004,r],[.014,r-.008],[.013,0]],20,metal)
    for(let j=-4;j<=4;j++){
      const l=Math.sqrt(1.-(j*.173)**2)*r*.882,d=v+j*.169*r
      b.prism('solid',f,u-l,u+l,y+.011,y+.017,d-.035*r,d+.035*r,oxidized)
    }
  }
}
