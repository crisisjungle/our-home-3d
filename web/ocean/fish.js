import * as T from 'three'
import {turtle,ray,otter} from './fish-swimmers.js'
import {swim,turn} from './fish-form.js'
import {species,anatomy,membranes} from './fish-shapes.js'
import {scales} from './fish-skin.js'
import {school,silverWall,coralTips} from './fish-schools.js'

const {sin,cos}=Math

// Closed observation paths, in local metres. A pause at the coral head is
// allowed to last longer than a transit. Heading follows the swimmer's path.
function circuit(period,coords){
  const curve=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)),true)
  const point=new T.Vector3(),tangent=new T.Vector3()
  return (object,t)=>{
    const u=((t/period)%1+1)%1
    curve.getPoint(u,point)
    curve.getTangent(u,tangent)
    swim(object,point.x,point.y,point.z,tangent.x,tangent.y,tangent.z,.11*sin(turn*u-.4))
  }
}

function orbit(x,y,z,w,h,d,period,phase=0,tilt=.13){
  return (object,t)=>{
    const a=t*turn/period+phase
    swim(object,x+w*sin(a),y+h*sin(2*a-.24),z+d*cos(a),w*cos(a),h*2*cos(2*a-.24),-d*sin(a),tilt*sin(a-.41))
  }
}

export function makeFish(root,id,random){
  const tickers=[],flocks=[],targets=[],details=[],neighbours=[],clock={value:0}
  const geometry=new Map()
  function specimen(name,path,size=1,label=species[name].name,phase=.8,collection=targets){
    const s=species[name]
    if(!geometry.has(name))geometry.set(name,[anatomy(s,true),membranes(s)])
    const [body,fins]=geometry.get(name)
    const focus=new T.Mesh(body,scales(name,clock,phase))
    const foil=new T.Mesh(fins,scales(name,clock,phase,true))
    foil.name=s.name+' · 半透明鳍膜'
    focus.add(foil)
    focus.name=label
    focus.scale.setScalar(size*s.length)
    root.add(focus);tickers.push(t=>path(focus,t))
    const item={focus,label,radius:.54*size*s.length}
    neighbours.push(item)
    if(label)collection.push(item)
    return item
  }
  function swarm(...args){flocks.push(school(root,clock,random,neighbours,...args))}

  if(id===1){
    // Red Sea Bit, 00:02 and 00:07–00:09. Pass between the two table
    // corals on the left of the sand channel before returning to the glass.
    const striped=specimen('sergeant',circuit(21.6,[
      [-.083,-.147,-.677],[.238,-.115,-.74],[.379,-.132,-1.067],
      [.136,-.224,-1.457],[-.232,-.321,-1.854],[-.542,-.374,-2.036],
      [-.783,-.408,-1.966],[-.887,-.445,-1.762],[-.724,-.347,-1.468],
      [-.571,-.254,-1.216],[-.454,-.19,-.884],[-.293,-.163,-.715]
    ]))
    tickers.push(()=>{
      const {x,z}=striped.focus.position
      const light=.51+.49*T.MathUtils.smoothstep(Math.hypot(x+.667,z+2.25),.19,.71)
      striped.focus.material.color.setScalar(light)
      striped.focus.children[0].material.color.setScalar(light)
    })
    specimen('sergeant',orbit(.073,.023,-1.197,.47,.055,.17,14.1,.93),.861,'',.13)
    swarm('sergeant',14,[-.07,.12,-1.91],[1.14,.098,.345],[.39,.32,.254],.28,0,2.76)
    swarm('sergeant',37,[1.39,.551,-3.15],[.967,.137,.448],[1.05,.62,.53],.314,-1,2.11,.83)
    swarm('chromis',46,[-1.04,-.039,-1.94],[.43,.047,.24],[.63,.206,.29],.54,-.9,2.8)
    swarm('anthias',34,[.56,.038,-2.24],[1.08,.087,.21],[.578,.224,.277],.23,.89,3.56,.81)
    swarm('sergeant',7,[-.49,-.413,-1.805],[.236,.044,.079],[.329,.06,.084],.59,1.947,1.72,.73)
    swarm('sergeant',8,[-.683,.007,-2.344],[.42,.033,.14],[.294,.06,.177],.46,.397,2.41,.81)
  }
  if(id===2){
    // Red Sea Bit, 00:04–00:10. The smaller fish stays tucked among
    // the tentacles, then peeks out; its partner approaches from the right.
    specimen('clown',circuit(20,[
      [.008,-.255,-1.067],[-.067,-.264,-1.112],[-.207,-.252,-1.121],[-.39,-.268,-1.228],
      [-.488,-.289,-1.377],[-.395,-.305,-1.504],[-.245,-.236,-1.474],[-.117,-.202,-1.307],
      [.021,-.203,-1.231],[.092,-.252,-1.095]
    ]))
    const juvenile=specimen('clown',circuit(18,[
      [-.31,-.324,-1.313],[-.335,-.377,-1.34],[-.319,-.411,-1.392],[-.283,-.394,-1.384],
      [-.259,-.35,-1.331],[-.213,-.327,-1.257],[-.174,-.314,-1.198],[-.156,-.362,-1.234],
      [-.204,-.339,-1.265],[-.258,-.317,-1.264]
    ]),.616,'双带海葵鱼 · 小个体',.24)
    // A side-on camera would enter the anemone when the juvenile hides.
    juvenile.elevation=.49
    // The anemone shader uses this shared point to part the tentacles.
    tickers.push(()=>{
      root.userData.clown?.copy(juvenile.focus.position)
      root.userData.clownAxis?.set(1,0,0).applyQuaternion(juvenile.focus.quaternion)
    })
    specimen('puffer',orbit(.52,-.365,-1.596,.297,.043,.276,21.2,3.43),.96)
    swarm('chromis',36,[1.112,.167,-2.46],[.703,.165,.31],[.392,.32,.53],.35,1.14,3.29,.92)
    swarm('anthias',17,[-1.24,.084,-2.28],[.461,.124,.24],[.23,.207,.21],.39,-.619,3,.81)
  }
  if(id===3){
    specimen('butterfly',circuit(16,[
      [-.106,-.289,-.961],[.278,-.326,-1.075],[.516,-.355,-1.374],[.37,-.246,-1.698],
      [-.042,-.185,-1.868],[-.425,-.214,-1.758],[-.537,-.271,-1.363],[-.361,-.301,-1.067]
    ]))
    specimen('parrot',circuit(21,[
      [-.167,-.474,-1.358],[-.453,-.495,-1.573],[-.424,-.593,-1.992],[-.23,-.483,-2.53],
      [.156,-.442,-2.728],[.398,-.396,-2.368],[.473,-.435,-1.934],[.312,-.521,-1.461]
    ]))
    specimen('sohal',orbit(.0,.122,-1.726,.843,.089,.441,15.3,2.79))
    swarm('anthias',47,[1.14,.028,-1.84],[.485,.078,.331],[.526,.151,.33],.45,1.07,3.13,.96)
    swarm('sergeant',12,[-1.18,.235,-2.244],[.481,.115,.349],[.55,.248,.36],.349,-.378,2.79)
  }
  if(id===4){
    specimen('chromis',orbit(-.13,-.185,-.85,.347,.035,.238,11.62,.056))
    specimen('anthias',orbit(.21,-.104,-1.07,.268,.045,.137,9.79,2.86))
    const tips=coralTips(root)
    swarm('chromis',84,[-.825,-.119,-1.682],[.423,.067,.21],[.662,.19,.38],.43,-.31,4.212,1,tips)
    swarm('chromis',62,[.87,.18,-2.661],[.656,.145,.27],[.93,.254,.407],.38,.93,3.97,1,tips)
    swarm('anthias',48,[.644,-.094,-1.746],[.933,.048,.31],[.627,.18,.366],.29,.711,3.37,.937,tips)
    swarm('anthias',63,[-1.852,.36,-3.2],[1.473,.116,.46],[1.198,.453,.362],.21,-.528,2.38,.95,tips)
    swarm('chromis',43,[-.334,-.237,-2.306],[.232,.091,.114],[.339,.129,.24],.537,.131,3.47,.657,tips)
    swarm('chromis',27,[-.255,-.263,-2.418],[.202,.102,.19],[.283,.089,.161],.58,3.21,3.29,.57,tips)
  }
  if(id===5){
    specimen('sardine',orbit(.026,.016,-1.066,.636,.055,.239,9.41,-.27,.34))
    swarm('sardine',67,[-.31,.315,-1.895],[.794,.148,.367],[1.278,.436,.384],.48,-.11,.94,1.02)
    const shoal=silverWall(root,clock,random)
    details.push(shoal)
    tickers.push(shoal.tick)
  }
  if(id===6){
    specimen('queen',orbit(.02,-.169,-1.34,.528,.063,.399,16.82,-.133))
    // Two parallel paths over the anterior face of the brain coral.
    const blue=specimen('blue',orbit(-1.05,-.593,-1.073,.223,.027,.047,13.62,.06),1,'蓝光鳃鱼',.61,details)
    blue.radius=.077
    specimen('blue',orbit(-1.05,-.53,-1.108,.241,.024,.039,13.62,-.36),.79,'',1.93)
    swarm('blue',41,[.035,.146,-2.442],[.64,.077,.409],[.403,.313,.446],.45,.347,3.27)
    swarm('blue',32,[-.704,.027,-1.342],[.328,.086,.24],[.381,.19,.218],.508,2.49,3.04,.863)
  }
  if(id===7){
    specimen('rockfish',orbit(.02,-.247,-1.223,.459,.061,.291,22.94,.061))
    specimen('blacksmith',orbit(.136,.091,-1.364,.523,.078,.254,15.4,2.53))
    swarm('blacksmith',37,[-.02,.318,-2.64],[.62,.118,.49],[.377,.45,.43],.38,-.209,3.06)
    swarm('rockfish',12,[.05,-.121,-2.416],[.554,.125,.432],[.439,.209,.25],.205,.925,3.08,.823)
    swarm('blacksmith',52,[.041,1.228,-4.21],[1.236,.131,.32],[.688,.627,.42],.181,.772,2.63,.829)
  }
  if(id===8){
    swarm('sardine',35,[.2,-.691,-4.31],[1.711,.284,.768],[1.2,.421,.292],.297,-.281,1.342)
  }
  if(id===9){
    specimen('squirrel',orbit(-.04,-.252,-.98,.418,.061,.213,17.32,-.156))
    swarm('squirrel',13,[-.336,-.116,-2.19],[.45,.085,.233],[.366,.176,.359],.235,.753,3.24,.867)
  }
  if(id>=7){
    const swimmer=({7:otter,8:turtle,9:ray})[id](root,clock)
    targets.push(swimmer);tickers.push(swimmer.tick)
    if(id===8){
      const face=new T.Object3D()
      face.position.set(.497,.041,0)
      swimmer.focus.add(face)
      details.push({label:'绿海龟 · 头颈花纹',focus:face,radius:.158,azimuth:.66,elevation:.54})
    }
    neighbours.push({focus:id===9?swimmer.focus.parent:swimmer.focus,radius:id===9?.696:swimmer.radius})
  }
  function tick(t,camera){
    clock.value=t
    for(const run of tickers)run(t,camera)
    for(const run of flocks)run(t,camera)
  }
  tick(0)
  return {...targets[0],extras:targets.slice(1),details,tick}
}
