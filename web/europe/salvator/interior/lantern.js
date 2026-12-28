// Interior of the octagonal lantern. Wall coordinates are tangent u,
// elevation y and projection d (positive towards the crossing centre).
// See drum.py for the references to the two sill positions and grilles.
import {P,M,pi,E,sides,mix,colour as C} from './kit.js'

const radius=5.063, corner=pi/8, slope=Math.tan(corner)
const r=1.236,crown=25.332,spring=crown-r
const sill=21.292, back=-.287
const iron=0x625f59, dark=0x635446
const span=d=>(radius-d)*slope

// The radial faces meet at the mitres, including the underside of the
// projecting cornice. Each horizontal section shares its corner radius.
function profile(k,f,rows){
  for(let i=1;i<rows.length;i++){
    const [a,b]=rows[i-1],[y,d,tint=C.ivory]=rows[i]
    k.sheet(6,1,(u,v)=>{
      const depth=mix(b,d,v)
      return [...f.pt((2*u-1)*span(depth),mix(a,y,v),depth),u,v]
    },tint)
  }
}

function clerestory(k,f){
  const {wall,pt,curve}=f
  // The opening is cut out of the drum. Only the returns and the actual
  // panes span the wall thickness. In the old version a wall crossed it.
  const entry=.076, top=26.314, half=span(0)
  for(const side of sides){
    wall(side*(half+r)*.5,sill,-.17,half-r+.011,top-sill,.34,C.ivory)
    k.sheet(4,7,(u,v)=>[...pt(side*r,mix(sill,spring,v),mix(back,entry,u)),u,v],C.ivory)
    wall(side*(r+.075),sill,.049,.145,spring-sill,.107,C.lime)
    wall(side*(r+.193),sill,.027,.068,spring-sill,.064,C.cream)
    wall(side*(r+.232),sill+.017,.043,.026,spring-sill-.017,.09,C.ivory)
    wall(side*(r+.05),spring-.067,.036,.255,.093,.164,C.cream)
    wall(side*(r-.018),sill,back+.018,.044,spring-sill,.042,iron)
  }
  const arc=(q,dr=0)=>[-(r+dr)*Math.cos(pi*q),spring+(r+dr)*Math.sin(pi*q)]
  k.sheet(32,4,(u,v)=>{
    const [x,y]=arc(u)
    return [...pt(x,mix(y,top,v),0),u,v]
  },C.ivory)
  k.sheet(32,4,(u,v)=>[...pt(...arc(u),mix(back,entry,v)),u,v],C.ivory)
  for(const [dr,d,size,colour]of [[.047,.079,.046,C.lime],[.119,.03,.052,C.ivory],
    [.207,.069,.034,C.cream],[-.017,back+.016,.022,iron]]){
    curve(32,q=>[...arc(q,dr),d],size,colour)
  }
  // in34L has two vertical mullions under the crown, not the three
  // superimposed on the old photograph. The small lead lines inside one
  // light come from in44L. Crop *inside* its heavier painted divisions.
  for(let j=0;j<3;j++){
    k.patch('drumGlass',10,6,(u,v)=>{
      const x=((j+u)*2/3-1)*r
      const y=spring+Math.sqrt(Math.max(0,r*r-x*x))
      return [...pt(x,mix(sill,y,v),back),.416+.326*u,.321+.382*v]
    },0xffffff,true)
  }
  const pitch=(spring-sill)/3
  for(const s of sides){
    const x=s*r/3
    wall(x,sill,back+.039,.032,spring+Math.sqrt(r*r-x*x)-sill,.039,iron)
  }
  for(let j=1;j<=3;j++){
    wall(0,sill+pitch*j-.018,back+.062,2*r,.036,.038,iron)
  }
  // Exit pupil just inside the reveal. The same opening is used by the
  // indirect light bake even though the frame lies behind the plaster.
  k.emitter(f,0,(sill+crown)*.5,.019,(2*r*(spring-sill)+.5*pi*r*r)*.92)
  wall(0,sill-.091,-.025,2*r+.683,.091,.548,C.lime)
  wall(0,sill-.187,-.02,2*r+.577,.091,.42,C.ivory)
  wall(0,sill-.232,-.039,2*r+.49,.047,.407,C.cream)
  for(const s of sides){
    const x=(r+.062)*s
    wall(x,sill-.457,.032,.224,.283,.175,C.cream)
    wall(x,sill-.413,.089,.299,.083,.175,C.ivory)
    wall(x,sill-.494,.093,.237,.061,.124,C.ivory)
  }
}

function belt(k,f){
  // Four carved heads between the five projecting brackets. The source
  // strip in25L includes the vertical faces as well as the head relief.
  const {pt,wall}=f
  const base=17.782
  wall(0,base,-.147,2*span(0)+.022,sill-base,.294,C.ivory)
  profile(k,f,[
    [17.665,.004],[17.706,.438,C.cream],[17.79,.469],[17.824,.531,C.lime],
    [17.918,.558],[17.967,.609,C.cream],[18.012,.551],[18.013,.446,C.shade],
  ])
  k.patch('straps',48,6,(u,v)=>{
    const bulge=Math.max(0,Math.sin(4*pi*u)**2)*Math.sin(pi*v)
    return [...pt((2*u-1)*span(.466),17.995+.58*v,.471+.096*bulge),u,v]
  },0xeee7de)
  for(let j=-2;j<=2;j++){
    const x=j*(span(.576)-.097)/2
    wall(x,18.024,.384,.138,.562,.311,C.ivory)
    wall(x,18.097,.441,.183,.102,.318,C.cream)
    wall(x,18.477,.477,.193,.097,.332,C.lime)
    wall(x,18.563,.423,.191,.111,.345,C.cream)
  }
  profile(k,f,[
    [18.548,.436],[18.601,.547,C.cream],[18.684,.589,C.lime],
    [18.764,.308,C.shade],[18.857,.367,C.ivory],[18.946,.484,C.lime],
    [19.043,.416,C.ivory],[19.149,.399,C.cream],[19.227,.233,C.lime],
    [19.284,.262],[19.344,.167,C.cream],[19.344,.02,C.shade]
  ])
  // A repeated low stucco balustrade runs continuously across the
  // corner. Project the four shields and intervening vases in their
  // original order, retaining the dark upper rebate.
  k.patch('urns',64,7,(u,v)=>{
    const a=Math.sin((u-.012)*pi*7.44),bulge=a*a*Math.sin(v*pi)
    const d=.061+.104*bulge
    return [...pt((2*u-1)*span(d),19.279+.86*v,d),u,v,1.33]
  })
  profile(k,f,[
    [20.106,.015],[20.112,.159,C.ivory],[20.159,.197,dark],
    [20.198,.223,dark],[20.241,.168,C.cream],[20.243,0]
  ])
  profile(k,f,[
    [25.647,.0],[25.689,.117,C.cream],[25.737,.163,C.lime],
    [25.816,.118],[25.852,.241,C.cream],[25.962,.248,C.ivory],
    [26.039,.327,C.lime],[26.127,.315],[26.19,.034,C.cream],[26.264,0]
  ])
  // Five modillions on the visible upper face in in30L. The frontal
  // relief comes from the middle block between source columns 304–318.
  for(let j=-2;j<=2;j++){
    const x=j*(span(.256)-.169)/2
    wall(x,25.684,.159,.169,.309,.328,C.cream)
    wall(x,25.704,.198,.216,.062,.392,C.ivory)
    wall(x,25.973,.191,.213,.079,.382,C.lime)
    k.patch('dome',2,3,(u,v)=>[...pt(x+.165*(u-.5),25.768+.201*v,.329),
      (304+14*u)/642,1-(49-15*v)/538,1.114])
  }
}

// in30L, atlas pixels on the 642 x 538 crop. The old projection put
// part of the photographed drum and two window heads on the soffit.
// Rectify the plaster using the centre of the four dark round anchors.
const rimRadius=radius+.067
// The lower image edge is cropped. Use its own shorter span
// so the far side retains the small dark fitting at image row 68.
const riseScale=x=>x>0?254:230
const lidUV=(x,z)=>[(316.3+241*z/rimRadius)/642,1-(306.2-riseScale(x)*x/rimRadius)/538]
function soffit(k,i){
  const start=i*pi/4-corner,R=rimRadius/Math.cos(corner)
  k.patch('dome',13,32,(u,v)=>{
    const dx=R*v*mix(Math.cos(start),Math.cos(start+pi/4),u)
    const dz=R*v*mix(Math.sin(start),Math.sin(start+pi/4),u)
    return [M+dx,26.197+.937*Math.sqrt(1-v*v),dz,...lidUV(dx,dz)]
  })
}

// Each pair is the outer and inner border of the raised stucco fillet
// in the NE quadrant of the atlas. The four axes have slightly different
// lengths in the photograph. Keep each cusp on its measured axis.
const fillet=[
  [316.3,95,316.3,129.85],[320,116,326,147],[327,126,335,154],
  [337,135,345,158],[351,141,359,160],[367,144,362,164],
  [371,163,364,182],[391,159,383,175],[408,160,396,174],
  [424,166,408,178],[438,172,420,184],[448,182,430,193],
  [456,194,436,205],[461,209,441,218],[462,225,442,231],
  [459,241,440,246],[456,254,437,260],[477,258,462,265],
  [481,273,467,274],[487,285,471,286],[498,296,475,295],
  [510,303,480,301],[517,306.2,483.89,306.2]
]
function moulding(k,turn){
  const sx=z=>z>0?200.7:201.3,sy=x=>x>0?211.2:198.8
  const rotate=(z,x)=>turn===0?[z,x]:turn===1?[x,-z]:turn===2?[-z,-x]:[-x,z]
  const section=[[0,.009],[.279,.031],[.41,.052],[.73,.047],[1,.009]]
  k.patch('dome',fillet.length-1,section.length-1,(u,v)=>{
    const [l,a,r,b]=fillet[Math.round(u*(fillet.length-1))]
    const [t,d]=section[Math.round(v*(section.length-1))]
    const [z,x]=rotate((mix(l,r,t)-316.3)/200.7,(306.2-mix(a,b,t))/211.2)
    const dx=x*sy(x)*rimRadius/riseScale(x),dz=z*sx(z)*rimRadius/241
    const reach=Math.max(Math.abs(dx),Math.abs(dz),(Math.abs(dx)+Math.abs(dz))*Math.SQRT1_2)/rimRadius
    return [M+dx,26.197+.937*Math.sqrt(1-reach*reach)-d,dz,...lidUV(dx,dz)]
  })
}
export function lantern(k){
  for(let i=0;i<8;i++){
    const a=i*pi/4
    const face=k.frame(M+radius*Math.cos(a),radius*Math.sin(a),E+a)
    belt(k,face)
    clerestory(k,face)
    soffit(k,i)
  }
  for(let i=0;i<4;i++)moulding(k,i)
}
