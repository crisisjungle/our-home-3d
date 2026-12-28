import {InstancedMesh,Object3D,Matrix4,DynamicDrawUsage} from 'three'
import {Tissue,group,profile,shadow,smooth,TAU,mud} from './deep-anatomy.js'
const {sin,cos,PI,pow}=Math

// The dorsal line of the abdomen forms an arc between the horizontal tail
// fan and the cephalothorax. Each overlapping plate extends down the flank.
const shrimpContour=profile([
  [-.402,.025,.070,.025],[-.348,.043,.119,.039],[-.26,.067,.183,.065],
  [-.175,.081,.235,.106],[-.096,.088,.268,.126],[-.008,.095,.294,.131],
  [.107,.107,.320,.127],[.217,.108,.316,.114],[.295,.081,.267,.128],
  [.352,.028,.234,.165],[.384,.001,.228,.227]
])
function carapace(shell,near) {
  const segments=[-.401,-.307,-.241,-.180,-.110,-.043,.023,.384]
  for(let j=0;j<7;j++) {
    const front=j===6
    const start=segments[j],end=segments[j+1]
    let x,w,top,base
    shell.grid(near?42:14,front?(near?38:8):(near?10:4),(u,v)=>{
      if(!u) {
        x=start+(end-start)*v
        ;[w,top,base]=shrimpContour(x)
      }
      const a=u*TAU,low=.5-.5*sin(a),t=1-v
      const scale=smooth(x,-.40,-.31)*(1-smooth(x,.298,.369))
      const edge=scale*(1-smooth(v,0,front?.057:.245))
      const lip=pow(low,2)
      const collar=j===4?.049:.028
      const y=top+(base-top)*low+.004*edge*sin(a)-
        lip*scale*(.011+.018*sin(PI*v))*(front?.7:1)
      const offset=(j===0?0:collar*low+.009)*t*t
      const mod=front?.018*sin(a*8)+.012*cos(a*15):.018
      const tint=front?0xd4c9b6:0xd6d1c9
      return [x-offset,y,w*cos(a)*(1.+mod+.105*edge),tint,
        (.75+.23*sin(PI*v)+.37*edge)*(.65+.33*(1.-low))]
    })
  }
  for(const s of [-1,1]) {
    shell.oval([.314,.244,.049*s],[.020,.016,.018],0x90776b,near?16:8)
    shell.oval([.319,.249,.054*s],[.008,.008,.008],0xd6bfa2,8)
    shell.oval([.347,.203,.051*s],[.072,.014,.021],0xb7a99a,near?12:8,-.30,-.39*s)
    for(let i=0;i<2;i++) {
      const side=s*(.39+.47*i)
      shell.grid(near?17:9,near?7:4,(u,v)=>{
        const a=PI*v
        const w=pow(sin(a),.61)*cos(u*TAU)
        const x=-.365-v*(.161-.024*i)
        return [x+.014*w,.048-.031*v+.009*sin(u*TAU)*sin(a),
          side*(.008+.103*v)+.039*w,0xd5c2ae,.73+.13*cos(13*a)]
      })
    }
  }
  shell.oval([-.444,.036,0],[.091,.014,.031],0xc7a580,near?14:8,.192)
}

function appendages(legs,near) {
  for(const s of [-1,1]) {
    for(let j=0;j<5;j++) {
      const k=j/4
      const x=.263-.223*k,z=.052*s
      const xTip=x+.126-.232*k
      const zTip=s*(.138+.058*sin(k*PI))
      const points=[[x,.151,z],[x-.043,.084,s*.076],[x+.018-.088*k,.109,s*.145],
        [xTip,.045,zTip],[xTip+.029-.063*k,.005,zTip+s*.012]]
      legs.strand(points,[.014,.012,.008,.005,.001],0xd3bfa4,near?8:4,near?13:6)
      if(near){
        for(let l=1;l<4;l++)legs.oval(points[l],[.013-l*.0016,.013-l*.0016,.011-l*.0014],0xc19f7c,8)
        if(j<2) {
          const tip=points.at(-1)
          legs.strand([points[3],[tip[0]+.003,.016,tip[2]],[tip[0]+.009,.009,tip[2]]],
            [.005,.003,.0004],0xe4d4ba,6,6)
        }
      }
      const rear=-.068-.052*j
      legs.strand([[rear,.128-.013*j,s*.045],[rear-.037,.088-.012*j,s*.053],
        [rear-.085,.043-.006*j,s*.045]],[.013,.016,.003],0xb4a898,near?7:4,near?8:4)
    }
    legs.strand([[.295,.221,s*.046],[.404,.225,s*.109],[.526,.234,s*.168],
      [.688,.190,s*.242],[.844,.167,s*.315]],
      [.008,.005,.003,.002,.0007],0xf2e3c6,near?7:4,near?28:10)
    legs.strand([[.312,.225,s*.047],[.447,.255,s*.058],[.593,.314,s*.065],
      [.753,.340,s*.055]],[.007,.004,.002,.0008],0xd2be9d,near?6:4,near?17:6)
    if(near)for(let j=0;j<8;j++) {
      const k=j/8
      legs.strand([[.304,.174,s*.036],[.355,.141,s*.053],[.395+.055*k,.068+.043*k,s*.083]],
        [.005,.003,.0006],0xe2d2af,5,6)
    }
  }
}

function crustacean(root,time,near) {
  const body=group(root,'热泉真虾'),shell=new Tissue(),legs=new Tissue()
  carapace(shell,near)
  appendages(legs,near)
  shell.mesh(body,'头胸甲、六节腹甲和尾扇',{shine:53,soft:.15,specular:0x716250,
    pattern:`
      float v=pigment(p*33.);
      diffuseColor.rgb*=.75+.38*v+.13*pigment(p*110.);
      float saddle=exp(-235.*dot(p.xy-vec2(.18,.218),p.xy-vec2(.18,.218)));
      diffuseColor.rgb*=vec3(1.,1.-.26*saddle,1.-.41*saddle);
    `})
  legs.mesh(body,'触角、步足和游泳足',{time,shine:29,soft:.27,flex:`
    float phase=bioTime*3.8+modelMatrix[3].x*43.+modelMatrix[3].z*14.;
    #ifdef USE_INSTANCING
      phase+=instanceMatrix[3].x*71.+instanceMatrix[3].z*31.;
    #endif
    float flagellum=smoothstep(.343,.86,p.x);
    p.z+=.085*flagellum*sin(phase*.45-6.2*p.x+4.*p.z);
    p.y+=.048*flagellum*sin(phase*.75-6.5*p.x);
    float up=sin(phase+27.*p.x+sign(p.z)*1.6);
    float leg=(1.-smoothstep(.017,.131,p.y))*smoothstep(-.35,-.09,p.x);
    p.x+=leg*.019*cos(phase+26.*p.x+sign(p.z)*1.6);
    p.y+=leg*.021*max(0.,up);
  `})
  return body
}

// Limpets remain attached to the substrate. The cone is off-centre with
// radial ribs and a mineral-stained margin rather than a smooth hemisphere.
function limpets(root,random,occupied) {
  const label='热泉帽贝'
  const focus=group(root,label,-.059,mud+.0035,-.843)
  const shells=new Tissue(),beds=[]
  for(let i=0;i<73;i++) {
    const x=i===0?-.059:(random()-.5)*.82,z=i===0?-.843:-.698-.73*random()
    if(occupied.some(([a,b])=>Math.hypot(x-a,z-b)<.037))continue
    if(Math.abs(x)<.05&&Math.abs(z+.85)<.024)continue
    const r=i===0?.012:.004+.008*random(),shade=.44+.42*random()
    if(beds.some(([a,b,d])=>Math.hypot(x-a,z-b)<d+r))continue
    beds.push([x,z,r])
    const orientation=random()*TAU,X=cos(orientation),Z=sin(orientation)
    shells.grid(i===0?104:24,i===0?22:6,(u,v)=>{
      const a=u*TAU
      const radius=r*(.0002+pow(v,.79))*(1+.043*sin(17*a)+.032*cos(11*a))
      const px=radius*sin(a)+.32*r*(1-v),pz=.809*radius*cos(a)
      const h=.566*r*(1-v**1.5)
      return [x+X*px-Z*pz,mud+.0001+h,z+Z*px+X*pz,v>.94?0x917452:0xe3d1b3,
        (.87+.163*cos(17*a)+.091*sin(26*v))*shade]
    })
  }
  // Fine irregular growth ridges radiate away from the off-centre apex.
  const bands=`
    float ring=length(p-vec3(-.059,-.4965,-.843))*10980.+2.*pigment(p*450.);
    float detail=(1.-smoothstep(.012,.017,length(p.xz-vec2(-.059,-.843))));
    detail*=1.-smoothstep(1.,3.36,fwidth(ring));
  `
  shells.mesh(root,'矿物表面的帽贝',{shine:12,
    pattern:bands+'diffuseColor.rgb*=(.61+.64*pigment(p*882.))*(1.+.08*detail*cos(ring));',
    relief:bands+'height=.000027*sin(ring);visibility=detail;'})
  shadow(root,-.059,mud+.00024,-.843,.019,.017,.78)
  return {focus,radius:.014,label,elevation:.47}
}

export function ventShrimp(root,random) {
  const time={value:0},label='热泉虾',L=.057
  const focus=group(root,label,0,mud+.16*L,-.85,L)
  const hero=crustacean(focus,time,true)
  hero.position.set(-.047,-.16,0)
  shadow(focus,-.047,-.154,0,.735,.294,.75)
  const bed=group(root,'虾群')
  const template=crustacean(bed,time,false)
  const family=[]
  const places=[[-.107,-.911],[.063,-.793],[.116,-.871],[-.174,-.813],[.201,-.839]]
  // Several close groups beyond the clear foreground, with room for the
  // antennae to overlap while their carapaces stay apart.
  for(let i=0;i<130&&places.length<36;i++){
    const bank=i%3===0?.157:-.096
    const x=bank+(random()-.5)*.237,z=-.954-.234*random()
    if(places.every(([ox,oz])=>Math.hypot(x-ox,z-oz)>.048))places.push([x,z])
  }
  const familyShadow=shadow(template,0,.005,0,.74,.28,.68)
  familyShadow.updateMatrix()
  const instances=template.children.map(mesh=>{
    const pool=new InstancedMesh(mesh.geometry,mesh.material,places.length)
    pool.name=mesh.name
    pool.renderOrder=mesh.renderOrder
    pool.instanceMatrix.setUsage(DynamicDrawUsage)
    bed.add(pool)
    return pool
  })
  template.removeFromParent()
  const footprint=new Matrix4()
  places.forEach(([x,z],i)=>{
    const member=new Object3D()
    const size=.031+.022*random()
    member.position.set(x,mud,z)
    member.rotation.y=random()*TAU
    member.scale.setScalar(size)
    family.push([member,x,z,random()*TAU,i])
  })
  const shells=limpets(root,random,places)
  function tick(t) {
    time.value=t
    focus.rotation.y=-.34+.078*sin(t*.68)
    focus.position.x=.007*sin(t*.69)
    focus.position.z=-.85+.003*sin(t*.69)
    for(const [member,x,z,k,i] of family) {
      const d=.0032*sin(.57*t+k)+.0007*sin(t*2.86+k)
      member.position.x=x+cos(member.rotation.y)*d
      member.position.z=z-sin(member.rotation.y)*d
      member.updateMatrix()
      instances[0].setMatrixAt(i,member.matrix)
      instances[1].setMatrixAt(i,member.matrix)
      instances[2].setMatrixAt(i,footprint.multiplyMatrices(member.matrix,familyShadow.matrix))
    }
    for(const pool of instances)pool.instanceMatrix.needsUpdate=true
  }
  return {tick,focus,radius:L*.77,label,elevation:.36,extras:[shells]}
}
