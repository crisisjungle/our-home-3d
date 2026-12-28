// At 38:58 and 39:03 the back of the near leaf is nearly black,
// while the far leaf presents its painted face. Their flanks remain
// independently movable solids. No face is filled from the south case.
import {black,bronze,umber} from './bench.js'
export function leaves(k){
  const w=2.933,h=6.194,y=9.614
  for(const [s,a] of [[-1,.248],[1,.116]]){
    const angle=a*s,c=Math.cos(angle),t=Math.sin(angle)
    function section(q,r,b,width,height,d,paint,material='oak'){
      // q starts at the pin and runs out to the free edge.
      const x=112-s*(3.343+c*q)+t*r,z=-(11.97+s*t*q+c*r)
      k.box(material,x,b,z,width,height,d,paint,angle)
    }
    section(w/2,-.062,y,w,h,.096,black)
    for(const e of [.045,w-.045]){
      section(e,-.049,y,.094,h,.153,umber)
      section(e<.5?.104:w-.104,.016,y+.09,.031,h-.18,.034,0x57402b)
    }
    for(const b of [y,y+h-.094]){
      section(w/2,-.054,b,w-.17,.094,.14,umber)
      section(w/2,.014,b+(b===y?.097:-.035),w-.18,.032,.027,0x664f38)
    }
    // Neutral canvas surrogate, not a reconstructed painting.
    section(w/2,-.013,y+.104,w-.202,h-.208,.026,s<0?0x372c26:0x423a32)
    for(const b of [y+.216,y+h-.213]){
      const x=112-s*3.343,z=-11.87
      k.lathe('iron',x,z,[[b-.144,.055],[b-.119,.065],[b+.134,.065],
        [b+.158,.049]],10,bronze)
      k.rib('iron',[[x,b,z],[x,b,-11.544]],.044,0x3c3023,8)
    }
  }
}
