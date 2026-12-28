// 13 January 2010. Three adjoining registered photos, V132–V134.
// Use the physical streets and roofs even in this weather. The raster
// contains scalar coverage and contrast observations, never a backdrop.
import * as T from 'three'
import {wetMay} from './calendar.js'
import {masonry,mix} from '../vitus/mesh.js'
import cover from './winter-ground.webp'
import slush from './winter-grit.webp'
import reflection from './winter-mirror.webp'
import afterRain from './wet-setts.webp'
import signs from './winter.json'
import {summer} from './veranda.js'
const {abs,min,max,cos,sin,PI,hypot,exp}=Math
const colour=n=>new T.Color(n).toArray()
const steel=colour(0x46454a),iron=colour(0x3a3535),soot=colour(0x241e26)
const red=colour(0x990d11),line=colour(0xf2ebe5),edge=colour(0x98948e)
const loose=colour(0xe4e2e1)
export const january=ref=>!summer(ref)
const banks=[
  // Measured from contact with the pavement and vertical silhouettes.
  // x,z, half-spans, angle, rise. Occluded shape behind each bank
  // follows the same kerb. Heights above the substrate are approximate.
  [-631.879,-184.53,1.759,1.842,.21,.577],
  [-627.851,-179.56,1.97,3.431,.146,.718],
  [-631.88,-190.06,1.22,2.531,.25,.306],
  [-644.38,-225.37,1.381,1.312,-.391,.759],
  [-643.85,-217.34,.945,1.479,.03,.657],
  [-641.23,-209.169,1.054,1.266,.17,.442],
  [-646.325,-225.972,2.791,.489,-.083,.282],
  [-644.315,-221.519,.651,3.422,-.029,.247],
  [-643.291,-214.186,.542,3.089,.296,.226],
  [-632.485,-188.139,.787,3.38,-.158,.203],
  [-631.776,-182.127,.937,2.854,.029,.222],
  [-634.712,-185.859,2.376,.546,.597,.218]
]
const planters=[[-633.643,-183.752,.717,.693,.465],[-632.055,-180.71,.664,.656,.477]]
function drift(x,z,i){
  const [X,Z,w,d,a,h]=banks[i]
  const u=(cos(a)*(x-X)+sin(a)*(z-Z))/w
  const v=(cos(a)*(z-Z)-sin(a)*(x-X))/d
  const lump=.016*sin(u*11.1-v*5.8)+.026*cos(v*13.3+u*8.7)+.036*sin(23*u+18*v+i)*cos(v*9.84-u*21.64)
  const t=1-u*u-v*v+.052*cos(9.963*u+7.183*v+i*.741)+.06*sin(12.17*v-2.77*i)
  return t<=0?-.031:(h*(t**1.163)+lump*(1-exp(-17*t))-.039)
}
// Obstacles use the same dates as the disappearing summer furniture.
// Foot placement stays on compacted snow outside the high drifts.
export function winterObstacle(x,z,ref,r=0,walk){
  if(!january(ref)||x< -649||x> -624||z< -228||z> -174)return -Infinity
  let top=-Infinity
  for(const [i,[u,y,v,h,a,R]]of signs.entries()){
    const X=x-u,Z=z-v
    const l=X*cos(a)+Z*sin(a),s=X*sin(a)-Z*cos(a)
    if(hypot(X,Z)<r+(i ? .028 : .037))top=max(top,y+h+.094)
    if(!r&&abs(l)<R&&s>.116&&s<(i ? .241 : .166))top=max(top,y+h+Math.sqrt(R*R-l*l))
  }
  for(const [u,v,w,d,h]of planters){
    if(hypot((x-u)/(w+r),(z-v)/(d+r))<1)top=max(top,(walk?walk(u,v):18.09)+h+.21)
  }
  for(let i=0;i<banks.length;i++){
    if(abs(x-banks[i][0])>4.1||abs(z-banks[i][1])>4.1)continue
    const h=drift(x,z,i)
    if(h>(r ? .219 : 0))top=max(top,(walk?walk(x,z):z<-205?19.861:18.155)+h)
  }
  return top
}
function marker(B,[x,y,z,h,a,r],mirror){
  const P=(u,v,d)=>[x+u*cos(a)+d*sin(a),y+h+v,z+u*sin(a)-d*cos(a)]
  B.line('post',P(0,-h-.01,0),P(0,.094,0),mirror?.028:.037,9,steel)
  B.line('post',P(0,-.069,0),P(0,-.069,.159),.034,6,iron)
  B.line('post',P(0,.076,0),P(0,.076,.162),.026,6,edge)
  const dot=(t,w,d)=>P(cos(t*2*PI)*w,sin(t*2*PI)*w,d)
  function ring(lo,hi,d,e,c,n=54,start=0,end=1){
    B.grid('post',n,1,(t,v)=>dot(mix(start,end,t),mix(lo,hi,v),mix(d,e,v)),null,c)
  }
  for(let i=0;i<54;i++){
    B.face('post',P(0,0,.117),dot(i/54,r,.117),dot((i+1)/54,r,.117),null,steel)
  }
  ring(r,r,.117,.155,edge)
  ring(r*.91,r,.16,.155,line)
  if(!mirror){
    for(let i=0;i<54;i++){
      B.face('post',P(0,0,.158),dot(i/54,r*.952,.158),dot((i+1)/54,r*.952,.158),null,red)
    }
    ring(r*.949,r*.991,.159,.162,line)
    const h=r*.139,l=r*.782
    B.face('post',P(-l,-h,.162),P(l,-h,.162),P(l,h,.162),P(-l,h,.162),line)
    B.line('post',P(0,-1.583,0),P(0,-1.549,0),.041,8,edge)
    return
  }
  // Fixed reflection from the registered 2010 picture. The glass itself
  // is convex. This historic reference cannot supply a moving reflection.
  const rad=r*.874
  const glass=(t,w)=>dot(t,w*rad,.17+.069*(1-w*w))
  const map=(t,w)=>[.5+.477*w*cos(2*PI*t),.5-.477*w*sin(2*PI*t)]
  for(let i=0;i<52;i++)B.face('mirror',glass(0,0),glass(i/52,.167),glass((i+1)/52,.167),null,.94,
    [map(0,0),map(i/52,.167),map((i+1)/52,.167)])
  B.grid('mirror',52,7,(a,b)=>glass(a,mix(.167,1,b)),(a,b)=>map(a,mix(.167,1,b)),.94)
  ring(rad,r,.166,.166,line)
  ring(rad*.974,rad,.17,.172,soot)
  for(let j=0;j<24;j++)ring(.887*r,.977*r,.167,.167,red,3,(j+.097)/24,(j+.59)/24)
}

// Height and tread colour are modulated independently. The large map is
// registered in world coordinates; ice relief remains anchored if the
// user turns the camera or changes the desktop pixel density.
// V112, 20 May 2019, 10:35. The 2010 and 2019 cameras cross the join
// of two mesh tiles belonging to the same OPL carriageway. Both use
// these world coordinates. See may_street.py for the measured joints.
const mayLight=`
 vec2 street=iceWorld.xz;
 vec2 distTo=abs(street+vec2(628.4,140.6));
 float area=(1.-smoothstep(8.4,16.2,distTo.x))*(1.-smoothstep(4.61,8.45,distTo.y));
 if(area>.001){
   vec2 stoneUV=vec2((street.x+626.48458+.121728*(street.y+140.45075))/1.42363184,
      (street.y+140.96567)/1.02);
   vec4 slab=texture2D(wetMap,stoneUV);
   float day=1.-uAfter;
   float water=mayRain;
   float y=slab.a;
   vec2 profile=vec2(texture2D(wetMap,stoneUV+vec2(.009,0.)).a-y,
                      texture2D(wetMap,stoneUV+vec2(0.,.011)).a-y);
   vec3 view=normalize(cameraPosition-iceWorld);
   vec3 up=normalize(vec3(.087-profile.x*.37,1.,.015-profile.y*.37));
   vec3 reflection=reflect(-view,up);
   float specular=smoothstep(.067,.348,reflection.y+.163*profile.y);
   float grazing=pow(1.-abs(dot(view,up)),3.);
   float film=smoothstep(.35,.78,y);
   vec3 tint=texture2D(frostNoise,street*.207).rgb;
   vec3 base=slab.rgb*(1.67+tint.r*.61);
   base=mix(base,slab.rgb*vec3(.776,.811,.869),water);
   base+=water*grazing*film*(.011+.046*specular)*vec3(.813,.886,1.);
   base*=mix(.187,1.,day);
   // Original parking stripes. The camera calibration predates the
   // most recent IPR paint, so the bright lengthwise marks differ.
   float line=street.y+137.874-.109*(street.x+627.);
   float end=street.x+632.758+.191*(street.y+138.);
   float aa=min(.11,.009+fwidth(line));
   float crosswalk=(1.-smoothstep(.036,.065+aa,abs(end)))*smoothstep(-.215,.03,line);
   float dash=abs(mod(street.x+626.26+.454,.908)-.454);
   float fat=1.-smoothstep(.043,.074+aa,abs(line));
   float along=fat*(1.-smoothstep(.167,.192+aa,dash))*smoothstep(-633.,-632.58,street.x)*(1.-smoothstep(-623.6,-622.8,street.x));
   float chalk=max(crosswalk,along);
   base=mix(base,vec3(.296,.301,.293)*(.36+y)*(.2+.8*day),chalk*water);
   vec3 dry=mix(outgoingLight,base,water);
   // Ease both old paving sets into the 2019 patch even in dry weather
   // at the artificial grid boundary. Keep other paint and kerbs intact.
   float unite=1.-smoothstep(1.67,4.31,abs(street.x+627.8));
   vec3 boundRoad=mix(base,slab.rgb*vec3(1.88,1.836,1.754)*(.22+.78*day),1.-water);
   outgoingLight=mix(outgoingLight,mix(dry,boundRoad,unite),area);
 }
`
const floorLayer=`
  vec2 plane=(iceWorld.xz+vec2(678.,242.))*12.;
  vec3 grid=texture2D(frostSlab,(plane+.5)/1536.).rgb;
  vec3 small=texture2D(frostNoise,iceWorld.xz*vec2(.289,.347)).rgb-.5;
  vec3 coarse=texture2D(frostNoise,iceWorld.zx*vec2(.062,.081)).rgb-.5;
  float rut=small.g*.38+coarse.b*.231+small.r*.221+coarse.r*.183;
  float ice=clamp(grid.r+.281*(grid.b-.5)+rut*.418,0.,1.);
  vec3 earth=outgoingLight*vec3(.62,.61,.58);
  vec3 mud=vec3(.225,.194,.185)*(.92+rut*.621)+earth*.216;
  vec3 pack=mix(vec3(.561,.551,.56),vec3(.863,.843,.916),smoothstep(.42,.85,ice));
  pack*=.938+.279*small.r+.142*coarse.g;
  vec3 cold=mix(earth,mud,smoothstep(.012,.413,ice));
  cold=mix(cold,pack,smoothstep(.254,.944,ice));
  outgoingLight=mix(outgoingLight,cold,winterBlend);
`
const ledgeLayer=`
  vec3 n=normalize(cross(dFdx(iceWorld),dFdy(iceWorld)));
  vec2 p=iceWorld.xz+vec2(iceWorld.y*.238,iceWorld.y*.338);
  vec3 field=texture2D(frostNoise,p*vec2(.148,.167)).rgb-.5;
  float bank=smoothstep(.285,.606,abs(n.y)+.084*field.g);

  vec3 base=vec3(.888,.899,.994)*(.993+field.x*.061+field.z*.044);
  float ambient=clamp(dot(outgoingLight,vec3(.287,.568,.145)),0.,1.);
  base*=.898+.114*ambient;
  vec2 lot=iceWorld.xz-vec2(-628.4,-130.12);
  float u=dot(lot,vec2(-.997432,-.071634));
  float d=dot(lot,vec2(.071634,-.997432));
  // A wind-scoured patch high on the red three-gable slope in V132.
  // The upper and lower ridges there remain distinct under the snow.
  if(u>7.&&u<15.6&&iceWorld.y>31.1&&d< -3.2&&d> -6.56){
    float v=length(vec2((u-10.722)/2.756,(d+5.231)/.612));
    float melt=(1.-smoothstep(.692+field.b,.99+field.b,v));
    bank*=1.-melt*smoothstep(-.127,.064,field.g+.145*sin(36.4*d));
  }
  float level=smoothstep(20.69,21.84,iceWorld.y);
  outgoingLight=mix(outgoingLight,base,winterBlend*level*bank);
`
const bankLayer=`
  vec3 n=normalize(cross(dFdx(iceWorld),dFdy(iceWorld)));
  vec3 grit=texture2D(frostNoise,iceWorld.xz*.371+iceWorld.y*.432).rgb-.5;
  vec3 shade=mix(vec3(.348,.321,.33),vec3(.803,.785,.857),smoothstep(.315,.961,abs(n.y)+grit.r*.174));
  outgoingLight=.184*outgoingLight+shade*(.802+.488*grit.g+.373*grit.r);
`
function attach(mat,kind,controls){
  const road=kind==='road'
  const compile=mat.onBeforeCompile.bind(mat)
  const key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+' · leden '+kind
  mat.onBeforeCompile=(s,renderer)=>{
    compile(s,renderer)
    if(s.uniforms.frostGate===controls.amount)return
    s.uniforms.frostGate=controls.amount
    s.uniforms.frostNoise=controls.noise
    if((kind==='floor'||road))s.uniforms.frostSlab=controls.cover
    if(road){
      s.uniforms.wetMap=controls.road
      s.uniforms.mayRain=controls.rain
      s.uniforms.uAfter=controls.night
    }
    s.vertexShader='varying vec3 iceWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\niceWorld=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 iceWorld;uniform float frostGate;uniform sampler2D frostNoise;\n'+
      ((kind==='floor'||road)?'uniform sampler2D frostSlab;\n':'')+
      (road?'uniform sampler2D wetMap;uniform float mayRain;uniform float uAfter;\n':'')+
      s.fragmentShader.replace('#include <opaque_fragment>',`
        ${road?mayLight:''}
        if(frostGate>.001){
          vec2 edge=abs(iceWorld.xz-vec2(-619.,-184.));
          float winterBlend=frostGate*(1.-smoothstep(66.,77.,max(edge.x,edge.y)));
          ${(kind==='floor'||road)?floorLayer:kind==='cap'?bankLayer:ledgeLayer}
        }
        #include <opaque_fragment>`)
  }
}
function layer(mesh){
  const name=mesh.name
  if(name==='Mikuláš · chodník · row'||name==='Malostranské náměstí · road')return 'road'
  if(/^Malostranské náměstí · (court|rims|pavement|walk|inlay|thread)$/.test(name)||name.startsWith('Mikuláš · chodník · '))return 'floor'
  if(/^(Horní náměstí|Sloup Nejsvětější Trojice|Malostranské náměstí 25|Profesní dům · 75652) ·/.test(name))return 'height'
  if(/^Karmelitská · (plaster|clay|inn|arcade|image)$/.test(name))return 'height'
  if(/^Mikuláš · 75\d+ · (tiles|paving|stone|copper)$/.test(name))return 'height'
  if(/^Praha · (roofs|surveyRelief|clayRidge)$/.test(name))return 'height'
}

export function januaryGroup(ground,mirror){
  const group=new T.Group()
  group.name='Malostranské náměstí · 13. 1. 2010'
  const post=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const cap=post.clone()
  const glass=new T.MeshBasicMaterial({map:mirror,vertexColors:true,side:T.DoubleSide})
  const B=masonry(group,{post,cap,mirror:glass})
  signs.forEach((a,i)=>marker(B,a,i))
  for(const [i,[x,z,w,d,a,h]] of banks.entries()){
    B.grid('cap',42,36,(u,v)=>{
      const m=(u-.5)*2*w,n=(v-.5)*2*d
      const X=x+m*cos(a)-n*sin(a),Z=z+m*sin(a)+n*cos(a)
      return [X,ground(X,Z)+drift(X,Z,i),Z]
    },null,loose)
  }
  // Two partly buried stone planters alongside MHMP 180339 in V132.
  for(const [x,z,w,d,h] of planters){
    const y=ground(x,z)
    B.lathe('post',x,y,z,[[-.135,.591],[h-.2,.651],[h-.052,w],[h,w],[h,w-.06]],20,edge)
    B.lathe('cap',x,y,z,[[h-.067,w+.018],[h+.098,w+.02],
      [h+.138,w-.044],[h+.182,.338],[h+.21,.029]],18,loose)
    const point=j=>[x+.029*cos(2*PI*j/18),y+h+.21,z+.029*sin(2*PI*j/18)]
    for(let j=0;j<18;j++)B.face('cap',[x,y+h+.21,z],point(j),point(j+1),null,loose)
  }
  B.finish()
  group.visible=false
  for(const mesh of group.children){
    mesh.name=mesh.name.replace('Vitus','Leden')
    mesh.receiveShadow=mesh.castShadow=true
  }
  return {group,cap}
}
export async function winter(parent,query,state){
  const loader=new T.TextureLoader()
  const [map,noise,mirror,road]=await Promise.all([cover,slush,reflection,afterRain].map(u=>loader.loadAsync(u)))
  map.flipY=mirror.flipY=false
  map.anisotropy=8
  noise.wrapS=noise.wrapT=T.MirroredRepeatWrapping
  noise.anisotropy=8
  mirror.colorSpace=T.SRGBColorSpace
  road.wrapS=road.wrapT=T.MirroredRepeatWrapping
  road.flipY=false
  road.colorSpace=T.SRGBColorSpace;road.anisotropy=12
  const controls={rain:{value:0},night:state.night,road:{value:road},amount:{value:0},noise:{value:noise},cover:{value:map}}
  const queue=new Map()
  parent.traverse(m=>{
    if(!m.isMesh||m.isInstancedMesh||m.material?.transparent)return
    const key=layer(m)
    if(key)queue.set(m.material,key)
  })
  const {group,cap}=januaryGroup(query.walk,mirror)
  queue.set(cap,'cap')
  for(const [mat,kind] of queue)attach(mat,kind,controls)
  group.userData.snow={layers:queue.size,banks:banks.length,planters:planters.length}
  parent.add(group)
  function update(camera){
    const active=january(camera?.userData?.ridge)
    const ref=camera?.userData?.ridge
    controls.rain.value=wetMay(ref)?1:0
    controls.amount.value=active?1:0
    group.visible=active
  }
  return {group,update,dispose(){map.dispose();noise.dispose();mirror.dispose();road.dispose()}}
}
