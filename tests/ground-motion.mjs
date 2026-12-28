import assert from 'node:assert/strict'
import {gravity,hz,scenario,synthesize} from '../web/ground-motion.js'

function close(value,expected,tol=.00001){
  assert.ok(Math.abs(value/expected-1)<tol,`${value} 与 ${expected} 的相对误差超过 ${tol}`)
}
// 走滑，M6，Rjb=10 km，参考岩地。场地校正为零，分别核对 g 和 cm/s。
const rock=scenario({magnitude:6,distance:10,vs30:760})
close(rock.pga,.181741335)
close(rock.pgv,10.461674)
close(rock.verticalPga,.12019313)
close(rock.verticalPgv,4.768182)
const soil=scenario({magnitude:6,distance:10,vs30:360})
close(soil.pga,rock.pga*(360/760)**(-.6)*(1+10*rock.pga)**(-.15*(1-Math.exp(-.00701*400))))
assert.ok(soil.pgv>rock.pgv)
const soft=scenario({vs30:225})
close(scenario({vs30:225,residual:1}).pga/soft.pga,Math.exp(Math.hypot(.348,.495-.07)))
assert.ok(scenario({distance:0}).pgv>scenario({distance:100}).pgv)
assert.ok(scenario({magnitude:8}).duration>scenario({magnitude:4}).duration)
assert.ok(scenario({magnitude:7,distance:100}).mmi<scenario({magnitude:6,distance:0}).mmi)
for(const o of [{magnitude:9},{distance:-1},{distance:NaN},{vs30:100},{duration:Infinity},{residual:2}])
  assert.throws(()=>scenario(o),RangeError)

// 逐帧积分，还原每一方向的峰值速度、末速度与末位移。按独立的 1° 网格核验 RotD50。
function measure(x,z){
  const a=[],v=[]
  for(let angle=0;angle<(z?180:1);angle++){
    const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t)
    let speed=0,displacement=0,pa=0,pv=0
    for(let i=0;i<x.length;i++){
      const accel=x[i]*c+(z?z[i]*s:0)
      speed+=accel/hz
      displacement+=speed/hz
      pa=Math.max(pa,Math.abs(accel))
      pv=Math.max(pv,Math.abs(speed))
    }
    assert.ok(Math.abs(speed)<1e-9&&Math.abs(displacement)<1e-9)
    a.push(pa/gravity);v.push(pv*100)
  }
  function median(values){
    if(!z)return values[0]
    values.sort((a,b)=>a-b)
    return (values[89]+values[90])/2
  }
  return [median(a),median(v)]
}
let worst=[0,0,0,0]
for(const magnitude of [3,4.5,5.5,6.5,7.5,8])for(const distance of [0,5,100])for(const vs30 of [225,360,760]){
  const s=scenario({magnitude,distance,vs30,residual:distance===0?1:distance===100?-1:0,duration:distance===5?0:5})
  const {x,y,z}=synthesize(s)
  assert.equal(x.length,s.duration*hz)
  const measured=[...measure(x,z),...measure(y)]
  const err=[s.pga,s.pgv,s.verticalPga,s.verticalPgv].map((target,i)=>Math.abs(measured[i]/target-1))
  worst=worst.map((n,i)=>Math.max(n,err[i]))
  if(err.some(e=>e>.04))console.log({magnitude,distance,vs30,err})
}
console.log('54 组波形最大相对误差（水平 PGA / PGV、竖向 PGA / PGV）',worst)
assert.ok(worst.every(e=>e<.04))
