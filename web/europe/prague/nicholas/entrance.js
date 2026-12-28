import {frame,mix,TAU} from '../vitus/mesh.js'
import {pi,half,arc,radial,arch,relief,samples,wall,trim,colonnade} from './architecture.js'

// The two short west chapels are seen through the paired openings of
// the vestibule. Only the visible parts of each lining are modelled.
// The walkable route stays on the nave side of these openings.
function doorway(b,s,x,w,eastern){
  const f=radial(s*half,5.86,w,x,0)
  arch(b,f,5.11,6.779,9.51,1.698,
       {band:'roseDark',lintel:'buff',soffit:'rose',fillet:'ivory'},.284)
  for(const u of [0,w]){
    const pier=f.sub(u-.219,u+.219)
    b.prism('roseDark',pier,0,pier.w,0,.677,-1.711,.214)
    b.prism('scagliola',pier,0,pier.w,.677,4.99,-1.711,.134,.774)
    // The framed marble panel faces into the doorway. In Lascar's
    // oblique view it belongs to the reveal rather than the return wall.
    const far=(u===w?-.219:.219)+u
    const jamb=frame(pier.plan(far-u+.219,.147),pier.plan(far-u+.219,-1.704))
    wall(b,'vestibulePanel',jamb,.69,5.063,u===0?.021:-.021,.635)
    trim(b,pier,4.93,[[0,.133],[.079,.234,'roseDark'],[.169,.26],[.201,.176,'ivory'],[.28,.116]],.9)
  }
  if(eastern){
    if(s===-1)wall(b,'westOval',f.sub(.196,w-.196),6.968,8.736,.094)
    const center=u=>f(w*.5+1.28*Math.cos(TAU*u),7.864+.91*Math.sin(TAU*u),.129)
    b.rail('roseDark',samples(56,center),.109,7)
    b.rail('gilt',samples(56,u=>f(w*.5+1.191*Math.cos(TAU*u),7.864+.835*Math.sin(TAU*u),.176)),.042,7)
  }
}

function westWindows(b,s){
  const north=s<0
  const board=radial(s*half,14.74,11.32,7.43,0)
  wall(b,'cream',board,0,11.73,0,.817,[2.21,9.17])
  // The pair of outer openings in Muchka's north chapel are on its
  // west tangent. Anne's two openings follow the south boundary.
  const side=radial(pi,0,8.15,1.96,s*10.68)
  wall(b,'cream',side,0,11.72,0,.787,[2.14,7.2])
  const end=radial(0,0,8.3,12.923,s*10.91)
  wall(b,'cream',end,0,11.72,0,.847,[1.94,8.63])
  const windows=north?[side.sub(2.982,5.05)]:[board.sub(2.067,3.671),board.sub(7.794,9.294)]
  for(const f of windows){
    wall(b,'window',f,2.64,6.14,.09,.917)
    b.grid('window',22,4,(u,v)=>f(f.w*u,6.14+.865*v*arc(2*u-1),.094),(u,v)=>[u,.816+.184*v])
    b.rail('ivory',samples(29,u=>f(f.w*.5*(1-Math.cos(pi*u)),6.14+.865*Math.sin(pi*u),.18)),.126)
    b.prism('ivory',f,-.137,f.w+.137,2.54,2.699,.031,.221)
    for(const u of [0,f.w])b.prism('buff',f,u-.134,u+.134,2.59,6.19,.032,.193)
  }
  const center=7.435
  if(north){
    // The oval dome of St Barbara. The ceiling and both retables were
    // identified separately. The sightline through the inner arch
    // shows the twisted columns of the Calvary altar in i78.
    const wallPoint=(a,y)=>[center+5.594*Math.cos(a),y,-10.904-4.04*Math.sin(a)]
    const pos=(u,v)=>[center+5.594*v*Math.cos(TAU*u),9.587+1.56*arc(v),-10.904-4.04*v*Math.sin(TAU*u)]
    b.grid('barbaraFresco',76,26,pos,(u,v,p)=>[.5-(p[0]-center)/11.188,.5-(p[2]+10.904)/8.08],1.087)
    for(const [y,r,key]of [[8.894,.124,'rose'],[9.078,.164,'ivory'],[9.46,.063,'gilt']]){
      b.rail(key,samples(76,u=>wallPoint(TAU*u,y)),r,7)
    }
    b.grid('buff',76,5,(u,v)=>wallPoint(TAU*u,mix(7.,9.656,v)),(u,v)=>[u*7,v],.857)
    for(let j=0;j<20;j++){
      const f=frame(...[j,j+1].map(i=>{
        const [x,,z]=wallPoint(TAU*i/20,0)
        return [x,z]
      }))
      colonnade(b,f,8.12,.701,4,0,.792)
    }
    // The paired spiral shafts and crown in Lascar's oblique camera
    // align with the east end of the oval, not the north wall. Muchka
    // shows two retables on these tangents. Their exact depth is unknown.
    relief(b,'calvary',end.sub(1.359,7.21),.098,8.544,(u,v)=>{
      const shaft=arc((Math.abs(u-.5)-.27)/.045)
      return .698+.402*shaft+.763*(2*u-1)**2
    },.92)
    relief(b,'barbara',board.sub(3.237,8.14),.067,7.93,(u,v)=>.724+.317*arc((Math.abs(u-.5)-.285)*19),.943)
  }else{
    // The two shallow, intersecting ovals over St Anne are indicated by
    // the plan. No photograph of another chapel is used for this vault.
    for(const x of [5.01,9.85]){
      b.grid('cream',28,24,(u,v)=>[x+5.954*(u-.5),8.72+1.17*arc(2*u-1)*arc(2*v-1),6.405+8.62*v],
        (u,v)=>[u*2,v],.921)
    }
    relief(b,'anne',end.sub(1.868,6.441),.09,8.348,(u,v)=>.656+.32*arc((Math.abs(u-.5)-.268)*23),.938)
  }
  b.box('cream',7.424,11.33,s*10.796,11.21,.13,8.319,.899)
}

export function vestibule(b){
  for(const s of [-1,1]){
    // Keep the very near pilaster separate from the organ loft. The
    // oblique west-axis panorama shows daylight in both pairs of openings.
    b.box('cream',8.07,9.49,s*6.99,10.15,15.09,1.58,.792,[2.91,8.32])
    for(const [x0,x1] of [[1.927,3.204],[6.44,8.134],[11.147,13.532]]){
      const f=radial(s*half,5.879,x1-x0,(x1+x0)*.5,0)
      b.prism('buff',f,0,f.w,0,9.63,-1.714,.005,.874,[1.532,6.599])
      b.prism('roseDark',f,-.043,f.w+.043,0,.763,-1.751,.061,.959,[1.12,.981])
      b.prism('rose',f,-.036,f.w+.036,.738,.89,-1.722,.049)
      wall(b,'scagliola',f.sub(.029,f.w-.029),.851,5.12,.033,.779)
      b.prism('rose',f,-.052,f.w+.052,4.965,5.138,-1.736,.067)
    }
    doorway(b,s,4.821,3.244,false)
    doorway(b,s,9.638,3.017,true)
    westWindows(b,s)
  }
}
