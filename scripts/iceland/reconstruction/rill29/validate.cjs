// Test every submitted triangle against the basalt, including the buried
// ends, and every streamline against the moving feeder and plunge pool.
const fs=require('node:fs'),{join}=require('node:path')
const assert=require('node:assert/strict')
const {Ray,Vector3,Box3,Triangle}=require('three')
const root=process.argv[2]
function json(k){return JSON.parse(fs.readFileSync(join(root,k+'.json'),'utf8'))}
function read(k,T=Float32Array){
  const bytes=fs.readFileSync(join(root,k))
  return new T(bytes.buffer,bytes.byteOffset,bytes.length/4)
}
function mesh(name){
  const {vertices,times}=json(name)
  const uv=read(name+'.vtx'),pos=read(name+'.pos'),tri=read(name+'.tri',Uint32Array)
  const points=Array.from({length:vertices},()=>new Vector3())
  assert(pos.length===3*vertices*times.length&&uv.length===9*vertices)
  const frame=i=>points.forEach((p,j)=>p.fromArray(pos,(i*vertices+j)*3))
  return {vertices,times,points,frame,uv,tri}
}
function key(x,y,z=0){return (x*128+y)*128+z}
function add(bins,k,x){
  let cell=bins.get(k)
  if(!cell)bins.set(k,cell=[])
  cell.push(x)
}
const ray=new Ray(),hit=new Vector3(),delta=new Vector3()
function pierces(a,b,t){
  const length=delta.subVectors(b,a).length()
  if(!length)return false
  ray.set(a,delta.multiplyScalar(1/length))
  return ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&hit.distanceTo(a)<=length+1e-7
}
function crosses(t,u){
  return pierces(t.a,t.b,u)||pierces(t.b,t.c,u)||pierces(t.c,t.a,u)
}
function basalt(){
  const bins=new Map(),p=read('rock.bin')
  const cell=x=>Math.floor(x*8)
  const point=i=>new Vector3().fromArray(p,i)
  for(let i=0;i<p.length;i+=9){
    const t=new Triangle(point(i),point(i+3),point(i+6))
    const b=new Box3().setFromPoints([t.a,t.b,t.c])
    for(let x=cell(b.min.x);x<=cell(b.max.x);x++)
      for(let y=cell(b.min.y);y<=cell(b.max.y);y++)
        for(let z=cell(b.min.z);z<=cell(b.max.z);z++)add(bins,key(x,y,z),{b,t})
  }
  const q=new Triangle(),box=new Box3()
  return (a,b,c)=>{
    box.min.copy(a).min(b).min(c)
    box.max.copy(a).max(b).max(c)
    q.set(a,b,c)
    for(let x=cell(box.min.x);x<=cell(box.max.x);x++)
      for(let y=cell(box.min.y);y<=cell(box.max.y);y++)
        for(let z=cell(box.min.z);z<=cell(box.max.z);z++){
          const faces=bins.get(key(x,y,z))
          if(!faces)continue
          for(const r of faces){
            if(!r.b.intersectsBox(box))continue
            if(crosses(q,r.t)||crosses(r.t,q))return true
          }
        }
    return false
  }
}
// Index only the current displaced vertices. The horizontal displacement
// of a wave at the bank changes which triangle receives the crossing.
function elevation(m){
  const bins=new Map(),{points,tri}=m,cell=x=>Math.floor(x*6)
  for(let j=0;j<tri.length;j+=3){
    const a=points[tri[j]],b=points[tri[j+1]],c=points[tri[j+2]]
    const u=b.x-a.x,v=b.y-a.y,r=c.x-a.x,s=c.y-a.y,d=u*s-v*r
    if(Math.abs(d)<1e-10)continue
    const f={a,u,v,r,s,d,z:b.z-a.z,w:c.z-a.z}
    for(let x=cell(Math.min(a.x,b.x,c.x));x<=cell(Math.max(a.x,b.x,c.x));x++)
      for(let y=cell(Math.min(a.y,b.y,c.y));y<=cell(Math.max(a.y,b.y,c.y));y++)add(bins,key(x,y),f)
  }
  return p=>{
    let h=-Infinity
    for(const f of bins.get(key(cell(p.x),cell(p.y)))||[]){
      const x=p.x-f.a.x,y=p.y-f.a.y
      const u=(x*f.s-y*f.r)/f.d,v=(y*f.u-x*f.v)/f.d
      if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)h=Math.max(h,f.a.z+u*f.z+v*f.w)
    }
    assert(Number.isFinite(h),'Missed water at '+p.toArray())
    return h
  }
}
const enters=basalt()
function measure(stage){
  const film=mesh('rib'+stage),head=mesh('head'+stage),toe=mesh('toe'+stage)
  const {uv,points,tri,times}=film
  assert.deepEqual(head.times,times)
  assert.deepEqual(toe.times,times)
  const tracks=new Map()
  for(let j=0;j<film.vertices;j++){
    const n=uv[j*9+3]
    if(!tracks.has(n))tracks.set(n,[])
    tracks.get(n).push(j)
  }
  const rows=[...tracks].sort(([a],[b])=>a-b).map(([,row])=>row.sort((a,b)=>uv[a*9+6]-uv[b*9+6]))
  assert(rows.length===82&&rows.every(row=>row.length===76&&uv[row[27]*9+6]===0))
  let crestGap=Infinity,weirGap=Infinity,spacing=Infinity,hits=0,crossings=0
  for(let f=0;f<times.length;f++){
    film.frame(f);head.frame(f);toe.frame(f)
    const inlet=elevation(head),pool=elevation(toe)
    for(let j=0;j<tri.length;j+=3)if(enters(points[tri[j]],points[tri[j+1]],points[tri[j+2]]))hits++
    for(let j=0;j<rows.length;j++){
      const row=rows[j],p=points[row[0]]
      crestGap=Math.min(crestGap,inlet(p)-p.z)
      let count=0,previous=NaN
      for(let k=27;k<row.length;k++){
        const q=points[row[k]]
        if(j)spacing=Math.min(spacing,q.y-points[rows[j-1][k]].y)
        if(k<row.length-6)continue
        const gap=q.z-pool(q)
        if(previous>0&&gap<=0)count++
        if(previous<=0&&gap>0)throw Error('Stream emerges again at '+[stage,f,j])
        previous=gap
      }
      assert(count===1,'Missed plunge at '+[stage,f,j])
      weirGap=Math.min(weirGap,-previous)
      crossings+=count
    }
  }
  const result={stage,frames:times.length,lanes:rows.length,triangles:times.length*tri.length/3,
    hits,crossings,minFeed:crestGap,minImmersion:weirGap,minSpacing:spacing}
  console.log(result)
  assert(hits===0&&crestGap>0&&weirGap>.17&&spacing>0)
  return result
}
const {parts,margins}=json('rock')
assert(parts['河床 · 玄武岩、苔藓与卵石']>10000)
const levels=[0,1,2].map(measure)
for(const m of margins)assert(m.margin>.5,'Flight clearance at '+m.view)
fs.writeFileSync(join(root,'result.json'),JSON.stringify({levels,parts,margins},null,1)+'\n')
