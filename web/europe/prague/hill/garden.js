import {DoubleSide,MeshLambertMaterial,ShapeUtils,Vector2} from 'three'
import {frame,mix} from '../vitus/mesh.js'
import {frames} from './mask.js'
import {tree,root} from './crown.js'
import tubs from './garden.json'

const f=frames.H0
const tubCentres=tubs.palms.map(([u,d])=>f.plan(u,d))
const pots=tubs.vases.map(([u,d])=>f.plan(u,d))
const bins=tubs.bins.map(([u,d])=>f.plan(u,d))
const posts=[[.14,.161],[2.24,1.106],[4.255,.16]].map(p=>frames.S6.plan(...p))
const seats=tubs.seats.map(([a,c])=>frame(f.plan(...a),f.plan(...c)))
const near=(x,z,r)=>p=>(p[0]-x)**2+(p[1]-z)**2<r*r

// The outer brick plinth is wider at the ground than the LoD2 cornice.
// Use just its measured foot. The old flower display is not a barrier.
function batter(x,z){
  const t=frames.L0
  const u=(x-t.a[0])*t.dx+(z-t.a[1])*t.dz
  const d=(z-t.a[1])*t.dx-(x-t.a[0])*t.dz
  return u>=-.886&&u<=t.w+.835&&d>=-3.039&&d<.999-.031*u
}
export function hillObstacle(x,z){
  if(x< -752||x> -688||z< -436||z> -361)return false
  if(near(x,z,.462)(root))return true
  if(posts.some(near(x,z,.308)))return true
  if(batter(x,z)||tubCentres.some(near(x,z,.524))||pots.some(near(x,z,.483))||bins.some(near(x,z,.392)))return true
  for(const p of seats){
    const a=x-p.a[0],c=z-p.a[1]
    const u=a*p.dx+c*p.dz,d=c*p.dx-a*p.dz
    if(u>-.194&&u<p.w+.194&&d>-.298&&d<.681)return true
  }
  return false
}

// Registered material rectangles from the two orthophotos. The signs
// of the UV coordinates follow the U,D axes in hill_garden.py. Reflect
// at the edges so the first and last source texels meet. No generated
// grit or loops of pasted people in the horizontal texture.
const sample=[
  'vec3 readGround(vec2 p, float n) {',
  '  vec2 uv=abs(fract(p*.5)*2.-1.);',
  '  vec2 unit=vec2(.976,.08325);',
  '  vec2 pos=uv*unit+vec2(.012,.00525+n*.09375);',
  '  return textureGrad(map,pos,dFdx(p)*unit,dFdy(p)*unit).rgb;',
  '}'].join('\n')
const paving=[
  'vec2 q=vMapUv;',
  'vec3 u=readGround(q/vec2(4.59,2.40),0.);',
  'vec3 v=readGround(q/vec2(10.23,6.26),1.);',
  'vec3 grass=readGround(q/vec2(2.133,2.077),2.);',
  'vec3 fine=readGround(vec2(q.y,-q.x)/vec2(2.292,2.49),3.);',
  'vec3 second=readGround(vec2(.638*q.x+.77*q.y,.77*q.x-.638*q.y)/1.322,3.);',
  'float contrast=dot(fine,vec3(.225,.696,.079))-.362;',
  'float nearCloud=dot(second,vec3(.225,.696,.079))-.362;',
  'vec3 p=mix(u,fine,.16)*(.862+contrast*.522+nearCloud*.391);',
  'vec2 px=(q-vec2(-52.,23.))*20.;',
  'vec2 court=clamp((px-vec2(160.,-792.))/vec2(640.,1024.),vec2(.007,.383),vec2(.993,.993));',
  'vec3 slab=texture2D(map,court).rgb;',
  'float courtEdge=q.y+.1755*q.x-27.143;',
  'p=mix(p,(slab*.899+.052*v)*(.981+.312*nearCloud),1.-smoothstep(-.029,.028,courtEdge));',
  'float border=q.x-.193*q.y+15.03;',
  'float grassField=smoothstep(.009,.051,border)*smoothstep(32.,32.125,q.y);',
  'grassField=max(grassField,smoothstep(778.,784.,px.x)*(1.-smoothstep(177.,181.,px.y)));',
  'p=mix(p,grass*(.947+.566*contrast),grassField);',
  'float edgeShade=1.-.063*(1.-smoothstep(.03,.12,abs(border)))*step(32.,q.y);',
  'float contact=texture2D(map,clamp((px+vec2(0.,360.))/vec2(980.,1140.),vec2(0.),vec2(1.))).a;',
  'diffuseColor.rgb*=max(vec3(.01),p*edgeShade*contact);'
].join('\n')

export function gravel(map,state){
  const m=new MeshLambertMaterial({map,vertexColors:true,side:DoubleSide})
  m.name='Pražský hrad · Na Valech'
  m.polygonOffset=true
  m.polygonOffsetUnits=-2
  m.polygonOffsetFactor=-1
  m.customProgramCacheKey=()=> 'hill/terrace/1'
  m.onBeforeCompile=shader=>{
    shader.uniforms.gardenNight=state.night
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_pars_fragment>',
      '#include <map_pars_fragment>\nuniform float gardenNight;\n'+sample)
      .replace('#include <map_fragment>',paving)
      .replace('#include <opaque_fragment>',[
        'vec3 sun=.74*outgoingLight+.42*diffuseColor.rgb;',
        'vec3 dusk=diffuseColor.rgb*vec3(.081,.047,.027)+.24*outgoingLight;',
        'outgoingLight=mix(sun,dusk,gardenNight);',
        '#include <opaque_fragment>'].join('\n'))
  }
  m.addEventListener('dispose',()=>map.dispose())
  return m
}

// Measured limits of the unobstructed terrace, in the summer plan.
// Do not displace or replace the underlying terrain. The overlay is
// clipped against each of its triangles and carries the same heights.
const limits=[[244,211],[276,57],[197,-97],[384,-205],[578,-272],[704,-297],
  [808,-342],[804,48],[1050,49],[1042,139],[919,178],[884,187],
  [946,409],[957,575],[964,706],[896,730],[763,749],
  [549,765],[449,708],[422,623],[332,587],[286,461],[274,333],[232,274]]
const polygon=limits.map(([u,v])=>new Vector2(u*.05-52,v*.05+23))
const wedges=ShapeUtils.triangulateShape(polygon,[]).map(ids=>ids.map(i=>polygon[i]))
function cut(points,a,c){
  const u=c.x-a.x,d=c.y-a.y
  const dist=p=>u*(p[1]-a.y)-d*(p[0]-a.x)
  if(!points.length)return points
  let last=points.at(-1),v=dist(last)
  const next=[]
  for(const p of points){
    const w=dist(p)
    if(w*v<0)next.push(last.map((n,j)=>mix(n,p[j],v/(v-w))))
    if(w>=0)next.push(p)
    last=p
    v=w
  }
  return next
}
function terrace(b,{position:p,indices:id}){
  const vertex=i=>{
    const a=p[i]-f.a[0],c=p[i+2]-f.a[1]
    return [a*f.dx+c*f.dz,c*f.dx-a*f.dz,p[i+1]]
  }
  const pos=q=>f(q[0],q[2],q[1])
  let area=0
  for(let i=0;i<id.length;i+=3){
    const a=id[i]*3,c=id[i+1]*3,d=id[i+2]*3
    if(Math.min(p[a],p[c],p[d])> -683||Math.max(p[a],p[c],p[d])< -752||
       Math.min(p[a+2],p[c+2],p[d+2])> -361||Math.max(p[a+2],p[c+2],p[d+2])< -436)continue
    const tri=[vertex(a),vertex(c),vertex(d)]
    for(const [v1,v2,v3]of wedges){
      const clipped=cut(cut(cut(tri,v1,v2),v2,v3),v3,v1)
      for(let j=2;j<clipped.length;j++){
        const face=[clipped[0],clipped[j-1],clipped[j]]
        const [[x,z],[u,v],[s,t]]=face
        const m=Math.abs((u-x)*(t-z)-(v-z)*(s-x))*.5
        if(!(m>.000001))continue
        area+=m
        b.face('ground',...face.map(pos),null,1,face.map(q=>[q[0],q[1]]))
      }
    }
  }
  return area
}

const coal=[.027,.032,.037],iron=[.057,.057,.059],wood=[.351,.174,.087]
const terracotta=[.462,.192,.104],ceramic=[.624,.301,.166],ash=[.103,.132,.139]
function bench(b,t,walk){
  const ground=(u,d)=>walk(...t.plan(u,d))
  const top=ground(t.w*.5,.206)+.453
  for(const u of [.189,t.w-.189]){
    for(const d of [.027,.434]){
      const g=ground(u,d)
      b.line('work',t(u,g-.038,d),t(u,top-.05,.101+d*.62),.029,7,coal)
      b.prism('work',t,u-.047,u+.047,g-.037,g+.047,d-.046,d+.046,iron)
    }
    b.prism('work',t,u-.037,u+.037,top-.114,top-.044,-.008,.469,coal)
    b.line('work',t(u,top-.066,.058),t(u,top+.398,-.072),.027,6,iron)
  }
  for(let j=0;j<4;j++){
    b.prism('work',t,0,t.w,top-.043,top,.045+j*.11,.144+j*.11,wood)
  }
  for(let j=0;j<2;j++){
    const d=.004-.04*j
    b.prism('work',t,0,t.w,top+.14+.134*j,top+.257+.134*j,d,d+.037,wood)
  }
}
function vessel(b,point,walk,up){
  const [x,z]=point,y=walk(x,z)
  const profile=up?
    [[-.027,.13],[.026,.141],[.235,.221],[.279,.265],[.352,.261],[.352,.212],[.168,.13],[.166,.012]]:
    [[-.034,.277],[.021,.268],[.091,.265],[.114,.246],[.319,.151],[.374,.142],[.375,0]]
  b.lathe('work',x,y,z,profile,11,terracotta)
  const edge=up?.347:.094,r=up?.265:.267
  b.lathe('work',x,y,z,[[edge-.032,r],[edge,r+.007],[edge+.011,r]],11,ceramic)
  if(up)b.lathe('work',x,y,z,[[.255,.221],[.258,0]],11,[.088,.038,.012])
}

function palm(b,point,walk,id){
  const [x,z]=point,y=walk(x,z)
  const ring=(profile,shade)=>b.lathe('work',x,y,z,profile,11,shade)
  ring([[-.041,.236],[.024,.246],[.46,.28],[.542,.271],[.562,.249]],wood)
  ring([[.545,.26],[.546,.008]],[.048,.029,.012])
  for(const h of [.08,.427,.523]){
    const r=h<.1?.262:.289
    ring([[h-.022,r],[h+.014,r],[h+.014,r-.029]],iron)
  }
  const h=1.002+.097*Math.cos(1.646*id)
  ring([[.519,.096],[.736,.089],[h,.146]],[.114,.085,.032])
  const greens=[[.027,.081,.024],[.043,.105,.027],[.063,.135,.036],[.106,.165,.043]]
  // The small palms in A24 are held in wooden tubs. Pad the curved
  // central rachis with paired, pointed leaflets. Angle and height
  // vary by tier. No opacity planes or view-facing photographs.
  for(let j=0;j<13;j++){
    const phase=id*.927+j*2.39996,a=Math.cos(phase),c=Math.sin(phase)
    const length=(j<8?1.083:.724)+.111*Math.sin(j*1.84+id)
    const rise=j<8?.582:.814,fall=j<8?.441:.191
    const at=(t,s=0,depth=0)=>{
      const r=t*length
      return [x+a*r-c*s,y+h+rise*(2*t-t*t)-fall*t*t+depth,z+c*r+a*s]
    }
    const pts=[0,.21,.43,.65,.848,1].map(t=>at(t))
    b.rail('work',pts,t=>.016-.011*t,3,greens[(j+1)%4])
    for(let k=0;k<9;k++){
      const t=.104+k*.092,span=(.068+.154*Math.sin(t*Math.PI))*length
      for(const sign of [-1,1]){
        const p=at(t),q=at(t+.115,sign*span*.515,.043),r=at(t+.189,sign*span,-.063)
        const tint=greens[(j*3+k+id)%4]
        b.face('work',p,q,r,at(t+.105,sign*.016,-.006),tint)
      }
    }
  }
}
export function garden(b,terrain,walk){
  const area=terrace(b,terrain)
  tree(b,walk)
  for(const seat of seats)bench(b,seat,walk)
  for(const [i,p]of pots.entries())vessel(b,p,walk,i===5||i===7)
  for(const [i,p]of tubCentres.entries())palm(b,p,walk,i)
  for(const [x,z]of bins){
    const y=walk(x,z)
    b.lathe('work',x,y,z,[[-.023,.19],[.707,.197],[.721,.22],[.788,.213],[.789,.1]],9,ash)
    b.lathe('work',x,y,z,[[.78,.147],[.781,.002]],9,coal)
  }
  return {area,palms:tubCentres.length,vases:pots.length,benches:seats.length,bins:bins.length,crown:tubs.leaves.length}
}
