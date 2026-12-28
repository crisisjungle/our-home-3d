import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {loadPhotos} from '../materials.js'
import {surveyShell,flightIndex} from './survey.js'
import {brickWalls,houseWalls} from './walls.js'
import {roof} from './roof.js'
import {eastRoof,easternCourt} from './eastRoof.js'
import {ironwork} from './cover.js'
import {storeSign,eastWalls,coverWords,restaurantSigns,offer} from './eastWalls.js'
import {behindTable,service,tour} from './seats.js'
import {planters,gardenTop} from './garden.js'
import {dining,trayTop,trays,tourTrays} from './dining.js'
import {awnings,period} from './awnings.js'
import {topAt} from '../hill/mask.js'
import {promenade,quayPoint} from './quay.js'
import {tableShade} from './shade.js'
import {lanternFlare,courtLight} from './courtLight.js'
import {cafe,summerCafe,yardShade,coffeeTop} from './courtyardCafe.js'
import {stall,stallTop,stallShade} from './market.js'
import {coffeeFurniture,foregroundTop,foregroundShade} from './coffee.js'
import {gateBlock,gateLeaves} from './gateway.js'
import {opposite,oppositeRoof} from './north.js'
import {gardenBoundary,boundaryTop,creeper} from './boundary.js'
import {eagle,eagleRoof} from './eagle.js'
import {inn,innRoof} from './corner.js'
import {innWalls,doorstep} from './swan.js'
import {gardenFront} from './gardenFront.js'
import {summerCrown} from './summer.js'
import {garden as yardPlanting,seatingYard,branches,gardenTop as yardTop} from './yardGarden.js'
import {waterBasin,basinTop} from './basin.js'
import {lintel,furniture,museumTop} from './museum.js'
import {forecourt,courtPoint,curbTop} from './court.js'
import setts from './setts.webp'
import street from './setts-road.webp'
import flags from './flags.webp'
import {finishQuay,quayFunctions} from './terraceLight.js'
import {arsenal,arsenalRoof} from './arsenal.js'
import {parkTrees,trunkTop} from './parkTrees.js'
import {parkFurniture,parkTop,parkShadow} from './parkFurniture.js'
import {riverStair,riverStones,beachTop,seatBack} from './parkStair.js'
import {parkPaving,lawnHeight,joints} from './parkGround.js'
import {parkWalls} from './parkWalls.js'
import parade from './promenade.webp'
import parkSheet from './park.webp'
import charts from './survey.webp'
import doors from './glass.webp'
import {glazing,paneLight} from './glazing.js'

const appearance=`
  uniform sampler2D promenade;
  uniform sampler2D underTable;
  uniform sampler2D streetGrid;
  uniform bool winterPark;
  uniform float nightBank;
  uniform float terraceTour;
  uniform vec2 blueHour;
  uniform vec2 courtSky;
  varying vec3 quay;
  varying vec2 vQuayUv;
  float pool(vec3 c,vec3 span){
    vec3 d=(quay-c)/span;
    return exp(-dot(d,d));
  }
`
function finish(kind,mat,state,plate,stone,contact,mirror){
  const roof=kind==='tile'||kind==='parkTile',lit=kind==='lamp',reflect=kind==='courtPane'||kind==='pane'
  if(kind==='surface'||kind==='parkWall'||kind==='plank'||roof){
    mat.map=kind==='parkWall'||kind==='parkTile'?state.parkSheet:plate
    mat.needsUpdate=true
  }
  if(kind==='stone'){
    mat.map=stone
    mat.needsUpdate=true
  }
  mat.customProgramCacheKey=()=> 'cihelna/'+kind
  mat.onBeforeCompile=shader=>{
    if(reflect)shader.uniforms.bankGlass={value:mirror}
    if(kind==='stone')shader.uniforms.underTable=contact
    if(kind==='parkPaving'){
      shader.uniforms.streetGrid=state.streetGrid
      shader.uniforms.underTable=state.parkShade
      shader.uniforms.promenade=state.promenade
      shader.uniforms.winterPark=state.barePark
    }
    if(kind==='sett'){
      shader.uniforms.underTable=state.courtShade
      shader.uniforms.streetGrid=state.streetGrid
    }
    shader.uniforms.terraceTour=state.terraceTour
    shader.uniforms.nightBank=state.night
    shader.uniforms.blueHour=state.bank
    shader.uniforms.courtSky=state.courtSky
    shader.vertexShader='varying vec3 quay; varying vec2 vQuayUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nquay=position;vQuayUv=uv;')
    shader.fragmentShader=appearance+(reflect?glazing:finishQuay[kind]?quayFunctions:'')+(kind==='parkPaving'?joints:'')+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 source=diffuseColor.rgb;
      float sunlight=clamp(reflectedLight.directDiffuse.r/max(source.r,.018),0.,1.13);
      vec3 day=outgoingLight*.716+source*.372;
      float reflectSun=terraceTour*(1.-smoothstep(7.21,9.76,quay.y));
      day*=1.+reflectSun*.352;
      ${kind==='plank'?'day=day*vec3(.67,.4,.29)+vec3(.238,.093,.024);':''}
      vec3 sunset=source*vec3(.032,.041,.066)+outgoingLight*.23;
      float late=blueHour.y;
      float w=blueHour.x;
      float wall=1.-smoothstep(.22,.62,abs(inverseTransformDirection(normal,viewMatrix).y));
      vec3 cool=mix(vec3(.011,.012,.019),vec3(.0096,.0061,.0029),late);
      vec3 dark=.00176+source*cool;
      if(quay.z< -206.){
        float vent=pool(vec3(-81.,7.,-207.),vec3(7.,6.,3.6));
        dark+=source*vec3(.056,.015,.002)*vent;
        if(quay.y<22.)dark*=.93+.18*smoothstep(4.1,21.,quay.y);
      }else{
        float edge=dot(quay.xz-vec2(-78.1,-153.05),vec2(.774,-.633));
        float reach=1.-smoothstep(10.7,15.29,edge);
        float spot=.3+1.03*pow(abs(sin(edge*.713+1.31)),3.);
        float fall=smoothstep(2.8,4.1,quay.y)*(1.-smoothstep(9.34,9.69,quay.y));
        float back=1.-smoothstep(1.7,3.5,abs(dot(quay.xz-vec2(-78.1,-153.05),vec2(.633,.774))));
        vec3 flood=vec3(.94,.978,1.)*reach*fall*wall*back*spot*exp(-.72*abs(8.65-quay.y));
        flood+=vec3(1.01,.399,.058)*pool(vec3(-52.,6.,-186.1),vec3(4.8,2.15,2.47))*wall;
        // The bulbs and light spilt through the shutters reach the
        // seats and the fronds, not the roofs across the river.
        vec2 F=quay.xz-vec2(-78.1,-153.05);
        float u=dot(F,vec2(.774,-.633));
        float dist=u>0.?dot(F,vec2(.633,.774)):dot(F,vec2(.495,.869));
        float edgeGlow=exp(-1.06*abs(dist-1.45))+exp(-1.12*abs(dist-5.986));
        float falloff=1.-smoothstep(5.67,7.143,quay.y);
        float ends=smoothstep(-21.,-15.,u)*(1.-smoothstep(16.,19.12,u));
        vec3 fringe=vec3(.281,.128,.031)*edgeGlow*falloff*ends;
        float local=exp(-.793*abs(dist+.274))*(.475+.525*cos(1.955*(u-2.734)));
        fringe+=vec3(.279,.135,.031)*local*ends*falloff;
        sunset+=source*(flood+fringe*.737);
        dark+=source*(flood+fringe);
        dark+=source*vec3(.14,.053,.011)*pool(vec3(-81.,8.7,-169.),vec3(8.,4.,6.));
      }
      vec3 lit=mix(sunset,dark,w);
      if(w>.0){
        float west=pool(vec3(-69.43,3.17,-151.68),vec3(4.982,1.566,4.565));
        float glow=pool(vec3(-62.,5.665,-194.7),vec3(4.25,1.872,2.731));
        float under=pool(vec3(-78.,10.777,-209.72),vec3(2.54,5.375,2.219));
        lit+=w*source*(west*vec3(1.46,1.14,.642)+vec3(1.,.452,.134)*(glow*.574+under*.137));
      }
      ${roof?'lit=mix(sunset*.43,vec3(.00172,.00196,.00221)+source*vec3(.004,.006,.015)*(1.-.91*late),w);':''}
      ${lit?'day=vec3(.029,.042,.071)+outgoingLight*.024;if(source.r>.698)day=vec3(.482,.479,.467);lit+=source*1.297;':''}
      ${kind==='steel'||kind==='mirrorTop'?`
        vec3 look=normalize(quay-cameraPosition);
        vec3 nw=inverseTransformDirection(normal,viewMatrix);
        vec3 refl=reflect(look,nw);
        vec3 silver=mix(vec3(.055,.053,.046),vec3(.279,.348,.391),smoothstep(-.231,.084,refl.y));
        silver=mix(silver,vec3(.921,.883,.856),smoothstep(.09,.378,refl.y));
        float f=1.-clamp(abs(dot(look,nw)),0.,1.);
        float gleam=pow(f,3.);
        float glint=pow(max(.0,dot(refl,normalize(vec3(.47,.68,.55)))),48.);
        day=mix(day*.548,silver,.539+.323*gleam)+vec3(.538*glint+.24*gleam);
        lit+=vec3(.166,.063,.024)*(.3+gleam+.39*glint);
        ${kind==='mirrorTop'?'day=source*.482+silver*(.115+.378*gleam)+.285*glint;':''}
      `:''}
      ${kind==='vestibule'?`
        vec2 v=quay.xz-vec2(-78.1,-153.05);
        float d=-dot(v,vec2(.63307,.774095))-.33;
        float entry=1.-smoothstep(.375,2.83,d);
        float spill=exp(-2.52*abs(d-.847))*(1.-wall);
        day=source*vec3(1.,.749,.569)*(.019+.34*entry*entry+.951*spill)
            +outgoingLight*.061*entry+vec3(.002,.0015,.0016);
        lit=vec3(.0021,.0012,.0014)+source*vec3(.739,.395,.111)*(.423+.577*spill);
      `:''}
      ${reflect?paneLight.replaceAll('BANK_YARD',String(kind==='courtPane')):''}
      ${kind==='cloth'?`
      day=(outgoingLight*.52+source*.59)*vec3(1.,1.05,1.13);
      day*=1.+.328*terraceTour;
      day+=vec3(.033,.014,.006)*smoothstep(6.65,8.15,quay.y);
      float glowing=clamp((quay.y-5.722)/1.818,.0,1.);
      vec3 lightPool=vec3(.131,.082,.047)*(.52+.48*glowing);
      lit=vec3(.0018,.0021,.0048)+source*mix(vec3(.056,.043,.029),lightPool,w);
      `:kind==='bulb'?'lit=source*2.92;day=vec3(.578,.49,.376);':''}
      ${kind==='woven'?`
        vec2 q=vQuayUv*vec2(109.,113.);
        float detailV=1.-smoothstep(.31,1.693,length(fwidth(q)));
        float weave=sin(q.x*3.141592)*sin(q.y*3.141592);
        day*=vec3(1.087,1.16,1.249)*(.954+detailV*(.311+1.028*weave));
      `:''}
      ${kind==='glassware'?'float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);day=mix(vec3(.063,.083,.105),vec3(1.56,1.69,1.76),edge);lit+=vec3(.531,.357,.176)*edge;diffuseColor.a*=.38+1.65*edge;':''}
      ${finishQuay[kind]||''}
      ${courtLight(kind)}
      outgoingLight=mix(day,lit,nightBank);

      #include <opaque_fragment>
    `)
  }
}

export function cihelna(meshes,header){
  const deck=[...surveyShell(meshes,header),...easternCourt(meshes,header),...opposite(meshes,header),...inn(meshes,header),...eagle(meshes,header),...arsenal(meshes,header)]
  const group=new T.Group(),owners=[]
  group.name='Praha · Cihelná'
  const material={}
  for(const k of ['surface','tile','parkTile','parkWall','solid','lamp','plank','pane','courtPane','sign','letter','vestibule','cloth','bulb','woven','glassware','mirrorTop','steel',...Object.keys(finishQuay)]){
    const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
    m.name=group.name+' · '+k
    material[k]=m
  }
  for(const item of deck){
    const part=new T.Group(),b=masonry(part,material)
    part.name=group.name+' · '+item.id
    if(item.id==='75176'||item.id==='76126'){
      arsenalRoof(b,item)
      parkWalls(b,item)
    }else if(item.id==='76309'){
      eagleRoof(b)
    }else if(item.id==='76699'){
      innRoof(b,item)
      innWalls(b)
    }else if(item.id==='77227'||item.id==='77454'){
      oppositeRoof(b,item)
      if(item.id==='77227'){
        gardenFront(b)
        gardenBoundary(b)
      }
    }else if(item.id==='77079'||item.id==='77694'){
      eastRoof(b,item)
      eastWalls(b,item)
    }else{
      roof(b,item)
      if(item.id==='76402')houseWalls(b)
      else brickWalls(b,item)
    }
    b.finish()
    for(const node of part.children){
      node.name=node.material.name+' · '+item.id
      node.userData.municipalId=item.id
      node.castShadow=node.receiveShadow=true
    }
    group.add(part)
    owners.push([item.owner,part])
  }
  const portals=[false,true].map(clean=>{
    const part=new T.Group(),b=masonry(part,material)
    gateLeaves(b,clean)
    b.finish()
    for(const m of part.children){
      m.name=group.name+' · brána'
      m.userData.municipalId='77079'
      m.castShadow=m.receiveShadow=true
    }
    // Both views use the same hinge lines, piers and plan outline.
    if(!clean)owners.push([deck.find(s=>s.id==='77079').owner,part])
    group.add(part)
    return part
  })
  const terrace=new T.Group()
  terrace.name='Cihelná · terasa'
  const b=masonry(terrace,material)
  const close=new T.Group(),small=masonry(close,material)
  close.name='Cihelná · stůl'
  promenade(b)
  forecourt(b)
  ironwork(small,coverWords)
  cafe(b,small)
  furniture(b)
  yardPlanting(b,small)
  waterBasin(b)
  planters(b,small)
  b.finish()
  small.finish()
  terrace.add(close)
  material.glassware.transparent=true
  material.glassware.opacity=.33
  material.glassware.depthWrite=false
  for(const mesh of [...close.children,...terrace.children].filter(p=>p.isMesh)){
    mesh.castShadow=mesh.receiveShadow=true
    mesh.name=mesh.material.name
  }
  const diningRooms=[[service,trays],[tour,tourTrays]].map(([tables,stands],i)=>{
    const base=new T.Group(),detail=new T.Group()
    const b=masonry(base,material),small=masonry(detail,material)
    dining(b,small,tables,stands)
    b.finish()
    small.finish()
    for(const mesh of [...base.children,...detail.children]){
      mesh.name=mesh.material.name+' · '+(i?'panorama':'terasa')
      mesh.castShadow=mesh.receiveShadow=true
    }
    terrace.add(base)
    close.add(detail)
    return {tables,stands,base,detail,ao:tableShade(tables,stands)}
  })
  const contact={value:null}
  group.add(terrace)
  const winter=new T.Group(),weld=masonry(winter,material)
  winter.name='Cihelná · kavárna'
  coffeeFurniture(weld)
  weld.finish()
  for(const mesh of winter.children){
    mesh.castShadow=mesh.receiveShadow=true
    mesh.name=mesh.material.name+' · kavárna'
  }
  terrace.add(winter)
  const shop=new T.Group(),wares=new T.Group()
  const stallBase=masonry(shop,material),stock=masonry(wares,material)
  const benches=new T.Group(),seating=masonry(benches,material)
  seatingYard(seating,seating,false)
  seating.finish()
  for(const m of benches.children)m.castShadow=m.receiveShadow=true
  terrace.add(benches)
  seatingYard(stallBase,stock,true,offer)
  restaurantSigns(stallBase)
  stall(stallBase,stock)
  stallBase.finish();stock.finish()
  for(const mesh of [...shop.children,...wares.children]){
    mesh.castShadow=mesh.receiveShadow=true
    mesh.name=mesh.material.name+' · prodejna'
  }
  terrace.add(shop);close.add(wares)
  const courtShade={value:null}
  let usual,leafless,fair
  const market=['closed','summer'].map((k,i)=>{
    const g=new T.Group(),craft=masonry(g,material)
    const cover=summerCafe(craft,i===1,false)
    craft.finish()
    g.name='Cihelná · dvůr · '+k
    for(const mesh of g.children){
      mesh.castShadow=mesh.receiveShadow=true
      mesh.name=mesh.material.name+' · '+k
    }
    terrace.add(g)
    return {g,cover}
  })
  const trees=[false,true].map(summer=>{
    const stem=new T.Group(),tips=new T.Group(),b=masonry(stem,material),small=masonry(tips,material)
    branches(b,small,summer)
    if(summer){
      summerCrown(b,stem)
      creeper(b)
    }
    b.finish();small.finish()
    for(const m of [...stem.children,...tips.children]){
      if(!m.isInstancedMesh)m.name='Cihelná · větve'
      m.receiveShadow=true;m.castShadow=true
    }
    terrace.add(stem);close.add(tips)
    return {stem,tips,summer}
  })
  const weather={}
  for(const key of ['mesh','april','august','film','tour']){
    const g=new T.Group(),b=masonry(g,material)
    g.name='Cihelná · '+key
    const {foot,triangles,tents,parasols}=awnings(b,key)
    b.finish()
    for(const part of g.children){
      part.name=part.material.name+' · '+key
      part.castShadow=part.receiveShadow=true
    }
    g.userData={tents,parasols,posts:foot.length}
    weather[key]={g,foot,key,porch:key==='august'?market[1]:key==='april'?null:market[0],room:diningRooms[key==='tour'?1:0],canopy:triangles.map(tri=>({tri}))}
    terrace.add(g)
  }
  const terraceTour={value:0},courtSky={value:new T.Vector2()}
  let active
  function update(ref,camera,time=0){
    courtSky.value.set(camera?.userData?.courtDusk||0,time%1024)
    const eye=camera?.position
    close.visible=!eye||Math.hypot(eye.x+74,eye.y-4,eye.z+154)<64
    portals[0].visible=ref!=='brickTour'
    portals[1].visible=!portals[0].visible
    winter.visible=ref==='brickBare'
    shop.visible=wares.visible=ref==='brickTour'
    benches.visible=!shop.visible
    courtShade.value=winter.visible?leafless:shop.visible?fair:usual
    const summer=ref!=='brickBare'&&ref!=='brickApril'
    for(const p of trees)p.stem.visible=p.tips.visible=p.summer===summer
    const now=period(ref)
    if(active===weather[now])return
    terraceTour.value=now==='tour'?1:0
    active=weather[now]
    for(const p of market)p.g.visible=active.porch===p
    for(const entry of Object.values(weather))entry.g.visible=entry===active
    for(const entry of diningRooms)entry.base.visible=entry.detail.visible=entry===active.room
    contact.value=active.room.ao
  }
  update()
  const survey=flightIndex(owners)
  group.userData={buildings:deck.map(({id,slopes,faces,returns=[],flues=[],attic,wing,rolls=0})=>({id,slopes:slopes.length,returns:faces.length+returns.length,wing:wing.length,flues:flues.length,attic,rolls})),faces:survey.indices.length/3}
  async function add(parent,state,ground){
    const track=new T.Group(),pavement=masonry(track,material)
    parkPaving(pavement,ground)
    riverStair(pavement)
    riverStones(pavement,lawnHeight)
    parkFurniture(pavement)
    const shoots=new T.Group(),twigs=masonry(shoots,material)
    parkTrees(pavement,twigs)
    twigs.finish()
    for(const node of shoots.children){
      node.name='Praha · Park Cihelná · větve'
      node.castShadow=node.receiveShadow=false
    }
    group.add(shoots)
    pavement.finish()
    for(const node of track.children){
      node.name='Praha · Park Cihelná'
      node.receiveShadow=true
    }
    group.add(track)
    const {plate,stone,mirror,paving,arc,park,granite}=await loadPhotos({granite:parade,park:parkSheet,plate:charts,stone:flags,mirror:doors,paving:setts,arc:street})
    state.bankStreet={mirror,walk}
    material.letter.map=storeSign()
    material.letter.alphaTest=.202
    material.letter.needsUpdate=true
    material.letter.addEventListener('dispose',()=>material.letter.map.dispose())
    material.sign.map=lintel()
    material.sign.needsUpdate=true
    material.sign.addEventListener('dispose',()=>material.sign.map.dispose())
    paving.colorSpace=T.NoColorSpace
    paving.wrapS=paving.wrapT=T.RepeatWrapping
    paving.anisotropy=16
    material.sett.map=paving
    material.sett.needsUpdate=true
    arc.colorSpace=T.NoColorSpace
    arc.wrapS=arc.wrapT=T.RepeatWrapping
    arc.anisotropy=16
    material.sett.addEventListener('dispose',()=>{paving.dispose();arc.dispose()})
    material.pane.addEventListener('dispose',()=>mirror.dispose())
    stone.colorSpace=T.NoColorSpace
    stone.wrapS=stone.wrapT=T.RepeatWrapping
    stone.anisotropy=12
    stone.repeat.set(1/1.975,1/1.538)
    material.stone.addEventListener('dispose',()=>{stone.dispose();for(const entry of diningRooms)entry.ao.dispose()})
    plate.anisotropy=12
    usual=yardShade()
    leafless=yardShade(foregroundShade)
    fair=yardShade(stallShade)
    courtShade.value=winter.visible?leafless:shop.visible?fair:usual
    material.sett.addEventListener('dispose',()=>{usual.dispose();leafless.dispose();fair.dispose()})
    const shadows=parkShadow()
    material.parkPaving.addEventListener('dispose',()=>shadows.dispose())
    granite.colorSpace=T.NoColorSpace
    granite.wrapS=granite.wrapT=T.RepeatWrapping
    granite.anisotropy=12
    material.parkPaving.addEventListener('dispose',()=>granite.dispose())
    const lighting={...state,promenade:{value:granite},parkShade:{value:shadows},parkSheet:park,terraceTour,courtShade,courtSky,streetGrid:{value:arc}}
    group.add(lanternFlare(state,courtSky))
    for(const [key,m]of Object.entries(material))finish(key,m,lighting,plate,stone,contact,mirror)
    material.parkWall.addEventListener('dispose',()=>park.dispose())
    material.surface.addEventListener('dispose',()=>plate.dispose())
    parent.add(group)
  }
  const walk=(x,z)=>{
    const h=quayPoint(x,z)?.y??courtPoint(x,z)??lawnHeight(x,z)
    return h==null?h:Math.max(h,beachTop(x,z))
  }
  const blocks=(x,z)=>{
    const at=quayPoint(x,z,.165)
    return seatBack(x,z)||trunkTop(x,z,.192)>0||parkTop(x,z,.184)>0||doorstep(x,z,.157)>0||boundaryTop(x,z,.18)>0||gateBlock(x,z)||shop.visible&&stallTop(x,z,.187)>0||winter.visible&&foregroundTop(x,z,.18)>0||yardTop(x,z,.186,shop.visible)>0||coffeeTop(x,z,active.key,.187)>0||curbTop(x,z,.183)>0||museumTop(x,z,.184)>0||basinTop(x,z,.181)>0||!!at && (behindTable(x,z,.17,active.room.tables)||gardenTop(x,z,.18)>0||trayTop(x,z,.18,active.room.stands)>0||at.wall<.79||active.foot.some(([px,pz])=>(px-x)**2+(pz-z)**2<.294**2))
  }
  const height=(x,z)=>{
    const at=quayPoint(x,z,.115)
    const field=lawnHeight(x,z)
    if(field!=null)return Math.max(field,beachTop(x,z),parkTop(x,z,.028),trunkTop(x,z,.039))
    if(x< -130.2||x> -41||z< -258.03||z> -131)return -Infinity
    if(!at)return Math.max(doorstep(x,z,.035),boundaryTop(x,z,.035),shop.visible?stallTop(x,z):-Infinity,winter.visible?foregroundTop(x,z,.03):-Infinity,yardTop(x,z,.023,shop.visible),topAt(active.canopy,x,z),topAt(active.porch?.cover||[],x,z),coffeeTop(x,z,active.key),courtPoint(x,z)??-Infinity,curbTop(x,z,.02),museumTop(x,z),basinTop(x,z))
    let h=at.wall<.638?at.r.top(at.along-at.r.start,.04):at.y
    for(const [px,pz,y,top]of active.foot){
      const d2=(px-x)**2+(pz-z)**2
      if(d2<.056**2)h=Math.max(h,top)
      else if(d2<.191**2)h=Math.max(h,y+.092)
    }
    return Math.max(h,topAt(active.canopy,x,z,.044),gardenTop(x,z),trayTop(x,z,.01,active.room.stands),behindTable(x,z,.023,active.room.tables)?at.y+.946:-Infinity)
  }
  return {group,survey,add,walk,height,blocks,update}
}
