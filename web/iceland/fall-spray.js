// Fine drops decelerate between the laminar sheet and the broken plume.
// Use the actual ENU release velocities at every active lip, including
// short channels hidden by the outcrops. The field is tied to the stone,
// so flying round a waterfall reveals a different cross-section.
import * as T from 'three'
import {random} from '../outside-art.js'
import {plungeLevel} from './pool-stage.js'
import {pierEast} from './piers.js'

// The short ledge jets and the long north drop terminate at different
// levels. Locate the actual last parcel of each lane and use its arc,
// including the shelf contact. Never seed the submerged part of a jet.
function basinJet(i,p,f,t,stage,coords,momentum,seeds){
  const n=t.getY(i),top=p.getY(i)
  if(n<0&&top>7)return // stepped rapid, already attached to its bed
  let j=i+1
  while(j+1<p.count&&f.getY(j)<.999)j++
  const shelf=top<7,north=n>8.81,ledge=!north&&!shelf
  const h=top-(ledge?p.getY(j)+.37:plungeLevel(stage,true))
  const time=Math.sqrt(2*h/9.81)
  const k=i+(j-i)*time/t.getX(j),lo=Math.floor(k),u=k-lo
  const dx=p.getX(lo)+(p.getX(lo+1)-p.getX(lo))*u-p.getX(i)
  const dz=p.getZ(lo)+(p.getZ(lo+1)-p.getZ(lo))*u-p.getZ(i)
  const power=f.getZ(i),edge=f.getX(i)
  if(stage===2&&north&&n>=8.92&&n<=10.1)
    shedCrown(i,p,f,t,coords,momentum,seeds,plungeLevel(stage,true))
  const seed=random(14679+Math.round(59*(n+3))*17391+(shelf?311:0))
  // The shallow bench forms two separate showers at low discharge.
  // Keep the sparse, western fringe clear of the primary impact.
  const supply=shelf?T.MathUtils.smoothstep(n,stage===0?.38:-1.56,stage===0?2.98:.21):1
  // At ordinary discharge most of the flow through the first wet
  // groove stays attached to the curtain. It sheds little free spray.
  const retention=shelf&&stage===1?.25+.75*T.MathUtils.smoothstep(n,-1.78,-.51):1
  const energy=(north?1:ledge?.84:.79)*(.91+.186*stage)*(stage===2?1:.61+.39*supply)*retention
  const count=Math.round((north?52:ledge?21:26)*energy*(.73+Math.abs(edge))*(.42+.58*power))
  for(let a=0;a<count;a++){
    const fine=seed(),shed=seed()-.5
    const drift=(seed()+seed()+seed()-1.5)*(.52+.71*fine)+edge*(.29+.19*stage)*seed()
    const roll=seed()-.5
    const reach=dx*(1.-.41*fine*fine)+(.59+.33*stage)*shed-.12
    const side=dz+drift*energy
    const radius=(.016+.072*seed()**2+.139*fine**3)*energy*(.73+.27*power)
    coords.push(p.getX(i)+.08*roll,top-.039*fine,p.getZ(i)-.037*roll)
    momentum.push(reach,side,time,(.21+.53*power)*energy)
    seeds.push(seed(),radius,fine,seed())
  }
}

// #137 shows a shallow overflow around the round head, exposed at
// normal discharge in #83 and #84. Keep the north jet on its course.
// Only slower packets spill both ways off its inner edge, skimming
// the surveyed overhang before the face recedes behind them.
function shedCrown(i,p,f,t,coords,momentum,seeds,pool){
  const lane=t.getY(i),rng=random(63049+Math.round(5731*lane))
  const turn=T.MathUtils.smoothstep(lane,9.11,9.84)
  const count=Math.round((56-23*turn)*f.getZ(i))
  for(let k=0;k<count;k++){
    const a=i+1+Math.floor(4*rng()**2)
    const x=p.getX(a),y=p.getY(a),z=p.getZ(a)
    const down=(p.getY(a-1)-p.getY(a+1))/(t.getX(a+1)-t.getX(a-1))
    const duration=(Math.sqrt(down*down+19.62*(y-pool))-down)/9.81
    const side=-1.03+1.53*turn+.71*(rng()+rng()-1)
    // Resolve the minimum release speed against the vertical sections
    // once per packet. Allow for both lateral spread and shader gusts.
    let east=.28
    for(let age=.28;age<duration;age+=.046){
      const h=y-age*(down+4.905*age),n=z+side*age
      const edge=Math.max(pierEast(n,h),pierEast(n-.31*age,h),pierEast(n+.31*age,h))
      east=Math.max(east,(edge+.125+x)/age+.16)
    }
    const phase=rng(),size=.072+.154*rng()**1.34
    for(let j=0;j<6;j++){
      const drift=side+.29*(rng()-.5)
      coords.push(x,y,z)
      momentum.push(-(east+.27*rng())*duration,drift*duration,duration,.72+.39*rng())
      seeds.push(phase+.19*rng(),size*(.58+.64*rng()),-down,.48*rng())
    }
  }
}

// In #137 the wet rib between the short fall and the north curtain
// sheds water to both sides. The runnels are on the rock film, not
// the free sheets passed to basinJet. Use only the outward bends of
// the two grooves and leave the slower water attached to the stone.
function shedRib(threads,coords,momentum,seeds,pool){
  const {position:p,uv:t,flow:f,inlet}=threads.attributes
  const rng=random(694591)
  for(let i=1;i<p.count-1;i++){
    if(Math.abs(inlet.getW(i)+.26)>.001||f.getY(i)<=0)continue
    const lane=t.getY(i),north=lane>7.71
    if(lane<6.92||lane>8.01||(!north&&lane>7.44))continue
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(y<6.94||y>(north?7.52:7.83))continue
    const dt=t.getX(i+1)-t.getX(i-1)
    const forward=(p.getX(i-1)-p.getX(i+1))/dt
    if(forward<3.97)continue
    const fall=(p.getY(i-1)-p.getY(i+1))/dt
    const speed2=forward*forward+fall*fall
    const count=Math.round(7*Math.sqrt(f.getZ(i)))
    for(let k=0;k<count;k++){
      // Redirect part of the incident velocity around the rounded
      // shoulder. The northern bevel projects farther into the flow,
      // so that branch leaves later and has less lateral reach.
      const side=(north?1:-1)*(.45+(north?.73:1.41)*rng())
      const down=fall*(.52+.16*rng())
      const phase=rng(),duration=(Math.sqrt(down*down+19.62*(y-pool))-down)/9.81
      for(let j=0;j<4;j++){
        const drift=side+.31*(rng()-.5)
        const east=Math.sqrt((.89+.052*rng())*speed2-down*down-drift*drift)
        coords.push(x,y,z)
        momentum.push(-east*duration,drift*duration,duration,.52+.36*rng())
        seeds.push(phase+.048*rng(),.052+.154*rng()**1.32,-down,.45*rng())
      }
    }
  }
}

// Spawn torn parcels on the turning southern sheet. Every source is
// on a rendered lane. Use that lane's clock for vertical velocity,
// then let the drops continue in free fall to the plunge pool.
function shedSide(i,j,p,f,t,coords,momentum,seeds,pool){
  const n=t.getY(i),edge=Math.abs(f.getX(i))
  const rng=random((711976+Math.round((n+17)*8567))>>>0)
  const mass=f.getZ(i)
  const batches=Math.round((84+87*edge)*mass)
  for(let r=0;r<batches;r++){
    const a=i+8+Math.floor((j-i-12)*Math.sqrt(rng()))
    const dt=t.getX(a+1)-t.getX(a-1)
    const x=p.getX(a),y=p.getY(a),z=p.getZ(a)
    const span=t.getX(a)
    const vx=(p.getX(a+1)-p.getX(a-1))/dt
    const vz=(p.getZ(a+1)-p.getZ(a-1))/dt
    const v=(p.getY(a-1)-p.getY(a+1))/dt
    const compact=rng()
    const opening=.51+1.08*span
    const side=(rng()+rng()-1)*1.34*opening
    const forward=(rng()+rng()-.95)*1.63*opening
    const phase=rng(),radius=.013+.075*rng()**1.76
    for(let k=0;k<7;k++){
      const down=v+.54*(rng()-.5)
      const duration=(Math.sqrt(down*down+19.62*(y-pool))-down)/9.81
      const n0=vz+side+.57*(rng()-.5)
      const e0=-vx+forward+.66*(rng()-.5)
      // Through the projecting step, only let water leave the sheet
      // along outward trajectories. The normal in the east/north
      // plane is near (1,1). Bounds include the slight gust in GLSL.
      const tangent=-x+z+12
      const ahead=3.016-tangent
      // Inbound parcels must clear the whole step. Outbound parcels
      // have to be in front of it by the time they reach its roof.
      const drop=Math.max(.28,y-(ahead<0?14.93:16.93))
      const delay=(Math.sqrt(down*down+19.62*drop)-down)/9.81
      const limit=y>16.54?Math.min(2.13,ahead/Math.max(.087,delay)):
        y>13.7?(2.926-tangent)*3.2:-1.7
      const shift=Math.max(0,limit-e0-n0+.374)
      const north=n0+.38*shift
      const east=e0+.62*shift
      const rough=rng()
      const size=radius*(.28+.79*rough)+.064*compact**5
      const alpha=(.119+.42*rough)*(.56+.39*mass)
      coords.push(x,y,z)
      momentum.push(-east*duration,north*duration,duration,alpha)
      seeds.push(phase+.021*rng(),size,-down,compact)
    }
  }
}

// In #76, #99 and #100 the second sheet from the south sheds a
// spreading skirt before impact. Its core still follows the channel.
// Release small packets on the actual moving lanes, with the fall speed
// and direction of their parent. Only the separated spray fans out.
function shedSkirt(i,j,p,f,t,coords,momentum,seeds,pool){
  const n=t.getY(i),smooth=T.MathUtils.smoothstep
  const load=smooth(n,-7.29,-6.53)*(1-smooth(n,-4.41,-3.52))*f.getZ(i)
  const rng=random((714583+Math.round((n+12)*2379))>>>0)
  const count=Math.round(23*load)
  for(let b=0;b<count;b++){
    const a=i+Math.round((j-i)*(.26+.39*rng()))
    const x=p.getX(a),y=p.getY(a),z=p.getZ(a)
    const dt=t.getX(a+1)-t.getX(a-1)
    const vx=(p.getX(a+1)-p.getX(a-1))/dt
    const vz=(p.getZ(a+1)-p.getZ(a-1))/dt
    const down=(p.getY(a-1)-p.getY(a+1))/dt
    const duration=(Math.sqrt(down*down+19.62*(y-pool))-down)/9.81
    const phase=rng(),across=2.91*(rng()-.5),side=1.21*(rng()-.5)
    // Parcels still close to the parent lane are already represented
    // in the sheet. Keep the turbulent core visible between the flanks.
    const detached=.16+.84*smooth(Math.abs(across),.17,1.25)
    for(let k=0;k<5;k++){
      const roll=rng(),diameter=.074+.211*rng()**1.37
      const dx=(vx+across+.59*(rng()-.5))*duration
      const dz=(vz+side+.41*(rng()-.5))*duration
      coords.push(x,y,z)
      momentum.push(Math.min(dx,-3.04-x),dz,duration,detached*(.38+.36*rng()))
      seeds.push(phase+.039*rng(),diameter,-down,roll)
    }
  }
}

// Project both the narrow film and the larger recirculating jets
// from their measured contact lines. A positive seed.z above two
// encodes upward launch speed. Negative values fall from the sheet.
function splashInto(x,z,load,count,rng,coords,momentum,seeds,pool){
  for(let i=0;i<count;i++){
    const angle=6.2831853*rng()
    const lip=.013+(.143+.072*load)*rng()**1.7
    const spread=.059+.21*load
    const speed=.34+(.51+1.16*load)*rng()
    const lift=.64+(.94+2.21*load)*rng()**1.8
    const duration=lift*2/9.81
    const dx=Math.cos(angle),dz=Math.sin(angle)
    coords.push(-x-lip*dx,pool,z+lip*dz)
    const travel=Math.max(2.51-x-lip*dx,(spread+dx*speed)*duration)
    momentum.push(-travel,dz*speed*duration,duration,
      (.19+.27*rng())*(.57+.46*load))
    const size=.009+(.017+.082*load)*rng()**2.36
    seeds.push(rng(),size,2+lift,rng())
  }
}

export function airborne(sheets,stage,rain,bursts,threads){
  const pool=plungeLevel(stage)
  const {position:p,flow:f,uv:t,inlet}=sheets.attributes
  const used=new Uint8Array(p.count)
  for(const i of sheets.index.array)used[i]=1
  const coords=[],momentum=[],seeds=[]
  for(let i=1;i<p.count-1;i++){
    if(!used[i]||!used[i+1]||t.getX(i)!==0||t.getX(i-1)>=0||
       f.getY(i+1)<=0||inlet.getY(i)<=0)continue
    if(p.getX(i)<-47.){
      basinJet(i,p,f,t,stage,coords,momentum,seeds)
      continue
    }
    if(p.getX(i)<-8.)continue
    const n=t.getY(i),v=f.getX(i),power=f.getZ(i)
    const seed=random((794913+Math.round((n+16)*49)*31091)>>>0)
    const north=n>5,south=n< -2.66,edge=Math.abs(v)
    const thin=n< -9.4||(!north&&!south)
    // The fine southern cross section has three times as many lanes
    // at low water. Dose by width to avoid tripling the amount of fog.
    const fineCell=stage===0&&n< -3.03
    const count=Math.round((thin?11:north?37:19)*(1.+edge)*power*(fineCell?.36:1))
    let j=i+1
    while(j+1<p.count&&f.getY(j)<.999)j++
    if(n< -9.473&&stage>0){
      shedSide(i,j,p,f,t,coords,momentum,seeds,pool)
      continue
    }
    if(stage===1&&n> -7.29&&n< -3.52)shedSkirt(i,j,p,f,t,coords,momentum,seeds,pool)
    const dx=p.getX(j)-p.getX(i),dz=p.getZ(j)-p.getZ(i)
    const h=p.getY(i)-pool
    const time=Math.sqrt(2*h/9.81)
    for(let k=0;k<count;k++){
      // Larger droplets retain their forward momentum. The finer
      // aerosol is entrained below the arc and carried towards the pool.
      const scatter=seed(),fine=seed()
      const roll=seed()-.5
      const lateral=(seed()+seed()+seed()-1.5)*(.32+.45*fine)
      const heel=1.-fine*fine*(north?.84:.57)
      const travel=dx*heel+(seed()-.64)*(.46+.31*fine)
      const along=dz*heel+lateral+.28*v*(.23+fine)
      const radius=(.025+.092*scatter+.39*fine**4)*(thin?.51:south?.62:1)
      coords.push(p.getX(i)+roll*.079,p.getY(i)-.067*fine,p.getZ(i)+.067*roll)
      momentum.push(travel,along,time,power*(north?.46:thin?.09:.135))
      seeds.push(seed(),radius,fine,seed())
    }
  }
  if(stage===2)shedRib(threads,coords,momentum,seeds,plungeLevel(stage,true))
  const sprinkle=random(496127)
  for(const [x,z,mass] of rain){
    splashInto(x,z,.21,Math.round(2324*mass),sprinkle,coords,momentum,seeds,pool)
  }
  for(const [x,z,flux] of bursts){
    splashInto(x,z,.93,Math.round(7719*flux),sprinkle,coords,momentum,seeds,pool)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  g.setAttribute('flight',new T.Float32BufferAttribute(momentum,4))
  g.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
  g.boundingSphere=new T.Sphere(new T.Vector3(-32.,11.,2.),42)
  return g
}

export function fallingMist(geometry,uniforms){
  const mist=new T.Points(geometry,new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,
    vertexShader:`
      uniform float seconds,screenHeight,stage;
      uniform sampler2D waves;
      attribute vec4 flight;
      attribute vec4 seed;
      varying vec3 ellipse;
      varying vec4 vapor;
      varying float resolved;
      void main(){
        float phase=seconds/flight.z+seed.x;
        float s=fract(phase),age=flight.z*s;
        if(seed.z>2.){
          float release=seconds-age;
          vec4 surge=texture2D(waves,position.xz*.74+vec2(.31,-.7)*release);
          vec2 uv=seed.xw*73.+vec2(.35,-.95)*age;
          float pulse=smoothstep(.28,.81,.59*surge.b+.44*surge.a);
          float lift=seed.z-2.;
          vec2 run=flight.xy/flight.z;
          vec3 world=position+age*vec3(run.x,lift-4.905*age,run.y);
          vec4 v=modelViewMatrix*vec4(world,1.);
          gl_Position=projectionMatrix*v;
          float depth=max(.17,-v.z);
          float width=.5*screenHeight*projectionMatrix[1][1]*seed.y/depth;
          vec3 vel=mat3(modelViewMatrix)*vec3(run.x,lift-9.81*age,run.y);
          vec2 shift=vec2(1.,-1.)*(vel.xy+v.xy*vel.z/depth);
          float speed=length(shift);
          float diameter=width*(1.+.021*speed/seed.y);
          resolved=smoothstep(2.12,7.46,width);
          gl_PointSize=clamp(diameter,1.4,91.);
          ellipse=vec3(speed>.001?shift/speed:vec2(.0,1.),min(5.,diameter/max(.66,width)));
          float strength=smoothstep(.013,.19,s)*(1.-smoothstep(.69,.99,s));
          strength*=flight.w*(.42+.82*pulse)*smoothstep(.21,.96,depth);
          vapor=vec4(uv,.49+.26*seed.w,strength*smoothstep(.051,1.26,width));
          return;
        }
        if(seed.z<.0){
          float launchTime=seconds-age+seed.z/9.81;
          vec2 parcel=vec2(-launchTime,position.z);
          vec4 pulse=texture2D(waves,parcel*vec2(1.42,.86));
          float turn=floor(phase)*2.71+seed.x*58.92;
          float flicker=.37+.88*smoothstep(.22,.81,pulse.a+.41*(pulse.g-.51));
          vec2 velocity=flight.xy/flight.z+.16*vec2(sin(turn),cos(1.72*turn));
          vec3 world=position+vec3(velocity.x,seed.z-4.905*age,velocity.y)*age;
          vec4 v=modelViewMatrix*vec4(world,1.);
          gl_Position=projectionMatrix*v;
          float depth=max(.21,-v.z);
          float scale=.5*screenHeight*projectionMatrix[1][1]/depth;
          vec3 vel=mat3(modelViewMatrix)*vec3(velocity.x,seed.z-9.81*age,velocity.y);
          vec2 skew=vec2(1.,-1.)*(vel.xy+v.xy*vel.z/depth);
          float speed=length(skew);
          float width=scale*seed.y*(.61+.68*s+.17*pulse.b);
          // Only the flood overflow on the north crown starts this
          // high in the lower basin. As the filaments break apart,
          // narrow the beads but retain the along-velocity streak.
          if(stage==2.&&position.x< -47.&&position.y>8.9){
            float broken=smoothstep(.58,3.02,position.y-world.y);
            width*=1.-(.45+.42*seed.w)*broken;
          }
          float fog=smoothstep(.626,.977,seed.w)*(1.-smoothstep(13.09,17.,world.y));
          width*=1.+fog*1.76;
          resolved=smoothstep(2.12,7.46,width);
          float diameter=width+(.0064+.0081*seed.w)*scale*speed;
          gl_PointSize=clamp(diameter,1.23,91.);
          ellipse=vec3(speed>.001?skew/speed:vec2(0.,1.),min(9.,diameter/max(.39,width)));
          float reveal=smoothstep(.006,.19,s)*(1.-smoothstep(.91,1.,s));
          float open=smoothstep(11.65,13.8,world.y);
          reveal*=.46+.54*open;
          float close=smoothstep(.21,1.03,depth)*(1.-smoothstep(49.,126.,depth));
          float strength=mix(.83,.176,seed.w)*flicker*reveal*flight.w;
          strength*=1.-.59*fog;
          vapor=vec4(seed.xw*87.+age*vec2(.67,2.79),.49+.51*seed.w,
            strength*close*smoothstep(.037,1.28,width));
          return;
        }
        float release=seconds-age;
        float roll=sin(42.1*seed.w+floor(phase)*2.27);
        vec2 uv=vec2(.61*position.z,.57*release);
        vec4 pulse=texture2D(waves,uv);
        float crest=smoothstep(.22,.69,pulse.a+.22*pulse.b+.18*(seed.w-.5));
        vec2 run=flight.xy+vec2(.23*roll+.46*(pulse.b-.51),.43*(pulse.g-.53)+.19*roll);
        // Fine spray from the upper slots reaches the rock between
        // streams in flood. Leave the source and fall time unchanged.
        float slots=smoothstep(-3.7,-1.47,position.z)*(1.-smoothstep(1.99,3.47,position.z));
        float flood=slots*smoothstep(16.4,18.4,position.y)*smoothstep(1.,2.,stage);
        run.y+=1.36*flood*(seed.w-.5)*(.52+.73*seed.z);
        // At ordinary flow the fastest droplets clear the outer lip.
        // Keep their landings fixed, losing the extra speed to drag.
        float fan=stage==1.&&position.x> -9.&&position.z>5.&&position.y>16.?
          smoothstep(4.06,5.61,-flight.x)*(1.-smoothstep(.39,.78,seed.z)):0.;
        float shed=fan*(.056+.184*seed.w*seed.w+.071*crest);
        // Horizontal drag with fixed total displacement. All parcels
        // still meet the water at the measured time to within one step.
        vec2 travel=run*s*(1.+.19*seed.z*(1.-s));
        travel.x+=run.x*s*(1.-s)*shed;
        vec3 world=position+vec3(travel.x,-4.905*age*age,travel.y);
        vec4 v=modelViewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*v;
        float depth=max(.34,-v.z);
        float scale=.5*screenHeight*projectionMatrix[1][1]/depth;
        vec3 velocity=mat3(modelViewMatrix)*vec3(run.x*(1.+shed*(1.-2.*s))/flight.z,-9.81*age,run.y/flight.z);
        vec2 shift=vec2(1.,-1.)*(velocity.xy+v.xy*velocity.z/depth);
        float speed=length(shift);
        float width=scale*seed.y*(.49+.41*s+.37*crest);
        width*=1.+flood*(.91+.61*s)-.22*fan;
        resolved=smoothstep(2.12,7.46,width);
        // At trail height these packets can fill a dozen pixels. Keep
        // their short shutter streak aligned with the velocity of the
        // spray. The much wider aerosol travels with the same parcel.
        float diameter=width+(.006+.004*seed.z)*scale*speed;
        gl_PointSize=clamp(diameter,1.46,73.);
        ellipse=vec3(speed>.001?shift/speed:vec2(0.,1.),min(4.1,diameter/max(.41,width)));
        float edge=smoothstep(.029,.28,s)*(1.-smoothstep(.937,1.,s));
        float close=smoothstep(.69,2.13,depth)*(1.-smoothstep(59.,149.,depth));
        float strength=mix(.69,.17,seed.z)*(.43+.78*crest)*edge*flight.w;
        strength*=1.+3.19*flood+.78*fan;
        vapor=vec4(seed.xw*61.+age*vec2(.73,1.7),seed.z,strength*close*smoothstep(.011,.89,width));
      }`,
    fragmentShader:`
      varying vec3 ellipse;
      varying vec4 vapor;
      varying float resolved;
      uniform sampler2D waves,grain;
      uniform vec3 lightMix;
      void main(){
        vec2 p=gl_PointCoord-.5;
        vec2 q=vec2(dot(p,ellipse.xy),dot(p,vec2(-ellipse.y,ellipse.x))*ellipse.z);
        if(dot(q,q)>.25)discard;
        vec4 w=texture2D(waves,vapor.xy+.78*q);
        vec4 d=texture2D(waves,vapor.yx+q*2.7+w.ba*.14);
        float billow=.38*w.a+.29*w.b+.43*d.a;
        float density=.23+.71*smoothstep(.24,.72,billow);
        float falloff=exp(-dot(q,q)*13.);
        // Resolve a shower of droplets inside each close parcel. A
        // single bright Gaussian here looks like a large snowflake.
        // Keep the pattern in the packet's own material frame.
        if(resolved>0.){
          vec2 turn=vec2(q.x+.087*(w.b-.5),q.y+.134*(d.a-.5));
          vec2 cells=1.61*vapor.xy+turn*vec2(3.42,10.71)+.48*w.rg;
          float fine=texture2D(grain,cells/256.).r;
          float veil=smoothstep(.26,.82,.58*d.b+.42*w.a);
          float fleck=smoothstep(.41,.79,fine+.19*(veil-.5));
          float rim=1.-smoothstep(.063,.244,dot(q,q));
          float spray=rim*(.033+.19*veil+fleck*(.38+.64*veil));
          falloff=mix(falloff,spray,resolved);
        }
        float alpha=falloff*vapor.w*density;
        vec3 white=lightMix.x*vec3(.88,.902,.914)+lightMix.y*vec3(.33,.242,.228)+lightMix.z*vec3(.063,.106,.151);
        gl_FragColor=vec4(white*(1.064-.21*vapor.z+.31*(w.a-.41)),alpha);
        #include <colorspace_fragment>
      }`
  }))
  mist.name='双瀑 · 水帘下的雾滴'
  return mist
}

