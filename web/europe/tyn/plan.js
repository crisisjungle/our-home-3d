// Parish plan pudorys_bily.jpg (860 × 1200), east at the top. Distinct
// horizontal and vertical scales come from the IPR exterior wall cuts.
// Origin: west portal. +X towards the altar, +Z to the visitor's right.
export const along=v=>(1124-v)*.05290
export const across=u=>(u-390)*.05085
export const axes=[950,829,693,555,421,283].map(along)
export const tower=along(1088),gallery=along(950)
export const screenX=34.441
export const centrePier=109.5*.05085
export const nave=93.5*.05085,aisle=132*.05085,outside=262*.05085
export const spring=10.672,arcRise=3.848,sideSpring=10.473
export const barrel=25.957,crown=29.995
export const choir=[
  [axes[5],-nave],[along(177),-nave],[along(111),across(330)],
  [along(78),0],[along(111),across(451)],[along(177),nave],[axes[5],nave],
]
export function chapel(s){
  const p=[[axes[5],aisle],[along(218),aisle],[along(181),across(556)],
    [along(181),across(616)],[along(218),outside],[axes[5],outside]]
  return s>0?p:p.map(([x,z])=>[x,-z]).reverse()
}
// The public nave is one continuous floor. Visitors stay on the near side
// of the sanctuary grille. No access is assumed to the private sacristy,
// upper organ loft or tower stairs.
export const pewRuns=[
  [10.828,6,.884],[17.236,6,.891],[23.629,14,.731],
]
export const pewEdge=1.076,pewEnd=4.089

export function canWalk(x,z){
  const u=Math.abs(z)
  if(x<2.117||x>48.09||u>13.026)return false
  // Screened entry lobby with two narrow leaves.
  if(x<4.813){
    if(u>1.428)return false
    if(x>4.163&&(u<.557||u>1.165))return false
  }
  if(x<9.52){
    if(u>=3.813&&u<=7.801&&!(x>4.014&&x<6.083))return false
    if(u>7.801&&((x<3.287&&z>0)||x>6.527&&(u<8.905||u>11.084)))return false
    if(Math.abs(x-7.755)<.173&&u>.596&&u<4.235)return false
  }
  // Four rows of free piers before the choir, plus the tower and east responds.
  for(const p of axes){
    if(Math.hypot(x-p,u-centrePier)<1.334)return false
  }
  if(x>axes[5]-.34&&(u<7.075||u>12.406))return false
  if(x>=46.208&&(u>10.85||u<8.955))return false
  if(Math.hypot(x-46.278,z-9.869)<.631)return false
  if(x>46.66)return false
  if(Math.hypot(x-19.41,z)<.58)return false
  if(z>12.086&&x>24.913&&x<27.721)return false
  if(x>=screenX-.203&&u<4.859)return false
  for(const [a,n,step]of pewRuns){
    if(x>a-.227&&x<a+n*step+.035&&u>pewEdge-.198&&u<pewEnd+.2)return false
  }
  if(u>3.64&&u<7.82){
    for(const p of axes.slice(1)){
      if(x>p-2.061&&x<p+.678)return false
    }
  }
  if(z< -3.269&&z> -7.962&&x>25.184&&x<31.062)return false
  if(z>3.124&&z<7.607&&x>27.721&&x<32.318)return false
  if(z< -11.024&&((x>17.123&&x<21.956)||(x>38.772&&x<42.236)))return false
  if(z>11.102&&x>17.403&&x<21.697)return false
  if(x>31.721&&x<43.719&&u>11.884)return false
  return true
}
