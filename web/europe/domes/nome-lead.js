// SS Nome di Maria. The same sampled metal courses are used at distance.
// Jastrow's high view and Wilfredor's frontal photograph each show
// fourteen bands from the eave to the skirt below the lantern.
import { PI, tex } from './stonework.js'
export const nomeX=12.41,shellR=10.347
const spring=28.472,neck=38.821,theta=Math.acos(3.065/shellR)
const courses=[0,.033,.109,.186,.264,.34,.414,.492,.571,.65,.727,.809,.874,.936,1]
const sheet=tex('nomeMetallo'),lap=0x766f65
const cos=Math.cos,sin=Math.sin

// Local 12 px gutters. Inputs measure from the lower left in model space.
export const uv=([x,y,w,h],u,v)=>[(x+12+(w-24)*u)/2048,1-(y+12+(h-24)*(1-v))/1536]
export const material=(tile,coords,gain=1)=>tex('nomeMetallo',0xffffff,
  (p,i)=>uv(tile,...coords(p,i).map(v=>Math.max(0,Math.min(1,v)))),gain)

function patch(b,points,rect,u0,u1,v0,v1,shade){
  b.surface(points,sheet,[uv(rect,u0,v0),uv(rect,u1,v0),uv(rect,u1,v1),uv(rect,u0,v1)],shade)
}

// Limit the mid-profile correction to keep the springing, drum diameter,
// ring at the neck and all eight dormer axes in their measured positions.
// The double rolls have a broad foot, a sunken centre and a narrow head.
function course(i,t,u,relief=0){
  const r=shellR*cos(theta*t)-.23*4*t*(1-t)
  const half=PI/8-(1.324-.894*t+.17*4*t*(1-t))/r
  const a=i*PI/4+(1-2*u)*half
  const y=spring+(neck-spring)*sin(theta*t)/sin(theta)
  return [nomeX+(r+relief)*cos(a),y+relief*t*.33,(r+relief)*sin(a)*1.032]
}

const profile=[
  [0,0,.64],[.045,.063,.65],[.075,.091,.73],[.087,.163,.69],
  [.151,.193,.94],[.168,.277,.79],[.214,.34,1.1],[.296,.355,1.14],
  [.364,.326,1.03],[.399,.182,.68],[.418,.164,.61],[.58,.164,.69],
  [.6,.182,.76],[.636,.326,.78],[.704,.355,.99],[.786,.34,1.08],
  [.832,.277,.95],[.849,.193,.73],[.913,.163,.96],[.925,.091,.7],
  [.955,.063,.78],[1,0,.61],
]
const coarse=[[0,0,.77],[.22,.32,1],[.5,.163,.74],[.78,.32,1],[1,0,.74]]

function ribPoint(i,t,u,d){
  const p=course(i,t,0),q=course(i+1,t,1)
  const a=(i+.5)*PI/4
  // The ribs disappear into a rolled collar, below the octagonal plinth.
  const rise=d*Math.min(1,(1-t)/.102)
  const normal=rise*(1-t*.56)
  return [p[0]+(q[0]-p[0])*u+cos(a)*normal,p[1]+t*rise,p[2]+(q[2]-p[2])*u+sin(a)*normal]
}

export function leadRoof(b,far){
  const rows=far?courses.filter((_,i)=>i%2===0):courses.flatMap((t,j)=>j?[(t+courses[j-1])*.5,t]:[0])
  const width=far?4:12
  for(let i=0;i<8;i++){
    // 3 to 6 are visible on the photographs. Elsewhere use a neutral
    // adjacent sheet, with no repetition of the prominent repair above 4.
    const tile=[352*(i>=3&&i<=6?i-3:4),0,352,1024]
    // Fixed exposure of the four observed elevations. Correct the
    // residual directional bias after normalising the source photographs.
    const gain=[.49,.49,.49,.253,.295,.671,.652,.49][i]
    const trim=[1760,0,288,1024]
    for(let j=1;j<rows.length;j++){
      const t=rows[j-1],v=rows[j]
      for(let k=0;k<width;k++){
        const a=k/width,c=(k+1)/width
        patch(b,[course(i,t,a),course(i,t,c),course(i,v,c),course(i,v,a)],tile,a,c,t,v,
          gain*(k===0||k===width-1?.86:1))
      }
      let prev
      for(const [u,d,g] of far?coarse:profile){
        const lo=ribPoint(i,t,u,d),hi=ribPoint(i,v,u,d)
        if(prev)patch(b,[prev.lo,lo,hi,prev.hi],trim,1-prev.u,1-u,t,v,g*(i===3?.83:1))
        prev={lo,hi,u}
      }
    }
    if(far)continue
    b.close(()=>{
      // Rolled joints on the exposed slopes. A ridge in the middle starts
      // at the dormer hood. The two edges are shaded independently.
      for(let j=1;j<rows.length;j++){
        const t=rows[j-1],v=rows[j]
        if(t<.34)continue
        for(const s of [-1,1]){
          const at=(h,back)=>course(i,h,back?.5:.5+s*.007,back?.048:.004)
          b.surface([at(t,0),at(t,1),at(v,1),at(v,0)],s<0?0xb5b2ac:lap)
        }
      }
      for(const t of courses.slice(1,-1)){
        for(let k=0;k<width;k++){
          const a=k/width,c=(k+1)/width
          const p=u=>course(i,t-.00034,u,.022)
          const q=u=>course(i,t+.00121,u,.006)
          b.surface([p(a),p(c),q(c),q(a)],lap)
        }
        // The flashings return across both rolls and the recessed channel.
        // Keep clear of the disappearing upper ends beneath the collar.
        if(t>.86)continue
        let prev
        for(const [u,d] of profile){
          const a=ribPoint(i,t-.00074,u,d+.014),c=ribPoint(i,t+.00108,u,d+.014)
          if(prev)b.surface([prev[0],a,c,prev[1]],0x908b80)
          prev=[a,c]
        }
      }
    },1)
  }
  // Close the circular lead lip under the flat-sided masonry. The sides
  // of an inscribed octagon leave gaps even when every corner touches.
  b.lathe(nomeX,0,[[38.708,3.101],[38.782,3.226],[38.842,3.222],[38.89,3.072]],0xada698,far?16:48)
}
