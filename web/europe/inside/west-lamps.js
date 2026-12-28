import lights from './west-lamps.json' with {type:'json'}
import {crown} from './stone.js'

// SBV-349049523 at 1.08 s and Langhaus West 1 (mn77L). The row
// runs along the gallery. Only the visible apertures are triangulated.
// The housings and their short brackets are approximate.
export function westLamps(k,i,s,X){
  const {centre:[cx,y,z],count,pitch,single}=lights[i]
  function spot(x,h,r){
    const side=s*r
    const anchor=Math.max(h+.27,24+crown((x-X)/4.8,4.8,6.79)+.18)
    k.rib('iron',[[x,anchor,9.6*s],[x,h+.24,side]],.031,0x5c584f)
    k.lathe('iron',x,side,[[h+.028,.162],[h+.304,.13],[h+.332,.002]],9,0x393736)
    k.lathe('lit',x,side,[[h-.029,0,1.45],[h,.144,1.45],[h+.031,.139,1.45]],9)
  }
  for(let j=0;j<count;j++)spot(cx+pitch*(j-(count-1)*.5),y,z)
  spot(...single)
}

// Keep the falloff on the masonry tied to the source groups, including
// the gap between the isolated spot and the row. Direct illumination is
// confined to the gallery. The much broader return follows daylight.
function spill({centre:[x,y],count,pitch,single:[a,b]}){
  const extent=(count-1)*pitch*.5
  return `
    float row=max(0.,abs(p.x-${x})-${extent.toFixed(3)});
    float spot=abs(p.x-${a});
    float beam=exp(-1.72*row*row-1.43*abs(p.y-${y}-.34))+
        .52*exp(-1.7*spot*spot-1.61*abs(p.y-${b}-.22));
    outgoingLight+=vec3(.99,1.04,1.12)*beam*exp(-1.83*abs(side-9.6));
  `
}

export const westLight=`
  if(p.x<20.8){
    if(p.x<11.2){${spill(lights[0])}}
    else{${spill(lights[1])}}
    float endWall=(1.-smoothstep(2.6,5.1,p.x))*(1.-smoothstep(7.6,10.1,side))*
      smoothstep(5.,17.,p.y)*(1.-smoothstep(31.,42.,p.y));
    float balcony=exp(-.084*abs(p.y-20.8)*abs(p.y-20.8)-.18*abs(side-5.6));
    outgoingLight*=1.+vec3(.89,1.11,1.35)*endWall*(1.+1.11*balcony);
  }
  if(p.x>19.){
    float hline=abs(p.y-29.1);
    float row=(.13*exp(-.4*hline)+.9*exp(-1.5*hline))*exp(-.46*abs(side-9.6)-.9*abs(bx-3.12));
    outgoingLight+=vec3(1.,.9,.76)*row*smoothstep(19.,22.6,p.x);
  }
`
