import * as T from 'three'
import {tau,random,batch,paint,skyDome} from './outside-art.js'
import {airship} from './outside-ship.js'
import {waterWake} from './airship/wake.js'
import {sailboats} from './airship/sailboats.js'
import {createSkyland,isSkyland} from './skylands/scene.js'
import {localClouds} from './skylands/local-clouds.js'
import {createIceland,origin as fjordOrigin} from './iceland/scene.js'

const palettes={
  city:[0xc2dfec,0x4e9cda],real:[0xcbe0e9,0x479acc],
  coast:[0xffdfbb,0x528ed2],alpine:[0xd6e6f8,0x528cce]
}
const clamp=T.MathUtils.clamp
const usable=p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])
function clearOf(points,x,z,r,side='outside'){
  const closed=side!=='line'
  let inside=false
  for(let i=closed?0:1,j=closed?points.length-1:0;i<points.length;j=i++){
    const [a,b]=points[j],[c,d]=points[i],dx=c-a,dz=d-b
    if(closed&&(b>z)!==(d>z)&&x<a+dx*(z-b)/dz)inside=!inside
    const u=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
    if((x-a-dx*u)**2+(z-b-dz*u)**2<r*r)return false
  }
  return inside===(side==='inside')
}
// The longest edge stays the same when the balcony heading changes. Point
// its second axis into the site, irrespective of the polygon's winding.
function plotFrame(points){
  let area=0,w=0,a,b
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    const d=Math.hypot(q[0]-p[0],q[1]-p[1])
    area+=p[0]*q[1]-q[0]*p[1]
    if(d>w+.001){w=d;a=p;b=q}
  }
  if(w<16||Math.abs(area)<850)return null
  if(area<0)[a,b]=[b,a]
  const c=(b[0]-a[0])/w,s=(b[1]-a[1])/w
  const at=(x,z)=>[a[0]+x*c-z*s,a[1]+x*s+z*c]
  const p=points.map(([x,z])=>[(x-a[0])*c+(z-a[1])*s,(z-a[1])*c-(x-a[0])*s])
  const depth=Math.max(...p.map(q=>q[1]))
  return {a,c,s,w,depth,at,p,area:Math.abs(area)*.5}
}

export function createOutside({studio,objects}){
  const {scene,camera}=studio
  const orig=objects.filter(o=>o?.userData.role==='outside')
  const hide=()=>{for(const o of orig)o.visible=false}
  // Keep interior glassware unchanged. The original pane's specular highlight
  // from the indoor fill lights would bleach out the sky and distant terrain.
  const panes=[]
  for(const o of objects)if(/三联玻璃|外窗、矮墙|落地窗与插销/.test(o?.name))o.traverse(m=>{
    if(m.isMesh&&m.material?.name==='glass'){
      panes.push([m,m.material])
      m.material=new T.MeshBasicMaterial({name:'glass',color:0xb1d7f5,
        side:T.DoubleSide,opacity:.04,transparent:true,depthWrite:false})
    }
  })
  const oldFar=camera.far,near=camera.near,mask=camera.layers.mask
  camera.far=1750;camera.updateProjectionMatrix()
  const pivot=new T.Group(),clock={value:0},haze={value:new T.Color()},zenith={value:new T.Color()}
  const sun={value:new T.Vector3()}
  const paintwork=paint(clock,haze)
  const sky=skyDome(clock,haze,zenith,sun)
  const rig=airship()
  const flightLayer=4
  sky.layers.enable(flightLayer)
  function exterior(on,entry){
    const next=on&&!entry?1<<flightLayer:mask
    if(camera.layers.mask===next)return
    camera.layers.mask=next
    camera.near=on?.28:near;camera.updateProjectionMatrix()
    studio.shadow()
  }
  const center=new T.Vector3(2.7,5.7,-.5)
  const districtView={pivot,sky,ship:rig.group,flightLayer,get frame(){return world.group}}
  pivot.name='窗外街区';scene.add(pivot,sky,rig.group)
  let world=null,base=18,wake=null,region='',banks=null
  function clearWake(){wake?.dispose();wake=null}
  function clearBanks(){
    if(!banks)return
    banks.dispose();banks=null
    world.veil=null
  }
  function updateBanks(dt,flight){
    if(world.cloudAt)return
    if(!flight.active)return clearBanks()
    if(!banks){
      banks=localClouds(region,world,base,fjordOrigin)
      world.veil=banks.veil
    }
    banks.tick(dt,flight,camera)
  }
  function updateWake(dt,flight){
    const m=flight.motion
    if(!flight.active||!Number.isFinite(m?.waterGap)||wake?.age>6)return clearWake()
    if(!wake&&(m.splash||m.wet>.012))wake=waterWake(world,rig,base,flight)
    wake?.update(dt,flight)
  }
  function drop(){
    if(!world)return
    clearWake();clearBanks()
    if(world.render){
      studio.backdrop(null);world.dispose();world=null;sky.visible=true
      for(const [pane] of panes)pane.material.opacity=.04
      return
    }
    pivot.remove(world.group)
    world.group.traverse(m=>{m.geometry?.dispose();if(m.isInstancedMesh)m.dispose()})
    world.shadows.dispose()
    world=null
  }
  function setScene(id='city',data={}){
    if(id==='iceland'||isSkyland(id)){
      const next=id==='iceland'?(data?.prepared??createIceland(data?.textures,studio)):createSkyland(id)
      drop();world=next;base=next.base;region=id
      for(const [pane] of panes)pane.material.opacity=.003
      sky.visible=false
      studio.backdrop(world)
      if(id==='iceland')studio.prepareFlight?.(()=>{
        const eye=camera.clone(false)
        eye.layers.set(flightLayer)
        eye.position.set(37,34,-51)
        eye.lookAt(0,13,23)
        world.render(studio.renderer,eye)
        rig.prepare(studio.renderer,eye,scene,world)
      })
      hide()
      return
    }
    if(!Object.hasOwn(palettes,id))id='city'
    data=data||{}
    const b=Number(data.base)
    const next=district(id,data,paintwork)
    drop();world=next;base=Number.isFinite(b)?Math.max(.8,b):18;region=id
    paintwork.uniforms.shadows.value=world.shadows
    const [skyline,top]=palettes[id]
    haze.value.set(skyline);zenith.value.set(top)
    sun.value.set(1,id==='coast'?.17:.49,id==='alpine'?-.78:.68).normalize()
    sky.rotation.y=0;pivot.rotation.y=0
    world.group.position.set(0,-base,0)
    world.group.traverse(m=>m.layers.enable(flightLayer))
    pivot.add(world.group);pivot.position.set(2.7,0,-.5)
    hide()
  }
  function tick(dt,t,flight={}){
    hide();clock.value=t
    exterior(flight.active&&flight.external,flight.hike?.entry)
    updateBanks(dt,flight)
    if(world.render){
      world.tick(dt,t,flight)
      updateWake(dt,flight)
      rig.tick(dt,t,flight,studio.renderer,world,wake?.field)
      rig.sort(camera,studio.renderer)
      return
    }
    const {x=0,z=0,yaw=0,alt=0}=flight
    paintwork.uniforms.guard.value=flight.active&&flight.external?camera.position.distanceTo(center):0
    pivot.rotation.y=sky.rotation.y=-yaw
    world.group.position.set(-x,-base-alt,-z)
    updateWake(dt,flight)
    world.tick(t,dt,flight,wake?.field)
    rig.tick(dt,t,flight,studio.renderer,world,wake?.field)
    rig.sort(camera,studio.renderer)
  }
  function dispose(){
    drop();scene.remove(sky,pivot,rig.group)
    sky.geometry.dispose();sky.material.dispose();paintwork.dispose();rig.dispose();exterior(false)
    for(const o of orig)o.visible=true
    for(const [mesh,old] of panes){mesh.material.dispose();mesh.material=old}
    camera.far=oldFar;camera.updateProjectionMatrix()
  }
  setScene()
  return {setScene,tick,dispose,rig,heightAt:(x,z)=>world.heightAt(x,z)-base,
    get district(){return world&&!world.render?districtView:null},
    get cloudField(){return world.cloudField||banks?.field},
    get cloudAt(){return world.cloudAt||banks?.coverageAt},
    waterAt:(x,z)=>world.waterAt?.(x,z)??false,get wake(){return wake},
    get landscape(){return world?.render?world:null}}
}

function district(id,data,mat){
  const coastal=id==='coast',alpine=id==='alpine',real=id==='real'
  const group=new T.Group(),r=random(4217),pick=a=>a[Math.floor(r()*a.length)]
  const geo=batch(),{quad,tri,flat,slab,tube,pebble,patch,ribbon}=geo
  const obstacles=[],routes=[],runners=[],ticks=[],groves=[[],[],[]]
  // Bake stylised ground shadows once. This is independent of the indoor
  // shadow map, whose orthographic frustum only covers the apartment.
  const mask=document.createElement('canvas')
  mask.width=mask.height=1024
  const ink=mask.getContext('2d')
  ink.setTransform(1.6,0,0,1.6,512,512)
  ink.beginPath();ink.rect(-318,-318,636,636);ink.clip()
  const shadows=new T.CanvasTexture(mask)
  shadows.flipY=false
  function buildingShadow(p,h){
    const dx=-h*.42,dz=-h*.24
    ink.globalAlpha=.70
    ink.beginPath()
    for(const [x,z] of p)ink.lineTo(x+dx,z+dz)
    ink.fill()
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],[X,Z]=p[(i+1)%p.length]
      ink.beginPath()
      ink.moveTo(x,z);ink.lineTo(X,Z);ink.lineTo(X+dx,Z+dz);ink.lineTo(x+dx,z+dz)
      ink.fill()
    }
  }
  function solid(x,z,halfW,halfD,height,points){
    obstacles.push({x,z,rx:halfW+8,rz:halfD+8,height,points})
  }
  function heightAt(x,z){
    let h=0
    for(const o of obstacles){
      if(o.height<=h||Math.abs(x-o.x)>o.rx||Math.abs(z-o.z)>o.rz)continue
      if(!o.points||!clearOf(o.points,x,z,8))h=o.height
    }
    return h
  }
  function instances(b,poses,name,moving=false){
    if(!poses.length)return
    const mesh=new T.InstancedMesh(b.geometry(),mat,poses.length)
    const node=new T.Object3D(),color=new T.Color()
    mesh.name=name;group.add(mesh)
    function place(i,x,y,z,yaw=0,h=1,c=0xffffff,pitch=0,roll=0){
      node.position.set(x,y,z);node.rotation.set(pitch,yaw,roll,'YXZ');node.scale.setScalar(h);node.updateMatrix()
      mesh.setMatrixAt(i,node.matrix)
      if(c!==null)mesh.setColorAt(i,color.set(c))
    }
    poses.forEach((p,i)=>place(i,...p))
    if(moving){
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false
      return {place,update(){mesh.instanceMatrix.needsUpdate=true}}
    }
  }
  function tree(x,z,h=5,y=0,type=alpine?1:coastal?2:0){
    const c=type===1?pick([0xffffff,0xc2d4ec,0xb9d1cf]):pick([0xe2efc9,0xfffccc,0xdeeeda,0xffffff])
    groves[type].push([x,y,z,r()*tau,h/5,c])
    if(!y){
      ink.globalAlpha=.83;ink.beginPath()
      ink.ellipse(x-h*.24,z-h*.15,h*.58,h*.28,.56,0,tau);ink.fill()
    }
    if(x*x+z*z<122500)solid(x,z,.46*h,.46*h,y+h*1.07)
  }
  function plant(){
    for(let type=0;type<3;type++){
      if(!groves[type].length)continue
      const b=batch()
      b.tube(0,0,0,.16,.085,type===2?4:2.9,0x845d46,5)
      if(type===0){
        b.pebble(0,3.25,0,1.86,1.97,1.76,0x689961)
        b.pebble(.75,3.84,0,1.24,1.36,1.23,0x91b561)
      }else if(type===1){
        for(let i=0;i<3;i++){
          b.tube(0,.46+i*1.12,0,1.45-i*.26,0,2.49,0x235355,6)
          b.tube(0,1+i*1.12,0,1.17-i*.19,0,2.06,0xe1f2f5,6)
        }
      }else for(let i=0;i<10;i++){
        const a=i*2.398,dx=Math.sin(a),dz=Math.cos(a),Y=4.8+(i%3)*.24
        b.tri([0,4,0],[1.1*dx+.48*dz,Y,1.1*dz-.48*dx],[1.1*dx-.48*dz,Y,1.1*dz+.48*dx],0x418a55)
        b.tri([2.8*dx,Y-1.25,2.8*dz],[1.1*dx+.48*dz,Y,1.1*dz-.48*dx],[1.1*dx-.48*dz,Y,1.1*dz+.48*dx],0x79ad57)
      }
      instances(b,groves[type],['行道树','雪松','棕榈'][type])
    }
  }
  function water(x,z,w,d,y){
    quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],
      coastal?0x278da2:alpine?0x5388a5:0x56a6b7,1,0,0,4)
  }
  function ridge(radius,tall,snow){
    const N=96,points=[]
    const phase=r()*tau
    for(let i=0;i<N;i++){
      const a=i*tau/N
      const f=.2+.37*(1+Math.cos(9*a+phase))*.5+.23*(1+Math.cos(5*a+phase))*.5+r()*.26
      const high=f*tall,dx=Math.cos(a),dz=Math.sin(a)
      const pt=(d,h)=>[d*dx,h,d*dz]
      points.push([pt(radius+50*r(),-4),pt(radius+60+r()*60,high*.38),
        pt(radius+135+r()*55,high*(.65+r()*.22)),pt(radius+201+r()*90,high)])
    }
    for(let i=0;i<N;i++){
      const a=points[i],b=points[(i+1)%N]
      for(let j=0;j<3;j++){
        const c=snow?[0x608692,0x8ba1b4,0xf6faff][j]:[0x52796c,0x77969a,0x7493a2][j]
        tri(a[j],b[j],b[j+1],c,.66+.39*r());tri(a[j],a[j+1],b[j+1],c,.77+.36*r())
      }
    }
  }
  function road(points,width,order=0){
    const path=points.filter(usable),w=clamp(width||7,1.6,25)
    const y=.115+order*.0006
    const segments=[]
    let total=0,near=Infinity
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[X,Z]=path[i]
      const len=Math.hypot(X-x,Z-z)
      if(len<.2)continue
      ribbon(x,z,X,Z,.075,w+3.85,0xd9cdb5)
      ribbon(x,z,X,Z,y,w,w>=4?0x687985:0xb6afa1)
      if(w<4)continue
      const dx=(X-x)/len,dz=(Z-z)/len,mid=clamp(-x*dx-z*dz,0,len)
      const range=Math.hypot(x+dx*mid,z+dz*mid)
      if(range<240){
        for(const sign of [-1,1])ribbon(x,z,X,Z,y+.003,.12,0xeee8cf,sign*(w*.5-.32))
        for(let j=Math.max(0,mid-260);j<Math.min(mid+260,len-2);j+=6)
          ribbon(x+j*dx,z+j*dz,x+(j+2)*dx,z+(j+2)*dz,y+.005,.15,0xf4dfa0)
      }
      near=Math.min(near,range)
      segments.push({x,z,len,dx,dz,start:total})
      total+=len
    }
    if(total>21)routes.push({segments,w,len:total,y,near})
  }
  function traffic(){
    // Keep continuous progress across segments, prioritising visible streets.
    const cars=[],walkers=[...runners]
    for(const a of routes.sort((a,b)=>a.near-b.near)){
      if(cars.length>160)break
      for(const sign of [-1,1]){
        const n=clamp(Math.floor(a.len/(a.near<90?38:76)),1,16)
        for(let i=0;i<n;i++)cars.push({...a,sign,u:(i+.58*r())/n,speed:5+a.w*.24,dist:a.w*.218})
        if(a.near<180)for(let i=0;i<n&&walkers.length<145;i++)
          walkers.push({...a,sign,u:(i+r())/n,speed:1+r()*.47,dist:a.w*.5+.84})
      }
    }
    for(const [items,person] of [[cars,false],[walkers,true]]){
      if(!items.length)continue
      const b=batch()
      if(person){
        b.slab(0,.72,0,.44,.65,.31,0xefb379);b.tube(0,1.39,0,.18,.17,.32,0xfcd6ac,6)
        b.tube(0,1.63,0,.19,.135,.12,0x453730,6)
        for(const s of [-1,1]){
          b.slab(.123*s,0,.061*s,.153,.77,.21,0x3c5066,-2)
          b.slab(.27*s,.58,-.061*s,.112,.71,.16,0xebac7b,-3)
        }
      }else{
        b.flat(0,.002,0,2.04,4.39,0x41474c)
        b.slab(0,.24,0,1.85,.64,4.35,0xf1ebdb)
        b.slab(0,.88,.12,1.63,.54,2.44,0x3a5968);b.slab(0,1.42,.12,1.67,.089,2.45,0xf1e8d6)
        for(const s of [-1,1]){
          b.slab(s*.62,.55,-2.19,.42,.17,.055,0xfffdd9)
          b.slab(s*.62,.55,2.19,.46,.17,.055,0xff433d)
          for(const end of [-1,1])b.slab(s*.88,0,end*1.41,.23,.59,.66,0x242a33)
        }
      }
      const dynamic=instances(b,items.map(()=>[0,0,0,0,.83+r()*.2,pick([0xf9fcff,0xfb7a5f,0x73acdc,0xffffff,0x648284,0xf1c256])]),person?'街上行人':'沿路行驶的车辆',true)
      ticks.push(t=>{
        items.forEach(({segments,w,len,y,sign,u,speed,dist,lap},i)=>{
          if(lap)return lap(dynamic,i,t)
          const f=(u+t*speed/len)%1,k=(sign>0?f:1-f)*len
          const a=segments.find(s=>s.start+s.len>=k)||segments.at(-1)
          const dx=sign*a.dx,dz=sign*a.dz
          const size=clamp(Math.min(f,1-f)*len*.22,.002,1)
          dynamic.place(i,a.x+a.dx*(k-a.start)-dz*dist,y+.014+(person?.034*Math.abs(Math.sin(7*t+i)):0),a.z+a.dz*(k-a.start)+dx*dist,
            Math.atan2(-dx,-dz),size*(person?.93+.04*(i%4):Math.min(1,w/5)),null)
        })
        dynamic.update()
      })
    }
  }
  const walls=[0xe9d5b2,0xc4d5dc,0xe8e4d7,0xd7b194,0xd8e1e3,0xddd4ce,0xc8c7b9]
  function tower(x,z,w,d,h,detail=true){
    const c=pick(walls)
    slab(x,0,z,w,h,d,c,1+Math.floor(r()*2))
    if(x*x+z*z<140000)buildingShadow([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],h)
    if(detail){
      slab(x,h,z,w+.54,.48,d+.54,0xf7f0e1)
      slab(x,h+.48,z,w*.89,.12,d*.89,0xa29d97)
      slab(x,h+.6,z,w*.48,2.37,d*.37,0xd1c8b6)
      slab(x+w*.29,h+.6,z-d*.25,1.4,1.48,1.5,0x999a92)
      if(h>=26)for(let i=1;i<h/9;i++)slab(x,i*9,z,w+.39,.31,d+.39,0xf1e8d4)
      if(h>13)for(const s of [-1,1])slab(x+s*w*.405,0,z,.55,h,d+.42,0xe6d0aa)
    }
    solid(x,z,w*.5+.28,d*.5+.28,h+(detail?3:0))
  }
  function skyline(){
    for(let i=0;i<240;i++){
      const a=i*2.39996,d=465+r()*275
      tower(Math.cos(a)*d,Math.sin(a)*d,14+r()*28,16+r()*27,18+r()**2*132,false)
    }
  }
  function city(){
    flat(0,-.01,0,1800,1800,0x93aa80,16)
    flat(80,.008,0,48,1800,0xb5b9a1,14)
    water(80,0,43,1650,.04)
    const avenues=[-400,-320,-240,-160,-80,-18,24,136,214,292,370]
    const streets=[-400,-320,-240,-160,-80,-21,21,80,160,240,320,400]
    for(const x of avenues)road([[x,-420],[x,420]],9)
    for(const z of streets)road([[-430,z],[430,z]],10,1)
    for(const x of [-18,24,136])for(const z of [-80,-21,21,80]){
      for(const s of [-1,1])for(let k=-3;k<=3;k++){
        flat(x+s*6.75,.13,z+k*1.25,2.5,.55,0xf4edd7)
        flat(x+k*1.15,.13,z+s*7,.51,2.5,0xf4edd7)
      }
    }
    for(let i=1;i<avenues.length;i++)for(let j=1;j<streets.length;j++){
      const [l,b]=[avenues[i-1],streets[j-1]],w=avenues[i]-l,d=streets[j]-b
      const X=l+w*.5,Z=b+d*.5
      const near=Math.hypot(X,Z)<185
      if(X===80){
        for(const side of [-1,1]){
          const x=X+side*39
          if(Math.abs(Z)>35) tower(x,Z,12,Math.min(d-20,28),7+r()*19,near)
          for(let k=0;k<5;k++)tree(X+side*26,b+9+k*(d-18)/5,4+r()*4)
        }
        continue
      }
      if(Math.abs(X)<10&&Math.abs(Z)<10){
        for(let k=0;k<10;k++)tree(13,2.9*k-14,5+r()*3)
        continue
      }
      const park=r()<.11||Math.abs(X)<10&&Z>0&&Z<60
      flat(X,.016,Z,w-14,d-15,park?0x79a36c:0xb9bdac,13)
      if(park){
        for(let k=0;k<(near?16:6);k++)tree(X+(r()-.5)*(w-20),Z+(r()-.5)*(d-20),4+r()*6)
        tube(X,.022,Z,9,9,.12,0x76b2bf,12)
        continue
      }
      const W=w>53?2:1,D=d>52?2:1
      for(let a=0;a<W;a++)for(let b2=0;b2<D;b2++){
        const x=l+7+(w-14)*(a+.5)/W,z=b+7+(d-14)*(b2+.5)/D
        const h=Math.abs(x)<76&&Math.abs(z)<76?8+r()*14:9+r()**1.8*68
        tower(x,z,(w-17)/W*(.53+r()*.33),(d-18)/D*(.54+r()*.34),h,near)
      }
      if(near)for(let k=0;k<5;k++)tree(l+8,b+9+k*(d-18)/5,3.5+r()*3)
    }
    // Truss bridges and a lit pedestrian promenade.
    for(const z of [-80,-21,21,80])for(const s of [-1,1]){
      for(let i=-7;i<=7;i++){
        slab(80+3.4*i,.16,z+5.2*s,.18,1.1,.18,0x345571)
        if(i%2===0)slab(80+3.4*i,0,z+5.42*s,.6,.58,.63,0xa88b77)
      }
      slab(80,1.21,z+s*5.2,48,.12,.14,0xefe6d2)
    }
    for(let z=-82;z<85;z+=11){
      tube(18,.12,z,.089,.081,4.5,0x40505c,6)
      slab(18.45,4.59,z,1.13,.14,.42,0xffefbd)
    }
    skyline()
  }
  function roofDetails(f,h){
    // A conservative inscribed circle keeps lift huts and vents inside
    // concave buildings as well as narrow wings of a larger footprint.
    const {a,c,s,w,depth,p}=f
    const size=clamp(Math.min(w*.065,depth*.16),2.3,5.4)
    for(const u of [.36,.72]){
      const x=w*u,z=Math.min(depth*.39,size*1.64)
      if(!clearOf(p,x,z,size*1.24,'inside'))continue
      const rise=size*.39
      geo.frame(a,c,s,()=>{
        slab(x,h,z,size*1.85,.12,size*1.38,0x808485)
        slab(x-size*.27,h+.12,z,size*1.05,rise,size,0xd7d5c7)
        slab(x-size*.27,h+rise+.12,z,size*1.17,.16,size*1.12,0xeceadb)
        for(const j of [-1,1]){
          tube(x+size*.57,h+.12,z+j*size*.29,size*.242,size*.242,.67,0xc6c6b9)
          tube(x+size*.57,h+.79,z+j*size*.29,size*.17,size*.17,.08,0x676c70)
        }
      })
      const [X,Z]=f.at(x,z)
      solid(X,Z,size*1.24,size*1.24,h+rise+.28)
      if(w<57)break
    }
  }
  function campus(points,f,h){
    const {a,c,s,w,depth,at,p}=f
    // A school tag may mark a single wing or a whole campus. Only lay
    // out a stylised ground where the site actually has enough room.
    const d=Math.min(depth*.8,w*.51)
    if(w<89||d<35||h<7)return false
    for(let j=0;j<=8;j++)for(let i=0;i<=14;i++)
      if(!clearOf(p,w*(.02+.96*i/14),d*(.03+.97*j/8),0,'inside'))return false
    patch(points,.031,0x94b66c,12)
    const xs=points.map(q=>q[0]),zs=points.map(q=>q[1])
    const x0=Math.min(...xs),z0=Math.min(...zs),x1=Math.max(...xs),z1=Math.max(...zs)
    solid((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,1.3,points)
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],[X,Z]=points[(i+1)%points.length]
      const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/7))
      ribbon(x,z,X,Z,.72,.34,0x916450)
      for(let j=0;j<n;j++)slab(x+(X-x)*j/n,.03,z+(Z-z)*j/n,.42,1.18,.42,0xefe3c8)
    }
    function wing(x,z,W,D,H){
      const rect=[at(x-W/2,z-D/2),at(x+W/2,z-D/2),at(x+W/2,z+D/2),at(x-W/2,z+D/2)]
      const [X,Z]=at(x,z)
      solid(X,Z,Math.abs(c)*W/2+Math.abs(s)*D/2+.44,Math.abs(c)*D/2+Math.abs(s)*W/2+.44,H+(W>18?1.6:.4),rect)
      buildingShadow(rect,H)
      const levels=Math.max(2,Math.round(H/3.2))
      slab(x,0,z,W,H,D,0xf3e5ca,2)
      slab(x,H,z,W+.76,.26,D+.76,0xeceacf)
      slab(x,H+.26,z,W-.59,.14,D-.59,0xa7aba7)
      if(W>18){
        slab(x+W*.31,H+.4,z,4.6,1.02,D*.4,0xd6d7c7)
        slab(x+W*.31,H+1.42,z,5.1,.17,D*.45,0xede9de)
        for(let i=0;i<7;i++)for(const side of [-1,1]){
          const X=x+(.073*i-.368)*W
          slab(X,H+.39,z+D*.16*side,.067*W,.32,D*.24,0x355571)
        }
      }
      for(let j=1;j<levels;j++)slab(x,H*j/levels-.14,z,W+.45,.36,D+.45,0xb15437)
      for(const side of [-1,1]){
        slab(x+side*(W/2-.81),0,z,1.8,H,D+.5,0xba5637)
        slab(x+side*(W/2-.81),H,z,2.3,.26,D+1,0xede7da)
      }
      slab(x,0,z,W*.166,H,D+.49,0xa4462e)
      slab(x,0,z,W*.104,H-.56,D+.56,0x345764)
      slab(x,3.25,z,W*.24,.38,D+3.46,0xffebc9)
    }
    geo.frame(a,c,s,()=>{
      const left=w*.027,right=w*.599,far=d*.078,near=d*.935
      quad([left,.106,far],[right,.106,far],[right,.106,near],[left,.106,near],
        0x58a05c,1,84,46,5)
      for(const side of [-1,1]){
        const x=(left+right)/2+side*(right-left)*30/84,z=(far+near)/2
        slab(x,2.45,z,.145,.145,6.2,0xfffcdf)
        for(const end of [-1,1])slab(x,.1,z+end*3,.145,2.35,.145,0xfffcdf)
      }
      // Use the same straights and semicircles as the painted track. These
      // animated figures share the pedestrian mesh with the street walkers.
      for(let j=0;j<7;j++){
        const radius=16.5+j%5,half=38+Math.PI*radius
        runners.push({lap(mesh,i,t){
          const dist=(j*13.6+t*(2.84+j*.14))%(half*2)
          const sign=dist<half?1:-1,k=dist%half
          const angle=Math.max(0,k-38)/radius
          const U=42+sign*(Math.min(k,38)-19+Math.sin(angle)*radius)
          const V=23-sign*radius*Math.cos(angle)
          const [x,z]=at(left+(right-left)*U/84,far+(near-far)*V/46)
          const bearing=Math.atan2(s,c)+angle
          mesh.place(i,x,.13+.08*Math.abs(Math.sin(t*7+i)),z,
            Math.atan2(-Math.cos(bearing)*sign,-Math.sin(bearing)*sign),1,null)
        }})
      }
      flat(w*.798,.048,d*.512,w*.363,d*.925,0xdbccb1,8)
      wing(w*.795,d*.226,w*.313,d*.25,h)
      wing(w*.795,d*.805,w*.313,d*.245,h*.76)
      wing(w*.925,d*.515,w*.052,d*.344,h*.54)
      flat(w*.757,.14,d*.517,w*.22,d*.194,0x7da55b,5)
      for(let i=0;i<8;i++)for(const side of [.05,.97]){
        const x=w*(.069+i*.068),z=d*side
        tree(...at(x,z),3.1+1.35*(i%3))
      }
      for(let i=0;i<5;i++)tree(...at(w*(.678+i*.04),d*.52),4.2+1.3*(i%2))
    })
    return true
  }
  function mapped(){
    flat(0,-.015,0,1850,1850,0x99b48a,16)
    const pools=(data.water||[]).map(p=>p.filter(usable))
    for(const p of pools)patch(p,.026,0x59a2b7,12)
    let index=0
    for(const {points,width} of data.roads||[])road(points,width,index++)
    for(const building of data.buildings||[]){
      const p=building.points.filter(usable)
      if(p.length<3||!clearOf(p,0,0,8.5))continue
      const h=clamp(+building.height||11,2,700)
      const xs=p.map(a=>a[0]),zs=p.map(a=>a[1])
      const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
      const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0
      const frame=plotFrame(p)
      if(building.kind==='school'&&frame&&campus(p,frame,h))continue
      solid(x,z,w/2,d/2,h,p)
      if(x*x+z*z<140000)buildingShadow(p,h)
      const color=pick(walls),style=1+Math.floor(r()*2),rows=Math.max(1,Math.round(h/3.15))
      const rise=h-.36
      for(let i=0;i<p.length;i++){
        const [a,b]=p[i],[c,e]=p[(i+1)%p.length]
        const len=Math.hypot(c-a,e-b)
        if(len<.02)continue
        const mul=.59+.36*Math.abs((a-c+(b-e)*.5)/len)
        quad([a,0,b],[c,0,e],[c,rise,e],[a,rise,b],color,mul,Math.max(1,Math.round(len/2.88)),rows,len>2?style:0)
        quad([a,rise,b],[c,rise,e],[c,h,e],[a,h,b],0xf5ead9,mul)
      }
      patch(p,h,pick([0xaaa9a8,0xd0beb1,0xc1b698,0xc9b5a1]))
      if(frame&&frame.area>540&&x*x+z*z<105000)roofDetails(frame,h)
    }
    // These are illustrative trees and lamps. Keep them off the source
    // footprints and out of junctions, without inventing extra street geometry.
    const links=routes.flatMap(({w,segments})=>segments.map(s=>({...s,w})))
    const open=(x,z,space=1.26)=>pools.every(p=>clearOf(p,x,z,1))&&
      data.roads.every(s=>clearOf(s.points,x,z,s.width*.5+space,'line'))
    for(const {x,z,dx,dz,w,len} of links){
      if(w<5||groves[0].length>240)continue
      for(let j=7;j<len-4;j+=10)for(const sign of [1,-1]){
        const a=x+j*dx-sign*dz*(w*.5+2.25),b=z+j*dz+sign*dx*(w*.5+2.25)
        const d=Math.hypot(a,b)
        if(d<14||d>195||heightAt(a,b)>0||!open(a,b))continue
        if(r()<.18){
          tube(a,.1,b,.087,.068,5,0x485a5e,6)
          tube(a,5,b,.41,.25,.36,0xffe7a2,6)
          solid(a,b,.35,.35,5.36)
        }else tree(a,b,3.2+r()*4.1)
      }
    }
    // The home footprint is omitted so its former lot can be visible from
    // above. Break up otherwise empty lawns around it with small groves.
    for(let i=0;i<360;i++){
      const a=i*2.39996,dist=18+Math.sqrt(i)*10.4,x=Math.cos(a)*dist,z=Math.sin(a)*dist
      if(!open(x,z,5)||heightAt(x,z)>0)continue
      const h=3.6+3.4*r()
      tree(x,z,h)
      for(const s of [-1,1])tree(x+Math.cos(a+s)*3.1,z+Math.sin(a+s)*3.1,h*(.51+r()*.4))
    }
    skyline()
  }
  function island(x,z,w,d,h){
    const p=[],n=22
    for(let i=0;i<n;i++){
      const a=tau*i/n,l=.81+r()*.25
      const point=(scale,y)=>[x+Math.sin(a)*w*l*scale,y,z+Math.cos(a)*d*l*scale]
      p.push([point(1.09,.026),point(1,.035),point(.89,h*.36),point(.75,h)])
    }
    for(let i=0;i<n;i++){
      const a=p[i],b=p[(i+1)%n]
      for(let j=0;j<3;j++){
        const c=alpine?[0xb4dce3,0x97a8ae,0x607685][j]:[0x9ce1d8,0xffde99,0xc38c63][j]
        quad(a[j],a[j+1],b[j+1],b[j],c,.88+r()*.28)
      }
    }
    patch(p.map(a=>[a[3][0],a[3][2]]),h,alpine?0xe3eef5:0x91af54)
    solid(x,z,w,d,h)
  }
  function cottage(x,y,z,w){
    const h=w*.53,d=w*.58,roof=alpine?0xedf8fd:pick([0xd0633b,0xeb8543,0x248590])
    const c=alpine?pick([0xaa6744,0x7e5545,0x9b5640]):pick([0xffeee0,0xffd48c,0xffedcc])
    slab(x,y,z,w,h,d*2,c,alpine?3:1)
    for(const s of [-1,1]){
      tri([x-w/2,y+h,z+s*d],[x+w/2,y+h,z+s*d],[x,y+h*1.6,z+s*d],c)
      const X=x+s*w*.607
      quad([X,y+h*.94,z-d-.7],[X,y+h*.94,z+d+.7],[x,y+h*1.65,z+d+.7],[x,y+h*1.65,z-d-.7],roof,s>0?.74:1.04)
      slab(X,y+h*.90,z,.135,h*.045,d*2+1.41,0x614e49)
    }
    slab(x+w*.27,y+h,z-d*.45,.64,h*.73,.7,0x824739)
    solid(x,z,w*.65,d+.7,y+h*1.73)
  }
  function lake(){
    water(0,0,2100,2100,0)
    const main=coastal?[62,2,28,32,6]:[71,32,55,55,5]
    island(...main)
    const [x,z,w,d,y]=main
    if(coastal){
      for(let i=0;i<5;i++)tube(x,y+i*3.7,z,4-i*.39,4-(i+1)*.39,3.71,i%2?0xef5844:0xfff5d8,16)
      tube(x,y+18.5,z,3.12,3.12,.68,0x33394d,16)
      tube(x,y+19.18,z,2.04,2.04,2.94,0xffdc74,12)
      for(let i=0;i<8;i++)slab(x+2.01*Math.sin(i*tau/8),y+19,z+2.01*Math.cos(i*tau/8),.16,3.2,.16,0x354051)
      tube(x,y+22.13,z,2.68,0,1.9,0xb53933,12)
      tube(x,y+24,z,.09,.09,2.38,0x374c51,6)
      solid(x,z,4,4,y+26.5)
      cottage(x-7,y,z+10,7)
      for(let i=0;i<9;i++)tree(x+(r()-.5)*24,z+(r()-.5)*30,4+r()*4,y)
    }else{
      cottage(x-14,y,z-21,10);cottage(x-4,y,z-9,8)
      for(let i=0;i<46;i++)tree(x+(r()-.5)*48,z+(r()-.5)*50,5+r()*10,y)
    }
    // A jetty and small stone beach, close enough for parallax from the bay window.
    slab(x-w*.83,.82,z-5,w*.62,.41,2.4,0x9c7253)
    for(let i=0;i<9;i++)for(const s of [-1,1])
      tube(x-w*1.13+w*.067*i,-.22,z-5+s*1.18,.16,.16,2.25,0x78614e,6)
    solid(x-w*.83,z-5,w*.32,1.5,2.1)
    for(let i=0;i<26;i++){
      const a=r()*tau,l=.84+r()*.20
      const X=x+w*l*Math.cos(a),Z=z+d*l*Math.sin(a)
      pebble(X,.83,Z,2.86,1.37+r()*2.3,2.21,alpine?0x7a919d:0xb89b7f)
      solid(X,Z,3,3,4.55)
    }
    for(let i=0;i<22;i++){
      const a=i*2.4+.13,dist=127+Math.floor(i/7)*111+r()*47
      const X=Math.cos(a)*dist,Z=Math.sin(a)*dist,W=30+r()*51,D=29+r()*47,H=2+r()*10
      island(X,Z,W,D,H)
      if(i%4===0||alpine&&i%3===0){
        for(let j=0;j<5;j++)cottage(X+(j-2)*W*.22,H,Z+Math.sin(j)*D*.23,7+r()*4)
      }else{
        const height=(alpine?125:51)*(.3+r()*.7)
        for(let j=0;j<4;j++){
          const dx=j===0?0:(r()-.5)*.86,dz=j===0?0:(r()-.5)*.86
          const mountain=Math.max(6,height*(1-Math.hypot(dx,dz)*1.25))
          const hue=alpine?0x8097a6:0x4a906a
          const rock=alpine?0xdaebf4:0x85ab58
          const cx=X+dx*W,cz=Z+dz*D,R=Math.min(W,D)*.46
          tube(cx,H,cz,R,R*.4,mountain*.71,hue,8)
          tube(cx,H+mountain*.71,cz,R*.4,0,mountain*.29,rock,8)
          solid(cx,cz,R,R,H+mountain)
        }
      }
      for(let j=0;j<(alpine?43:12);j++){
        const angle=r()*tau
        tree(X+.53*W*Math.cos(angle),Z+.53*D*Math.sin(angle),4+r()*(alpine?10:4),H)
      }
    }
    const boat=batch()
    boat.slab(0,0,0,1.41,.63,5.5,0x734832)
    boat.slab(0,.6,0,1.53,.18,5.73,0xfff1da)
    boat.tube(0,.69,0,.069,.059,6.56,0x64544a,6)
    boat.tri([0,7.18,0],[0,1.12,0],[.38,1.12,2.64],0xfff2de)
    boat.tri([.21,6.65,-.14],[.08,1,-.14],[.48,1,-2.92],coastal?0xe8563e:0x9d3a2d)
    const boats=instances(boat,Array.from({length:6},()=>[0,0,0]),'湖上帆船',true)
    const navigate=sailboats(boats.place,heightAt,alpine)
    ticks.push((t,dt,f,field)=>{
      navigate(t,dt,f,field)
      boats.update()
    })
  }
  if(real)mapped()
  else if(coastal||alpine)lake()
  else city()
  ridge(420,alpine?293:coastal?74:132,alpine)
  ridge(701,alpine?394:188,alpine)
  plant()
  traffic()
  const block=new T.Mesh(geo.geometry(),mat);block.name='街道与风景';group.add(block)
  return {group,heightAt,shadows,waterAt:(x,z)=>(coastal||alpine)&&heightAt(x,z)===0,
    tick(t,dt,f,field){for(const update of ticks)update(t,dt,f,field)}}
}
