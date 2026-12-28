import * as T from 'three'
import {shared} from './light.js'
import {random} from '../outside-art.js'
import survey from './shore.json'
import {inflateMap} from './decode.js'
import {cliffCeiling} from './cliff-ceiling.js'

// The path passes two separate grassy corners above the talus. Three
// native crops of #84/#68 locate both light-coloured basalt noses.
// #83 resolves the two lobes of turf separately. Metres east, north, up.
const corners=[
  [
    [72.75,-5.47,6.91],
    [71.38,-6.55,7.08],[71.67,-5.86,7.19],[72.04,-5.45,7.1],
    [72.28,-5.19,6.91],[72.83,-4.82,6.83],[73.23,-4.36,6.79],
    [73.46,-4.18,6.72],[73.56,-4.3,6.59],[73.68,-4.86,6.55],
    [73.53,-5.19,6.78],[73.88,-5.85,6.94],[73.06,-6.21,7.1],
    [72.15,-6.55,7.13]
  ],[
    [74.98,-4.63,6.47],
    [74.05,-5.33,6.63],[74.29,-4.76,6.54],[74.53,-4.43,6.43],
    [74.83,-4.02,6.46],[75.07,-3.83,6.5],[75.26,-3.76,6.46],
    [75.43,-3.79,6.35],[75.6,-3.86,6.3],[75.8,-4.13,6.18],
    [75.99,-4.57,6.26],[75.74,-4.79,6.38],[75.18,-5.36,6.49],
    [74.59,-5.79,6.68]
  ],[
    [76.81,-3.96,6.11],
    [75.98,-4.38,6.26],[76.22,-4.06,6.19],[76.65,-3.79,6.13],
    [76.92,-3.62,6.03],[77.14,-3.38,5.96],[77.46,-3.23,5.85],
    [77.82,-3.48,5.93],[77.36,-3.98,6.11],[76.68,-4.52,6.26]
  ]
]

export function cornerSurface(ground){
  const xyz=[],uv=[],ix=[]
  const rand=random(720475)
  const point=(e,n,h,k,g,v,w)=>{
    xyz.push(-e,h,n);uv.push(k,g,v,w)
    return xyz.length/3-1
  }
  const tuft=(e,n,h,t,lean,down)=>{
    for(let k=0;k<4;k++){
      const a=rand()*Math.PI*2,dx=.0032*Math.cos(a),dn=.0032*Math.sin(a)
      const len=.027+rand()**2*.054,tip=down?-len*.84:len
      const x=.024*Math.sin(a)+lean*Math.cos(t),z=.024*Math.cos(a)+lean*Math.sin(t)
      const green=.43+.48*rand(),light=.23+.61*rand()
      const p=(x,z,y,f)=>point(e+x,n+z,h+y,2,f,green,light)
      const l=p(dx,dn,-.026,0),r=p(-dx,-dn,-.026,0)
      if(down){
        const b=p(.62*x+dx,.62*z+dn,.013,.37)
        p(.62*x-dx,.62*z-dn,.013,.37)
        ix.push(l,r,b,r,b+1,b,b,b+1,p(x,z,tip,.85))
      }else ix.push(l,r,p(x,z,tip,1))
    }
  }
  for(const [core,...rim] of corners){
    const [x,z,y]=core,profile=[]
    for(let i=0;i<rim.length;i++){
      const a=rim[i],b=rim[(i+1)%rim.length]
      const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.059)
      for(let j=0;j<count;j++)profile.push(a.map((p,k)=>p+(b[k]-p)*j/count))
    }
    const first=point(x,z,y,1,1,.84,.116)
    let prev
    // Radial rows across the turf. Turn the profile past the rock to
    // leave a dangling edge then return into terrain below the face.
    for(let row=1;row<=29;row++){
      const ring=[]
      for(const [u,v,w]of profile){
        const t=Math.atan2(v-z,u-x)
        const cut=.44+.18*Math.sin(5.6*t+v)+.1*Math.cos(17*t)
        const a=Math.min(1,row/17),level=Math.max(0,row-17)
        const f=level<1?a:[1.033,1.029,.997,.936,.933,.967,.974,.926,.913,.943,.96,1][level-1]
        const dip=[0,.04,.107,.169,.234,.282,.392,.497,.615,.811,.92,1.03,1.17][level]
        let e=x+(u-x)*f,n=z+(v-z)*f
        const grain=Math.sin(e*14.72-2.42*n)*Math.cos(14.7*n+.37*e+3*dip)+.61*Math.sin(e*32+n*11+7*dip)
        const coarse=Math.sin(5.34*e+2.87*n-1.6*dip)*Math.cos(7.2*n-.6*e+2.3*dip)
        const shift=(level<4?.013:.024)*a*grain+.009*a*coarse
        e+=shift*Math.cos(t);n+=shift*Math.sin(t)
        const bed=ground.elevation(e,n)
        const h0=y+(w-y)*a+.066*Math.sin(Math.PI*a)
        const crown=h0+a*(.016*grain+.036*coarse+.025*(rand()-.5))
        const h=level===12?Math.min(crown-1.1,bed-.28):crown-dip-Math.max(0,level-8)*.25*Math.max(0,crown-1.16-bed)
        const sod=level<=4,veg=level<=2?.9-.17*cut:level<=4?.61-.76*cut:.21-.31*cut
        const light=.38+.34*coarse+.19*grain-.24*Number(level===5)
        ring.push(point(e,n,h,sod?1:0,h-bed,veg,light))
        if(sod&&level<=2&&h>bed-.018&&rand()<(level?.71:.22))tuft(e,n,h,t,.021+rand()*.042,level>0)
      }
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length
        if(!prev)ix.push(first,ring[j],ring[i])
        else ix.push(prev[i],prev[j],ring[i],ring[i],prev[j],ring[j])
      }
      prev=ring
    }
  }
  // Carry the rubble and shallow turf back to the measured path shoulder.
  // Keep the deep slot between the ledges. Hidden parts are inferred
  // from the plan and tied to the height of the exposed corners.
  const spine=[
    [70.05,-5.61,6.14],[70.97,-5.24,6.3],[71.64,-5.61,6.89],
    [72.04,-5.32,6.95],[72.58,-4.98,6.66],[73.29,-4.39,6.42],
    [73.55,-4.39,6.24],[73.87,-4.95,5.85],[74.14,-4.9,6.16],
    [74.59,-4.49,6.26],[75.03,-4.03,6.2],[75.43,-3.99,6.05],
    [75.92,-4.07,6.11],[76.2,-4.09,6.17],[76.98,-3.61,5.98],
    [77.58,-3.11,5.64],[78.4,-2.53,5.35],[79.46,-1.74,5.35],
    [80.51,-.73,5.09]
  ]
  const mix=(a,b,t)=>a+(b-a)*t
  const sat=t=>Math.min(1,Math.max(0,t))
  let last,k=1
  for(let i=0;i<=114;i++){
    const e=70.06+.0915*i,row=[]
    while(e>spine[k][0])k++
    const a=spine[k-1],b=spine[k],q=(e-a[0])/(b[0]-a[0])
    const face=mix(a[1],b[1],q),top=mix(a[2],b[2],q)
    const trail=(e<74.65?-8.4+.333*(e-70.9):-7.15+.749*(e-74.65))+1.09
    for(let j=0;j<=76;j++){
      const n=-7.6+.092*j
      const h=ground.elevation(e,n),d=n-face
      const w=sat(Math.min(i,114-i)/12)*sat(Math.min(j,76-j)/6)
      const along=.031*Math.sin(e*10.74-3.46*n)+.021*Math.sin(e*21.8+1.74*n)
      const col=.4*Math.sin(2.74*e-1.36*n)+.4*Math.cos(4.7*e+3.2*n)+.21*Math.sin(e*12.4-n*9.1)
      const depth=d+along+.055*col
      const trench=Math.exp(-36*(e-73.84-.19*d)**2)
      const cliff=sat(depth*3.41)
      const front=.07*col+top-Math.max(.39*d,1.19*depth)-.15*cliff
      const noise=.061*Math.sin(18*e-5*n)*Math.cos(11*n+.6*e)+.05*(rand()-.5)
      const lump=front-.61*trench+noise+cliff*(.17*col+.44*noise)
      const h0=h-.114
      const edge=sat((n-trail)/.74)*w
      const z=mix(h0,Math.max(h+.048,lump),edge)
      const turf=.62+.34*col-.17*cliff+noise
      row.push(point(e,n,z,1,z-h,turf,.47+.25*col))
      if(z>h-.029&&rand()<.22*turf)tuft(e,n,z,1.2,.047,false)
    }
    if(last)for(let j=1;j<row.length;j++)ix.push(last[j-1],row[j-1],last[j],last[j],row[j-1],row[j])
    last=row
  }

  // Short turf skirts the two turns below the rock. In #68 and #84
  // the highest tips lie about 0.1–0.2 m above the existing soil.
  // The 2021 12.5 cm cover map gates the small gaps along the path.
  const {west,north,nx,pitch,cover}=survey.verge
  const green=inflateMap(cover)
  last=null
  for(let i=0;i<=54;i++){
    const e=78.83+i*.081,row=[]
    for(let j=0;j<=52;j++){
      const n=-2.28+j*.081,h=ground.elevation(e,n)
      const cell=Math.floor((e-west)/pitch)+Math.floor((north-n)/pitch)*nx
      const leaves=green[cell]/31
      const margin=sat(Math.min(i,j,54-i,52-j)/4)
      const shelter=sat((n+2.53-.749*(e-80.82)-1.203)/.44)
      const strength=sat(.42+leaves)*shelter*margin
      const pad=.5+.21*Math.sin(6.61*e-2.81*n)+.23*Math.cos(9.1*n+2.7*e)+.15*(rand()-.5)
      const lip=-.102+strength*(.15+.087*pad)
      row.push(point(e,n,h+lip,1,strength*.62,.78*strength,.58+pad*.22))
      if(lip>-.012&&rand()<.18+.53*strength){
        for(let k=0;k<6;k++){
          const a=2*Math.PI*rand(),x=Math.sin(a),z=Math.cos(a)
          const tip=lip+.042+.106*rand()*strength+.05*pad
          const A=point(e+.003*z,n-.003*x,h-.028,2,0,.56,.52)
          point(e-.003*z,n+.003*x,h-.028,2,0,.56,.52)
          point(e+.04*x+.025,n+.06*z+.045,h+tip,2,1,.48+.43*rand(),.31+.62*rand())
          ix.push(A,A+1,A+2)
        }
      }
    }
    if(last)for(let j=1;j<row.length;j++)ix.push(last[j-1],row[j-1],last[j],last[j],row[j-1],row[j])
    last=row
  }

  return {xyz,uv,ix,height:cliffCeiling(xyz,ix,70,-8,112,88)}
}

// Position and wind are shared with the riverbank. Unlike the 10 cm
// beach grid, the shelf turns under itself. Keep a separate index and
// compute its collision envelope from all faces, including the turns.
const fragment=shared+`
  varying vec4 v;
  uniform sampler2D basalt,lichen,joints,turf,bankPhoto;
  uniform vec3 craft;
  uniform float flying;
  vec3 mineral(sampler2D tex,vec3 x,vec3 w){
    return texture2D(tex,x.xy,-.28).rgb*w.z+texture2D(tex,x.xz,-.28).rgb*w.y+
           texture2D(tex,x.zy,-.28).rgb*w.x;
  }
  void main(){
    vec3 ray=p-cameraPosition;
    float d=length(ray);
    ray/=max(.01,d);
    vec3 dx=dFdx(p),dy=dFdy(p);
    vec3 n0=normalize(cross(dx,dy));
    vec3 n=normalize(mix(n0,normalize(N)*sign(dot(N,n0)),.65));
    vec3 source=texture2D(bankPhoto,bankUV(vec2(-p.x,p.z)),-.16).rgb;
    float grass=texture2D(turf,p.xz*.69,-.44).g-.45;
    vec3 col;
    if(v.x>1.5){
      float tip=clamp(v.y,.0,1.);
      n=normalize(vec3(.17,.86,.09)+.42*n0);
      vec3 stem=mix(vec3(.337,.266,.141),vec3(.31,.367,.127),v.z);
      col=mix(stem,source,.27)*(.52+.43*v.w+.36*tip+.21*grass);
      col+=vec3(.143,.122,.076)*tip;
    }else{
      vec3 w=n*n;w*=w;w/=dot(w,vec3(1.));
      vec3 chip=mineral(basalt,p*.55,w);
      vec3 moss=mineral(lichen,p*.71,w);
      vec3 seam=mineral(joints,p*.246+.024*moss,w)-.5;
      float grain=(noise((p.xz+vec2(.44,.63)*p.y)*71.)-.5)*(1.-smoothstep(.007,.032,max(length(dx),length(dy))));
      float speck=chip.g-.28+.3*grain+.19*seam.r;
      float growth=moss.g-.31+.21*grass+.13*grain;
      float cover=smoothstep(.14,.87,v.z+.85*growth+.41*seam.r-.11*abs(n.x));
      vec3 face=vec3(.312,.3,.29)*clamp(.97+1.21*speck+.5*seam.g+.38*growth,.37,1.49);
      vec3 meadow=mix(vec3(.366,.391,.143),source,.38);
      meadow*=clamp(1.+1.17*growth+.69*grass+.56*speck+.41*seam.g,.53,1.43);
      float spot=smoothstep(.222,.38,grain*.32+.98*seam.b+.25*speck);
      float cavity=smoothstep(-.15,.79,v.w+.17*seam.b+.34*growth);
      float edge=smoothstep(5.41,5.78,p.y)*(1.-smoothstep(6.25,6.43,p.y));
      float mark=min(length(p.xz+vec2(73.42,4.24)),length(p.xz+vec2(75.44,3.79)));
      float salt=(1.-smoothstep(.19,.48,mark))*edge;
      face+=vec3(.079,.071,.078)*salt+(.13+.32*salt)*spot;
      vec3 cap=mix(face,meadow,cover);
      vec3 rock=cap*mix(.54,1.03,max(cavity,.78*cover));
      float around=smoothstep(.04,.57,v.y+.061*seam.b);
      vec3 earth=mix(vec3(.298,.301,.21),source,.72)*(.98+.63*speck+.39*growth+.26*seam.g+.24*grass);
      col=mix(earth,rock,around);
      float height=.013*(chip.g+.84*seam.g+.45*growth);
      vec3 u=cross(dy,n),b=cross(n,dx);
      n=normalize(n-(u*dFdx(height)+b*dFdy(height))/max(.000001,dot(dx,u)));
    }
    vec3 base=pastureTint(pow(clamp(col,vec3(.012),vec3(.96)),vec3(2.17)));
    vec3 lit=surface(base,n,.9)*shipShadow(p,craft,flying);
    gl_FragColor=vec4(air(lit,ray,d),1.);
    #include <colorspace_fragment>
  }`

export function bankCorners(scene,uniforms,ground,vertex){
  const {xyz,uv,ix,height}=cornerSurface(ground)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('cover',new T.Float32BufferAttribute(uv,4))
  g.setIndex(ix)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  const mesh=new T.Mesh(g,material)
  mesh.name='步道下方 · 裂沟与悬草'
  scene.add(mesh)
  return {
    height,
    update(camera){mesh.visible=g.boundingSphere.distanceToPoint(camera.position)<124}
  }
}
