// Heights above the parapet. See janfit.py for the three camera solutions.
// The bronze panels face the bridge deck. There is no matching panel behind.
import {tau} from '../inside/stone.js'

export function nepomuk(kit,toWorld,rail){
  const p=(x,y,z)=>toWorld(x,rail+y,z)
  const stone=0xb2a593,rubbed=0xcabbac
  function relief(key,x,y,z,w,h,tint=1){
    kit.grid(key,1,1,(u,v)=>[...p(x+(u-.5)*w,y+v*h,z),u,v,tint])
  }
  function foot(x,profile,tint=stone){
    let last,dist=0
    for(const [y,w,d,shade=1] of profile){
      const points=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>p(x+a*w/2,y,b*d/2))
      if(last){
        const height=Math.hypot(y-last.y,(w-last.w)/2,(d-last.d)/2)
        for(let k=0;k<4;k++){
          const j=(k+1)%4
          kit.grid('base',1,1,(u,v)=>[
            ...(v?points:last.points)[u?j:k],u*(k%2?d:w)/1.24,(dist+v*height)/.19,v?shade:last.shade
          ],tint)
        }
        dist+=height
      }else kit.quad('base',...points.slice().reverse(),tint,w/1.24,d/.19)
      last={y,w,d,shade,points}
    }
    kit.quad('base',...last.points,tint,last.w/1.24,last.d/.19)
  }
  // Stone course, ogee, two astragals, tall central dado and its deep cornice.
  for(const [x,w,d] of [[0,.692,.692],[-.683,.698,.48],[.683,.698,.48]]){
    const add=x===0?.270:.28
    foot(x,[[-.013,w+add,d+add,.62],[.088,w+add,d+add,.72],
      [.102,w+add-.02,d+add-.02,1.23],[.117,w+.19,d+.19,.83],
      [.168,w+.092,d+.092,1.07],[.175,w+.049,d+.049,.69],[.193,w+.058,d+.058,1.17],
      [.207,w+.033,d+.033,.84],[.22,w+.028,d+.028,1.08],[.226,w,d,.88],
      [x===0?1.462:1.05,w,d,.95]])
  }
  foot(0,[[1.439,.69,.704,.78],[1.474,.73,.751,.77],[1.49,.8,.8],
    [1.519,.89,.832,.64],[1.565,1.032,.852,.72],[1.58,1.075,.866,.88],[1.61,1.09,.866,.85],
    [1.65,1.138,.89,.9],[1.669,1.211,.905,1.28],[1.697,1.211,.905,1.1]])
  foot(0,[[1.691,.596,.51,.85],[1.732,.596,.51,1.32]],0x91a196)
  // Three fitted fields with setback, bronze edge, polished and patinated areas.
  for(const s of [-1,0,1]){
    const x=s*.684,y=s?.333:.344,z=s?.24:.346,w=s?.501:.513,h=s?.608:.604
    relief('base',x,y-.024,z+.0018,w+.051,h+.046,.095)
    relief(s===0?'jan':s===-1?'left':'right',x,y,z+.006,w,h,s?.96:.62)
    const edge=[[-1,0],[1,0],[1,1],[-1,1],[-1,0]].map(([a,b])=>p(x+a*(w/2+.009),y-.009+b*(h+.018),z+.009))
    kit.rib('stone',edge,.0085,0x50483e,6)
    if(s===0)continue
    foot(x,[[1.03,.707,.497,.68],[1.049,.748,.545,.9],[1.064,.78,.57,1.2],[1.083,.766,.564,.95],[1.088,.744,.54,.74]],rubbed)
    // The two side photographs show a volute over the lower ledge,
    // ending in a fruit garland bound with ribbons over the narrow side.
    for(const k of [1,-1]){
      const nodes=[[.356,1.367],[.368,1.265],[.411,1.186],[.5,1.124],[.633,1.097]]
      kit.rib('base',nodes.map(([a,b])=>p(s*a,b,k*.184)),[.071,.058,.04,.025,.012],0xc4b59f,9)
    }
    kit.rib('base',[.216,.148,.02,-.02,-.15,-.216].map(v=>p(s*.404,1.344,v)),
      [.075,.082,.064,.064,.082,.075],stone,13)
    for(let i=0;i<9;i++){
      const t=i/8
      const a=.564+.48*t,b=1.096+.074*Math.sin(t*Math.PI),z=.042*Math.cos(i*2.61)
      // Round stone fruit, partly overlapping along the ledge.
      kit.grid('base',10,7,(u,v)=>{
        const t=tau*u,l=Math.PI*(v-.5),r=.065*Math.cos(l)
        return [...p(s*(a+r*Math.cos(t)),b+.054*Math.sin(l),z+.99*r*Math.sin(t)),u,v,.55+.55*v]
      },i%3===1?0x978675:stone)
    }
    const ribbon=(path,r)=>kit.rib('base',path.map(([a,b,c])=>p(s*a,b,c)),r,0xc1ac95,9)
    ribbon([[.943,1.155,0],[1.037,1.121,0],[1.07,1.062,0],[1.064,.973,0]],.04)
    for(const k of [-1,1]){
      ribbon([[1.054,.965,0],[1.06,.998,.08*k],[1.062,.982,.13*k],[1.062,.919,.1*k],[1.057,.944,.007*k]],.024)
      ribbon([[1.058,.94,0],[1.057,.834,.058*k],[1.076,.759,.036*k],[1.078,.691,-.05*k],
        [1.062,.62,-.07*k],[1.056,.566,-.052*k]],[.029,.032,.044,.027,.028,.018])
    }
  }
  relief('crest',0,.958,.353,.494,.453,.64)
  const cx=.075,cy=3.958
  const halo=Array.from({length:61},(_,j)=>p(cx+.352*Math.cos(j*tau/60),cy+.296*Math.sin(j*tau/60),-.071))
  kit.rib('stone',halo,.007,0xab8751,6)
  for(let s=0;s<5;s++){
    const t=(s-2)*.993,x=cx+.352*Math.sin(t),y=cy+.296*Math.cos(t)
    const inner=p(x,y,-.034)
    const star=i=>p(x+Math.sin(i*Math.PI/5)*(i%2?.019:.052),y+Math.cos(i*Math.PI/5)*(i%2?.019:.052),-.069)
    for(let k=0;k<10;k++)kit.quad('gilt',inner,star(k),star(k+1),inner)
  }
}
