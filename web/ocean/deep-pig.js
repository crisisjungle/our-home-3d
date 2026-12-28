import {FrontSide} from 'three'
import {Tissue,group,profile,shadow,smooth,TAU,mud} from './deep-anatomy.js'
const {PI,sin,cos}=Math

// Longitudinal stations of the soft body. The animal faces local +X. The
// feeding tentacles at that end are distinct from the walking tube feet.
const contour=profile([
  [-.468,.001,.190,.189],[-.430,.065,.272,.132],[-.355,.119,.322,.111],
  [-.233,.159,.356,.110],[-.07,.181,.373,.108],[.079,.174,.370,.106],
  [.184,.161,.348,.101],[.288,.125,.300,.085],[.371,.078,.236,.078],
  [.416,.040,.171,.075],[.436,.0002,.112,.111]
])
const breathing=`
  float b=(.5+.5*sin(bioTime*1.86-p.x*3.3))*smoothstep(.09,.3,p.y);
  p.y+=.009*b;
  p.z+=.005*b*sign(p.z);
`
function body(parent,time,near) {
  const flesh=new Tissue(),core=new Tissue(),organs=new Tissue(),papillae=new Tissue()
  const xr=(u,v)=>{
    const x=-.468+.904*v
    const [w,top,base]=contour(x)
    const a=TAU*u
    const strain=.017*sin(x*90+a)+.009*sin(x*49+2*a)
    const y=(top+base)*.5+(top-base)*.5*sin(a)*(1.+strain)
    const z=w*cos(a)*(1+strain+.027*sin(a*6+.2))
    return [x,y,z]
  }
  flesh.grid(near?72:38,near?124:72,(u,v)=>{
    const [x,y,z]=xr(u,v)
    const bands=.033*sin(84*x+3*y)+.059*sin(34*x-8*y)
    return [x,y,z,0xb9bce4,.86+bands+.16*smooth(y,.095,.31)]
  })
  core.grid(46,48,(u,v)=>{
    const [x,y,z]=xr(u,v)
    return [x*.966,(y-.2)*.88+.201,z*.87,0x657298,.62+.19*sin(x*67+8*y)]
  })
  // Digestive tract seen diffusely through the water-filled body wall.
  const line=[]
  for(let i=0;i<=25;i++){
    const t=i/25
    line.push([-.28+.553*t,.202+.035*cos(14*t),.069*sin(18*t)])
  }
  organs.strand(line,[.005,.032,.040,.023,.003],0x745657,8,52)
  for(const s of [-1,1]){
    const cord=[]
    for(let i=0;i<=16;i++){
      const [x,y,z]=xr(.084,.038+i*.058)
      cord.push([x*.978,y-.013+.007*sin(i*1.3),z*s*.956])
    }
    organs.strand(cord,[.001,.008,.007,.006,.0001],0x8291ac,7,50)
    papillae.strand([[.237,.284,.057*s],[.249,.347,.081*s],[.283,.352,.159*s],
      [.311,.295,.196*s],[.354,.205,.217*s],[.397,.155,.221*s]],
      [.019,.014,.012,.009,.005,.0005],0x8b90b4,10,27)
    papillae.strand([[-.114,.329,.046*s],[-.126,.381,.061*s],[-.131,.415,.082*s],
      [-.097,.428,.13*s],[-.056,.414,.143*s],[-.015,.379,.155*s]],
      [.019,.017,.013,.010,.005,.001],0x858cb7,11,25)
  }
  organs.mesh(parent,'消化道和皮下纵带',{time,flex:breathing,shine:18})
  core.mesh(parent,'体腔散射层',{time,flex:breathing,shine:18,side:FrontSide,opacity:.69})
  papillae.mesh(parent,'背侧延长的管足',{time,flex:breathing+`
    float wave=sin(bioTime*1.26+8.*p.z);
    p.x+=.016*wave*smoothstep(.1,.2,abs(p.z));
    p.y+=.02*wave*smoothstep(.08,.2,abs(p.z));
  `,shine:32,opacity:.85,soft:.18,order:2})
  flesh.mesh(parent,'半透明体壁',{time,flex:breathing,side:FrontSide,opacity:.60,soft:.15,order:3,
    shine:57,specular:0x647c93,
    pattern:`
      float lines=sin(128.*p.x+15.*p.y+3.*pigment(p*23.));
      diffuseColor.rgb*=.58+.30*pigment(p*16.)+.16*pigment(p*88.)+.067*lines;
      diffuseColor.rgb*=mix(vec3(.65,.65,.83),vec3(.70,.68,1.),smoothstep(.21,.34,p.y));
    `,
    finish:`
      float scatter=pow(fresnel,1.7);
      diffuseColor.a=.50+.33*scatter+.11*pigment(p*22.);
      outgoingLight+=vec3(.051,.093,.143)*scatter;
    `})
}

function mouth(parent,time,near) {
  const tentacles=new Tissue()
  for(let i=0;i<10;i++) {
    const a=i*TAU/10
    const x=.434+.071*cos(a),z=.095*sin(a)
    tentacles.strand([[.39+.015*cos(a),.107,.026*sin(a)],
      [.414+.042*cos(a),.078,.082*sin(a)],[x,.045,z],[x+.011,.019,z]],
      [.015,.012,.009,.006],0x8892a5,near?9:7,12)
    for(let j=0;j<5;j++) {
      const b=j*TAU/5
      tentacles.strand([[x+.011,.022,z],[x+.013+.009*cos(b),.012,z+.009*sin(b)],
        [x+.011+.014*cos(b),.005,z+.016*sin(b)]],[.005,.004,.001],0xb1a290,5,4)
    }
  }
  tentacles.mesh(parent,'取食触手与末梢',{time,shine:27,soft:.1,
    flex:`
      float seek=pow(.5+.5*sin(bioTime*2.43+31.*p.z+8.*p.x),3.);
      float tip=1.-smoothstep(.01,.103,p.y);
      p.y+=.033*tip*seek;
      p.x-=.026*tip*seek;
    `})
}

function gait(parent,near,orbit,rate) {
  const tissue=new Tissue(),feet=[]
  const stepTime=5.8,duty=.64
  for(const s of [-1,1])for(let j=0;j<6;j++) {
    const x=[-.347,-.261,-.141,-.004,.133,.253][j]
    const [width]=contour(x)
    const toeX=x+.146*x-.018
    const toeZ=s*(width+.108-.034*Math.abs(x))
    const r=.029+.0075*cos((j-2.9)*.61)
    const from=tissue.xyz.length/3
    tissue.strand([[x,.154,s*(width-.055)],[x,.116,s*(width-.012)],
      [x*.97,.088,s*(width+.035)],[toeX,.038,toeZ-.017*s],[toeX,.016,toeZ],[toeX,.002,toeZ+.009*s]],
      [r*1.06,r,r*.78,r*.44,r*.30,.0001],0x8586aa,near?15:9,near?24:15)
    const end=tissue.xyz.length/3
    const patch=near?shadow(parent,toeX,.0032,toeZ,.068,.083,.54):null
    feet.push({from,end,toeX,toeZ,patch,lag:.235*j+(s>0?.5:0)})
  }
  const mesh=tissue.mesh(parent,'十二支腹侧管足',{soft:.19,shine:23,opacity:.88,order:1,side:FrontSide,
    finish:'diffuseColor.a*=1.-.47*smoothstep(.136,.166,p.y);',
    pattern:'diffuseColor.rgb*=.76+.34*pigment(p*28.)+.09*pigment(p*104.);'})
  const pos=mesh.geometry.attributes.position,rest=pos.array.slice()
  mesh.geometry.boundingSphere.radius+=.18
  // During the stance interval, use the inverse turn of the body relative
  // to mid-stance. A planted toe then has exactly zero speed in the mud.
  // During recovery, the toe travels forward along an arc above the floor.
  return t=>{
    for(const {from,end,toeX,toeZ,patch,lag} of feet) {
      const k=t/stepTime+lag,phase=k-Math.floor(k)
      const progress=(phase-duty)/(1-duty)
      const up=phase<duty?0:sin(PI*progress)**2
      const delta=rate*stepTime*(phase<duty?duty*.5-phase:-.5*duty*cos(PI*progress))
      const C=cos(delta)-1,S=sin(delta)
      const dx=C*toeX+S*(orbit+toeZ),dz=-S*toeX+C*(orbit+toeZ)
      if(patch) {
        patch.position.x=toeX+dx
        patch.position.z=toeZ+dz
        patch.material.uniforms.shade.value=.47-.35*up
      }
      for(let i=from;i<end;i++){
        const j=3*i,x=rest[j],y=rest[j+1],z=rest[j+2]
        const w=1-smooth(y,.019,.134)
        pos.setXYZ(i,x+w*dx,y+.036*w*up,z+w*dz)
      }
    }
    pos.needsUpdate=true
    mesh.geometry.computeVertexNormals()
  }
}

// A small lithodid can take shelter between the anterior tube feet. Its
// jointed walking legs clasp the host and the two chelipeds point forward.
// The focus is a child of the host, including in the close-up view.
function juvenile(host,time) {
  const label='海猪腹侧的幼蟹'
  const focus=group(host,label,.195,.136,.176,.099)
  focus.rotation.x=1.75
  const shell=new Tissue(),legs=new Tissue(),claws=new Tissue()
  const back=(a,v)=>{
    const r=.406*v*(1+.064*cos(a*4)+.022*cos(a*15))
    return [r*cos(a),.211*(1-v*v)+.018*cos(a*3),.94*r*sin(a)*(1-.133*cos(a))]
  }
  shell.grid(56,21,(u,v)=>{
    const [x,y,z]=back(TAU*u,v)
    return [x,y,z,0xc14d4a,.77+.17*cos(9*u*TAU)*sin(26*v)]
  })
  shell.oval([-.018,-.014,0],[.387,.131,.367],0x983244,22)
  for(let i=0;i<68;i++) {
    const v=Math.sqrt((i+.5)/68),a=2.39996*i
    const [x,y,z]=back(a,v)
    const h=.081+.107*(.5+.5*cos(13.4*i))**3
    shell.strand([[x,y-.034,z],[x*(1+.14*v),y+.035,z*(1+.17*v)],
      [x*(1+.37*v),y+h,z*(1+.37*v)]],[.045,.027,.001],0xcd7067,8,4)
  }
  for(const s of [-1,1]) {
    shell.oval([.328,.102,.124*s],[.082,.057,.049],0xcc5c4d,12,-.06,-s*.27)
    shell.oval([.385,.124,.144*s],[.034,.039,.03],0x4a1b2d,12)
    shell.strand([[.377,.067,.051*s],[.569,.106,.089*s],[.786,.057,.171*s]],
      [.012,.007,.001],0xd99874,5,8)
    for(let j=0;j<3;j++) {
      const x=.12-j*.168
      const upper=s===1
      // Endpoints are folded back against the underside, not into the mud.
      const k=upper?.66:1
      const points=[[x,-.03,.192*s],[x-.075,-.04,.402*s],
        [(x-.051)*3.15,upper?.39:.15,.87*s*k],[(x-.04)*5.34,upper?.18:-.21,(1.14-.14*j)*s*k],
        [(x-.045)*5.03,upper?-.22:-.54,(1.10-.15*j)*s*k]]
      legs.strand(points,[.047,.046,.038,.027,.0006],0xcd6259,8,17)
      for(let m=1;m<4;m++)legs.oval(points[m],[.047,.044,.042],0xe49170,9)
      for(let q=1;q<=9;q++) {
        const t=.10*q,from=points[1],end=points[2]
        const [px,py,pz]=from.map((n,i)=>n+(end[i]-n)*t)
        legs.strand([[px,py,pz],[px+.008,py+.044,pz],[px+.021,py+.075,pz]], [.015,.012,.0004],0xf5a087,4,2)
      }
    }
    const h=s<0?.092:.028
    claws.strand([[.239,.006,.214*s],[.47,-.028,.384*s],[.629,h,.466*s],[.86,h,.372*s]],
      [.048,.038,.052,.032],0xc85048,8,10)
    claws.oval([.841,h,.364*s],[.128,.055,.066],0xd47c61,12,0,.37*s)
    for(const k of [-1,1])claws.strand([[.867,h,.359*s],[.993,h+k*.044,.311*s],
      [1.063,h+k*.009,.264*s]],[.042,.022,.002],0xe0a686,6,6)
  }
  const pattern='diffuseColor.rgb*=vec3(.95,1.10,1.31)*(.40+.76*pigment(p*28.)+.45*pigment(p*7.));'
  shell.mesh(focus,'幼蟹带刺的甲壳',{shine:34,specular:0x653938,pattern})
  legs.mesh(focus,'幼蟹的三对长步足',{shine:37,pattern})
  claws.mesh(focus,'前伸的两只螯',{time,shine:27,pattern,flex:`
    float reach=smoothstep(.36,1.,p.x);
    p.z+=.051*reach*sin(bioTime*1.97+sign(p.z));
    p.y+=.037*reach*cos(bioTime*2.19+sign(p.z));
  `})
  return {label,focus,radius:.024,elevation:.13,get azimuth(){return host.parent.rotation.y+.08}}
}

function scotoplanes(root,near,L,x,z,angle,phase) {
  const label='海猪',focus=group(root,label,x,mud+.205*L,z,L)
  const animal=group(focus,'海参',0,-.205,0)
  const patch=shadow(animal,0,.0027,0,.75,.42,.76)
  const time={value:0},orbit=.96,rate=.021
  body(animal,time,near)
  mouth(animal,time,near)
  const crab=near?juvenile(animal,time):null
  const walk=gait(animal,near,orbit,rate)
  function tick(t) {
    const a=angle+t*rate
    time.value=t+phase
    focus.position.x=x+L*orbit*(sin(a)-sin(angle))
    focus.position.z=z+L*orbit*(cos(a)-cos(angle))
    focus.rotation.y=a
    patch.material.uniforms.shade.value=.72+.015*cos(1.85*time.value)
    walk(time.value)
  }
  return {tick,focus,radius:.54*L,label,crab}
}

export function seaPigs(root) {
  const a=scotoplanes(root,true,.14,-.018,-.85,-.51,0)
  const b=scotoplanes(root,false,.109,.336,-1.21,-2.56,1.45)
  const c=scotoplanes(root,false,.129,-.319,-1.341,.67,3.57)
  return {
    tick(t){a.tick(t);b.tick(t);c.tick(t)},
    focus:a.focus,radius:a.radius,label:a.label,
    elevation:.38,
    extras:[a.crab,{focus:b.focus,radius:b.radius,label:'泥坡上的小海猪',elevation:.41}]
  }
}
