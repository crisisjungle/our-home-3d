import * as T from 'three'
import {gates} from './gates.js'
import {townHall} from './townhall.js'
import {art} from './details/index.js'
import {frame,masonry,mix,TAU} from './vitus/mesh.js'

// The measured western tower baseline, identical to the one in vitus.py.
// d is a distance west of the central pair of bronze doors, u is south.
const long=20.4/Math.hypot(20.4,7.68),short=7.68/Math.hypot(20.4,7.68)
const portal=frame([-832.24,-467.56],[-832.24+short,-467.56+long])
const stairs=[
  [7.32,72.834,5.41],[6.89,73.006,5.38],[6.46,73.178,5.37],[4.74,73.336,2.617],
]
export function approach(x,z){
  x+=832.24
  z+=467.56
  if(Math.abs(x)>10||Math.abs(z)>10)return null
  const d=-x*long+z*short,a=Math.abs(x*short+z*long+.076)
  if(d>7.32||a>5.41)return null
  // Keep the central stone mullion and the splayed archivolt solid.
  const limit=a<.593?4.377:3.957+Math.max(0,a-1.78)*.976
  if(d<Math.min(5.98,limit))return null
  for(let i=stairs.length-1;i>=0;i--){
    const [far,h,w]=stairs[i]
    if(d<=far&&a<=w)return h
  }
  return null
}

function staircase(b){
  const f=portal
  for(let j=0;j<stairs.length;j++){
    const [edge,h,w]=stairs[j]
    const zero=j?stairs[j-1][1]-.01:72.49
    const lo=-w-.076,hi=w-.076,near=3.52
    const n=j===3?4:8
    for(let i=0;i<n;i++){
      const s=mix(lo,hi,i/n),t=mix(lo,hi,(i+1)/n)
      const shade=.97+.046*Math.cos(i*5.17+j)
      b.grid('thresholdStone',2,1,(u,v)=>f(mix(s,t,u),mix(zero,h-.017,v),edge),
        (u,v)=>[(u+i)/n,v],shade*.71)
      b.grid('thresholdStone',2,1,(u,v)=>f(mix(s,t,u),h-.017+.017*v,edge-.016*v),
        (u,v)=>[(u+i)/n,v*.21],shade*.92)
      b.grid('landingStone',2,3,(u,v)=>f(mix(s,t,u),h,mix(edge-.016,near,v)),
        (u,v)=>[(u+i)/n,v*(edge-near)*1.5],shade)
      if(i)b.line('stepJoint',f(s,h,edge-.016),f(s,h,near),.0047,4)
    }
    for(let u of [lo,hi]){
      b.face('thresholdStone',f(u,zero,edge),f(u,zero,near),f(u,h,near),f(u,h,edge),.81)
    }
  }
}

// Measured south wall of the Old Town Hall, IPR 80697. The origin is
// halfway between the two jambs. Depth is the south-eastward projection.
const tower=frame([659.1,-53.875],[663.35,-55.9])
const scale=85
const worldU=u=>(u-306)/scale
const worldY=v=>21.4-v/scale
const uv=(u,v)=>[u/612,1-v/(11.23*scale)]
const pt=(u,v,d)=>tower(worldU(u),worldY(v),d)
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function interp(rows,x){
  const k=rows.findIndex(r=>r[0]>x)
  if(k===0)return rows[0][1]
  if(k<0)return rows.at(-1)[1]
  const a=rows[k-1],b=rows[k]
  return mix(a[1],b[1],(x-a[0])/(b[0]-a[0]))
}

export function clockClearance(x,z){
  x-=659.1
  z+=53.875
  if(Math.abs(x)>4||Math.abs(z)>4)return null
  const u=x*tower.dx+z*tower.dz,d=-x*tower.dz+z*tower.dx
  if(d<-.04||d>1.454)return null
  if(u>=-3.31&&u<=-2.29&&d<=1.072)return 16.244
  if(Math.abs(u)>(d<=.86?2.46:2.31))return null
  return 18.72+2.576*Math.pow(1.-Math.abs(u)/2.46,.71)
}

// Front extents in the rectified photograph, with the visible heads,
// shoulders and plinths tracked on the same grid as the background.
// A single continuous surface avoids repeating a statue behind itself.
const carvings=[
  [164,383,25,75],[194,393,21,70],[439,414,24,71],[466,407,21,72],
  [154,733,31,91],[194,711,36,111],[460,752,39,91],[497,750,27,89],
]
const silhouette=[[0,.106],[.037,.272],[.141,.396],[.226,.301],[.293,.768],[.389,.944],
  [.476,.827],[.623,.731],[.701,.844],[.814,.767],[.90,.476],[.965,.57],[.992,.29]]
function carvedDepth(u,v){
  for(const [x,y,w,h] of carvings){
    if(Math.abs(u-x)>w*.5||v<y||v>y+h)continue
    const t=(v-y)/h
    const r=interp(silhouette,t)
    const dx=(u-x)/(r*w*.5)
    const outline=clamp(t/.054,0,1)*clamp((1.-t)/.046,0,1)
    if(Math.abs(dx)<1)return (.172+.176*r)*Math.sqrt(1.-dx*dx)*outline
  }
  return 0
}

function face(b){
  // One continuous UV grid across the actual masonry, including both
  // pairs of shutters, eight wooden figures, the rooster and the angel.
  // The upper lip has its own physical overhang and is drawn separately.
  const crown=[[128,302],[190,258],[208,245],[226,231],[244,209],[266,190],[280,174],
    [303,163],[336,173],[365,201],[383,229],[410,265],[443,287],[500,304]]
  const vault=[[128,241],[189,191],[210,158],[238,123],[270,99],[306,78],
    [336,92],[368,119],[395,154],[426,195],[500,260]]
  const layer=(u,v)=>{
    const main=v>625?.415:v>383?.267:.217
    const local=clamp((u-132)/11,0,1)*clamp((520-u)/11,0,1)
    const pill=[162,193,445,477].reduce((m,k)=>Math.max(m,Math.max(0,1-((u-k)/15)**2)),0)
    const top=v<490?clamp((v-189)/26,0,1):1
    const p=.19*pill*top
    const crow=Math.hypot((u-296)/13,(v-222)/24)
    const angel=Math.hypot((u-303)/29,(v-309)/27)
    const gold=Math.max(0,1-crow**2)*.16+Math.max(0,1-angel**2)*.294
    return main*local+.045+p+gold+carvedDepth(u,v)
  }
  b.grid('clockFace',198,306,(x,y)=>{
    const u=mix(128,519,x),v=mix(945,interp(crown,u),y)
    // Only project the stone on the back wall. The painted underside
    // of the canopy is a second, vaulted surface in front of this wall.
    const a=interp(crown,u),t=clamp((a+34-v)/34,0,1)
    return pt(u,v+(interp(vault,u)-a)*t,layer(u,v))
  },(x,y)=>{
    const u=mix(128,519,x)
    return uv(u,mix(945,interp(crown,u),y))
  },1.015)
  // The recessed left service window and the balcony corbel.
  b.grid('clockFace',24,43,(x,y)=>{
    const u=mix(32,151,x),v=mix(702,441,y)
    return pt(u,v,v>609?.468+.227*Math.sin(Math.PI*x):u<54||u>111?.32:.164)
  },(x,y)=>uv(mix(32,151,x),mix(702,441,y)),1.03)
  // The masonry on either side of the photographs follows the survey.
  // The surveyed upper cornice and left window continue behind the
  // three-dimensional canopy. Keep its photograph out of the backing.
  const wall=(a,c,bottom,top,left,right)=>{
    b.grid('clockWall',4,5,(x,y)=>tower(mix(a,c,x),mix(bottom,top,y),.032),
      (x,y)=>[mix(left,right,x),(mix(bottom,top,y)-10.42)/11.46],1.023)
  }
  wall(-4.694,4.694,10.42,17.476,0,1)
  wall(-4.694,-3.11,17.476,21.88,0,.1686)
  wall(2.69,4.694,17.476,21.88,.78653,1)
  for(let i=0;i<4;i++)wall(-3.11+1.45*i,-1.66+1.45*i,17.476,21.88,
    i%2?.967:.832,i%2?.832:.967)
  b.grid('leftStones',4,4,(u,v)=>tower(mix(-4.694,-2.033,u),mix(7.09,10.448,v),.047),null,.953)
  b.grid('rightStones',4,4,(u,v)=>tower(mix(2.032,4.694,u),mix(7.09,10.448,v),.047),null,1.063)
  for(const sign of [-1,1]){
    const x0=sign<0?-4.695:3.27,x1=sign<0?-3.209:4.697
    b.prism('clockStone',tower,x0,x1,10.924,11.067,.032,.276)
    b.face('stepJoint',tower(x0,11.063,.308),tower(x1,11.063,.308),tower(x1,11.245,.031),tower(x0,11.245,.031),.92)
  }
  b.grid('clockGate',42,42,(x,y)=>{
    const u=mix(-1.519,1.519,x),h=mix(7.19,10.48,y)
    const door=Math.hypot(u,Math.max(0,h-8.544))
    const depth=door<.437?.146:door<.527?.336:door<.641?.427:.373
    return tower(u,h,depth)
  },null,1.094)
  for(let s of [-1,1]){
    const a=s<0?-2.176:1.44
    b.prism('clockStone',tower,a,a+.747,7.16,10.36,.0,.457,.966,[1.21,3.49])
    b.prism('clockStone',tower,a-.047,a+.784,7.19,7.812,.008,.709,.92)
    b.panel('gatePost',tower,a-.015,a+.772,7.19,10.442,.714,1.074)
    for(let k=0;k<2;k++){
      const [x,z]=tower.plan(a+.163+k*.348,.487)
      b.post('clockDark',x,z,.102,7.79,10.53,9)
      b.post('clockStone',x,z,.071,7.834,10.33,9,.96)
      b.lathe('clockDark',x,7.745,z,[[0,.154],[.084,.161],[.179,.118],[.338,.107]],10)
    }
  }
  for(const [h,r,d] of [[10.29,.073,.547],[10.39,.043,.586],[10.469,.057,.548]]){
    b.line('clockDark',tower(-1.573,h,d),tower(1.61,h,d),r,8,.87)
  }
}

function brackets(b){
  for(const [u,v,w,h] of carvings){
    const d=v>600?.736:.591
    const [X,Z]=tower.plan(worldU(u),d-.052)
    const y=worldY(v+h)
    b.lathe('clockDark',X,y-.26,Z,[[0,.071],[.11,.125],[.143,.13],[.192,.174],[.234,.198],[.25,0]],9)
    b.line('clockDark',pt(u,v+h+6,d-.05),pt(u,v+h+6,d-.393),.127,6)
  }
}

function balcony(b){
  const at=(x,h,d)=>pt(x,h,d)
  const front=(u)=>mix(602,628,(u-31)/448)
  for(const [height,depth] of [[0,1.087],[9,1.048],[15,.9]]){
    b.line('clockDark',at(31,front(31)+height,depth),at(479,front(479)+height,depth),.048,7)
  }
  b.grid('clockFace',38,5,(u,v)=>{
    const x=mix(31,479,u)
    return at(x,front(x)+3,mix(.27,1.063,v))
  },(u,v)=>{const x=mix(31,479,u);return uv(x,front(x)+v*12)},.91)
  // The slim rail in front of the astronomical dial returns to the wall.
  b.rail('clockDark',[at(39,549,.207),at(39,534,1.055),at(452,561,1.055),
    at(452,577,.208)],.015,6)
  for(let x of [39,136,452]){
    b.line('clockDark',at(x,534+.064*(x-39),1.053),at(x,front(x),1.053),.016,6)
  }
  for(let u of [55,84,119,145,172,482]){
    const h=front(u)+22
    b.rail('clockDark',[pt(u,h,.963),pt(u,h+5,.939),pt(u,h+27,.39),pt(u,h+38,.225)],.083,8,.88)
  }
}

function dials(b){
  // Independent circular stations. The foreground mechanical parts
  // share the time, gold markings and letter spacing in the source.
  const centre=15.534
  const astro=(u,v,sample)=>{
    const angle=TAU*v,x=u*Math.cos(angle),y=u*Math.sin(angle)
    if(sample)return [.50+x*.494,.50+y*.494]
    const orbit=Math.hypot(x-.227,y-.107)
    const height=.427+.041*+(u>.889)+.041*+(orbit<.591&&orbit>.429)
    return tower(x*1.344,centre+y*1.344,height)
  }
  b.grid('astrolabe',92,186,(u,v)=>astro(u,v,false),(u,v)=>astro(u,v,true),1.094)
  // Narrow rims and the four radial leaders visible in the clock photo.
  b.ring('clockDark',tower,0,centre,.431,1.371,.042,106)
  b.ring('clockGold',tower,0,centre,.482,1.325,.009,106)
  b.ring('clockGold',tower,0,centre,.483,1.159,.008,96)
  const f=(x,y,d)=>tower(1.344*x,centre+1.344*y,d)
  b.line('clockDark',f(-.58,.765,.479),f(.003,-.029,.496),.019,6)
  b.line('clockDark',f(.003,-.029,.496),f(.436,-.629,.505),.021,6)
  b.line('clockDark',f(-.63,-.366,.52),f(.835,.423,.522),.015,6)
  b.line('clockGold',f(.222,.094,.533),f(.831,.42,.533),.008,7)
  b.line('clockDark',f(.003,-.029,.433),f(.003,-.029,.572),.025,10)
  for(const [x,y,size,mat] of [[-.246,.354,.059,'clockDark'],[.704,.335,.069,'clockGold']]){
    const point=f(x,y,.541)
    b.lathe(mat,point[0],point[1]-size,point[2],[[0,0],[.35*size,.747*size],[size,size],[1.65*size,.747*size],[2*size,0]],12)
  }
  const at=(x,v,sample)=>{
    const r=x*1.453,a=TAU*v,u=r*Math.cos(a),h=12.07+r*Math.sin(a)
    if(sample)return uv(306+scale*u,(21.4-h)*scale)
    return tower(u,h,.53+(r<1.103?.03:0)+(r<.396?.028:0))
  }
  b.grid('clockFace',42,161,(u,v)=>at(u,v,false),(u,v)=>at(u,v,true),1.07)
  b.ring('clockGold',tower,0,12.07,.568,1.103,.009,114)
  b.ring('clockDark',tower,0,12.07,.547,1.474,.051,114)
  b.ring('clockDark',tower,0,12.07,.519,1.561,.028,114)
}

function canopy(b){
  const outer=[[-2.43,18.56],[-1.949,18.88],[-1.511,19.11],[-1.261,19.63],
    [-.99,19.975],[-.726,20.235],[-.284,20.469],[0,20.65],[.305,20.456],
    [.812,20.16],[1.143,19.84],[1.32,19.58],[1.61,19.087],[1.964,18.857],[2.43,18.575]]
  const outline=Array.from({length:57},(_,i)=>{
    const u=-2.43+4.86*i/56
    return [u,interp(outer,u)]
  })
  for(const [key,delta,r,d] of [['clockCopper',0,.061,1.42],['stoneBead',-.084,.079,1.393],
    ['clockCopper',-.165,.029,1.366]]){
    b.rail(key,outline.map(([u,h])=>tower(u,h+delta,d)),r,7)
  }
  for(let i=1;i<outline.length;i++){
    const [u,h]=outline[i-1],[x,y]=outline[i]
    b.grid('vaultPaint',1,6,(a,t)=>tower(mix(u,x,a),mix(h,y,a)-.143,.218+t*1.171),
      (a,t)=>[(i+a)/12,t],1.53)
    b.grid('clockCopper',1,3,(a,t)=>tower(mix(u,x,a),mix(h,y,a)+.021+.31*(1-t),.12+t*1.28),
      (a,t)=>[(i+a)/11,t],1.)
    if(i%2===0){
      b.line('clockCopper',tower(x,y,1.417),tower(x*(1+.021),y+.107,1.422),.024,5)
      b.line('clockCopper',tower(x*(1+.021)-.042,y+.1,1.422),tower(x*(1+.021)+.041,y+.13,1.429),.027,6)
    }
  }
  for(let s of [-1,1]){
    b.line('clockDark',tower(2.136*s,18.047,.498),tower(2.13*s,18.631,1.185),.041,7)
  }
  b.line('clockCopper',tower(0,20.576,1.366),tower(0,21.261,1.366),.049,8)
  for(const s of [-1,1]){
    b.rail('clockCopper',[[0,20.75],[.177,20.91],[.22,21.047],[.148,21.078],[.096,20.997]]
      .map(([x,y])=>tower(s*x,y,1.366)),.036,7)
  }
}

function pavement(b,ground) {
  // Registered rosette, two annuli and twelve dark roundels. The
  // neighbouring IPR checker paving remains in the ground texture.
  const n=72
  b.grid('clockPaving',n,19,(u,v)=>{
    const r=v*1.806
    const [x,z]=tower.plan(.1598+r*Math.cos(u*TAU),2.2164+r*Math.sin(u*TAU))
    return [x,ground(x,z)+.016,z]
  },(u,v)=>[.5+.5*v*Math.cos(u*TAU),.5-.5*v*Math.sin(u*TAU)],1.16)
}

export async function details(group,ground,meshes,header,textures,walk){
  const maps={},m={},loader=new T.TextureLoader()
  await Promise.all(Object.entries(art).map(async ([k,[url,type]])=>{
    const map=await loader.loadAsync(url)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=9
    if(type==='stone')map.wrapS=map.wrapT=T.RepeatWrapping
    if(k==='malaBase'||k==='malaCourse'||k==='judithCourse'||k==='mostecka')map.wrapS=map.wrapT=T.MirroredRepeatWrapping
    maps[k]=map
    m[k]=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.17,side:T.DoubleSide,vertexColors:true})
  }))
  for(const [k,c] of Object.entries({clockDark:0x433933,clockGold:0xe8c467,stepJoint:0x6a625a,stoneBead:0xbba689})){
    m[k]=new T.MeshPhongMaterial({color:c,side:T.DoubleSide,vertexColors:true,shininess:18,specular:0x29241f})
  }
  m.rampStone=new T.MeshLambertMaterial({map:textures.parapet,side:T.DoubleSide,vertexColors:true})
  const carvedDoor=m.wolflinGate
  carvedDoor.transparent=true
  carvedDoor.depthWrite=false
  carvedDoor.forceSinglePass=true
  carvedDoor.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.a*=smoothstep(.092,.373,vMapUv.y);')
  }
  // East facade night photographs show a pool of light centred on the
  // seated figures. Keep it on the relief and off the passage ceiling.
  const portalWash=/^(?:oldTown|oldTower|oldBridge|mala|judith|lesser)/
  const eastFlood={value:0}
  m.oldTownSaints.onBeforeCompile=shader=>{
    shader.uniforms.eastFlood=eastFlood
    shader.fragmentShader='uniform float eastFlood;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 beam=(vMapUv-vec2(.53,.36))*vec2(3.57,1.91);
      outgoingLight+=eastFlood*exp(-dot(beam,beam))*vec3(1.,.532,.225)*
          (1.45*diffuseColor.rgb+.402*sqrt(max(diffuseColor.rgb,vec3(0.))));
      #include <opaque_fragment>`)
  }
  const pavementMaterial=m.clockPaving
  pavementMaterial.transparent=true
  pavementMaterial.depthWrite=false
  pavementMaterial.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.a*=1.-smoothstep(.485,.50,length(vMapUv-.5));')
  }
  const start=group.children.length
  const b=masonry(group,m)
  staircase(b)
  pavement(b,ground)
  gates(b,walk)
  townHall(b,meshes,header)
  face(b);brackets(b);balcony(b);dials(b);canopy(b)
  b.finish()
  for(const mesh of group.children.slice(start)){
    mesh.name=mesh.name.replace('Vitus · ','Praha · details · ')
    mesh.receiveShadow=true
    mesh.castShadow=mesh.material!==pavementMaterial
  }
  return {
    update(night){
      eastFlood.value=night
      for(const k in maps){
        const lit=k!=='clockPaving'&&k!=='landingStone'&&k!=='thresholdStone'
        m[k].emissiveIntensity=lit?.185+.39*night:.067+.128*night
        if(portalWash.test(k)){
          const front=k==='oldTownSaints'||k==='oldTowerPlaque'
          m[k].emissive.setRGB(1+night*(front?1.43:.61),1+night*(front?.22:-.061),1-.59*night)
        }
      }
    },
    dispose(){for(const k in maps)maps[k].dispose()},
  }
}
