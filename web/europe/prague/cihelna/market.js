import {axes,local,iron,timber,ash,sill} from './skin.js'
import {courtPoint} from './court.js'

// Bricks, scene 2: shutters open at the low annex. These objects do
// not belong in the winter panorama. The display, baskets and furniture
// are constrained by the two window lines. Small products are generic.
const {W2:f,W4:g}=axes
const walnut=[.178,.057,.026],chestnut=[.385,.137,.055],wicker=[.46,.305,.155]
const red=[.549,.04,.045],white=[.874,.82,.683],coral=[.655,.266,.199]
const dark=[.028,.021,.015],green=[.026,.106,.015],jade=[.121,.229,.026]
const salmon=[.887,.209,.146],cherry=[.662,.017,.126]
const flowers=[white,red,salmon,white,cherry,[.446,.16,.525]]
const blue=[.146,.433,.575]
const standing=[
  [f,-.071,.201,.268,1.318],[f,.665,.719,.181,.748],[f,1.712,.077,.301,.951],
  [f,1.172,.975,.196,.741],[f,1.891,1.431,.334,.759],[f,2.719,1.452,.294,.691],
  [f,3.441,1.436,.271,.533],[f,4.267,1.428,.329,.711],
  [f,7.687,.121,.168,1.262],[f,10.031,.827,.262,.786],[g,.312,.197,.202,.584]
]
const awnings=[[3.852,1.019,2.554,1.344,red],[7.969,.925,2.436,1.277,white]]
function ground(a,u,d){
  const y=courtPoint(...a.plan(u,d))
  if(!Number.isFinite(y))throw Error('Market furniture off paving')
  return y
}
function pot(b,small,[a,u,d,r,h],i,y=ground(a,u,d)){
  const [x,z]=a.plan(u,d),woody=i===0||i===8
  const t=woody?.36:h*.689
  const tone=i%3===1?sill:i%3===2?chestnut:wicker
  b.lathe('solid',x,y,z,[[-.018,r*.733],[.038,r*.837],[t*.86,r],[t,r],[t,r*.821],[t-.019,0]],13,tone)
  const ring=k=>r*(.783+.227*k)
  if(!woody)for(let j=1;j<12;j++){
    const dh=j*t/12
    small.lathe('woven',x,y+dh,z,[[0,ring(j/12)],[.019,ring(j/12)+.008],[.029,ring(j/12)]],13,tone.map(x=>x*.773))
  }
  if(woody)b.post('solid',x,z,.028,y+t,y+h-.109,6,timber)
  const top=woody?h-.124:t+.085
  for(let j=0;j<15;j++){
    const dist=r*(woody?1.22:1.028)*Math.sqrt(j/15),theta=j*2.39996+i*.6
    const l=x+dist*Math.cos(theta),v=z+dist*Math.sin(theta),s=y+top-.097*j/16
    const R=r*(.324+.185*Math.sin(theta*3))
    b.lathe('solid',l,s-.1,v,[[0,.001],[.034,R],[.089,.87*R],[.142,.003]],5,j%3?green:jade)
    if(woody)continue
    for(let k=0;k<4;k++){
      const tx=l+.046*Math.cos(theta*3.+k*1.572),tz=v+.051*Math.sin(theta*3+k*1.572)
      const H=s+(k%2?.031:.071)
      const col=flowers[(i+(j+k)%3+2*Math.floor(j/11))%flowers.length]
      small.lathe('solid',tx,H,tz,[[0,.008],[.034,.043],[.056,.021],[.051,.003]],5,col)
    }
  }
}
function button(b,at,u,h,d,r,color){
  const p=(a,z)=>at(u+Math.cos(a)*r,h+Math.sin(a)*r,z)
  const n=r>.07?24:12
  const back=d-.017
  const center=at(u,h,d+.001)
  for(let j=0;j<n;j++){
    const s=Math.PI*2*j/n,t=Math.PI*2*(j+1)/n
    b.face('solid',p(s,back),p(t,back),p(t,d),p(s,d),color)
    b.face('solid',p(s,d),p(t,d),center,null,color)
  }
}
function kiosk(b,small){
  const wood=(a,c,y,z,d,q,color)=>b.prism('joinery',g,a,c,y,z,d,q,color)
  wood(.105,2.067,7.237,9.331,.022,.151,walnut)
  for(let j=0;j<16;j++){
    const u=.155+j*.12
    wood(u,u+.118,8.216,9.311,.122,.186,j%3?timber:chestnut)
  }
  wood(.464,1.731,8.156,9.247,.181,.192,[.011,.008,.006])
  for(const x of [.453,1.713]){
    wood(x-.037,x+.033,8.147,9.271,.154,.252,chestnut)
    const pivot=x<1?x-.401:x+.069
    for(let j=0;j<7;j++){
      const t=8.162+j*.158
      wood(pivot,pivot+.338,t,t+.151,.154,.206,x<1?wicker:timber)
    }
  }
  // Thin hanging sign, two strings and the heart fixed to the shutter.
  const thread=(u,v,x,y,z)=>small.line('solid',g(u,v,z),g(x,y,z),.004,4,walnut)
  thread(.903,8.974,1.064,9.241,.307)
  thread(1.214,8.974,1.064,9.241,.307)
  wood(.839,1.282,8.909,9.009,.285,.314,wicker)
  for(let i=0;i<2;i++){
    const x=.26+i*.129
    button(b,g,x,9.073,.235,.083,red)
  }
  b.face('solid',g(.174,9.075,.233),g(.465,9.075,.233),g(.321,8.919,.233),null,red)
  small.line('solid',g(.321,9.061,.239),g(.321,9.061,.243),.029,9,wicker)
  wood(.241,2.022,8.091,8.172,.093,.61,chestnut)
  wood(.381,1.738,9.241,9.312,.12,.279,timber)
  // Shading cloth above the service window and door, gathered at the corner.
  const canopy=(s,t)=>g(.168+3.48*s,9.632-.173*t-.049*Math.sin(Math.PI*s)+.019*Math.cos(19*s),.042+t*.805)
  b.grid('cloth',32,5,canopy,null,white)
  b.grid('cloth',32,1,(s,t)=>{
    const p=canopy(s,1);p[1]-=.081*t;return p
  },null,[.432,.057,.027])
  for(const u of [.322,2.044,3.443])b.line('solid',g(u,9.466,.856),g(u,9.213,.084),.013,6,iron)
  const y=ground(g,1.447,.744) + .024
  wood(.568,1.874,y+.398,y+.496,.479,1.111,chestnut)
  for(const u of [.602,1.832])for(const d of [.504,1.02])
    wood(u,u+.064,y-.027,y+.419,d,d+.064,timber)
  b.prism('cloth',g,.522,1.851,y+.347,y+.507,.482,1.15,[.441,.046,.056])
  const display=(s,t)=>g(.541+1.353*s+.012*Math.cos(63*s+4*t),
    y+.594-.123*t**5+.019*Math.sin(39*s)+.004*Math.sin(104*s),.556+t*.634)
  b.grid('cloth',48,7,display,null,white)
  for(let j=0;j<97;j++){
    const p=display(j/96,1)
    const v=p.slice()
    v[1]-=.021+.029*Math.sin(j*.93)**2;v[2]-=.014
    small.line('cloth',p,v,.006,4,j%3?white:wicker)
  }
  // Low wooden display and adjacent tilted stand. Only broad groups
  // of objects are resolved in the panorama, not individual packages.
  const box=(u,d,w,h,z)=>{
    const wood=(a,c,s,t)=>b.prism('woven',g,u+a,u+c,h,h+z,d+s,d+t,wicker)
    wood(0,.025,0,.269);wood(w-.023,w,0,.269);wood(.017,w-.014,.252,.273)
    for(let j=0;j<5;j++)b.prism('woven',g,u,u+w,h+.006+j*.019,h+.016+j*.019,d+.27,d+.281,walnut)
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const x=u+w*(i+.57)*.235
      b.prism('solid',g,x-.049,x+.037,h+z-.046,h+z+.028+.035*Math.sin(i*314+j),d+.047+.097*j,d+.132+.097*j,i%2?chestnut:cream)
    }
  }
  const cream=[.796,.676,.463]
  box(.603,.778,.543,y+.587,.113)
  box(2.168,.318,.427,ground(g,2.427,.318),.149)
  wood(1.741,2.141,y+.43,y+.493,.504,1.059,walnut)
  for(const x of [1.776,2.103])for(const d of [.544,1.017])wood(x-.019,x+.019,y-.018,y+.456,d-.019,d+.021,timber)
  const ramp=(s,t)=>g(1.766+s*.397,8.438-.768*t,.312+.755*t)
  b.grid('joinery',1,1,ramp,null,walnut)
  b.grid('cloth',14,9,(s,t)=>{
    const p=ramp(s,t)
    p[1]+=.078+.011*Math.sin(s*29.4)
    return p
  },null,white)
  for(const x of [1.767,2.155])b.line('solid',g(x,8.454,.319),g(x,y+.498,1.049),.027,5,chestnut)
  // The brown gingerbread cutout is part of the door display.
  const cocoa=[.365,.112,.057],eyes=[.117,.136,.367]
  const at=(u,v,d)=>g(2.756+u,8.79+v,d+.064)
  const spot=(u,v,d,r,t)=>button(b,at,u,v,d+.016,r,t)
  const stroke=(p,q,r=.018,c=white,z=.089)=>b.line('solid',at(...p,z),at(...q,z),r,6,c)
  spot(0,0,.015,.251,cocoa)
  spot(0,-.431,.014,.256,cocoa)
  for(const side of [-1,1]){
    spot(.079*side,.051,.045,.024,eyes)
    stroke([.137*side,-.361],[.325*side,-.283],.124,cocoa,.022)
    stroke([.091*side,-.591],[.202*side,-.886],.119,cocoa,.022)
    spot(.202*side,-.885,.018,.124,cocoa)
    spot(.069*side,-.237,.063,.069,wicker)
  }
  b.rail('solid',Array.from({length:15},(_,j)=>at((j-7)*.021,-.114+.072*((j-7)/7)**2,.046)),.011,6,white)
  for(const v of [-.34,-.444,-.548])spot(0,v,.077,.023,white)
  b.grid('cloth',23,11,(s,t)=>g(2.119+.401*s+.097*Math.sin(2.714*t),8.446-.285*t-.594*t*t,
     .134+.442*Math.sin(t*1.746)+.015*Math.cos(s*19.2)),null,white)
  for(let i=0;i<18;i++){
    const x=.313+.094*i,d=.391+.052*Math.sin(i*3.41)
    const [px,pz]=g.plan(x,d)
    small.lathe('solid',px,8.165,pz,[[0,.021],[.012,.054],[.069,.046],[.088,.004]],7,i%2?cream:chestnut)
    if(i%2===0)small.post('solid',px,pz,.019,8.246,8.263,6,white)
  }
  for(let i=0;i<5;i++){
    const u=.548+i*.181
    wood(u,u+.103,8.17,8.338,.228,.297,i%2?dark:ash)
  }
}
function parasol(b,[u,d,h,r,color]){
  const [x,z]=f.plan(u,d),y=ground(f,u,d)
  b.post('solid',x,z,.031,y-.023,y+h+.046,9,walnut)
  b.post('solid',x,z,.204,y-.015,y+.061,12,iron)
  const point=(j,t,s)=>{
    const a=j*Math.PI/4+.157,c=a+Math.PI/4
    const m=Math.cos(a)*(1-s)+Math.cos(c)*s,n=Math.sin(a)*(1-s)+Math.sin(c)*s
    return f(u+r*m*t,y+h-.35*t-.067*t*Math.sin(Math.PI*s)-.071*t*(1.-t),d+r*n*t)
  }
  for(let i=0;i<8;i++){
    b.grid('cloth',4,6,(s,t)=>point(i,t,s),null,color.map(a=>a*(i%2?.943:1)))
    b.line('solid',point(i,0,0),point(i,1,0),.014,6,walnut)
    b.line('solid',f(u,y+h-.64,d),point(i,.523,0),.012,5,iron)
  }
  b.lathe('solid',x,y+h,z,[[0,.058],[.031,.061],[.051,.001]],10,timber)
}
function seat(b,f,u,d,y,w,h,col,back=0){
  for(const a of [u-w*.5+.057,u+w*.5-.057])for(const c of [d-.161,d+.161]){
    const leg=c>d?0:back
    b.prism('solid',f,a-.021,a+.021,y-.037,y+h+leg,c-.021,c+.021,col)
  }
  for(let j=0;j<4;j++){
    const z=d-.211+j*.106
    b.prism('joinery',f,u-w/2,u+w/2,y+h-.033,y+h,z,z+.101,col)
  }
  if(back>0)for(let j=0;j<3;j++){
    const l=y+h+back-.284+j*.099
    b.prism('joinery',f,u-w/2,u+w/2,l,l+.091,d-.181,d-.146,col)
  }
}
export function stall(b,small){
  kiosk(b,small)
  for(const t of awnings)parasol(b,t)
  for(const [i,p]of standing.entries())pot(b,small,p,i)
  pot(b,small,[f,1.871,-.224,.167,.39],10,8.501)
  const y=(a,c)=>ground(f,a,c)
  seat(b,f,.158,.273,y(.158,.273),.867,.993,chestnut)
  seat(b,f,.302,.791,y(.302,.791),.32,.691,wicker)
  seat(b,f,2.928,-.079,y(2.928,-.079),3.855,.451,chestnut,.417)
  for(const a of [1.91,3.355,4.852]){
    seat(b,f,a,.621,y(a,.621),.793,.734,walnut)
  }
  seat(b,f,8.558,.253,y(8.558,.253),2.084,.869,timber)
  const rear=f.sub(10.71,7.116,1.157)
  for(const u of [1.34,2.027]){
    const [x,z]=rear.plan(u,.012)
    seat(b,rear,u,.012,courtPoint(x,z),.461,.454,blue,.443)
  }
  // The sign and the board beneath the café's upper windows changed.
  b.prism('render',f,5.607,8.547,9.944,10.319,-.429,-.407,coral)
  b.prism('render',f,3.657,4.652,8.427,9.846,-.451,-.305,[.648,.241,.209])
  for(const x of [3.946,4.341]){
    const mark=(u,y,r)=>button(b,f,u,y,-.277,r,walnut)
    mark(x,9.384,.103);mark(x,9.162,.134)
    for(const side of [-1,1]){
      mark(x+side*.082,8.981,.06)
      mark(x+side*.134,9.21,.051)
    }
    for(const y of [9.218,9.146])button(b,f,x,y,-.258,.014,white)
  }
}
export function stallShade(dot){
  for(const [a,u,d,r]of standing)dot(...a.plan(u,d),r+.097,.642)
  for(let j=0;j<10;j++)dot(...g.plan(.464+j*.179,.798),.453,.247)
  for(const [x,z] of [[2.11,.5],[3.539,.46],[4.667,.516],[8.775,.738]])dot(...f.plan(x,z),.751,.566)
}
export function stallTop(x,z,pad=0){
  if(x< -105.6||x> -90||z< -193||z> -175.36)return -Infinity
  const p=[x,0,z],[u,d]=local(f,p),[s,t]=local(g,p)
  let top=-Infinity
  if(s>-.04-pad&&s<2.617+pad&&t>-.067-pad&&t<1.25+pad)top=9.668
  if(u>-.43-pad&&u<5.232+pad&&d>-.461-pad&&d<1.077+pad||u>7.334-pad&&u<9.953+pad&&d>-.518-pad&&d<1.394+pad)top=8.19
  for(const [a,i,j,r,h]of standing){
    const m=a===f?u:s,n=a===f?d:t
    if((m-i)**2+(n-j)**2<(r+pad)**2)top=Math.max(top,ground(a,i,j)+h)
  }
  for(const [m,n,h,r]of awnings){
    const d2=(u-m)**2+(d-n)**2
    if(d2<(pad?.126+pad:r)**2)top=Math.max(top,ground(f,m,n)+h)
  }
  return top
}
