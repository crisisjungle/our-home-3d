// Survey frame. The outer face of the central west door is the origin.
// X points to the apse. Positive Z is the south side (on the right).
// IPR Praha envelope 76469 + Muchka pp. 11, 27 + Stefan's section.
// Positions below the main cornice are fitted to the two opposed photos.
export const crossing=48.5, radius=8.5
export const stations=[12.76,21.26,29.76,38.26]
export const bays=stations.slice(1).map(x=>x-radius/2)
export const plinth=2.6, capital=12.38, cornice=16.18
export const westernArch=12.76,easternArch=38.26,archHead=24
export const drumBase=26.82,drumTop=39.2,apex=57
export const period=radius/14
// First and last bays open into heavier supports at each triumphal arch.
// The paired pilasters on a diagonal are a single masonry pier.
export const piers=stations.flatMap((x,i)=>[-1,1].map(s=>({
  x,z:s*(i===0||i===3?7.05:7.69),s,i,
})))
// Bank locations follow the two transverse passages seen from the gallery.
// The wooden benches changed between Eichmann 2008 and the walking film.
export const bankOffset=-2.142
export const banks=[
  [12.74,16.36,4,3.73],
  [18.42,26.45,8,4.62],
  [29.05,34.98,6,4.62],
].map(([a,b,n,w])=>[a+bankOffset,b+bankOffset,n,w])
export function naveRadius(x){
  const u=Math.min(...bays.map(c=>Math.abs(c-x)))
  return Math.sqrt(Math.max(.001,radius*radius-u*u))
}
export function floorAt(x,z) {
  if(x<=5.83||x>=52.74)return false
  const a=Math.abs(z)
  if(x>banks[0][0]-.91&&x<banks[0][0]&&z>1.14&&z<3.84)return false
  if(x<12.76&&a>=5.34)return false
  if(x<38.95){
    if(a>7.8)return false
    for(const p of piers) {
      const dx=Math.abs(x-p.x),dz=Math.abs(z-p.z)
      if(dx+dz<2.03||dx<1.64&&a>Math.abs(p.z)-.64)return false
    }
    if(x>34.52&&z< -4.16)return false
    for(const [a0,a1,,width] of banks) {
      if(x>a0-.28&&x<a1+.28&&a>.91&&a<width+.3)return false
    }
    return true
  }
  if(x<43.25)return a<4.81
  return a<8.65&&!(x<45.15&&a>5.64)
}
