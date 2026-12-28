// This runs inside the isolated Three.js browser test. Compare the analytic
// walk surface to the actual rendered stone, independently of the roof grid.
export function verifyAgone(place,obj,check){
  const h=place.approach,tread=4.96/9,pitch=.665
  const tests=[]
  for(const z of [-1,0,1]){
    for(let j=0;j<9;j++)tests.push([-7.5+(j+.46)*tread,z,.19*(j+1)])
    tests.push([-2.073,z,1.71],[-1.192,z,1.8675],[-.772,z,2.025])
  }
  for(const s of [-1,1]){
    for(const x of [-5.82,-5.2,-4.47])for(let j=0;j<3;j++){
      tests.push([x,s*(15.458-(j+.5)*tread),.19*(j+1),j===1])
    }
    const block=(x,z)=>{
      check(h(x,z)==null,'open gate at '+x+','+z)
      check(obj.height(x,z)>.85,'missed iron at '+x+','+z)
    }
    for(let z=2*pitch;z<22*pitch;z+=.0825)block(-6.775,z*s)
    for(let x=-6.775;x< -2.952;x+=.069)block(x,s*22*pitch)
    for(let r=0;r<2*pitch;r+=.041)block(-6.775-r*Math.sin(.772),s*(2*pitch+r*Math.cos(.772)))
  }
  for(let z=-1.071;z<1.08;z+=.162){
    let last=0
    for(let j=0;j<186;j++){
      const x=-7.992+j*.041,v=h(x,z)
      check(v!=null&&v>=last&&v-last<.191,'gate path '+x+','+z)
      last=v
    }
    check(Math.abs(last-2.025)<.0001,'portal level')
  }
  // Only horizontal faces within the envelope of the treads can support
  // feet. A projecting piece of cornice must not mask a hole in the stairs.
  const found=tests.map(()=>false)
  for(const mesh of obj.group.children){
    if(!mesh.isMesh||mesh.userData.level<0)continue
    const geom=mesh.geometry,xyz=geom.attributes.position.array,idx=geom.index?.array
    for(let i=0;i<(idx?.length??xyz.length/3);i+=3){
      const a=3*(idx?idx[i]:i),b=3*(idx?idx[i+1]:i+1),c=3*(idx?idx[i+2]:i+2)
      const y=xyz[a+1]
      if(y<.18||y>2.027||y!==xyz[b+1]||y!==xyz[c+1]||xyz[a]>0)continue
      const x=xyz[a],z=xyz[a+2],dx=xyz[b]-x,dz=xyz[b+2]-z,u=xyz[c]-x,v=xyz[c+2]-z
      const k=dx*v-u*dz
      if(Math.abs(k)<1e-9)continue
      for(let t=0;t<tests.length;t++){
        if(found[t])continue
        const [p,r,h]=tests[t]
        if(Math.abs(h-y)>.002)continue
        const a=((p-x)*v-u*(r-z))/k,b=(dx*(r-z)-dz*(p-x))/k
        if(a>=-1e-5&&b>=-1e-5&&a+b<=1.00001)found[t]=true
      }
    }
  }
  for(let i=0;i<tests.length;i++){
    const [x,z,y,onRail]=tests[i]
    check(onRail?h(x,z)==null:Math.abs(h(x,z)-y)<.002,'step level '+tests[i])
    check(found[i],'missing stone '+tests[i])
  }
}

import * as T from 'three'
import objects from '../../../web/europe/place/street-objects.json'

export function verifyCrossing(rows,door,buildings,check,plates){
  const height=(x,z)=>rows.height(x+door.x,z+door.z)-door.y
  const lamps=objects.agnese.filter(o=>o.kind==='street_lamp')
  check(lamps.length===14,'lamp count')
  for(const {line:[[x,z]]}of lamps)check(Math.abs(height(x,z)-9.701)<.001,'road lamp '+x+','+z)
  const fountain=buildings[2]
  check(fountain.height(-28.62,-76.49)>4.24&&fountain.height(-28.62,-76.49)<4.35,'Moor head')
  const rim=objects.agnese.find(o=>o.id===262032514).outer.map(([a,b])=>
    new T.Vector2(-28.62+(a+28.62)*1.083,-76.49+(b+76.49)*1.083))
  const border=new T.CurvePath()
  for(let i=0;i<rim.length;i++)border.add(new T.LineCurve(rim[i],rim[(i+1)%rim.length]))
  for(let i=0;i<24;i++){
    const p=border.getPoint(i/24),q=border.getPoint((i+1)/24)
    for(let j=0;j<10;j++){
      const point=p.clone().lerp(q,j/10)
      check(height(point.x,point.y)>.41,'walk through rail '+i+','+j)
    }
    const x=-28.62+(p.x+28.62)*1.13,z=-76.49+(p.y+76.49)*1.13
    check(height(x,z)<.41,'raised pavement '+x+','+z)
  }
  for(const {camera:[x,,z],key} of plates){
    check(height(x,z)<.41,'station overlaps furniture '+key)
    for(const object of buildings){
      check(object.height(x,z)<.85,'station under obstacle '+key)
    }
  }
}
