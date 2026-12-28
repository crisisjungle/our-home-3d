// V19. Within the existing southern jamb and sill. The long light and
// four gables share the construction verified on exterior plates 2 and
// 5. Neither the stained glass nor the large rose is reflected from V21.
import opening from '../opening.json' with {type:'json'}
import {line,crown} from '../../stone.js'
import {builder,axis,step,dark,stone} from '../testament/craft.js'
import {cusps} from '../testament/cusps.js'
import {glassHeight,wheel} from './wheel.js'

const iron=0x39312d
function posts({mould,fine}){
  const tips=[15.31,14.94,14.16,14.16,14.94,15.31]
  for(let j=0;j<=12;j++){
    const i=Math.floor(j/2),u=axis(j)
    const major=j%2===0
    const end=j===0||j===12?15.43:major?Math.max(tips[Math.max(0,i-1)],tips[Math.min(5,i)])-1.128:tips[i]-1.985
    const w=major?.267:.163,d=major?.091:.068
    const gap=!major&&(j<4||j>8)
    for(const [lo,hi]of gap?[[0,4.873],[8.965,end]]:[[0,end]])mould([[u,lo],[u,hi]],w,d,stone,'shaft')
    fine([[u,.003],[u,.064]],w+.024,d+.018,dark)
  }
  for(let j=1;j<=11;j++){
    for(let c=0;c<12;c++){
      const outside=c<4||c>=8
      if(outside&&j>=5&&j<=7||!outside&&j===11)continue
      const h=j*step
      const a=axis(c)+(c%2?.076:.129),b=axis(c+1)-(c%2?.129:.076)
      mould([[a,h],[b,h]],.064,.063,iron,'strap','iron',.004)
    }
  }
}

function glasswork({xyz,k}){
  for(let c=0;c<12;c++){
    const x0=axis(c),x1=axis(c+1)
    for(let j=0;j<11;j++){
      // Carlo Dell'Orto's six-light detail covers exactly the leftmost
      // three columns of the third and fourth levels.
      const close=c<3&&(j===2||j===3)
      k.grid(close?'gospelMinistry':'gospel',1,1,(u,v)=>[
        ...xyz(x0+(x1-x0)*u,step*(j+v)),close?(c+u)/3:(c+u)/12,close?(j-2+v)/2:(j+v)/11
      ])
    }
  }
  const r=opening.width/2,base=11*step
  k.grid('gospelRose',112,3,(u,v)=>{
    const x=r*Math.sin((u-.5)*Math.PI),y=base+v*(glassHeight(x)-base)
    return [...xyz(x,y),x/opening.width+.5,(y-base)/(22.63-base)]
  })
  // The film reads white at 36:32 and 36:36. Three older photographers
  // saw the Nativity here. Keep the image beneath a reversible layer.
  // The colour evidence alone does not give a hinge or opening angle.
  k.grid('fourthLight',2,3,(u,v)=>[
    ...xyz(axis(3)+.061+(axis(4)-axis(3)-.174)*u,.002+v*(step-.019),.019),
    u,v,1.098-.21*v+.055*u
  ])
}

function top({k,xyz,mould}){
  const r=opening.width/2
  function cross(u,v){
    const s=Math.sin((u-.5)*Math.PI),x=r*s
    const a=glassHeight(x),b=23.7-7.12+crown(s,r,7.12)
    return [x,a+(b-a)*v,.081*(1-v)+.017*v]
  }
  k.grid('stone',112,4,(u,v)=>[...xyz(...cross(u,v)),u*4.13,.4*v,.67+.21*v],stone)
  for(const [v,w,d,tint] of [[.14,.081,.122,dark],[.28,.112,.129,stone],[.47,.065,.099,dark],[.78,.158,.156,stone]]){
    mould(line(96,u=>cross(u,v).slice(0,2)),w,d,tint,'chamfer','stone',.006)
  }
}

export function gospelWindow(k,point,glass){
  const frame=builder(k,point,glass)
  glasswork(frame)
  top(frame)
  posts(frame)
  cusps(frame)
  wheel(frame)
}
