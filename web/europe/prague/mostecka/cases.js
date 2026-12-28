import {mix} from '../vitus/mesh.js'
import {pools} from './posts.js'

// Coordinates refer to the rectified elevations in images.js, y down.
// Preserve unobstructed edges in their own photographs. Where a car,
// a visitor or a parking sign occludes the lower shop, continue the
// adjacent fabric from the SAME shop. Depths and hidden bays are estimates.
export const displays={
  house18:{w:693,h:926,top:708,draw:jeweller},
  house20:{w:604,h:949,top:782,draw:glassware},
  house22:{w:644,h:1092,top:835,draw:arches},
}

export function cases(b,{name,crown},point){
  const shop=displays[name]
  if(!shop)return
  const {w,h,top,draw}=shop
  const ordinate=y=>y*(1000+crown)/h-crown
  const at=(x,y,d)=>point(x*1000/w,ordinate(y),d)
  // The surveyed building shell stays behind all the recesses. Side
  // and top returns keep the surface closed at grazing incidence.
  function panel(x,y,r,t,d,patch=null,glow=0,shade=1){
    const [left,upper,right,lower]=patch||[x,y,r,t]
    const uv=(u,v)=>[mix(left,right,u)/w,1-mix(lower,upper,v)/h]
    const p=(u,v,a=d)=>at(mix(x,r,u),mix(t,y,v),a)
    b.grid(name,Math.ceil((r-x)/61),1,panelPoint,uv,
      (u,v,a)=>[shade*(1-.135*Math.max(0,(mix(t,y,v)-h+40)/40)),glow,.459+.73*pools(a[0],a[2])])
    function panelPoint(u,v){return p(u,v)}
    for(const e of [0,1]){
      b.grid(name,1,1,(u,v)=>p(e,v,mix(-.019,d,u)),(_,v)=>uv(e,v),[shade*.58,0,.51])
      b.grid(name,1,1,(u,v)=>p(u,e,mix(-.019,d,v)),u=>uv(u,e),[shade*(e?.88:.56),0,.48])
    }
  }
  draw(panel,h)
  return ordinate(top)
}

// 46/18. The window to the left of the door retains three illuminated
// displays. The low shelf behind the parked estate car is visible at
// the left edge only. The hooded figure at right overlaps the sill.
function jeweller(p,h){
  const base=h+18
  p(0,708,418,785,.112)
  p(482,708,693,785,.112)
  // Continue the metal blind, textile and fascia behind the blue sign.
  p(418,708,482,785,.118,[485,708,548,785])
  p(0,719,418,731,.155)
  p(418,719,693,731,.155,[140,719,295,731])
  p(9,739,298,755,.203)
  p(418,733,693,752,.203,[484,733,690,752])
  p(296,744,418,785,.161,null,.44)
  p(0,783,17,base,.154,[1,783,15,920])
  p(17,785,62,894,.067,null,.73)
  p(77,785,135,894,.062,[77,785,129,886],.84)
  p(144,785,182,841,.062,[144,785,182,841],.83)
  p(144,841,182,894,.064,[79,853,126,909],.68)
  p(199,785,281,842,.063,[199,785,281,842],.79)
  p(199,842,281,894,.061,[78,856,127,903],.69)
  for(const [a,r] of [[62,77],[135,144],[182,199],[281,295]]){
    p(a,785,r,896,.143,[a+1,785,r-1,845])
    p(a+3,785,r-3,897,.161,[65,820,72,909])
  }
  const oak=[575,889,610,919]
  for(const [l,r] of [[17,138],[138,295]]){
    p(l,894,r,base,.139,oak,0,.75)
    p(l,890,r,896,.171,[566,878,608,884])
    for(const x of [l+3,r-6])p(x,896,x+3,base,.155,[564,886,567,918],0,.55)
    p(l+6,901,r-6,903,.148,[574,889,605,891])
  }
  p(17,785,295,794,.165)
  p(295,785,356,base,.038,[295,785,356,924],.027)
  p(356,785,415,850,.038)
  p(356,850,415,base,.039,[326,851,353,924],.01)
  p(292,784,298,base,.142,[286,785,292,844])
  p(410,784,420,base,.151,[556,791,563,916])
  p(419,785,443,840,.068,[419,793,442,840],.32)
  p(454,785,490,840,.068,[455,793,489,840],.32)
  p(443,785,454,840,.073,[455,793,466,840],.35)
  p(419,840,490,883,.07,[454,839,483,880],.28)
  p(419,883,490,base,.138,oak)
  p(417,881,491,886,.19,[566,878,611,883])
  p(490,785,557,base,.04,[490,785,557,925],.21)
  for(const x of [488,550,680])p(x,784,x+13,base,.151,[547,790,556,922])
  p(563,785,680,831,.053,null,.34)
  p(563,831,617,873,.054,null,.44)
  p(617,831,680,873,.054,[609,831,565,873],.44)
  p(563,873,680,base,.132,[563,873,614,924])
  p(562,875,681,881,.193,[565,875,613,881])
  p(620,882,627,base,.159,[566,884,572,923])
  p(417,782,693,789,.162,[479,782,691,789])
}

// 45/20. Menu, louvres and the hanging glassware are legible above
// the obstruction. Use the dark right display to continue its mate.
function glassware(p,h){
  const base=h+19
  p(0,782,28,base,.115,[0,782,28,944])
  p(28,782,147,808,.162)
  p(31,808,114,base,.053,[31,808,114,943],.82)
  p(28,806,36,base,.136,[29,806,36,922])
  p(109,806,118,base,.14,[109,808,116,904])
  p(118,808,183,base,.113,[118,808,183,943])
  p(147,782,341,800,.119)
  p(147,800,183,808,.116)
  p(183,800,233,base,.035,[183,800,233,947],.31)
  p(233,800,285,901,.036,null,.26)
  p(233,901,285,base,.037,[188,881,220,938],.15,.78)
  p(231,805,237,base,.103,[231,811,237,901])
  p(285,800,341,864,.122)
  p(285,864,341,base,.122,[301,801,333,826],0,.71)
  p(285,910,341,base,.129,[188,925,224,947],0,.82)
  p(284,908,341,913,.144,[186,914,226,918])
  p(232,902,281,907,.117,[190,925,215,929],0,.53)
  for(const l of [237,276])p(l,907,l+4,base,.084,[215,920,222,935])
  p(288,832,331,907,.161,null,.24)
  p(341,782,569,806,.144)
  p(341,806,422,865,.071,null,.42)
  p(341,865,422,base,.071,[555,858,491,948],.34)
  p(422,806,490,base,.033,[422,806,490,946],.22)
  p(490,806,569,base,.056,[490,806,569,947],.48)
  for(const a of [340,414,480,555]){
    p(a,805,a+14,base,.123,[550,806,562,944])
    p(a+4,805,a+9,base,.151,[556,806,561,944])
  }
  p(340,845,424,851,.129,[492,846,549,852])
  p(569,782,604,base,.116,[569,782,604,944])
}

// 44/22. Keep the two semicircular heads and their original lettering.
// Only the lower portions of the entrances and the central pier need
// replacement. The upper arch shadow and the jamb share a spring line.
function arches(p,h){
  const base=h+19
  p(0,835,224,961,.112)
  p(276,835,644,961,.112)
  p(224,835,276,881,.114,[82,835,30,881])
  p(224,881,248,953,.114,[86,881,62,953])
  p(224,953,248,961,.115,[86,953,62,961])
  p(248,881,276,901,.114,[56,867,33,885])
  p(248,901,276,961,.116,[469,907,497,967],0,.84)
  p(0,961,70,base,.115,[0,961,70,1092])
  p(70,961,241,982,.061,[72,956,218,981])
  p(70,982,168,base,.049,[70,982,168,1090],.105)
  p(168,982,241,base,.051,[105,998,172,1091],.078)
  p(241,961,279,base,.118,[451,954,490,1092])
  p(276,961,340,base,.14,[276,961,340,1091])
  p(340,961,385,base,.119,[340,961,385,1091])
  p(385,961,459,base,.038,[385,961,459,1090],.1)
  p(459,961,539,base,.117,[459,961,539,1092])
  p(539,961,609,1015,.042,null,.91)
  p(539,1015,609,1061,.042,[541,970,604,1013],.88)
  p(538,1012,610,1018,.124,[541,1011,604,1016])
  p(538,1061,610,base,.118,[413,1065,448,1086])
  p(609,961,644,base,.111,[609,961,644,1009])
  p(603,961,611,base,.143,[603,961,611,1004])
  p(6,892,62,base,.217,[7,892,62,1091])
  p(279,892,331,base,.205,[279,892,331,1091])
  p(504,899,572,949,.221)
}
