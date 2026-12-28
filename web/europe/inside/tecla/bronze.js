// Cast terminals of the front rails. The outer altar has small winged
// heads with paired scrolls under the chin, the inner altar has a
// half-figure rising out of a tapered shaft. See Veneranda Fabbrica,
// Nuovi Annali 2010, p. 200, figs 6a and 6b.
import {both,pi,mix} from './stonework.js'
const aged=0x956138,rubbed=0xc08c51,bright=0xcda36c

export function bronze(a,x,z,H,side,outer){
  const {k,point}=a
  const position=(u,y,t)=>point(x+(side?t*side:u),H(y),z+(side?-side*u:t))
  const rod=(row,w,c=aged,n=5)=>k.rib('gold',row.map(p=>position(...p)),w,c,n)
  const centre=outer?1.078:1.112
  const rh=outer?.047:.034,rw=outer?.037:.031
  // Pressed rather than painted eyes, with separate hollows for the two
  // sockets and an arris from the forehead to the tip of the nose.
  k.grid('gold',24,20,(u,v)=>{
    const phi=(u-.5)*pi,h=2*v-1,r=Math.sqrt(Math.max(0,1-h*h))
    const q=Math.sin(phi)*r
    const spot=(x,y,rx,ry)=>Math.exp(-(((Math.abs(q)-x)/rx)**2+((h-y)/ry)**2))
    const ridge=spot(.381,.172,.29,.094),orbit=spot(.371,.059,.317,.135)
    const eye=spot(.37,.03,.151,.056),cheek=spot(.47,-.183,.26,.197)
    const nose=spot(0,-.067,.143,.442)+.63*spot(0,-.26,.154,.12)
    const mouth=spot(0,-.493,.323,.049)
    const lips=spot(.091,-.434,.138,.057)+.53*spot(0,-.563,.175,.044)
    const chin=spot(0,-.756,.37,.163)
    const detail=.108*ridge-.158*orbit+.109*eye+.096*cheek+.263*nose-.095*mouth+.083*lips+.117*chin
    const t=.095+rw*(r*Math.cos(phi)+detail+.174*spot(0,-.419,.689,.4))
    const tone=.942+.112*ridge-.257*orbit+.12*cheek+.069*eye-.39*mouth+.219*nose+.097*lips
    return [...position(q*rw*(h<0?1+.181*h:1),centre+rh*h,t),u,v,tone]
  },outer?bright:rubbed)
  for(const s of both){
    // Rolled upper edges follow the head. Their return toward the neck
    // carries a raised central vein and a hollow on each side.
    const sections=outer?[
      [.987,.018,.112,.018],[1.016,.036,.101,.019],[1.051,.054,.087,.016],
      [1.107,.064,.081,.015],[1.136,.066,.086,.016],[1.146,.061,.099,.013],
      [1.128,.053,.111,.005]]:
      [[.935,.049,.08,.01],[1.017,.061,.076,.015],[1.081,.059,.081,.014],
       [1.124,.05,.084,.012],[1.144,.03,.102,.011],[1.147,.011,.105,.005]]
    k.grid('gold',8,sections.length-1,(u,v)=>{
      const [y,axis,d,w]=sections[Math.round(v*(sections.length-1))]
      const m=2*u-1,fold=Math.cos(pi*m*2)
      return [...position(s*(axis+w*m),y,d+.007*(1-m*m)+.002*fold),u,v,.78+.19*fold]
    },outer?rubbed:aged)
    for(const edge of both)rod(sections.map(([y,u,d,w])=>[s*(u+w*edge),y,d]),.0038,rubbed,4)
    // Crown and narrow scalloped band above the face.
    rod([[s*.031,centre+.009,.103],[s*.032,centre+.025,.112],
      [s*.019,centre+.038,.117],[0,centre+.033,.12]],[.004,.007,.009,.008],rubbed)
    if(outer){
      const path=[[.02,.809,.072],[.019,.866,.096],[.038,.918,.099],[.054,.953,.101],
        [.056,.989,.109],[.043,1.003,.116],[.025,.991,.119],[.02,.966,.12],
        [.032,.951,.126],[.041,.964,.127]]
      rod(path.map(([u,y,d])=>[s*u,y,d]),[.009,.014,.019,.019,.019,.013,.009,.007,.005,.004],rubbed,6)
      rod([[s*.014,.845,.101],[s*.033,.906,.11],[s*.053,.946,.119],
        [s*.057,.979,.128],[s*.049,.996,.131]],.0037,bright,4)
    }else{
      rod([[s*.016,.722,.067],[s*.039,.777,.092],[s*.042,.838,.091],
        [s*.03,.881,.099],[s*.016,.861,.109]],[.004,.012,.015,.01,.006],rubbed)
    }
    rod([[s*.023,.38,.061],[s*.029,.566,.061],[s*.017,.751,.075],
      [s*.019,.821,.094]],[.003,.004,.006,.009],aged,4)
  }
  const bust=outer?
    [[0,1.043,.097],[0,1.011,.096],[0,.932,.099],[0,.869,.099],[0,.771,.064],[0,.624,.058]]:
    [[0,1.087,.091],[0,1.056,.09],[0,1.027,.082],[0,.966,.083],[0,.897,.087],[0,.846,.083],[0,.706,.059]]
  rod(bust,outer?[.022,.026,.016,.021,.016,.01]:[.019,.02,.048,.043,.03,.043,.018],aged,9)
  if(outer)for(const y of [.738,.772,.813])rod([[-.036,y,.073],[0,y,.092],[.036,y,.073]],.0054,rubbed,5)
  // The gilded band is immediately beneath the projecting iron rail.
  k.grid('gold',12,4,(u,v)=>{
    const q=(u-.5)*pi,top=outer?1.162:1.166
    return [...position(.042*Math.sin(q),mix(centre+.037,top,v),.086+.035*Math.cos(q)),
      u,v,1+.13*Math.cos(pi*4*v)]
  },rubbed)
}
