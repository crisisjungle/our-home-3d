// A pair of curled acanthus leaves at the underside of a flying buttress.
// The profile is read from Daniel Case's view through G54 and Bruno
// Sudret's side view. Local X points up the slope, Z out of its plane.
import {TAU,marble,trim,lintel,CARVE} from './stone.js'

const sin=Math.sin,cos=Math.cos,cream=0xcabdac,honey=0xb7a58d,ochre=0x857161
function tendril(b,path,radii,col,n=6){
  b.sweep(path,radii,col,CARVE,n,1)
}

// Midrib raised above both halves of a lobed blade. A thin return edge
// and a back keep the leaf visible as the observer passes under the cusp.
function blade(b,path,width,dz,sign,c){
  const rings=[]
  for(let i=0;i<path.length;i++){
    const p=path[i],a=path[Math.max(i-1,0)],u=path[Math.min(path.length-1,i+1)]
    const dx=u[0]-a[0],dy=u[1]-a[1],l=Math.hypot(dx,dy)||1
    const ring=[]
    for(const [w,h] of [[-1,.11],[-.44,.342],[0,.72],[.41,.364],[1,.07],[.65,-.31],[0,-.48],[-.68,-.301]]){
      ring.push([p[0]-dy*width[i]*w/l,p[1]+dx*width[i]*w/l,p[2]+dz*h*sign])
    }
    rings.push(ring)
  }
  b.skin(rings,c,CARVE)
}
export function acanthus(b){
  const edge=[-.032,.007,.129,.261,.384,.449]
  for(const z of [-1,1]){
    // Basis along the projecting tip and across it.
    const p=(a,w,h)=>[.754*a+.657*w,-.657*a+.754*w,z*h]
    const stalk=edge.map((x,i)=>p(x,.028*sin(i*1.26),.179-.024*i))
    tendril(b,stalk,[.061,.095,.137,.128,.104,.021],cream,10)
    for(const d of [-1,1]){
      const path=[],radii=[]
      const coil=(k,delta=0,depth=0)=>{
        const t=-1.708+7.92*k
        const r=.197*(1-k)+.0085+delta
        return p(.188+r*cos(t),d*(.189+r*sin(t)),.203+.021*sin(2.12*t)+depth)
      }
      const n=b.level===2?25:12
      for(let i=0;i<=n;i++){
        const k=i/n
        path.push(coil(k))
        radii.push((.077-.038*k)*(i===n?.25:1.))
      }
      tendril(b,path,radii,honey,b.level===2?9:5)
      if(b.level===2){
        const inner=[]
        for(let j=1;j<=20;j++)inner.push(coil(j/21,-.016,.063-.0017*j))
        tendril(b,inner,inner.map((_,i)=>.009+.005*cos(i*.63)),cream,5)
        for(let j=0;j<10;j++){
          const a=.044+j*.045
          blade(b,[coil(a,-.025,.029),coil(a+.046,-.023,.065),coil(a+.084,.021,.079),
            coil(a+.115,.057,.063),coil(a+.154,.074,.043)],
            [.002,.037,.054,.036,.001],.042,z,[honey,cream,lintel,marble][j%4])
        }
        for(let j=0;j<3;j++){
          const w=j*.051,a=.045+j*.032
          blade(b,[p(a,0,.244),p(a+.112,w*d*.56,.283),p(a+.177,w*d,.278),p(a+.23,w*d*1.18,.249),p(a+.29,w*d*1.23,.19)],
            [.003,.048,.054,.033,.001],.032,z,j===0?lintel:cream)
        }
        const l=p(.147,d*.052,.289)
        tendril(b,[p(.104,d*.043,.264),l,p(.214,d*.079,.252)],[.002,.017,.002],ochre)
      }
    }
    if(b.level===2)for(let j=-1;j<=1;j++){
      const x=.044*j
      blade(b,[p(.181,x,.196),p(.269,x*1.34,.235),p(.364,x*1.72,.225),p(.45,x*1.32,.177),p(.476,x*.76,.044)],
        [.016,.051,.056,.032,.002],.046,z,j===0?trim:marble)
    }
  }
}

// Palmette heads. On the crest of the inclined screen the high and low
// posts alternate, with a longer flute at every fourth stem.
export function flower(b,x,y,z,r,axis=0){
  const n=12
  const rows=[]
  for(const [lift,w,f] of [[-.7,.42,.04],[-.28,.66,.15],[.13,.96,.28],[.58,.87,.23],[.81,.52,.16],[.83,.02,.001]]){
    rows.push(Array.from({length:n},(_,k)=>{
      const a=k*TAU/n+axis,q=r*(w+f*cos(k*Math.PI))
      return [x+q*cos(a),y+r*(lift+f*sin(a*6+.5)),z+q*sin(a)]
    }))
  }
  b.skin(rows,marble,CARVE)
}
