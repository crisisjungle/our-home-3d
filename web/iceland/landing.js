import * as T from 'three'
import {inflateMap} from './decode.js'
import {shared} from './light.js'
import {random} from '../outside-art.js'
import survey from './landing.json'
import {bridgeVerge} from './bridge-verge.js'

// Excavate only the approach below the measured abutments. Preserve
// the previous height used to select each seeded rock and grass blade.
const unpack=s=>inflateMap(s)
export function gradeLanding(tile,lattice){
  const {e,n,pitch,nx,ny,unit,correction}=survey.grade
  const old=new Float32Array(nx*ny),d=new Int16Array(unpack(correction).buffer)
  if(tile.step!==pitch||d.length!==nx*ny)throw Error('Invalid bridge grade')
  const k=(e-tile.e+(tile.n-n)*tile.nx)/pitch
  for(let j=0;j<ny;j++){
    const start=k+j*tile.nx
    old.set(tile.heights.subarray(start,start+nx),j*nx)
    for(let i=0;i<nx;i++)tile.heights[start+i]+=d[j*nx+i]*unit
  }
  const grid=lattice(e,n,nx,ny,pitch,old)
  return (x,z)=>grid.contains(x,z)?grid.sample(x,z):undefined
}

const {flight}=survey
const ceilings=new Uint16Array(unpack(flight.heights).buffer)
if(ceilings.length!==flight.nx*flight.ny)throw Error('Invalid crossing clearance')
export function landingFloor(e,n){
  if(e<flight.e||n<flight.n)return 0
  const i=Math.floor((e-flight.e)/flight.pitch),j=Math.floor((n-flight.n)/flight.pitch)
  return i<flight.nx&&j<flight.ny ? .01*ceilings[j*flight.nx+i] : 0
}

const vertexShader=`
attribute vec4 soil;
varying vec4 bed;
varying vec3 p,N;
uniform float seconds;
void main(){
  p=position;N=normal;bed=soil;
  if(soil.w>2.5){
    p.x+=.018*soil.x*sin(.49*p.x+.78*p.z+2.93*seconds);
    p.z+=.013*soil.x*cos(1.17*p.z+2.71*seconds);
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragmentShader=shared+`
varying vec4 bed;
uniform sampler2D landingPhoto,basalt,lichen,turf,joints;
${bridgeVerge}
uniform float flying;
uniform vec3 craft;
void main(){
  vec3 ray=p-cameraPosition;
  float dist=length(ray);ray/=dist;
  vec3 n=normalize(gl_FrontFacing?N:-N);
  vec3 lit;
  if(bed.w>2.5){
    float seed=bed.y;
    vec3 leaf=mix(vec3(.068,.084,.019),vec3(.249,.261,.066),seed);
    float winter=bed.z;
    if(p.x<-.11&&p.z< -10.67&&winter>.61){
      // June and July photos show a living edge. The straw tips are
      // most apparent on the November survey of the same turf.
      float edge=smoothstep(.15,1.38,-p.x);
      winter*=mix(1.,.116+.213*autumn+.56*harvest,edge);
      leaf=mix(leaf,vec3(.149,.237,.046)*(.43+.76*seed),edge);
    }
    vec3 grass=mix(pastureTint(leaf),vec3(.49,.413,.232),winter*.83);
    lit=surface(grass,vec3(.0,1.,.0),.78)*(.39+.65*bed.x);
  }else{
    float near=1.-smoothstep(5.,28.,dist);
    vec2 q=vec2(-p.x+.13*p.z,abs(p.z)*.77+p.y*.62);
    vec2 face=vec2(.83*p.z-.57*p.x,p.y-.23*p.x);
    vec3 ratio=n*n;
    vec3 blade=texture2D(turf,p.zy*.394,-.59).rgb*ratio.x
             + texture2D(turf,p.xz*.431,-.64).rgb*ratio.y
             + texture2D(turf,p.xy*.391,-.58).rgb*ratio.z-.5;
    vec3 tuftSample=texture2D(turf,face*.136,-.53).gbr-.5;
    vec3 stones=texture2D(basalt,q*.47+.021*tuftSample.gb,-.51).rgb-vec3(.339,.28,.214);
    vec3 moss=texture2D(lichen,.454*q,-.46).rgb-vec3(.366,.319,.155);
    vec3 fissure=texture2D(joints,.162*face,-.42).rgb-.5;
    float grit=noise(q*36.3);
    float growth=bed.z;
    vec3 mineral=vec3(.174,.161,.148);
    float dark=clamp(.94+.54*stones.g+.91*fissure.g+.73*tuftSample.r+.54*(grit-.54),.27,1.65);
    float wet=1.-smoothstep(19.74,20.19,p.y+.31*stones.g);
    vec3 albedo;
    if(bed.w>1.5){
      float south=1.-smoothstep(-5.7,-4.1,p.z);
      float grain=noise((p.xy+p.z*vec2(-.612,.792))*49.7);
      grain=.47*grain+.53*noise((p.zy+p.x*vec2(.623,-.733))*36.9);
      float vein=smoothstep(.213,.441,.73*stones.g+.67*fissure.g+.47*(grain-.35)+.6*tuftSample.r+.43*blade.g);
      float cover=smoothstep(.364,.673,bed.z+.181*n.y+.54*moss.g+.51*tuftSample.g+.37*stones.b);
      mineral*=.61+.91*bed.x;
      mineral+=.094*smoothstep(14.48,15.65,-p.z);
      vec3 pale=mix(vec3(.57,.52,.431),vec3(.369,.314,.259),south);
      vec3 rock=mix(mineral,pale,vein);
      vec3 lichenColor=vec3(.22,.241,.049)*max(.27,1.05+.71*moss.g+.41*stones.r);
      float tooth=mix(dark,.61+.74*grain,.438);
      albedo=mix(rock,pastureTint(lichenColor),cover)*tooth;
      albedo*=.64+.42*smoothstep(.06,.55,bed.y);
      growth=cover;
    }else{
      vec3 sampleTone=texture2D(landingPhoto,bed.xy,-.47).rgb;
      vec3 dry=pow(max(sampleTone,vec3(.016)),vec3(2.15));
      float detail=blade.g+.82*tuftSample.g+.52*moss.r+.47*(grit-.5);
      float grass=clamp(.996+.78*detail*(.41+.59*near)+.37*blade.r,.37,1.65);
      if(bed.w>1.14){
        float pore=noise((p.xy+p.z*vec2(-.612,.792))*61.3);
        float tuft=noise((p.zy+p.x*vec2(.623,-.733))*38.9+.68*tuftSample.xy);
        float peat=smoothstep(.173,.628,bed.z+.17*bed.x+.38*blade.g+.43*fissure.b+.32*(tuft-.5));
        vec3 root=vec3(.064,.049,.032)*dark;
        vec3 cushion=pastureTint(vec3(.143,.231,.043))*max(.089,.124+.78*tuftSample.g+.57*blade.g+.37*moss.r+.16*bed.x+.398*pore+.368*tuft);
        float bud=smoothstep(.74,.87,tuft*.46+grit*.22+pore*.55+.11*bed.x);
        cushion=mix(cushion,pastureTint(vec3(.332,.374,.129)),.48*bud);
        albedo=mix(root,cushion*grass,peat)*(.48+.616*bed.z);
        growth=peat;
      }else if(bed.w>.5&&bed.y<.1){
        float gritShade=clamp(.948+.56*blade.g+.73*fissure.r+.69*stones.g+.72*(grit-.5),.32,1.63);
        albedo=mix(dry*gritShade,pastureTint(dry)*grass,growth);
        albedo*=.702+.344*growth+.197*blade.g;
        float verge=smoothstep(.08,.46,growth);
        albedo=mix(albedo,pastureTint(vec3(.094,.116,.041))*grass,.3*verge);
      }else if(bed.w>.5){
        float root=smoothstep(.076,.94,bed.z+.32*blade.g+.196*stones.g);
        vec3 turfColor=mix(dry*1.42+.017,dry,root);
        float back=mod(1536.*(1.-bed.y)-4.,291.)/282.;
        float rear=smoothstep(.592,.78,back);
        float path=1.-smoothstep(.29,.72,abs(p.x+.233+.51*(p.z+14.59)));
        vec3 returnTone=mix(vec3(.104,.117,.047),vec3(.066,.061,.057),path);
        turfColor=mix(turfColor,returnTone*(.9+.41*blade.b),.64*rear);
        float verge=smoothstep(.31,1.29,-p.x)*smoothstep(20.01,20.54,p.y);
        vec3 spring=vec3(.091,.163,.047)*max(.18,.814+.66*tuftSample.r+.73*blade.g+.48*grit);
        turfColor=mix(turfColor,spring,.81*root*verge);
        albedo=pastureTint(turfColor)*mix(dark,grass,root);
        albedo*=.86+.21*root;
        growth=root;
      }else{
        float rock=1.-smoothstep(-.783,-.16,growth+.18*moss.g+.362*tuftSample.b);
        float life=smoothstep(.063,.76,growth+.42*blade.g);
        dry=mix(dry,mineral*.59,rock*.86);
        albedo=pastureTint(dry)*mix(dark,grass,life);
      }
    }
    if(p.z>1.82&&p.z<6.38&&p.x>3.4&&p.x<9.92){
      float bank=smoothstep(3.41,4.43,p.x)*(1.-smoothstep(8.75,9.92,p.x));
      bank*=1.-smoothstep(4.47,6.38,p.z);
      float exposure=1.-smoothstep(-.27,.38,growth);
      if(bed.w>1.5)exposure=.91-.44*growth;
      vec2 detail=vec2(p.x-.56*p.z,p.y+.66*p.z);
      float grain=noise(36.*detail);
      float crust=.36*grain+.18*grit+.41*noise(11.3*detail)+.32*fissure.r+.58*stones.g+.48*blade.g;
      float lichen=smoothstep(.424,.584,crust);
      vec3 stone=mix(vec3(.098,.084,.062),vec3(.687,.605,.516),lichen);
      stone*=max(.21,.617+.61*grain+.648*moss.g+.26*n.y);
      float root=smoothstep(.31,.66,clamp(growth,-.07,1.)+.34*n.y+.62*moss.g+.31*tuftSample.r);
      vec3 peat=pastureTint(vec3(.25,.234,.063))*(.412+.41*grain+1.83*blade.g+.47*stones.r);
      float tide=20.228+.103*noise(detail*4.8)+.326*fissure.g+.27*blade.r;
      float foot=(1.-smoothstep(tide-.062,tide+.058,p.y+.231*moss.g))*
                 smoothstep(19.871,20.084,p.y+.17*fissure.r);
      float tongue=smoothstep(6.69,7.21,p.x+.29*fissure.r)*(1.-smoothstep(8.14,8.62,p.x+.17*stones.g));
      tongue*=smoothstep(20.37,20.68,p.y+.14*blade.g)*(1.-smoothstep(20.79,21.29,p.y-.24*moss.g));
      float green=smoothstep(.043,.74,tongue+.23*n.y+.33*blade.g+.31*tuftSample.r);
      peat+=vec3(.014,.028,.001);
      peat*=1.167;
      stone=mix(stone,peat,max(root,.791*green));
      vec3 coat=pastureTint(vec3(.297,.185,.041))*max(.18,.82+1.19*blade.g+1.11*moss.r+.47*grain);
      stone=mix(stone,coat,foot*clamp(.59+.32*n.y+.52*fissure.r,.14,1.));
      float wash=1.-smoothstep(19.99,20.312,p.y+.156*fissure.g+.096*blade.r);
      stone*=1.-.51*wash;
      albedo=mix(albedo,stone,bank*(.41+.47*exposure));
    }
    if(bed.w<.5&&p.z< -4.8&&p.x>1.5&&p.y>21.06){
      float crest=smoothstep(21.06,22.31,p.y)*smoothstep(1.5,4.17,p.x);
      crest*=smoothstep(-16.48,-13.59,p.z)*(1.-smoothstep(-6.41,-4.8,p.z));
      bridgeVerge(albedo,n,growth,.93*crest*near);
    }
    n=normalize(n+vec3(fissure.r+blade.b,moss.b,stones.r+fissure.b)*(.16+.47*near));
    lit=surface(albedo,n,.892)*(1.-.36*wet);
    float catchment=1.-smoothstep(.25,1.,growth);
    lit*=1.-.126*catchment*(1.-smoothstep(19.94,20.77,p.y));
    float reflectivity=pow(clamp(1.+dot(ray,n),0.,1.),3.);
    lit+=wet*mist(reflect(ray,n))*(.018+.041*reflectivity);
  }
  lit*=shipShadow(p,craft,flying);
  gl_FragColor=vec4(air(lit,ray,dist),1.);
  #include <colorspace_fragment>
}`

// A chart follows the curved bank from its submerged toe to undisturbed
// ground. The last two charts return underneath the projecting turf.
export function bridgeSlopes(scene,uniforms){
  const position=[],uv=[],faces=[]
  const randomRock=random(58281),randomLeaf=random(640912)
  function vertex(x,y,z,u,v,cover,type){
    position.push(x,y,z);uv.push(u,v,cover,type)
  }
  function stone(x,y,z,r,coat){
    const rng=randomRock,first=position.length/3
    const bank=x>4.25&&x<8.95&&z>2.37&&z<4.63
    if(bank&&r>.115)r*=x>7.42?.974:1.114
    y-=(z< -14.8?.163:bank?.291:.346)*r
    const count=r>.15?9:6,stretch=.87+.347*rng(),lift=.58+.45*rng(),color=.13+.79*rng()
    const levels=bank?[[-1.36,.71],[-.06,1.],[.718,.823]]:[[-1.36,.47],[-.06,1.],[.61,.796]]
    const turn=6.283*rng()
    for(let i=0;i<count;i++){
      const angle=turn+6.283*(i+.273*rng())/count
      const rx=r*(.797+.38*rng())*Math.cos(angle)*stretch
      const rz=r*(.798+.416*rng())*Math.sin(angle)
      const pitch=bank?.363*rx-.17*rz:0
      for(const [a,t] of levels)
        vertex(x+rx*t,y+r*(a*lift+.236*(rng()-.5))+pitch,z+rz*t,color,.297+.263*a,coat,2)
      const k=first+3*i,l=first+3*((i+1)%count)
      for(let j=0;j<2;j++)faces.push(k+j,k+j+1,l+j,l+j,k+j+1,l+j+1)
      faces.push(k+2,first+3*count,l+2,k,l,first+3*count+1)
    }
    vertex(x,y+r*lift,z,color,.86,coat,2)
    vertex(x,y-r*1.44,z,color,.03,coat,2)
  }
  // Both bottom corners are interpolated on the same face, including
  // the leaning blades on the underside of the bank.
  function shoots(a,b,c,hanging,small=false){
    const rng=randomLeaf
    for(let i=0;i<6;i++){
      const v=position.length/3
      const length=(.058+.117*rng())*(small?.515:hanging?2.24:1.)
      const u=.21+.19*rng(),t=.21+.19*rng(),angle=i*2.4+1.1*rng()
      const dx=Math.cos(angle)*length,dz=Math.sin(angle)*length
      const shade=.21+.79*rng(),color=hanging?.64+.34*rng():.36*rng()
      for(const sign of [-1,1])for(let j=0;j<3;j++){
        const f=u+sign*(small?.089:.037)
        const root=position[3*a+j]*(1.-f-t)+position[3*b+j]*f+position[3*c+j]*t
        position.push(root-(j===1?.021:0))
      }
      uv.push(0,shade,color,3,0,shade,color,3)
      const x=(position[3*v]+position[3*v+3])*.5
      const y=(position[3*v+1]+position[3*v+4])*.5
      const z=(position[3*v+2]+position[3*v+5])*.5
      if(hanging&&x< -.19&&z< -10.61){
        // Split the hanging thatch into small fans. The upper bend
        // stays close to the crown while the free tips curl down.
        const curl=Math.sin(13.61*x-9.31*z)+.53*Math.cos(18.4*z+5.38*y)
        const span=length*(.358+.149*curl+.323*shade)
        const lean=.219*curl+1.68*(u-t)
        const up=span*(.246+.21*shade)
        for(const sign of [-1,1])
          vertex(x+.24*dx+span*.17*lean+sign*.024*dz,y+up,
                 z+.164*dz+.219*span-sign*.024*dx,.49,shade,color,3)
        vertex(x+.274*dx+span*lean,y-span*(.16+.29*color-.11*curl),
               z+.324*dz+span*(.46+.21*shade),1,shade,color,3)
      }else{
        for(const sign of [-1,1])
          vertex(x+dx*.32+(small?.043:.014)*sign*dz,y+length*(hanging?.47:.72),z+dz*.27-(small?.043:.014)*sign*dx,.49,shade,color,3)
        vertex(x+dx*.62-.19*length,y+length*(hanging?-.31:1.),z+.62*dz+(hanging?length:0),1,shade,color,3)
      }
      faces.push(v,v+2,v+1,v+1,v+2,v+3,v+2,v+4,v+3)
    }
  }
  const foliage=[],blocks=[],roots=[]
  survey.slopes.forEach(({nx,ny,box,vertices,cover,rocks},tile)=>{
    const points=new Int16Array(unpack(vertices).buffer),mask=new Int8Array(unpack(cover).buffer)
    if(points.length!==nx*ny*3||mask.length!==nx*ny)throw Error('Invalid landing profile')
    for(let i=3;i<points.length;i++)points[i]+=points[i-3]
    const start=position.length/3,lip=tile>1
    for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
      const [x,y,w,h]=box
      const u=(x+w*i/(nx-1))/1536,v=1.-(y+h*j/(ny-1))/1536
      const px=-.002*points[3*k],pz=.002*points[3*k+1]
      let py=.002*points[3*k+2]
      // The toe of the bank curls along the north return. Keep the
      // submerged seam fixed and seat the original clasts on this grade.
      if(tile===0&&px>7.42&&px<9.65&&pz<4.43){
        const fade=T.MathUtils.smoothstep
        const toe=pz-2.824+.52*(px-8.45)+.065*Math.sin(11.6*px)
        const weight=fade(px,7.42,8.18)*(1.-fade(px,9.05,9.65))*fade(j,0,5)
        const ledge=20.43+.24*(8.62-px)+.37*toe+.058*Math.sin(px*19.3-pz*7.4)
        py+=weight*fade(toe,-.37,.029)*Math.max(0,ledge-py)
      }
      if(tile===0&&px>3.76&&px<8.49&&j>4&&j<32){
        const fade=T.MathUtils.smoothstep
        const crest=20.187+.078*Math.cos(px*11.9+pz*1.45)+.071*Math.cos(px*5.27-pz*8.31)
        const weight=fade(px,3.76,4.45)*(1.-fade(px,7.98,8.49))
        py+=.937*weight*fade(j,7,16)*(1.-fade(j,24,31))*Math.max(0,crest-py)
      }
      vertex(px,py,pz,u,v,mask[k]/23,lip?1:0)
      if(j+1===ny||i+1===nx)continue
      const a=start+k,b=a+1
      if(tile!==0)faces.push(a,a+nx,b,b,a+nx,b+nx)
      else faces.push(a,b,a+nx,b,b+nx,a+nx)
      if(mask[k]>(lip?10:15)&&randomLeaf()<(tile===4?.166:lip?.211:.079))
        foliage.push([a,b,a+nx,lip&&tile!==4&&j<ny*.73])
    }
    if(tile===0){
      const herbs=random(5114)
      for(let j=16;j<48;j++)for(let i=1;i<nx-1;i++){
        const a=start+j*nx+i,k=3*a,x=position[k],h=position[k+1],z=position[k+2]
        const near=x>6.87&&x<8.93&&h>20.42&&h<21.26
        const wet=x>4.55&&x<7.77&&h>20.21&&h<20.262
        if((near||wet)&&herbs()<.42+.31*Math.sin(x*15.6-z*9.31))
          roots.push([a,a+1,a+nx,false])
      }
    }
    for(let j=0;j<rocks.length;j+=3){
      const k=3*(start+rocks[j])
      blocks.push([position[k],position[k+1],position[k+2],rocks[j+1]*.001,rocks[j+2]*.01])
    }
  })
  const surfaceEnd=faces.length
  for(const a of blocks)stone(...a)
  for(const a of foliage)shoots(...a)
  for(const a of roots)shoots(...a)
  // Low turf cap at the downstream lip. The paired stations give east
  // and top elevation on the exposed rock, 17 cm apart from N -12.42.
  // Both sides and both ends of the strip turn back into the rock.
  const rim=[
    [3.02,19.795],[3.07,19.864],[3.13,19.892],[3.15,19.936],[3.1,20.018],
    [2.91,20.142],[2.88,20.24],[2.83,20.265],[2.87,20.313],[2.96,20.282],
    [3.01,20.303],[3.01,20.281],[3.08,20.289],[3.19,20.279],[3.3,20.311],
    [3.37,20.38],[3.48,20.415],[3.66,20.468],[3.72,20.478],[3.64,20.48],
    [3.63,20.558],[3.61,20.584],[3.68,20.553],[3.66,20.558],[3.58,20.6],
    [3.45,20.662],[3.22,20.644],[2.93,20.658],[2.81,20.649]
  ]
  const section=[
    [-.73,-.402,0],[-.614,-.031,.29],[-.451,.036,.77],[-.338,.083,.93],
    [-.223,.119,.97],[-.142,.127,.94],[-.016,.086,1],[.053,.034,.97],
    [.086,-.072,.94],[.063,-.17,.78],[.012,-.225,.56],[-.173,-.406,0]
  ]
  const plants=[],tussock=random(74159),cols=section.length,steps=4*(rim.length-1)
  for(let j=0;j<=steps;j++){
    const k=Math.min(rim.length-2,Math.floor(j/4)),u=j/4-k
    const east=T.MathUtils.lerp(rim[k][0],rim[k+1][0],u)
    const high=T.MathUtils.lerp(rim[k][1],rim[k+1][1],u)
    const n=-12.42-.17*j/4
    const m=T.MathUtils.smoothstep(Math.min(j,steps-j),0,10)
    const depth=Math.sin(7.71*n)+.43*Math.cos(14.81*n)+.22*Math.sin(33.1*n)
    const gap=T.MathUtils.smoothstep(Math.cos(4.37*n+.8*Math.sin(11.6*n)),.39,1.)
    for(let i=0;i<cols;i++){
      const [dx,dy,leaf]=section[i]
      const a=position.length/3,w=.947+.23*depth
      const e=east-.19*(1.-m)+dx*w+.045*depth*m*leaf+.05*(tussock()-.5)-.045*leaf*gap
      const top=high+dy-(1.-m)*.63+leaf*(.03*depth+.067*(tussock()-.5)-.094*gap)
      vertex(-e,top,n,tussock(),.24,m*leaf*(1.-.31*gap),1.25)
      if(j===steps||i+1===cols)continue
      faces.push(a,a+cols,a+1,a+1,a+cols,a+cols+1)
      if(m>.86&&i<6&&leaf>.65&&tussock()<.79)plants.push([a,a+1,a+cols,false,true])
    }
  }
  for(const a of plants)shoots(...a)

  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('soil',new T.Float32BufferAttribute(uv,4))
  g.setIndex(faces);g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide}))
  mesh.name='旧桥 · 翼墙与草坡'
  mesh.userData.riverCaster=true
  mesh.onBeforeRender=(_,__,eye)=>{
    const distance=eye.position.distanceTo(g.boundingSphere.center)
    g.setDrawRange(0,distance<134*eye.projectionMatrix.elements[5]?Infinity:surfaceEnd)
  }
  g.computeBoundingSphere()
  scene.add(mesh)
}

