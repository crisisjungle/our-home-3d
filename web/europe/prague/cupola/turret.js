// North-east roof lantern. Sections are in metres above the river.
// Levels, offsets and the two arcades are measured in distant.py.
// The narrow openings really see through to the far side in plate 10.
import {face,seq,lerp,green,deep,seam,gilt,white,tau} from './moulding.js'
const {sin,cos,PI,tan}=Math
const centre=[-568.752,-177.673],a=.56*PI/180
const frame=i=>face(centre,a+i*PI/4)
const fold=tan(PI/8)
const patina=0x739482, edges=0x597568
function apron(m,p,key=null,tint=patina){
  // The r in these stations is the apothem. Offset the folds from
  // the wall face so adjacent copper bays meet at a real arris.
  for(let i=0;i<8;i++){
    const f=frame(i)
    const at=(u,v,j,b)=>{const [y,r]=p[b];return f((2*u-1)*r*fold,y,r)}
    if(key)m.photo.grid(4,p.length-1,at,tint,key,(u,v,j,b)=>[u,1-(p[b][0]-p[0][0])/(p.at(-1)[0]-p[0][0])])
    else m.copper.grid(2,p.length-1,at,tint)
  }
}
function opening(m,low,sill,crown,high,r,w,depth){
  const height=crown-sill
  const f=frame,outer=r,inner=r-depth
  const half=outer*fold,back=inner*fold
  const slope=height*.13,top=crown-slope
  const g=m.copper
  for(let i=0;i<8;i++){
    const p=f(i)
    // Spandrels follow the edge of the semicircle. The jambs
    // return to the inner octagon. No dark planes across the arch.
    const arch=t=>[w*cos(t*PI),top+slope*sin(t*PI)]
    for(const [d,u] of [[outer,half],[inner,back]]){
      const c=d===inner?deep:patina
      for(const s of [1,-1]){
        const panel=(k,t)=>p(s*lerp(w,u,k),lerp(high,low,t),d)
        if(d===outer)m.photo.grid(2,3,panel,white,'turretPier')
        else g.grid(1,2,panel,c)
      }
      g.grid(12,1,(k,t)=>{
        const [x,y]=arch(k)
        return p(x,lerp(y,high,t),d)
      },c)
      g.panel(p,0,low,sill,d,w*2,c)
    }
    for(const s of [-1,1]){
      g.quad(p(s*w,sill,outer),p(s*w,top,outer),p(s*w,top,inner),p(s*w,sill,inner),deep)
      g.pinch(p(s*w,sill,r+.017),p(s*w,top,r+.017),.021,.021,edges,5)
    }
    g.quad(p(-w,sill,inner),p(w,sill,inner),p(w,sill,outer),p(-w,sill,outer),green)
    g.grid(12,1,(u,v)=>p(...arch(u),lerp(outer,inner,v)),deep)
    g.pipe(seq(12,t=>p(...arch(t),r+.017)),.021,edges,5)
    const rib=r*fold-.043
    g.pinch(p(rib,sill-.023,r+.028),p(rib,high-.026,r+.028),depth*.18,.028,edges,6)
    g.pinch(p(rib,high-.12,r+.028),p(rib,high,r+.028),depth*.21,depth*.32,green,6)
  }
  apron(m,[[high,inner],[high,r]],null,deep)
  apron(m,[[low,inner],[low,r]],null,deep)
}
function hood(m,curve,ribs,key,bulge){
  const f=frame(0)
  // Turned profiles with folded radial joints. The daylight on the
  // flared lip is from the small tower itself, as seen from Mostecká.
  const scale=(j,u)=>curve[j][1]+bulge*sin(u*PI*ribs/2)**2
  m.photo.grid(ribs*4,curve.length-1,(u,v,i,j)=>{
    const r=scale(j,u)
    return f(sin(tau*u)*r,curve[j][0],cos(tau*u)*r)
  },0xf3ffff,key,(u,v,i,j)=>[.5+.481*sin(tau*2*u),
    1-(curve[j][0]-curve[0][0])/(curve.at(-1)[0]-curve[0][0])])
  const at=(u,j,add=.004)=>{
    const r=scale(j,u)+add
    return f(sin(tau*u)*r,curve[j][0],cos(tau*u)*r)
  }
  const lap=key==='turretBell'?[5,8,10]:[3]
  for(const j of lap)m.copper.pipe(seq(ribs*4,u=>at(u,j)),.006,0x657e71,4)
  for(let k=0;k<ribs;k++){
    const u=k/ribs
    m.copper.pipe(curve.map((p,j)=>at(u,j)),k%2?.006:.012,k%2?0x77978a:seam,5)
  }
}
function finial(m){
  const g=m.gold,p=frame(0)
  const post=(a,b,r,c,s=r)=>g.pinch(p(0,a,0),p(0,b,0),r,s,c,10)
  post(57.665,58.727,.082,gilt,.066)
  post(58.721,60.747,.032,deep,.017)
  for(const d of [-1,1])g.pinch(p(0,59.364,0),p(d*.112,59.364,0),.021,.02,deep)
  g.lathe(p,0,0,[[58.435,.062],[58.519,.17],[58.653,.225],[58.698,.248],
    [58.741,.234],[58.823,.226],[58.902,.149],[58.976,.079]],gilt,15)
  const ring=(a,r,h=0)=>p(sin(tau*a)*r,60.062+cos(tau*a)*r,h)
  g.pipe(seq(24,t=>ring(t,.282)),.018,gilt,6)
  g.pipe(seq(16,t=>ring(t,.101)),.018,gilt,5)
  for(let i=0;i<12;i++){
    const t=i/12
    g.pinch(ring(t,.052),ring(t,.302),.029,.014,gilt,5)
    g.pinch(ring(t,.264),ring(t,.365),.041,.005,gilt,5)
  }
}
export function turret(m){
  const g=m.copper
  const band=(p,x=patina)=>apron(m,p,null,x)
  const reveal=(p,key)=>apron(m,p,key,white)
  const lid=(y,r,h=0)=>band([[y,.006],[y+h,r]],deep)
  apron(m,[[43.816,1.347],[45.281,1.347],[46.153,1.361],[46.715,1.376]],'turretBody',0xe8fff5)
  reveal([[46.715,1.376],[46.781,1.416],[46.820,1.489],[46.939,1.501],[47.003,1.443],
    [47.031,1.423],[47.182,1.442],[47.267,1.531],[47.399,1.67],[47.438,1.707],[47.509,1.617],
    [47.547,1.488],[47.579,1.417]],'turretBase')
  lid(47.558,1.45,.021)
  opening(m,47.568,47.684,50.195,50.387,1.352,.356,.178)
  lid(50.449,1.358,-.063)
  reveal([[50.383,1.342],[50.478,1.417],[50.629,1.465],[50.782,1.618],[50.836,1.748],[50.896,1.749],[50.926,1.692]],'turretTop')
  hood(m,[[50.913,1.724],[50.979,1.577],[51.096,1.478],[51.256,1.404],[51.548,1.366],
    [51.736,1.279],[51.961,1.062]],16,'turretHip',.022)
  reveal([[51.898,1.065],[52.016,1.112],[52.103,1.102],[52.155,.985],[52.240,.911],
    [52.274,.809],[52.360,.841],[52.419,.799],[52.460,.747]],'turretTrim')
  lid(52.456,.754)
  opening(m,52.452,52.532,53.580,53.775,.693,.151,.108)
  lid(53.774,.703)
  reveal([[53.767,.688],[53.874,.79],[53.921,.764],[53.973,.741],[54.196,.786],[54.316,.848],
    [54.417,.957],[54.474,1.062],[54.539,1.063],[54.566,.969]],'turretUpper')
  hood(m,[[54.524,1.007],[54.599,.792],[54.732,.633],[54.830,.61],[54.996,.677],[55.093,.839],
    [55.228,.952],[55.374,.982],[55.626,.968],[55.890,.858],[56.140,.578],[56.417,.333],
    [56.649,.227],[56.848,.183],[57.151,.147],[57.268,.147]],16,'turretBell',.016)
  g.lathe(frame(0),0,0,[[57.244,.177],[57.400,.191],[57.494,.273],[57.543,.322],
    [57.603,.248],[57.702,.134],[57.726,.058]],patina,10)
  for(let i=0;i<8;i++){
    const f=frame(i),r=1.365
    const edge=y=>f(fold*r,y,r)
    g.pinch(edge(44.376),edge(46.737),.013,.013,edges,5)
    for(const y of [45.486,46.231])g.pinch(f(-fold*r,y,r),edge(y),.008,.008,patina,4)
  }
  finial(m)
}
