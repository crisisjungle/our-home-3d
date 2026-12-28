// In local metres, +X runs from the square towards the courtyard. Each
// roof plane is y = ax + bz + c. IPR 2023, independent of the old LoD2.
import {tex} from '../../domes/stonework.js'
const W=[2.00590,.001,24.0338], E=[-2.04550,-.0228,52.6654]
const N=[.1644,3.1276,23.7296], S=[.1091,-3.6909,66.7079]
const planes=[W,E,N,S]
const top=[7.0422,38.164,4.2450], tail=[7.0205,38.124,7.9520]
const a=[1.5206,27.085,.9929], b=[1.5157,27.085,10.7801]
const c=[12.5011,27.085,.4157],d=[12.3820,27.085,11.1013]
const grey=0x484948, lead=0x788482, flash=0x8e9486, verdigris=0x779489
const pair=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t)
const altitude=([a,b,c],x,z)=>a*x+b*z+c
// Positions from bell-louvres.py. For the west face the top and sill
// are slightly offset. The other sides retain their IPR dimensions.
function lightWell(B,x,z){
  const [a,b,c]=W,n=Math.hypot(a,b),nx=-a/n,nz=-b/n
  const at=(u,v,out=.28213-.14509*v)=>[
    x+nz*u+nx*out,altitude(W,x,z)+v,z-nx*u+nz*out]
  const base=(u,v)=>at(u,v,-v/n)
  const half=.37029,H=.27048,w=.245035,h=.09520,m=.02551
  const spot=([u,v],recess=0)=>at(u,v,.28213-.14509*v-recess)
  const panel=(a,b,h,k)=>[[a,h],[b,h],[b,k],[a,k]]
  const outer=panel(-half,half,-H,H),inner=panel(-w,w,m-h,m+h)
  const offset=z<4.9?[563,408,109,98]:[562,280,112,108]
  const metal=tex('bellDetail')
  function uv([u,v]){
    // The four source corners in the rectified 50 mm photograph.
    const small=Math.abs(u)<.3,top=v>0,right=u>0
    let px,py
    if(z<4.9){
      px=small?(top?(right?444:398):(right?446:402)):(top?(right?453:382):(right?461:388))
      py=small?(top?713:728):(top?693:751)
      return [(offset[0]+offset[2]*(px-370)/95)/1024,1-(offset[1]+offset[3]*(py-687)/72)/1024]
    }
    px=small?(top?(right?847:802):(right?850:805)):(top?(right?857:785):(right?864:792))
    py=small?(top?718:733):(top?698:757)
    return [(offset[0]+offset[2]*(px-782)/86)/1024,1-(offset[1]+offset[3]*(py-693)/67)/1024]
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const face=[outer[i],outer[j],inner[j],inner[i]]
    B.surface(face.map(p=>spot(p)),metal,face.map(uv))
    B.surface([spot(inner[i]),spot(inner[j]),spot(inner[j],.062),spot(inner[i],.062)],i===0?0x999789:grey)
  }
  B.surface(inner.map(p=>spot(p,.046)),0x322e2a)
  for(const s of [-1,1]){
    const u=s*half
    B.surface([spot([u,-H]),spot([u,H]),base(u,H+.074),base(u,-H-.07)],0x57737b)
    B.surface([spot([-half,s*H]),spot([half,s*H]),base(half,s*(H+.074)),base(-half,s*(H+.074))],s>0?0x47504f:grey)
    B.close(()=>{
      B.beam(spot([u,H]),base(u,H+.074),.033,0x7e9b9b,.036)
      B.beam(spot([u,-H]),base(u,-H-.07),.034,lead,.035)
      B.beam(spot([u,H]),spot([u,-H]),.028,0x647781,.037)
      const p=spot([-(half+.034),s*H],-.012),q=spot([half+.034,s*H],-.012)
      B.beam(p,q,.039,0x9eb8ad,.052)
      B.beam(pair(p,q,.015),pair(p,q,.057),.043,0xc5cba8,.064)
      B.beam(pair(p,q,.943),pair(p,q,.985),.043,0xc5cba8,.064)
    })
  }
}
function skylight(B,view,x,z,w=.784,h=.566,porch=.29){
  const face=planes[view],size=Math.hypot(...face.slice(0,2))
  const nx=-face[0]/size,nz=-face[1]/size
  const back=(u,v)=>[x-nz*u-nx*v/size,altitude(face,x,z)+v,z+nx*u-nz*v/size]
  const front=(u,v,r=0)=>[x-nz*u+nx*(porch+r),altitude(face,x,z)+v,z+nx*u+nz*(porch+r)]
  const R=w/2,T=h/2,l=R-.085,t=T-.073
  // Small upstands interrupt the diagonal slate. The three longer eastern
  // openings and the two pairs on the hips are from the overhead survey.
  for(const side of [-1,1]){
    B.surface([front(R*side,-T),front(R*side,T),back(R*side,T+.063),back(R*side,-T-.068)],lead)
    B.surface([front(R*side,-T),front(l*side,-t),front(l*side,t),front(R*side,T)],flash)
    B.surface([front(-R,T*side),front(-l,t*side),front(l,t*side),front(R,T*side)],side<0?lead:flash)
    B.surface([front(l*side,-t),back(l*side,-t),back(l*side,t),front(l*side,t)],grey)
    B.beam(front(-R-.043,T*side,.021),front(R+.043,T*side,.021),.052,verdigris,.046)
  }
  const q=R+.05
  B.surface([front(-q,T+.034,.05),front(q,T+.034,.05),back(q,T+.12),back(-q,T+.12)],0x525f61)
  B.surface([front(-q,-T-.012,.017),back(-q,-T-.103),back(q,-T-.103),front(q,-T-.012,.017)],lead)
  B.surface([front(-l,-t,-.025),front(l,-t,-.025),front(l,t,-.025),front(-l,t,-.025)],0x171e22)
  B.close(()=>{
    B.beam(front(-l,-t,.005),front(l,-t,.005),.042,0xa6b6a7,.032)
    B.beam(front(-l,-t,-.013),front(-l,t,-.013),.033,0x393c39,.034)
    B.beam(front(l,-t,-.013),front(l,t,-.013),.033,0x393c39,.034)
  })
}
export function roof(B){
  const uv=(i,[x,y,z])=>{
    // Correct for slope. A repeat measured on the 50 mm west plate is
    // 16 cm across and 14 cm in elevation (15.6 cm along the pitch).
    const u=[z,12-z,14-x,x][i]
    const k=Math.hypot(...planes[i].slice(0,2))
    return [(.20+u)/12.5,1-(39-y)/13.9*Math.sqrt((1+1/(k*k))/(1+1/(W[0]*W[0])))]
  }
  for(const [i,verts] of [[a,b,tail,top],[d,c,top,tail],[c,a,top],[b,d,tail]].entries()){
    B.surface(verts,tex('bellSlates',0xf3f4f6),verts.map(p=>uv(i,p)))
  }
  for(const [p,q] of [[a,top],[b,tail],[c,top],[d,tail]]){
    B.beam(p,q,.096,0x565959,.082)
    B.close(()=>{
      for(let j=1;j<65;j++)B.beam(pair(p,q,(j-.18)/65),pair(p,q,j/65),.11,0x797875,.094)
    })
  }
  B.beam(top,tail,.184,lead,.107)
  for(const p of [pair(top,tail,.081),pair(top,tail,.917)]){
    const [x,y,z]=p
    B.lathe(x,z,[[y,.121],[y+.098,.123],[y+.116,.049],[y+.175,.047],[y+.23,.012],[y+1.344,.008]],0x373b3e,9)
    B.ring(x,y+.142,z,.086,.073,.012,.033,grey,12)
  }
  for(const [x,z] of [[3.81843,4.11774],[5.272,6.23450],[3.79158,8.1382]])lightWell(B,x,z)
  for(const [x,z] of [[10.56,3.98],[9.17,6.0],[10.54,7.99]])skylight(B,1,x,z)
  for(const [x,z] of [[12.11,3.69],[12.13,6.12],[12.10,8.54]])skylight(B,1,x,z,1.265,.791,.274)
  for(const x of [4.02,6.14]){
    skylight(B,2,x,1.437,1.057,.662,.244)
    skylight(B,3,x,10.28,1.082,.705,.239)
  }
  for(const [p,q] of [[a,b],[b,d],[d,c],[c,a]])B.beam(p,q,.079,lead,.13)
  B.surface([[0,27.053,0],[0,27.053,12.04],[13.39,27.053,12.56],[14.014,27.053,-.25]],0x676868)
  // The roof of the rear staircase is still the municipal mesh; the
  // rising small gable stops just short of the new slate plane.
  B.surface([[7.99,28.47,.61],[10.082,30.58,1.482],[12.093,28.67,.602],
    [12.098,27.02,.605],[7.997,27.02,.604]],0x807b69)
  B.surface([[7.99,28.47,.61],[10.082,30.58,1.482],[10.082,30.42,2.13],[7.995,28.39,1.22]],0x505453)
  B.surface([[12.093,28.67,.602],[10.082,30.58,1.482],[10.082,30.42,2.13],[12.089,28.46,1.38]],0x525559)
}
