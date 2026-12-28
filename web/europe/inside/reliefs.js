// Surface measurements are fractions of a particular source photograph. Rows
// follow visible silhouettes. The cross-section is an estimate in the absence
// of stereo data. Keep backs separate from photographed fronts.
export const uv=(atlas,key,u,v)=>{
  const [x,y,w,h]=atlas[key]
  return [x+w*u,y+h*v]
}
export function mantle(k,mat,atlas,key,rows,p,options={}){
  const {tint=0xfff9ed,back='stone',tone=0xbfae98,depth=.405,sides=12}=options
  const [,,w,l]=atlas[key],top=rows[0][0],bottom=rows.at(-1)[0]
  const ratio=(options.ratio??(w/l*atlas.aspect))/(bottom-top)
  for(const face of [1,-1]){
    k.grid(face>0?mat:back,sides,rows.length-1,(u,v)=>{
      const [t,a,b]=rows[Math.round((1-v)*(rows.length-1))],theta=(u-.5)*Math.PI
      const s=(a+b)/2+.5*(b-a)*Math.sin(theta)*face
      const dz=Math.cos(theta)*ratio*(b-a)*depth*(1+.037*Math.sin(theta*17+v))*face
      const point=p((s-.5)*ratio,(bottom-t)/(bottom-top),dz)
      return face>0?[...point,...uv(atlas,key,s,1-t),.61+.59*Math.cos(theta)]:[...point,u,v,.49+.28*Math.cos(theta)]
    },face>0?tint:tone)
  }
}
