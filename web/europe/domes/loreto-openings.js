// Santa Maria di Loreto. The main west bay and the side windows do
// not share the same head or sill. See loreto_tribune.py for the two
// registered views, the separate check and the meanings of y and d.
import { PI, tex, cream, ivory, coal } from './stonework.js'
import { relief } from './carved-relief.js'

const pair=[-1,1]
const travertine=0xe4ddcf, pale=0xefe9dc, patina=0xb9ad95, shadow=0x827561
const sole=0x62554b, iron=0x42474a, hole=0x332b25
const half=8.566*Math.tan(PI/8)
const ochre=tex('fornariBrick',0xf4ece4),stone=tex('fornariDrum',0xfffcf8)
// The lighter masonry in the upper drum differs from the orange
// brick field of the square storey. Median open strip in smdl72 as a
// fraction of the adjoining stone is about .80 / .69 / .58.
const clay=tex('fornariBrick',0xffeee1,null,1.223),inside=tex('fornariWell')
const hood=tex('fornariMould',0xf6f3ed),frieze=tex('fornariFrame',0xede6de)
const y0=13.984, sill=13.856, crown=16.219
const leg=16.297, rad=.667, deep=.535, opening=.70

function course(b,l,r,lo,hi,d,m){
  b.box(-d/2+.012,(lo+hi)/2,(l+r)/2,d+.024,hi-lo,r-l,m)
}
function pilasters(b,i){
  // The lower band joins the diagonal recess at the foot of its well;
  // it stops behind the projecting rails on the door axes.
  for(const [a,c,d,m]of [[13.132,13.224,.158,patina],[13.224,13.694,.204,ivory],
    [13.694,13.778,.224,travertine],[13.778,y0,.166,cream]]){
    course(b,-half-.018,half+.018,a,c,d,m)
  }
  for(const sign of pair){
    const inner=2.36*sign,outer=3.158*sign
    for(const z of [inner,outer]){
      b.box(-.121,15.892,z,.262,3.852,.714,pale)
      // The source strip has a socket at its top. Crop that out and
      // place the actual openings individually at the measured height.
      b.surface([[-.259,13.995,z-.3575],[-.259,13.995,z+.3575],
        [-.259,17.798,z+.3575],[-.259,17.798,z-.3575]],
        stone,[[0,0],[1,0],[1,.902],[0,.902]])
      b.box(-.163,13.989,z,.276,.202,.74,ivory)
      b.box(-.154,14.102,z,.304,.054,.758,cream)
      b.box(-.142,17.828,z,.337,.143,.751,pale)
      b.box(-.178,17.91,z,.352,.077,.784,cream)
      b.box(-.163,17.741,z,.274,.044,.755,patina)
    }
    b.box(-.153,12.938,inner,.338,.424,.761,ivory)
    b.wall(-.329,12.755,inner,.712,.381,tex('fornariShaft',0xe8e1d5))
    // Square putlog holes form two distinct registers. The dark
    // recess belongs to the brick on the inside, not the stone shaft.
    b.wall(-.265,15.897,inner,.127,.157,coal)
    b.wall(-.027,15.904,sign*1.789,.157,.138,hole)
    // py_19 shows the low pair on the central bay. On the photographed
    // side (smdl72, d2_6) these holes are further from the opening.
    if(i===4)b.wall(-.027,14.045,sign*1.606,.107,.099,hole)
    if(i===6)b.wall(-.027,14.064,sign*1.855,.167,.154,hole)
    b.wall(-.218,18.066,sign*1.525,.124,.131,coal)
    b.close(()=>{
      for(const s of pair)b.box(-.226,15.934,inner+s*.336,.082,3.619,.023,cream)
    })
  }
}
// 120 x 50 brick sample, smdl72. The four corners reproject to
// 2.23 by .84 m. Keep its bed joints level and roughly at that scale.
function bands(b,x,y,z,w,h,material,shade=1){
  const rows=Math.max(1,Math.round(h/.84)),dy=h/rows
  for(let j=0;j<rows;j++)b.wall(x,y+dy*j,z,w,dy,material,shade)
}
function apron(b,i){
  if(i===3||i===5){
    // Both diagonal aprons show the lintel and a recessed rectangle.
    // The NW one is filled in smdl72. Only the opposite one is dark.
    const east=i===3,w=east?.385:.611,head=east?12.497:12.415,foot=east?11.023:11.861
    for(const s of pair)bands(b,-.011,11.006,s*(w+half)*.5,half-w,2.16,ochre,.894)
    if(!east)bands(b,-.011,11.006,0,w*2,foot-11.006,ochre)
    bands(b,-.011,head,0,w*2,13.156-head,ochre)
    const d=east?.411:.117
    for(const s of pair)b.box(d*.49,(foot+head)*.5,s*(w+.026),d+.022,head-foot,.053,shadow)
    b.box(d*.49,head+.023,0,d+.034,.049,w*2+.131,sole)
    b.wall(d,foot,0,w*2,head-foot,east?coal:ochre,east?.449:.763)
    b.box(-.11,12.633,0,.449,.106,1.354,patina)
    if(east)b.box(-.073,12.462,0,.235,.092,1.034,iron)
  }else{
    for(let j=-1;j<=1;j++)bands(b,-.011,11.002,j*half*2/3,half*2/3+.003,2.172,ochre)
  }
}
function surround(b,i){
  // The hole is left out of the wall itself. A solid cap or a full
  // height cylinder under the octagon would fill the concave niches.
  const r=i%2?rad:1.067,h=i%2?leg:crown
  for(const s of pair)bands(b,-.021,13.109,s*(half+r)*.5,half-r+.003,4.835,clay,.98)
  if(i%2){
    const n=20
    for(let j=0;j<n;j++){
      const p=j*PI/n,q=(j+1)*PI/n
      const u=.5+.5*Math.cos(p),v=.5+.5*Math.cos(q)
      const a=[-.021,h+opening*Math.sin(p),r*Math.cos(p)],c=[-.021,h+opening*Math.sin(q),r*Math.cos(q)]
      b.surface([a,c,[-.021,17.949,c[2]],[-.021,17.949,a[2]]],clay,
        [[u,.41*Math.sin(p)],[v,.41*Math.sin(q)],[v,.976],[u,.976]],.982)
    }
  }else bands(b,-.021,16.113,0,r*2+.003,1.836,clay,.962)
}

function rail(b,main){
  const w=main?1.686:1.475
  b.box(-.414,11.807,0,.85,1.533,w*2,patina)
  b.wall(-.842,11.372,0,w*2-.069,1.084,frieze,.88)
  for(const [y,t,W,d,m] of [[11.226,.171,w*2+.134,.951,ivory],[11.365,.102,w*2+.049,.899,pale],
    [12.466,.156,w*2+.081,.975,cream],[12.588,.102,w*2+.184,1.041,ivory],
    [12.684,.086,w*2+.262,1.137,pale]]){
    b.box(-d/2,y,0,d,t,W,m)
  }
  if(!main){
    b.box(-.241,13.15,0,.556,.917,2.512,travertine)
    for(const s of pair)b.box(-.364,13.289,s*1.168,.715,.876,.251,patina)
    b.wall(-.536,12.937,0,1.914,.496,frieze,.922)
    return
  }
  // The dark wall is behind the six free-standing balusters. Their
  // feet land on the same projecting coping as the two carved posts.
  b.wall(-.358,12.715,0,2.795,1.071,0x372e27,.618)
  b.box(-.498,12.788,0,.97,.141,3.137,travertine)
  b.box(-.657,sill-.173,0,.493,.114,3.04,patina)
  b.box(-.701,sill-.068,0,.534,.136,3.214,pale)
  b.box(-.707,sill-.141,0,.438,.04,3.221,cream)
  b.box(-.678,13.259,0,.457,.85,.373,travertine)
  b.wall(-.912,12.876,0,.32,.753,tex('fornariPlaque'))
  for(const s of pair){
    b.box(-.593,13.234,s*1.314,.617,.927,.579,ivory)
    b.wall(-.91,12.842,s*1.314,.489,.821,tex('fornariConsole'))
    b.box(-.637,13.756,s*1.31,.712,.238,.737,cream)
    b.box(-.641,13.887,s*1.31,.705,.073,.714,travertine)
    for(const z of [.336,.611,.881]){
      b.lathe(-.721,z*s,[[12.841,.089],[12.901,.105],[12.972,.067],[13.137,.099],
        [13.244,.095],[13.289,.103],[13.381,.079],[13.549,.044],
        [13.581,.071],[13.633,.094],[13.659,.092]],patina,9)
    }
  }
}

// Crop only the exposed parts of each glass pane. The thin borders in
// the old glass samples would otherwise draw a second horizontal bar.
function glazing(b,main,lo,hi){
  const w=main?2.119:2.126,n=main?5:4,dx=w/4,dy=(hi-lo)/n
  const x=main?[.139,.212,.291,.462,.555,.721,.806,.945]:[.126,.231,.319,.511,.621,.782,.89,.964]
  const t=main?[.049,.139,.257,.381,.548,.68,.789,.851]:[.051,.173,.291,.441,.551,.691,.831,.915]
  const glass=main?tex('fornariBronze',0x465567):tex('fornariGlass',0x999da5)
  b.wall(.117,lo-.006,0,2.177,hi-lo+.04,0x15191b)
  for(let j=0;j<n;j++){
    const h=lo+dy*j,index=2*(main?[0,1,1,2,3][j]:j)
    const a=t[index],c=t[index+1]
    for(let i=0;i<4;i++){
      const z=(i-2)*dx,l=x[2*i],r=x[2*i+1]
      b.surface([[.102,h,z],[.102,h,z+dx],[.102,h+dy,z+dx],[.102,h+dy,z]],
        glass,[[l,a],[r,a],[r,c],[l,c]],(i===0?.847:1)*(j===n-1?.798:.963))
    }
  }
  for(const s of pair){
    b.box(-.048,(lo+hi)/2,w*.5*s,.329,hi-lo+.069,.038,sole)
    b.box(-.048,s<0?lo:hi,0,.329,.043,w,sole)
  }
  for(let i=1;i<4;i++)b.box(.051,(lo+hi)/2,(i-2)*dx,.091,hi-lo,.037,iron)
  for(let i=1;i<n;i++)b.box(.031,lo+dy*i,0,.097,.038,w,iron)
}
function jamb(b,main){
  const bottom=main?13.699:13.84,top=main?crown:16.292
  const z=1.067
  glazing(b,main,bottom,top)
  for(const sign of pair){
    b.box(-.193,(top+bottom)/2,sign*1.292,.442,top-bottom,.451,travertine)
    for(const [u,w,d,m]of [[.015,.034,.217,shadow],[.067,.07,.281,pale],[.134,.058,.318,cream],
      [.228,.154,.302,ivory],[.336,.054,.386,patina],[.417,.089,.347,pale]]){
      b.box(-.11-d/2,(top+bottom)*.5,sign*(z+u),d,top-bottom,w,m)
    }
    if(main){
      const u=sign*1.302
      b.box(-.385,15.872,u,.372,.984,.434,ivory)
      b.wall(-.575,15.357,u,.419,1.031,tex('fornariAngel'))
      b.box(-.478,16.405,u,.469,.103,.523,cream)
      b.box(-.494,16.507,u,.528,.116,.633,pale)
      b.box(-.418,15.335,u,.4,.093,.404,patina)
      b.close(()=>{
        for(const s of pair)b.box(-.592,15.772,u+s*.164,.051,.421,.043,cream)
      })
    }else{
      b.box(-.294,16.314,sign*1.393,.494,.589,.246,pale)
      b.box(-.371,16.075,sign*1.393,.559,.098,.233,cream)
    }
  }
  if(!main)b.box(-.309,13.728,0,.696,.231,2.947,cream)
}

// A segment of a true circular arc, not an ellipse with vertical ends.
// Profiles contain half-span, centre height, rise and face projection.
function segment(t,w,high,rise,d){
  const radius=(w*w+rise*rise)/(rise*2),z=t*w
  return [-d,high-radius+Math.sqrt(radius*radius-z*z),z]
}
function arc(b,steps,profiles){
  for(let k=1;k<profiles.length;k++){
    const [a,m,scale=1]=profiles[k],last=profiles[k-1][0]
    for(let j=0;j<steps;j++){
      const p=2*j/steps-1,q=2*(j+1)/steps-1
      b.surface([segment(p,...last),segment(q,...last),segment(q,...a),segment(p,...a)],
        m,[[j/steps,0],[(j+1)/steps,0],[(j+1)/steps,1],[j/steps,1]],scale)
    }
  }
}
function arch(b){
  // Rectangular shoulders, a deep segmental hood around the seraph,
  // and the higher separated cap with an open band above the shoulders.
  b.box(-.153,16.321,0,.342,.211,3.111,patina)
  b.box(-.184,16.276,0,.41,.063,2.15,shadow)
  b.wall(-.047,16.446,0,3.224,.671,travertine)
  b.wall(-.058,16.591,0,3.119,.483,frieze,.868)
  arc(b,26,[
    [[1.503,17.118,.615,.041]],
    [[1.503,17.118,.615,.548],patina],
    [[1.492,17.053,.616,.553],hood],
    [[1.445,16.977,.581,.473],travertine],
    [[1.389,16.891,.559,.401],shadow],
    [[1.373,16.852,.55,.417],cream],
    [[1.296,16.803,.514,.291],patina],
    [[1.252,16.767,.49,.291],cream],
    [[1.252,16.767,.49,.341],sole,.723]
  ])
  const reliefFace=tex('fornariSeraph',0xd8cdc1)
  for(let i=0;i<24;i++){
    const p=i/12-1,q=(i+1)/12-1
    const a=segment(p,1.252,16.768,.49,.329),c=segment(q,1.252,16.768,.49,.329)
    const low=16.264
    b.surface([[-.329,low,p*1.252],[-.329,low,q*1.252],c,a],reliefFace,
      [[i/24,.023],[(i+1)/24,.023],[(i+1)/24,.256+.72*(1-q*q)],[i/24,.256+.72*(1-p*p)]],.817)
  }
  b.box(-.162,17.091,0,.341,.088,3.238,cream)
  b.box(-.185,17.158,0,.384,.053,3.307,patina)
  for(const s of pair){
    b.box(-.188,16.734,s*1.575,.384,.672,.068,cream)
    b.close(()=>{
      b.disc(-.105,16.885,s*1.389,.086,.062,patina,10)
      b.ring(-.125,16.885,s*1.389,.102,.085,.031,.068,cream,10)
    })
  }
  // The dark split is partly visible on both sides of the central joint.
  arc(b,32,[
    [[1.831,17.804,.526,.031]],
    [[1.831,17.804,.526,.644],patina],
    [[1.819,17.748,.524,.639],pale],
    [[1.782,17.718,.519,.573],travertine],
    [[1.777,17.662,.52,.571],hood],
    [[1.746,17.609,.498,.499],patina],
    [[1.712,17.527,.463,.419],travertine],
    [[1.672,17.488,.458,.397],cream],
    [[1.672,17.488,.458,.045],sole,.763]
  ])
  for(let j=0;j<22;j++){
    const t=j/11-1,u=(j+1)/11-1
    const p=segment(t,1.371,17.496,.304,.054),q=segment(u,1.371,17.496,.304,.054)
    b.surface([[-.045,17.181,p[2]],[-.045,17.181,q[2]],q,p],shadow,null,.54)
  }
  b.box(-.354,17.214,0,.655,.434,.625,travertine)
  b.box(-.387,17.307,0,.734,.054,.823,cream)
  b.box(-.322,17.507,0,.592,.102,.753,patina)
  b.wall(-.686,16.879,0,.74,.382,tex('fornariLid'))
  b.close(()=>{
    for(let j=-11;j<=11;j++){
      if(!j)continue
      const [x,y,z]=segment(j/12,1.407,16.998,.567,.494)
      b.box(x,y-.048,z,.083,.098,.061,travertine)
    }
  })
}
function triangle(b){
  const eave=16.91,peak=17.522-.13,w=1.78
  b.surface([[-.108,eave,-w],[-.108,eave,w],[-.108,peak,0]],coal)
  for(const [d,h,t,m]of [[.267,16.378,.139,travertine],[.347,16.506,.129,ivory],
    [.418,16.64,.102,patina],[.457,16.728,.071,pale],[.483,16.82,.129,travertine]]){
    b.box(-d/2,h,0,d,t,2.897+(h-16.326)*.833,m)
  }
  for(const sign of pair)for(const [d,y,t,m]of [[.338,-.167,.121,shadow],[.421,-.109,.071,cream],
    [.511,-.035,.101,travertine],[.592,.052,.077,hood],[.617,.102,.058,pale]]){
    b.beam([-.034-d/2,eave+y,sign*w],[-.034-d/2,peak+y,0],t,m,d,[1,0,0])
  }
}

// Blind conch. Depth behind the lip is not surveyed. The underside of
// the semi-dome closes to a single crown rather than thin sliver quads.
function conch(b){
  const n=20,m=7
  const p=(j,k)=>{
    const a=j*PI/n,t=k*.5*PI/m
    return [-.021+deep*Math.sin(a)*Math.cos(t),leg+opening*Math.sin(t),rad*Math.cos(a)*Math.cos(t)]
  }
  for(let i=0;i<n;i++){
    const a=p(i,0),c=p(i+1,0)
    const u=.365+.568*i/n,v=.365+.568*(i+1)/n
    const l=[a[0],y0,a[2]],r=[c[0],y0,c[2]]
    // Only the uninterrupted inside of the original niche is sampled.
    // Its bright left jamb and outer right shadow stay out of the well.
    b.surface([l,r,c,a],inside,[[u,.019],[v,.019],[v,.729],[u,.729]],2.741)
    b.surface([[-.026,y0,0],l,r],patina)
    for(let j=0;j<m;j++){
      const points=[p(i,j),p(i+1,j),p(i+1,j+1)]
      if(j!==m-1)points.push(p(i,j+1))
      const r=j/m,s=(j+1)/m
      b.surface(points,inside,[[u,.729+r*.12],[v,.729+r*.12],[v,.729+s*.12],[u,.729+s*.12]],
        2.741*(1-.657*s))
    }
  }
  // Crossing the coping with the central sill creates the actual
  // horizontal return under the recessed wall.
  b.box(-.116,13.92,0,.427,.117,1.472,pale)
  b.box(-.143,13.699,0,.371,.351,1.515,ivory)
  b.wall(-.336,13.54,0,1.389,.301,frieze)
  b.box(-.144,13.363,0,.468,.374,1.419,pale)
  b.box(-.132,13.035,0,.406,.185,1.279,ivory)
  b.box(-.172,12.902,0,.477,.097,1.233,patina)
  // Concentric profiles meeting the open upper shell.
  for(const [rx,ry,d,t,m] of [[1.179,1.182,.134,.489,ivory],[1.259,1.233,.187,.109,shadeWarm],
    [1.147,1.151,.207,.128,cream],[1.004,1.048,.173,.096,patina],
    [.914,.936,.154,.064,travertine],[.79,.835,.113,.084,pale],[.706,.733,.101,.04,patina]]){
    b.ring(-.021,leg,0,rx,ry,t,d,m,20,0,PI)
  }
  for(const sign of pair){
    b.box(-.091,(leg+y0)/2,.916*sign,.222,leg-y0,.506,travertine)
    b.box(-.156,(leg+y0)/2,.71*sign,.123,leg-y0,.086,pale)
    b.box(-.167,15.892,1.096*sign,.336,.812,.292,cream)
    b.wall(-.343,15.477,1.096*sign,.28,.795,tex('fornariDrumL'))
    b.box(-.198,16.146,1.105*sign,.317,.111,.381,pale)
    b.box(-.197,16.263,1.105*sign,.389,.136,.433,ivory)
    b.box(-.194,15.44,1.101*sign,.334,.076,.271,patina)
  }
  const leaf=[[4,29,41],[8,21,49],[16,15,53],[29,14,50],[37,11,49],[44,19,44],
    [50,24,42],[54,21,38],[61,21,36],[66,23,32]]
  relief(b,tex('fornariArchLeaf'),[61,78],leaf,[-.285,16.931,0],[31,66],.0156,.119,ivory,1.109)
}
const shadeWarm=0xc9bba0
export function loretoBay(b,i){
  apron(b,i)
  surround(b,i)
  pilasters(b,i)
  if(i%2)conch(b)
  else{
    const main=i===4
    rail(b,main)
    jamb(b,main)
    if(main)arch(b)
    else triangle(b)
  }
}
