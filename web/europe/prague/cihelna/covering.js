import {lerp,mix} from '../vitus/mesh.js'
import {topAt} from '../hill/mask.js'
import {axes,local,uv,tiles,timber,shadow,clay} from './skin.js'
import {camber} from './courtRoof.js'
import lines from './ribs.json'

// Rounded pans follow local lines of contrast measured on IPR's summer
// orthoprojection. A ridge stops when its phase is no longer recoverable.
// Centrelines are observed, profile width and crown relief are estimates.
export function rolls(b,s){
  const pieces=[false,true].map(upper=>s.slopes.filter(t=>
    t.every(p=>p[1]>11.5)===upper).map(tri=>({tri})))
  let count=0
  for(const [side,start,step,paths]of lines){
    if(!s.eaves.includes(side))continue
    const f=axes[side],deck=pieces[start<-100?1:0]
    const profile=[[-.075,-.004],[-.041,.017],[0,.026],[.041,.017],[.075,-.004]]
    for(const [row,track]of paths){
      let seq=[]
      const stop=()=>{
        if(seq.length>=2){
          b.grid('tile',4,seq.length-1,(_,t,i,j)=>{
            const [x,y,z]=seq[j][i]
            const fade=Math.min(1,Math.min(t,1-t)*(seq.length-1)*.93+.21)
            return [x,y+profile[i][1]*fade,z]
          },(_,t,[x,y,z])=>uv('old',x,z),u=>.843+.142*Math.sin(u*Math.PI))
          count++
        }
        seq=[]
      }
      for(let j=0;j<track.length;j++){
        const samples=profile.map(([du])=>{
          const [x,z]=f.plan(track[j]*.001+du,(start+(row+j)*step)*.001)
          return [x,topAt(deck,x,z,.00005),z]
        })
        if(samples.every(([,y])=>Number.isFinite(y)))seq.push(samples)
        else stop()
      }
      stop()
    }
  }
  s.rolls=count
}

export function breaks(b,s){
  for(const [k,pts]of s.faces){
    const f=axes[k]
    // The 2009 model closes each break with an upright strip.
    // Extend the lower pitch into the shadow below the upper overhang.
    const edge=pts.filter(([,y])=>y>11.62)
    if(edge.length!==2)continue
    const [p,q]=edge.sort((p,q)=>local(f,p)[0]-local(f,q)[0])
    const at=(pt,h,d)=>{
      const [u,v]=local(f,pt)
      return f(u,pt[1]+h,v+d)
    }
    const ends=s.faces.filter(pair=>pair[0]===k).flatMap(pair=>pair[1])
      .filter(pt=>pt[1]<11.62).sort((a,b)=>local(f,a)[0]-local(f,b)[0])
    const lo=pt=>pt===p?ends[0]:ends.at(-1)
    const joint=pt=>at(pt,-.284,Math.max(-.781,-.82*(pt[1]-.275-lo(pt)[1])))
    const lower=pt=>at(lo(pt),-.006,.003)
    const root=pt=>at(pt,-.041,-.52)
    for(const pt of [p,q])b.face('solid',lower(pt),joint(pt),root(pt),pt,shadow)
    b.face('solid',joint(p),joint(q),root(q),root(p),shadow)
    b.face('solid',root(p),root(q),q,p,shadow)
    if(k==='Q2')camber(b,[lo(p),lo(q)],[joint(p),joint(q)])
    else b.grid('tile',1,5,(s,t)=>lerp(lower(s?q:p),joint(s?q:p),t),
      (s,t)=>{
        const [x,,z]=at(lo(s?q:p),0,.61*t)
        return uv('old',x,z)
      },(s,t)=>mix(.712,.084,t))
    const strip=(key,y,d,h,v,tint)=>b.face(key,at(p,y,d),at(q,y,d),at(q,h,v),at(p,h,v),tint)
    strip('solid',-.215,-.025,-.215,.14,shadow)
    strip('solid',-.215,.14,-.139,.14,timber)
    strip('solid',-.14,.14,-.14,.209,shadow)
    strip('solid',-.14,.209,-.094,.209,clay)
    tiles(b,'old',[at(p,.012,-.005),at(q,.012,-.005),at(q,-.092,.209),at(p,-.092,.209)])
    b.line('solid',at(p,-.089,.21),at(q,-.089,.21),.024,6,clay)
    b.line('solid',at(p,-.229,.132),at(q,-.229,.132),.025,6,shadow)
  }
}
