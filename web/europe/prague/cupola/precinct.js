// The opposite side of the upper square. Override only the measured
// outward surfaces; preserve the original footprint, yards and wings.
import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {liechtenstein,palaceBlocked} from './palace.js'
import {elevations} from './elevations.js'
import {N,S,innerCourts,courtBlocked} from './courts.js'
import settBed from '../mala/setts.webp'
import {poleFans} from './fans.js'
import {parts,size} from './precinct.json'
import {precinctShade} from './daylight.js'
import fine from './courses.webp'
import pitches from './wing.webp'
import overhead from './palace.webp'
import facing from './precinct.webp'
import stoneGrain from './fleck.webp'

const {floor,min,max,abs}=Math
export {inPortico} from './palace.js'
export function precinctBlocked(x,z){return palaceBlocked(x,z)||courtBlocked(x,z)}
export function removePrecinct(meshes,header){
  function mask(id,key,select,expected){
    const owner=header.features.findIndex(f=>f[0]===id)
    if(owner<0)throw Error('Missing palace street owner '+id)
    const m=meshes[key]
    m.superseded??=new Uint8Array(m.owners.length)
    m.retired??=new Uint8Array(m.owners.length)
    let count=0
    for(let j=0;j<m.owners.length;j++){
      if(m.owners[j]!==owner)continue
      const points=[0,1,2].map(i=>{
        const k=3*m.indices[3*j+i]
        return [m.position[k],m.position[k+1],m.position[k+2]]
      })
      if(!select(points))continue
      m.superseded[j]=m.retired[j]=1
      count++
    }
    if(expected!==count)throw Error('Recheck '+key+' of '+id+': '+count)
    return count
  }
  const d=([x,y,z])=>(x+665.85)*.99719-(z+139.7)*.07486
  const east=P=>P.every(p=>d(p)>-2.11)
  const main=mask('75514','wall2',east,11)
  const eyes=mask('75514','surveyRelief',p=>p.some(t=>d(t)>-5.25),42)
  const stacks=mask('75514','surveyRelief',p=>p.every(v=>v[1]>38)&&p.some(t=>d(t)>-12.4),40)
  const eastRoof=mask('75514','roofs',p=>p.every(t=>t[1]>34.78&&d(t)>-11.2)
   &&p.some(t=>d(t)>-5.1)&&p.some(([x,y,z])=>z< -160&&z> -215),23)
  const facing=f=>p=>p.every(([x,y,z])=>f.to(x,z)[1]>-.412)
  const north=mask('74524','wall2',facing(N),2)
  const hartig=mask('77121','wall2',facing(S),2)
  const crowns=mask('77194','wall3',facing(S),2)
  const local=(f,test)=>p=>test(p.map(([x,y,z])=>{
    const [u,d]=f.to(x,z)
    return [u,y,d]
  }))
  // Retire only the matching slopes, chimney caps and previous coarse
  // dormers. No changes in the plan, rear courtyards or two side hips.
  const folds=[
    mask('77194','roofs',local(S,p=>p.every(([u,y,d])=>d> -12.1&&u<21.7&&y>27.86)&&
      p.some(([u,y])=>u>9.7&&y>33.49)&&p.some(([u])=>u>13)),4),
    mask('77194','clayRidge',local(S,p=>p.every(([u,y,d])=>d> -6.7&&y>33.36)),32),
    mask('77194','surveyRelief',local(S,p=>p.every(t=>t[2]>-4)),42),
    mask('77194','surveyRelief',local(S,p=>p.some(([u,y,d])=>d> -9&&y>33.74)),10),
    mask('77121','roofs',local(S,p=>p.every(([u,y,d])=>u>=20&&u<42.2&&d> -14.75&&y>37)),4),
    mask('77121','clayRidge',local(S,p=>p.every(([u,y,d])=>d> -8.7&&d< -7&&y>43.3&&u<41.1)),26),
    mask('74524','roofs',local(N,p=>p.every(([u,y,d])=>d> -10.23&&y>39.38&&y<45.57)&&p.some(t=>t[2]>-.03)),6),
    mask('74524','wall7',local(N,p=>p.every(([u,y,d])=>y>43&&d> -13.5)),40),
    mask('74524','roofs',local(N,p=>p.every(([u,y,d])=>y>46&&d> -13.5)),13),
    mask('74524','surveyRelief',local(N,p=>p.every(([u,y,d])=>d> -13.5&&y>43)),40)
  ]
  return {main,eyes,eastRoof,stacks,north,hartig,crowns,folds}
}

function materials(B){
  function uv(name,u,v){
    const [x,y,w,h]=parts[name]
    return [(x+w*u)/size[0],(y+h*v)/size[1]]
  }
  function img(name,n,m,at,amount=1,map=(u,v)=>[u,1-v]){
    B.grid('photo',n,m,at,(u,v,p,i,j)=>uv(name,...map(u,v,i,j)),amount)
  }
  function panel(name,f,l,r,y,t,d,amount=1){
    img(name,3,4,(u,v)=>f(l+u*(r-l),y+(t-y)*v,d),amount)
  }
  const beam=(f,x,w,y,t,d,z,c)=>B.prism('stone',f,x-w/2,x+w/2,y,t,d,z,c)
  const rod=(points,r,c,n=6)=>B.rail('stone',points,r,n,c)
  return {B,img,panel,uv,beam,rod}
}

function heights(group,lots){
  // Covering index for the animated flight. A cell is only a shortlist
  // of candidate triangles. Evaluate barycentric coordinates on demand.
  const cells=new Map()
  const key=(x,z)=>floor(x*2)+1024*floor(z*2)
  let faces=0
  for(const {geometry:g,material} of group.children){
    const ranges=lots.filter(l=>l.through.has(material))
    let ix=0
    const p=g.attributes.position.array,I=g.index.array
    faces+=I.length/3
    for(let j=0;j<I.length;j+=3){
      const a=I[j]*3,b=I[j+1]*3,c=I[j+2]*3
      const x=p[a],z=p[a+2],l=p[b]-x,m=p[b+2]-z,r=p[c]-x,s=p[c+2]-z
      const d=l*s-m*r
      if(abs(d)<1e-9)continue
      while(I[j]>=ranges[ix].through.get(material))ix++
      const face=[x,z,s/d,-r/d,-m/d,l/d,p[a+1],p[b+1]-p[a+1],p[c+1]-p[a+1],ranges[ix].owner]
      const i0=floor((x+min(0,l,r))*2),i1=floor((x+max(0,l,r))*2)
      const j0=floor((z+min(0,m,s))*2),j1=floor((z+max(0,m,s))*2)
      for(let u=i0;u<=i1;u++)for(let v=j0;v<=j1;v++){
        const t=u+1024*v
        if(!cells.has(t))cells.set(t,[])
        cells.get(t).push(face)
      }
    }
  }
  function height(x,z,hit){
    if(x< -694||x> -607||z< -264||z> -89)return -Infinity
    let result=-Infinity
    const fs=cells.get(key(x,z))
    if(fs)for(const [x0,z0,r,t,s,w,y,h,k,id]of fs){
      const u=(x-x0)*r+(z-z0)*t,v=(x-x0)*s+(z-z0)*w
      if(u>=-1.e-7&&v>=-1.e-7&&u+v<=1.0000001&&y+u*h+v*k>result){
        result=y+u*h+v*k
        if(hit)hit.id=id
      }
    }
    return result
  }
  return {faces,height}
}
export function precinctParts(){return precinct(null,true)}
export function precinct(removed,bare=false){
  const group=new T.Group()
  group.name='Horní Malostranské náměstí · 258/13'
  const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const photo=stone.clone(),survey=stone.clone(),sett=stone.clone(),wing=stone.clone()
  const B=masonry(group,{stone,photo,survey,sett,wing})
  const lots=[],K=materials(B)
  K.endLot=owner=>lots.push({owner,through:B.cursor()})
  const main=liechtenstein(K)
  K.endLot('75514')
  const stations=innerCourts(K)
  const facades=elevations(K)
  B.finish()
  for(const m of group.children){
    poleFans(m.geometry)
    m.name=m.name.replace('Vitus','Horní náměstí')
    m.castShadow=m.receiveShadow=true
  }
  const batches=group.children.map(m=>({
    g:m.geometry,id:0,key:m.material===stone?'stone':m.material===survey?'survey':m.material===wing?'wing':m.material===sett?'sett':'photo'
  }))
  if(bare)return batches
  const occlusion=precinctShade(batches)
  const {height,faces}=heights(group,lots)
  group.userData.precinct={removed,main,faces,occlusion,stations,facades}
  let grain,courses
  async function add(parent,state){
    const loader=new T.TextureLoader()
    const [atlas,fleck,roof,paving,wings,rows]=await Promise.all([facing,stoneGrain,overhead,settBed,pitches,fine].map(a=>loader.loadAsync(a)))
    paving.wrapS=paving.wrapT=T.RepeatWrapping
    paving.colorSpace=T.SRGBColorSpace
    paving.anisotropy=8
    sett.map=paving
    grain=fleck
    grain.wrapS=grain.wrapT=T.RepeatWrapping
    grain.anisotropy=8
    atlas.flipY=false
    atlas.colorSpace=T.SRGBColorSpace
    atlas.anisotropy=8
    photo.map=atlas
    roof.flipY=false
    roof.colorSpace=T.SRGBColorSpace
    roof.anisotropy=12
    survey.map=roof
    survey.customProgramCacheKey=()=>'HAMU 75514 overhead'
    survey.onBeforeCompile=s=>{
      s.uniforms.vespers=state.night
      s.uniforms.sunWeather=state.ridgeLight
      s.fragmentShader='uniform float vespers;uniform vec3 sunWeather;\n'+s.fragmentShader
        .replace('#include <opaque_fragment>',`
        float cloud=sunWeather.x;
        vec3 surface=mix(outgoingLight,diffuseColor.rgb*.823,.624+cloud*.221);
        outgoingLight=mix(surface*(1.-.214*cloud),outgoingLight*.58+diffuseColor.rgb*vec3(.064,.039,.017),vespers);
        #include <opaque_fragment>`)
    }
    wings.flipY=false
    wings.colorSpace=T.SRGBColorSpace
    wings.anisotropy=12
    wing.map=wings
    courses=rows
    courses.flipY=false
    courses.anisotropy=4
    wing.customProgramCacheKey=()=>'Mala south and north roofs · courses'
    const bakedRoof=survey.onBeforeCompile.bind(survey)
    wing.onBeforeCompile=s=>{
      bakedRoof(s)
      s.uniforms.courseMap={value:courses}
      s.fragmentShader='uniform sampler2D courseMap;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        // Inverse of the two strips in wing_roofs.py. The projection
        // is different on each property. Retain the measured variation
        // in amplitude and lateral phase instead of imposing a tile grid.
        vec2 px=vMapUv*vec2(1584.,1200.)-.5;
        bool north=px.y>605.;
        vec2 ud=north?vec2(9.5,-14.5)+(px-vec2(0.,626.))/36.:
                      vec2(3.,-15.5)+(px-vec2(0.,16.))/36.;
        bool folded=!north&&ud.x>20.5-.175*ud.y;
        float wave=north?ud.y*4.047:folded?ud.x*4.931:dot(vec2(.148,4.741),ud);
        vec3 field=texture2D(courseMap,vMapUv).rgb;
        float freq=6.2831853*wave;
        vec2 ph=field.xy*2.-1.;
        vec2 dir=vec2(cos(freq),sin(freq));
        float rib=dot(ph,dir);
        float offset=dot(ph,vec2(-dir.y,dir.x));
        float amp=field.b*(1.-smoothstep(.164,.508,fwidth(wave)));
        float lip=smoothstep(.72,.987,-rib);
        float light=smoothstep(.691,.967,-rib*.643+offset*.766);
        outgoingLight*=1.+amp*((folded?.069:.127)*light-(folded?.17:.27)*lip+
          .039*rib);
        #include <opaque_fragment>`)
    }
    for(const mat of [photo,stone,sett]){
      const textured=mat===photo
      mat.customProgramCacheKey=()=>textured?'upper-square-facing':'upper-square-stone'
      mat.onBeforeCompile=s=>{
        s.uniforms.sunWeather=state.ridgeLight
        s.uniforms.stoneGrain={value:grain}
        s.uniforms.vespers=state.night
        s.uniforms.plateLight=state.plateLight
        s.vertexShader='varying vec3 wingPosition;\n'+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nwingPosition=position;')
        s.fragmentShader='varying vec3 wingPosition;uniform vec4 plateLight;uniform sampler2D stoneGrain;uniform float vespers;uniform vec3 sunWeather;\n'
          +s.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 p=wingPosition-vec3(-665.85,0.,-139.7);
          float u=dot(p.xz,vec2(-.07486,-.99719));
          float d=dot(p.xz,vec2(.99719,-.07486));
          float road=17.511+.025*u+.0002*u*u;
          float depth=mix(.595,1.,smoothstep(.012,2.91,p.y-road));
          depth*=1.-.462*(1.-smoothstep(24.01,24.491,p.y))*smoothstep(34.97,36.03,u)
            *(1.-smoothstep(48.064,49.18,u))*(1.-smoothstep(-1.204,.097,d));
          vec2 xy=vec2(u+.463*d,p.y-.838*d);
          float grain=texture2D(stoneGrain,xy*vec2(1.36,1.449)).r;
          float stains=texture2D(stoneGrain,xy*vec2(.051,.071)+grain*.0039).r;
          vec3 colour=diffuseColor.rgb;
          depth*=1.+(grain-.502)*.485+(stains-.5)*.249;
          float cloud=sunWeather.x;
          vec3 ambient=mix(outgoingLight,colour,${textured?'.632':'.314'}+cloud*.234);
          vec3 day=mix(ambient*.864,ambient*.697,cloud);
          if(plateLight.x==3.)day=mix(day,colour*.811+
            reflectedLight.directDiffuse*vec3(1.64,1.634,1.645),plateLight.y);
          vec3 lamp=vec3(.846,.453,.188)*(.147+.571*exp(-.067*max(0.,p.y-road)));
          vec3 night=.619*outgoingLight+colour*lamp;
          outgoingLight=depth*mix(day,night,vespers);
          #include <opaque_fragment>
        `)
      }
    }
    parent.add(group)
  }
  return {group,add,height,dispose(){grain?.dispose();photo.map?.dispose();survey.map?.dispose();wing.map?.dispose();courses?.dispose();sett.map?.dispose()}}
}
