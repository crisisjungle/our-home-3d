// Run directly to capture WebGL vertices. tests/iceland-cascade.cjs also
// calls this code in Node to check the unperturbed geometry on every run.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const times=Array.from({length:13},(_,i)=>4.3+.437*i)
const region={}
for(const level of [0,1,2]){
  region['slot'+level]={name:'岩槽 · 贴石径流',level,box:[52,-3.17,6.8,59.94,.92,9.32],range:[-.95,.95],air:false}
  region['face'+level]={name:'Kirkjufellsfoss · 两级溪瀑',level,box:[52,-4.91,5.13,62.71,2.48,9.72],range:[-5.51,3.99],air:false}
  region['pool'+level]={name:'Kirkjufellsá · 回流和水潭',level,box:[51.59,-3.67,7.31,56.69,.96,9.63],air:false}
}

function read(dir,key){
  const stem=path.join(dir,key)
  const {vertices:v,triangles,...meta}=JSON.parse(fs.readFileSync(stem+'.json'))
  assert.deepEqual(meta,{...region[key],times},'Unexpected slot region or time steps')
  function data(ext,Type,n){
    const b=fs.readFileSync(stem+ext)
    assert.equal(b.byteLength,4*n)
    return new Type(b.buffer,b.byteOffset,n)
  }
  const ids=data('.tri',Uint32Array,3*triangles)
  const xyz=data('.pos',Float32Array,times.length*3*v)
  const source=data('.vtx',Float32Array,9*v)
  assert(ids.every(i=>i<v)&&xyz.every(Number.isFinite)&&source.every(Number.isFinite))
  assert(xyz.subarray(0,3*v).some((x,i)=>Math.abs(x-xyz[i+3*v])>.001),'Frozen water')
  return {ids,source,points:j=>xyz.subarray(j*3*v,(j+1)*3*v)}
}

function extract(mesh,inside){
  // The scene stores ENH as (-E,H,N), just as in gpu-channel.cjs.
  const {attributes:{position:p,uv,flow,inlet},index}=mesh.geometry
  const ids=[],pos=[],attr=[],map=new Map()
  for(let j=0;j<index.count;j+=3){
    const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2)
    if(!inside(a)&&!inside(b)&&!inside(c))continue
    for(const i of [a,b,c]){
      if(!map.has(i)){
        map.set(i,map.size)
        const e=-p.getX(i),n=p.getZ(i),h=p.getY(i)
        pos.push(e,n,h)
        if(flow)attr.push(e,n,h,uv.getY(i),flow.getX(i),flow.getY(i),uv.getX(i),flow.getZ(i),inlet?inlet.getY(i):0)
      }
      ids.push(map.get(i))
    }
  }
  return {ids,source:attr,points:()=>pos}
}

// Highest intersection of a vertical line with a set of overlapping
// triangles. Cache the inverse horizontal projection per face.
function surface(parts){
  const grid=new Map(),cell=(x,n)=>x+n*4096
  for(const [p,ids]of parts){
    for(let i=0;i<ids.length;i+=3){
      const a=3*ids[i],b=3*ids[i+1],c=3*ids[i+2]
      const x=p[c],n=p[c+1],h=p[c+2]
      const dx=p[a]-x,dn=p[a+1]-n,ux=p[b]-x,un=p[b+1]-n
      const det=dx*un-dn*ux
      if(Math.abs(det)<1e-10)continue
      const t={x,n,h,h1:p[a+2]-h,h2:p[b+2]-h,u:un/det,v:-ux/det,r:-dn/det,s:dx/det}
      const e0=Math.floor(12*Math.min(x,p[a],p[b])),e1=Math.floor(12*Math.max(x,p[a],p[b]))
      const n0=Math.floor(12*Math.min(n,p[a+1],p[b+1])),n1=Math.floor(12*Math.max(n,p[a+1],p[b+1]))
      for(let j=e0;j<=e1;j++)for(let k=n0;k<=n1;k++){
        const id=cell(j,k)
        if(!grid.has(id))grid.set(id,[])
        grid.get(id).push(t)
      }
    }
  }
  function height(x,n){
    let high=-Infinity
    for(const t of grid.get(cell(Math.floor(12*x),Math.floor(12*n)))||[]){
      const dx=x-t.x,dn=n-t.n
      const r=t.u*dx+t.v*dn,s=t.r*dx+t.s*dn
      if(Math.min(r,s,1-r-s)>=-1e-7)high=Math.max(high,t.h+t.h1*r+t.h2*s)
    }
    return high
  }
  // A sloping or folded face can be missed by comparing only the
  // elevations at the ends. Intersect the whole 3D travel segment.
  height.cross=(p,a,b)=>{
    const x=p[a],n=p[a+1],h=p[a+2]
    const dx=p[b]-x,dn=p[b+1]-n,dh=p[b+2]-h
    let first=Infinity
    for(let i=Math.floor(12*Math.min(x,p[b]));i<=Math.floor(12*Math.max(x,p[b]));i++){
      for(let j=Math.floor(12*Math.min(n,p[b+1]));j<=Math.floor(12*Math.max(n,p[b+1]));j++){
        for(const t of grid.get(cell(i,j))||[]){
          const u=t.u*(x-t.x)+t.v*(n-t.n),v=t.r*(x-t.x)+t.s*(n-t.n)
          const du=t.u*dx+t.v*dn,dv=t.r*dx+t.s*dn
          const f=(h-t.h-u*t.h1-v*t.h2)/(du*t.h1+dv*t.h2-dh)
          if(!(f>=0&&f<=1&&f<first))continue
          const r=u+f*du,s=v+f*dv
          if(Math.min(r,s,1-r-s)>=-1e-7)first=f
        }
      }
    }
    return first
  }
  return height
}

// Also catch a near-vertical crack passing through a face between samples.
// This checks both sets of edges in 3D, including rock faces whose horizontal
// projection is degenerate. Restrict the extra index to the side channel.
function sideWalls(parts){
  const {Ray,Vector3,Box3,Triangle}=require('three')
  const cells=new Map(),id=(x,n)=>x+n*4096,scale=e=>Math.floor(e*9)
  const domain=new Box3(new Vector3(52,-3.17,6.8),new Vector3(59.94,.92,9.32))
  const water=new Triangle(),box=new Box3()
  function bounds(b,t){
    b.min.copy(t.a).min(t.b).min(t.c)
    b.max.copy(t.a).max(t.b).max(t.c)
    return b
  }
  for(const [p,ids]of parts){
    const point=i=>new Vector3().fromArray(p,3*ids[i])
    for(let i=0;i<ids.length;i+=3){
      const t=new Triangle(point(i),point(i+1),point(i+2))
      const b=bounds(new Box3(),t)
      if(!b.intersectsBox(domain))continue
      for(let x=scale(b.min.x);x<=scale(b.max.x);x++){
        for(let n=scale(b.min.y);n<=scale(b.max.y);n++){
          const k=id(x,n)
          if(!cells.has(k))cells.set(k,[])
          cells.get(k).push({b,t})
        }
      }
    }
  }
  const ray=new Ray(),hit=new Vector3(),v=new Vector3()
  function cut(a,b,t){
    const len=v.subVectors(b,a).length()
    if(!len)return false
    ray.set(a,v.multiplyScalar(1/len))
    return ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&hit.distanceTo(a)<=len+1e-7
  }
  const crosses=(s,t)=>cut(s.a,s.b,t)||cut(s.b,s.c,t)||cut(s.c,s.a,t)
  return (p,a,b,c)=>{
    water.a.fromArray(p,a)
    water.b.fromArray(p,b)
    water.c.fromArray(p,c)
    bounds(box,water)
    assert(domain.containsBox(box),'Side channel left the rock test volume')
    for(let x=scale(box.min.x);x<=scale(box.max.x);x++){
      for(let n=scale(box.min.y);n<=scale(box.max.y);n++){
        for(const {b,t}of cells.get(id(x,n))||[]){
          if(b.intersectsBox(box)&&(crosses(t,water)||crosses(water,t)))return true
        }
      }
    }
    return false
  }
}


function terrain(meshes){
  const parts=meshes.map(mesh=>{
    const {position:p}=mesh.geometry.attributes
    const near=i=>p.getX(i)<-51&&p.getX(i)>-64&&p.getZ(i)<2&&p.getZ(i)>-7&&p.getY(i)>4.2
    const layer=extract(mesh,near)
    return [layer.points(),layer.ids]
  })
  const height=surface(parts)
  height.wall=sideWalls(parts)
  return height
}

function verify({stage,scene,stone,ground,ceiling,dir}){
  function grab(where){
    const key=where+stage
    const {name,box:[e,n,h,E,N,H],range}=region[key]
    const mesh=scene.getObjectByName(name)
    const {position:p,uv}=mesh.geometry.attributes
    const base=extract(mesh,i=>-p.getX(i)>=e&&-p.getX(i)<=E&&p.getZ(i)>=n&&p.getZ(i)<=N&&
      p.getY(i)>=h&&p.getY(i)<=H&&(!range||uv.getY(i)>=range[0]&&uv.getY(i)<=range[1]))
    if(!dir)return base
    const live=read(dir,key)
    assert(live.ids.length===base.ids.length&&live.ids.every((x,i)=>x===base.ids[i]),
      'Recorded connectivity no longer matches '+key)
    assert(base.source.length===live.source.length&&base.source.every((x,i)=>
      Math.abs(x-live.source[i])<.00001),'Recorded level changed for '+key)
    return live
  }
  const film=grab('slot'),jet=grab('face'),pool=grab('pool')
  const shelf=[],paths=new Map(),src=jet.source
  for(let i=0;i<jet.ids.length;i+=3){
    const a=jet.ids.slice(i,i+3)
    if(a.every(k=>src[9*k+5]===0&&src[9*k+2]<6.96))shelf.push(...a)
  }
  for(let i=0;i<src.length;i+=9){
    const age=src[i+5],lane=src[i+3]
    if(age<.857||lane> -1.16||src[i+2]+4.21*age*age<7.26)continue
    if(!paths.has(lane))paths.set(lane,[])
    paths.get(lane).push(i/3)
  }
  for(const path of paths.values())path.sort((a,b)=>src[3*a+5]-src[3*b+5])
  assert(paths.size>=74,'A lane of the stepped jet is missing')
  const foot={stage,paths:paths.size,first:Infinity,last:0,frames:dir?times.length:1,samples:0,triangles:0,lanes:0,min:Infinity,max:0,
    jet:Infinity,clearance:Infinity,head:Infinity,toe:Infinity}
  assert(film.ids.length>=5000*3&&film.source.length>2600*9,'Incomplete rock slot')
  function sample(x,n,h){
    const gap=h-Math.max(ground.elevation(x,n),stone(x,n))
    foot.samples++
    foot.min=Math.min(foot.min,gap)
    foot.max=Math.max(foot.max,gap)
    foot.clearance=Math.min(foot.clearance,ceiling(x,n)-h)
  }
  for(let j=0;j<foot.frames;j++){
    const p=film.points(j),q=jet.points(j),poolP=pool.points(j)
    const receive=surface([[q,shelf]])
    for(const [lane,path]of paths){
      let at=Infinity
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],u=receive.cross(q,a,b)
        if(!Number.isFinite(u))continue
        at=src[3*a+5]+u*(src[3*b+5]-src[3*a+5])
        break
      }
      assert(Number.isFinite(at),'Missed shelf at '+[stage,j,lane])
      foot.first=Math.min(foot.first,at)
      foot.last=Math.max(foot.last,at)
    }
    const upstream=surface([[poolP,pool.ids]])
    const feed=surface([[q,jet.ids]])
    let start=0,end=0
    for(let i=0;i<p.length;i+=3){
      const x=p[i],n=p[i+1],h=p[i+2]
      sample(x,n,h)
      const age=film.source[3*i+5]
      if(age===0){
        start++
        foot.head=Math.min(foot.head,upstream(x,n)-h)
      }
      if(age===1){
        end++
        foot.toe=Math.min(foot.toe,feed(x,n)-h)
      }
    }
    assert(start>=20&&end===start,'Missing inlet or outlet')
    for(let k=0;k<film.ids.length;k+=3){
      const a=3*film.ids[k],b=3*film.ids[k+1],c=3*film.ids[k+2]
      foot.triangles++
      assert(!stone.wall(p,a,b,c),'A wall pierced the side channel at '+[stage,j,k/3])
      for(const [u,v,w] of [[.5,.5,0],[.5,0,.5],[0,.5,.5],[1/3,1/3,1/3]]){
        const at=i=>p[a+i]*u+p[b+i]*v+p[c+i]*w
        sample(at(0),at(1),at(2))
      }
    }
    for(let i=0;i<q.length;i+=3){
      // Two releases cross the same northings. Recover launch height
      // to exclude the water leaving the lower receiving shelf.
      const age=jet.source[3*i+5],lane=jet.source[3*i+3]
      if(lane> -1.16||age<=0||age>.923||jet.source[3*i+2]+4.21*age*age<7.26)continue
      const x=q[i],n=q[i+1],h=q[i+2]
      const d=h-Math.max(ground.elevation(x,n),stone(x,n))
      foot.jet=Math.min(foot.jet,d)
      foot.lanes++
    }
  }
  assert(foot.first>.87&&foot.last<.999,'Unexpected shelf crossing time')
  const {frames,samples,lanes,min,max,jet:rapid,clearance,head,toe}=foot
  assert(samples>=23000*frames&&lanes>=3100*frames,'Incomplete slot or adjacent rapid')
  assert(min>.016&&max<.79,'Rock slot crossed the bed or lost its step')
  assert(rapid>.018,'The raised lip entered a free lane')
  assert(clearance>.285,'The slot rose above the flight corridor')
  assert(head>.059&&toe>.012,'A seam opened between the slot and the channel')
  return foot
}

if(require.main===module){
  const [html,dir]=process.argv.slice(2)
  if(!html||!dir)throw Error('Usage: node contacts.cjs preview.html directory')
  const {capture}=require('../gpu-channel.cjs')
  capture(html,dir,region,times).catch(e=>{console.error(e);process.exitCode=1})
}
module.exports={terrain,verify}
