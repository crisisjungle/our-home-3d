import lenses from './lenses.json'
import cuts from './pontiffs.json'
import {wall} from './wall.js'

// All silhouettes are sampled in the EXIF-corrected photograph coordinates
// of papal.py. A pier, a sleeve, a hand and each seat have separate back
// surfaces. The camera lens is only used to drape the exposed front.
const mix=(a,b,t)=>a+(b-a)*t
const fall=(x,c,r)=>Math.exp(-Math.min(45,((x-c)/r)**2))
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
const tau=2*Math.PI
function section(rows,t){
  const v=t*(rows.length-1),i=Math.min(Math.floor(v),rows.length-2)
  return rows[i].map((x,k)=>mix(x,rows[i+1][k],v-i))
}
function lensPoint(q,x,y,d){
  const a=x-q.centre[0],b=y-q.centre[1],e=d-q.centre[2],r=q.basis
  const z=r[6]*a+r[7]*b+r[8]*e
  const u=-(r[0]*a+r[1]*b+r[2]*e)/z,v=(r[3]*a+r[4]*b+r[5]*e)/z
  const f=q.f*(1+q.lens[2]*(u*u+v*v))
  return [q.width/2+q.lens[0]+u*f,q.height/2+q.lens[1]+v*f]
}
function carver(k,c,side,part){
  const a=wall(k,c,side)
  function sculpt(key,w,h,shape){
    const [ox,oy,sx,sy]=cuts[key]
    k.grid('pontiffs',w,h,(u,v)=>{
      const [x,y,d,p,q,gain=1]=shape(u,v)
      return [...a.point(x,y,d),ox+p*sx,oy+q*sy,gain]
    })
  }
  // Row: elevation, centre, radius, near/far depths, left/right and
  // centreline y on the source plate. Back half has no measured detail.
  function solid(rows,edge=null,N=40,texture=part){
    const n=rows.length-1
    function point(u,v){
      const [y,x,r,d,b,l,h,q]=section(rows,v)
      const t=(u-.5)*tau,s=Math.sin(t),z=Math.cos(t)
      const contact=Math.max(0,z)
      const e=edge?.(s,y,z,x+s*r,d)||[0,0,0]
      const [dx=0,dy=0,dz=0]=e
      const shade=.76+.24*contact+.025*Math.sin(3*t)
      const uv=.5+.5*s*(z>0?1:.96+.04*z)
      const X=x+s*r+dx,Y=y+dy,D=mix(b,d,.5+.5*z)+dz
      const [px,py]=lensPoint(lenses[texture],X,Y,D)
      const weight=limit((z+.14)/.54,0,1)
      const low=rows[n][7],high=rows[0][7]
      return [X,Y,D,mix(mix(l,h,uv),limit(px,l-12,h+9),weight),
        mix(q,limit(py,low-1,high+2),weight),shade]
    }
    sculpt(texture,N,3*n,point)
    for(const top of [0,1]){
      const [y,x,,d,b]=rows[top*n]
      sculpt(texture,N,1,(u,v)=>{
        const p=point(u,top)
        const t=top?v:1-v
        return [mix(p[0],x,t),mix(p[1],y,t),mix(p[2],(b+d)/2,t),p[3],p[4],.65]
      })
    }
  }
  // Symmetric half-octagon. Endpoint pairs in each row are the
  // moulding breaks where the upright front turns onto the bevel and
  // then onto the short return. Do not round those edges away.
  function consoleRows(rows,detail=null){
    for(let i=0;i<5;i++){
      const point=(u,v)=>{
        const [y,w,a,d,b,p,q,A,B,L,R,r,s,t,h,f,g]=section(rows,v)
        const rear=part==='pio'?.143*limit((3.457-y)/.15,0,1):0
        const l=[[-a,rear,L,f],[-a,b,A,t],[-w,d,p,r],[w,d,q,s],[a,b,B,h],[a,rear,R,g]]
        const [x,z,U,V]=l[i].map((k,j)=>mix(k,l[i+1][j],u))
        const [delta=0,dy=0,scale=1]=detail?.(x,y,z,i,u,U,V)||[]
        const C=i<2?-1:i>2?1:0
        // Both sides of a carved corner must displace the *same* point.
        // Ease the bevel direction into its neighbours without rounding
        // the polygon underneath it. The old join exposed the back slab
        // between the leaves in the oblique Piccinino view (3438).
        if(part==='martin'){
          const axis=i===1?u:i===3?1-u:i===2?1:0
          const side=limit(1-axis/.16,0,1),front=limit(1-(1-axis)/.16,0,1)
          const dx=(.76+.24*side)*(1-front)
          const dz=(.692+.308*front)*(1-side)
          const X=x+C*delta*dx,Z=z+delta*dz
          // The flower heads project past the edge of the slab. Carry
          // 3431 around the visible bevels. Keep surveyed coordinates
          // on the short returns obscured by the shields.
          const [p0,q0]=lensPoint(lenses.martin,X,y+dy,Z)
          return [X,y+dy,Z,mix(U,p0,axis),mix(V,q0,axis),scale*(i===2?1:i===1||i===3?.963:.815)]
        }
        return [x+C*delta*(i===1||i===3?.76:1),y+dy,z+(i===2?1:i===0||i===4?0:.692)*delta,U,V,scale*(i===2?1:i===1||i===3?.963:.815)]
      }
      const across=i===2?49:27
      sculpt(part,across,4*(rows.length-1),point)
      // Close hidden surfaces with the marble along their rim.
      for(const v of [0,1]){
        const [y,w,a,d,b]=rows[v*(rows.length-1)]
        sculpt(part,part==='martin'?across:25,2,(u,m)=>{
          const [x,Y,z,U,V]=point(u,v)
          const t=v?m:1-m
          return [x*(1-t),mix(Y,y,t),mix(z,part==='pio'&&y<3.33?.15:.38*d,t),U,V,.64]
        })
      }
    }
  }
  return {...a,sculpt,solid,consoleRows}
}
function pius(k){
  const {box,solid,consoleRows,sculpt}=carver(k,130.586,-1,'pio')
  // The hanging fruit and the paired volutes beneath the three atlantes.
  consoleRows([
    [3.294,.004,.009,.158,.15,286,296,282,299,280,299,901,900,899,898,898,896],
    [3.317,.042,.079,.211,.165,270,305,254,322,245,327,893,891,891,888,887,885],
    [3.344,.054,.103,.237,.175,264,311,246,330,243,333,887,885,877,876,870,868],
    [3.435,.063,.142,.257,.214,257,318,231,348,222,348,836,833,844,840,856,854],
    [3.452,.076,.147,.26,.21,257,318,225,350,220,351,826,823,835,830,847,845],
    [3.468,.078,.155,.257,.208,254,320,222,355,219,355,816,810,823,817,835,833],
    [3.489,.075,.153,.251,.207,256,319,224,353,220,352,804,801,815,810,827,824],
    [3.565,.092,.181,.272,.212,247,322,213,368,209,368,777,771,785,784,796,793],
    [3.684,.131,.229,.38,.29,223,340,189,380,175,392,719,717,739,731,758,754],
    [3.756,.146,.317,.419,.32,206,346,153,399,137,406,660,659,708,703,722,718],
    [3.864,.209,.366,.448,.354,182,363,133,421,121,426,617,605,656,656,690,685],
    [4.108,.234,.404,.619,.415,173,361,104,441,100,445,477,469,551,534,639,619],
    [4.178,.235,.427,.667,.462,167,365,97,455,102,449,452,441,510,502,625,613]
  ],(x,y,d,i,u,p,q)=>{
    const t=fall(y,3.651,.12)
    return [.009*Math.sin(5*Math.PI*u)**2*fall(y,3.389,.044)+.018*t*Math.cos(u*Math.PI*4.7)**2+.011*fall(y,3.751,.119),0,.99]
  })
  // Front and two side figures on the bracket are not mirror copies.
  solid([
    [3.734,.016,.022,.436,.306,258,294,700],
    [3.811,.003,.067,.462,.32,242,299,644],
    [3.852,.001,.087,.514,.33,234,303,617],
    [3.929,.001,.1,.559,.366,227,311,574],
    [3.981,.003,.109,.574,.422,231,316,545],
    [4.011,.002,.058,.574,.48,243,290,527],
    [4.033,-.003,.06,.631,.47,247,289,506],
    [4.082,-.004,.056,.62,.475,245,288,478],
    [4.121,-.003,.032,.575,.435,248,284,469]
  ],(u,y,z)=>[0,0,.009*fall(y,4.046,.021)*fall(u,0,.28)*Math.max(z,0)],32)
  for(const s of [-1,1]){
    const pair=s<0
    const coord=(x,w=0)=>pair?155+x:389+w
    solid([
      [3.695,s*.276,.039,.387,.236,coord(-17,-22),coord(46,28),700],
      [3.766,s*.251,.071,.457,.281,coord(-26,-32),coord(51,35),670],
      [3.858,s*.279,.096,.463,.265,coord(-39,-58),coord(68,36),615],
      [3.943,s*.272,.082,.526,.293,coord(-33,-44),coord(46,29),565],
      [4.017,s*.288,.07,.525,.341,coord(-29,-35),coord(28,24),540],
      [4.043,s*.279,.05,.556,.386,coord(-24,-22),coord(17,15),516],
      [4.088,s*.277,.052,.553,.404,coord(-29,-19),coord(15,20),499],
      [4.113,s*.269,.026,.498,.372,coord(-20,-15),coord(3,15),485]
    ],null,27)
  }
  // Egg moulding, central Medici inscription and the top ogee.
  consoleRows([
    [4.148,.219,.432,.675,.467,167,365,95,458,109,443,455,451,514,496,631,615],
    [4.168,.237,.447,.695,.48,163,368,91,458,108,453,447,443,508,490,625,609],
    [4.181,.237,.454,.698,.485,163,369,89,460,108,455,441,437,503,485,621,606],
    [4.204,.223,.444,.687,.472,170,361,92,454,108,453,431,426,486,476,605,591],
    [4.217,.228,.453,.693,.478,167,366,91,456,106,455,427,421,484,469,599,585],
    [4.236,.215,.442,.659,.469,174,361,94,451,104,451,419,415,478,464,593,576],
    [4.308,.22,.44,.657,.451,174,357,91,445,103,447,401,397,463,451,571,556],
    [4.413,.239,.454,.673,.481,169,363,90,446,99,446,365,356,432,412,552,532],
    [4.485,.251,.469,.687,.49,164,371,86,451,99,452,344,332,414,393,530,515],
    [4.519,.258,.478,.725,.498,161,378,85,455,92,458,337,320,403,381,521,509],
    [4.531,.261,.474,.74,.502,158,381,83,457,92,457,333,319,400,378,521,507],
    [4.538,.278,.529,.763,.513,153,383,60,482,82,478,316,306,394,372,519,505],
    [4.554,.288,.537,.778,.519,151,387,54,489,79,484,309,298,391,371,516,503],
    [4.57,.29,.551,.787,.522,147,392,53,490,78,486,304,290,389,369,514,502],
    [4.586,.29,.555,.802,.528,144,395,49,494,78,487,299,283,386,366,514,501],
    [4.61,.294,.568,.823,.542,143,396,46,495,79,487,285,268,382,362,513,498]
  ],(x,y,d,i,u,p,q)=>{
    const f=fall(y,4.355,.096)
    return [f*(.012+.023*fall(p,267,45)+.019*Math.abs(Math.cos(p*.123)))+
      .009*fall(y,4.181,.014)*Math.sin(p*.337)**2,0,.91+.073*f]
  })
  // Truncated octagonal chair on the upper deck.
  box('stone',0,4.601,.257,.786,.498,.463,0x8b8176)
  box('stone',0,5.044,.182,.742,.076,.298,0xb1a897)
  box('stone',0,5.118,.116,.75,.441,.176,0xa99680)
  // Long falling folds, bent knees, cope, stole and the narrow collar.
  solid([
    [4.595,.006,.38,.717,.092,141,392,274],
    [4.632,.009,.392,.741,.068,146,397,270],
    [4.744,.017,.381,.747,.076,150,401,261],
    [4.821,.02,.375,.729,.081,146,396,254],
    [4.917,.029,.379,.67,.085,147,392,249],
    [5.023,.019,.396,.654,.066,142,407,226],
    [5.104,.005,.398,.633,.067,148,404,208],
    [5.232,.001,.377,.605,.082,161,399,187],
    [5.321,.002,.361,.598,.083,172,390,179],
    [5.372,-.002,.336,.528,.089,176,386,175],
    [5.456,-.016,.292,.462,.083,180,328,194],
    [5.613,-.026,.291,.413,.082,183,321,181],
    [5.724,-.04,.223,.379,.103,203,298,161],
    [5.795,-.046,.119,.359,.124,216,274,151],
    [5.919,-.074,.071,.347,.142,226,266,137]
  ],(s,y,z,x,d)=>{
    const front=Math.max(0,z),fold=fall(y,4.866,.328),k=fall(Math.abs(s),.67,.291)
    const crease=Math.sin(s*21+Math.sin(y*5.9))*.016+Math.cos(s*15+y*6)*.015
    const rise=fall(y,5.261,.218)
    return [0,k*fall(y,5.36,.141)*.052,front*(fold*crease+rise*(k*.179-.031)+
      .021*fall(y,5.197+.246*s*s,.04)+.026*fall(y,5.646+.107*s*s,.053))]
  },76)
  // Left (image right) arm disappears into the fold of the cloak.
  solid([[4.616,.385,.047,.375,.076,378,429,274],
    [4.828,.388,.062,.386,.069,381,421,269],
    [5.123,.382,.067,.427,.053,376,412,255],
    [5.219,.381,.065,.423,.044,376,414,233],
    [5.335,.362,.071,.482,.088,374,415,220],
    [5.419,.339,.077,.501,.133,362,410,214],
    [5.444,.341,.056,.469,.185,368,401,208]],null,24)
  // His right forearm is clear of the shoulder. The index and thumb
  // are distinct in the two July details; the gap is real geometry.
  solid([
    [5.303,-.305,.078,.48,.131,118,195,231],
    [5.345,-.353,.082,.514,.168,119,185,214],
    [5.428,-.369,.074,.535,.341,120,176,198],
    [5.55,-.358,.064,.589,.442,124,175,161],
    [5.636,-.343,.062,.622,.463,132,174,138],
    [5.713,-.328,.058,.644,.487,139,176,114],
    [5.764,-.324,.041,.633,.521,146,174,105],
    [5.812,-.319,.051,.641,.536,146,180,96],
    [5.866,-.32,.04,.666,.579,149,176,83],
    [5.906,-.328,.028,.681,.61,148,165,64],
    [5.916,-.318,.01,.669,.631,153,162,58]
  ],(s,y,z)=>[0,0,fall(y,5.642,.133)*Math.sin(y*183+s*.9)*.004],29)
  solid([[5.752,-.31,.02,.621,.548,160,179,95],
    [5.82,-.282,.019,.604,.548,171,185,89],
    [5.857,-.288,.011,.583,.542,172,182,82]],null,18)
  // A closer photograph (4379) records the nostrils, crown and lower
  // jaw better than the full-length view. Keep the tilt of the head.
  solid([
    [5.791,-.065,.061,.311,.133,260,332,167],
    [5.859,-.069,.07,.34,.125,250,329,151],
    [5.893,-.072,.085,.359,.138,251,319,145],
    [5.921,-.072,.091,.394,.137,245,318,136],
    [5.956,-.082,.099,.422,.137,240,308,121],
    [5.996,-.093,.109,.438,.141,237,302,111],
    [6.024,-.094,.105,.449,.142,232,304,99],
    [6.057,-.103,.111,.444,.144,228,301,88],
    [6.072,-.109,.126,.452,.135,222,297,81],
    [6.116,-.117,.105,.455,.151,227,295,72],
    [6.155,-.126,.089,.461,.16,232,287,62],
    [6.178,-.126,.053,.46,.224,247,278,56],
    [6.211,-.124,.007,.407,.279,257,264,55]
  ],(s,y,z,x)=>{
    const a=Math.abs(s),t=Math.max(z,0)
    const nose=.035*fall(s,.061,.203)*fall(y,5.994,.032)+.012*fall(s,.049,.165)*fall(y,6.026,.043)
    const cheek=.021*fall(a,.516,.272)*fall(y,5.989,.029)
    const lip=.011*fall(a,.103,.21)*fall(y,5.949,.008)
    const fillet=.005*Math.cos(52*s)*fall(y,6.106,.068)
    return [0,.005*s*fall(y,6.055,.118),t*(nose+cheek+lip+fillet-.008*fall(a,.46,.287)*fall(y,6.02,.012))]
  },64,'face')
}
function martin(k){
  const {sculpt,solid,box,consoleRows,rod,panel}=carver(k,129.242,1,'martin')
  // Deep square niche, canopy and the rosette border. The support
  // descends on either side of the white vine bracket.
  box('stone',0,4.628,.022,1.682,3.473,.096,0xcfc0ab)
  box('stone',0,7.907,.118,1.647,.19,.269,0xc9b39a)
  for(const sign of [-1,1]){
    const right=sign>0
    const X0=right?.651:-.806
    box('stone',sign*.738,4.998,.133,.173,3.11,.287,0x94826b)
    sculpt('martin',14,93,(u,v)=>{
      const e=fall(u,.045,.065)+fall(u,.939,.064)
      const d=.288+.036*e+.026*Math.sin(46*v)**2*fall(u,.5,.26)
      // The camera was looking up. A linear texture stretch moves the
      // rosettes by over 40 guide pixels in the middle of each upright.
      const x=X0+.155*u,y=4.975+v*3.122
      return [x,y,d,...lensPoint(lenses.martin,x,y,d),.961]
    })
    for(const v of [-1,1])rod('stone',[[sign*.735+v*.079,4.984,.302],[sign*.735+v*.079,8.094,.309]],.011,0xd0b699)
    // A carved floral stop beside the Piccinino inscription. The small
    // rounded seats in 3430/3438 span about 95 mm on top of the lip.
    const texture=(a,b)=>right?[a+434,b+434]:[a,b]
    solid([
      [4.657,sign*.824,.048,.122,.058,...texture(67,95),754],
      [4.671,sign*.824,.046,.127,.058,...texture(68,94),749],
      [4.688,sign*.822,.029,.143,.066,...texture(72,90),742],
      [4.694,sign*.819,.015,.168,.09,...texture(76,88),737],
      [4.713,sign*.813,.038,.209,.082,...texture(69,94),726],
      [4.753,sign*.809,.066,.227,.062,...texture(62,102),710],
      [4.824,sign*.804,.087,.257,.054,...texture(56,114),693],
      [4.896,sign*.79,.107,.278,.052,...texture(53,117),674],
      [4.983,sign*.788,.118,.315,.026,...texture(54,118),665],
      [5.002,sign*.781,.132,.344,.032,...texture(53,118),659],
      [5.029,sign*.777,.113,.317,.035,...texture(56,115),655],
      [5.057,sign*.769,.066,.213,.038,...texture(67,105),650]
    ],(s,y,z)=>[0,0,.013*Math.sin(11*s)*Math.cos(33*y)*Math.max(0,z)],26)
  }
  sculpt('martin',54,9,(u,v)=>[1.615*(u-.5),7.83+v*.286,
    .322+.036*fall(v,.174,.039)+.018*fall(v,.87,.067)+.02*fall(v,.564,.277)*Math.cos(u*26)**2,
    132+329*u,106-47*v,.925])
  // The darker, streaked part of the back stops behind the tiara.
  // 3431 records the unobscured stone above the head at rows 139–203.
  // The return below that strip retains the local marble finish.
  // The return behind the shoulders has no horizontal joint in either
  // photograph. Map the interior of one course from candoglia.webp.
  box('stone',0,5.682,.069,1.255,1.611,.026,0xbcb5a6)
  panel('stone',0,5.682,.085,1.255,1.611,0xbcbab1,[.165,.071,.416,.728])
  sculpt('martin',48,10,(u,v)=>[(u-.5)*1.255,7.293+v*.549,.085,
    mix(218,368,u),mix(203,139,v),.924])
  // Inner moulding returns. Keep the sides at the wall projection, not
  // on the face of the figure.
  for(const s of [-1,1]){
    sculpt('martin',4,22,(u,v)=>[s*(.54+.117*u),5.383+v*2.451,.092+u*.193,
      (s>0?403:185)+s*24*u,506-391*v,.824])
    // The two hanging folds in 3430/3431 flare at the end of the
    // upper lappet, then narrow into the long tails. Only the front
    // is visible. Return each side into the recess behind the relief.
    const fold=(y,x,r,d,u,v,q)=>[y,s*x,r,d,.074,...(s<0?[u,v]:[590-v,590-u]),q]
    solid([
      fold(6.86,.464,.011,.153,188,204,286),
      fold(7.022,.442,.032,.18,186,208,254),
      fold(7.119,.439,.055,.215,185,211,233),
      fold(7.152,.441,.058,.244,184,213,228),
      fold(7.217,.43,.049,.238,186,216,215),
      fold(7.292,.424,.063,.247,184,219,202),
      fold(7.347,.413,.068,.281,183,221,191),
      fold(7.406,.421,.076,.268,183,222,179),
      fold(7.49,.425,.065,.267,185,218,165),
      fold(7.696,.425,.05,.212,191,216,140),
      fold(7.754,.424,.035,.196,194,215,133)
    ],(u,y,n)=>[0,0,.009*Math.sin(9*u)*Math.max(0,n)*fall(y,7.39,.27)],19)
  }
  // Foliage and the two shields occur on the bevels. Their fronts
  // follow a different profile from the narrower lower register.
  consoleRows([
    [4.653,.231,.289,.11,.079,227,367,213,390,194,413,751,754,750,753,747,751],
    [4.731,.283,.412,.221,.117,216,382,185,409,176,423,724,727,736,736,737,739],
    [4.902,.347,.478,.314,.191,204,399,174,424,160,445,678,685,702,705,716,720],
    [4.971,.37,.486,.351,.245,198,404,168,433,159,446,652,654,677,678,696,699],
    [4.992,.377,.493,.354,.26,201,408,171,432,157,446,649,649,672,673,692,694],
    [5.004,.39,.502,.356,.268,197,409,169,436,156,449,644,645,670,670,690,692],
    [5.017,.397,.511,.361,.271,196,407,167,437,150,451,640,642,665,667,687,689],
    [5.046,.405,.529,.371,.289,195,405,163,436,149,456,635,634,652,650,673,674],
    [5.063,.405,.544,.38,.283,195,406,159,443,146,459,629,629,647,645,670,668],
    [5.095,.421,.579,.381,.296,191,411,148,457,131,468,622,625,642,642,661,663],
    [5.287,.445,.671,.508,.382,187,419,125,478,119,475,553,556,595,591,618,613],
    [5.338,.483,.696,.566,.407,179,423,119,486,115,469,536,538,568,560,596,592],
    [5.361,.486,.707,.573,.418,175,425,118,487,116,469,529,531,562,557,588,584],
    [5.392,.488,.713,.592,.421,172,429,119,488,123,467,523,525,552,551,580,574],
    [5.423,.497,.718,.59,.427,169,431,117,494,128,468,518,517,544,546,578,572],
    [5.444,.493,.718,.593,.431,169,431,117,494,128,468,509,511,540,541,574,569],
    [5.506,.466,.636,.579,.396,177,424,148,455,134,457,484,489,516,516,552,558],
    [5.545,.464,.589,.559,.393,178,423,164,439,139,459,477,478,508,509,541,542]
  ],(x,y,d,i,u,p,q)=>{
    const bud=(v,y,r)=>fall(p,v,r)*fall(q,y,r)*.048
    const dt=.016*Math.sin(.074*p+.163*q)*Math.cos(q*.134)*(.65+Math.sin(.164*q)*.35)
    let h=0
    if(y<4.97||y>5.08&&y<5.329)h=dt+bud(215,610,19)+bud(383,613,19)+bud(302,735,16)+.018
    if(i===1||i===3)h+=.051*fall(y,5.189,.101)*fall(u,.57,.41)*limit(Math.min(u,1-u)/.16,0,1)
    // Relief runs back into the top step, so the underside is hidden.
    return [h*limit((y-4.664)/.067,0,1),0,.972]
  })
  box('stone',0,5.482,.142,.907,.881,.281,0x8e7e73)
  for(const s of [-1,1]){
    const X=s*.43
    box('stone',X,5.476,.324,.13,.572,.309,0xb59b86)
    solid([[5.464,X,.061,.539,.211,...(s<0?[180,207]:[395,425]),474],
      [5.612,X,.069,.551,.218,...(s<0?[176,211]:[395,428]),448],
      [5.952,X,.072,.594,.271,...(s<0?[177,211]:[394,428]),403],
      [6.016,X,.067,.595,.284,...(s<0?[174,209]:[392,425]),387],
      [6.073,X,.049,.516,.294,...(s<0?[184,209]:[390,417]),377],
      [6.383,X,.038,.351,.147,...(s<0?[181,207]:[388,419]),318],
      [6.494,X,.018,.279,.113,...(s<0?[187,213]:[386,410]),307]],null,28)
  }
  solid([
    [5.47,.003,.375,.548,.115,215,393,483],
    [5.54,-.01,.383,.581,.115,208,392,472],
    [5.59,.0,.374,.61,.116,216,389,464],
    [5.723,.0,.371,.587,.138,220,387,451],
    [5.935,.0,.364,.597,.124,221,386,417],
    [6.058,.0,.38,.553,.119,223,388,388],
    [6.16,.0,.379,.518,.108,219,384,361],
    [6.256,.0,.351,.498,.121,217,378,348],
    [6.373,-.01,.344,.473,.097,213,377,332],
    [6.487,-.014,.331,.491,.113,211,370,312],
    [6.555,-.014,.318,.421,.121,214,369,300],
    [6.604,-.014,.229,.41,.141,240,345,291],
    [6.63,-.01,.133,.37,.13,264,319,282],
    [6.782,-.006,.092,.365,.139,270,310,263]
  ],(s,y,z,x)=>{
    const lower=fall(y,5.976,.417),front=Math.max(z,0)
    const knee=fall(Math.abs(s),.57,.263)
    const depth=lower*(.014*Math.sin(s*18+y*2)+.019*Math.cos(s*27-y*3))+
      knee*.133*fall(y,6.093,.28)+.035*fall(y,6.18+.231*s*s,.035)+
      .037*fall(y,5.756+.176*s*s,.039)
    return [0,.038*knee*fall(y,6.12,.23),front*depth]
  },75)
  solid([
    [6.565,-.018,.074,.389,.137,266,323,295],
    [6.664,-.016,.108,.427,.14,266,320,277],
    [6.71,-.006,.094,.465,.129,271,316,274],
    [6.745,-.001,.103,.468,.132,270,315,265],
    [6.804,-.003,.122,.474,.132,267,318,249],
    [6.888,-.007,.112,.463,.126,271,317,236],
    [6.907,-.01,.125,.465,.127,267,321,233],
    [6.939,-.011,.107,.428,.119,269,317,230],
    [6.986,-.012,.097,.435,.133,271,313,225],
    [7.055,-.012,.084,.422,.142,276,311,218],
    [7.094,-.012,.052,.353,.173,282,306,214],
    [7.121,-.012,.01,.309,.262,288,299,211]
  ],(s,y,z)=>{
    const a=Math.abs(s)
    const eye=fall(a,.428,.272)*fall(y,6.831,.014)*.021
    const brow=fall(a,.433,.271)*fall(y,6.851,.015)*.017
    const nose=fall(s,-.039,.22)*fall(y,6.794,.044)*.036
    const lip=fall(s,-.061,.34)*fall(y,6.731,.009)*.014
    const jewels=.005*Math.sin(21*s)**2*fall(y,7.02,.098)
    return [0,0,Math.max(z,0)*(jewels+nose+lip+brow-eye)]
  },49)
  solid([
    [6.248,-.284,.051,.418,.181,201,259,362],
    [6.303,-.297,.066,.485,.192,202,262,349],
    [6.422,-.272,.103,.583,.263,207,255,317],
    [6.519,-.259,.063,.671,.425,221,256,281],
    [6.611,-.234,.062,.69,.516,229,258,263],
    [6.714,-.216,.048,.703,.568,239,262,247],
    [6.779,-.207,.034,.722,.611,246,259,227],
    [6.803,-.205,.017,.691,.633,249,256,224]
  ],(s,y,z)=>[0,0,fall(y,6.481,.112)*Math.sin(y*149+s*.82)*.006],28)
  solid([[6.194,.294,.081,.454,.184,350,390,371],
    [6.295,.308,.076,.504,.28,351,396,358],
    [6.384,.338,.074,.565,.292,355,395,338],
    [6.479,.346,.054,.598,.416,362,391,306],
    [6.567,.337,.039,.603,.455,367,388,291],
    [6.619,.326,.018,.552,.492,373,382,276]],null,26)
  rod('stone',[[.368,6.027,.531],[.336,6.184,.539],[.347,6.334,.544],[.352,6.487,.547],[.364,6.578,.565]],.01,0x817368)
}
function carcano(k){
  const {sculpt,frame,box,rod}=carver(k,135.452,-1,'carcano')
  box('stone',0,3.29,.032,1.46,2.4,.076,0xb5a991)
  frame(0,3.55,.073,1.12,1.947,.072,.091,'stone',0x988470)
  frame(0,3.343,.069,1.39,2.294,.043,.086,'stone',0xa9957f)
  box('stone',0,3.278,.084,1.527,.056,.182,0xb8aaa0)
  // The dark inscription, slab and outer moulding do not occupy one
  // plane. Use the four measured corners of each part of the plaque.
  function slab(x,y,w,h,d,corners,g,steps=4){
    sculpt('carcano',steps,steps,(s,t)=>{
      const [a,b,c,m]=corners
      const loc=i=>mix(mix(a[i],b[i],s),mix(m[i],c[i],s),t)
      return [x+w*(s-.5),y+t*h,d,loc(0),loc(1),g]
    })
  }
  slab(0,3.33,1.394,2.313,.071,[[199,457],[385,451],[373,197],[194,204]],.94,14)
  slab(0,3.553,1.12,1.939,.113,[[223,431],[366,425],[349,221],[218,226]],1.08,12)
  box('stone',0,5.647,.058,1.521,.058,.149,0xb8a490)
  for(const d of [.35,.396])for(const s of [-1,1]){
    const p=[.228,.237,.278,.353,.438,.554,.597,.641,.619,.557,.511,.51,.548]
    const y=[.39,.274,.18,.097,.064,.068,.103,.157,.209,.214,.185,.14,.136]
    rod('stone',p.map((u,i)=>[s*u,5.705+y[i],d*.384-(i%2)*.001]),d*.108,0x41382f)
  }
  solidHeraldry()
  function solidHeraldry(){
    const rows=[
      [5.689,.102,270,297,196],[5.764,.189,255,310,189],
      [5.875,.23,248,314,176],[5.934,.279,243,318,166],
      [6.056,.261,245,315,149],[6.194,.254,246,312,137],
      [6.332,.194,253,303,125],[6.399,.11,265,295,121],
      [6.46,.032,267,277,119]
    ]
    sculpt('carcano',46,51,(u,v)=>{
      const [y,r,a,b,q]=section(rows,v)
      const t=tau*(u-.5),x=Math.sin(t)
      const cut=.991+.052*Math.sin(v*Math.PI*11)+.019*Math.sin(18*x)
      return [r*x*cut,y,.108+.113*Math.cos(t)+.026*Math.sin(9*x)**2*Math.sin(5*v)**2,
        mix(a,b,.5+x*.5),q,1.52]
    })
  }
}
export function pontiffs(k,s){
  if(s<0){
    pius(k)
    carcano(k)
  }else martin(k)
}
