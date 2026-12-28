// Every retable is traced in the pixel frame of its own archival photograph.
// This avoids putting a repeated, rectangular frame around dissimilar works.
// Photos have their origin at the upper left. In local space the front is -X.
import { PI,tex } from '../domes/stonework.js'
import { relief } from '../domes/carved-relief.js'
import { mix } from './masonry.js'
export const ebony=0x241b19,bronze=0xa0733e,gold=0xd6ac63,bright=0xf3d28a
export function traced(b,key,w,h,x,y,z,scale,mat=ebony){
  const pos=(u,v,d=0)=>[x-d,y+(h-v)*scale,z+(u-w/2)*scale]
  function panel(points,d=0,face=key,gain=1){
    b.surface(points.map(([u,v,a=d])=>pos(u,v,a)),face,
      points.map(([u,v])=>[u/w,1-v/h]),gain)
  }
  // Parallel cut-outs set at different depths. Keep the original polychromy
  // on the front only. Close each object with dark timber sides and a back.
  function section(rows,depth=.15,d=0,face=key,gain=1){
    const top=([v,l,r,t=0])=>[[l,v,d+t],[r,v,d+t]]
    function edge(A,B){
      const [a,c]=[A,B].map(row=>pos(...row))
      const rear=p=>[p[0]+depth,p[1],p[2]]
      b.surface([a,c,rear(c),rear(a)],mat)
    }
    let last
    for(const row of rows){
      const [a,c]=top(row)
      if(last){
        const [l,r]=last
        const border=[l,r,c,a]
        panel(border,d,face,gain)
        b.surface(border.map(([u,v,k])=>pos(u,v,k-depth)).reverse(),mat)
        edge(l,a);edge(r,c)
      }else edge(a,c)
      last=[a,c]
    }
    edge(...last)
  }
  function statue(rows,depth=.16,d=0,finish=bronze,gain=1){
    relief(b,key,[w,h],rows,[x-d,y,z],[w/2,h],scale,depth,finish,gain)
  }
  // A half-round shaft projects from the retable. U follows the actual
  // front projection rather than the distance travelled around the column.
  function engaged(u,v0,v1,r,d=.04,finish=gold,lean=0){
    const axis=(v,t)=>u+lean*t
    const at=(s,t)=>{
      const a=PI*(s-.5),v=mix(v0,v1,t)
      const radius=r*(.923+.077*t)
      return pos(axis(v,t)+radius*Math.sin(a),v,d+Math.cos(a)*scale*radius)
    }
    b.grid(12,1,at,key,(s,t,p)=>[.5+(p[2]-z)/(w*scale),1-mix(v0,v1,t)/h])
    for(const t of [0,1]){
      const [l,q,a]=pos(u+lean*t,mix(v0,v1,t),d*.68)
      b.cylinder(l,a,q-.164*r*scale,q+.146*r*scale,r*scale*1.106,finish,10)
    }
  }
  function band(l,r,v,thickness,depth,m=gold,d=.023){
    const [a,y,c]=pos((l+r)/2,v,d)
    b.box(a,y,c,depth,thickness*scale,(r-l)*scale,m)
  }
  return {pos,section,statue,engaged,band,panel}
}

// Layered acanthus-like scroll on the outside of the high retable.
export function volute(b,x,y,z,r,s,m=gold){
  b.rail(24,t=>{
    const a=2*PI*(1.422*t+.106),rad=(1-.78*t)*r
    return [x-.052*Math.sin(PI*t),y+rad*Math.sin(a),z+s*rad*Math.cos(a)]
  },r*.137,m,r*.162,[1,0,0])
}
