import * as T from 'three'
import {mix,TAU} from '../vitus/mesh.js'
import {axis,banks,firstDiamond,tile,rail,walls} from './hallPlan.js'
import {sheet,skin,image,rect,curve} from './hallParts.js'
import grille from './inside/grille.bin'

// I41, profile of the near carved cheek of a bench. X towards the
// chancel and Y up. A study in the same series identifies the positive
// organ on the other side of the nave, ahead of this row.
const trace=[
  [.142,.008],[.063,.026],[.013,.095],[.025,.142],[.102,.166],
  [.138,.144],[.153,.21],[.096,.24],[.077,.315],[.111,.369],
  [.026,.398],[.018,.487],[.046,.559],[.101,.603],[.037,.66],
  [.048,.74],[.12,.803],[.092,.863],[.129,.921],[.178,.983],
  [.251,.998],[.664,1.],[.786,.955],[.844,.909],[.916,.825],
  [.988,.68],[.978,.537],[.941,.471],[.864,.415],[.727,.373],
  [.614,.364],[.559,.31],[.527,.214],[.509,.134],[.455,.092],
  [.391,.079],[.405,.047],[.327,.011],[.248,.009],[.205,.065],
].map(([x,y])=>new T.Vector2(x,y))
const triangulated=T.ShapeUtils.triangulateShape(trace,[])
function cheek(b,x,z,side,tone){
  const f=(u,y,d)=>[x+u,y,z+side*d]
  const p=(i,d)=>f(trace[i].x*.587,.878-trace[i].y*.678,d)
  const uv=i=>sheet('wing',trace[i].x,trace[i].y)
  for(const d of [0,-.104]){
    for(const tri of triangulated){
      b.face('panels',...tri.map(i=>p(i,d)),null,tone*(d?.822:1.),tri.map(uv))
    }
  }
  for(let i=0;i<trace.length;i++){
    const j=(i+1)%trace.length
    b.face('wood',p(i,0),p(j,0),p(j,-.104),p(i,-.104),.916)
  }
  b.prism('seat',f,.113,.547,.059,.213,-.186,.007,.987)
  image(b,'apron',f,.098,.547,.064,.201,.008,tone)
  b.prism('wood',f,.072,.572,.183,.218,-.158,.023,1.12)
}
function pews(b,sign,bank){
  const [start,end,count,a,outer]=bank
  const z=sign<0&&start>12?2.547:outer
  const pitch=(end-start)/count
  const f=(x,y,v)=>[x,y,sign*v]
  b.prism('seat',f,start,end,.004,.075,a-.059,z+.03,.778)
  for(const [d,x]of[[.01,.001],[.037,.016],[.063,.052]]){
    b.prism('wood',f,start,end,x,x+.021,a-.076,a+d,.994)
  }
  for(let j=0;j<count;j++){
    const x=start+.033+j*pitch
    const shade=.718+.072*Math.cos(2.1*j)
    cheek(b,x,sign*a,-sign,shade)
    cheek(b,x,sign*z,sign,shade)
    const low=a+.105,hi=z-.105
    b.prism('seat',f,x+.139,x+.176,.111,.839,low,hi,.918)
    b.prism('wood',f,x+.085,x+.202,.84,.878,low-.026,hi+.026,1.18)
    b.prism('wood',f,x+.102,x+.263,.766,.807,low,hi,1.025)
    b.prism('wood',f,x+.164,x+.516,.407,.457,low,hi,1.173)
    b.prism('seat',f,x+.464,x+.503,.295,.414,low,hi,.917)
    b.prism('wood',f,x+.505,x+.671,.131,.161,low,hi,.819)
    if(j===0){
      for(let i=0;i<4;i++){
        const u=sign*mix(low,hi,i/4),z2=sign*mix(low,hi,(i+1)/4)
        const wall=(a,h,d)=>[x+.12-d,h,mix(u,z2,a)]
        b.prism('wood',wall,0,1,.114,.779,-.045,.007)
        image(b,'endBoard',wall,.058,.942,.193,.737,.011,.854)
      }
    }
  }
  b.prism('wood',f,end-.061,end,.073,.796,a,z,1.18)
  b.prism('wood',f,end-.292,end+.011,.784,.82,a-.025,z+.025,1.39)
}
export function pavement(b){
  const U=[-.104,20.989],V=[-10.967,10.897]
  b.grid('tiles',35,34,(u,v)=>[mix(...U,u),0,mix(...V,v)],
    (u,v,p)=>[(p[2]/tile+.5)*.5,((p[0]-firstDiamond)/tile)*.5],1.031)
  b.box('tiles',20.965,-.24,axis,3.86,.235,7.49,.982,[2*tile,2*tile])
  // Independent controls on the floor in I4, I6 and I16 put the slab
  // left of the aisle centreline. See francis_inside_floor.py.
  b.grid('panels',3,4,(u,v)=>[18.1268+(v-.5)*1.4707,.0028,-.1774+(u-.5)*1.2331],
    skin('slab'),1.048)
  // The two lifting eyes along the upper edge can be seen obliquely
  // in I6 and against the afternoon light in I15.
  for(const z of [-.512,.159]){
    b.rail('bronze',curve(22,t=>[18.646+.033*Math.sin(TAU*t),.0061,z+.034*Math.cos(TAU*t)]),.0036,6,.787)
  }
  b.grid('panels',72,72,(u,v,i,j)=>{
    const relief=grille[(72-j)*73+i]/255
    return [8.2915+(v-.5)*.9512,.0022+.009*relief,.0093+(u-.5)*.9275]
  },skin('grille'),1.079)
  for(const side of [1,-1])for(const bank of banks)pews(b,side,bank)
  // Chancel and the two stone risers beneath the red carpet.
  b.grid('tiles',4,12,(s,t)=>[mix(U[1],rail,s),0,mix(-3.708,3.705,t)],
    (s,t,p)=>[(p[2]/tile+.5)*.5,((p[0]-firstDiamond)/tile)*.5],1.028)
  for(const [i,[a,z,h]]of[[rail,24.886,.167],[24.88,28.166,.318],[28.16,walls.back+.04,.461]].entries()){
    b.prism('bruno',rect,a,z,-.169,h-.018,-3.66,3.645,.811)
    b.prism('red',rect,a+.006,z,h-.023,h,-3.645,3.638,1.031)
    b.grid('panels',6,8,(u,v)=>[mix(a+.017,z,u),h+.002,mix(-3.507,3.499,v)],skin('red'),.908)
  }
}
