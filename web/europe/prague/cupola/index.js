import * as T from 'three'
import {lanes} from './lanes.js'
import {square} from './road.js'
import {paving} from './paving.js'
import {interiorShade} from './daylight.js'
import surface from './panels.webp'
import clay from './tiles.webp'
import {trimSouthAttic} from '../svSouth/index.js'
import {belowRoof,nave} from './nave.js'
import {layers,centre,tower} from './moulding.js'
import tourProbe from './tour-glass.webp'
import {curbside} from './clockStreet.js'
import {pointers} from './pointers.js'
import {belfry} from './belfry.js'
import {drum} from './drum.js'
import {roof} from './cap.js'
import {choir} from './choir.js'
import {turret} from './turret.js'
import {lantern} from './lantern.js'

const IDs=['76469','77005']
// Keep the west front. Replace the surveyed roof and cut both crowns
// at the measured masonry returns. Split crossing triangles and keep
// their original texture coordinates below the cut.
function crop(meshes,header){
  const ids=IDs.map(k=>header.features.findIndex(f=>f[0]===k))
  if(ids.some(v=>v<0))throw Error('Missing St Nicholas building')
  const retired=[0,0],splits=[]
  const wall=meshes.wall0
  wall.superseded??=new Uint8Array(wall.owners.length)
  wall.retired??=new Uint8Array(wall.owners.length)
  for(let j=0;j<wall.owners.length;j++){
    if(wall.owners[j]!==ids[1])continue
    const [a,b,c]=[0,1,2].map(i=>wall.indices[j*3+i]*3)
    const x=(wall.position[a]+wall.position[b]+wall.position[c])/3
    const z=(wall.position[a+2]+wall.position[b+2]+wall.position[c+2])/3
    if(z>-146.33&&x<-556.7)wall.superseded[j]=wall.retired[j]=1
  }
  for(const name of ['wall0','survey0','survey1','survey2','survey3','finials']){
    const m=meshes[name]
    if(!m?.owners)continue
    const {position:p,indices,owners,geometry}=m
    const tex=geometry.getAttribute('uv')
    const extra=[[],[]],uv=[[],[]]
    for(let j=0;j<owners.length;j++){
      if(!ids.includes(owners[j]))continue
      const i=j*3,a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
      const h=Math.max(p[a+1],p[b+1],p[c+1])
      if(name==='wall0'){
        if(owners[j]!==ids[0]||Math.max(p[a],p[b],p[c])<-559.86||
          Math.min(p[a+2],p[b+2],p[c+2])>-154.78||Math.max(p[a+2],p[b+2],p[c+2])<-181.38)continue
      }else if(h<20.526)continue
      const x=(p[a]+p[b]+p[c])/3,z=(p[a+2]+p[b+2]+p[c+2])/3
      const dc=Math.hypot(x-centre[0],z-centre[1])
      const dt=Math.hypot(x-tower[0],z-tower[1])
      const localX=x-tower[0],localZ=z-tower[1]
      const body=dt<7.655&&Math.abs(localX)<6.628&&Math.abs(localZ)<6.819
      const k=dc<11.82?0:body||dt<7.4&&h>39.76?1:-1
      const cut=name==='wall0'?20.526:k===0?46.37:k===1?(localZ>=-1.648||localX>1.811?18.522:29.08):Infinity
      const eastEnd=name!=='wall0'&&h>20.526&&Math.max(p[a],p[b],p[c])> -562.701&&
        Math.min(p[a],p[b],p[c])< -556.96&&Math.min(p[a+2],p[b+2],p[c+2])< -154.572&&
        Math.max(p[a+2],p[b+2],p[c+2])> -181.41
      const useRoof=eastEnd||h>39.27&&x> -627.9&&x< -557.5&&z> -187&&z< -144
      if(h<=cut&&!useRoof)continue
      const take=t=>[p[t],p[t+1],p[t+2],tex?.getX(t/3)??0,tex?.getY(t/3)??0]
      let poly=[]
      if(h<=cut)poly=[take(a),take(b),take(c)]
      else if(Math.min(p[a+1],p[b+1],p[c+1])<cut){
        for(const [l,r] of [[a,b],[b,c],[c,a]]){
          const s=p[l+1]-cut,t=p[r+1]-cut
          if(s<=0)poly.push(take(l))
          if(s*t<0){
            const one=take(l),two=take(r)
            poly.push(one.map((v,d)=>v+(two[d]-v)*s/(s-t)))
          }
        }
      }
      let remainder=useRoof&&poly.length>=3?belowRoof(poly):null
      // The old church and belfry have a shared eave in IPR. Remove
      // the pieces left by a cross-boundary cut on either side of it.
      if(useRoof&&z>-152&&(owners[j]===ids[1]||remainder||h>cut)){
        if(remainder)remainder=remainder.flatMap(piece=>trimSouthAttic(piece)??[piece])
        else if(poly.length>=3)remainder=trimSouthAttic(poly)
      }
      if(h<=cut&&!remainder)continue
      m.superseded??=new Uint8Array(owners.length)
      m.retired??=new Uint8Array(owners.length)
      m.superseded[j]=m.retired[j]=1
      const owner=ids.indexOf(owners[j])
      retired[owner]++
      for(const polygon of remainder??[poly])for(let b=1;b<polygon.length-1;b++){
        const tri=[polygon[0],polygon[b],polygon[b+1]]
        const [p,q,r]=tri.map(v=>new T.Vector3().fromArray(v.map(Math.fround)))
        if(q.sub(p).cross(r.sub(p)).lengthSq()<1.e-16)continue
        for(const v of tri){
          extra[owner].push(v[0],v[1],v[2]);uv[owner].push(v[3],v[4])
        }
      }
    }
    for(let k=0;k<2;k++){
      if(!extra[k].length)continue
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(extra[k],3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv[k],2))
      g.setIndex(Array.from({length:extra[k].length/3},(_,i)=>i))
      g.computeVertexNormals()
      splits.push({g,key:name,id:ids[k]})
    }
  }
  return {ids,retired,splits}
}
function combine(parts){
  const n=parts.reduce((s,b)=>s+b.g.attributes.position.count,0)
  const t=parts.reduce((s,b)=>s+b.g.index.count,0)
  const position=new Float32Array(n*3),indices=new Uint32Array(t),owners=new Uint16Array(t/3)
  let v=0,j=0
  for(const {g,id} of parts){
    position.set(g.attributes.position.array,v*3)
    owners.fill(id,j/3,(j+g.index.count)/3)
    for(const i of g.index.array)indices[j++]=v+i
    v+=g.attributes.position.count
  }
  const geometry=new T.BufferGeometry()
  geometry.userData.attachment=true
  geometry.setIndex(new T.BufferAttribute(indices,1))
  const box=new T.Box3().setFromArray(position)
  const size=.48,x=box.min.x-size,z=box.min.z-size
  const cols=Math.ceil((box.max.x-x)/size)+1,rows=Math.ceil((box.max.z-z)/size)+1
  return {position,indices,owners,geometry,cells:{x,z,size,cols,rows}}
}
function finish(name,map,state){
  const photo=name==='photo'||name==='cut'||name==='paving'||name==='tiles'
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,
    vertexColors:true,map:photo?map:null,alphaTest:name==='cut'?.48:0})
  material.name='Malá Strana · '+name
  material.customProgramCacheKey=()=>'st-nicholas-crown-'+name
  material.onBeforeCompile=s=>{
    s.uniforms.crownNight=state.night
    s.uniforms.ridgePhase=state.ridgeLight
    s.uniforms.plateLight=state.plateLight
    // A carved panel and its reflection have opposite winding. Three
    // flips its lighting per fragment, but offsets shadow receivers
    // along the vertex normal. Orient that offset towards the sun on
    // both sides of the paired masonry.
    if(name==='photo'||name==='stone'||name==='copper'){
      const bias=T.ShaderChunk.shadowmap_vertex.replace('vec4 shadowWorldPosition;',`
        vec4 shadowWorldPosition;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
          if((directionalShadowMatrix[0]*vec4(shadowWorldNormal,0.)).z>0.)
            shadowWorldNormal=-shadowWorldNormal;
        #endif`)
      s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>',bias)
    }
    if(name==='paving'){
      s.vertexShader='attribute float laneGlow; varying float vLaneGlow;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vLaneGlow=laneGlow;')
      s.fragmentShader='varying float vLaneGlow;\n'+s.fragmentShader
    }
    s.vertexShader='varying float crownY;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n crownY=position.y;')
    s.fragmentShader='varying float crownY; uniform float crownNight; uniform vec3 ridgePhase; uniform vec4 plateLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      ${name==='tiles'?'outgoingLight*=1.39;':''}
      float exposure=1.-.49*smoothstep(61.65,65.35,crownY);
      float detail=clamp(.37+.63*abs(inverseTransformDirection(normal,viewMatrix).y),.31,1.);
      // MSAA can interpolate just outside thin copper triangles.
      // A negative channel would make sqrt and the HDR neighbours NaN.
      vec3 impression=max(vec3(0.),diffuseColor.rgb);
      float visibility=1.-.24*detail;
      vec3 daylight=outgoingLight*${photo?'.48':'.68'}+impression*${photo?'.506':'.295'};
      // The copper and clay charts were shot in shade. Recover the
      // response to sunlight separately from the existing soft fill.
      // For long-lens daylight views use the actual shadow term. A
      // small, grazing contribution at sunset must not be washed out by
      // a second full-strength copy of the photograph.
      vec3 C=max(vec3(0.),diffuseColor.rgb);
      vec3 direct=max(vec3(0.),reflectedLight.directDiffuse);
      float patina=smoothstep(.04,.36,(C.g-C.r)/(.031+C.g))*smoothstep(.002,.064,C.g);
      float skyOpen=smoothstep(.015,.264,C.g);
      float cloudy=ridgePhase.x,west=ridgePhase.y,may=ridgePhase.z;
      float daylightExposure=cloudy+west+may;
      ${name==='tiles'?`
        vec3 diffuse=cloudy*vec3(2.03,2.34,2.38)+west*vec3(.281,.335,.554)+may*vec3(.958,.971,.861);
        vec3 sunlight=direct*(cloudy*1.64+west*9.38+may*5.94);
        daylight=daylight*(1.-daylightExposure)+C*diffuse+sunlight;
      `:name==='gold'||name==='cut'||name==='paving'?'':`
        daylight*=1.+.167*skyOpen+patina*.429;
        vec3 directTone=vec3(1.048,1.,.943);
        vec3 skyTone=vec3(1.,1.029,1.092);
        vec3 metal=mix(vec3(1.),vec3(1.74,1.378,1.179),patina);
        vec3 light=direct*directTone*(1.29*cloudy+1.79*west+2.08*may);
        light+=C*skyTone*(1.762*cloudy+.652*west+1.25*may);
        vec3 stone=vec3(1.)+cloudy*vec3(.062,-.018,-.19)+west*vec3(.189,.117,.021)+may*vec3(.19,.018,-.196);
        vec3 verdigris=vec3(1.)+cloudy*vec3(.181,.185,.162)+west*vec3(.24,.104,.096)+may*vec3(.07,.044,.008);
        daylight=daylight*(1.-daylightExposure)+light*metal*mix(stone,verdigris,smoothstep(58.5,60.5,crownY));
      `}
      if(plateLight.y>0.){
        float k=plateLight.x;
        vec3 normalCity=inverseTransformDirection(normal,viewMatrix);
        float high=smoothstep(59.,68.,crownY);
        float openSky=k==1.?.852:k==2.?.495:k==4.?.407:k==5.?1.462:k==6.?.695:1.;
        vec3 skyEnergy=vec3(openSky),beam=vec3(1.77,1.645,1.587);
        if(k==1.){
          float facing=max(0.,normalCity.x);
          skyEnergy*=vec3(1.113,.929,.779);
          beam=vec3(1.893,1.781,1.618)+.118*facing;
        }else if(k==2.){
          skyEnergy*=vec3(.763,.72,.835);
          beam=vec3(2.15,2.126,2.227);
          // The lower courses are a darker, ferruginous stone below the
          // recessed render. Both the lamp shades and the open door in
          // V72 fall below this bedding joint.
          float base=1.-smoothstep(18.52,18.64,crownY);
          skyEnergy*=mix(vec3(1.),vec3(.348,.283,.203),base);
          beam*=mix(vec3(1.),vec3(.314,.244,.197),base);
        }else if(k==4.){
          skyEnergy*=vec3(.889,1.,1.169);
          beam*=1.19;
        }else if(k==6.){
          beam=vec3(2.163,1.953,1.265);
        }else if(k==8.){
          skyEnergy=vec3(.775,.726,.686)+patina*vec3(1.39,1.22,1.205);
          beam=vec3(1.59,1.412,1.283);
        }
        vec3 litStone=C*skyEnergy+direct*beam;
        vec3 litCopper=(C*(.733*skyEnergy)+direct*beam*.849)*vec3(1.02,1.057,1.016);
        vec3 metalTone=mix(litStone,litCopper,high);
        ${name==='gold'?'metalTone*=1.365;':''}
        daylight=mix(daylight,metalTone,plateLight.y);
      }
      vec3 warm=vec3(1.,.51,.159)*exposure*visibility;
      vec3 flood=(impression+.091*sqrt(impression))*warm*${name==='gold'||name==='cut'?'2.62':'1.68'};
      vec3 lit=outgoingLight*.55+flood;
      ${name==='paving'?'if(vLaneGlow>0.)lit=.531*outgoingLight+vec3(.287,.157,.057)*vLaneGlow*impression;':''}
      outgoingLight=mix(daylight,lit,crownNight);
      #include <opaque_fragment>
    `)
  }
  return material
}

export function crownParts(ids=IDs){
  const parts=[]
  const m=layers(),b=layers()
  nave(m)
  drum(m)
  roof(m)
  lantern(m)
  turret(m)
  choir(m)
  belfry(b)
  for(const [i,scope] of [m,b].entries()){
    for(const [key,layer] of Object.entries(scope)){
      const g=layer.finish()
      if(g)parts.push({g,id:ids[i],key})
    }
  }
  return parts
}

export function cupola(meshes,header){
  const {ids,retired,splits}=crop(meshes,header)
  const parts=[...splits,...crownParts(ids)]
  const group=new T.Group()
  group.name='Malá Strana · sv. Mikuláš · kupole a zvonice'
  const survey=combine(parts)
  const hands=pointers(group)
  let dated,fine,coarse
  function update(camera){
    const ref=camera?.userData?.calendar
    hands(ref)
    dated?.(ref)
    if(fine&&camera){
      const {x,y,z}=camera.position
      // Once a small joint projects to a fraction of a pixel keep only
      // the original measured stone chart and the common curb profile.
      const range=(x+563.41)**2+(z+141.56)**2+(y-12.334)**2
      const limit=34*Math.min(4.5,Math.max(1,65/camera.fov))
      fine.visible=range<=limit*limit
      coarse.visible=!fine.visible
    }
  }
  group.userData.daylight=interiorShade(parts,header)
  group.userData.cupola={retired,ids,triangles:survey.indices.length/3,
    splits:splits.length,vertices:survey.position.length/3}
  let map,tiles,probe,releaseSquare,releaseLanes
  async function add(parent,state,walk){
    const loader=new T.TextureLoader()
    const pair=await Promise.all([surface,clay,tourProbe].map(u=>loader.loadAsync(u)))
    map=pair[0];tiles=pair[1];probe=pair[2]
    probe.wrapS=T.RepeatWrapping
    probe.colorSpace=T.SRGBColorSpace
    probe.flipY=false
    tiles.wrapS=tiles.wrapT=T.RepeatWrapping
    tiles.flipY=false
    tiles.colorSpace=T.SRGBColorSpace
    tiles.anisotropy=12
    map.flipY=false
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=12
    const materials={}
    for(const {g,key,id} of parts){
      const inherited=key==='wall0'||key.startsWith('survey')||key==='finials'
      const mat=inherited?parent.getObjectByName('Praha · '+key).material:
        materials[key]??=finish(key,key==='tiles'?tiles:map,state)
      const mesh=new T.Mesh(g,mat)
      mesh.name='Mikuláš · '+header.features[id][0]+' · '+key
      mesh.receiveShadow=mesh.castShadow=true
      group.add(mesh)
    }
    dated=curbside(group,map,walk,probe,state.night)
    const apron=finish("paving",map,state)
    fine=new T.Mesh(paving(walk),apron)
    coarse=new T.Mesh(paving(walk,false),apron)
    fine.name="Mikuláš · masivní dlažba · 556/29"
    coarse.name="Mikuláš · vzdálená dlažba · 556/29"
    fine.receiveShadow=coarse.receiveShadow=true
    fine.visible=false
    group.add(fine,coarse)
    ;[releaseSquare,releaseLanes]=await Promise.all([square(group,state),lanes(group,state)])
    parent.add(group)
  }
  function dispose(){
    map?.dispose()
    tiles?.dispose()
    probe?.dispose()
    releaseSquare?.()
    releaseLanes?.()
    survey.geometry.dispose()
  }
  return {group,survey,add,dispose,update}
}
