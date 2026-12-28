// Telamons below the entablature of San Raffaele. Rows are horizontal
// sections in metres, ordered by height, half-width, depth at the temple
// and depth on the facial centreline. The ends of undercuts and curls
// are interpolated. The actual chiselling is in the photographic UVs.
const profile=[
  [5.058,.217,.105,.345],[5.154,.205,.119,.359],
  [5.191,.17,.161,.395],[5.213,.145,.216,.525],
  [5.259,.157,.253,.56],[5.302,.201,.269,.552],
  [5.366,.226,.292,.578],[5.402,.231,.299,.586],
  [5.434,.235,.297,.613],[5.459,.238,.303,.632],
  [5.494,.245,.314,.613],[5.528,.251,.324,.603],
  [5.571,.254,.324,.616],[5.621,.268,.336,.628],
  [5.659,.26,.345,.641],[5.697,.264,.359,.666],
  [5.73,.267,.36,.676],[5.772,.268,.372,.654],
  [5.809,.278,.38,.644],[5.861,.294,.371,.662],
  [5.904,.319,.356,.666],[5.96,.314,.325,.612],
  [6.005,.301,.284,.56],[6.041,.248,.235,.482]
]
export function bump(x,w){return Math.exp(-x*x/(w*w))}
export const heads=[
  // observed lateral shifts and the level of each beard tip
  [-5.816,5.506,-.19,1.07,1.035,.052],
  [-2.92,5.537,-.079,1.035,.988,-.003],
  [-2.048,5.517,-.019,.986,1.013,-.009],
  [2.055,5.521,.021,1.001,1,0],
  [2.942,5.542,-.021,1.029,.941,-.01],
  [5.803,5.488,.21,1.08,1.038,.052]
]
export function portraitGrid(id,sides=36,detail=true){
  const [x,yawBase,yaw,w,scale,offset]=heads[id]
  const rows=detail?profile:profile.filter((_,j)=>j%3===0||j===profile.length-1)
  const rings=[],weights=[]
  for(const [h,r,z,t] of rows){
    const ring=[]
    for(let i=0;i<sides;i++){
      const a=2*Math.PI*(i/sides-.5)
      const u=Math.sin(a),c=Math.cos(a)
      const dx=r*u,abs=Math.abs(dx)
      const eye=bump(h-5.662,.038)*bump(abs-.112,.052)
      const cheek=bump(h-5.572,.078)*bump(abs-.136,.077)
      const bridge=bump(h-5.566,.119)*bump(dx,.038)
      const ala=bump(h-5.519,.026)*bump(abs-.043,.029)
      const curl=Math.sin(a*14+.48*id+13*h)
      const locks=(bump(h-5.878,.064)+bump(h-5.293,.101))*.012*curl
      const ridge=(.071*bridge+.039*ala-.017*eye+.034*cheek+locks)*Math.max(c,0)
      const front=(t-z)*c+ridge
      const X=dx*w,D=z+offset+front
      const xx=x+X*Math.cos(yaw)+(D-.58)*Math.sin(yaw)
      const zz=D-X*Math.sin(yaw)
      ring.push([xx,yawBase+(h-5.521)*scale,zz])
    }
    rings.push(ring)
    weights.push((h-profile[0][0])/(profile.at(-1)[0]-profile[0][0]))
  }
  return {rings,weights}
}
