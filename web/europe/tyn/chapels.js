// The two polygonal east chapels have very different furnishings. Their
// silhouettes and the crucifix follow the parish inventory and ČT's detail
// views of the bronze font and of the 15th-century carved Calvary.
import { PI,TAU,lit,tex } from '../domes/stonework.js'
import { mix,signs,stone,pale } from './masonry.js'
import { traced,bronze,gold,bright,ebony } from './carving.js'
import { tableAt } from './retables.js'

const walnut=0x4b2d24,warm=0xaa7643
function calvary(b){
  const scale=.00959
  const body=traced(b,'calvary',500,825,0,-.099,.044,scale,0x674e30)
  const {section,pos,statue}=body
  // Independently traced gilded ornaments at the two different heights
  // recorded in the frontal photograph, above the twisted columns.
  statue([[120,71,78],[126,65,76],[137,64,84],[147,57,90],[154,55,94],
    [165,54,86],[172,56,85],[183,53,78],[195,59,85]],.14,.23,gold)
  statue([[91,402,411],[96,397,410],[104,394,413],[111,388,425],[123,384,435],
    [137,389,433],[145,388,425],[156,385,431],[164,395,434],[174,396,425]],.14,.23,gold)
  section([[47,230,253],[65,164,321],[90,155,334],[143,157,338],[174,153,348],
    [185,87,401],[201,51,443],[218,32,459],[235,61,438],[274,74,426],
    [559,74,422],[573,48,455],[616,71,434],[766,67,437]],.408)
  for(const s of signs){
    const z=s*1.578
    // Solomonic columns have a helical profile and separate capitals.
    const left=s===-1
    const at=(u,t)=>{
      const a=TAU*u,angle=TAU*2.54*t
      const d=.153
      return [-.176+d*Math.cos(a)+.033*Math.cos(angle),mix(2.412,4.947,t),
        z+.17*Math.sin(a)+.039*Math.sin(angle)]
    }
    b.grid(13,41,at,tex('calvary',0xfff5ea,null,1.168),(u,t)=>[
      ((left?81:412)+s*(t-.5)*-8+12*Math.sin(TAU*u)+3*Math.sin(16*t))/500,
      1-mix(548,308,t)/825])
    for(const [h,w,y,m]of [[2.313,.199,.068,gold],[2.374,.171,.069,bronze],
      [4.956,.192,.116,bronze],[5.066,.231,.108,gold],[5.155,.219,.087,bronze]]){
      b.cylinder(-.172,z,h,h+y,w,m,12)
    }
    for(const [level,off,depth,width,height,m]of [[1.23,.035,.842,.628,2.359,0x5d4428],
      [2.244,.031,1.072,.689,.135,walnut],[2.311,.016,.997,.742,.042,gold],
      [5.489,.023,.79,.524,.426,walnut],[5.762,.043,.862,.618,.111,0x4d3725],
      [5.842,.038,.893,.742,.056,gold],[5.914,.045,.934,.764,.067,walnut]]){
      b.box(.063+off,level,z,depth,height,width,m)
    }
  }
  // The two painted figures and the central crucifix have independent
  // outlines. The central rays do not lie on the body or on the flanks.
  statue([[417,124,132],[423,119,140],[442,114,132],[451,108,134],
    [461,107,145],[469,107,154],[477,111,146],[506,116,151],[536,113,153],[561,111,162]],.194,.152,walnut)
  statue([[405,333,342],[412,330,345],[421,331,352],[429,335,362],[437,326,368],
    [446,325,366],[462,323,367],[485,324,367],[510,326,365],[545,331,364],[557,333,369]],.195,.146,walnut)
  const x=-.102,z=pos(246,0)[2],cy=pos(0,381)[1]
  for(let j=0;j<74;j++){
    const a=j*TAU/74
    const r=.741+.029*(j%3)
    const p=t=>[x-.029*Math.cos(a*13),cy+.997*t*Math.sin(a),z+r*t*Math.cos(a)]
    b.beam(p(.31),p(j%2?.865:1.011),j%3===0?.026:.015,j%3===0?gold:bright,.019,[1,0,0])
  }
  b.box(-.151,3.981,z,.134,3.037,.177,ebony)
  b.box(-.159,4.954,z,.138,.137,1.784,ebony)
  b.box(-.14,pos(0,254)[1],z,.155,.254,.709,0x503423)
  section([[244,215,272],[263,216,273]],.088,.235)
  // Narrow strips allow the sculpted arms to bridge air.
  statue([[284,221,236],[289,217,237],[296,214,241],[301,215,242],[309,218,242],
    [314,222,241],[317,229,235]],.098,.339,walnut,.94)
  statue([[301,233,253],[307,220,261],[313,218,260],[323,223,257],
    [338,226,256],[350,225,256],[365,221,260],[377,219,261],
    [401,222,260],[419,228,255],[438,232,248],[455,230,247],[468,232,246]],.125,.258,walnut)
  statue([[289,159,163],[293,158,169],[296,162,182],[301,175,204],[305,186,224],
    [307,203,225],[312,218,230],[315,222,234]],.061,.273,walnut)
  statue([[279,321,327],[282,315,327],[286,304,321],[290,289,309],[296,275,292],
    [300,262,278],[305,247,270],[311,247,261],[315,252,257]],.065,.273,walnut)
  b.bead(-.408,2.411,0,.085,bronze,10,.074)
  section([[568,218,271],[583,213,278],[640,209,281],[654,207,289]],.246,.312)
  tableAt(b,body,[116,353,663,761],.946)
  for(const s of signs)for(const z of [.492,.875]){
    b.cylinder(-.767,s*z,1.446,1.689,.033,gold,7)
    b.cylinder(-.767,s*z,1.689,2.297,.021,pale,7)
  }
  for(let i=0;i<3;i++){
    const h=.153*(i+1),x=-1.995+i*.294
    b.box(x*.5,h*.5,0,-x,h,3.423,0x77624f)
    b.box(x+.119,h-.008,0,.391,.023,2.991,i===2?0x6e2731:0xba262c)
    b.box(x+.061,h-.067,0,.162,.152,1.016,0x981a25)
  }
}

function pinnacle(b,x,z,y,h,w,wood=walnut){
  b.lathe(x,z,[[y,w],[y+h*.069,w*1.21],[y+h*.14,w*.799],
    [y+h*.535,w*.631],[y+h*.551,w*.917],[y+h*.603,w*.626],[y+h*.983,w*.059]],wood,6)
  for(const k of [.583,.746,.893]){
    b.box(x,y+h*k,z,w*1.19,w*.429,w*(k<.8?2.485:1.569),wood)
  }
  b.bead(x,y+h,z,w*.532,warm,6)
}

function sorrow(b){
  const scale=.00806
  const body=traced(b,'sorrow',500,1197,0,-.067,.024,scale,walnut)
  const {section,pos,statue,engaged}=body
  section([[571,58,431],[598,52,438],[848,57,437],[891,32,463],[925,32,470],
    [965,91,413],[1136,93,411]],.509)
  for(const [column,w,d]of [[82,10,.112],[152,11,.155],[335,11,.156],[411,8,.131]]){
    engaged(column,377,851,w,d,bronze)
    const [x,y,z]=pos(column,572,d)
    const h=column===82||column===411?3.168:3.706
    b.box(x+.138,y+1.013,z,.191,2.06,.116,walnut)
    b.lathe(x,z,[[y-.133,.137],[y,.099],[y+1.603,.089],[y+1.641,.109],[y+1.735,.073]],walnut,6)
    pinnacle(b,x,z,y+1.664,h-1.664,.067)
  }
  for(const [v,l,r,h,w]of [[863,42,443,.108,.552],[639,63,424,.071,.262],
    [569,55,431,.095,.287],[522,57,431,.069,.113],[374,89,405,.077,.127]]){
    const [x,y,z]=pos((l+r)*.5,v)
    b.box(x-.096,y,z,w,h,(r-l)*scale,walnut)
  }
  for(const [u,r]of [[62,10],[120,14],[193,14],[296,15],[370,11],[429,11]]){
    const a=r*.704
    statue([[432,u-a,u+a],[444,u-r,u+r],[452,u-a,u+a],[461,u-r*1.1,u+r*1.1],
      [486,u-r,u+r],[504,u-r,u+r]],.101,.216,0xbca383)
    const [x,y,z]=pos(u,512,.181)
    b.cylinder(x,z,y-.063,y+.038,.096,walnut,7)
    b.cylinder(x,z,y-.013,y+.038,.091,bronze,7)
    pinnacle(b,x,z,y+.994,.477,.037)
  }
  // Unlike the closed predella, the upper structure is open. Tall windows
  // and tracery are visible through and between the Gothic pinnacles.
  for(const s of signs){
    for(const [u,h]of [[35,2.228],[86,1.571]]){
      const [x,y,z]=pos(246+s*u,531,.161)
      b.cylinder(x,z,y,y+h,.037,walnut,7)
      if(u===35)pinnacle(b,x,z,y+h,2.252,.047)
      b.rail(14,t=>[x-.049,y+h*.747+1.345*Math.sin(t*PI/2),mix(z,pos(246+s*24,0)[2],t)],.037,walnut)
    }
    for(const [v,u,r]of [[375,106,.217],[373,56,.268],[631,40,.113],[632,90,.129]]){
      const [x,y,z]=pos(246+s*u,v,.23)
      b.ring(x,y,z,r,r*.961,.023,.022,0x6d422b,11,0,PI)
    }
    const [x,y,z]=pos(246+s*153,379,.189)
    b.rail(18,t=>[x-.04,y+1.238*Math.sin(t*PI/2),mix(z,s*.204,t)],.081,walnut)
  }
  const [cx,cy,cz]=pos(246,388,.198)
  b.cylinder(cx,cz,cy,cy+2.848,.027,walnut,7)
  pinnacle(b,cx-.034,cz,cy+1.722,1.472,.081)
  statue([[250,238,251],[292,212,278],[318,213,276],[339,213,274],
    [354,229,261],[366,227,258],[391,239,255]],.122,.269,0xb9a58e)
  for(const j of [91,137,164,324,354,407]){
    engaged(j,648,851,3.8,.109,bronze)
  }
  // The real bronze font hides part of the table in the reference.
  // Keep this obscured part dark to avoid printing a second font on the cloth.
  b.box(-.483,.737,0,1.095,1.027,1.97,0x33201a)
  b.box(-.543,1.257,0,1.129,.089,2.19,pale)
  body.panel([[109,1017],[388,1017],[386,1038],[110,1038]],1.118)
  b.box(-.031,.723,0,.122,1.215,2.137,0x372319)
  for(const s of signs){
    for(const k of [.431,.601,.807]){
      b.cylinder(-.706,s*k,1.375,1.639,.026,bronze,7)
      b.cylinder(-.706,s*k,1.639,1.982,.017,pale,7)
    }
  }
  for(let i=0;i<2;i++){
    const x=-1.858+i*.363
    b.box(x*.5,.072*(i+1),0,-x,.144*(i+1),3.666,0x977758)
    b.box(x+.177,.147*(i+1),0,.375,.018,1.723,0x77252e)
  }
  // Red sanctuary lamp suspended in front of the Pietà.
  b.cylinder(-.473,-.084,3.263,5.111,.009,ebony,5)
  b.lathe(-.473,-.084,[[2.973,.044],[3.041,.169],[3.088,.15],[3.118,.082]],0x98734e,10)
  b.bead(-.473,3.182,-.084,.058,lit(0xe00e24),9,.068)
}

function font(b){
  const pewter=0x898376,edge=0xbbb5a3
  b.cylinder(0,0,.007,.078,.441,0x8d5440,12)
  for(let i=0;i<3;i++){
    b.frame(0,0,2*PI*i/3,()=>{
      b.bead(-.333,.098,0,.073,pewter,7,.045)
      b.beam([-.332,.093,0],[-.207,.469,0],.054,pewter)
      b.bead(-.241,.384,0,.047,pewter,8,.126)
      b.bead(-.272,.462,0,.041,edge,8,.069)
      for(const s of signs){
        b.beam([-.259,.414,s*.056],[-.263,.482,s*.027],.021,edge)
      }
      b.ring(-.305,.702,0,.048,.061,.011,.011,pewter,12)
    })
  }
  b.lathe(0,0,[[.419,.231],[.463,.242],[.742,.31],[.753,.359],[.816,.369],
    [.858,.391],[.896,.407],[.911,.399],[.938,.364],[.969,.323],
    [1.007,.211],[1.061,.116],[1.089,.107],[1.116,.071],[1.144,.047]],pewter,28)
  // Inscriptions and relief on the rim derive from the same font in situ.
  for(let j=0;j<3;j++)b.frame(0,0,j*TAU/3,()=>{
    b.grid(22,4,(u,v)=>{
      const a=(u-.5)*TAU/3,r=mix(.281,.319,v)
      return [-r*Math.cos(a),mix(.507,.718,v),r*Math.sin(a)]
    },'sorrow',(u,v)=>[(177+87*u)/500,1-(1194-52*v)/1197])
    b.grid(22,2,(u,v)=>{
      const a=(u-.5)*TAU/3,r=mix(.378,.4,v)
      return [-r*Math.cos(a),mix(.764,.852,v),r*Math.sin(a)]
    },'sorrow',(u,v)=>[(151+144*u)/500,1-(1112-22*v)/1197])
  })
  for(const h of [.477,.739,.891,.939])b.cylinder(0,0,h,h+.019,h>.8?.403:h>.7?.337:.269,edge,24)
  b.bead(0,1.178,0,.055,edge,8,.093)
}
export function chapels(b){
  b.frame(48.812,-9.903,0,()=>calvary(b))
  b.frame(48.914,9.926,0,()=>sorrow(b))
  b.frame(46.278,9.869,0,()=>font(b))
}
