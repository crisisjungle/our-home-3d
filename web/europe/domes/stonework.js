// Meter-scale architectural surfaces. Local +X leads through the west door, +Z
// is the viewer's right. Batch by finish and viewing distance, never by statue.
import * as THREE from 'three'
import {photos,regions} from './photos.js'
export const PI = Math.PI, TAU = PI * 2
export const ivory=0xe2d8bd,cream=0xe8e1d3,ash=0x9c9181,shadow=0x4a4338,coal=0x252929,gold=0xd5a653,lead=0x69686b
export const tex=(map,color=0xffffff,uv=null,gain=1)=>({map,color,uv,gain})
export const lit=(color=0xffffff)=>({map:'lamp',color})
export const face=(x,y,z,w,h,material)=>[[x,y,z-w/2],[x,y,z+w/2],[x,y+h,z+w/2],[x,y+h,z-w/2]]
const mul=(v,t)=>[v[0]*t,v[1]*t,v[2]*t]
const square=[[0,0],[1,0],[1,1],[0,1]]
const pigment=new Map()
function tint(c){
  if(!pigment.has(c))pigment.set(c,new THREE.Color(c).toArray())
  return pigment.get(c)
}
function trianglePlane(a,b,c){
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2]
  const ax=Math.abs(v*z-w*y),ay=Math.abs(w*x-u*z),az=Math.abs(u*y-v*x)
  return ay>=ax&&ay>=az?[0,2]:ax>=az?[2,1]:[0,1]
}
export class Carving {
  constructor(){
    this.batches=new Map()
    this.level=0
    this.ox=0;this.oz=0;this.c=1;this.s=0
  }
  frame(x,z,a,run){
    const {ox,oz,c,s}=this
    this.ox=ox+x*c-z*s
    this.oz=oz+x*s+z*c
    this.c=c*Math.cos(a)-s*Math.sin(a)
    this.s=s*Math.cos(a)+c*Math.sin(a)
    run()
    this.ox=ox;this.oz=oz;this.c=c;this.s=s
  }
  around(x,z,r,n,run,offset=0){
    for(let i=0;i<n;i++){
      const a=TAU*i/n+offset
      this.frame(x+r*Math.cos(a),z+r*Math.sin(a),a+PI,()=>run(i,a))
    }
  }
  close(run,level=1){
    const prev=this.level
    this.level=Math.max(prev,level);run();this.level=prev
  }
  // Anchor a projected architectural plate to measured elevations while
  // keeping the original photo's vertical coordinates. All batching and
  // detail levels are inherited from the parent carving.
  elevation(points){
    const b=Object.create(this)
    const lift=y=>{
      for(let i=1;i<points.length;i++){
        const [p,q]=points[i-1],[u,v]=points[i]
        if(y<p)return y+q-p
        if(y<=u)return q+(v-q)*(y-p)/(u-p)
      }
      const [u,v]=points[points.length-1]
      return y+v-u
    }
    const surface=this.surface
    b.surface=function(pts,m,uv,shade){
      const warped=pts.map(([x,y,z])=>[x,lift(y),z])
      const finish=m.uv?{...m,uv:(q,i,x,y,z)=>m.uv(pts[i],i,x,pts[i][1],z)}:m
      surface.call(this,warped,finish,uv,shade)
    }
    return b
  }
  distant(run){
    const prev=this.level
    this.level=-1
    run()
    this.level=prev
  }
  surface(points,m,uv,shade=1){
    const original=m.map||'stone',region=regions[original]
    const map=region?region[0]:original,id=map+this.level
    let batch=this.batches.get(id)
    if(!batch){
      batch={map,level:this.level,vertices:[],colors:[],uvs:[],indices:[]}
      this.batches.set(id,batch)
    }
    const {vertices,colors,uvs,indices}=batch,first=vertices.length/3
    const base=tint(m.color??m), intensity=shade*(m.gain??1)
    const color=intensity===1?base:mul(base,intensity)
    const planar=!m.uv&&!uv&&map==='stone'&&trianglePlane(...points)
    for(let i=0;i<points.length;i++){
      const p=points[i],x=this.ox+p[0]*this.c-p[2]*this.s,y=p[1],z=this.oz+p[0]*this.s+p[2]*this.c
      vertices.push(x,y,z)
      const u=m.uv?m.uv(p,i,x,y,z):planar?[p[planar[0]]/4.2,p[planar[1]]/4.2]:(uv||square)[i]
      // Asset UVs remain local to each source photo. Repeated maps, large
      // frescoes and maps with projecting reveals retain their own samplers.
      if(region)uvs.push(
        region[1]+region[3]*Math.max(0,Math.min(1,u[0])),
        region[2]+region[4]*Math.max(0,Math.min(1,u[1])))
      else uvs.push(u[0],u[1])
      // Excavation ground colours are sampled at shared vertices so the
      // variation across a whole site survives texture minification.
      const sample=m.vertex?m.vertex(p,i):color
      colors.push(sample[0],sample[1],sample[2])
      if(i>=2)indices.push(first,first+i-1,first+i)
    }
  }
  wall(x,y,z,w,h,m,shade=1){
    this.surface(face(x,y,z,w,h),m,null,shade)
  }
  box(x,y,z,sx,sy,sz,m){
    const l=x-sx/2,r=x+sx/2,a=z-sz/2,b=z+sz/2,h=y+sy/2,f=y-sy/2
    const p=[[l,f,a],[l,f,b],[l,h,b],[l,h,a],[r,f,a],[r,f,b],[r,h,b],[r,h,a]]
    this.surface([p[0],p[1],p[2],p[3]],m)
    this.surface([p[5],p[4],p[7],p[6]],m)
    this.surface([p[4],p[0],p[3],p[7]],m)
    this.surface([p[1],p[5],p[6],p[2]],m)
    this.surface([p[3],p[2],p[6],p[7]],m)
    this.surface([p[4],p[5],p[1],p[0]],m,null,.66)
  }
  // A profile is ordered from the base to the crown. Each entry holds
  // elevation, radius, optional strip finish and optional Z radius.
  lathe(x,z,profile,m,n=16,offset=PI/n,caps=true){
    let last
    for(let k=0;k<profile.length;k++){
      const [y,r,finish=m,rz=r]=profile[k]
      const row=Array.from({length:n},(_,i)=>{
        const a=offset+TAU*i/n
        return [x+r*Math.cos(a),y,z+rz*Math.sin(a)]
      })
      if(k){
        for(let i=0;i<n;i++){
          const j=(i+1)%n
          this.surface([last[j],last[i],row[i],row[j]],finish)
        }
      }
      if(caps&&(k===0||k===profile.length-1)){
        for(let i=0;i<n;i++){
          const j=(i+1)%n
          this.surface([[x,y,z],row[k?j:i],row[k?i:j]],finish)
        }
      }
      last=row
    }
  }
  cylinder(x,z,low,high,r,m,n=12,top=r){
    this.lathe(x,z,[[low,r],[high,top]],m,n)
  }
  bead(x,y,z,r,m,n=10,height=r){
    this.lathe(x,z,[-.99,-.73,0,.73,.99].map(t=>[y+height*t,r*Math.sqrt(1-t*t)]),m,n)
  }
  // A loop in the wall plane, including the inner edge for relief.
  ring(x,y,z,rx,ry,t,protrude,m,n=24,a0=0,a1=TAU){
    let prev
    for(let i=0;i<=n;i++){
      const a=a0+(a1-a0)*i/n,c=Math.cos(a),s=Math.sin(a)
      const p=[[x,y+ry*s,z+rx*c],[x-protrude,y+ry*s,z+rx*c],[x-protrude,y+(ry-t)*s,z+(rx-t)*c],[x,y+(ry-t)*s,z+(rx-t)*c]]
      if(i)for(let j=0;j<3;j++)this.surface([prev[j],p[j],p[j+1],prev[j+1]],m,null,j===2?.64:1)
      prev=p
    }
  }
  disc(x,y,z,rx,ry,m,n=24,a0=0,a1=TAU){
    let prev,pUV
    for(let i=0;i<=n;i++){
      const a=a0+(a1-a0)*i/n,c=Math.cos(a),s=Math.sin(a),p=[x,y+ry*s,z+rx*c],uv=[.5+c/2,.5+s/2]
      if(i)this.surface([[x,y,z],prev,p],m,[[.5,.5],pUV,uv])
      prev=p;pUV=uv
    }
  }
  // Rectangular tapered beam along a line. The second axis is kept in the
  // indicated reference plane even where an arch passes its apex.
  beam(a,b,width,m,depth=width,axis=[0,1,0]){
    const p=new THREE.Vector3(...a), q=new THREE.Vector3(...b), d=q.clone().sub(p).normalize()
    const u=new THREE.Vector3(...axis).cross(d)
    if(u.lengthSq()<1e-6)u.set(0,0,1).cross(d)
    u.normalize()
    const v=d.clone().cross(u).multiplyScalar(depth*.5)
    u.multiplyScalar(width*.5)
    const corners=(point)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>point.clone().addScaledVector(u,i).addScaledVector(v,j).toArray())
    const l=corners(p),r=corners(q)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      this.surface([l[i],l[j],r[j],r[i]],m)
    }
    this.surface(l.reverse(),m);this.surface(r,m)
  }
}
export function frame(b,x,y,z,w,h,t,d,m){
  for(const s of [-1,1]){
    b.box(x-d/2,y+h/2,z+s*(w-t)/2,d,h,t,m)
    b.box(x-d/2,y+h/2+s*(h-t)/2,z,d,t,w-2*t,m)
  }
}
export function arch(b,x,y,z,w,h,ring,m,hole=coal,ratio=.5){
  const r=w/2,v=w*ratio,spring=y+h-v
  b.wall(x,y,z,w,h-v,hole)
  b.disc(x,spring,z,r,v,hole,16,0,PI)
  b.ring(x,spring,z,r+ring,v+ring,ring,.65*ring,m,16,0,PI)
  for(const s of [-1,1])b.box(x-.325*ring,(y+spring)/2,z+s*(r+ring/2),.65*ring,spring-y,ring,m)
}
export function pediment(b,x,y,z,w,h,m=cream,t=.18){
  b.surface([[x,y,z-w/2],[x,y,z+w/2],[x,y+h,z]],m,null,.8)
  b.box(x-.08,y,z,.38,t,w+.13,m)
  for(const s of [-1,1])b.beam([x-.12,y,z+s*w/2],[x-.12,y+h,z],t,m,t*1.7,[1,0,0])
}
export function column(b,x,z,y,top,r,m,cap=m,n=12){
  const f=Math.min(r,(top-y)*.115)
  b.lathe(x,z,[[y,1.42*r],[y+.32*f,1.42*r,cap],[y+.47*f,1.22*r,m],
    [y+.69*f,1.22*r,m],[y+.95*f,r],[top-1.6*f,r*.87],[top-1.42*f,r,cap],
    [top-1.3*f,r,cap],[top-.37*f,r*1.28,cap],[top-.25*f,1.4*r,cap],[top,1.4*r,cap]],m,n)
  b.close(()=>{
    for(let i=0;i<8;i++){
      const a=i*PI/4
      b.cylinder(x+.98*r*Math.cos(a),z+.98*r*Math.sin(a),top-1.27*f,top-.4*f,.14*r,cap,5,.34*r)
    }
  },2)
}
export function cross(b,x,z,top,h,m){
  b.bead(x,top-h*.79,z,h*.17,gold,12)
  b.cylinder(x,z,top-h,top-h*.63,h*.064,m,8)
  b.box(x,top-h*.33,z,h*.039,h*.66,h*.044,m)
  b.box(x,top-h*.23,z,h*.044,h*.044,h*.49,m)
}
export function stair(b,x,y,z,w,steps,rise,run,m=cream){
  for(let i=steps-1;i>=0;i--){
    const h=(steps-i)*rise
    b.box(x-(i+.5)*run,y+h/2-.21,z,run+.003,h+.42,w+2*i*run,m)
    b.box(x-(i+.5)*run-.018,y+h-.038,z,run+.04,.076,w+2*i*run+.04,m)
  }
}

// A half-metre height field follows the actual apexes, parapets and stair
// runs. Rasterize the mesh once, including the near-only ribs and pinnacles.
function roofMap(geometry,bounds){
  const [left,front,right,back]=bounds, res=2
  const w=Math.ceil((right-left)*res)+1,h=Math.ceil((back-front)*res)+1
  const tile=new Float32Array(w*h)
  for(const mesh of geometry){
    const a=mesh.attributes.position.array,idx=mesh.index.array
    for(let i=0;i<idx.length;i+=3){
      const u=idx[i]*3,v=idx[i+1]*3,t=idx[i+2]*3
      const x0=(a[u]-left)*res,z0=(a[u+2]-front)*res,y0=a[u+1]
      const dx=(a[v]-a[u])*res,dz=(a[v+2]-a[u+2])*res,dy=a[v+1]-y0
      const ex=(a[t]-a[u])*res,ez=(a[t+2]-a[u+2])*res,ey=a[t+1]-y0
      const startX=Math.max(0,Math.floor(x0+Math.min(0,dx,ex))),endX=Math.min(w-1,Math.ceil(x0+Math.max(0,dx,ex)))
      const startZ=Math.max(0,Math.floor(z0+Math.min(0,dz,ez))),endZ=Math.min(h-1,Math.ceil(z0+Math.max(0,dz,ez)))
      const determinant=dx*ez-dz*ex
      const top=Math.max(y0,y0+dy,y0+ey)
      for(let iz=startZ;iz<=endZ;iz++)for(let ix=startX;ix<=endX;ix++){
        const k=iz*w+ix
        if(tile[k]>=top)continue
        const x=ix-x0,z=iz-z0
        let value=0
        if(Math.abs(determinant)>1e-6){
          const j=(x*ez-z*ex)/determinant,l=(z*dx-x*dz)/determinant
          if(j>=-1e-5&&l>=-1e-5&&j+l<=1.00001)value=y0+j*dy+l*ey
        }
        if(x*x+z*z<=1)value=Math.max(value,y0)
        if((x-dx)**2+(z-dz)**2<=1)value=Math.max(value,y0+dy)
        if((x-ex)**2+(z-ez)**2<=1)value=Math.max(value,y0+ey)
        if(value>tile[k])tile[k]=value
      }
    }
  }
  return function height(x,z){
    if(x<left||x>right||z<front||z>back)return 0
    const i=Math.floor((x-left)*res),j=Math.floor((z-front)*res),k=j*w+i
    return Math.max(tile[k]||0,tile[k+1]||0,tile[k+w]||0,tile[k+w+1]||0)
  }
}
export async function assemble(b,sources,name,bounds){
  const inside=!bounds,group=new THREE.Group(),lights=[],materials=new Map()
  group.name=name
  const images=sources?{...photos,...sources}:photos
  const maps={},loader=new THREE.TextureLoader()
  try{
    const required=new Set(Array.from(b.batches.values(),batch=>batch.map))
    for(const detail of Object.values(b.muralDetails||{}))required.add(detail.map)
    await Promise.all(Array.from(required).map(async key=>{
      if(key==='lamp')return
      if(!images[key])throw new Error('缺少教堂贴图 '+key)
      const t=await loader.loadAsync(images[key])
      t.colorSpace=THREE.SRGBColorSpace
      t.anisotropy=['tileF','navetile','apseTile','sail','romeRoof','agneseTile','navCoppi','forumHip'].includes(key)?8:4
      if(['stone','tileF','terraceDeck','stepsF','treadsF','courtF','brick','navetile','roofGiotto','romeRoof','forumHip','palRoof','agneseTile','navCoppi','nomeLead','canonTile','apseTile','lead','leadL','ulpiaFloor','loretoLead','loretoRoof','leadA','leadN','gallery','floorAg','soilT','wallT','retaining','pine','needles','bapStone','rupe','acqua','terraCotta','westStone'].includes(key)){
        // Mirroring an overlap would turn every other run of cover tiles
        // upside down. The terrace sample ends at complete courses.
        t.wrapS=['stone','tileF','romeRoof','forumHip','agneseTile','navCoppi','leadA'].includes(key)?THREE.RepeatWrapping:THREE.MirroredRepeatWrapping
        t.wrapT=t.wrapS
      }
      maps[key]=t
    }))
    for(const {map,level,vertices,colors,uvs,indices} of b.batches.values()){
      let material=materials.get(map)
      if(!material){
        const image=maps[map]
        const settings={vertexColors:true,side:THREE.DoubleSide, map:image||null}
        const mural=inside && !['lamp','stone','redMarble','grate','shaftF','capitalF','westStone'].includes(map)
        if(mural)material=new THREE.MeshBasicMaterial(settings)
        else{
          material=new THREE.MeshLambertMaterial(settings)
          // Give the night floodlights the same relief and surface colour
          // as the lit geometry, retaining the dark roof and the apertures.
          const intensity={value:inside?.09:0}
          const flood=!inside&&map!=='lamp'&&b.flood
          if(flood)material.customProgramCacheKey=()=>name+' @ local wash'
          material.onBeforeCompile=shader=>{
            shader.uniforms.uWash=intensity
            const varying='varying vec3 vLocalMasonry; varying vec3 vFaceAxis;\n'
            if(flood){
              shader.vertexShader=varying+shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nvLocalMasonry=position; vFaceAxis=abs(normal);')
            }
            const prelude=flood?varying+flood:''
            const radiance=flood?'facadeWash(vLocalMasonry,vFaceAxis)':'vec3(1.,.677,.365)'
            shader.fragmentShader='uniform float uWash;\n'+prelude+shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              'if(uWash>0.001) outgoingLight+=diffuseColor.rgb*uWash*'+radiance+';\n#include <opaque_fragment>')
          }
          lights.push({intensity,map,flood:!!flood})
        }
        const detail=b.muralDetails?.[map]
        if(detail)detail.attach(material,maps[detail.map])
        material.name=name+' · '+map
        materials.set(map,material)
      }
      const g=new THREE.BufferGeometry()
      g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2))
      g.setIndex(indices)
      g.computeVertexNormals();g.computeBoundingSphere()
      const mesh=new THREE.Mesh(g,material)
      mesh.name=material.name
      mesh.userData.level=level
      mesh.visible=level>=0
      mesh.castShadow=!inside&&level<=0
      mesh.receiveShadow=!inside
      group.add(mesh)
    }
  }catch(err){
    for(const t of Object.values(maps))t.dispose()
    group.traverse(o=>o.geometry?.dispose())
    for(const m of materials.values())m.dispose()
    throw err
  }
  b.batches.clear()
  const meshes=group.children.slice()
  const high=meshes.filter(o=>o.userData.level>=0)
  const height=inside?undefined:roofMap(high.map(o=>o.geometry),bounds)
  const hull=high.length<meshes.length?new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere()):null
  const cameraLocal=new THREE.Vector3()
  function update(time,night=0,camera){
    if(camera&&!inside){
      group.worldToLocal(camera.getWorldPosition(cameraLocal))
      // Long lenses can fill the frame from hundreds of metres away.
      // Keep the normal walk and wide-angle distances unchanged.
      const field=camera.getEffectiveFOV?.()??60
      const lens=field<32?Math.min(6,Math.tan(PI*32/360)/Math.tan(PI*field/360)):1
      const low=hull&&hull.center.distanceToSquared(cameraLocal)>(420*lens+hull.radius)**2
      for(const mesh of meshes){
        const {level}=mesh.userData
        if(low||level<=0){mesh.visible=low?level<0:level===0;continue}
        const s=mesh.geometry.boundingSphere
        mesh.visible=s.center.distanceToSquared(cameraLocal)<((level===1?320:116)*lens+s.radius)**2
      }
    }
    for(const l of lights){
      const roof=['pine','needles','trunk','soilT','sail','tileF','terraceDeck','navetile','roofGiotto','romeRoof','forumHip','palRoof','agneseTile','navCoppi','nomeLead','canonTile','brick','lead','leadL','ulpiaFloor','loretoLead','loretoRoof','leadA','leadN','apseTile'].includes(l.map)
      l.intensity.value=l.map==='lamp'?(inside?.86:.03)+night*.82:inside?.09:l.flood?night:night*(roof?.096:.41)
    }
  }
  function dispose(){
    for(const mesh of meshes)mesh.geometry.dispose()
    for(const material of materials.values())material.dispose()
    for(const image of Object.values(maps))image.dispose()
    group.clear()
  }
  return {group,height,update,dispose}
}
