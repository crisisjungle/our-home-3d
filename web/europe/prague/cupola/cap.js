// IPR 76469. Median horizontal cuts at the spaces between the flower
// openings and on the eight raised ribs. Columns are Y, radius, rib offset.
import {bay,bell,face,centre,tower,octant,compass,lerp,seq,profile,tau,
  revolve,medallion,wheel,green,seam,deep,dark,gilt,white} from './moulding.js'
const {sin,cos,abs,PI}=Math
export const SPANS=[
  [61.42,10.43,.74],[61.60,10.35,.59],[61.95,10.15,.35],[62.50,9.95,.37],
  [63,9.76,.37],[63.5,9.58,.34],[64,9.36,.32],[64.5,9.09,.33],
  [64.9,8.86,.33],[65.3,8.61,.33],[65.7,8.32,.33],[66,8.10,.31],
  [66.5,7.67,.31],[67,7.14,.33],[67.4,6.69,.32],[67.8,6.18,.32],
  [68,5.87,.35],[68.2,5.56,.35],[68.4,5.22,.33],[68.6,4.83,.33],
  [68.8,4.43,.36],[69.04,4.115,.26],[69.19,3.82,.19]
]
const lift=[[0,0],[10,0],[12,.037],[13,.10],[13.5,.15],[14,.48],[15,.74],[17,.86],[19,.95],[22.5,1]]
function radius(x,y){
  const q=profile(lift,abs(x))
  return profile(SPANS,y)+profile(SPANS,y,2)*q
}
function surface(f,x,y,d=0){
  const a=x*PI/180,r=radius(x,y)+d
  return f(r*sin(a),y,r*cos(a))
}
// The raised copper apron around the opening is not a regular circle.
// Its top and foot arch inwards, then return to a short right angle.
const skirt=[[-9.86,65.48],[-9.5,65.77],[-7.1,65.86],[-5.6,65.98],
  [-4.7,66.19],[-3.1,66.37],[0,66.49],[3.1,66.37],[4.7,66.19],[5.6,65.98],
  [7.1,65.86],[9.5,65.77],[9.86,65.48]]
const bottom=[[-9.86,62.91],[-9.5,62.77],[-7,62.64],[-6.73,62.32],[-3.8,62.30],
  [-3.28,62.42],[-2.82,62.59],[-1.8,62.70],[0,62.75],[1.8,62.70],
  [2.82,62.59],[3.28,62.42],[3.8,62.30],[6.73,62.32],[7,62.64],[9.5,62.77],[9.86,62.91]]
function shield(m,f){
  for(const curve of [skirt,bottom])
    m.copper.pipe(curve.map(([x,y])=>surface(f,x,y,.039)),.031,seam,4)
  for(const d of [-1,1]){
    const x=9.86*d
    m.copper.pipe(seq(10,t=>surface(f,x,lerp(62.91,65.48,t),.036)),.042,seam,5)
    m.copper.pipe(seq(6,t=>surface(f,x,lerp(65.51,68.93,t),.031)),.031,green,5)
  }
  m.copper.pipe(seq(14,t=>surface(f,5.15*cos(t*PI),65.86+.31*sin(t*PI),.043)),.025,seam)
}
function oculus(m,f){
  shield(m,f)
  const y=64.14,r=9.996
  // Eight lobes, returned copper hood, inner rolled bead and deep plug.
  const shell=[[.96,-1.55],[1,-.31],[1.08,-.08],[1.08,.035],[.951,.068],
    [.895,.043],[.803,-.065],[.706,-.074],[.641,-.01],[.608,.027],[.566,-.001],[.55,-.19]]
  m.copper.grid(64,shell.length-1,(u,v,i,j)=>{
    const a=u*tau
    const [ratio,front]=shell[j]
    const weight=j<7?1:j===7?.42:0
    const scallop=1+weight*(.066*cos(8*a)+.015*cos(16*a))
    const x=cos(a)*.716*ratio*scallop,h=sin(a)*.902*ratio*scallop
    return f(x,y+h,r+front-.13*h)
  },(u,v,i,j)=>[seam,seam,green,0x88aaa1,green,0x669086,0x4c736a,deep,seam,0xb7cab8,deep,0x152626][j])
  // The opaque centre is set back from the surround, including at its sill.
  wheel(m.photo,f,0,y,r-.138,.456,.564,0xc4bbac,'field')
  for(const sign of [-1,1]){
    m.copper.lathe(f,.379*sign,r-.023,[[63.22,.13],[63.31,.16],[63.48,.125],[63.58,.167]],seam,7)
  }
  m.copper.lathe(f,0,r-.159,[[64.97,.062],[65.059,.159],[65.172,.124],[65.23,.026]],green,9)
}
// Radial sheet seams follow the changing radius, including the two folded
// edges that divide the raised rib from the flat copper apron.
export function roof(m){
  for(let k=0;k<8;k++){
    const f=bay(k)
    const stripes=[-22.5,-19.5,-16.6,-14,-13.4,-9.86,-6.5,-3.22,0,3.22,6.5,9.86,13.4,14,16.6,19.5,22.5]
    for(let i=0;i<stripes.length-1;i++){
      const x=stripes[i],X=stripes[i+1]
      const rib=abs((x+X)*.5)>13.55
      const table=SPANS.map(s=>s[0])
      // Use one of the two measured longitudinal fall lines, keeping the
      // discoloured streak below the lantern rather than randomizing it.
      for(const [a,b] of [[0,13],[13,22]]){
        const worn=!rib&&b===22&&(i===5||i===10)
        const shade=rib?0xd5e7de:[0xcfe4dd,0xe2f0e5,0xdff2e8,0xd4ebe4][(i+k)%4]
        m.photo.grid(2,b-a,(u,v,l,j)=>surface(f,lerp(x,X,u),table[j+a]),shade,
          worn?'verdigris':rib?'roll':'copper',
          (u,v)=>[worn?.01+.48*u:rib?.189+.339*u:.026+.942*u,1-v])
      }
      if(abs(x)>12||abs(x)<9){
        const raised=abs(x-13.4)<.01||abs(x+13.4)<.01
        const keep=abs(x)<6.6
        for(const [a,b] of keep?[[0,2],[12,22]]:[[0,22]]){
          m.copper.pipe(seq(b-a,(u,j)=>surface(f,x,table[j+a],.018)),raised?.048:.019,raised?0x7da69c:0x64897f,4)
        }
      }
    }
    oculus(m,f)
  }
}
// Measured gilded terminations in the east view. The ray counts reproduce
// visible spokes. The edge-on thickness of the metal is estimated.
export function glory(m,isBell){
  const f=isBell?bell(0):bay(0),c=isBell?tower:centre
  const g=m.gold,h=isBell?84.775:84.592
  const iron=isBell?0x967e57:0xc49b4e
  if(isBell){
    m.copper.lathe(f,0,0,[[80.4,.39],[80.78,.285],[81.31,.221],[81.68,.395],[81.78,.354]],seam,12)
    g.lathe(f,0,0,seq(14,t=>[82.407-.65*cos(t*PI),.64*sin(t*PI)+.004]),0xc79e5a,24)
    revolve(g,f,[[82.32,.615],[82.34,.674],[82.42,.671],[82.46,.63]],0xd3ae71,24)
  }else{
    g.lathe(f,0,0,[[79.87,.42],[80.38,.54],[80.56,.66],[80.68,.61],[80.82,.43],[81.31,.315],[81.64,.422],[81.8,.251],[82.1,.254],[82.18,.17]],gilt,16)
    for(let i=0;i<12;i++){
      const p=face(c,octant+i*tau/12)
      g.lathe(p,0,.622,[[80.52,.113],[80.77,.096],[80.86,.155],[81.09,.083],[81.211,.018]],0xe8b449,7)
    }
  }
  const mark=isBell?85.949:86.049
  g.lathe(f,0,0,[[isBell?82.8:82.10,.104],[h-.55,.052],[h+.67,.032],[mark,.008]],iron,8)
  const ornament=face(c,isBell?compass+.03:octant-.125)
  const p=(x,y)=>ornament(x,h+y,0)
  if(isBell){
    medallion(g,ornament,0,h,0,.508,.558,[[.91,-.032],[1.054,.009],[.91,.048],[.91,-.032]],iron,40)
    for(let i=0;i<32;i++){
      const a=i*tau/32,r=i%4===0?.897:i%2===0?.796:.702
      g.pinch(p(.49*cos(a),.52*sin(a)),p(r*cos(a),r*sin(a)),.051,.008,iron,5)
    }
    for(const u of [-.213,.207])g.pinch(p(u,-.265),p(u,.245),.039,.033,iron)
    g.pinch(p(-.245,.021),p(.243,.021),.037,.037,iron)
    g.pinch(p(-.118,.286),p(.118,.286),.024,.024,iron)
  }else{
    const pt=i=>[.489*cos(PI*.5+tau*i/3),.489*sin(PI*.5+tau*i/3)]
    for(let i=0;i<3;i++){
      const x=pt(i),y=pt(i+1)
      g.pinch(p(...x),p(...y),.037,.037,gilt)
      for(let j=0;j<8;j++){
        const t=(j+.5)/8,a=lerp(x[0],y[0],t),b=lerp(x[1],y[1],t)
        const e=(j%2?.854:.951)/Math.hypot(a,b)+.29
        g.pinch(p(a,b),p(a*e,b*e),.021,.008,0xeac267,4)
      }
    }
    g.lathe(ornament,0,0,[[h-.144,.046],[h,.13],[h+.12,.035]],gilt,8)
  }
}
