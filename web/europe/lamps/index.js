// Measured positions, approximate heights and light levels. MHMP has no
// fixture type for electric posts. Retain their light-field contribution,
// but use no generic substitute geometry in streets where it is unknown.
import * as T from 'three'
import gas from './gas.json'
import route from './route.json'
import electric from './electric.bin'
import heraldry from './shield.webp'
import woman from './caryatid.webp'
import {candelabrum} from './candelabrum.js'
import {lantern,pole,bracket,twins,restriction,matrix,place} from './lamp.js'
import {wash} from './wash.js'
import {globes,globeHeights} from './globes.js'
import {electric as arcade} from '../prague/mostecka/posts.js'
import {squareLights} from '../prague/cupola/trinity.js'
import {junctionLights} from '../prague/mala/junction.js'
import {streetLanterns} from '../prague/mala/tomasska.js'
import {hotelLamp} from '../prague/mala/schnell.js'
import {quaySeat} from '../prague/gates.js'

function halo(locations){
  const pos=[],opt=[]
  for(const [x,y,z,type,reach] of locations){
    pos.push(x,y,z);opt.push(type,reach)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('illumination',new T.Float32BufferAttribute(opt,2))
  const night={value:0},pixels={value:690}
  const m=new T.ShaderMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{night,pixels},
    vertexShader:`
      attribute vec2 illumination;
      uniform float pixels;
      varying float led,visible;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xyz-=normalize(p.xyz)*.257;
        gl_Position=projectionMatrix*p;
        led=illumination.x;
        float scale=pixels*.5*projectionMatrix[1][1]/max(.1,-p.z);
        gl_PointSize=clamp(scale*(led>.5?3.25:led>.1?2.57:3.71),2.74,108.);
        visible=(1.-smoothstep(345.,1220.,-p.z))*mix(smoothstep(.1,4.7,-p.z),smoothstep(62.,136.,-p.z),led);
        if(led>.1&&led<.5)visible*=.493*(1.-smoothstep(62.,136.,-p.z));
      }`,
    fragmentShader:`
      uniform float night;
      varying float led,visible;
      void main(){
        vec2 g=gl_PointCoord*2.-1.;
        float r=dot(g,g);
        float haze=exp(-r*5.)*.068+exp(-r*40.)*.36;
        float flame=exp(-r*235.)*1.77;
        vec3 colour=mix(vec3(1.,.52,.133),vec3(.994,.679,.396),led);
        gl_FragColor=vec4(colour,night*visible*(haze+flame));
      }`})
  const mesh=new T.Points(g,m)
  const v=new T.Vector4()
  mesh.name='布拉格 · 灯晕'
  mesh.onBeforeRender=renderer=>{pixels.value=renderer.getCurrentViewport(v).w}
  return {mesh,night}
}

export async function streetLamps(prague){
  const group=new T.Group(),loader=new T.TextureLoader()
  group.name='布拉格 · 街灯'
  const [coat,statue]=await Promise.all([heraldry,woman].map(async src=>{
    const m=await loader.loadAsync(src)
    m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
    return m
  }))
  const props={side:T.DoubleSide,vertexColors:true}
  const mats={
    stone:new T.MeshStandardMaterial({...props,roughness:.84}),
    metal:new T.MeshStandardMaterial({...props,metalness:.42,roughness:.528}),
    glass:new T.MeshStandardMaterial({...props,transparent:true,opacity:.48,depthWrite:false,
      emissive:0xffc17e,emissiveIntensity:.04,color:0xe4ddd2,roughness:.28}),
    wick:new T.MeshBasicMaterial(props),
    arms:new T.MeshLambertMaterial({...props,map:coat}),
    women:new T.MeshLambertMaterial({...props,map:statue})
  }
  const streets=[],restored=[],lanterns=[],posts=[],double=[],signs=[],supports=[],big=[],near=[],bases=[],survey=[]
  const assemblies=new T.Group(),cycles=[]
  const inDistrict=(x,z)=>prague.sites.some(([l,n,r,d])=>x>l-.9&&x<r+.9&&z>n-.9&&z<d+.9)
  let original=false,pragueOnly=false,extraStations=0
  const register=(list,m)=>{
    m.pragueOnly=pragueOnly
    list.push(m)
  }
  const emit=(x,y,z)=>{
    register(lanterns,matrix(x,y,z))
    const sources=pragueOnly?restored:streets
    sources.push([x,y+.419,z,0,11.43])
  }
  const offsets=[]
  const eight=candelabrum(mats,offsets)
  const radiance=[]
  // The city-wide electric file stores decimetres. Substitute glass
  // centres of the eight documented electric lamps for wall anchors.
  const exact=new Map(),key=(x,z)=>Math.round(x*10)*32768+Math.round(z*10)
  const centres=prague.group.userData.lampCentres
  const start=centres.length-3*arcade.length
  arcade.forEach(([,x,z],j)=>exact.set(key(x,z),centres.slice(start+3*j,start+3*j+3)))
  for(const [x,z,h,ox=x,oz=z] of [...globeHeights,...junctionLights,...streetLanterns,hotelLamp])exact.set(key(ox,oz),[x,prague.walk(x,z)+h,z])
  // Same two electric fixtures as V133/V149, at the sampled head
  // centres. The decimetre-keyed source still has its survey positions.
  for(const [x,z,h,id]of squareLights){
    const [u,v]=id===100695?[-647.8,-169.]:[-647.3,-212.7]
    exact.set(key(u,v),[x,prague.walk(x,z)+h-1.378,z])
  }
  // Collect the second group against the original, ungraded terrain.
  // No await while the spatial index is switched.
  function collect(restore){
    pragueOnly=restore
    for(const [id,x,z,style,nx,nz,length] of gas){
      if(restore!==inDistrict(x,z))continue
      const height=prague.walk(x,z)
      if(!Number.isFinite(height))throw Error('Unknown pavement for lamp '+id)
      if(id===180337||id===180338){
        // The detailed twin lanterns stand on the measured west square.
        radiance.push([x,height+3.74,z,0,12.06])
        continue
      }else if(style===8){
        register(big,matrix(x,height,z))
        bases.push([x,z,1.08,restore])
        offsets.forEach(([u,y,v])=>emit(u+x,height+y,z+v))
      }else if(style===3){
        if(!Number.isFinite(nx))throw Error('Missing gas lamp orientation '+id)
        const angle=nx
        // Q30, V133 and V149 show paired burners. The typical
        // height correction on the west walk is 24 cm. Q1 also shows
        // the upper left burner of 180342 at the edge of the frame.
        // V132: both burners are visible on 180336, 180355, 180356
        // and 180358. 180357 overlaps the nearer lamp at the island.
        const rise=id===180343?.32:id>=180339&&id<=180342||id===180336?.24:
          id>=180355&&id<=180358?.244:id>=180350&&id<=180354?.134:0
        register(double,matrix(x,height,z,-angle,1,1+rise/3.731))
        if(id===180328)register(signs,matrix(x,height,z,.092))
        bases.push([x,z,.422,restore])
        for(const l of [-.627,.627]){
          emit(x+l*Math.cos(angle),height+3.731+rise,z+l*Math.sin(angle))
        }
      }else if(style===1){
        const y=height+3.217
        register(supports,matrix(x,y,z,-Math.atan2(nz,nx),length))
        emit(x+nx*length,y,z+nz*length)
      }else{
        const seat=quaySeat(id,x)
        const [u,top,v]=seat||[x,height,z],h=seat?2.258:3.31
        register(posts,matrix(u,top,v,0,1,h/3.31))
        emit(u,top+h,v)
        bases.push([u,v,.438,restore])
      }
      if(restore)extraStations++
      else survey.push(id)
    }
    const e=new DataView(electric.buffer,electric.byteOffset,electric.byteLength)
    for(let i=0;i<electric.byteLength;i+=4){
      const x=.1*e.getInt16(i,true),z=.1*e.getInt16(i+2,true)
      if(restore!==inDistrict(x,z))continue
      const y=prague.walk(x,z)
      if(!Number.isFinite(y)||y<.5)continue
      const sources=restore?restored:streets
      const place=exact.get(key(x,z))
      sources.push([...(place||[x,y+5.238,z]),1,place?10.61:13.54])
    }
  }
  collect(false)
  prague.setOriginal(true)
  try{collect(true)}finally{prague.setOriginal(false)}
  place(lantern(mats),assemblies,lanterns,near)
  place(pole(mats),assemblies,posts,near)
  place(bracket(mats),assemblies,supports,near)
  place(twins(mats),assemblies,double,near)
  place(restriction(mats),assemblies,signs,near)
  place(eight,assemblies,big,near)
  // Do not double the actual lights on the bridge and on Mostecká.
  // Those two modules use their own glass. Only carry the pool onto the deck.
  radiance.push(...streets)
  for(let i=0;i<start;i+=3)radiance.push([centres[i],centres[i+1],centres[i+2],0,10.1])
  for(const {x,y,z}of prague.lamps)radiance.push([x,y+2.36,z,0,10.55])
  const garden=[]
  const opal=await globes(prague,assemblies,mats.metal,bases,garden)
  const {mesh:glow,night}=halo(streets.concat(garden))
  const second=halo(restored)
  group.add(assemblies,glow,second.mesh)
  const lightField=wash(prague,radiance,restored)
  group.userData={southPairs:gas.filter(([id,,,type])=>type===3&&id<=180335).length,pairedPoles:double.length,stations:survey.length,heads:streets.filter(v=>!v[3]).length,globes:garden.length,globePoles:opal.count,
    mosteckaPoles:route.length,mosteckaGas:start/3,mosteckaElectric:arcade.length,
    electric:streets.filter(v=>v[3]).length,restored:extraStations,restoredElectric:restored.filter(v=>v[3]).length}
  function setOriginal(value){
    if(original===value)return
    original=value
    lightField.setOriginal(value)
  }
  for(const entry of near){
    let batch=cycles.find(x=>x.poses===entry.poses)
    if(!batch){
      batch={poses:entry.poses,pieces:[]}
      cycles.push(batch)
    }
    batch.pieces.push(entry.mesh)
  }
  function update(n,camera){
    opal.update(n,camera)
    night.value=n
    glow.visible=n>.002
    second.night.value=n
    second.mesh.visible=original&&glow.visible
    const power=T.MathUtils.smoothstep(n,.012,.46)
    mats.wick.color.setRGB(.172+power*3.914,.15+power*3.275,.114+power*1.867)
    mats.glass.emissiveIntensity=.038+3.823*T.MathUtils.smoothstep(n,.21,1.)
    mats.glass.opacity=.42+.352*n
    mats.metal.emissive.setRGB(.007*n,.0045*n,.002*n)
    const p=camera.position
    // The south wall of 556/29 was calibrated on these gas lanterns.
    // Use the visible instances, including the dark glass housings,
    // in the sun map only while this dated exposure is in use.
    const august=camera.userData?.plateLight?.x===2
    for(const {poses,pieces} of cycles){
      let i=0
      const limit=poses===big?260:177
      for(const m of poses){
        if(!original&&m.pragueOnly)continue
        const e=m.elements
        if((e[12]-p.x)**2+(e[13]-p.y)**2+(e[14]-p.z)**2>limit*limit)continue
        for(const mesh of pieces)mesh.setMatrixAt(i,m)
        i++
      }
      for(const mesh of pieces){
        mesh.count=i;mesh.visible=i!==0
        mesh.castShadow=august&&(poses===lanterns||poses===double||poses===signs)
        if(i)mesh.instanceMatrix.needsUpdate=true
      }
    }
  }
  function obstacle(x,z){
    for(let i=0;i<bases.length;i++){
      const [a,b,r,local]=bases[i]
      if(local&&!original)continue
      if(Math.abs(x-a)<r&&Math.abs(z-b)<r&&(x-a)**2+(z-b)**2<r*r)return true
    }
    return false
  }
  return {group,update,obstacle,setOriginal,field:lightField.map}
}
