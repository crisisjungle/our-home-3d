// Frontal registration of the segmental pediment in Wilfredor's d2_3.
// Its edge is nearly a circular segment. The shadow across the tympanum
// in the street view m6_1 is cast by the cornice and the central projection.
import { tex } from './stonework.js'

const ivory=0xe6dcc8,travertine=0xcfc3ab,aged=0x948774
const spring=12.641,rise=2.897,half=5.23
const radius=(half*half+rise*rise)/(2*rise),centre=spring+rise-radius
const crown=tex('nomeTympanum',0xfff7ec,([,y,z])=>[
  (308+59.08*z)/632,(26+59.08*(y-spring))/215],1.375)

export function nomePediment(b){
  const rows=56
  const at=(x,r,t)=>{
    const angle=(2*t-1)*Math.acos((spring-centre)/r)
    return [x,centre+r*Math.cos(angle),r*Math.sin(angle)]
  }
  const profile=[
    [-.696,radius-.821,travertine],[-.808,radius-.821,aged],
    [-.808,radius-.744,crown],[-.842,radius-.726,ivory],
    [-.842,radius-.564,crown],[-.954,radius-.546,aged],
    [-.954,radius-.461,travertine],[-1.028,radius-.43,ivory],
    [-1.028,radius-.256,crown],[-1.077,radius-.221,travertine],
    [-1.145,radius-.205,ivory],[-1.145,radius-.134,crown],
    [-1.194,radius-.121,aged],[-1.194,radius-.028,travertine],
    [-1.129,radius,aged],[-.035,radius,travertine]]
  for(let i=0;i<rows;i++){
    const a=i/rows,c=(i+1)/rows
    const P=at(-.696,radius-.821,a),Q=at(-.696,radius-.821,c)
    const down=([x,,z])=>[x,spring-.047,z]
    b.surface([down(P),down(Q),Q,P],crown)
    for(let j=1;j<profile.length;j++){
      const [x,r,m]=profile[j],[u,s]=profile[j-1]
      b.surface([at(u,s,a),at(u,s,c),at(x,r,c),at(x,r,a)],m)
    }
  }
  // The lower edges of the two projections shadow the cornice underneath.
  b.box(-.683,12.573,0,1.204,.103,10.679,travertine)
  b.box(-.742,12.48,0,1.087,.092,10.707,aged)
  b.box(-.733,12.424,0,1.141,.067,10.872,ivory)
  for(let i=-2;i<=2;i++){
    const m=tex('nomeDents',0xfff9f3,null,1.381)
    b.wall(-.846,11.953,i*2.655,2.656,.443,m)
  }
  b.close(()=>{
    const n=65,r=radius-.655
    const angle=Math.acos((spring-centre)/r)
    for(let i=0;i<n;i++){
      const a=(2*i+1-n)*angle/n
      const z=r*Math.sin(a),y=centre+r*Math.cos(a)
      const s=Math.sin(a)*.074,t=Math.cos(a)*.074
      b.beam([-.941,y-t,z-s],[-.941,y+t,z+s],.108,ivory,.135)
    }
  },2)
}
