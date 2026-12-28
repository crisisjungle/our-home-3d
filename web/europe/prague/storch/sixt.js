// Sixtův dům at Celetná 2 is the east neighbour, not another house on
// the five-property square frontage. The IPR wall has a single bend at
// the western dormer. Fill the party-wall junction at 759.45, -80.65.
import {wall,pale,slate,mortar,dye,timber} from './frame.js'
import {surfaces} from './surfaces.js'
const centres=[2.49,5.65,8.53,11.54,14.51,17.393,20.52]
const pink=[.355,.128,.094]
function entry(b,s,walk){
  const {f}=s
  const grade=u=>walk(...f.plan(u,.37))
  const lintel=f.base
  const foot=grade(f.w)-.191
  b.prism('work',f,0,f.w,foot,lintel,-.431,-.053,dye(mortar,.83))
  // Both ends are arched. The middle six openings seen in A33
  // include two short blue panels with a stone sill above the plinth.
  const bays=[[1.25,3.614],[4.556,6.602],[7.086,9.892],[10.301,11.788],
    [12.095,13.478,1],[14.146,16.124],[16.459,17.739,1],[18.587,21.486]]
  for(const [i,[l,r,high]] of bays.entries()){
    const centre=(l+r)*.5
    const base=grade(centre)
    const lo=base+(high?.638:-.11)
    const outer=i===0||i===7
    if(!i)s.patch('doors5',l,r,lo,lintel,-.012,1.07)
    else {
      b.prism('work',f,l,r,lo,lintel,-.103,-.026,high?[.037,.056,.091]:dye(timber,.525))
      if(!high){
        for(const u of [l+.062,centre,r-.062])b.prism('work',f,u-.038,u+.038,lo,lintel,-.038,.018,timber)
        for(const h of [lo+.186,lintel-.31])b.prism('work',f,l,r,h,h+.094,-.031,.023,timber)
      }else b.prism('work',f,l-.061,r+.061,lo-.114,lo,-.083,.096,dye(mortar,.82))
    }
    b.prism('work',f,l-.072,r+.072,foot,base+.029,-.12,.23,dye(slate,.864))
    for(const u of [l-.083,r+.083]){
      b.prism('work',f,u-.094,u+.094,foot,lintel,-.076,.062,mortar)
      b.prism('work',f,u-.129,u+.129,foot,base+.307,-.068,.113,dye(mortar,.671))
    }
    if(outer||i===5){
      const r0=(r-l)*.5
      for(const [k,h,w]of [[1,.109,.092],[1.127,.146,.046]]){
        const curve=Array.from({length:21},(_,j)=>{
          const a=j*Math.PI/20
          return f(centre+r0*k*Math.cos(a),lintel+r0*.934*k*Math.sin(a),h)
        })
        b.rail('work',curve,w,7,dye(mortar,k>1?.719:.913))
      }
      if(!outer)continue
      for(const u of [l-.489,r+.163]){
        s.edge(u,lintel,13.921,.318,.156)
        s.belt(u-.081,u+.383,13.572,.239,.229)
        s.orb(u+.159,13.796,.116,.425,.077,dye(slate,1.043))
      }
      const crown=Array.from({length:33},(_,j)=>{
        const t=Math.PI*j/32
        return f(centre+2.017*Math.cos(t),13.438+.347*Math.sin(t)**7,.191)
      })
      b.rail('work',crown,.098,9,dye(slate,.93))
    }
  }
  return foot
}
export function sixt(b,walk){
  const f=wall(5),s=surfaces(b,f,pink)
  const lo=entry(b,s,walk)
  s.panel(0,f.w,f.base,25.787)
  for(const u of centres){
    s.light(u,23.477,24.728,1.354)
    s.light(u,19.017,21.018,1.287)
    s.light(u,14.423,16.545,1.295)
    s.belt(u-.763,u+.805,21.729,.137,.239)
    s.rake(u-.905,21.891,u,22.188,u+.952,.193,.17)
  }
  s.belt(-.003,f.w,13.477,.279,.193)
  s.belt(-.02,f.w,18.334,.137,.122)
  s.belt(-.078,f.w+.035,25.371,.442,.318)
  s.shape([[25.707,4.967,16.572],[28.229,10.793,11.211]],-.592)
  s.rake(4.817,25.686,11.002,28.257,16.702,.351,.283)
  for(const [a,x,c]of [[2.513,4.16,5.456],[17.428,18.893,20.574]]){
    s.shape([[25.687,a-.432,c+.451],[26.331,a,c],[27.982,a,c],[28.925,x-.133,x+.133]],-.564)
    s.rake(a-.194,27.962,x,28.942,c+.185,.267,.236)
    s.light(x,26.373,27.506,.821)
  }
  for(const [u,h]of [[.623,25.615],[6.954,26.743],[15.973,26.156],[21.74,25.67]]){
    b.prism('work',f,u-.377,u+.383,h-.12,h+.196,-.612,.141,mortar)
    s.vase(u,h+.194,1.393,.281)
  }
  for(const u of [.17,21.972]){
    const [x,z]=f.plan(u,.121)
    b.post('work',x,z,.068,lo,25.716,8,slate)
    s.edge(u-.112,12.67,25.594,.314,.102)
  }
  const g=wall(0)
  b.face('work',f(f.w,lo),g(0,lo),g(0,25.831),f(f.w,25.831),mortar)
  b.face('work',f(f.w-.04,lo,-.353),f(f.w,lo),f(f.w,25.786),f(f.w-.04,25.786,-.353),pink)
}
