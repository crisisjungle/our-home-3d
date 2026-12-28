// Obelisco Agonale. Wilson records 4 ft 5 in at the foot, Roma Capitale
// 16.53 m to the tip of the granite. Keep the existing OSM centre and datum.
// The taper, apex, plinth and bronze are photo estimates, not a stone survey.
import { PI, tex } from './stonework.js'

const foot=12.02,apex=foot+16.53,shoulder=apex-.82
const lower=1.3462/2,upper=.844/2
const granite=0xad948b,lip=0xbda99d,recess=0x846e66
const bronze=0x52605a,edge=0x74817a

// 12 px gutters in navona_granite.py. Carving.around runs W, N, E, S.
// Each face has its own cartouches AND Latin tablet, including missing text.
function uv(i,u,v,tablet=false){
  const x=tablet?384*(i%2)+360*u:192*i+168*u
  const y=tablet?1664+320*Math.floor(i/2)+296*(1-v):1640*(1-v)
  return [(12+x)/768,1-(12+y)/2304]
}

function pedestal(b,far){
  // Golik and MumblerJamie, from the tiara upwards. Keep the undercuts
  // below the slab and under the lip of the splayed upper plinth.
  const profile=(p,m)=>b.lathe(0,0,p.map(([h,w,f])=>[h,w/Math.SQRT2,f]),m,4)
  const bottom=[[6.03,2.56],[6.67,2.56],[6.72,2.47],[6.78,2.47],
    [6.84,2.28],[6.92,2.23],[6.94,2.04],[7.99,2.04]]
  const top=[[9.61,1.99],[10.49,1.99],[10.51,2.04],[10.56,2.05,recess],
    [10.57,2.19,recess],[10.65,2.25],[10.68,2.25],[10.69,2.35,recess],
    [10.82,2.41],[10.84,2.53,recess],[10.91,2.53,lip],
    [10.91,1.98],[11.04,1.96,lip],[11.07,1.84],[11.10,1.72],
    [11.17,1.63],[11.27,1.57],[11.42,1.53],[11.82,1.50],[11.88,1.49],
    [11.89,1.38],[foot,1.38]]
  profile(far?[bottom[0],bottom[1],bottom[6],bottom.at(-1)]:bottom,granite)
  profile(far?[top[0],top[1],top[8],top[10],top[11],top[12],top[16],top.at(-1)]:top,granite)
  // Return over the exposed ledges only. The interior sits on the smaller
  // central block. Do not overlap coplanar caps on that same block.
  const w=1.155
  b.around(0,0,0,4,i=>{
    for(const [y,r] of [[7.99,1.02],[9.61,.995]]){
      b.surface([[-r,y,-r],[-w,y,-w],[-w,y,w],[-r,y,r]],y<8?recess:lip)
    }
    const m=tex('obelisco',0xffffff,([,,z],j)=>uv(i,(z+w)/(2*w),j<2?0:1,true))
    b.wall(-w,7.99,0,2*w,1.62,m)
  })
}

function mount(b,far){
  // Four pointed corner leaves descend on the granite. The stem passes
  // through the returned tips of the scrolls up to the bird's feet.
  b.lathe(0,0,[[28.38,.157],[28.51,.179],[28.62,.13],[28.82,.069],
    [28.89,.081],[28.93,.061],[29.1,.047],[29.17,.078]],bronze,far?6:12)
  if(far)return
  b.around(0,0,0,4,()=>{
    const pts=[[28.06,.363,.022],[28.19,.297,.042],[28.34,.226,.061],
      [28.43,.191,.071],[28.49,.197,.081],[28.56,.184,.071],
      [28.68,.127,.051],[28.83,.085,.025],[28.88,.075,.016]]
    const p=(j,s)=>{
      const [y,r,w]=pts[j]
      return [-r+(s===0?-.028:0),y,s*w]
    }
    for(let j=1;j<pts.length;j++)for(const s of [-1,1]){
      b.surface([p(j-1,0),p(j-1,s),p(j,s),p(j,0)],s<0?edge:bronze)
    }
    b.bead(-.374,28.06,0,.027,edge,6,.018)
    b.ring(-.133,28.873,0,.049,.055,.022,.024,edge,9,-.48*PI,1.12*PI)
    b.beam([-.117,28.875,0],[-.054,28.927,0],.034,bronze)
  },PI/4)
}

function dove(b,far){
  // The head and folded tail appear on opposite sides in the axial
  // photographs. Olive twig points to the left in the east and south views.
  b.frame(0,0,-.77,()=>{
    const n=far?6:10
    b.lathe(0,0,[[29.12,.041],[29.16,.123,bronze,.083],[29.235,.167,bronze,.102],
      [29.31,.146,bronze,.093],[29.365,.087,edge,.053]],bronze,n)
    b.beam([-.06,29.28,0],[-.134,29.415,0],.128,bronze,.118)
    b.bead(-.134,29.432,0,.078,edge,n,.073)
    b.beam([-.179,29.45,0],[-.251,29.422,0],.039,bronze,.034)
    for(const s of [-1,1]){
      b.surface([[.071,29.228,0],[.331,29.12,.069*s],[.302,29.205,.098*s],[.083,29.305,.071*s]],bronze)
      if(far)continue
      const outline=[[-.121,29.271,.056],[.007,29.36,.068],[.281,29.257,.115],
        [.185,29.206,.113],[.064,29.184,.096],[-.105,29.214,.08]]
      outline.forEach(([x,y,z],j)=>{
        const [u,v,w]=outline[(j+1)%outline.length]
        b.surface([[x,y,s*z],[u,v,s*w],[.045,29.269,.133*s]],j<2?edge:bronze)
      })
    }
    const stem=[[-.354,29.253,-.042],[-.237,29.425,0],[-.016,29.667,.018],[.277,29.914,-.014],[.556,30.065,.028]]
    for(let i=1;i<stem.length;i++)b.beam(stem[i-1],stem[i],.023,bronze,.02)
    if(far)return
    for(const [i,t,dx,dy,z] of [[2,.52,.09,.208,.045],[2,.62,.232,.049,-.077],
      [3,.18,.107,.218,.093],[3,.43,.191,.008,.115],[3,.83,.089,.178,.028],
      [3,.87,.222,.045,-.082],[4,.4,.136,.151,-.068],[4,.65,.197,.087,.09]]){
      const q=stem[i-1].map((v,j)=>v+(stem[i][j]-v)*t)
      const [x,y]=q
      const tip=[x+dx,y+dy,z]
      const mid=[x+.5*dx,y+.5*dy,z*.36]
      for(const s of [-1,1]){
        const a=[mid[0]-.145*dy*s,mid[1]+.145*dx*s,mid[2]+.016*s-.019]
        b.surface([q,mid,a],bronze)
        b.surface([tip,a,mid],edge)
      }
    }
  })
}

export function obelisk(b,far){
  pedestal(b,far)
  const n=far?4:24
  b.around(0,0,0,4,i=>{
    const row=(t,s)=>{
      const r=lower+(upper-lower)*t
      return [-r,foot+(shoulder-foot)*t,s*r]
    }
    const m=tex('obelisco')
    for(let j=0;j<n;j++){
      const a=j/n,c=(j+1)/n
      b.surface([row(a,-1),row(a,1),row(c,1),row(c,-1)],m,
        [uv(i,0,a),uv(i,1,a),uv(i,1,c),uv(i,0,c)])
    }
    b.surface([row(1,-1),row(1,1),[0,apex,0]],granite)
  })
  mount(b,far)
  dove(b,far)
}
