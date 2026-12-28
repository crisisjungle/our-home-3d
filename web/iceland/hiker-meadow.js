// Additional plants and loose aggregate for eye-height views. Terrain and
// bridges still own contact. Each patch is keyed to fixed east/north metres,
// so a return walk sees the same stones and the same wind-blown seed heads.
import * as T from 'three'
import {random,tau} from '../outside-art.js'
import {shared} from './light.js'
import {local,threshold,underHouse} from './mooring.js'
import {approachTile} from './yard.js'
import {fieldTile,inFieldSlot} from './field-lane.js'
import {treadDistance} from './ascent.js'
import {cottageSites} from './site-cottages.js'
import {overlookMask} from './overlook.js'
import {riverHeight} from './falls.js'
import {standAt} from './gate-cover.js'
import {driveEdge} from './rill.js'

const {smoothstep:ramp,clamp}=T.MathUtils
const cottages=cottageSites.map(({e,n,w,half,angle})=>({e,n,w,half,c:Math.cos(angle),s:Math.sin(angle)}))
const width=3.12,steps=12,extent=4,diameter=2*extent+1
const rootsPerTile=steps*steps
const slots=diameter*diameter

// The compacted strip already has individual stones in the surveyed
// verge mesh. Keep loose gravel concentrated outside its two worn lines.
function looseStone(e,n){
  if(e< -13||e>19||n< -49||n> -10)return 1
  const x=e-.19,z=n+27.5,s=.584*x-.81175*z
  if(s< -12||s>19)return 1
  const lateral=.81175*x+.584*z+.86+1.41*ramp(s,4,16)
  const track=1-ramp(Math.abs(lateral),1.37,2.56)
  const wheel=1-ramp(Math.abs(Math.abs(lateral)-1.056),.09,.39)
  return 1-(.62*track+.28*wheel)*ramp(s,-12,-1)*(1-ramp(s,14,19))
}

// A third of the first 30 m is a disused, compressed strip, painted on
// the grass mesh. Keep the width and shift from yard.js (DJI 0822 / 0809).
function turnout(e,n){
  const x=e-.19,z=n+27.5,s=.584*x-.81175*z,y=.81175*x+.584*z
  if(s< -16||s>24.4||y< -7||y>8.9)return 0
  const bend=.86+1.41*ramp(s,4,16)
  const shift=bend+(2.23*(1-ramp(s,14.5,32))+.124-.04*(s-20.4)-bend)*ramp(s,15,20)
  const join=ramp(s,16,23)
  const track=Math.abs(y+shift+.33*(1-join))
  const lane=(1-ramp(track,1.58-.36*join,2.79-.35*join))*ramp(s,-15.8,-4.3)*(1-ramp(s,22,24.3))
  const fan=Math.hypot(.217*(s-7.54),.36*(y-1.81-.23*(s-6)))
  const straight=Math.abs(y-clamp(.27-.149*s,.16,1.34))
  const shoulder=(1-ramp(straight,.51,1.96))*ramp(s,-15.94,-3.4)*(1-ramp(s,4.4,7.8))
  return Math.max(lane,1-ramp(fan,.57,1.48),shoulder)
}
// Positive values mark wear. A negative value excludes the site entirely,
// including the concrete aprons and the timber decks around each cottage.
function wear(e,n,paths){
  if(e> -13&&e<19&&n> -49&&n< -10)return turnout(e,n)
  // The parking lot and the turnoff to Hálsaból share the last 512
  // rows of the same atlas. The latter is compressed along the east axis.
  const turn=e> -7&&e<70&&n>259&&n<339
  if(turn||e> -96&&e<0&&n>124&&n<316&&(e< -22||n<225)){
    const x=turn?n-155:n-124,z=turn?114-.54*e:e+96
    const k=2*(Math.floor(4*x)+768*(1536+Math.floor(4*z)))
    if(paths[k]>131||paths[k+1]>109)return -1
    return Math.max(ramp(Math.max(paths[k],paths[k+1]),23,112),1-ramp(driveEdge(e,n),-.36,.438))
  }
  const edge=driveEdge(e,n)
  if(edge<.438&&n<429)return 1-ramp(edge,-.36,.438)
  if(n<366||n>895||e< -920||e>195)return 0
  if(n>392&&n<656&&e> -24&&e<161){
    const d=treadDistance(e,n)
    return 1-ramp(d,-.11,.224)
  }
  for(const house of cottages){
    const [x,z]=local(house,e,n)
    if(x> -house.w*.5-2.48&&x<house.w*.5+.21&&z> -house.half-3.45&&z<house.half+2.07)return -1
  }
  // The same 25 cm packed drive and parking mask as the ground pass.
  if(e< -500)[e,n]=e> -731.5&&n>508?approachTile(e,n):[n-648,e+1264]
  else if(e< -154&&e> -326&&n>692&&n<893)[e,n]=fieldTile(e,n)
  else if(e< -170||e< -109&&n<557||inFieldSlot(e,n))return 0
  const i=Math.floor(4*(e+196)),j=Math.floor(4*(n-367))
  if(i<0||i>=768||j<0||j>=1536)return 0
  const k=(j*768+i)*2
  return paths[k]>76?-1:Math.max(ramp(paths[k],0,76),1-ramp(edge,-.36,.438))
}

function vegetation(){
  const rnd=random(52591),pos=[],form=[],index=[]
  // Alternating bent ribbons. Some of last year's longer straw lies flat
  // between the young leaves. Position.y is progress along a blade.
  for(let i=0;i<23;i++){
    const angle=i*2.399963+.463*rnd(),dist=.121*Math.sqrt(rnd())
    const pale=i%7===0,seed=i===0
    const tall=seed?1.38:pale?.21+.16*rnd():.39+.65*rnd()
    const bow=seed?.124:pale?1.32:.23+.79*rnd()
    const size=seed?.00187:pale?.003:.00233+.00394*rnd()
    const tone=seed?.77:pale?.92:rnd()*.78
    function pt(w,h,d=0,col=tone){
      pos.push(w,h,d)
      form.push(angle,dist,tall,col)
    }
    const first=pos.length/3
    pt(-size,0);pt(size,0)
    pt(-.61*size,.565,.297*bow);pt(.62*size,.556,.278*bow)
    pt(.0006,1,bow)
    index.push(first,first+1,first+2,first+1,first+3,first+2,first+2,first+3,first+4)
    if(seed){
      const k=pos.length/3
      pt(0,.77,.596*bow,1.2);pt(-.003,.91,.814*bow,1.2);pt(.003,.91,.814*bow,1.2)
      pt(.0006,1.091,1.16*bow,1.2);pt(0,.894,.77*bow,1.2);pt(0,.91,1.02*bow,1.2)
      index.push(k,k+1,k+2,k+1,k+3,k+2,k,k+4,k+5,k+3,k+4,k+5)
      // A few clusters of five-petalled yellow flowers on the damp bank.
      // The centre and stigma grow on the same bent culm as the seed tip.
      const centre=pos.length/3
      pt(0,1,bow,2.01)
      for(let p=0;p<10;p++){
        const a=p*tau/10,r=p%2?.061:.091
        pt(.168*r*Math.cos(a),1+.42*r+.015*Math.cos(a),bow+r*Math.sin(a),2.97)
        index.push(centre,centre+1+p,centre+1+(p+1)%10)
      }
    }
  }
  // Blend the valley's pre-integrated sedge between blades. Three bowed
  // strips retain coverage where individual shoots project below 1 px.
  for(let i=0;i<3;i++){
    const a=i*2.0944+.23*rnd()
    for(let j=0;j<3;j++)for(let k=0;k<3;k++){
      const x=k-1,t=pos.length/3
      pos.push(.283*x,.71*j,-.058*x*x)
      form.push(a,.052,1,-1)
      if(j*k)index.push(t,t-1,t-4,t,t-4,t-3)
    }
  }
  return {pos,form,index}
}

function aggregate(){
  const pos=[],form=[],index=[],rnd=random(6498)
  // A half-buried broken basalt chip with a chipped oblique shoulder.
  const ring=6
  for(let j=0;j<3;j++)for(let i=0;i<ring;i++){
    const a=tau*(i+.25*rnd())/ring+.23*j,r=(.73+.36*rnd())*(j===2?.61:1)
    pos.push(r*Math.sin(a),j===0?-.56:j===1?.074+.105*rnd():.33+.211*rnd(),.746*r*Math.cos(a))
    form.push(.741+.416*rnd(),0,0,0)
    const u=j*ring+i,v=j*ring+(i+1)%ring
    if(j)index.push(u-ring,v-ring,u,v-ring,v,u)
    if(j===2)index.push(u,v,3*ring)
  }
  pos.push(.148,.603,.08);form.push(.91,0,0,0)
  // A feathered contact patch on the same terrain tangent as the stone.
  const centre=pos.length/3
  pos.push(0,0,0);form.push(0,1,0,0)
  for(let i=0;i<8;i++){
    const a=tau*i/8
    pos.push(1.64*Math.sin(a),0,1.25*Math.cos(a));form.push(0,1,0,0)
    index.push(centre,centre+1+i,centre+1+(i+1)%8)
  }
  return {pos,form,index}
}

const vertex=`
  uniform float seconds,autumn,harvest;
  attribute vec4 root,lean,form;
  varying vec3 p,N;
  varying vec2 blade;
  varying vec4 detail;
  void main(){
    float dist=length(cameraPosition-root.xyz);
    float spin=lean.z*6.283185;
    #ifdef AGGREGATE
      float scale=1.-smoothstep(4.6,8.2,dist);
      float mass=root.w*scale;
      vec2 axis=vec2(cos(spin),sin(spin));
      vec2 side=vec2(-axis.y,axis.x);
      vec2 p2=(axis*position.x+side*position.z)*mass;
      float h=position.y*mass;
      p=root.xyz+vec3(p2.x,h+dot(p2,lean.xy)-.0016,p2.y);
      N=vec3(-lean.x,1.,-lean.y);
      detail=vec4(position.y,lean.w,form.x,scale);
      if(form.y>0.){
        p.y+=.0034;
        detail=vec4(-1.,position.x,1.32*position.z,scale);
      }
    #else
      float scale=1.-smoothstep(5.61+2.1*lean.z,10.74+1.63*lean.z,dist);
      float mass=root.w*scale;
      bool flower=lean.w>1.&&autumn+harvest<.45;
      if((form.w>2.&&!flower)||(form.w>1.1&&form.w<2.&&flower)){
        gl_Position=vec4(0.,0.,2.,1.);
        return;
      }
      float a=form.x+spin;
      vec2 axis=vec2(cos(a),sin(a)),side=vec2(-axis.y,axis.x);
      vec2 anchor=axis*form.y;
      float wave=sin(.838*root.x-.889*root.z+1.995*seconds)+.35*sin(2.48*root.z+2.94*seconds);
      float flex=position.y*position.y;
      float sway=(.306+.116*wave+.137*sin(spin))*(form.z>1.1?.49:1.);
      float h=mass*form.z*position.y;
      vec2 bow=mass*(vec2(-1.,1.)*flex*sway+position.z*axis);
      vec2 width=side*position.x*(1.+.32*smoothstep(2.2,6.,dist));
      if(form.w<0.){
        float row=floor(4.*fract(.61*spin+.37*form.x));
        blade=vec2(.5+position.x/.566,.25*(.029+.655*position.y+row));
        bow=axis*position.z+mass*vec2(-1.,1.)*flex*.577*sway;
        width=side*position.x;
      }else blade=vec2(0.);
      vec2 t=bow+width+anchor;
      p=root.xyz+vec3(t.x,h+dot(lean.xy,t)-.009,t.y);
      N=vec3(.415*axis.x-lean.x,1.,.415*axis.y-lean.y);
      detail=vec4(position.y,lean.w>1.?lean.w-2.:lean.w,form.w,lean.z);
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fragment=shared+`
  uniform vec3 craft;
  uniform float flying;
  uniform sampler2D bankPhoto;
  uniform sampler2D sedge;
  varying vec2 blade;
  varying vec4 detail;
  void main(){
    vec3 ray=p-cameraPosition,n=normalize(N);
    float d=length(ray);
    vec3 c;
    float opacity=1.;
    #ifdef AGGREGATE
      if(detail.x<-.9){
        float shade=.64*detail.w*(1.-smoothstep(.542,1.48,length(detail.yz)));
        if(shade<.031)discard;
        gl_FragColor=vec4(.022,.018,.015,shade);
        return;
      }
      vec3 face=normalize(cross(dFdx(p),dFdy(p)));
      if(dot(face,ray)>0.)face=-face;
      n=normalize(mix(n,face,.77));
      c=mix(vec3(.039,.038,.036),vec3(.219,.201,.173),detail.y);
      c*=detail.z*(.376+.752*smoothstep(-.119,.418,detail.x))*(.71+.63*noise(132.*p.xz));
    #else
      float tone=detail.z,husk=step(1.1,tone);
      if(tone<0.){
        vec3 q=texture2D(sedge,blade,-.375).rgb;
        opacity=.91*smoothstep(.12,.912,q.r)*smoothstep(.035,.24,detail.x)*smoothstep(.024,.162,.5-abs(blade.x-.5));
        if(opacity<.049)discard;
        tone=q.g/q.r;
        husk=q.b/q.r;
      }
      float top=smoothstep(.035,.989,detail.x);
      float mixin=smoothstep(.254,1.003,.71*detail.y+.46*tone+.277*(detail.w-.54));
      vec3 leaf=mix(vec3(.274,.389,.096),vec3(.577,.486,.249),mixin);
      vec2 b=bankUV(vec2(-p.x,p.z));
      if(all(greaterThan(b,vec2(.009)))&&all(lessThan(b,vec2(.991)))){
        vec4 sampled=texture2D(bankPhoto,b,-.36);
        leaf=mix(leaf,sampled.rgb,.324*smoothstep(.34,.88,sampled.a));
      }
      leaf+=vec3(.076,.082,.051)*(top-.36);
      c=pow(clamp(leaf,.023,.871),vec3(2.17));
      c*=.469+.714*top;
      c*=.787+.348*detail.w+.337*tone;
      c=mix(c,vec3(.328,.289,.118),.44*husk);
      if(tone>2.)c=mix(vec3(.817,.334,.007),vec3(.976,.773,.018),tone-2.);
      opacity*=1.-smoothstep(5.2,12.42,d);
      if(opacity<.045)discard;
    #endif
    vec3 lit=surface(pastureTint(c),n,.923)*shipShadow(p,craft,flying);
    gl_FragColor=vec4(air(lit,ray/d,d),opacity);
    #include <colorspace_fragment>
  }
`

// A small torus of independent tiles. Repack contiguous ranges on
// crossing a tile boundary. Two instanced draws, no per-plant Object3Ds,
// no local light maps or image downloads, and no new textures per visit.
function batch(parent,uniforms,src,pebbles){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(src.pos,3))
  geometry.setAttribute('form',new T.Float32BufferAttribute(src.form,4))
  geometry.setIndex(src.index)
  const material=new T.ShaderMaterial({
    defines:pebbles?{AGGREGATE:1}:{},uniforms,vertexShader:vertex,
    fragmentShader:fragment,side:T.DoubleSide,transparent:true,forceSinglePass:true
  })
  const data=new T.InstancedInterleavedBuffer(new Float32Array(8*rootsPerTile*slots),8)
  data.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('root',new T.InterleavedBufferAttribute(data,4,0))
  geometry.setAttribute('lean',new T.InterleavedBufferAttribute(data,4,4))
  geometry.instanceCount=0
  const mesh=new T.Mesh(geometry,material)
  mesh.name=pebbles?'近地 · 路肩砾石':'近地 · 伏草与新穗'
  mesh.userData.prepareArrival=true
  mesh.frustumCulled=false
  parent.add(mesh)
  function apply(tiles){
    let count=0
    for(const tile of tiles){
      const roots=pebbles?tile.pebbles:tile.grass
      data.array.set(roots,count)
      count+=roots.length
    }
    geometry.instanceCount=count/8
    mesh.visible=count>0
    if(!count)return
    data.clearUpdateRanges();data.addUpdateRange(0,count);data.needsUpdate=true
  }
  return {apply,dispose(){geometry.dispose();material.dispose()}}
}

function fill(slot,paths,terrain,uniforms,site,deadline){
  const {u,v,rnd}=slot
  const roots=slot.grass,chips=slot.pebbles
  const atlas=uniforms.yardPaths.value.image.data,field=uniforms.grass.value.image.data
  const coverGrid=uniforms.gateCover.value.image.data
  const height=terrain.elevation
  while(slot.next<rootsPerTile){
    if(slot.next%8===0&&slot.next&&performance.now()>=deadline)return
    const i=slot.next%steps,j=Math.floor(slot.next++/steps)
    const e=width*(u+(i+rnd())/steps),n=width*(v+(j+rnd())/steps)
    if(site){
      const [x,z]=local(site,e,n)
      if(underHouse(site,x,z)||z< -7.4&&z> -site.end-1.03&&Math.abs(x-threshold)<.932)continue
    }
    const ground=height(e,n)
    if(ground<.52||ground>358)continue
    if(overlookMask(e,n)||e<108&&e>-78&&n> -35&&n<58&&ground<riverHeight(e,n)+.04)continue
    const track=wear(e,n,atlas)
    if(track<0)continue
    const sx=(height(e-.048,n)-ground)/.048,sz=(height(e,n+.048)-ground)/.048
    const steep=Math.hypot(sx,sz)
    if(steep>.955)continue
    const surface=paths.sample(e,n)
    const trail=surface.kind==='path'
    if(surface.h<surface.wet+.125||surface.h-ground>.106||!trail&&surface.kind!=='grass')continue
    const y=surface.h
    const hummock=.23*Math.sin(.974*e+1.58*n)+.179*Math.cos(1.33*n-.64*e)+.154*Math.cos(e*4.53+n*2.46)
    const fine=.174*Math.sin(9.052*e-8.59*n)+.185*Math.sin(8.92*n+6.87*e)
    const fen=e>=-112&&e<400&&n>=-208&&n<304
    const cell=4*(Math.floor((e+112)*1.5)+Math.floor((n+208)*1.5)*768)
    const cover=fen?field[cell+1]/255:0
    const lawn=e> -168&&n>557&&e< -52&&n<675
    const near=fen&&n<67&&e<100
    const bank=near&&e> -48&&e<99&&n> -19&&n<33
    const k=standAt(e,n)
    const biomass=k<0?0:(coverGrid[k]-128)/252
    const relief=k<0?0:(coverGrid[k+1]-128)/252
    const age=clamp((lawn?.245:bank?.209:near?.428:.417)+.37*hummock+.32*fine+
      (fen?.193*(field[cell+2]/255-.5):0)-.52*biomass+.17*relief,.01,1)
    const bare=trail?1:Math.max(track,1-ramp(y,.47,2.73),ramp(y,125,293))
    const turf=(1-ramp(bare+.22*fine,.09,.85))*(1-ramp(steep,.572,.971))
    const density=clamp((near?.727:.81)+.242*cover+.57*hummock+.39*fine+1.04*biomass-.25*relief,.06,1)*turf
    if(!trail&&rnd()<density){
      const h=clamp((bank?.18:.134)+.048*cover+.131*hummock+.052*fine+.094*(rnd()-.5)+.113*biomass,.055,.299)
      const flower=y<96&&biomass>-.23&&hummock-.5*fine>.06&&rnd()<(bank?.217:near?.031:.017)
      roots.push(-e,y,n,h*(.57+.43*turf),sx,sz,rnd(),flower?2+age:age)
    }else if(rnd()<looseStone(e,n)*(trail?.086:.016+.75*bare+.11*(.52-hummock)+.53*Math.max(0,-biomass)+.17*Math.abs(relief))){
      const r=(.008+.038*rnd()**3)*(trail?.641:.9+.19*rnd()+.26*Math.abs(relief))
      chips.push(-e,y,n,r,sx,sz,rnd(),clamp(rnd()**1.6+.35*relief,0,1))
    }
  }
}
const cycle=x=>(x%diameter+diameter)%diameter
export function hikerMeadow(scene,uniforms,terrain){
  const group=new T.Group()
  group.name='徒步 · 草叶与碎石';group.visible=false
  const blades=batch(group,uniforms,vegetation(),false),grit=batch(group,uniforms,aggregate(),true)
  scene.add(group)
  const tiles=Array.from({length:slots},()=>({grass:[],pebbles:[]}))
  let lastSite,lastFlow
  const pending=[]
  function update(eye,paths,site,flow=1){
    group.visible=!!paths
    if(!paths)return
    const e=-eye.position.x,n=eye.position.z
    const u=Math.floor(e/width),v=Math.floor(n/width)
    pending.length=0
    for(let j=v-extent;j<=v+extent;j++)for(let i=u-extent;i<=u+extent;i++){
      const tile=tiles[cycle(j)*diameter+cycle(i)]
      if(tile.u!==i||tile.v!==j||lastSite!==site||lastFlow!==flow){
        tile.u=i;tile.v=j;tile.next=0
        tile.grass.length=tile.pebbles.length=0
        tile.rnd=random(Math.imul(i+17103,73856093)^Math.imul(j-37711,19349663))
      }
      if(tile.next===rootsPerTile)continue
      const d=(i+.5-e/width)**2+(j+.5-n/width)**2
      pending.push({tile,d})
    }
    if(!pending.length)return
    lastSite=site;lastFlow=flow
    pending.sort((a,b)=>a.d-b.d)
    // A single patch at the bridge can intersect many pieces of
    // ironwork, masonry and water. Yield inside it and resume the same seed.
    const deadline=performance.now()+2.28
    for(const {tile} of pending){
      fill(tile,paths,terrain,uniforms,site,deadline)
      if(performance.now()>=deadline)break
    }
    blades.apply(tiles);grit.apply(tiles)
  }
  function dispose(){
    blades.dispose();grit.dispose()
    group.removeFromParent();group.clear()
  }
  return {group,update,dispose}
}
