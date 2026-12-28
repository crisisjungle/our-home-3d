import * as T from 'three'
import {monument,monumentHeight} from './equestrian.js'
import {gardens} from './gardens.js'
import {pavers,stoneEdges} from './pavers.js'
import {parcelEdges} from './edges.js'
import {poolHall,poolGarden} from './atrium.js'
import {streets} from './streets.js'
import {frontages} from './frontages.js'
import {northPosts} from '../galleria/north-posts.js'
import {metro,metroHeight} from './metro.js'
import {workshop,tau} from '../inside/stone.js'
import {piazzaRise} from '../milan/apron.js'
import portaluppi from './portaluppi.webp'
import granito from './granito.webp'
import pietra from './pietra.webp'
import sampietrini from './sampietrini.webp'
import vittorio from './vittorio.webp'
import fregio from './fregio.webp'
import leone from './leone.webp'
import aquila from './aquila.webp'
import palma from './palma.webp'
import rosso from './rosso.webp'

// Measured with reference to the centre of the west doors. In the west
// piazza there are two rows of ornamental lamp posts 67 m apart.
const positions=[[-93.49,-33.37],[-93.27,33.65],[-63.98,33.86],[-63.83,-33.02],
  [-34.9,34.02],[-34.51,-35.4],[-143.35,33.42],[-142.79,-33.26],[.03,46.23],[21.74,46.45],[43.23,46.51],
  [65.4,46.8],[134.79,48.25],[157.37,32.11]]
const eqX=-107.5
function lamp(posts,materials){
  const m=workshop(materials,'Piazza del Duomo · 铸铁路灯')
  const metal=0x443f39,grey=0xb1a396
  m.box('stone',0,0,0,2.14,.15,2.14,grey)
  m.box('stone',0,.15,0,1.82,.18,1.82,grey)
  m.lathe('stone',0,0,[[.33,.93],[.41,.95],[.51,.79],[.59,.8],[.63,.69],[1.4,.48],[1.52,.54],[1.59,.5],[1.62,0]],8,grey)
  m.lathe('stone',0,0,[[1.57,.41],[1.99,.38],[2.28,.32],[2.72,.21],[2.81,.28],[2.96,.24],[3.08,.18],[6.95,.13],[7.06,.19],[7.2,.18],[7.39,.13],[8.17,.09],[8.25,.16],[8.84,.14],[8.91,.055],[9.32,0]],12,metal)
  for(let i=0;i<8;i++){
    const c=Math.cos(i*tau/8),s=Math.sin(i*tau/8)
    const x=1.35*c,z=1.35*s
    m.rib('stone',[[.12,7.31],[.33,7.38],[.49,7.64],[.58,7.98],[.73,8.19],[.99,8.28],[1.25,8.19],[1.35,7.96],[1.35,7.81]].map(([r,y])=>[r*c,y,r*s]),.038,metal,5)
    m.rib('stone',[[.15,7.06],[.57,7.38],[.81,7.94],[1.07,8.23]].map(([r,y])=>[r*c,y,r*s]),.029,metal,5)
    m.lathe('stone',x,z,[[7.75,.2],[7.81,.25],[7.88,.11],[7.94,.05]],8,metal)
    m.lathe('light',x,z,[[7.24,0],[7.33,.13],[7.53,.18],[7.74,.18],[7.76,0]],9)
    m.lathe('stone',x,z,[[7.14,0],[7.26,.09],[7.32,.12]],7,metal)
  }
  m.finish(posts,positions.slice(0,8).map(([x,z])=>new T.Matrix4().makeTranslation(x,piazzaRise(x,z),z)))
  // The simpler lamps along the south flank.
  for(const [x,z] of positions.slice(8)){
    m.lathe('stone',x,z,[[0,.21],[.51,.2],[.65,.11],[5.62,.08],[5.75,.13],[5.79,.15]],8,metal)
    m.lathe('light',x,z,[[5.79,.21],[6.25,.33]],6)
    m.lathe('stone',x,z,[[6.25,.38],[6.54,.08],[6.73,0]],6,metal)
  }
  m.finish(posts)
}

function pavement(group,levels,sites,mats,night,pattern,edges){
  const local=pavers(mats,levels)
  const kit=workshop(mats,'教堂广场 · 石面')
  const milan=sites[0]
  function region(key,x0,z0,x1,z1,y,dx,dz,src,offX=0,offZ=0,color=0xffffff){
    const grade=src!=='milan'&&edges?edges.grid(src):null
    const n=grade?.n??Math.ceil((x1-x0)/1.36),k=grade?.k??Math.ceil((z1-z0)/1.36)
    kit.grid(key,n,k,(u,v)=>{
      const [x,level,z]=grade?grade.at(u,v):[x0+(x1-x0)*u,y,z1-(z1-z0)*v]
      let occ=1
      const lx=x-milan.x,lz=z-milan.z
      if(src==='milan'){
        const xx=Math.abs(lx-eqX),zz=Math.abs(lz)
        const dist=Math.max(xx-7.42,zz-7.79,0)
        occ*=1-.86*Math.exp(-dist*.64)
        for(const [a,b] of northPosts)occ*=1-.716*Math.exp(-1.622*((lx-a)**2+(lz-b)**2))
        for(const [a,b] of positions)occ*=1-.82*Math.exp(-.63*((lx-a)**2+(lz-b)**2))
      }
      for(const site of sites){
        const cx=x-site.x,cz=z-site.z
        const height=site.output.height(cx,cz)
        if(!Number.isFinite(height)||height<.8)continue
        occ*=.58
      }
      return [x,src==='milan'?y+piazzaRise(lx,lz):level,z,(x-offX)/dx,(z-offZ)/dz,occ]
    },color)
  }
  // Each later rectangle contributes only the parts that are not already
  // paved. Subtracting horizontally and then vertically leaves disjoint strips.
  function difference([x0,z0,x1,z1],[l,t,r,b]){
    if(l>=x1||r<=x0||b<=z0||t>=z1)return [[x0,z0,x1,z1]]
    const x=Math.max(l,x0),z=Math.max(t,z0),X=Math.min(x1,r),Z=Math.min(z1,b)
    return [[x0,z0,x,z1],[X,z0,x1,z1],[x,z0,X,z],[x,Z,X,z1]].filter(a=>a[2]>a[0]&&a[3]>a[1])
  }
  // Edge-to-edge rectangles avoid coplanar overlays and long-distance flicker.
  for(const [i,[x0,z0,x1,z1,y]] of levels.entries()){
    if(!i){
      const l=milan.x-119,r=milan.x-7,t=milan.z-39,b=milan.z+39
      const rim=(a,c,d,e,tint=0xfffdfa)=>region('granite',a,c,d,e,y,8.91,8.91,'milan',0,0,tint)
      rim(x0,z0,l,z1);rim(r,z0,x1,z1)
      rim(l,z0,r,t);rim(l,b,r,z1)
      region('intarsia',l,t,r,b,y,8.91,8.91,'milan',milan.x,milan.z)
    }else if(i===1)region('pietra',x0,z0,x1,z1,y,5.86,5.86,i)
    else if(i===2)region('rome',x0,z0,x1,z1,y,2.03,1.65,i)
    else {
      let parts=[[x0,z0,x1,z1]]
      for(const cut of levels.slice(0,i))parts=parts.flatMap(rect=>difference(rect,cut))
      for(const part of parts){
        if(i===3)region('rome',...part,y,2.03,1.65,i)
        else region('granite',...part,y,8.91,8.91,'milan',0,0,0xffedda)
      }
    }
  }
  kit.finish(group)
  for(const key of ['intarsia','granite','pietra','rome']){
    const mat=mats[key]
    mat.name=key
    mat.customProgramCacheKey=()=>key+'-ground'
    mat.onBeforeCompile=shader=>{
      shader.uniforms.nightfall=night
      if(key==='rome'||key==='pietra'){
        local(shader,key)
        edges?.shade(shader)
      }
      stoneEdges(shader)
      if(key==='intarsia'){
        shader.uniforms.piazza={value:pattern}
        shader.fragmentShader='uniform sampler2D piazza;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec2 at=(court-vec2(${(milan.x-119).toFixed(2)},${(milan.z-39).toFixed(2)}))/vec2(112.,78.);
          vec3 layer=texture2D(piazza,at).rgb;
          float stone=smoothstep(.68,.82,layer.r);
          vec2 local=at*vec2(112.,78.)-vec2(119.,39.);
          float east=step(-29.77,local.x);
          float tip=1.-step(min(33.64,29.13+local.x+29.74),abs(local.y));
          vec3 surface=mix(diffuseColor.rgb,vec3(.339,.346,.353),.51*stone)*pow(layer*1.581,vec3(2.2));
          diffuseColor.rgb=mix(surface,diffuseColor.rgb*vec3(1.,.986,.956),east*tip);
        `)
      }
      if(key==='granite'||key==='intarsia'){
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float tone=dot(diffuseColor.rgb,vec3(.27,.54,.19));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(tone),.54)*vec3(1.092,1.105,1.122);
        `)
      }
      shader.vertexShader='varying vec2 court;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncourt = position.xz;')
      shader.fragmentShader='varying vec2 court; uniform float nightfall;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 p=court-vec2(${milan.x.toFixed(1)},${milan.z.toFixed(1)});
        vec2 grid=vec2(mod(p.x+49.5,29.)-14.5,abs(p.y)-33.6);
        float lamps=exp(-dot(grid,grid)/72.)*step(-106.,p.x)*step(p.x,-21.);
        ${northPosts.map(([x,z])=>'lamps+=.817*exp(-dot(p-vec2('+x+','+z+'),p-vec2('+x+','+z+'))/48.);').join('\n')}
        float apron=exp(-.009*(p.x+4.)*(p.x+4.))*(1.-smoothstep(30.,41.,abs(p.y)));
        outgoingLight+=nightfall*vec3(1.,.46,.147)*diffuseColor.rgb*(lamps*.85+apron*.62+.078);
        #include <opaque_fragment>`)
    }
  }
}
export async function squares(levels,sites,prague){
  const group=new T.Group(),posts=new T.Group(),night={value:0}
  const loader=new T.TextureLoader(),mats={}
  const [horse,lion]=await Promise.all([vittorio,leone].map(url=>new T.ImageLoader().loadAsync(url)))
  const lambert=(p={})=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...p})
  await Promise.all(Object.entries({granite:granito,pietra,rome:sampietrini}).map(async([name,url])=>{
    const map=await loader.loadAsync(url)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.wrapS=map.wrapT=T.RepeatWrapping
    mats[name]=lambert({map})
  }))
  mats.intarsia=lambert({map:mats.granite.map})
  const pattern=await loader.loadAsync(portaluppi);pattern.flipY=false;pattern.anisotropy=12
  mats.stone=lambert()
  mats.light=lambert({emissive:0xffbd62})
  await Promise.all(Object.entries({relief:fregio,eagle:aquila,branch:palma,red:rosso}).map(async([key,url])=>{
    const map=await loader.loadAsync(url);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    map.wrapS=map.wrapT=T.RepeatWrapping
    mats[key]=lambert({map})
  }))
  for(const [name,image] of [['lion',lion],['horse',horse]]){
    const map=new T.Texture(image);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
    map.anisotropy=8
    mats[name]=lambert({map,vertexColors:false})
  }
  posts.position.set(sites[0].x,sites[0].y,sites[0].z)
  const planting=await gardens(posts)
  lamp(posts,mats)
  metro(posts,mats)
  await monument(posts,mats,horse,lion)
  group.add(posts)
  poolHall(group,prague)
  pavement(group,levels,sites,mats,night,pattern,parcelEdges(prague,levels))
  const furnishings=await streets(group,sites,mats,prague?.replacementStone?.paving)
  const garden=poolGarden(group,prague,mats)
  const avenue=await frontages(group,prague,mats)
  group.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=!o.material.transparent&&!o.name.startsWith('教堂广场')}})
  return {group,update(t,n){night.value=n;mats.light.emissiveIntensity=n*2.8},height(x,z){
    const u=x-sites[0].x,v=z-sites[0].z
    const h=metroHeight(u,v)
    if(Number.isFinite(h))return sites[0].y+h
    if(u<-151||u>160||Math.abs(v)>52)return Math.max(furnishings(x,z),garden?.(x,z)??-Infinity,
      avenue?.(x,z)??-Infinity)
    const monumentY=monumentHeight(u,v)
    if(monumentY!==null)return sites[0].y+monumentY
    for(const [a,b] of positions)if(Math.hypot(u-a,v-b)<1.15)return sites[0].y+piazzaRise(a,b)+(b>45?6.71:9.32)
    return sites[0].y+planting.height(u,v)
  }}
}
