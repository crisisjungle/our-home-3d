import {MathUtils,Object3D,Vector3} from 'three'
import {anchor} from './cottage.js'
import {perBundle,radius,tie} from './lift.js'

const {clamp}=MathUtils,{sin,cos}=Math

// A suspended load has inertia. The lower fan, upper canopy and torsion
// about the swivel respond on different timescales to the same acceleration.
function spring(stiffness,drag){
  return {
    value:0,velocity:0,
    step(goal,dt){
      const n=Math.ceil(90*dt),h=dt/(n||1)
      for(let j=0;j<n;j++){
        this.velocity+=h*(stiffness*(goal-this.value)-drag*this.velocity)
        this.value+=h*this.velocity
      }
      return this.value
    }
  }
}

export function suspension(){
  const side=spring(12,3.62),fore=spring(9.8,3.27),twist=spring(15,4.2)
  const stretch=spring(24,4.75),axis=new Vector3()
  const upright=new Vector3(),offset=new Vector3(),mount=new Vector3(...anchor)
  let time=0,packed=0
  function reset(){
    time=packed=0
    for(const a of [side,fore,twist,stretch])a.value=a.velocity=0
  }
  // Hull axes in metres. +Z is forward. Apparent wind and acceleration
  // both trail the moving anchor. Counter-rotate against hull roll/pitch
  // so the mass keeps its bearing when the pilot banks under it.
  function step(group,physics,dt,f,iceland,change,{contacts,pose}){
    time+=dt
    packed=packed?MathUtils.damp(packed,physics.total,3.1,dt):physics.total
    const m=f.motion||{},speed=f.speed||0,turn=f.turn||0
    const air=clamp((speed-(m.windZ||0))/74,-1,1)
    const gust=clamp((m.gust||0)+.36*(m.cloud||0)+.55*(m.impact||0),0,1.4)
    const pulse=.021+.027*gust
    const x=side.step(.011*(m.windX||0)-.0039*(m.ax||0)-.093*turn*air+
      .76*(m.roll||0)+pulse*(sin(time*.85)+.56*cos(time*2.74)),dt)
    const z=fore.step(-.347*air-.0022*(m.az||0)-.76*(m.pitch||0)+
      pulse*(cos(time*1.19)+.39*sin(time*3.13)),dt)
    const yaw=twist.step(-.143*turn+.018*sin(.97*time),dt)
    if(change)stretch.velocity+=clamp(.63*change,-2.6,2.6)
    const rise=stretch.step(clamp(-.0043*(m.ay||0)-.004*(f.v||0),-.26,.26),dt)
    axis.set(x,0,z).clampLength(0,.456);axis.y=1
    axis.normalize()
    // Limit the shoulder's excursion, including the lever arm of the
    // chimney itself. This catches a counter-bank while the load still
    // swings the other way, keeping the crown inside the collision sweep.
    const roll=m.roll||0,pitch=m.pitch||0,reach=14.7
    upright.set(sin(roll)*cos(pitch),cos(roll)*cos(pitch),-sin(pitch))
    offset.copy(axis).multiplyScalar(reach).add(mount).projectOnPlane(upright)
    const span=8.37-.12*Math.max(physics.total,packed)/perBundle
    if(offset.lengthSq()>span*span){
      axis.copy(offset).setLength(span).sub(mount).projectOnPlane(upright).divideScalar(reach)
      axis.addScaledVector(upright,Math.sqrt(1-axis.lengthSq()))
    }
    group.quaternion.setFromUnitVectors(Object3D.DEFAULT_UP,axis.normalize())
    group.rotateY(yaw)

    // Bends propagate up the train. Adjacent knots share a travelling wave
    // but the top twists and stretches behind the shoulder of the bouquet.
    const flex=f.motion?1:iceland?.42:0
    const wash=flex*(.78+.47*gust+.25*Math.abs(air))
    const lag=clamp(-.088*twist.velocity-.035*turn,-.08,.08)
    const dx=clamp(-1.5*side.velocity+.46*x,-.71,.71)
    const dz=clamp(-1.5*fore.velocity+.51*z,-.73,.73)
    const expansion=.019+.01*sin(1.65*time)+.028*Math.abs(rise)
    const slack=m.slack||0
    pose.fill(0)
    for(const c of physics.columns){
      const X=c.x,Z=c.z
      const wave=1.81*time+.32*X+.21*Z
      // Nearby knots take up their slack together, a little ahead of the
      // outer edge. All the balloons on one line rise as a single train.
      const loose=slack*(1+.26*(1-slack)*sin(.57*X+.72*Z))
      // Short lines near the roof have less slack to pay out at takeoff.
      const travel=.52+1.03*MathUtils.smoothstep(c.levels[0].y,3.3,8.8)
      const lift=wash*(.147*sin(wave)+.057*cos(2.28*time-.51*Z+.28*X)) + rise*flex - travel*loose
      // The fan sags slightly and bends downwind. Taper the bow to zero
      // before the first balloon so upper ties cannot cross adjacent knots.
      c.bowX=1.44*x+.061*wash*sin(wave)+loose*(.052*X+.12)
      c.bowZ=1.47*z+.077*wash*cos(wave)+loose*(.052*Z-.24)
      for(const b of c.levels){
        if(b.scale<=.001)break
        const h=clamp((b.y-3)/19,0,1),u=h*h
        const arc=wave-2.4*h
        const width=1+flex*(expansion+.018*u+.018*h*sin(arc))
        const turnAtHeight=flex*u*lag
        const edge=MathUtils.smoothstep(b.index,.58*packed,packed)
        const angle=2.4*b.index+.57*sin(1.97*time+b.index*7.33)
        const r=b.below?flex*radius*(.112+.39*edge):0
        const neck=f.motion ? .028+.104*edge : 0
        // Tension pulls the bottom knots towards the reel. Upper trains
        // lean progressively less as their tethers become nearly vertical.
        const fan=f.motion ? (b.below ? .21+.27*edge : .39)/b.y : 0
        b.ux=X*fan+neck*(cos(angle)+.27*sin(arc))
        b.uz=Z*fan+neck*(sin(angle)+.31*cos(arc))
        b.uy=Math.sqrt(1-b.ux**2-b.uz**2)
        b.px=X*width+Z*turnAtHeight+flex*u*dx+.092*wash*h*cos(arc)+r*cos(angle)
        b.pz=Z*width-X*turnAtHeight+flex*u*dz+.085*wash*h*sin(arc)+r*sin(angle)
        b.py=b.y+lift+wash*h*(.19+.109*cos(arc))-(1-b.scale)*radius*(b.below?1.06:2.31)
          +r*.146*sin(2.9*angle)
        if(b.below){
          const a=b.below
          b.py=Math.max(b.py,a.py+1.12*a.size*a.scale*a.uy+.09+tie*b.size*b.scale*b.uy)
        }
        const k=4*b.index
        pose[k]=b.px;pose[k+1]=b.py;pose[k+2]=b.pz;pose[k+3]=b.size*b.scale
      }
    }
    // Give the exposed balloons room to move individually. Project nearby
    // envelopes apart in the horizontal plane, holding the fan tips fixed.
    if(!flex)return
    const {offsets,links}=contacts,{slots,total}=physics
    for(let pass=0;pass<4;pass++){
      let max=0
      for(let j=0;j<total;j++){
        const i=pass%2?total-1-j:j,a=i*4,ra=pose[a+3]
        if(!ra)continue
        for(let k=offsets[i],end=offsets[i+1];k<end;k++){
          const b=links[k],rb=pose[b+3]
          if(!rb)continue
          const x=pose[a]-pose[b],z=pose[a+2]-pose[b+2],y=(pose[a+1]-pose[b+1])*.84
          const r=1.008*(ra+rb),d=x*x+z*z
          if(d+y*y>=r*r||!d)continue
          const delta=Math.sqrt((r*r-y*y)/d)-1
          const t=slots[i].below ? (slots[b/4].below ? .5 : 1) : 0
          pose[a]+=x*delta*t;pose[a+2]+=z*delta*t
          pose[b]-=x*delta*(1-t);pose[b+2]-=z*delta*(1-t)
          max=Math.max(max,delta)
        }
      }
      if(max<.003)break
    }
    for(let i=0;i<total;i++){
      if(!pose[4*i+3])continue
      slots[i].px=pose[4*i];slots[i].pz=pose[4*i+2]
    }
  }
  return {step,reset}
}
