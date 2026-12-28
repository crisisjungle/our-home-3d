// The upper octagon beneath the Madonnina. The surveyed heights are
// retained. The number of bays, open quatrefoils, consoles and the
// dominant lines of the seated figures are read from the exterior views
// listed in CREDITS.txt. Local +Z faces out; the rib at index 6 faces west.
import {TAU,marble,trim,shade,lintel,dark,CARVE,METAL} from './stone.js'
import {head,wings} from './sculpture.js'
import {bud} from './carving.js'

const step=TAU/8,iron=0x514d45
const line=(b,p,r,c=marble,n=6)=>b.sweep(p,r,c,CARVE,n,b.level===2?2:1)

// Four lobes pierced all the way through, including the rear reveal.
function aperture(b,x,y,z,size){
  const n=b.level===2?40:16
  let previous
  for(let i=0;i<=n;i++){
    const a=TAU*i/n,c=Math.cos(a),s=Math.sin(a)
    const lobes=Math.abs(Math.cos(2*a))
    const r=size*(.169+.228*Math.pow(lobes,.683))
    const edge=size*.5/Math.max(Math.abs(c),Math.abs(s))
    const point=(w,d)=>[x+c*w,y+s*w,z+d]
    const band=[point(edge,.073),point(r+.04,.073),point(r+.031,.096),
      point(r+.018,.096),point(r,.066),point(r,-.061),point(edge,-.061)]
    if(previous)for(let k=1;k<band.length;k++){
      b.face(previous[k-1],band[k-1],band[k],previous[k],k===5?lintel:k===3?trim:marble,CARVE)
    }
    previous=band
  }
}

function balustrade(b){
  // The central cinquefoil sits behind a lower row of three openings.
  const depth=1.674
  const half=.424,sill=92.635,top=94.26,spring=93.68
  for(const s of [-1,1]){
    b.box(.551*s,(sill+top)/2,depth,.255,top-sill,.244,marble)
    b.box(.459*s,(sill+spring)/2,depth+.133,.062,spring-sill,.062,trim,CARVE)
  }
  const left=[[-1,0],[-.982,.158],[-.916,.314],[-.807,.398],[-.615,.432],[-.743,.563],
    [-.769,.732],[-.744,.873],[-.661,.958],[-.491,1.008],[-.29,.951],[-.309,1.093],
    [-.242,1.235],[-.138,1.333],[0,1.361]]
  const rim=[...left,...left.slice(0,-1).reverse().map(([x,y])=>[-x,y])]
    .map(([x,y])=>[x*half,spring+y*half])
  b.polygon([[-half,top],[half,top],...rim.slice().reverse()],depth,.234,marble,CARVE)
  b.band(rim,depth+.127,.031,.069,trim,CARVE)
  b.band(rim,depth-.115,.024,.031,lintel,CARVE)
  b.box(0,94.315,depth,1.462,.134,.296,trim)
  const cube=.548
  for(let j=-1;j<=1;j++)aperture(b,j*cube,92.902,2.203,cube)
  b.box(0,92.616,2.194,1.864,.092,.224,marble)
  b.box(0,93.197,2.213,1.891,.084,.205,trim)
  for(let j=-1;j<=1;j++){
    const x=j*cube
    b.pin(x,93.225,2.207,.115,.078,.033,marble,7)
    if(b.level===2)bud(b,x,93.31,2.207,.055,lintel)
  }
  // Genuine dark fittings set in the soffit at each side of the bay.
  for(const s of [-1,1]){
    b.pin(s*.39,92.373,1.939,.032,.069,.074,dark,10,METAL)
    b.pin(s*.39,92.372,1.939,.001,.058,0,shade,10,METAL)
  }
}

// Five observable poses on the west half, from left to right. Only
// silhouettes are carried around to the hidden reverse. Leg and hand
// coordinates are relative to the seated figure, in metres.
const sitters=[
  {turn:-.34,head:[-.057,1.063,.029],arms:[
    [-.213,.59,.146,-.24,.328,.198],[.144,.554,.18,.12,.356,.293]],
    legs:[[-.183,.427,.261,-.189,-.004,.302],[.104,.338,.204,.061,-.021,.29]]},
  {turn:-.69,head:[-.028,1.117,.018],arms:[
    [-.236,.607,.054,-.373,.712,.219],[.168,.566,.086,.014,.481,.31]],
    legs:[[-.199,.471,.309,-.211,.107,.421],[.08,.397,.229,.003,.031,.362]]},
  {turn:-.31,head:[-.066,1.13,.03],arms:[
    [-.064,.719,.207,.202,.679,.261],[.238,.569,.102,.179,.686,.267]],
    legs:[[-.008,.532,.326,.158,.113,.354],[.114,.465,.263,.214,.225,.327]]},
  {turn:.52,head:[.038,1.093,.028],arms:[
    [-.172,.592,.114,-.091,.829,.167],[.238,.598,.074,-.006,.604,.241]],
    legs:[[-.03,.448,.302,.103,.016,.429],[.184,.499,.278,.076,.217,.392]]},
  {turn:.76,head:[.062,1.089,.016],arms:[
    [-.181,.507,.011,-.097,.376,.261],[.228,.56,.076,.168,.382,.136]],
    legs:[[-.084,.353,.27,-.021,-.071,.31],[.164,.395,.295,.191,-.032,.373]]}
]
function seated(b,pose){
  const hi=b.level===2
  const {head:peak,turn,arms,legs}=sitters[pose]
  const [x,h,z]=peak
  if(hi){
    b.at(x,h-1.668,z,0,t=>head(t,false,false,turn),1.79,1.69,1.79)
    b.at(0,.044,-.048,0,wings,1.022,.92,.719)
  }else{
    b.shaft(x,h-.283,z,[[0,.075],[.061,.063],[.112,.104],[.212,.111],[.268,.064],[.293,0]],8,marble)
    for(const s of [-1,1])line(b,[[s*.072,.53,-.03],[s*.216,.779,-.18],[s*.328,1.043,-.24]],
      [.041,.106,.026],trim,5)
  }
  const ribs=[[.289,.139,.126,.025],[.354,.188,.148,.043],[.42,.194,.154,.048],
    [.485,.148,.132,.037],[.596,.126,.112,.02],[.705,.159,.13,.008],
    [.812,.173,.136,-.007],[.878,.154,.106,.008],[.926,.089,.081,.006]]
  const n=hi?22:9
  b.skin(ribs.map(([y,w,d,v])=>Array.from({length:n},(_,i)=>{
    const a=TAU*i/n
    const r=1+.076*Math.sin(6*a+3*y)
    return [x*.52*y+r*w*Math.cos(a),y,v+r*d*Math.sin(a)]
  })),marble,CARVE)
  for(const s of [-1,1]){
    const side=s===-1?0:1
    const [ex,ey,ez,wx,wy,wz]=arms[side]
    const [kx,ky,kz,ax,ay,az]=legs[side]
    line(b,[[s*.122+x*.4,.826,.004],[s*.178+x*.37,.78,.048],
      [ex,ey,ez],[(2*ex+wx)/3,(2*ey+wy)/3,(2*ez+wz)/3],
      [wx,wy,wz],[wx-.019*s,wy+.006,wz+.039]],
      [.078,.076,.054,.058,.039,.026],marble,hi?9:6)
    line(b,[[.096*s,.376,.031],[kx*.74,ky*.51+.19,kz*.57],
      [kx,ky,kz],[(kx*2+ax)/3,(ky*2+ay)/3,(kz*2+az)/3],
      [ax,ay,az],[ax+.032*s,ay-.024,az+.055],[ax+.052*s,ay-.037,az+.081]],
      [.117,.104,.078,.073,.037,.043,.015],marble,hi?10:6)
    if(hi)for(let j=0;j<4;j++){
      const bias=(j-1.5)*.011
      line(b,[[wx-.008*s+bias,wy,wz+.017],[wx-.023*s+bias,wy-.01,wz+.046],
        [wx-.037*s+bias,wy-.016,wz+.056]],[.008,.007,.003],trim,5)
    }
  }
  for(let j=0;j<(hi?4:1);j++){
    const f=j*.025
    line(b,[[-.154,.598-f,-.034],[-.145,.521-f,.134],[.03,.451-f,.209],
      [.158,.445-f,.186],[.153,.418-f,.002]],[.023,.045,.033,.042,.015],j%2?trim:marble)
  }
  if(pose===1)b.at(-.297,.674,.181,-.615,v=>v.box(0,0,0,.266,.183,.041,lintel,CARVE))
}

function rib(b){
  const hi=b.level===2
  const radius=y=>1.31-(y-94.895)*.832/9.066
  const at=(x,y,d)=>[x,y,radius(y)+d]
  const base=94.9,top=103.939
  b.rod(at(0,base,.025),at(0,top,.03),.133,trim,6,.081,CARVE)
  b.rod(at(.112,base,.032),at(.076,top,.025),.023,lintel,6,.012,CARVE)
  b.rod(at(-.112,base,.032),at(-.076,top,.025),.023,lintel,6,.012,CARVE)
  const m=hi?22:11
  // Paired bud and pendent leaf on a continuous arris. The pitch
  // tightens visibly as the spire narrows toward the cloud base.
  for(let i=0;i<m;i++){
    const t=(i+.32)/m,y=base+9.025*(1.179*t-.179*t*t)
    const size=1-.247*t,z=radius(y)+.146*size
    bud(b,0,y,z,.055*size,lintel)
    if(!hi)continue
    for(const s of [-1,1])line(b,[[0,y+.032,z-.002],[s*.037*size,y+.082,z+.021],
      [s*.026*size,y+.126,z+.035],[s*.018,y+.145,z+.003]],[.021,.024,.02,.01],marble,5)
    line(b,[[0,y+.181,z-.031],[0,y+.186,z+.036],[0,y+.24,z+.057],
      [0,y+.23,z+.085]],[.039,.031,.022,.011],trim,5)
  }
  const count=hi?12:7
  for(const side of [-1,1])for(let i=0;i<count;i++){
    const t=i/count,q=(i+1)/count
    const y=base+9.003*(1.279*t-.279*t*t),h=base+9.003*(1.279*q-.279*q*q)-y
    const spread=side*(1.05-.5*t)
    const p=(u,v,d)=>at(u*spread,y+v*h,d)
    const c=i%2
    line(b,[p(.099,0,.021),p(.14,.18,.032),p(.231,.36,.061),p(.226,.61,.049),
      p(.174,.78,.059),p(.108,1,.022)],[.031,.044,.056,.054,.044,.031],c?marble:trim,hi?7:4)
    if(!hi)continue
    line(b,[p(.17,.27,.067),p(.223,.31,.076),p(.266,.24,.083),
      p(.243,.147,.103),p(.202,.168,.109)],[.029,.036,.042,.03,.008],lintel,5)
    line(b,[p(.159,.78,.059),p(.238,.858,.085),p(.255,.745,.074),
      p(.211,.702,.105)],[.021,.039,.033,.009],trim,5)
  }
}

function bracket(b){
  b.shaft(0,92.476,1.808,[[0,.241],[.174,.216],[1.678,.18],
    [1.746,.211],[1.82,.213],[1.89,.239]],8,marble)
  b.shaft(0,92.493,2.354,[[0,.132],[.126,.113],[.63,.112],[.721,.136],
    [.821,.098],[.901,.01]],6,trim)
  b.shaft(0,94.737,1.836,[[0,.293],[.181,.276],[.204,.221],[.263,.18],
    [.421,.174],[.473,.206],[.487,0]],6,lintel)
  b.box(0,94.84,1.586,.46,.167,.66,marble)
  for(const s of [-1,1]){
    const z=1.804
    line(b,[[0,95.048,z],[s*.216,94.935,z-.01],[s*.37,94.868,z-.081],[s*.544,94.862,z-.147]],
      [.063,.058,.048,.033],trim)
  }
  line(b,[[0,91.325,1.618],[0,91.788,1.776],[0,92.012,1.869],
    [0,92.284,2.156],[0,92.432,2.381]],[.165,.161,.148,.183,.202],marble,9)
  const z=2.327
  b.band([[0,92.423],[0,92.316],[0,92.187]],z,.083,.092,trim)
}

export function upperSpire(b){
  // Keep the core recessed so the open cusps and the ironwork remain
  // legible against it. The standing deck and window sill are distinct.
  b.shaft(0,92.338,0,[[0,2.151],[.043,2.189],[.052,2.44],[.148,2.469],
    [.216,2.451],[.257,2.372],[.257,0]],8,trim)
  b.shaft(0,92.573,0,[[0,.815],[1.779,.777]],8,dark,0,METAL)
  b.shaft(0,92.573,0,[[1.779,.777],[1.832,1.845],[1.881,2.038],
    [1.947,2.104],[2.009,2.105],[2.053,1.982],[2.083,1.917],[2.194,1.917],
    [2.237,1.984],[2.302,1.984],[2.329,1.312],[11.391,.478],
    [11.429,.531],[11.471,.531],[11.471,.606],[11.516,.606],
    [11.64,.73],[11.707,.767],[11.767,.768],[11.767,0]],8,marble)
  for(let j=0;j<8;j++){
    const a=j*step
    b.repeat('金圣母塔楼窗台',0,0,0,a+step*.5,balustrade)
    b.repeat('金圣母塔楼座托',0,0,0,a,bracket)
    b.repeat('金圣母塔棱卷叶',0,0,0,a,rib)
    const pose=[4,3,2,1,0,1,2,3][j]
    b.at(0,0,0,a,v=>{
      v.repeat('金圣母塔翼像 '+pose,0,94.911,1.836,0,t=>seated(t,pose))
      v.box(0,93.538,.861,.052,1.871,.052,iron,METAL)
      v.rod([-.343,92.598,.957],[.342,94.349,.957],.011,iron,5,.011,METAL)
      for(const h of [92.872,93.424,94.063])v.box(0,h,.871,.756,.043,.061,iron,METAL)
      if(j===0||j===6)v.rod([.169,94.873,1.298],[.081,104.32,.576],.022,iron,6,.017,METAL)
    })
    b.at(0,0,0,a+step*.5,v=>{
      for(let k=-2;k<=2;k++){
        v.rod([k*.086,104.057,.494],[k*.106,104.202,.69],.032,trim,7,.048,CARVE)
        if(v.level===2){
          v.rod([k*.103,104.172,.646],[k*.11,104.145,.693],.024,lintel,7,.034,CARVE)
          v.rod([k*.11,104.145,.693],[k*.11,104.132,.722],.034,trim,7,0,CARVE)
        }
      }
    })
  }
  for(const y of [95.207,97.222,99.383,101.82,103.963]){
    const r=1.345-.832*(y-94.895)/9.066
    b.shaft(0,y,0,[[0,r+.071],[.044,r+.071]],8,dark,0,METAL)
  }
}
