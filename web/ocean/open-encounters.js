import * as T from 'three'
import {seeded} from './chart.js'
import {swim,turn} from './fish-form.js'
import {ray} from './fish-swimmers.js'
import {humpback} from './pod.js'
import {drifter} from './medusae.js'
import {barreleye,snailfish} from './deep-fishes.js'
import {swimmingDumbo} from './deep-swimmer.js'
import {banks} from './open-banks.js'

const {sin,cos,max,sqrt}=Math
const {smoothstep}=T.MathUtils

// The camera never advances a spawning timer. A swimmer arriving from the
// trench, or one swimming sideways off the transect, sees the same animals.
// Distances and locations are composed for play, not field counts or sites.
export function encounters(parent,sea,bed,clock,{pose,batches,put}){
  const root=new T.Group(),sites=[]
  root.name='大陆架至海沟 · 沿途生物'
  parent.add(root)
  function site(name,x,y,z,radius,build){
    const group=new T.Group()
    group.name=name
    group.position.set(x,y,z)
    group.visible=false
    root.add(group)
    sites.push({group,reach:radius*radius,tick:build(group)})
  }

  // xQA1t8AVBE4. Another pair on the seaward side of the canyon mouth.
  // The calf cruises above the adult, clear of both its flukes and the boat.
  site('岬角 · 座头鲸结伴',13.5,-44.07,-199,76,group=>{
    const calfClock={value:0}
    const adult=humpback(clock),calf=humpback(calfClock)
    adult.name='座头鲸 · 横越水道'
    calf.name='座头鲸 · 同行幼鲸'
    calf.scale.setScalar(.47)
    group.add(adult,calf)
    return t=>{
      calfClock.value=t*1.23+.96
      const a=.117*t-1.44,b=a-.67
      swim(adult,-7.4*sin(a),-.67*sin(a*1.19),7.72*cos(a),
        -7.4*cos(a),-.8*cos(a*1.19),-7.72*sin(a),.49+.16*cos(t*.37))
      // Pitch nose-down on the outward leg. Even the bottom of the tail
      // stroke stays above the course as the broad flukes swing inshore.
      adult.rotation.z-=.32*sin(a)
      swim(calf,-1.98-5.26*sin(b),3.75+.63*sin(b*1.69),2.5+7.61*cos(b),
        -5.26*cos(b),1.06*cos(b*1.69),-7.61*sin(b),.21+.09*cos(t*.61))
    }
  })

  // 3DbS1s3_nQQ. The discs use the original radial fin wave. Each ray
  // takes a different bank and crosses the current at its own cadence.
  const rays=[
    [-3.94,-75.8,-265,.41,1.14,1],
    [2.32,-85.6,-286,1.18,1.39,-1],
    [-6.11,-90.7,-289,3.95,1.23,1],
    [3.65,-93.7,-293,5.47,1.02,-1]
  ]
  for(const [x,y,z,phase,scale,dir] of rays){
    site('陆架边缘 · 斑纹鳐',x,y,z,40,group=>{
      const tide={value:0},disc=ray(group,tide).focus.parent
      disc.scale.setScalar(scale)
      return t=>{
        tide.value=t*(.89+.031*phase)+phase
        const a=phase+dir*.259*t
        swim(disc,1.33*sin(a),.49*sin(a*2),2.78*cos(a),
          dir*1.33*cos(a),dir*.98*cos(a*2),-dir*2.78*sin(a),dir*.36+.29*sin(a))
      }
    })
  }

  // vkzlGTB3AmQ, 3L-1PIQ8TiI. A moving crease runs along an elongated
  // fish wall. Its leading edge folds around the bow into two streams.
  // Reuse the existing swimming batch, including each fish's tail phase.
  function silver(x,y,z,count,dir,span){
    const random=seeded(52411+count)
    const lanes=Array.from({length:count},(_,i)=>({
      u:turn*(i+random())/count,
      phase:random(),r:random()-.5,h:random()-.5,
      length:.145+.044*random()
    }))
    site('陆架边缘 · 银鱼潮',x,y,z,37,()=>{
      return (t,eye,axis)=>{
        for(const a of lanes){
          const p=a.u+dir*t*.18
          const w=sin(p),c=cos(p),bend=2.4*w+t*.93
          const r=span+1.6*a.r
          let X=x+r*w,Y=y+.77*sin(bend)+a.h*1.38,Z=z+c*(2.6+a.r)
          const dx=X-eye.x,dy=Y-eye.y,dz=Z-eye.z
          const depth=dx*axis.x+dy*axis.y+dz*axis.z
          const d2=dx*dx+dy*dy+dz*dz
          if(depth<0||d2>26*26)continue
          const split=(1-smoothstep(d2,12,89))*(1-smoothstep(w*w,.04,.56))
          const side=a.h<0?-1:1
          Y+=split*side*1.58
          Z+=a.r*split*1.71
          const floor=bed(X,Z)
          if(floor>Y-.13)continue
          const hull=smoothstep((dx-2.94*axis.x)**2+(Y-eye.y-2.94*axis.y)**2+
            (Z-eye.z-2.94*axis.z)**2,1.16,3.63)
          const scale=a.length*hull*smoothstep(d2,.18,1.77)*(1-smoothstep(d2,324,676))
          if(scale<.005)continue
          swim(pose,X,Y,Z,dir*r*c,dir*c*(1.84*cos(bend)-side*split*w*4.4),
            -dir*w*(2.6+a.r),.17+.43*cos(8*w+t*2.1+a.phase))
          put(batches.sardine,a.phase,1,0,scale)
        }
      }
    })
  }
  silver(-1.6,-90.8,-290.8,697,1,5.6)
  silver(2.9,-145.7,-368,424,-1,3.4)

  // 6luG9mDaGgw, 9W7TpikX8Lw. A sloping front holding comb jellies, then
  // a thin horizontal band of red helmets. The two have different currents.
  const random=seeded(19984012)
  function front(x,y,z,kind,count,breadth,fall){
    const animals=[]
    for(let i=0;i<count;i++){
      const u=(i+random())/count-.5
      const phase=random(),swell=.46+cos(u*4.76)*.34
      animals.push({
        phase,size:(kind==='comb'?.115:.144)*(.7+random()*.8),
        x:u*breadth+(random()-.5)*swell*3,
        y:fall*u+1.22*sin(8*u)+(random()-.5)*swell*4,
        z:3.94*sin(4.3*u+.38)+(random()-.5)*swell*5
      })
    }
    // At the up-current edge a larger individual rolls in a small eddy.
    // Keep it clear of the boat and close to the survey lens on both routes.
    animals.push(kind==='comb'?
      {x:-4.28,y:-2.86,z:-4.1,phase:.47,size:.187,eddy:.19}:
      {x:-2.6,y:.27,z:-1.4,phase:.77,size:.224,eddy:.31})
    site(kind==='comb'?'暮光带 · 血腹栉水母群':'暮光带 · 盔水母群',x,y,z,39,()=>{
      return (t,eye,axis)=>{
        for(const a of animals){
          const p=turn*a.phase+t*(.13+.07*a.phase)
          const drift=a.eddy??1
          const X=x+a.x+drift*.74*sin(p),Y=y+a.y+drift*.35*cos(p*1.7),Z=z+a.z+drift*.29*sin(2.1*p)
          const dx=X-eye.x,dy=Y-eye.y,dz=Z-eye.z,d=sqrt(dx*dx+dy*dy+dz*dz)
          if(d>22||dx*axis.x+dy*axis.y+dz*axis.z<0)continue
          const fade=(1-smoothstep(d,12,22))*smoothstep(d,.72,1.89)
          if(fade<.01)continue
          pose.position.set(X,Y,Z)
          pose.rotation.set(.61*cos(p),a.phase*turn+.18*sin(p),.59*sin(p+1.62))
          put(batches[kind],a.phase,fade,kind==='comb'?.12:.91,a.size)
        }
      }
    })
  }
  front(-13,-282,-500,'comb',109,18,23)
  front(17,-698,-785,'bell',47,16,-1.6)

  site('暮光带 · 管眼鱼',19.4,-601,-723,12,group=>{
    const fish=barreleye(group)
    return t=>fish.tick(t+.83)
  })

  // The reference cameras look offshore. Place these animals abeam so
  // they stay out of the corresponding station's view and off the keel.
  // rm8oit09pGs, jnJE37twrzk and 9bzQYKm3xTA, SxrCohUPjGQ.
  function undercurrent(id,name,x,y,z,tilt,yaw,bank){
    site(name,x,y,z,51,group=>{
      const layer=new T.Group()
      group.add(layer)
      const animal=drifter(layer,id,random,sea.uniforms)
      layer.position.z=id===15?19.6:12.6
      group.rotation.set(tilt,yaw,bank)
      return t=>animal.tick(t+17.41)
    })
  }
  undercurrent(15,'峡口 · 管水母摄食螺旋',18.4,-1006,-1013,.38,-.45,.29)
  undercurrent(18,'深海带 · 冥河水母的四条口腕',10.6,-2156,-1839,.26,.54,-.36)

  // EtwX43N98Js, TktdNurphxA. Leave the projected shadows of the flat
  // lander shots behind. These individuals hover at the sloping rock face.
  function swimmer(make,x,y,z,phase){
    site(make===snailfish?'沟壁 · 狮子鱼':'深渊坡脚 · 大耳章鱼',x,y,z,18,group=>{
      const animal=make(group)
      for(const part of group.children)part.visible=part===animal.focus
      if(make===snailfish){
        // The 8,022 m group in the film is separate from the solitary
        // juvenile at 8,336 m. These sizes are illustrative, not measured.
        const scale=1.7+.54*sin(phase)
        animal.focus.scale.multiplyScalar(scale)
        const companion=animal.focus.clone()
        companion.scale.multiplyScalar(.83)
        group.add(companion)
        return t=>{
          const a=t+phase
          animal.tick(a)
          const b=.19*a
          swim(companion,-.26+.23*sin(b),-.68+.034*cos(.54*a),-.38+.17*cos(b),
            cos(b),-.11*sin(.54*a),-.73*sin(b),.14*cos(b))
        }
      }
      return t=>animal.tick(t+phase)
    })
  }
  swimmer(swimmingDumbo,8.6,-5916.4,-7503,4)
  swimmer(swimmingDumbo,7.5,-6956,-7973,8.72)
  swimmer(snailfish,13.71,-8021.68,-8617.65,0)
  swimmer(snailfish,14.61,-8021.91,-8618.13,8.4)
  swimmer(snailfish,13.17,-8021.02,-8618.23,13.9)

  const bankside=banks(root,bed,clock,sea.uniforms)
  function update(t,eye,axis,cone){
    for(const {group,reach,tick} of sites){
      group.visible=eye.distanceToSquared(group.position)<reach
      if(group.visible)tick(t,eye,axis)
    }
    bankside.update(eye,axis,cone)
  }
  return {update,top:bankside.top}
}
