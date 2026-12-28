// V21, northern inclined bay. Extend only to the inner edge of each
// existing splay. opening.z is the glass plane, not a depth for the wall.
import opening from '../opening.json' with {type:'json'}
import {crown,line} from '../../stone.js'
import {builder,axis,step,stone,dark} from './craft.js'
import {posts,cusps} from './cusps.js'
import {innerHeight,rose} from './rose.js'

function lights({xyz,k}){
  for(let c=0;c<12;c++){
    const x0=axis(c),x1=axis(c+1)
    for(let row=0;row<11;row++){
      const detail=row===0&&c>=3&&c<=5
      k.grid(detail?'testamentGenesis':'testament',1,1,(u,v)=>[
        ...xyz(x0+(x1-x0)*u,(row+v)*step),
        detail?(c-3+u)/3:(c+u)/12,detail?v:(row+v)/11
      ])
    }
  }
  const r=opening.width/2,base=11*step
  k.grid('testamentRose',112,3,(u,v)=>{
    const x=r*Math.sin((u-.5)*Math.PI)
    const h=base+v*(innerHeight(x)-base)
    return [...xyz(x,h),x/opening.width+.5,(h-base)/(22.36-base)]
  })
}

// The nominal 23.70 m outer arch reaches higher than the glass. The
// visible tip and actual masonry have separate curves. A local return
// closes the gap without moving the outer arch, sill, jambs or floor.
function archHead({k,xyz,mould}){
  const r=opening.width/2
  function row(u,v){
    const s=Math.sin((u-.5)*Math.PI)
    const x=r*s,h=innerHeight(x),y=23.7-7.12+crown(s,r,7.12)
    return [x,h+(y-h)*v,.081*(1-v)+.017*v]
  }
  k.grid('stone',112,4,(u,v)=>[...xyz(...row(u,v)),4.13*u,.39*v,.67+.21*v],stone)
  for(const [v,w,d,tint] of [[.14,.093,.122,dark],[.28,.13,.129,stone],[.47,.065,.099,dark],[.78,.172,.156,stone]]){
    mould(line(96,u=>row(u,v).slice(0,2)),w,d,tint,'chamfer','stone',.006)
  }
}
export function oldTestament(k,point,glass){
  const frame=builder(k,point,glass)
  lights(frame)
  archHead(frame)
  posts(frame)
  cusps(frame)
  rose(frame)
}
