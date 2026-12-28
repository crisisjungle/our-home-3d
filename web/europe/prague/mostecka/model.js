import * as T from 'three'
import {masonry, mix} from '../vitus/mesh.js'
import {arcades,axis} from './passage.js'
import {cornerLines,upper,petEnd} from './square.js'
import gelato from './gelato.webp'
import road16 from './road16.webp'
import survey16 from './survey16.json' with {type:'json'}
import {squareFurnishings} from './patio.js'
import signBack from './signBack.webp'
import squareRoof from '../../photographs/mala/u0.webp'
import {shelter} from './shelter.js'
import north19 from '../mala/checker.webp'
import bankMosaic from './bankMosaic.webp'
import arcDetails from './arcDetails.webp'
import {cinema} from './cinema.js'
import {bankDetails} from './bank.js'
import {images,walls} from './images.js'
import {boards} from './boards.js'
import {cases} from './cases.js'
import {eastBay} from './eastBay.js'
import {skin} from './skin.js'
import {crown52,paired,closeEnds} from '../roofline/cornices.js'
import {face47,reveal47} from '../roofline/house16.js'
import {reveals} from './reveals.js'
import {grate} from './grate.js'
import {paving} from './paving.js'
import {lampMaterials,posts,halos,pools} from './posts.js'

const unit=x=>Math.max(0,Math.min(1,x))

function wallFrame({name,line,floor,eave}){
  if(name==='house16')return face47()
  if(paired[name])return paired[name]
  if(cornerLines[name])line=cornerLines[name]
  const sections=[]
  let span=0
  for(let j=0;j<line.length-2;j+=2){
    const x=line[j],z=line[j+1],dx=line[j+2]-x,dz=line[j+3]-z,w=Math.hypot(dx,dz)
    sections.push({x,z,dx:dx/w,dz:dz/w,start:span,end:span+w})
    span+=w
  }
  // Miter the short middle segment of 52/6 with the next cadastral face.
  const corners=sections.map(({dx,dz},i)=>{
    const {dx:a,dz:b}=sections[Math.max(0,i-1)]
    const q=1/(1+a*dx+b*dz)
    return [-(b+dz)*q,(a+dx)*q]
  })
  const end=sections.at(-1)
  corners.push([-end.dz,end.dx])
  // P18 includes the entire round projection on the right-hand edge.
  // That last 12.6% now belongs to the physical bay and entrance.
  const u0=name==='house28'?29:0,u1=name==='bank'?874:1000
  const point=(u,v,offset)=>{
    const d=span*(u-u0)/(u1-u0)
    let i=0
    while(i+1<sections.length&&d>sections[i].end)i++
    const {x,z,dx,dz,start,end}=sections[i]
    const p=d-start,t=p/(end-start)
    const nx=mix(corners[i][0],corners[i+1][0],t),nz=mix(corners[i][1],corners[i+1][1],t)
    return [x+dx*p+nx*offset,mix(eave,floor,v*.001),z+dz*p+nz*offset]
  }
  if(name==='pet')return {point:(u,v,d)=>upper(axis,u,v,d),du:.019676,dv:.01796,joins:[0,89,986]}
  return {point,u0,u1,du:span/(u1-u0),dv:(eave-floor)*.001,joins:sections.map(s=>1000*s.start/span)}
}

// Several gable cornices return below a wider cap. A vertical line can
// cross three edges, so use the lowest crossing for the main masonry and
// retain the upper pair as a separate strip of the photographed cornice.
function roofEdges(sky,u){
  const hits=[]
  for(let i=1;i<sky.length;i++){
    const [a,va]=sky[i-1],[b,vb]=sky[i]
    if(a===b||u<Math.min(a,b)||u>Math.max(a,b))continue
    const y=x=>mix(va,vb,(x-a)/(b-a))
    hits.push({y,v:y(u)})
  }
  return hits.sort((a,b)=>a.v-b.v)
}
const roofline=(sky,u)=>roofEdges(sky,u).at(-1).v

function gableLips(b,name,U,sky,point,crown){
  for(let i=1;i<U.length;i++){
    const l=U[i-1],r=U[i],edges=roofEdges(sky,(l+r)*.5)
    const patch=(a,d)=>{
      const uv=[[l,a(l)],[l,d(l)],[r,d(r)],[r,a(r)]]
      if(Math.abs(uv[0][1]-uv[1][1])+Math.abs(uv[2][1]-uv[3][1])<.01)return
      b.face(name,...uv.map(([x,y])=>point(x,y,.154)),[.97,0,0],
        uv.map(([x,y])=>[x*.001,1-(y+crown)/(1000+crown)]))
      if(paired[name]||name==='house16')return
      b.grid(name,1,1,(x,v)=>point(mix(l,r,x),a(mix(l,r,x)),mix(.154,-.231,v)),
        u=>[mix(l,r,u)*.001,1-(a(mix(l,r,u))+crown)/(1000+crown)],[.71,0,0])
    }
    for(let k=1;k<edges.length;k+=2)patch(edges[k-1].y,edges[k].y)
    patch(edges.at(-1).y,x=>roofline(sky,x))
  }
}

// Advance the render plane 114 mm from the surveyed face so the dark
// glazing can sit behind the stone jambs while the original shell stays
// pickable. The depth is a visual estimate, not a measured wall thickness.
function front(b,wall){
  const {name,crown}=wall
  const {sky,bands,lights}=reveals[name]
  const {du,dv,point,joins,heights=[],u0=0,u1=1000}=wallFrame(wall)
  if(name==='house16')reveal47(b,point,sky)
  if(paired[name])closeEnds(b,wall)
  if(name==='house6')crown52(b,point)
  const xs=new Set([0,1000,...joins,...sky.map(([u])=>u)])
  const arcade=arcades.find(q=>q.key===name)
  const maxV=name==='pet'?petEnd:arcade?(wall.eave-arcade.top)/dv:(cases(b,wall,point)??1033)
  const ys=new Set(name==='pet'?[0,47,638,maxV]:[0,1000,maxV,...heights])
  const sides=[]
  for(const band of bands){
    for(const d of [-.105,-.036,.041,.103])ys.add(band+d/dv)
  }
  for(const [x0,y0,x1,y1,rise] of lights){
    for(const x of [x0,x1])for(const d of [-.086,-.014,.014,.086])xs.add(x+d/du)
    for(const y of [y0,y1])for(const d of [-.071,-.018,.018,.071])ys.add(y+d/dv)
    if(rise>0){
      for(let j=1;j<8;j++)xs.add(mix(x0,x1,j/8))
      for(let j=1;j<=7;j++)ys.add(y0+rise*j/7)
    }
  }
  // Merge near-coincident knots only. Retain survey ridges and arches.
  function knots(set,lo,hi,eps){
    const a=Array.from(set).filter(x=>x>lo&&x<hi).sort((a,b)=>a-b)
    const nodes=[lo]
    for(const x of a)if(x>nodes.at(-1)+eps&&x<hi-eps)nodes.push(x)
    return [...nodes,hi]
  }
  const U=knots(xs,u0,u1,.014/du)
  if(crown>0)gableLips(b,name,U,sky,point,crown)
  const V=knots(ys,-Math.max(...sky.map(p=>-p[1])),maxV,.012/dv)
  const cache=[]
  for(const u of U){
    const span=[]
    const first=roofline(sky,u)
    for(const [left,top,right,bottom,rise,warm] of lights){
      const edge=Math.min(u-left,right-u)*du
      if(edge<-.139)continue
      const r=rise?Math.min(1,Math.abs((2*u-left-right)/(right-left))):0
      span.push([edge,top+rise*(1-Math.sqrt(1-r*r)),bottom,warm])
    }
    const col=[]
    for(const raw of V){
      const v=Math.max(raw,first)
      let recess=0,jamb=0,ledge=0,glow=0
      for(const [side,a,d,lit] of span){
        const h=Math.min((v-a)*dv,(d-v)*dv)
        const inset=Math.min(h,side)
        const inside=unit(.5+inset/.035)
        recess=Math.max(inside,recess)
        jamb=Math.max(jamb,unit((inset+.105)/.075)*(1-inside))
        glow=Math.max(glow,inside*lit)
      }
      for(const band of bands){
        const delta=(v-band)*dv
        if(delta<-.11||delta>.112)continue
        ledge=Math.max(ledge,unit((.106-Math.abs(delta))/.076))
      }
      const lip=unit(1-(v-first)*dv/.113)
      const d=.114-.086*recess+.065*jamb+(.09*ledge+.056*lip)*(1-recess)
      const panelU=name==='house28'&&u<91&&v>772?u+unit((v-772)/47)*(.7*(91-u)):u
      const uv=[panelU*.001,1-(v+crown)/(1000+crown)]
      const value=[(1-.081*recess+.047*jamb)*(1-.19*unit((v-933)/67)),glow,unit(v*.001)]
      const p=point(u,v,d)
      value[2]*=.476+.76*pools(p[0],p[2])
      col.push({p,uv,value})
    }
    cache.push(col)
  }
  // Return each reveal to the underlying survey model, including the
  // backs of gable stones. No curtain across a side street.
  if(name==='pet'){
    // Close the plaster return where 272/1 sits back behind 271/2.
    const edge=cache.at(-1)
    b.grid('pet',1,V.length-1,(s,t,i,j)=>{
      const inner=edge[j].p,outer=axis(19.676,inner[1],.122)
      return inner.map((v,k)=>mix(v,outer[k],s))
    },(s,t,p,i,j)=>[.697+.018*s,edge[j].uv[1]],[.643,0,.57])
  }
  for(const i of name==='pet'?[0]:[0,U.length-1])sides.push(cache[i].map((q,j)=>[q,point(U[i],Math.max(roofline(sky,U[i]),V[j]),-.037)]))
  for(const j of paired[name]||name==='house16'?[V.length-1]:[0,V.length-1])sides.push(U.map((u,i)=>[cache[i][j],point(u,Math.max(roofline(sky,u),V[j]),j?-.07:-.246)]))
  for(const side of sides)b.grid(name,side.length-1,1,(_a,_d,i,j)=>j?side[i][1]:side[i][0].p,
    (_a,_d,_p,i)=>side[i][0].uv,[.68,0,.6])
  return skin(cache,U,du)
}


function wallMaterial(map,night){
  const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,flatShading:true})
  const paint={value:new T.Vector4()}
  material.userData.daylight=paint
  material.onBeforeCompile=shader=>{
    shader.uniforms.streetTone=paint
    shader.uniforms.mostNight=night
    shader.fragmentShader='uniform float mostNight; uniform vec4 streetTone;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        diffuseColor.rgb*=vColor.r;
        // 272/1. Blend the sunlit U0 plaster into the return in shadow.
        // Its sashes and frames retain the photographed pigment.
        if(vColor.b<0.){
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.22,.68,.10))),.39)
            *vec3(1.071,1.13,1.226)+vec3(.042,.027,.012);
        }`)
      .replace('#include <opaque_fragment>', `
        if(abs(streetTone.w)>.0001){
          float neutral=dot(outgoingLight,vec3(.219,.68,.101));
          outgoingLight=mix(outgoingLight,vec3(neutral),max(streetTone.w,0.))*streetTone.rgb;
        }
        vec3 surface=diffuseColor.rgb;
        float lamp=pow(abs(vColor.b),1.45);
        float display=clamp(vColor.g,0.,1.);
        vec3 evening=(vec3(.23,.172,.134)+lamp*vec3(.413,.268,.145))*surface;
        vec3 warmth=vec3(1.,.732,.40)*display;
        evening+=warmth*(.052+.84*sqrt(max(surface,vec3(0.)))+.84*surface);
        outgoingLight=mix(outgoingLight*.72+.37*surface,evening+.56*outgoingLight,mostNight);
        #include <opaque_fragment>`)
  }
  return material
}

const pavingKeys=new Set(['bankMosaic','saxonGrid','diamond','cross','setts','kerb','arcFloor','laneBlocks','laneLozenge','laneLight'])
function pavingMaterial(map,night,key='base'){
  // Measured millimetric coordinates become texture coordinates in
  // the clean E2 inset. The chip is mirrored at whole stone seams.
  // No photo-space clipping or camera projection during a walk.
  const sample=key==='road16'?`
    vec2 chip=1.-abs(1.-mod((vMapUv-vec2(0.,2.211))/vec2(16.,2.716),2.));
    vec3 r=vec3(chip*vec2(16.,2.716)+vec2(.0,2.211),1.);
    vec3 source=vec3(
      dot(r,vec3(${survey16[0].join(',')})),
      dot(r,vec3(${survey16[1].join(',')})),
      dot(r,vec3(${survey16[2].map(n=>n===1?'1.':n).join(',')})));
    vec2 raw=source.xy/source.z;
    vec3 stone=texture2D(map,vec2(raw.x,1.-raw.y)).rgb;
    diffuseColor.rgb*=stone*1.013;
  `:'#include <map_fragment>'
  const wear=key==='road16'?`
    if(abs(vColor.b)>.5){
      float ink=smoothstep(.006,.046,surface.g);
      vec3 fresh=vColor.b>0.?vec3(.772,.782,.747):vec3(.611,.392,.051);
      vec3 old=mix(surface,fresh,ink*(.623+.198*smoothstep(.061,.142,surface.g)));
      outgoingLight*=old/max(surface,vec3(.009));
      surface=old;
      tone=vec3(1.);
    }
    `:''
  const tint=key==='south19'?`
        float lightStone=dot(diffuseColor.rgb,vec3(.267,.615,.118));
        diffuseColor.rgb=vec3(1.,.906,.927)*(.013+.938*pow(lightStone,2.07));
      `:key==='north19'?`
        diffuseColor.rgb=(diffuseColor.rgb*.658+vec3(.057))*vec3(1.075,1.045,1.056);
      `:key==='road19'?`
        float setts=dot(diffuseColor.rgb,vec3(.307,.597,.096));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(setts),.766)*vec3(.863,.873,.989);
      `:''
  const stripes=key==='road19'?`
        if(vColor.b>1.5){
          float amount=vColor.b<2.5?.69:(vColor.b<3.5?.231:.383);
          vec3 pigment=vColor.b<3.5?vec3(.032,.197,.447):vec3(.625,.64,.646);
          float face=smoothstep(.018,.144,surface.g);
          vec3 glaze=mix(surface,pigment,amount*face);
          outgoingLight*=glaze/max(surface,vec3(.014));
          surface=glaze;
          tone=vec3(1.);
        }
      `:''
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=12
  const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
  material.customProgramCacheKey=()=>'paving-'+key
  material.onBeforeCompile=shader=>{
    shader.uniforms.mostNight=night
    shader.fragmentShader='uniform float mostNight;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',sample)
      .replace('#include <color_fragment>',tint+'diffuseColor.rgb*=vColor.r;')
      .replace('#include <opaque_fragment>', `
        vec3 glare=vec3(.64,.39,.182)*vColor.g;
        vec3 moon=vec3(.147,.150,.198);
        vec3 surface=diffuseColor.rgb;
        vec3 paint=vColor.b<0.?vec3(1.84,1.55,.68):vec3(2.19,2.21,2.18);
        float wear=abs(vColor.b)*smoothstep(.032,.205,surface.g);
        vec3 tone=mix(vec3(1.),paint,wear);
        ${stripes}
        ${wear}
        outgoingLight=tone*mix(outgoingLight*.64+.275*surface,(moon+glare)*surface+.16*outgoingLight,mostNight);
        #include <opaque_fragment>`)
  }
  return material
}

// All three portals have independent frontal photographs and surveyed
// host addresses. Opening lines are traced on those close-ups.
function portals(b){
  for(const [host,key,left,top,right,bottom,x0,y0,x1,y1,rise] of [
    ['house3','saxonGate',441,695,555,997,.235,.226,.744,.925,.201],
    ['house11','eagleGate',706,777,930,995,.167,.331,.824,.962,0],
    ['house17','roseGate',39,780,225,993,.151,.041,.86,.975,.225],
  ]){
    const wall=walls.find(w=>w.name===host)
    const {point}=wallFrame(wall)
    const gate=(u,v)=>{
      const r=Math.min(1,Math.abs((2*u-x0-x1)/(x1-x0)))
      const a=y0+rise*(1-Math.sqrt(1-r*r))
      const rim=Math.min(u-x0,x1-u,v-a,y1-v)
      const high=unit((rim+.065)/.024)*(1-unit((rim+.01)/.017))
      const nearness=unit(Math.min(u,1-u,v,1-v)*20)
      return .173+(.169-.136*unit(rim/.017)+.052*high)*nearness
    }
    // Above the door of 55/3 the cornice projects past the outer jambs.
    // Follow that silhouette instead of projecting a pale rectangle.
    const contour=v=>key!=='saxonGate'?0:unit((v-.023)*16)*(.076-.049*unit((v-.762)*13))
    const xi=(u,v)=>mix(contour(v),1-contour(v),u)
    const sample=(u,v,d)=>point(mix(left,right,xi(u,v)),mix(top,bottom,v),d)
    b.grid(key,57,63,(u,v)=>sample(u,1-v,gate(xi(u,1-v),1-v)),(u,v)=>[xi(u,1-v),v],
      (u,v)=>[.97,key==='eagleGate'?.102:.02,.85+.12*(1-v)])
    for(const edge of [0,1]){
      b.grid(key,28,1,(u,v)=>sample(u,edge,mix(.105,.174,v)),(u,v)=>[xi(u,edge),1-edge],[.69,.02,.86])
      b.grid(key,1,28,(u,v)=>sample(edge,v,mix(.105,.174,u)),(u,v)=>[xi(edge,v),1-v],[.69,.02,.86])
    }
  }
}

export async function mostecka(group,ground,walk=ground){
  const loader=new T.TextureLoader(), textures={},mats={}
  const night={value:0}
  const entries=Object.entries({...images,arcDetails,bankMosaic,squareRoof,gelato,signBack})
  for(let i=0;i<entries.length;i+=2){
    await Promise.all(entries.slice(i,i+2).map(async ([key,uri])=>{
      const map=await loader.loadAsync(uri)
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=8
      textures[key]=map
      mats[key]=(pavingKeys.has(key)?pavingMaterial:wallMaterial)(map,night)
    }))
  }
  eastBay(mats.cafe,textures.squareRoof)
  mats.petLime=wallMaterial(textures.pet,night)
  const start=group.children.length
  lampMaterials(mats)
  mats.joinery=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const b=masonry(group,mats)
  const fronts=new Map(walls.map(w=>[w.name,front(b,w)]))
  portals(b)
  bankDetails(b)
  cinema(b,walls.find(w=>w.name==='house21'))
  shelter(b,walls,wallFrame,ground)
  const usual=paving(group,mats)
  let seasonal=null,junction=null,period=null
  // The other dates use the original paving unchanged. Only allocate
  // the August mesh when it comes into view. Its polygons share the
  // exact same IPR planes and join at the same kerb edges.
  const grid=await loader.loadAsync(north19)
  grid.colorSpace=T.SRGBColorSpace
  textures.north19=grid
  function loadJunction(){
    if(junction)return
    mats.road16=pavingMaterial(textures.road16,night,'road16')
    junction=paving(group,mats,'e2')
  }
  textures.road16=await loader.loadAsync(road16)
  textures.road16.colorSpace=T.SRGBColorSpace
  function loadAugust(){
    if(seasonal)return
    mats.south19=pavingMaterial(textures.saxonGrid,night,'south19')
    mats.north19=pavingMaterial(grid,night,'north19')
    mats.road19=pavingMaterial(textures.setts,night,'road19')
    seasonal=paving(group,mats,true)
    seasonal.push(grate(group),...boards(group,mats))
  }
  // The city-wide light field uses the physical glass centres, including
  // the offsets of wall brackets. The eight electric fittings follow gas.
  const centres=posts(b,ground)
  group.userData.lampCentres=centres
  const lights=halos(centres,night)
  b.finish()
  const models=group.children.slice(start)
  for(const mesh of models){
    const key=mesh.name.slice('Vitus · '.length)
    fronts.get(key)?.(mesh.geometry)
    const wall=walls.find(q=>q.name===key)
    mesh.name='Praha · Mostecká · '+(wall?wall.address+' · ':'')+key
    mesh.userData.municipalId=wall?.owner
    mesh.castShadow=!pavingKeys.has(key)
    mesh.receiveShadow=true
  }
  const fittings=squareFurnishings(group,mats,walk)
  group.add(lights)
  // The two exposures are four years apart. Use only the recorded
  // daytime state here and let free flight fade into normal lighting.
  const response=[
    [['bank','bankStone','bankPier','bankOriel','bankFrieze'],[.704,.781,.896,.479],[1.08,.967,.783,-1]],
    [['petLime'],[.95,.866,.826,.11],[.949,.927,.817,.16]],
    [['pet'],[1.229,1.324,1.752,.581],[.948,.94,.994,-1]],
    [['gelato'],[1.967,1.953,1.858,.109],[1,1,1,0]],
    [['squareRoof'],[1.28,1.411,1.415,.074],[1.787,1.706,1.624,-1]],
    [['petOriel','petRoof'],[1.435,1.576,1.923,.244],[1.085,.97,.791,-1]],
    [['plinth'],[1.134,1.26,1.203,.327],[1.018,1.085,1.071,-1]],
    [['arcVault','petVault','soffit'],[.532,.454,.363,.126],[.737,.82,.929,-1]],
    [['house21'],[.726,.799,.816,.213],[.798,.654,.483,-1]],
    [['cafe'],[1,1,1,0],[1.483,1.247,.749,-1]],
    [['key'],[1,1,1,0],[1.158,1.069,.846,-1]],
  ].flatMap(([keys,a,b])=>keys.map(k=>[mats[k].userData.daylight.value,a,b]))
  let shown=true
  return {
    group,
    update(n,camera){
      night.value=n
      // The measured 40/26 return is in winter shade in V25.
      const plate=camera?.userData?.plateLight
      const winter=plate?.x===4?plate.y:0
      for(const [tone,a,b] of response){
        if(plate?.x===11||plate?.x===12){
          const col=plate.x===11?a:b,f=plate.y
          tone.set(mix(1,col[0],f),mix(1,col[1],f),mix(1,col[2],f),col[3]*f)
        }else tone.set(1,1,1,0)
      }
      mats.house26.color.setRGB(1-.619*winter,1-.613*winter,1-.625*winter)
      const p=camera?.position
      const close=!p||Math.abs(p.x+404)<297&&Math.abs(p.z+97)<245&&p.y<208
      fittings(camera,close)
      lights.visible=close&&n>.001
      mats.lantern.emissiveIntensity=.065+2.04*n
      const ref=camera?.userData?.calendar
      const dated=close&&(ref==='roof19'||ref==='e2')?ref:null
      if(shown!==close||period!==dated){
        shown=close
        period=dated
        if(dated==='roof19')loadAugust()
        if(dated==='e2')loadJunction()
        for(const mesh of models)mesh.visible=shown
        if(dated)for(const mesh of usual)mesh.visible=false
        if(seasonal)for(const mesh of seasonal)mesh.visible=dated==='roof19'
        if(junction)for(const mesh of junction)mesh.visible=dated==='e2'
      }
      return period
    },
    dispose(){for(const map of Object.values(textures))map.dispose()},
  }
}
