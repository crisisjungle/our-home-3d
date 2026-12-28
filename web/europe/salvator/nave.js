import * as T from 'three'
import {G,local,joints,pi,blend,palette as C,line} from './frame.js'

// West half of the municipal gable, before the 2023 west-end section
// correction. Each corner is shared with an adjoining survey surface.
const a=[220.85,30.34,38.3],b=[220.55,24.52,49.95],c=[249.95,30.34,39.5],
  d=[251.6,24.52,51.85],e=[221.05,25.17,28.35],f=[230.75,24.99,28.45],
  g=[230.85,24.41,27.35],h=[252.75,24.42,28.25]
const sheets=[[a,b,c],[b,d,c],[a,c,e],[f,e,c],[g,f,c],[h,g,c]]
const slope=(u,start,end)=>Math.min(1,Math.max(0,(u-start)/(end-start)))

export function section(x,z,y){
  const r=Math.abs(x)
  const near=1-slope(-z,.44,5.34)
  const edge=x>0?11.566:10.039
  const v=slope(r,5.58,9.18)
  const cap=28.041-4.274*Math.sqrt(1-(1-v)**2)
  const correction=near*(1-slope(r,9.41,edge))
  return blend(y,Math.min(y,cap),correction)
}
function shape(x,y,z){
  const [u,d]=local(x,z)
  return [x,section(u,d,y),z]
}
function heightAt(x,z){
  for(const [A,B,C]of sheets){
    const p=x-A[0],q=z-A[2]
    const r=B[0]-A[0],s=B[2]-A[2],t=C[0]-A[0],u=C[2]-A[2]
    const det=r*u-t*s
    const i=(p*u-q*t)/det,j=(q*r-p*s)/det
    if(i<-.0001||j<-.0001||i+j>1.0001)continue
    return shape(x,A[1]+i*(B[1]-A[1])+j*(C[1]-A[1]),z)[1]
  }
  return NaN
}

// Front lip centres measured on IPR 2023 overhead at 4 cm per pixel.
// A separate pair of columns on each slope follows the ridge angle.
const brows=[
  [375,212,-1],[373,278,-1],[692,204,-1],[689,290,-1],[939,211,-1],[937,302,-1],
  [492,529,1],[489,619,1],[703,546,1],[698,632,1],[921,559,1],[917,646,1],
  [1234,680,1]
].map(([ix,iz,sign])=>({x:209+ix*.04,z:22+iz*.04,sign}))

function projected(){
  const p=[],uv=[],idx=[]
  const vertex=([x,y,z])=>{
    const i=p.length/3
    p.push(x,y,z)
    uv.push((x*.999+z*.043)/1.809,(z*.999-x*.043)*1.124/1.57,1)
    return i
  }
  // Keep all original endpoints. Shared diagonal subdivisions prevent
  // hairline cracks where an eye dormer crosses a triangle boundary.
  for(const [A,B,C]of sheets){
    const n=36
    let prev
    for(let j=0;j<=n;j++){
      const next=[]
      for(let i=0;i<=n-j;i++){
        const v=shape(...A.map((m,k)=>m+(B[k]-m)*i/n+(C[k]-m)*j/n))
        next.push(vertex(v))
        if(!j)continue
        idx.push(prev[i],prev[i+1],next[i])
        if(i)idx.push(next[i-1],next[i],prev[i])
      }
      prev=next
    }
  }
  function strip(P){
    let prev
    for(let j=0;j<=8;j++){
      const row=[]
      for(let i=0;i<=16;i++){
        row.push(vertex(P(i/16,j/8)))
        if(i&&j)idx.push(prev[i-1],prev[i],row[i],row[i],row[i-1],prev[i-1])
      }
      prev=row
    }
  }
  function mesh(group,main,material){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geom.setAttribute('roofUV',new T.Float32BufferAttribute(uv,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2))
    geom.setIndex(idx)
    geom.computeVertexNormals()
    const roof=new T.Mesh(geom,material)
    roof.name='Salvátor · střecha hlavní lodi'
    // The municipal orthophoto material addresses the city XY from raw
    // metre positions. Invert the local façade frame only on this batch.
    group.updateMatrix()
    roof.matrix.copy(group.matrix).invert()
    roof.matrixAutoUpdate=false
    main.add(roof)
  }
  return {strip,mesh}
}

export function nave(group,main,materials,prague){
  const skin=prague.group.getObjectByName('Praha · roofs')?.material
  if(!skin)return ()=>-Infinity
  const projection=projected()
  const k=joints(materials,'volská oka')
  for(const m of brows){
    const {x,z,sign}=m
    const remote=x>251
    const yAt=(u,d)=>remote?prague.lookup(u,d).y:heightAt(u,d)
    const half=.949,depth=2.09
    const point=(u,t)=>{
      const q=half*(2*u-1)
      const X=x+q+.086*t*sign,Z=z-sign*(t*depth)+q*.042
      const y=yAt(X,Z)
      const height=.516*Math.sin(pi*u)**1.43*(1-t)**1.47
      return [X,y+height+.022,Z]
    }
    const localPoint=(u,t)=>{
      const [x,y,z]=point(u,t)
      const [a,b]=local(x,z)
      return [a,y,b]
    }
    projection.strip(point)
    k.k.grid('plain',16,1,(u,v)=>{
      const [a,y,b]=localPoint(u,0)
      return [a,y-.547*Math.sin(pi*u)**1.43*v,b]
    },0x41342c)
    const rim=line(16,t=>localPoint(t,0))
    k.rib(rim,.031,sign>0?0xa15c3d:0x744338,5)
    for(let i=1;i<=5;i++){
      const [a,y,b]=localPoint(.25+i/12,0)
      k.rib([[a,y-.014,b],[a,y-.493*Math.sin(pi*(.25+i/12))**1.43,b]],.014,0x675044,4)
    }
    m.y=yAt(x,z)
  }
  // Narrow folded zinc sheet on the south aisle. The horizontal map
  // supplies colour, seams and dents. The upstands catch grazing light.
  const nodes=[]
  for(let i=0;i<32;i++){
    const x=221.18+.959*i
    const z=49.87+(x-220.55)*.0612
    const path=line(6,t=>{
      const X=x+.104*t,Z=z-t*(3.03+.418*i/31)
      const [a,b]=local(X,Z)
      return [a,heightAt(X,Z)+.034,b]
    })
    if(path.some(p=>!Number.isFinite(p[1])))continue
    k.rib(path,.018,0x888781,4)
    nodes.push(path[0])
  }
  k.rib(nodes,.071,0x858379,6)
  projection.mesh(group,main,skin)
  k.done(main)
  return (x,z)=>{
    if(x<220||x>260||z<28||z>51.9)return -Infinity
    let h=-Infinity
    for(const b of brows){
      const dx=x-b.x,offset=(b.z-z)*b.sign
      if(offset<-.06||offset>2.09||Math.abs(dx)>.949)continue
      const y=b.x>251?prague.lookup(x,z).y:heightAt(x,z)
      if(Number.isFinite(y))h=Math.max(h,y+.022+.516*Math.cos(pi*dx/1.898)**1.43*(1-Math.max(offset,0)/2.09)**1.47)
    }
    return h
  }
}
