// Empty, two-tier canopies visible on either side of V14. The east
// corner exposes two sectors, the west half-respond four. There are no
// borrowed figures from the freestanding nave capitals in these niches.
import {line,mix} from './parts.js'
import {crown} from '../stone.js'
const {PI,sin,cos}=Math
const gold=0xd5c8b5,edge=0xfff6de,leaf=0xe1d0b3,mid=0xb7a288,deep=0x958168
const shelf=[
  [17.784,.009,.46],[18.192,.186,.843],[18.256,.218,.912],
  [18.286,.238,1.33],[18.321,.224,.955],[18.349,.116,.642],
  [19.068,.114,1.19],[19.127,.155,.786],[19.171,.164,1.17],
  [19.208,.159,.747],[19.251,.13,.96],[19.781,.128,1.01],
  [19.806,.164,.781],[19.863,.218,.772],[19.897,.235,1.28],
  [20.026,.116,.997],[20.067,.067,1.13],[20.116,.072,.747],
  [20.135,.101,1.096],[20.176,.086,1.03],[20.204,.023,1.21]
]
const consoleTop=[
  [18.792,.083,.913],[18.99,.086,.84],[19.065,.127,1.02],
  [19.136,.106,.72],[19.184,.159,1.02],[19.219,.167,.87],
  [19.259,.127,.718],[19.332,.159,.91],[19.371,.161,1.19],
  [19.416,.083,.716],[20.792,.076,1.262],[20.845,.119,.821],
  [20.912,.147,1.064],[21.023,.098,.767],[21.583,.077,1.01],
  [21.611,.138,.907],[21.764,.11,1.05],[21.806,.168,.826],
  [21.886,.193,1.29],[21.944,.128,.92],[22.006,.157,.857],
  [22.216,.148,.946],[22.252,.209,1.073],[22.483,.227,.91],
  [22.643,.184,.892],[22.81,.14,1.08]
]
function capital(k,x,start,n){
  const step=PI/4
  const point=(a,h,r)=>[x+cos(a)*r,h,38.4-sin(a)*r]
  const pipe=(points,width,color=leaf,m=6)=>k.rib('baseCourse',points,width,color,m)
  // Lectern-shaped brackets on the arrises, free above the small
  // inverted pyramids. The capitals themselves are built by respond().
  for(let i=0;i<=n;i++){
    const a=start+step*i
    const [sx,,sz]=point(a,0,1.668)
    k.lathe('baseCourse',sx,sz,shelf,6,edge,-a+PI/6,true)
    const [bx,,bz]=point(a,0,1.435)
    k.lathe('baseCourse',bx,bz,consoleTop,7,leaf,-a)
    for(const j of [-1,1]){
      if(!i&&j<0||i===n&&j>0)continue
      const p=(y,r)=>point(a+j*.059,y,r)
      pipe([p(18.29,1.47),p(20.754,1.408),p(21.034,1.402)],.037,mid,5)
      pipe([p(17.864,1.615),p(18.264,1.526)],[.012,.055],edge,5)
    }
    const off=point(a,0,1.629)
    k.lathe('baseCourse',off[0],off[2],[[21.078,.06],[21.441,.051],[21.778,.091],[22.055,.043],[22.43,.084]],6,mid)
  }
  for(let i=0;i<n;i++){
    const a0=start+step*(i+.5)
    const map=(u,y,r)=>point(a0+u*step*.5,y,r)
    // Recessed backplate between the jambs. A narrow strip of the
    // shaft remains visible above the small base of the empty niche.
    k.grid('respond',8,6,(u,v)=>{
      const r=1.296+.073*(1+cos(2*PI*u))*.5
      const h=mix(18.404,22.797,v)
      return [...map(u*2-1,h,r),u*.343,h/17.55,.925-.228*v**2]
    },0xddd5c3)
    const core=map(0,0,1.384)
    k.lathe('baseCourse',core[0],core[2],consoleTop,7,edge,-a0)
    const niche=(y,h,upper)=>{
      const arch=(u,d=1.68,offset=0)=>map(u,y+offset+crown(u,.59,h),d)
      pipe(line(20,t=>arch(2*t-1,1.62,.029)),upper?.079:.072,mid)
      pipe(line(18,t=>arch(2*t-1,1.674)),upper?.047:.041,edge)
      pipe(line(16,t=>arch(2*t-1,1.685,-.083)),.026,leaf,5)
      // The photograph shows a short pendant at each cusp and a
      // trilobed piercing, with the leaf tips turned towards the arris.
      for(const dir of [-1,1]){
        const side=(u,v,d=1.627)=>map(dir*u,y+v*h,d)
        pipe([side(.848,-.055),side(.762,.099),side(.556,.197),
              side(.414,.179),side(.273,.062),side(.229,-.06)],
             [.038,.039,.056,.048,.036,.018],edge)
        pipe([side(.679,.301),side(.532,.24),side(.414,.297),side(.405,.41),side(.475,.51)],
             [.019,.039,.043,.029,.017],leaf,5)
        pipe([side(.161,.484),side(.296,.378),side(.321,.25),side(.292,.16),side(.21,.125),side(0,.061)],
             [.022,.041,.031,.037,.026,.025],edge,5)
        const pt=arch(.563*dir,1.672,.1)
        const bud=(a,b,r)=>[pt[0]-sin(a0)*a*dir+cos(a0)*r,pt[1]+b,pt[2]-cos(a0)*a*dir-sin(a0)*r]
        pipe([bud(0,.007,0),bud(.035,.065,.041),bud(.029,.121,.044),bud(-.031,.131,.021)],
             [.029,.038,.032,.015],gold,5)
      }
      pipe(line(14,t=>{
        const a=PI*2*t
        return map(.214*sin(a)*(1+.178*cos(3*a)),y+h*(.481+.201*cos(a)*(1+.178*cos(3*a))),1.597)
      }),.031,edge,5)
      const [xx,yy,zz]=arch(0,1.634)
      k.lathe('baseCourse',xx,zz,[[yy-.08,.041],[yy+.013,.058],[yy+.12,.043],[yy+.16,.109],
        [yy+.249,.078],[yy+.303,.105],[yy+.342,.042],[yy+.403,.03]],6,leaf,-a0)
      if(upper){
        // Small, square-headed finials visible beneath the spreading
        // abacus. They stop below the shaft moulding.
        for(const dir of [-1,1]){
          pipe([map(dir*.429,y+h+.184,1.559),map(dir*.501,y+h+.256,1.588),
            map(dir*.596,y+h+.24,1.611),map(dir*.63,y+h+.309,1.565)],
            [.051,.068,.051,.023],mid)
        }
      }
    }
    niche(18.374,.609,false)
    niche(20.864,1.061,true)
    // Splayed moulding between the heads and the existing capital.
    k.grid('baseCourse',6,4,(u,v)=>{
      const height=22.204+.626*v
      const alpha=u*2-1,r=1.405+.216*v+.065*Math.abs(alpha)
      return [...map(alpha,height,r),u*.311,v*.173,.61+.48*v]
    },leaf)
    pipe(line(13,t=>map(t*2-1,22.601,1.625)),.046,edge)
    pipe(line(13,t=>map(t*2-1,22.479,1.564)),.035,deep)
  }
}
export function canopies(k){
  capital(k,107.2,0,4)
  capital(k,116.8,PI/2,2)
  // Only the east return carries the pair of visible lamps in IT25-15.
  for(const a of [PI*.652,PI*.852]){
    const x=116.8+cos(a)*1.818,z=38.4-sin(a)*1.818
    k.lathe('iron',x,z,[[23.964,.077],[24.116,.082],[24.14,.124],[24.163,.121]],9,0x605244)
    k.lathe('lit',x,z,[[24.16,.104],[24.231,.139],[24.293,.094],[24.326,.01]],9,0xfff7ec)
  }
}
