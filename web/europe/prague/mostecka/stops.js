// V0, 1920 by 2888. The top centre and apparent width of each parking
// sign constrain the placement along the kerb. Foot heights are sampled
// on the same IPR mesh as the pedestrian routes. The third site also has
// a one-way sign. Values are [x, z, ground, top above ground, one-way].
export const stops=[
  [-391.691,-98.741,7.493,3.600,0],
  [-433.484,-101.107,8.584,3.415,0],
  [-436.652,-112.182,8.787,3.491,.851],
  [-464.657,-110.750,9.339,3.504,0],
]
export function parkingPostTop(x,z,ref,pad=0){
  if(ref!=='roof19'||x> -390||x< -466||z> -97||z< -114)return -Infinity
  for(const [u,v,h,y,a] of stops){
    const dx=x-u,dz=z-v
    if(pad>0){
      if(dx*dx+dz*dz<(pad+.051)**2)return h+y+a
    }else if(Math.abs(.291*dx-.957*dz)<.26&&Math.abs(.957*dx+.291*dz)<.134)return h+y+a
  }
  return -Infinity
}
