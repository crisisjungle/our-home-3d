// The two faces at each corner have different figures. Image profiles
// below use 960-pixel-wide C9–C12 frames before cropping, not metres.
// N7/N10 front intersections are checked in vitus_piers_match.py.
import {frame,mix,TAU} from './mesh.js'
import {sculpture} from './fittings.js'

const atlas={
  SE:[284,80,694,550],NE:[152,690,706,1232],
  NW:[162,600,809,1230],SW:[140,590,824,1150],
}

// Halo centre/radii, robe contours and separate corbel contours. Each
// row follows a horizontal section, in top-down photographic coordinates.
const profiles=[
  ['NW',[315,651,34,26],
    [[679,290,308],[686,277,316],[708,274,322],[731,281,319],[741,259,377],
      [759,226,395],[781,236,407],[812,219,414],[848,190,420],[868,228,400],
      [894,254,388],[917,253,374],[947,267,404],[971,267,398],[1007,276,375],[1019,281,368]],
    [[1058,221,375],[1074,227,389],[1095,232,388],[1124,246,392],
      [1148,247,380],[1166,253,345],[1196,258,302]]],
  ['NW',[631,680,26,20],
    [[694,671,677],[710,643,687],[723,648,689],[754,659,685],
     [766,627,704],[789,611,712],[835,612,726],[860,632,741],[877,625,723],
     [922,630,742],[937,633,723],[988,646,721],[1027,646,715],[1038,651,711]],
    [[1077,640,745],[1097,626,757],[1117,624,761],[1156,628,742],[1179,660,728],[1203,684,713]]],
  ['NE',[290,742,27,18],
    [[771,266,275],[781,254,287],[804,248,291],[823,254,276],
     [839,240,297],[873,224,302],[903,203,310],[927,220,315],[965,239,311],
     [989,219,298],[1027,209,300],[1055,204,295],[1061,217,288]],
    [[1093,188,324],[1117,185,326],[1149,198,321],[1171,226,317],[1194,227,316],[1210,246,293]]],
  ['NE',[569,736,26,19],
    [[747,586,590],[779,567,600],[802,561,609],[818,569,596],[837,524,599],
     [862,513,631],[888,516,643],[919,520,640],[950,525,646],[972,528,650],
     [1011,528,629],[1042,537,618],[1056,535,622]],
    [[1085,516,653],[1108,515,661],[1130,522,654],[1158,525,624],[1186,521,622],[1201,545,580]]],
  ['SE',[394,188,20,14],
    [[206,373,382],[212,363,394],[223,359,399],[230,363,392],[240,349,401],
     [263,335,407],[272,314,406],[293,319,403],[322,312,403],[345,326,391],
     [372,336,390],[394,333,391],[402,342,388]],
    [[426,322,405],[438,313,408],[464,308,408],[492,324,401],[514,331,361],[537,337,343]]],
  ['SE',[599,129,22,15],
    [[136,606,617],[144,597,628],[163,594,627],[181,601,622],[192,565,623],
     [208,553,651],[231,543,662],[254,536,661],[276,531,683],[296,540,679],
     [326,543,666],[351,566,657],[366,580,673],[375,583,670]],
    [[401,568,669],[415,556,674],[444,562,663],[464,560,652],[483,565,648],[498,627,636]]],
  ['SW',[326,649,28,21],
    [[666,299,309],[675,287,321],[686,282,320],[701,282,312],[711,266,357],
     [728,230,374],[754,208,375],[770,194,364],[790,202,362],[810,211,369],
     [835,224,359],[859,200,365],[885,199,341],[895,201,344]],
    [[928,181,349],[949,176,360],[979,182,350],[1020,192,339],[1053,203,323],[1082,229,253]]],
  ['SW',[624,681,24,17],
    [[681,660,665],[698,652,679],[718,649,689],[742,648,684],[754,624,671],
     [779,609,687],[813,610,717],[847,612,723],[870,624,755],[883,633,765],
     [911,637,761],[929,661,747],[938,673,725]],
    [[967,643,738],[997,611,771],[1021,618,788],[1050,624,767],[1089,635,750],[1119,711,747]]],
]

// Feet, direction facing into the crossing, visible height and maximum
// span of the photographed garments. The SW and SE figures face north.
const positions=[
  [48.755,-5.199,.14,.99,5.828,2.194,1.28],
  [50.139,-6.527,.97,.243,5.887,2.179,.922],
  [61.25,-6.95,-.968,.251,5.99,2.221,.918],
  [62.624,-5.37,-.161,.987,5.99,2.188,.959],
  [62.36,5.39,-.23,-.973,5.86,2.17,.872],
  [60.97,6.85,-.97,-.243,5.84,2.24,1.251],
  [50.144,7.22,.979,-.20,6.187,2.262,1.033],
  [48.63,5.45,.156,-.988,5.81,2.18,.974],
]

function figure(b,index) {
  const [pair,[cx,cy,rx,ry],body,base]=profiles[index]
  const [x,z,nx,nz,y,h,w]=positions[index]
  const f=frame([x-nz*.6,z+nx*.6],[x+nz*.6,z-nx*.6])
  const c=f.w*.5,key='pier'+pair
  const [a,r,e,s]=atlas[pair]
  const uv=(x,y)=>[(x-a)/(e-a),1-(y-r)/(s-r)]
  function carving(rows,lo,height,span,depth,offset,face,plinth=false){
    const l=Math.min(...rows.map(q=>q[1])),rt=Math.max(...rows.map(q=>q[2]))
    const lhs=(rt+l)*.5,top=rows[0][0],last=rows[rows.length-1][0]
    const shape=(u,v)=>{
      const k=(rows.length-1)*v,i=Math.min(rows.length-2,Math.floor(k))
      const [y0,x0,x1]=rows[i].map((q,j)=>mix(q,rows[i+1][j],k-i))
      const angle=u*TAU,at=.5+.5*Math.sin(angle)
      const p=mix(x0,x1,at),t=(y0-top)/(last-top)
      const radius=Math.sqrt((x1-x0)/(rt-l))
      const fold=.031*Math.sin(TAU*(at*5.28+t*.47))*(1-Math.abs(2*at-1)**2)
      const d=offset+depth*radius*Math.cos(angle)+(plinth?-.262*t*t:fold)
      // Faces of the clothes are keyed to the actual C9–C12 views.
      const angleInPhoto=angle-[.249,-.818,.762,-.309,.234,-.818,.158,-.428][index]
      const lateral=mix(x0,x1,.5+.436*Math.sin(angleInPhoto))
      return [f(c+span*(p-lhs)/(rt-l),lo+height*(1-t),d),uv(lateral,y0),t]
    }
    const n=(rows.length-1)*2
    if(index!==6){
      b.grid(key,32,n,(u,v)=>shape(u,v)[0],(u,v)=>shape(u,v)[1],u=>face*(.87+.14*Math.cos(TAU*u)))
    }else{
      b.grid(key,16,n,(u,v)=>shape(u*.5,v)[0],(u,v)=>shape(u*.5,v)[1],face)
      const edges=plinth?
        [[0,182,291],[.21,184,281],[.44,186,276],[.67,198,260],[1,214,229]]:
        [[0,251,269],[.056,246,281],[.108,241,282],[.15,230,275],[.27,224,281],
          [.35,224,286],[.56,216,291],[.83,209,279],[1,208,278]]
      b.grid('pierDrape',16,n,(u,v)=>shape(.5+u*.5,v)[0],(u,v)=>{
        const t=shape(.5+u*.5,v)[2]
        const i=Math.max(0,edges.findIndex(q=>q[0]>=t)-1)
        const a=edges[i],e=edges[i+1],k=(t-a[0])/(e[0]-a[0])
        const x=mix(mix(a[1],e[1],k),mix(a[2],e[2],k),.5-.47*Math.cos(u*Math.PI))
        const y=plinth?mix(1526,1622,t):mix(1257,1492,t)
        return [(x-178)/127,1-(y-1246)/377]
      },face)
    }
  }
  carving(body,y,h,w,.346,0,1.29)
  carving(base,y-.969,.809,.881,.415,-.064,1.09,true)
  for(const [a,bottom,top,d] of [[.454,-.181,-.111,.422],[.409,-.11,-.042,.39],[.437,-.054,.018,.408]]){
    b.prism('brass',f,c-a,c+a,y+bottom,y+top,-.72,d,.68)
  }
  const p=f(c,y+h+.173,-.026)
  b.line('brass',f(c,y+h+.171,-.688),p,.027)
  b.grid(key,28,3,(u,v)=>f(c+.256*v*Math.cos(TAU*u),y+h+.174+.052*v*Math.sin(TAU*u),
    -.026+.255*v*Math.sin(TAU*u)),(u,v)=>uv(cx+.89*rx*v*Math.cos(TAU*u),
    cy+ry*.91*v*Math.sin(TAU*u)),1.21)
  if(index===3||index===5){
    const side=index===3?1:-1
    b.line('brass',f(c+.272*side,y+.015,.29),f(c+.491*side,y+h+.224,.282),.021)
    if(index===3)b.rail('brass',Array.from({length:22},(_,i)=>{
      const t=i/21,a=TAU*t,r=.144-.114*t
      return f(c+.349+r*Math.cos(a),y+h+.21+r*Math.sin(a),.282)
    }),.026,7)
  }
}

function crests(b){
  // N10, on the first north choir spandrel. Each shield is separately
  // trimmed so the three shapes end in points on the stonework.
  const f=frame([63.77,-6.824],[64.57,-6.824])
  const cuts=[[.006,.304],[.331,.627],[.663,.995]]
  for(const [a,e] of cuts){
    b.grid('pierArms',16,13,(u,v)=>{
      const dy=Math.max(0,(v-.565)/.435)
      const w=.73*Math.sqrt(Math.max(0,1-dy*dy))
      return f(.394+(u-.5)*w,14.073-3.031*mix(a,e,v),.037)
    },(u,v)=>{
      const dy=Math.max(0,(v-.565)/.435)
      return [.5+.911*(u-.5)*Math.sqrt(Math.max(0,1-dy*dy)),1-mix(a,e,v)]
    },1.08)
  }
}

export function crossingFigures(b) {
  for(let i=0;i<8;i++)figure(b,i)
  crests(b)
}

// The Madonna faces NW from a chamfer on the St Wenceslas chapel, where
// the white relief is attached to the western return. C15 resolves both.
export function crossingCorner(b) {
  const f=frame([59.72,13.34],[58.46,14.60])
  const c=f.w/2
  b.prism('ashlar',f,0,f.w,0,13.94,-1.39,0,1,[4.04,6.74])
  b.box('ashlar',59.096,0,14.96,1.27,13.91,.95,.95,[4.04,6.74])
  b.box('ashlar',59.83,0,13.91,.80,13.91,1.68,.94,[4.04,6.74])
  for(const s of [-1,1]){
    const [x,z]=f.plan(c+.824*s)
    b.post('rib',x,z,.126,0,13.91,9)
    b.lathe('trim',x,0,z,[[0,.244],[.97,.23],[1.087,.251],[1.142,.252],[1.241,.139]],9)
  }
  for(const [h,d] of [[.01,.22],[.171,.184],[.986,.161],[1.084,.191],[1.147,.149]]){
    b.prism('trim',f,.011,f.w-.011,h,h+.061,-.27,d,1.08)
  }
  b.prism('ashlar',f,c-.43,c+.43,4.36,9.01,.01,.055,1.06,[4.04,6.74])
  // Three depth layers fitted to the same image controls. The top
  // pinnacle and the shadow inside the canopy stay behind the figure.
  const outline=[[0,.472,.52,.01],[.081,.392,.611,.33],[.221,.328,.737,.47],
    [.299,.257,.78,.48],[.382,.163,.868,.79],[.437,.231,.771,1],
    [.481,.264,.737,.31],[.501,.302,.731,.1],[.553,.318,.635,.24],
    [.597,.304,.728,.51],[.705,.226,.747,.62],[.775,.187,.725,.83],
    [.817,.244,.731,.99],[.866,.221,.768,.52],[.878,.098,.921,.984],
    [.912,.16,.83,.86],[.979,.196,.787,.53],[.996,.287,.704,.014]]
  b.grid('pierMadonna',30,outline.length-1,(u,v,i,j)=>{
    const [t,l,r,d]=outline[j]
    return f(c+(mix(l,r,u)-.5)*1.44,11.12-7.08*t,.087+.438*d*Math.pow(Math.sin(Math.PI*u),.55))
  },(u,v,p,i,j)=>{
    const [t,l,r]=outline[j]
    return [mix(l,r,u),1-t]
  },1.46)
  // Wall relief and the projecting shelf, outside the SW access.
  const g=frame([58.46,14.41],[58.46,15.96])
  b.grid('limestone',12,20,(u,v)=>{
    const x=.52*(2*u-1)
    return g(.758+x,1.503+(2.247-.55*Math.abs(x)/.52)*v,.042)
  },(u,v)=>[u,v],1.57)
  sculpture(b,'pierRelief',g,.756,1.498,.272,1.416,2.275,.326,[
    [.192,.49,.57,.08,0],[.244,.384,.657,.43,0],[.301,.426,.617,.33,0],
    [.363,.293,.636,.86,0],[.42,.281,.687,.92,0],[.454,.29,.755,.79,0],
    [.617,.394,.706,.86,0],[.797,.395,.68,.92,0],[.881,.398,.681,.79,0],
    [.922,.392,.719,.38,0],[.952,.461,.677,.12,0]],1.58)
  b.prism('limestone',g,.01,1.57,1.385,1.548,-.251,.453)
  b.prism('limestone',g,.031,1.524,.01,1.386,-.37,-.002,.88)
  b.prism('brass',g,.128,1.46,.551,1.382,-.023,.061,.569)
  b.prism('brass',g,.011,1.548,.485,.538,-.227,.48,.792)
  for(let i=0;i<9;i++){
    const [x,z]=g.plan(.105+i*.169,.359)
    b.post('ivory',x,z,.056,.535,.646,8)
    b.post('candle',x,z,.008,.646,.669,6)
  }
  // D1 captures the painted arms above the door confirmed in D6.
  const arms=frame([65.91,14.63],[60.31,14.63])
  b.panel('pierHeraldry',arms,.1,5.50,7.22,10.42,.02,.926,null,10,8)
}
