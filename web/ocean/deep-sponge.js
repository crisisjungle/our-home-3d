import {Tissue,group,mud,profile,shadow,smooth,TAU} from './deep-anatomy.js'
const {sin,cos,PI}=Math

// The Cook Islands sequence follows one pale tube, not the open basket seen
// later in the compilation. Distances below are fractions of standing height.
// Run along the ground from the narrow tip, around a quarter-circle, then up.
const foot=.409,bend=.126,elbow=foot+bend*PI/2
const heel=.067,vertical=heel+bend,total=elbow+1-vertical
const girth=profile([
  [0,.0003],[.055,.028],[.138,.049],[.265,.061],[foot,.076],
  [elbow,.084],[elbow+.103,.086],[elbow+.232,.084],[elbow+.358,.075],
  [elbow+.461,.080],[elbow+.619,.086],[total-.055,.086],[total,.084]
])

function section(s,phase){
  const arc=Math.min(PI/2,Math.max(0,(s-foot)/bend))
  const up=sin(arc),across=cos(arc)
  const skirt=smooth(s,0,foot)
  const height=Math.max(0,s-elbow)
  const x=Math.min(0,s-foot)-bend*(1-up)+height*(.011*sin(7*height+phase)+.024*cos(phase))
  const y=heel+bend*(1-across)+height-.071*(1-skirt)**2
  const z=.008*sin(11*s+phase)+.011*height*cos(5*s+phase)
  const [radius]=girth(s)
  return {x,y,z,across,up,radius,s}
}

function tubePoint({x,y,z,across,up,radius,s},a,offset=0){
  const wave=.013*cos(3*a+1.6*s)+.009*sin(5*a+4*s)+.006*sin(11*a+14*s)
  const rings=.007*sin(187*s+.45*sin(21*s)+.28*cos(4*a+s))+.004*sin(367*s)
  const r=radius*(.97+wave+rings)+offset
  const h=.0014*smooth(s,total-.031,total)*sin(5*a)
  return [x+r*up*cos(a),y-r*across*cos(a)+h,z+r*sin(a)]
}

// The inner wall continues down through the opening, gradually losing light.
// A nearly level edge joins the two walls without capping the lumen.
function tube(wall,phase,near){
  const count=near?88:42
  let row
  for(const inside of [false,true]){
    const rows=inside?(near?86:36):(near?305:119)
    wall.grid(count,rows,(u,v)=>{
      if(!u)row=section(v*total,phase)
      const a=TAU*u
      const color=inside?0xbacaca:0xe0e2d9
      const shade=inside?.095+.71*smooth(v,.722,1):.85+.037*cos(9*a-13*v)
      return [...tubePoint(row,a,inside?-.156*row.radius:0),color,shade]
    },true,inside)
  }
  const end=section(total,phase)
  wall.grid(count,9,(u,v)=>{
    const a=TAU*u
    const p=tubePoint(end,a,-.156*end.radius*v)
    p[1]+=.0018*sin(PI*v)
    return [...p,0xedece3,.92-.11*v]
  })
}

function spicules(tissue,phase,near,random){
  const count=near?6080:910
  for(let i=0;i<count;i++){
    const s=total*(i+random())/count
    if(s<.042)continue
    const row=section(s,phase),a=TAU*random(),c=cos(a),d=sin(a)
    const origin=tubePoint(row,a,-.0013)
    const length=.004+.011*random()**2+.006*smooth(s,total-.025,total)
    const rake=.004*(random()-.37)+.009*smooth(s,total-.025,total)
    const width=.00062+.00038*random()
    // A tapering triangular prism. The same local frame follows the elbow,
    // so the fine projecting fibres are normal to the tube throughout.
    tissue.grid(3,1,(u,v)=>{
      const r=width*(1-.94*v)
      const depth=v*length
      const tangent=r*cos(TAU*u)+v*rake
      const sweep=r*sin(TAU*u)
      const radial=c*depth-d*sweep
      return [origin[0]+row.up*radial+row.across*tangent,
        origin[1]-row.across*radial+row.up*tangent,
        origin[2]+d*depth+c*sweep,0xf9f9f0,.78+.19*v]
    })
  }
}

const bands=`
  // Follow the arc length around the elbow. The straight vertical part
  // retains horizontal striations even as the tube changes diameter.
  vec2 elbow=p.xy-vec2(-.126,.193);
  float turn=clamp(atan(elbow.x,-elbow.y),0.,1.570796);
  float along=min(0.,elbow.x)+.126*turn+max(0.,elbow.y);
  float ring=along*315.+.44*sin(27.*along)+.48*sin(p.z*54.)+1.34*pigment(p*28.);
  float fine=1.-smoothstep(.91,3.18,fwidth(ring));
`
function specimen(root,x,z,H,yaw,random,near){
  const label='玻璃海绵'
  const focus=group(root,label,x,mud+.50*H,z,H)
  const axis=group(focus,'贴地弯管',0,-.50,0)
  axis.rotation.y=yaw
  const base=group(axis,'竖管中心',.079,0,0)
  const wall=new Tissue(),fibres=new Tissue()
  const phase=random()*TAU
  tube(wall,phase,near)
  spicules(fibres,phase,near,random)
  wall.mesh(base,'乳白细纹管壁与平口',{shine:23,soft:.19,specular:0x283435,
    pattern:bands+`
      float fuzz=pigment(p*vec3(564.,361.,574.));
      float tissue=.76+.18*pigment(p*63.)+.18*fuzz;
      diffuseColor.rgb*=tissue*(1.+.035*fine*sin(ring));
      diffuseColor.rgb*=mix(vec3(.44,.43,.35),vec3(1.),smoothstep(-.015,.126,p.y));
    `,
    relief:bands+'height=.00031*sin(ring);visibility=fine;',
    finish:'outgoingLight+=vec3(.137,.161,.164)*pow(fresnel,2.6);'})
  fibres.mesh(base,'绒毛状骨针',{shine:54,soft:.27,opacity:.53,order:1})
  shadow(base,-.240,.0013,0,.424,.166,.75)
  shadow(base,-.024,.0013,0,.191,.166,.68)
  shadow(base,-.411,.0013,0,.175,.097,.65)
  return {focus,radius:H*.517,label,elevation:.32,azimuth:yaw+.095}
}

export function glassSponges(root,random) {
  const hero=specimen(root,.016,-.857,.31,-.082,random,true)
  const second=specimen(root,-.322,-1.104,.117,-1.92,random,false)
  specimen(root,.36,-1.115,.158,.68,random,false)
  // The attached skeleton remains still. Suspended particles drift past it.
  return {...hero,tick(){},extras:[{...second,label:'侧面的玻璃海绵'}]}
}
