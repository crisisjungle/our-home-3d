// East, north, metres above sea level. The DEM sampler and renderer share
// a triangle diagonal. Above the DEM, use the actual triangles underfoot,
// including both decks, open stairs, breakwaters, walls and thin handrails.
// In particular, never use the pilot's roof-clearance envelope for a hiker.
import {inflateMap} from './decode.js'
import lake from './hop.json'
import {driveEdge} from './rill.js'

const rock='rock',grass='grass',water='water',path='path'
const parts=new Map()
for(const [key,names] of Object.entries({
  rock:['陡坎 · 岩沿','教会山 · 牧场裸石','河床 · 玄武岩、苔藓与卵石','上游 · 涉水砾石',
    '上游 · 砂砾浅滩','北潭 · 玄武岩块','北潭 · 蚀岸','北潭 · 坡脚崩积石','上潭 · 南岸玄武岩',
    '下瀑 · 玄武岩断面','Kirkjufellsfoss · 下瀑南岸岩檐','Kirkjufellsfoss · 下瀑南岸侧岩',
    '格伦达菲厄泽 · 镇西堤石','54 号公路 · 抛石护坡','Bjarkarvík · 潮间砂砾坡','Bjarkarvík · 沙湾与弧形砾滩'],
  grass:['北潭 · 步道岩台与干坡','旧桥 · 翼墙与草坡','Kirkjufellsfoss · 下瀑南岸弯道',
    'Kirkjufellsfoss · 下瀑南岸草甸','Kirkjufellsfoss · 下瀑南岸草丘','Hálsaból · 草坡和院坪边缘'],
  water:['Kirkjufellsá · 回流和水潭','Kirkjufellsfoss · 两级溪瀑','岩槽 · 贴石径流'],
  path:['54 号公路 · 步桥与山脚农庄','Hálsaból · 车库和木廊前的坡道','Mýrar · 院地与排水沟'],
  steel:['Kirkjufellsá · 54 号公路桥','Kirkjufellsfoss · 东岸三层观景台'],
  wood:['Hálsaból · 两座木屋与白色农舍','Mýrar · 农场、谷仓和三座绿屋','格伦达菲厄泽 · 岸边村镇',
    '格伦达菲厄泽 · 镇西挑梁和标杆','Grundarfjarðarviti · 旧灯塔','教会山瀑布 · 停车场与巴士',
    '镇西 · 木桩牧栏','山脚 · 牧栏细丝','54 号公路 · 牧场围网','牧场 · 围网','Hálsaból · 防风林和牧场']
}))for(const name of names)parts.set(name,key)

const span=12
const cell=(x,z)=>x+z*65536
// Index contiguous groups of faces without making a second terrain mesh.
// Split disjoint runs in the long road and town batches. Use a tiny, bounded
// second-level cache, so walking for kilometres doesn't accumulate geometry.
function indexPart(mesh,kind,grid,large){
  const {attributes,index}=mesh.geometry
  const p=attributes.position.array,ii=index?.array
  const n=ii?.length??p.length/3
  const data={p,ii,kind,style:attributes.pattern?.array,trees:mesh.userData.wind||mesh.name==='Hálsaból · 防风林和牧场'}
  function pack(start,end){
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(let i=start;i<end;i++){
      const k=(ii?ii[i]:i)*3,x=-p[k],z=p[k+2]
      x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)
    }
    const a=Math.floor(x0/span),b=Math.floor(x1/span),c=Math.floor(z0/span),d=Math.floor(z1/span)
    if((b-a+1)*(d-c+1)>16&&end-start>6){
      const mid=start+3*Math.floor((end-start)/6)
      pack(start,mid);pack(mid,end)
      return
    }
    const node={data,start,end,x0,x1,z0,z1}
    if((b-a+1)*(d-c+1)>32){large.push(node);return}
    for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){
      const key=cell(i,j)
      let list=grid.get(key)
      if(!list)grid.set(key,list=[])
      list.push(node)
    }
  }
  for(let i=0;i<n;i+=144)pack(i,Math.min(i+144,n))
}
function edge(x,z,r2,bottom,top,ax,az,ah,bx,bz,bh){
  if(Math.max(ah,bh)<=bottom||Math.min(ah,bh)>=top)return false
  const u=bx-ax,v=bz-az,h=bh-ah
  let t=((x-ax)*u+(z-az)*v)/(u*u+v*v||1)
  // A post can project to a point. Clip to the person's height first.
  if(h){
    const lo=((h>0?bottom:top)-ah)/h,hi=((h>0?top:bottom)-ah)/h
    t=Math.min(Math.max(t,lo),hi)
  }
  t=Math.min(1,Math.max(0,t))
  return (ax+t*u-x)**2+(az+t*v-z)**2<r2
}
// The front of a tall wall can cut the entire capsule without any of its
// original edges entering the capsule. Include the two new edges created
// by clipping the face against the shin and head planes. The lone vertex
// on the other side of the plane shares both intersecting triangle edges.
function slice(x,z,r2,h,ax,az,ah,bx,bz,bh,cx,cz,ch){
  const a=ah>h,b=bh>h,c=ch>h
  if(a===b&&a===c)return false
  if(a===b){
    const u=(h-ch)/(ah-ch),v=(h-ch)/(bh-ch)
    return near(x,z,r2,cx+u*(ax-cx),cz+u*(az-cz),cx+v*(bx-cx),cz+v*(bz-cz))
  }
  if(a===c){
    const u=(h-bh)/(ah-bh),v=(h-bh)/(ch-bh)
    return near(x,z,r2,bx+u*(ax-bx),bz+u*(az-bz),bx+v*(cx-bx),bz+v*(cz-bz))
  }
  const u=(h-ah)/(bh-ah),v=(h-ah)/(ch-ah)
  return near(x,z,r2,ax+u*(bx-ax),az+u*(bz-az),ax+v*(cx-ax),az+v*(cz-az))
}
function near(x,z,r2,ax,az,bx,bz){
  const u=bx-ax,v=bz-az
  const t=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)/(u*u+v*v||1)))
  return (ax+t*u-x)**2+(az+t*v-z)**2<r2
}
const empty=[]
// A hiker may stand on a rock exposed only at low water. Refuse a
// submerging change without moving the player off the chosen spot.
export function changeFlow(land,stage,p){
  const {falls}=land,old=falls.stage
  falls.setStage(stage)
  if(p&&!p.deck&&old!==falls.stage&&land.paths.sample(p.e,p.n,p.h).wet>p.h){
    falls.setStage(old)
    return false
  }
  return true
}
export function footing(terrain,scene){
  const grid=new Map(),large=[],tiles=new Map(),names=[]
  const streams=[],riverGrid=new Map(),wide=[]
  let riverGeometry
  const chart=inflateMap(lake.chart),flood=inflateMap(lake.flood)
  scene.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||mesh.geometry.isInstancedBufferGeometry)return
    const kind=mesh.userData.footing||parts.get(mesh.name)
    if(!kind)return
    names.push(mesh.name)
    if(kind===water)streams.push(mesh)
    else indexPart(mesh,kind,grid,large)
  })
  // setStage replaces the three stream geometries together. Disposed
  // position arrays are still readable, so key the cache to the live mesh.
  // Keep the town, decks and terrain index intact through a flow change.
  function syncRiver(){
    if(streams[0]?.geometry===riverGeometry)return
    riverGeometry=streams[0].geometry
    riverGrid.clear();wide.length=0;tiles.clear()
    for(const current of streams)indexPart(current,water,riverGrid,wide)
  }
  function lakeWater(e,n){
    const i=Math.round(e-lake.east),j=Math.round(lake.north-n)
    if(i<0||i>=lake.width||j<0||j>=lake.height)return false
    const k=j*lake.width+i
    return chart[2*k]+flood[k]>=127&&(chart[2*k+1]&15)>0
  }
  // Contiguous face ranges inside generous bounds. Each lookup includes
  // neighbouring cells at the edge and permits a 27 cm body radius.
  function nearby(e,n){
    syncRiver()
    const x=Math.floor(e),z=Math.floor(n),key=cell(x,z)
    const hit=tiles.get(key)
    if(hit)return hit
    const ranges=[]
    const x0=x-.28,x1=x+1.28,z0=z-.28,z1=z+1.28
    const seen=new Set()
    function add(blocks){
      for(const block of blocks){
        if(block.x1<x0||block.x0>x1||block.z1<z0||block.z0>z1||seen.has(block))continue
        seen.add(block)
        const {data,start,end}=block,{p,ii,trees,style}=data
        let run=null
        for(let i=start;i<end;i+=3){
          const a=3*(ii?ii[i]:i),b=3*(ii?ii[i+1]:i+1),c=3*(ii?ii[i+2]:i+2)
          if(Math.min(p[a],p[b],p[c])> -x0||Math.max(p[a],p[b],p[c])< -x1||
             Math.min(p[a+2],p[b+2],p[c+2])>z1||Math.max(p[a+2],p[b+2],p[c+2])<z0||
             trees&&style?.[a+2]>3.5)continue
          if(!run||run.end!==i)ranges.push(run={data,start:i})
          run.end=i+3
        }
      }
    }
    for(let i=Math.floor(x0/span);i<=Math.floor(x1/span);i++)
      for(let j=Math.floor(z0/span);j<=Math.floor(z1/span);j++){
        const key=cell(i,j)
        add(grid.get(key)||empty)
        add(riverGrid.get(key)||empty)
      }
    add(large);add(wide)
    if(tiles.size>=256)tiles.delete(tiles.keys().next().value)
    tiles.set(key,ranges)
    return ranges
  }
  function sample(e,n,feet=Infinity,radius=0){
    const bed=terrain.elevation(e,n)
    const pool=terrain.lagoon?.pool(e,n)
    let h=bed,kind=grass,wet=pool!==undefined?pool+.024:lakeWater(e,n)?1.43:.105,wall=false
    const bottom=feet+.315,top=feet+1.76,r2=radius*radius
    for(const {data,start,end} of nearby(e,n)){
      const {p,ii,kind:surface}=data
      const pool=surface===water
      for(let i=start;i<end;i+=3){
        const a=3*(ii?ii[i]:i),b=3*(ii?ii[i+1]:i+1),c=3*(ii?ii[i+2]:i+2)
        const x=-p[a],u=-p[b],v=-p[c]
        if(Math.min(x,u,v)>e+radius||Math.max(x,u,v)<e-radius)continue
        const z=p[a+2],w=p[b+2],q=p[c+2]
        if(Math.min(z,w,q)>n+radius||Math.max(z,w,q)<n-radius)continue
        const y=p[a+1],r=p[b+1],s=p[c+1]
        if(Math.max(y,r,s)<(pool?wet:h-.003))continue
        if(!pool&&radius&&!wall&&Math.min(y,r,s)<top&&Math.max(y,r,s)>bottom){
          wall=edge(e,n,r2,bottom,top,x,z,y,u,w,r)||edge(e,n,r2,bottom,top,x,z,y,v,q,s)
            ||edge(e,n,r2,bottom,top,u,w,r,v,q,s)
            ||slice(e,n,r2,bottom,x,z,y,u,w,r,v,q,s)||slice(e,n,r2,top,x,z,y,u,w,r,v,q,s)
        }
        const det=(u-x)*(q-z)-(v-x)*(w-z)
        if(Math.abs(det)<1e-10)continue
        const j=((e-x)*(q-z)-(v-x)*(n-z))/det
        if(j< -1e-6||j>1.000001)continue
        const k=((u-x)*(n-z)-(e-x)*(w-z))/det
        if(k< -1e-6||k+j>1.000001)continue
        const height=y+(r-y)*j+(s-y)*k
        if(pool)wet=Math.max(wet,height+.046)
        else if(height>bottom){
          if(height<top)wall=true
        }else if(height>=h-.002){
          kind=surface
          if(surface===path&&data.style?.[a+2]>1.17)kind='road'
          h=Math.max(h,height)
        }
      }
    }
    if(kind===grass&&driveEdge(e,n)<0)kind=path
    return {e,n,h,bed,kind,wet,wall}
  }
  // Use a short, frame-rate-independent baseline for slope. A small time
  // step mustn't turn a cliff into a staircase. Deck steps use actual risers.
  function walk(e,n,prev,de,dn){
    const hit=sample(e,n,prev.h,.215)
    if(hit.wall||hit.h<hit.wet||Math.abs(hit.h-prev.h)>.308)return null
    // A lower foothold can expose a rock at the ankles, a higher one a
    // beam at head height. Check both ends at the new foot level so a
    // walker can take the same step back. Skip empty terrain cells.
    if(hit.h!==prev.h){
      const blocked=(x,z,h)=>{
        if(!nearby(x,z).length)return false
        const q=sample(x,z,hit.h,.215)
        return q.wall||Math.abs(q.h-h)>.003
      }
      if(blocked(e,n,hit.h)||!prev.deck&&blocked(e-de,n-dn,prev.h))return null
    }
    if((hit.kind===grass||hit.kind===rock)&&hit.kind===prev.kind){
      const d=Math.hypot(de,dn)
      if(d>1e-5&&Math.abs(hit.h-prev.h)>d*.97+.002){
        // Centre the measurement on the stride. A one-sided look-ahead
        // let the walker cross some steep faces in only one direction.
        const scale=.145/d
        const next=sample(e+de*scale,n+dn*scale,hit.h)
        const prior=sample(e-de*(1+scale),n-dn*(1+scale),prev.h)
        if(next.wall||prior.wall||Math.abs(next.h-prior.h)>(.29+d)*1.04)return null
      }
    }
    return hit
  }
  function obstructed({e,n,c,s}){
    syncRiver()
    // Project the faces into the yawed hull frame. A point grid alone
    // can miss an entire 2 cm wire or the edge of a boardwalk.
    function occupied(blocks){
      for(const {data,start,end,x0,x1,z0,z1} of blocks){
        const {p,ii,kind}=data
        if(kind===grass||kind===rock||x1<e-13||x0>e+13||z1<n-13||z0>n+13)continue
        for(let i=start;i<end;i+=3){
          // Front is the minimum local Z. Reversing these two starting
          // bounds reduced the test to a strip of infinite length.
          let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity
          for(let j=i;j<i+3;j++){
            const k=(ii?ii[j]:j)*3,a=p[k]+e,b=p[k+2]-n
            const x=c*a-s*b,z=s*a+c*b
            left=Math.min(left,x);right=Math.max(right,x)
            front=Math.min(front,z);back=Math.max(back,z)
          }
          if(left<4.54&&right> -4.54&&front<7.14&&back> -7.86)return true
          if(left<.18&&right> -3.24&&front< -7.7&&back> -12)return true
        }
      }
      return false
    }
    for(let i=Math.floor((e-13)/span);i<=Math.floor((e+13)/span);i++)
      for(let j=Math.floor((n-13)/span);j<=Math.floor((n+13)/span);j++){
        const key=cell(i,j)
        if(occupied(grid.get(key)||empty)||occupied(riverGrid.get(key)||empty))return true
      }
    return occupied(large)||occupied(wide)
  }
  return {sample,walk,terrain,obstructed,names,get cached(){return tiles.size}}
}
