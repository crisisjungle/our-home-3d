// North transept, viewed from the crossing. The three bays of the
// Renaissance gallery stand on the former north pier line, not against
// the exterior window. See vitus_north_match.py for the registration.
import {frame,mix,TAU} from './mesh.js'
import {archivolt,opening} from './stone.js'

const centre=55.53,z=-14.43,half=6.84,bay=4.035
const f=frame([centre-half,z],[centre+half,z])
const coursing=[4.04,6.74]
const arc=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n))

export function northWindow(b,g){
  const c=g.w*.5
  opening(b,g,{lo:17.28,spring:25.20,apex:29.82,top:33.4,r:3.34,
    n:32,steps:3,face:.33,back:-.45,roll:.125})
  b.panel('organRose',g,c-2.535,c+2.535,25.13,29.91,-.01,.62)
  for(const s of [-1,1]){
    const a=s<0?c-3.4:c+2.535
    b.panel('northLead',g,a,a+.865,25.12,29.93,-.025,.63)
  }
  // Clear quarries between the case's three upper ranks.
  const w=6.74/6,h=8.01/13
  for(let i=0;i<6;i++)for(let j=0;j<13;j++){
    const a=c-3.37+i*w,lo=17.18+j*h
    b.panel('northLead',g,a,a+w,lo,lo+h,-.013,.55)
  }
  for(let i=1;i<6;i++){
    const u=c-3.37+i*w
    b.line('rib',g(u,17.27,.05),g(u,25.45,.05),.061,7,.97)
  }
  for(let i=0;i<6;i++)b.line('iron',g(c-3.34,18.12+i*1.26,.029),
    g(c+3.34,18.12+i*1.26,.029),.026,5,.7)
}

// Replace only the north arm's rectangular floor bay. One dark border
// and the photographed inlays are registered against the central pilaster.
export function northPaving(b){
  const pitch=.21878324
  b.grid('northPavement',32,16,(u,v)=>[mix(48.55,62.65,u),0,mix(-14.32,-7.16,v)],
    (u,v,p)=>[((p[0]-57.263709)/pitch+40.5)/66,1-((p[2]+11.928326)/pitch+11.5)/34],.68)
}

function lamp(b){
  const u=half-bay*.5-.17
  b.line('iron',f(u,3.61,.16),f(u,3.80,.52),.014,6)
  b.line('iron',f(u,4.01,.16),f(u,3.80,.52),.014,6)
  const [x,z]=f.plan(u,.52)
  b.lathe('brass',x,3.74,z,[[0,.067],[.045,.128],[.075,.044],[.14,0]],8)
  for(let i=0;i<3;i++){
    const t=TAU*i/3
    b.line('brass',[x+.075*Math.cos(t),3.75,z+.075*Math.sin(t)],
      [x+.169*Math.cos(t),2.70,z+.169*Math.sin(t)],.006,5)
  }
  const profile=[[0,0],[.09,.048],[.26,.057],[.32,.127],[.41,.177],[.57,.185],
    [.64,.131],[.76,.094],[.77,.059],[.98,.105],[1,.055]]
  b.grid('northPendant',20,profile.length-1,(a,v,i,j)=>{
    const [y,r]=profile[j]
    return [x+r*Math.sin(TAU*a),2.30+y*.571,z+r*Math.cos(TAU*a)]
  },(a,v,p,i,j)=>[.5+Math.sin(TAU*a)*profile[j][1]*2.41,profile[j][0]],1.22)
}

function entrance(b,g,id){
  const c=g.w/2
  opening(b,g,{r:1.436,lo:0,spring:5.22,apex:6.61,top:8.22,face:.114,
    back:-.76,steps:3,roll:.063,n:35,shade:1.16})
  // Three different carved panels. The centre carries an inscription;
  // the two flanking leaves have oval coats of arms in the wood above.
  const names=['northDoorW','northDoorC','northDoorE']
  const width=1.478
  b.grid(names[id],46,74,(u,v)=>{
    const x=2*u-1,y=v*6.69
    const crest=id===1?0:Math.exp(-2.5*((x/.349)**2+((y-5.04)/.649)**2))
    const coffer=y<3.71-.137*x*x?.024*(1-Math.abs(Math.sin(u*4*Math.PI))**.29):0
    return g(c+x*width,y,-.592+.076*crest+coffer)
  },null,id===1?.77:.8)
  for(const sign of [-1,1]){
    const u=c+1.384*sign
    for(const [h,r] of [[5.13,.032],[5.21,.059],[5.30,.031]]){
      b.line('limestone',g(u,h,-.56),g(u,h,.14),r,6,1.07)
    }
  }
  // Fluted keystone centred on each of the three round arches.
  b.grid('limestone',20,3,(u,v)=>g(c+(u-.5)*mix(.42,.826,v),6.77+1.30*v,
    .17+.248*v+.047*Math.sin(u*8*Math.PI)),null,1.04)
  for(let k=-1;k<=1;k++){
    const x=c+k*.206
    b.line('trim',g(c+k*.115,7.09,.239),g(x,7.91,.458),.038,5,1.03)
  }
}

function pilaster(b,u){
  for(const [lo,hi,depth,width] of [[0,.167,.332,.672],[.164,.287,.286,.61],
    [.284,.563,.237,.596],[.554,.634,.273,.624],[.627,.721,.254,.559],
    [.71,7.41,.188,.49],[7.34,7.56,.259,.546]]){
    b.prism('limestone',f,u-width,u+width,lo,hi,-.06,depth,1.02,coursing)
  }
  // Stepped corbels below the curved balcony.
  const contour=[[6.89,.27,.21],[7.09,.292,.393],[7.27,.325,.51],
    [7.41,.357,.57],[7.56,.356,.655],[7.94,.341,1.061],[8.21,.41,1.262]]
  b.grid('trim',12,contour.length-1,(t,v,i,j)=>{
    const [y,w,d]=contour[j]
    return f(u+w*Math.sin(TAU*t),y,.162+(d-.162)*(.5+.5*Math.cos(TAU*t)))
  },null,1.07)
  for(const s of [-1,1]){
    const h=u+s*.264
    b.rail('trim',arc(14,t=>f(h,7.85+.171*Math.sin(t*TAU),1.05+.165*Math.cos(t*TAU))),.049,6,1.1)
  }
  // Round upper columns have Ionic volutes and share the slab moulding.
  const [x,z]=f.plan(u,.052)
  b.lathe('limestone',x,8.47,z,[[0,.506],[.882,.498],[.912,.545],[.978,.551],
    [1.06,.478],[1.133,.442],[1.195,.388],[5.61,.334],[5.976,.333],
    [6.11,.359],[6.249,.428],[6.382,.467],[6.476,.495],[6.54,.419]],18,1.25)
  for(const s of [-1,1]){
    const center=u+s*.326
    b.rail('rib',arc(25,t=>{
      const t1=t*TAU*1.37,r=.148-.117*t
      return f(center+s*r*Math.cos(t1),14.88+r*Math.sin(t1),.458)
    }),.04,6,1.18)
  }
  b.prism('trim',f,u-.506,u+.506,14.98,15.075,-.456,.50,1.14)
}

function balcony(b){
  const bow=t=>{
    const x=12.92*(t-.5)
    return 1.336+.916*Math.sqrt(Math.max(0,1-(x/2.06)**2))
  }
  const p=(t,h,d=0)=>f(half+12.92*(t-.5),h,bow(t)+d)
  for(const h of [8.12,8.421]){
    b.grid('limestone',66,5,(u,v)=>p(u,h,mix(-bow(u)-1.63,0,v)),(u,v)=>[u*4,v],1.06)
  }
  b.grid('limestone',66,2,(u,v)=>p(u,8.12+v*.316),null,1.16)
  b.grid('organBalcony',100,5,(u,v)=>p(u,8.408+v*.946,.029*Math.sin(v*Math.PI)),null,1.24)
  b.grid('oakDark',66,3,(u,v)=>p(u,8.392+v*.921,-.148))
  for(const [y,d,r,key] of [[8.112,.02,.047,'trim'],[8.258,.05,.078,'trim'],
    [8.412,.011,.053,'rib'],[8.485,.011,.039,'gildedOak'],[9.337,.009,.065,'oakDark']]){
    b.rail(key,arc(90,t=>p(t,y,d)),r,7,1.04)
  }
  b.grid('oakDark',90,1,(u,v)=>p(u,9.35,-.157*v))
  for(let i=0;i<=6;i++){
    const u=i/6
    b.line('gildedOak',p(u,8.49,.051),p(u,9.274,.051),.031,6,.84)
  }
}

function lowerRank(b,id,g){
  const c=g.w*.5
  opening(b,g,{r:1.663,lo:8.31,spring:12.54,apex:14.21,top:15.06,
    face:.076,back:-.979,steps:2,n:24,roll:.082,shade:1.16})
  b.grid('northShoulders',28,4,(u,v)=>{
    const x=(u-.5)*g.w
    const y=12.54+Math.sqrt(Math.max(0,1.82**2-x*x))
    return g(u*g.w,mix(Math.max(13.25,y),15.021,v),.097)
  },(u,v,p)=>[(id+u)/3,(p[1]-13.25)/1.78],1.18)
  b.prism('shadow',g,0,g.w,8.20,14.54,-2.28,-1.86,.72)
  // The eastern rank descends at the centre, whereas the central one
  // rises. Pipe locations follow N4. Cylindrical relief retains the
  // photographed flue cuts, lacquered ties and overhead pendant lamps.
  const stems=id===0?[.78,.864,.916,.964]:id===1?
    [.033,.082,.115,.151,.18,.206,.231,.259,.296,.342,.39,.43,.469,.509,.552,.604,.642,.678,.734,.788,.834,.889,.922,.965]:
    [.045,.092,.124,.167,.213,.261,.301,.344,.401,.46,.518,.562,.601,.64,.686,.728,.772,.809,.852,.894,.932,.976]
  b.grid('organPipes',118,18,(u,v)=>{
    let rho=0
    const pipeTop=id===1?.838-.51*Math.abs(2*u-1):id===2?.286+.681*Math.abs(u-.72):.32
    if(v<pipeTop)for(const t of stems)rho=Math.max(rho,1-((t-u)/.019)**2)
    return g(u*g.w,9.27+v*5.24,-1.226+.089*Math.sqrt(rho))
  },(u,v)=>[(id+u)/3,v],1.23)
}

function upperCase(b){
  // Inverse projection from the perspective-corrected N4 photograph.
  // Separate depth profiles put the main pipe towers ahead of the small
  // central prospect. Rear surfaces and returns are still approximate.
  const at=(x,y,d)=>{
    const u=(x-600)/2260.581,v=(y-2171.852)/1855.668
    const k=(d-9.854529)/(-.99891378-.04484602*u+.01265277*v)
    return [56.88675+k*(-.04479838+.99898795*u+.00402374*v),
      1.659606+k*(-.01282041+.00345255*u-.99991185*v),d]
  }
  const pipes=[
    [151,871,9],[166,841,8],[180,818,8],
    [226,716,10],[240,689,9],[251,671,9],[263,655,8],
    [305,556,11],[320,530,10],[336,513,10],[352,530,10],[366,552,9],
    [397,696,7],[408,712,8],[422,735,7],[436,759,7],[445,786,6],
    [497,877,6],[511,846,7],[524,865,7],[665,872,7],[677,847,7],[691,866,7],
    [743,790,8],[757,753,8],[770,708,8],[783,696,8],[795,683,8],
    [837,526,11],[853,509,10],[869,491,11],[885,517,10],[900,537,9],
    [941,641,9],[954,655,8],[967,671,9],[981,699,9],
    [1023,803,7],[1035,836,7],[1047,853,7],
  ]
  const crest=(x,c,r)=>Math.sqrt(Math.max(0,1-((x-c)/r)**2))
  const relief=(x,y)=>{
    const middle=x>453&&x<731
    let d=middle?-16.84:-16.94
    d+=.68*(crest(x,337,68)+crest(x,863,68))
    d+=.43*(crest(x,231,51)+crest(x,964,52))
    d+=.18*(crest(x,151,49)+crest(x,1042,46))
    d+=.27*(crest(x,511,41)+crest(x,675,41)+crest(x,592,33))
    d+=.215*Math.exp(-(((y-417+.051*(x-337))/26)**2))
    d-=.76*Math.min(1,Math.max(0,(392-y)/130))
    for(const [u,v,r] of pipes)if(y>=v&&y<937&&Math.abs(x-u)<r)d+=.116*crest(x,u,r)
    return d
  }
  // The alpha cut-out is on a fluted mesh. The upper and lower levels
  // are distinct instruments and never share the same pipe texture.
  b.grid('organ',351,54,(u,v)=>{
    const x=50+1100*u,y=990-780*v
    return at(x,y,relief(x,y))
  },null,.85)
  for(const [a,e,h] of [[-5.26,-1.91,18.44],[-1.91,1.96,18.13],[1.96,5.18,18.36]]){
    b.prism('oakDark',f,half+a,half+e,16.61,h,-4.03,-2.33,.43)
    b.prism('gildedOak',f,half+a,half+e,h-.137,h-.061,-2.56,-2.255,.74)
  }
}

export function organ(b){
  const c=f.w*.5
  for(let i=0;i<3;i++){
    const g=f.sub(c+(i-1.5)*bay,c+(i-.5)*bay)
    entrance(b,g,i)
    lowerRank(b,i,g)
  }
  for(let s of [-1,1]){
    const t=s<0?0:c+bay*1.5
    b.prism('ashlar',f,t,t+half-bay*1.5,0,15.26,-1.43,.12,1.04,coursing)
  }
  for(let i=0;i<4;i++)pilaster(b,c+(i-1.5)*bay)
  lamp(b)
  balcony(b)
  b.prism('limestone',f,.067,f.w-.067,15.018,16.641,-7.53,.267,1.11,coursing)
  for(const [y,h,d] of [[15.06,.11,.41],[15.23,.16,.303],[16.31,.15,.45],[16.52,.172,.557]]){
    b.prism('trim',f,.01,f.w-.01,y,y+h,-.19,d,1.14)
  }
  for(let i=0;i<79;i++){
    const x=.194+i*(f.w-.376)/78
    b.prism('limestone',f,x-.053,x+.053,16.13,16.309,.21,.382,1.15)
  }
  upperCase(b)
}
