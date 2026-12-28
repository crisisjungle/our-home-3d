import * as T from 'three'
import {maxDepth,moorings,stationDepth,transect} from './shelf.js'
import {breach} from './breach.js'
import {shelfCurrent} from './passage.js'
import {crossingAt,passView} from './pass-view.js'
import {amphibian} from './splash.js'
const {clamp,lerp,smoothstep:smooth}=T.MathUtils
const {sin,cos,max,min,exp,atan,tan,PI,abs,hypot}=Math
const rad=PI/180,V=T.Vector3
const approach=(a,b,k)=>a+Math.atan2(sin(b-a),cos(b-a))*k
const tilt=[0,-.09,-.191,-.126,-.097,.016,-.06,.08,-.01,-.11]
function framing(id){
  const pitch=tilt[id]??(id===19?-.083:id===21||id===22?-.27:id===13||id>=20?-.375:0)
  return {pitch,yaw:id===19?.193:0}
}

// 'position' is always the dive vehicle or animal's actual position. The
// microscope orbit, an exterior chase camera and the saloon window are lenses
// on this same world. None changes the depth or the location on the chart.
export function instruments(camera,world,avatar,reduce=false){
  const centre=new V(),position=new V(),velocity=new V(),motion=new V(),offset=new V()
  const start=new V(),axes=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ')
  const keys=new Set(),joy=new T.Vector2()
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const whale=breach(world,avatar,position,velocity,reduce)
  const gear=amphibian(world,avatar,{position,velocity})
  const slope=new V(),current=shelfCurrent(world),lookout=passView(world)
  let verticalTime=0,previousRise=0,tap=0,tapLeft=0,observing=0,slowing=0
  const ray=new T.Raycaster(),rayPoint=new V()
  let patch,station,scale=1,zoom=1,target=-1,pitch=0,yaw=0,orbit=0,lift=0
  let ship=false,roll=0,bank=0,boost=0,kick=0,lastYaw=0,waterJump=0,above=false
  let clearanceLift=0,previousRole=-1,approachLens=null
  let flightView=null
  const upAxis=new V(0,1,0),rotation=new T.Quaternion()
  const sub=()=>!avatar.index
  camera.rotation.order='YXZ'
  function release(){
    current.stop();observing=slowing=0
    velocity.setScalar(0);previousRise=verticalTime=tapLeft=0
    whale.reset()
  }
  function clear(pause=false){
    keys.clear();joy.set(0,0);tapLeft=0
    if(!pause||!whale.active)release()
  }
  function locate(cluster){
    patch=cluster;station=cluster.mark.leg
  }
  function connectView(view){
    flightView=view?{...view,entry:position.y}:null
  }
  function blendLens(lens,k){
    if(k<=0||abs(lens.aspect-camera.aspect)>.1)return
    // Transform the aerial camera about the cottage itself, not the
    // waterline. The horizontal axes turn half a revolution at this scale.
    offset.fromArray(lens.position).multiplyScalar(avatar.craft.root.scale.x)
    offset.x=-offset.x;offset.z=-offset.z
    offset.add(avatar.craft.root.position).applyAxisAngle(upAxis,yaw).add(position)
    axes.setFromAxisAngle(upAxis,yaw+PI).multiply(rotation.fromArray(lens.angle))
    camera.position.lerp(offset,k)
    camera.quaternion.slerp(axes,k)
    camera.fov=lerp(camera.fov,lens.fov,k)
  }
  function alignFlight(){
    if(!flightView)return
    const h=position.y
    if(h<=.05)flightView.inward=null
    // If the pilot pulls up before touching water, ease directly from
    // the original approach lens to the climbing lens.
    if(flightView.inward)blendLens(flightView.inward,smooth(h,.05,max(.11,flightView.entry-.12)))
    blendLens(flightView.outward,smooth(h,1.55,3.45))
  }
  function init(cluster){
    locate(cluster)
    position.copy(patch.mark.point)
    above=false;ship=false;gear.reset()
    reset()
    camera.position.copy(position)
  }
  function reset(){
    lookout.reset();approachLens=null
    clear()
    zoom=scale=1;target=-1;pitch=0;yaw=0;orbit=0;lift=0;roll=bank=boost=kick=clearanceLift=waterJump=0
    if(ship||!patch)return
    patch.observe(-1)
    if(position.distanceTo(patch.mark.point)<2){
      const f=framing(station.id)
      pitch=f.pitch;yaw=f.yaw
    }else pitch=position.y>=0?.07:-.08
    lastYaw=yaw
  }
  function exterior(value){
    if(ship===value)return
    ship=value
    scale=zoom=1
    if(value){
      orbit=2.46+yaw;lift=.147
      clear()
    }
  }
  function inspect(index,arriving=false){
    if(!patch)return
    const item=patch.targets[index]
    approachLens=arriving&&item&&!reduce&&camera.position.distanceTo(position)<9?
      {eye:camera.position.clone(),angle:camera.quaternion.clone(),fov:camera.fov,t:0}:null
    clear();patch.observe(item?index:-1)
    target=item?index:-1;scale=zoom=1
    orbit=item?.azimuth||0;lift=item?.elevation||0
  }
  function adjust(k){
    const cap=ship?1.4:target>=0?station.id===18||patch.targets[target].far?1.28:4.8:5
    scale=clamp(scale*k,ship?.68:target>=0?.46:.69,cap)
  }
  function compose(dx=0,dy=0,k=1){
    if(target<0){
      yaw+=dx;pitch=clamp(pitch+dy,-1.53,1.53)
    }else{
      orbit+=dx;lift=clamp(lift+dy,-1.41,1.41)
    }
    adjust(k);zoom=scale
  }
  function drag(dx,dy){
    approachLens=null
    if(current.active||keys.has('KeyC')||keys.has('KeyQ'))current.look()
    const f=.00433/(.34+.66*scale)
    if(ship||target>=0){
      orbit-=dx*.0063
      lift=clamp(lift+dy*.0058,ship?-.86:-1.41,ship?.92:1.41)
    }else{
      yaw-=dx*f;pitch=clamp(pitch-dy*f,-1.53,1.53)
    }
  }
  // Use the passage tangent to bank into a dive, and gradually look across
  // the shoulder of the canyon. A manual look overrides automatic framing.
  function steer(v,u,follow,dt,mark,direction,goal,tour=false){
    velocity.copy(v)
    above=goal.y>0
    observing=0
    if(!follow)return
    const arrive=smooth(u,tour&&direction>0?.954:.68,1)
    const {yaw:y,pitch:h}=mark?framing(mark.leg.id):{yaw:0,pitch:goal.y>=0?.072:-.136}
    const deep=smooth(-position.y,38,242)
    const vertical=abs(velocity.y)/(1+v.length())
    const dir=direction>0?1:-1
    let turn=clamp(Math.atan2(-v.x,max(1,abs(v.z))),-.73,.73)
    if(!reduce)turn=lerp(turn,.825+.14*sin(position.z*.006),deep)
    let look=reduce?-.14:-.165-dir*(.58*vertical+.254*deep)
    if(tour&&!reduce&&dir>0){
      const band=crossingAt(-position.y)
      if(band){
        const [lo,hi,,,azimuth,elevation]=band
        const progress=(-position.y-lo)/(hi-lo)
        const k=smooth(progress,0,.28)*(1-smooth(progress,.69,1))
        observing=smooth(progress,0,.19)*(1-smooth(progress,.83,1))
        if(sub()&&!keys.has('ShiftLeft')&&!keys.has('ShiftRight')&&!keys.has('Boost'))lookout.glance(band,progress)
        turn=lerp(turn,azimuth,k)
        look=lerp(look,elevation,k)
      }
    }
    if(tour&&!reduce&&dir>0&&position.y<-7980&&position.y>-8032){
      const dx=position.x-14,dz=position.z+8619
      const glance=smooth(-position.y,7995,8015)*(1-smooth(-position.y,8021,8029))
      turn=lerp(turn,Math.atan2(dx,max(.5,dz)),glance)
      look=lerp(look,clamp(Math.atan2(-8022-position.y,hypot(dx,dz)),-1.22,.38),glance)
    }
    const k=max(1-exp(-dt*(2.4+arrive*7)),smooth(u,tour&&direction>0?.966:.86,1))
    pitch=lerp(pitch,lerp(look,h,arrive),k)
    yaw=approach(yaw,lerp(turn,y,arrive),k)
    if(u===1&&mark){pitch=h;yaw=y;lastYaw=y}
  }

  function constrain(p){
    const from=world.floor(p.x,p.z)
    const low=max(-maxDepth,from+avatar.form.space)
    if(low>.08&&(!sub()||p.y<low)){
      // A shallow beach stops horizontal motion. It cannot strand a fish
      // inland or lift it onto the terrain when it reaches the shoreline.
      p.x=start.x;p.z=start.z
      velocity.x=velocity.z=0
    }
    p.y=clamp(p.y,max(-maxDepth,world.floor(p.x,p.z)+avatar.form.space),sub()?155:1.32)
  }
  // Remember a quick press that began and ended between rendered frames.
  function stroke(key){
    tap=key==='Space'||key==='KeyE'?1:-1;tapLeft=.113
  }
  function drive(dt,now){
    const lateral=axis('KeyD','KeyA')+joy.x
    const up=keys.has('Space')||keys.has('KeyE'),down=keys.has('KeyC')||keys.has('KeyQ')
    const rise=up||down?Number(up)-Number(down):tapLeft>0?tap:0
    tapLeft=max(0,tapLeft-dt)
    const surge=axis('KeyS','KeyW')+joy.y
    if(ship||target>=0){
      orbit+=lateral*dt*.97
      lift=clamp(lift+rise*dt*.77,ship?-.86:-1.4,ship?.95:1.41)
      if(surge)adjust(exp(-surge*dt))
      return
    }
    const {speed,thrust,space,surge:rapid}=avatar.form
    const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('Boost')
    if(whale.drive(dt,now,{rise,lateral,surge:-surge,fast,yaw,pitch}))return
    if(rise&&rise===previousRise)verticalTime+=dt
    else verticalTime=0
    previousRise=rise
    const riding=sub()&&rise<0&&!surge&&!lateral&&verticalTime>.62
    if(riding){
      start.copy(position)
      if(current.advance(position,space,dt,fast)){
        velocity.subVectors(position,start).divideScalar(dt)
        steer(velocity,current.progress,current.follow,dt,moorings.at(-1),1,current.end,true)
        return
      }
    }else if(current.active){
      // Give the player full control on the release frame. In survey-scale
      // water, even a tenth of a second of coasting can miss a small animal.
      current.stop()
      velocity.clampLength(0,speed)
      verticalTime=0
    }else if(rise>=0)current.stop()
    const h=position.y,depth=max(0,-h)
    const air=sub()?smooth(h,1.5,14):0
    const factor=speed*(fast?rapid:1)*(1+1.81*air)
    const heading=axes.setFromEuler(angles.set(pitch,yaw,0))
    motion.set(lateral,0,surge).applyQuaternion(heading)
    if(!sub()){
      motion.y+=rise
      if(rise<0&&!surge&&!lateral&&h-world.floor(position.x,position.z)<space+.82&&depth<maxDepth-.25)motion.z=-.83
      motion.clampLength(0,1).multiplyScalar(factor)
    }else{
      motion.clampLength(0,1).multiplyScalar(factor)
      // Hold for a progressively faster lift through open water. The last
      // metres on either side of the waves are always steerable at eye speed.
      const sustained=smooth(verticalTime,fast?.05:.68,fast?.74:2.55)
      const boost=1+sustained*min(fast?46:91,.14*depth+1.43*air)
      if(rise)motion.y=rise*factor*boost
      if(rise<0&&!surge&&!lateral&&depth<maxDepth-.16){
        const gap=h-world.floor(position.x,position.z)-space
        const approach=max(1.3,-motion.y*.41)
        const hug=1-smooth(gap,.43,approach)
        if(hug>0){
          // Follow the descending sand channel, tapering travel at the
          // last sounding instead of scrolling along the trench forever.
          const lead=min(145,2.2-motion.y*.39)
          transect(stationDepth(-position.z+lead),slope)
          motion.x=clamp((slope.x-position.x)*1.2,motion.y*.63,-motion.y*.63)*hug
          motion.z=motion.y*.97*hug
        }
      }
      // The shelf flattens into the last observation point. Brake toward
      // it instead of coasting past the last fish into kilometres of mud.
      if(rise<0&&!surge&&!lateral&&depth>7600&&sustained){
        const end=moorings.at(-1),dz=end.z-position.z,dx=end.x-position.x
        const align=sustained*(1-smooth(abs(dz),210,525))*(1-smooth(abs(dx),75,165))
        if(align){
          const limit=fast?570:246
          motion.x=lerp(motion.x,clamp(dx*2.46,-limit,limit),align)
          motion.z=lerp(motion.z,clamp(dz*2.46,-limit,limit),align)
        }
      }
      const nearWave=1-smooth(abs(h),1.45,fast?9:5.5)
      const local=fast?3.71:1.53
      const ceiling=lerp(max(local,abs(motion.y)),local,nearWave)
      motion.y=clamp(motion.y,-ceiling,ceiling)
      if(h*motion.y<0)motion.y=clamp(motion.y,-local-2.26*abs(h),local+2.26*abs(h))
      if(h>144)motion.y=min(motion.y,(155-h)*3.55)
      if(depth>maxDepth-65)motion.y=max(motion.y,(depth-maxDepth)*5)
    }
    const brake=sub()&&(!rise&&abs(velocity.y)>speed||velocity.dot(motion)<0||velocity.lengthSq()>1.04*motion.lengthSq())
    velocity.lerp(motion,1-exp(-dt*(brake?10.8:thrust)))
    if(velocity.lengthSq()<1e-7)velocity.setScalar(0)
    start.copy(position)
    const steps=clamp(Math.ceil(velocity.length()*dt/lerp(.17,.84,smooth(depth,100,680))),1,180)
    for(let n=0;n<steps;n++){
      position.addScaledVector(velocity,dt/steps)
      constrain(position)
    }
    if(sub()){
      if(position.y<=-maxDepth+.015&&rise<0){
        position.y=max(-maxDepth,world.floor(position.x,position.z)+space)
        velocity.y=0
      }
      if(position.y>=155&&rise>0)velocity.y=0
      if(position.y>start.y+velocity.y*dt+.002&&velocity.y<0)velocity.y=0
    }else if(position.y>-.52){
      const wave=world.surface.height(position.x,position.z,now)
      if(motion.y<-.03||position.y<-.24)above=false
      {
        // A fast upward stroke carries the head through the wave. Buoyancy
        // settles it near the waterline. Hold Space to keep looking at the sky.
        if(start.y<=wave&&position.y>wave&&velocity.y>0){
          waterJump=min(1.1,.055+.094*velocity.y)
          above=true
        }
        if((position.y>wave||above)&&motion.y>=0){
          const h=wave+(rise>0||above?min(.105,space*.54):-.108)+waterJump
          position.y=lerp(position.y,h,1-exp(-dt*12))
          velocity.y=0
        }
        waterJump=max(0,waterJump-dt*1.76)
      }
    }else above=false
  }
  function closeUp(aspect,dt){
    const item=patch.targets[target]
    item.focus.getWorldPosition(centre)
    const {radius:r}=item
    const fov=43*rad,a=min(1.27,aspect)
    const framed=(r*1.42)/Math.sin(atan(tan(fov/2)*a))
    const distance=item.far?17.8:min(framed,r*4.38)
    const arm=orbit+(item.far?item.focus.rotation.y:0)
    camera.position.set(sin(arm)*cos(lift),sin(lift),cos(arm)*cos(lift))
      .multiplyScalar(distance).add(centre)
    const p=camera.position
    // The inspection lens can look under a plate while the swimmer stays
    // clear of its upper branches.
    p.y=clamp(p.y,world.floor(p.x,p.z,false)+min(.025,.22*r),item.surface?4:-.012)
    camera.lookAt(centre)
    camera.fov=min(122,2*atan(tan(fov/2)*framed/distance/zoom)/rad)
    camera.near=max(.00057,min(.036,r*.072))
    if(approachLens){
      // Finish the survey at the actual juvenile. The observation arm
      // decelerates near its small subject while the vehicle stays put.
      const frame=approachLens
      frame.t=min(1,frame.t+dt/1.31)
      const remaining=(1-smooth(frame.t,0,1))**2
      camera.position.lerp(frame.eye,remaining)
      p.y=max(p.y,world.floor(p.x,p.z,false)+min(.025,.22*r))
      camera.quaternion.slerp(frame.angle,remaining)
      camera.fov=lerp(camera.fov,frame.fov,remaining)
      if(frame.t===1)approachLens=null
    }
  }
  function POV(aspect,chase,reference,tour,dt){
    const {size,view}=avatar.form
    const p=camera.position,id=station.id
    const fov=reference?(id<=9?56:id===18||id===15?57:id===19?63:51):chase?60:view
    const field=tan((fov+(reference||reduce?0:boost*10+kick*4))*rad*.5)*max(1,(reference?.87:.83)/aspect)
    camera.fov=min(116,2*atan(field/zoom)/rad)
    camera.near=reference?(id<=9?.009:id===15||id===18?.047:.0019):max(.00073,size*.008)
    p.copy(position)
    if(reference){
      p.copy(patch.mark.point)
      if(station.bottom){
        p.add(offset.set(0,-.205,-.272))
        if(id===19)p.copy(patch.mark.point).add(offset.set(.14,-.091,.17))
        if(id===21||id===22)p.copy(patch.mark.point).add(offset.set(0,-.086,.028))
      }
    }
    camera.rotation.set(pitch+tour*.018,yaw+.068*tour,reference?0:bank*(chase?.16:.51),'YXZ')
    if(chase&&!reference){
      const dir=camera.quaternion
      const air=sub()?1-smooth(gear.stroke,1.7,5.92):0
      const afloat=sub()?1-smooth(abs(position.y),.48,2.35):0
      const aft=sub()?2.25+.44*air-.3*afloat:avatar.form.id==='ray'?2.12:2.28
      const height=sub()?.565+.57*air-.35*afloat:.54
      // A shallow oblique chase reveals the lateral colours and fin strokes.
      // The vehicle remains just below the visual centre of the viewport.
      offset.set((sub()?-.56-.34*air-.73*afloat:-.78)*size,height*size,(aft+.31*boost)*size)
        .applyQuaternion(dir)
      if(afloat)offset.y=lerp(offset.y,.09+.31*air,afloat)
      // Lift ahead of the approaching ledge and settle with a damper.
      // The unsmoothed current ray is the minimum permitted clearance.
      const speed=velocity.length()
      const scans=dt&&speed>.18&&speed<70?4:1
      let raise=0
      for(let j=0;j<scans;j++){
        const lead=j*min(.039,size*.38/speed)
        const dx=velocity.x*lead,dy=velocity.y*lead,dz=velocity.z*lead
        for(let i=2;i<=7;i++){
          const k=i/7
          const x=p.x+dx+k*offset.x,z=p.z+dz+k*offset.z
          const top=world.floor(x,z)+min(.08,.14*size)
          raise=max(raise,((top-p.y-dy)/k-offset.y)*(1-.215*j))
        }
      }
      if(previousRole!==avatar.index)clearanceLift=0
      previousRole=avatar.index
      clearanceLift=max(raise,lerp(clearanceLift,raise,1-exp(-dt*7.2)))
      p.add(offset)
      p.y+=clearanceLift
      centre.set(0,(sub()?.266+.277*air-.085*afloat:.163)*size,(-.42+.48*afloat)*size).applyQuaternion(dir).add(position)
      camera.lookAt(centre)
      camera.rotateZ(bank*.13)
    }
    if(p.y>-.22)camera.near=max(camera.near,.005)
  }
  function move(dt,now,auto){
    const spin=axis('ArrowRight','ArrowLeft'),up=axis('ArrowDown','ArrowUp')
    if(spin||up)drag(spin*dt*259,up*dt*229)
    if(!auto&&dt>0){
      observing=0
      drive(dt,now)
    }
    if(dt){
      const amount=velocity.length()/avatar.form.speed
      // Throttle down the lens impulse and the bright side trails on a
      // viewing pass. Manual boost and ordinary fast traversals stay vivid.
      slowing=lerp(slowing,observing,1-exp(-dt*6))
      const rush=smooth(amount,1.02,avatar.form.surge*.82)*(1-.94*slowing)
      const k=1-exp(-dt*6.4)
      kick=lerp(kick,clamp((rush-boost)*1.6,0,1),k)
      boost=lerp(boost,rush,k)
      const turn=clamp((yaw-lastYaw)*.14/dt,-.26,.26)
      roll=lerp(roll,turn,k)
      bank=lerp(bank,reduce?0:roll*(.22+.78*min(1,amount)),k)
      lastYaw=yaw
    }
  }
  function inspectBody(aspect){
    const size=avatar.form.size
    const r=(2.3*size)/min(1,aspect/.78)
    centre.set(0,sub()?.078:-.091*size,sub()?.27:.39*size)
      .applyAxisAngle(offset.set(0,1,0),yaw).add(position)
    const p=camera.position
    p.set(sin(orbit)*cos(lift),sin(lift),cos(orbit)*cos(lift)).multiplyScalar(r).add(centre)
    p.y=max(p.y,world.floor(p.x,p.z)+min(.14,.18*size))
    camera.lookAt(centre)
    camera.fov=2*atan(tan(25*rad)/zoom)/rad
    camera.near=max(.001,min(.02,size*.03))
  }
  function update(dt,aspect,{chase=false,reference=false,tour=0,frozen=false}={}){
    zoom=dt?lerp(zoom,scale,1-exp(-dt*11)):scale
    camera.aspect=aspect
    if(ship)inspectBody(aspect)
    else if(target>=0)closeUp(aspect,frozen?0:dt)
    else if(reference||!whale.camera(camera,aspect,{chase,yaw,pitch,zoom,dt}))POV(aspect,chase,reference,tour,dt)
    if(sub()&&chase&&!reference&&!ship&&target<0){
      lookout.apply(camera,position,zoom,frozen?0:dt)
      alignFlight()
    }
    else lookout.reset()
    camera.far=camera.position.y>-42?3000:184
    if(camera.position.y>8)camera.near=max(camera.near,.08*smooth(camera.position.y,8,23))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function aim(x,y){
    ray.setFromCamera({x,y},camera)
    let distance=12
    const item=patch.targets[target<0?0:target]
    item.focus.getWorldPosition(centre)
    if(target>=0||centre.distanceTo(camera.position)<4)distance=centre.distanceTo(camera.position)
    for(let i=.12;i<distance;i+=.23){
      const p=ray.ray.at(i,rayPoint)
      if(p.y<world.floor(p.x,p.z)){distance=i;break}
    }
    return ray.ray.at(clamp(distance,.028,22),rayPoint)
  }
  return {init,locate,reset,clear,inspect,exterior,adjust,compose,drag,move,update,steer,release,aim,connectView,
    keys,joy,position,velocity,gear,stroke,
    get alongShelf(){return current.active&&current.progress<1},get passing(){return slowing},get breach(){return whale.state},
    get index(){return target},get distance(){return zoom},
    get depth(){return max(0,-position.y)},get speed(){return velocity.length()},
    get yaw(){return yaw},get pitch(){return pitch},get bank(){return bank},
    get boost(){return boost},get kick(){return kick},
    get clearance(){return avatar.form.space},
    get angles(){return [orbit,lift,1/zoom]}}
}

