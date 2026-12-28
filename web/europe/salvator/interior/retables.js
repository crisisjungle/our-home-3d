import {P,A,M,E,pi,sides,line,mix,clamp,colour as C} from './kit.js'
import {window} from './bays.js'
import regions from './uv.json'

const bell=(x,c,r)=>Math.exp(-((x-c)**2)/(r*r))
function profile(rows,x){
  const n=rows.findIndex(q=>q[0]>=x)
  if(n===-1)return rows[rows.length-1].slice(1)
  if(n===0)return rows[0].slice(1)
  const [a,...p]=rows[n-1],[b,...q]=rows[n]
  return p.map((m,i)=>mix(m,q[i],(x-a)/(b-a)))
}

// Points are the photographed outline, row by row at the nominal source
// width. Raise the columns, figures, carving and pediments independently.
export function relief(k,f,tag,outline,origin,sx,sy,offset,swell,segments=26){
  const [left,top,right,bottom]=regions[tag][2]
  const [axis,base,ref]=origin
  const rows=[]
  for(let j=1;j<outline.length;j++){
    const a=outline[j-1][0],b=outline[j][0],n=Math.max(1,Math.ceil((b-a)/14))
    for(let i=0;i<n;i++)rows.push(mix(a,b,i/n))
  }
  rows.push(outline.at(-1)[0])
  const p=(u,v)=>{
    const y=rows[Math.round((1-v)*(rows.length-1))],bounds=profile(outline,y)
    const x=mix(bounds[0],bounds[1],u)
    const d=offset+swell(x,y,u)
    return [...f.pt((x-axis)*sx,base+(ref-y)*sy,d),(x-left)/(right-left),1-(y-top)/(bottom-top)]
  }
  k.patch(tag,segments,rows.length-1,p)
  for(const side of [0,1]){
    k.patch(tag,1,rows.length-1,(u,v)=>{
      const [x,y,z,s,t]=p(side,v),[a,,b]=f.pt(0,y,-.193*u)
      const [c,,d]=f.pt(0,y,0)
      return [x+a-c,y,z+b-d,s,t,1-u*.54]
    })
  }
}

function sanctuary(k){
  const {box,patch,lathe}=k
  const end=60.471,r=P.cross
  for(const sign of sides){
    box((A[8]+end)/2,0,sign*(r+.132),end-A[8]+.21,P.apex,.353,C.ivory)
    const f=k.frame(59.741,sign*r,sign<0?0:pi)
    window(k,f,8.031,1.161,5.941)
    const mid=sign*4.409
    lathe(58.171,mid,[[0,.619],[.473,.609],[2.231,.55],[2.391,.676],[2.574,.593]],C.rose,12)
    patch('marble',16,3,(u,v)=>[
      58.171+(.467-.117*v)*Math.cos(u*pi*2),2.51+v*8.454,
      mid+(.467-.117*v)*Math.sin(u*pi*2),Math.abs(u*2-1),v])
    const cap=k.frame(57.598,mid)
    cap.rect('roseCap',0,10.719,.124,1.178,1.058)
    lathe(58.171,mid,[[10.717,.557],[11.541,.554],[11.627,.744],[11.766,.673]],C.gilt,8)
  }
  for(let j=-2;j<=2;j++){
    const a=j*pi/5
    const radius=r*Math.cos(pi/10)
    const xf=k.frame(end+radius*Math.cos(a),radius*Math.sin(a),a+E)
    const w=2*r*Math.sin(pi/10)
    xf.wall(0,0,-.131,w+.142,P.fane,.301,C.rose)
    window(k,xf,8.574,1.855,5.084,true)
    for(const h of [2.43,10.702,11.611])xf.wall(0,h,.124,w+.067,.137,.317,C.gilt)
    const da=(j-.5)*pi/5
    lathe(end+r*Math.cos(da),r*Math.sin(da),[[2.339,.292],[10.571,.25],[11.038,.391]],C.rose,9)
  }
  // Painted semidome above the high altar, photographed separately from
  // the arches. Exterior surface and profiles are under the tower roofs.
  patch('fresco',32,16,(u,v)=>{
    const a=(u-.5)*pi,scale=Math.cos(E*v)
    const z=r*Math.sin(a)*scale
    const y=13.231+3.146*Math.sin(v*E)
    return [end+r*Math.cos(a)*scale,y,z,.5+.496*z/r,.166+.762*Math.sin(v*E)]
  })
}

function altar(k){
  const f=k.frame(62.307,0)
  const {box,lathe}=k
  f.wall(0,.418,-.066,7.512,1.554,.388,C.maroon)
  f.wall(0,2.243,-.167,6.522,8.18,.449,C.mahogany)
  for(const s of sides){
    const z=s*2.442
    box(62.521,.844,s*3.37,.747,1.334,.929,C.maroon)
    lathe(62.843,z,[[1.122,.551],[2.831,.572],[3.112,.412],[8.32,.353],[8.739,.481]],C.maroon,12)
  }
  const outline=[[187,398,406],[217,351,446],[241,329,473],[256,286,510],
    [287,277,524],[325,286,515],[371,280,517],[402,250,563],[428,215,584],
    [446,168,628],[476,160,638],[568,154,631],[667,158,629],
    [749,156,638],[781,141,654],[873,148,655],[934,155,652],[1018,144,654],
    [1042,154,647],[1061,205,594],[1138,210,583],[1152,197,599]]
  relief(k,f,'reredos',outline,[399,1.143,1152],.01432,.01455,.231,(x,y,u)=>{
    const z=Math.abs(x-399)
    const shaft=bell(z,149,Math.max(13,.062*(y-563)+22))
    const stat=bell(z,213,32)*bell(y,842,94)
    return .233*shaft*bell(y,705,183)+.409*stat+.317*bell(z,131,72)*bell(y,483,46)
      +.273*bell(z,0,66)*bell(y,384,79)+.195*bell(z,0,114)*bell(y,839,59)
      +.441*bell(z,0,85)*bell(y,993,131)+.52*bell(y,1084,64)
  },52)
  for(const [y,w,x,col]of [[.399,7.589,60.141,C.sill],[.586,7.479,60.42,C.rose],
    [.762,7.286,60.671,C.ivory],[.962,6.567,60.991,C.maroon]]){
    box((x+62.717)*.5,y,0,62.717-x,.193,w,col)
  }
  for(const s of sides){
    // Narrow gilded borders of the central painted panel.
    const r=1.506
    f.wall(s*r,6.366,.349,.038,3.478,.093,C.gilt)
    f.curve(16,t=>[s*r*Math.cos(E*t),9.79+1.092*Math.sin(E*t),.349],.031,C.gilt,5)
  }
  f.wall(0,2.514,.853,5.21,.071,.168,C.gilt)
}

function smallChapels(k,s){
  const x=56.947,z=s*8.421
  const f=k.frame(x,z)
  f.wall(0,.271,-.073,3.274,6.431,.313,C.mahogany)
  if(s<0){
    const line=[[202,406,434],[248,334,502],[311,318,526],[368,303,535],
      [397,280,562],[443,253,584],[742,249,585],[1020,244,589]]
    relief(k,f,'ignatius',line,[417,.522,1020],.01063,.00943,.181,(x,y)=>{
      const a=Math.abs(x-417)
      return .166*bell(a,122,32)+.237*bell(y,449,41)+.18*bell(y,842,79)
        +.2*bell(a,89,24)*bell(y,707,59)
    })
  }else{
    const rows=[[85,389,407],[114,275,526],[157,222,567],[242,188,593],[406,189,591],
      [443,174,589],[547,196,571],[890,196,553],[970,182,584],[1057,281,518]]
    relief(k,f,'francis',rows,[390,.518,1057],.00942,.00857,.2,(x,y)=>{
      const a=Math.abs(x-390)
      return .239*bell(a,128,28)+.211*bell(y,451,53)+.251*bell(y,310,89)+.219*bell(y,734,94)
    })
  }
  for(let j=0;j<3;j++)k.box(55.652+.233*j,.168+.14*j,z,.94,.14,3.908,C.sill)
  for(const sign of sides){
    const a=z+sign*1.197
    k.frame(54.962,a).rect('grille',0,.518,.06,1.235,.815)
    k.box(54.954,1.294,a,.084,.065,1.23,C.bronze)
  }
}

function sideFrames(k,s){
  const north=s<0
  // Paired small altars set diagonally against the eastern crossing piers.
  const f=k.frame(A[5]-1.236,s*5.734,E+.168*s)
  f.wall(0,.131,.002,2.477,3.997,.41,C.mahogany)
  f.wall(0,.15,.405,2.813,.909,.586,C.maroon)
  f.wall(0,1.059,.423,2.875,.138,.687,C.walnut)
  f.rect('alabaster',0,.297,.707,2.604,.684,0xc4aca0)
  for(const sy of [.278,.984])f.wall(0,sy,.72,2.618,.037,.033,C.gilt)
  if(north){
    const rows=[[1,360,461],[48,309,486],[113,244,536],[181,253,546],[412,246,545],[533,223,556]]
    relief(k,f,'northShrine',rows,[394,1.128,533],.00811,.00934,.331,(x,y)=>{
      const w=Math.abs(x-394)
      return .139*bell(w,90,18)+.163*bell(w,125,19)+.201*bell(y,146,27)+.241*bell(y,421,41)
    })
  }else{
    relief(k,f,'southShrine',[[546,678,714],[557,685,709],[566,677,712],
      [578,668,722],[589,669,718],[601,647,742],[616,635,754],[635,636,756],
      [644,629,761],[656,638,750],[741,636,751],[757,636,751],[770,626,767]],
      [698,1.133,770],.01872,.0213,.372,(x,y)=>.177*bell(Math.abs(x-697),37,12)+.152*bell(y,625,17))
    k.patch('southPainting',16,4,(u,v)=>{
      const rise=2.009+.196*Math.sin(pi*u)
      return [...f.pt(.992*(u-.5),1.789+rise*v,.457),u,rise*v/2.205]
    })
    for(const sign of sides)f.wall(sign*.503,1.76,.476,.031,2.037,.031,C.gilt)
    f.wall(0,1.753,.468,1.029,.044,.041,C.gilt)
    f.curve(19,t=>[1.006*(t-.5),3.795+.194*Math.sin(pi*t),.467],.024,C.gilt)
  }
  const t=k.frame(M,s*P.outer,north?0:pi)
  t.wall(0,0,.463,2.633,1.068,.842,C.mahogany)
  t.wall(0,1.054,.48,2.824,.134,1.084,C.walnut)
  if(north){
    const trace=[[2,358,493],[48,319,533],[104,274,562],[151,257,598],[218,261,595],
      [338,246,598],[433,233,587],[523,272,595],[608,268,585]]
    relief(k,t,'northFrame',trace,[418,1.16,608],.00659,.006524,.183,
      (x,y)=>.154*bell(Math.abs(x-423),124,34)+.157*bell(y,506,63))
  }else{
    relief(k,t,'southFrame',[[176,421,444],[215,394,473],[243,365,491],[273,354,514],
      [355,349,515],[409,362,509],[448,359,508]],[430,1.163,448],.0148,.01457,.243,
      (x,y)=>.144*bell(Math.abs(x-430),63,19)+.159*bell(y,403,21))
  }
}

export function retables(k){
  sanctuary(k)
  altar(k)
  for(const s of sides){
    smallChapels(k,s)
    sideFrames(k,s)
  }
}
