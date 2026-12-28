// Sculptures in the first five bays of the outer south aisle. Guide
// coordinates refer to each site's own photograph at 500 px wide. A
// depth is measured from the face of the wall towards the observer.
import {pierPlate} from './monuments.js'
import {viscontiLid,viscontiUV,viscontiCapital,supports,viscontiPlinth,viscontiCase} from './visconti.js'
import data from './west.json' with {type:'json'}

const mat='naveWest',tau=2*Math.PI
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.max(0,Math.min(1,x))
const granite=0xaba6a3,marble=0xcbbda8,brown=0x74604c,copper=0x9f5b3a

function station(k,n,gain,view=n){
  const [camera,guide,offset]=data.views[view],key='plate'+view
  const p=pierPlate(k,n,mat,data.plates,key,camera,guide,gain,offset)
  const {point,at,front,uv}=p
  // Close an irregular front all the way back to the inner face.
  // The arc knots are also used for the returns, avoiding gaps when
  // seen from an oblique angle.
  function relief(outline,d,back,col=marble,texture=front){
    const mid=[0,1].map(i=>outline.reduce((s,v)=>s+v[i],0)/outline.length)
    const count=outline.length
    k.grid(mat,count,1,(u,v)=>{
      const [a,b]=outline[Math.round(u*count)%count]
      return texture(mix(mid[0],a,v),mix(mid[1],b,v),d)
    })
    if(d===back)return
    k.grid('stone',count,1,(u,v)=>{
      const [a,b]=outline[Math.round(u*count)%count]
      const [x,y]=at(a,b,d)
      return [...point(x,y,mix(d,back,v)),u*1.25,v*.3,1-.32*v]
    },col)
  }
  function medallion(x,y,r,h,d,back,col,texture){
    const outline=Array.from({length:24},(_,i)=>{
      const a=tau*i/24
      return [x+r*Math.cos(a),y+h*Math.sin(a)]
    })
    relief(outline,d,back,col,texture)
  }
  // Profile sampled from successive horizontal cuts of the photograph.
  // The outer rims remain against the support while the central ridges,
  // heads and drapery project from the plane of the relief.
  function figure(rows,plane,sample=front,depths=12){
    k.grid(mat,depths,rows.length-1,(u,v)=>{
      const [r,l,h,d]=rows[Math.round(v*(rows.length-1))]
      const radius=Math.sqrt(Math.max(0,4*u*(1-u)))
      return sample(mix(l,h,u),r,plane+.0008+d*radius)
    })
  }
  // Project a secondary photograph onto a smaller area of the relief.
  function inset(key,a,b,t,r,g=gain){
    return (s,y,d)=>[...point(...at(s,y,d)),...uv(key,(s-a)/(b-a),(r-y)/(r-t),g)]
  }
  // The ICCD measured dimensions take precedence over a slight
  // perspective skew of the photographic guide.
  function face(u,y,d,w,h,a,b,t,r,l=gain){
    k.grid(mat,1,1,(s,v)=>[...point(u+(s-.5)*w,y+h*v,d),
      ...uv(key,(mix(a,b,s)-guide[0])/guide[2],1-(mix(r,t,v)-guide[1])/guide[3],l)])
  }
  return {...p,relief,medallion,figure,inset,face}
}

function ariberto(k){
  const {strip,face,slab,medallion,figure,point,uv,at}=station(k,1,1.96)
  const speckle=(u,v,l=2.1)=>uv('plate1',.115+.782*u,.213+.132*v,l)
  // ICCD 0303268537. The slab rests on four short granite feet.
  // Use the white/grey granite of the photograph for the four visible
  // fasciae and darker granite on the returns beneath the coffin.
  strip(0,0,1.018,2.3,.32,1.018,granite)
  face(0,0,1.02,2.3,.32,43,477,697,755)
  strip(0,.304,1.014,2.26,.023,1.005,granite)
  for(const s of [-1,1]){
    const x=s*.936
    for(const z of [.304,.987]){
      strip(x,.316,z,.284,.438,.276,granite)
      strip(x,.318,z+.013,.304,.016,.296,granite)
      strip(x,.718,z+.013,.31,.038,.303,granite)
    }
    const a=s<0?55:411
    face(x,.322,.989,.284,.41,a,a+51,620,692)
  }
  strip(0,.73,.998,2.239,.704,.987,granite)
  face(0,.734,1,2.239,.7,48,467,491,615)
  strip(0,1.416,.994,2.241,.034,.975,0x726961)
  strip(0,1.447,1.015,2.3,.116,1.015,granite)
  face(0,1.447,1.017,2.299,.116,41,472,466,484)
  // Low pitched lid with the rounded acroteria at its four corners.
  for(const s of [-1,1]){
    const ridge=d=>[1.8-(d-.51)*.46*s,d]
    k.grid(mat,4,2,(u,v)=>[...point((u-.5)*2.292,...ridge(.51+.506*s*v)),...speckle(u,v,2.43)])
    k.grid(mat,4,1,(u,v)=>[...point(s*1.146,1.56+.24*(1-Math.abs(2*u-1))*v,.003+1.01*u),...speckle(u,v)])
    k.grid(mat,1,1,(u,v)=>[...point(s*1.122,.734+.68*v,.009+.99*u),...speckle(.15+.58*u,v)])
    k.grid(mat,1,1,(u,v)=>[...point(s*1.152,.32*v,1.016*u),...speckle(.26+.61*u,v)])
    for(const d of [.133,.876]){
      k.grid(mat,12,5,(u,v)=>{
        const a=Math.PI*u
        return [...point(s*.999+.143*Math.cos(a),1.549+.141*Math.sin(a),d+(v-.5)*.261),...speckle(u*.25,v*.717)]
      })
      for(const dir of [-1,1])k.grid(mat,12,1,(u,v)=>{
        const a=Math.PI*u
        return [...point(s*.999+v*.143*Math.cos(a),1.549+v*.141*Math.sin(a),d+dir*.131),...speckle(.71+u*.22,v)]
      })
    }
  }

  // Paired nineteenth-century inscriptions and the replica of
  // Ariberto's processional cross. The original is held by the museum.
  for(const [a,b] of [[60,202],[297,441]]){
    slab(a-2,b+2,199,409,.103,-.014,0x8a7560)
    slab(a+2,b-2,201,406,.146,.102)
    for(const s of [a+17,b-17])for(const r of [216,389]){
      const [u,y]=at(s,r,.149)
      strip(u,y-.032,.159,.063,.065,.014,0x9f8258,'alloy')
      medallion(s,r,4,4,.168,.153,0x6f5e47)
    }
  }
  const gilt=0x916736
  slab(219,275,24,394,.186,-.014,gilt)
  slab(109,387,114,171,.188,-.014,gilt)
  for(const [x,y,r] of [[245,26,16],[220,52,16],[273,52,16],
    [134,116,16],[111,144,16],[135,169,15],[358,115,16],
    [383,142,17],[359,169,15],[229,385,16],[278,386,16],[252,411,16]]){
    medallion(x,y,r,r,.189,.061,gilt)
  }
  slab(226,279,381,411,.186,.055,gilt)
  for(const [x,y,r] of [[233,49,10],[257,49,10],[245,131,23],[251,338,17]]){
    medallion(x,y,r,r,.199,.187,gilt)
  }
  // Repoussé work, modelled in shallow relief including the hands,
  // parted feet and the changing profile along the ribs.
  figure([[121,230,258,.02],[128,224,260,.055],[139,225,263,.079],
    [152,229,263,.099],[161,224,267,.082],[180,229,264,.068],[195,221,272,.086],
    [207,225,269,.092],[229,231,265,.065],[248,233,264,.075],[256,230,268,.061],
    [272,236,265,.051],[304,241,261,.034],[319,241,260,.031],
    [337,228,272,.035],[344,232,269,.021]],.197)
  for(const side of [-1,1]){
    k.grid(mat,13,7,(u,v)=>{
      const a=.5*Math.PI+u*1.65
      const s=244+side*(15+85*u)
      const row=155-25*u-4*Math.sin(a)+(v-.5)*(14+6*(1-u))
      return [...point(...at(s,row,.19+.049*Math.sqrt(4*v*(1-v)))),
        ...uv('plate1',(s-33)/449,1-row/761,1.93)]
    })
  }
  // Small shield at the left, located from Dall'Orto IMG 6931.
  // The 1386 inscription is a separate frontal photograph, no text
  // typeset over the original stone.
  const ribs=[[0,1],[.66,1],[.68,.735],[.79,.58],[.94,.5],[1,.468]]
  k.grid(mat,2,ribs.length-1,(u,v)=>{
    const [h,w]=ribs[Math.round((1-v)*(ribs.length-1))]
    return [...point(-2.448+.308*(u-.5)*w,1.698-h*.255,.009),
      ...uv('foundation',.5+(u-.5)*w,1-h,2.14)]
  })
}

export function visconti(k){
  const carving=station(k,2,1.74)
  const {point}=carving
  // Shared red tomb of Ottone and Giovanni. The two columns have
  // separate bases; the open bay beneath the coffin remains traversable
  // by sight. Datum and rise are tied to the three lancets behind it.
  for(const side of [-1,1]){
    const [x,d,neck]=supports[side<0?0:1]
    const foot=side<0?'baseL':'baseR'
    viscontiPlinth(k,point,x,d,side,foot)
    const moulding=[
      [.159,.294],[.173,.306],[.196,.307],[.226,.298],[.24,.279],
      [.251,.246],[.265,.22],[.275,.213],[.284,.207],[.293,.201],
      [.303,.202],[.313,.214],[.326,.213],[.34,.199],[.354,.188],
      [.36,.182],[.419,.181],[1.5,.177],[2.671,.165],
      [2.69,.172],[2.699,.19],[2.71,.202],[2.724,.203],[2.734,.194]
    ]
    // Use the red breccia between the arrises as a continuous radial
    // sample, keeping the flash hotspot out of the back of each shaft.
    k.grid('visconti',48,14,(u,v)=>{
      const [y,r]=moulding[Math.round(v*14)]
      const s=Math.sin(tau*u),c=Math.cos(tau*u)
      const t=.5+(side<0?-.026:-.067)+r*s*1.221
      const h=.061+(.354-y)*2.842-.108*(1-Math.abs(c))
      return [...point(x+r*s,y,d+r*c),...viscontiUV(foot,t,h,2.29*(.81+.18*c))]
    })
    k.grid('visconti',48,moulding.length-15,(u,v)=>{
      const [level,r]=moulding[14+Math.round(v*(moulding.length-15))]
      const y=level+Math.min(1,Math.max(0,(level-.354)/2.301))*(neck-2.734)
      const a=tau*u,S=Math.sin(a),C=Math.cos(a)
      const t=.5+.49*S,h=.046+.927*(1-clamp((y-.355)/2.388))
      return [...point(x+r*S,y,d+r*C),...viscontiUV(side<0?'east':'west',t,h,3.21*(.893+.106*C+(y>2.687?.142:0)))]
    })
    viscontiCapital(k,point,x,d,side,neck)
  }

  // IMG 6927 for the closer lettering, 3303 for the right column.
  // Both have the same registration on this single physical plane.
  viscontiCase(k,carving)
  viscontiLid(k,carving)
}

function registerOfBishops(k){
  const {slab,at,point,figure,relief,medallion,inset}=station(k,3,1.61)
  // The uninterrupted photograph is the authority for all names and
  // dates, including the empty lower part in the right-hand register.
  slab(15,481,76,598,.101,-.009,0x8f755c)
  for(const [a,b] of [[35,157],[188,309],[340,462]]){
    slab(a,b,139,592,.135,.101)
    slab(a-3,b+3,590,601,.183,.086)
    slab(a-5,b+5,598,608,.218,.086)
    slab(a,b,141,163,.157,.131)
    for(const y of [153,158])slab(a+4,b-4,y,y+1,.164,.154)
  }
  for(const [a,b] of [[8,36],[157,189],[308,340],[461,489]]){
    slab(a,b,133,598,.164,.077)
    slab(a,b,561,597,.224,.163)
    slab(a-1,b+1,595,602,.233,.133)
    slab(a-1,b+1,133,142,.213,.143)
    for(let j=0;j<3;j++){
      const x=a+4+(b-a-8)*j/2
      const [u,y]=at(x,561,.195)
      const [,Y]=at(x,143,.195)
      const [X,,Z]=point(u,y,.193)
      k.lathe('baseCourse',X,Z,[[y,.024],[y+.023,.026],[y+.061,.019],
        [Y-.04,.019],[Y-.022,.023],[Y,.027]],8,j===1?0x9c836b:0xcbbaa1)
    }
    const m=(a+b)*.5
    relief([[a,562],[m,554],[b,562],[b,569],[a,569]],.232,.175)
  }
  // Lintel, little central keys, and the crossed insignia above it,
  // cropped by the frontal plate but present on the photograph of 6922.
  slab(11,487,77,138,.158,.087)
  for(const [a,b,t,r,d] of [[13,485,133,140,.184],[11,488,73,81,.197],
    [8,493,65,74,.233],[4,495,53,67,.221],[6,493,48,54,.263]]){
    slab(a,b,t,r,d,-.008)
  }
  for(const s of [-1,1]){
    const x=250+s*77
    relief([[x-16,46],[x+14,46],[x+12,55],[x,63],[x-16,53]],.277,.137)
  }
  const emblem=inset('mitre',169,330,-53,63,2.73)
  relief([[198,45],[207,25],[226,19],[222,-23],[231,-36],[267,-37],[277,-22],
    [276,19],[290,27],[298,44],[286,59],[211,59]],.284,.054,brown,emblem)
  medallion(236,-20,13,12,.301,.26,brown,emblem)
  medallion(261,-20,13,12,.301,.26,brown,emblem)
  figure([[-9,220,276,.025],[8,217,283,.049],[29,210,289,.041],
    [48,223,277,.022],[56,225,269,.012]],.284,emblem)
}

const robeCuts=[
  // Successive left/right contours on each of Dall'Orto's six details.
  // Heights run from the mitre or hair to the bracket under the feet.
  [59,84,50,86,38,105,5,114,18,116,22,118,31,108,22,122],
  [50,76,39,81,19,98,11,118,28,122,37,113,38,107,7,107],
  [43,78,42,84,27,112,16,123,18,122,27,119,39,108,14,127],
  [46,74,39,79,31,103,7,117,4,115,12,103,24,108,7,126],
  [48,77,41,86,23,109,4,125,9,122,24,111,27,111,8,122],
  [47,64,40,71,22,108,12,119,17,120,23,119,27,113,17,125]
]

// Lissoni, SIRBeC 3a010-0007165: the end face has a single, unusually
// narrow niche. The photograph confirms its silhouette, not facial detail.
// Keep both returns in stone without duplicating any of the six front saints.
function endNiche(k,station,side){
  const center=.343
  const pt=(x,y,d=0)=>station(side*(1.324+d),y,center-side*x)
  const edge=0xc3ad92,dark=0x826f5c
  const trim=(nodes,r,c=edge)=>k.rib('stone',nodes.map(n=>pt(...n)),r,c,7)
  k.grid('stone',12,6,(u,v)=>{
    const t=u*2-1
    return [...pt(.289*t,1.831+v*1.012,.006+.019*t*t),.173*u,.335*v,.89-.35*v]
  },0x9b8467)
  for(const s of [-1,1]){
    for(const off of [-1,1])trim([[s*.223+off*.018,1.86,.04],[s*.218+off*.018,2.484,.045]],.011)
    trim([[s*.222,1.843,.057],[s*.222,1.969,.057],[s*.217,2.501,.058],
      [s*.217,2.637,.056],[s*.217,2.814,.046]],[.044,.032,.026,.019,.008])
  }
  for(const [d,r] of [[.061,.019],[.035,.01]]){
    const arc=Array.from({length:29},(_,j)=>{
      const t=Math.cos(j*Math.PI/28)
      return [.208*t,2.749-.098*Math.abs(t)-.172*Math.pow(t,6),d]
    })
    trim(arc,r)
  }
  for(const y of [1.864,2.796])trim([[-.273,y,.054],[.269,y,.054]],.016,dark)
  const mantle=[[1.899,.069,.071],[1.952,.114,.092],[1.98,.128,.103],
    [1.989,.107,.107],[2.003,.096,.079],[2.028,.087,.072],[2.142,.096,.075],
    [2.239,.109,.085],[2.366,.118,.103],[2.424,.102,.091],
    [2.46,.078,.064],[2.476,.037,.043],[2.507,.059,.066],
    [2.565,.061,.071],[2.606,.048,.056],[2.626,.013,.028]]
  k.grid('stone',22,mantle.length-1,(u,v)=>{
    const [y,w,h]=mantle[Math.round(v*(mantle.length-1))],a=tau*u
    const fold=y>2.01&&y<2.447?.011*Math.cos(7*a-v*7):0
    return [...pt((w+fold)*Math.sin(a),y,.101+(h+fold)*Math.cos(a)),u*.43,v*.509]
  },0xc4a887)
  for(const s of [-1,1]){
    trim([[.074*s,2.426,.105],[.105*s,2.35,.12],[.096*s,2.281,.131],
      [.054*s,2.314,.168],[.024*s,2.355,.192]],[.033,.041,.037,.028,.024])
    trim([[.083*s,2.293,.161],[.077*s,2.222,.162],[.056*s,2.091,.166],
      [.082*s,2.028,.153]],[.014,.022,.017,.014])
  }
}

function carelli(k){
  const {slab,at,point,uv,figure,medallion,relief,inset,timbre,front}=station(k,4,1.81)
  // Five sculpted consoles support the projecting box. Each V-shaped
  // bracket is returned to the wall rather than printed on a dark field.
  for(const center of [67,151,248,345,433]){
    const profile=[[-24,285],[22,285],[20,296],[14,304],[12,317],
      [7,325],[0,328],[-10,325],[-15,318],[-19,304],[-24,295]]
    relief(profile.map(([u,r])=>[center+u,r]),.724,-.014,0xa9957d)
    slab(center-24,center+24,280,287,.797,-.018,0xa68f73)
    for(const s of [-1,1]){
      const knots=[[0,325,.745],[3,319,.769],[5,305,.796],[13,294,.831],[19,291,.841]]
      k.rib('stone',knots.map(([x,y,d])=>point(...at(center+x*s,y,d))),
        [.015,.024,.022,.024,.012],0xbdaa90,6)
      medallion(center+s*16,293,5,5,.856,.701)
    }
  }
  for(const [a,b,t,r,d] of [[43,459,279,285,.825],[37,464,276,281,.9],
    [23,477,272,277,.979],[21,479,269,273,.996],[31,469,264,270,.93],[43,457,258,265,.883]]){
    slab(a,b,t,r,d)
  }
  slab(50,449,99,259,.597)
  for(const side of [-1,1])endNiche(k,point,side)
  slab(50,449,103,121,.796,.596)
  // Individual shallow blind niches. The inner spandrels and foliate
  // brackets are retained, but the former painted figure on the back
  // of the recess is replaced by uncarved stone from its own margin.
  const piers=[53,117,183,248,314,379,446]
  for(let i=0;i<6;i++){
    const a=piers[i],b=piers[i+1],mid=(a+b)*.5
    k.grid(mat,18,13,(u,v)=>{
      const x=mix(a+4,b-4,u),row=257-137*v
      const d=.649+.148*Math.pow(Math.abs(u*2-1),2)
      if(row<147)return front(x,row,d)
      const s=u<.5?a+8.5+3.9*u:b-10.8+3.4*u
      return [...point(...at(x,row,d)),...uv('plate4',(s-19)/465,1-(row-29)/303,1.27)]
    })
    const path=(f,offset=0)=>{
      const x=Math.sin(Math.PI*(f-.5))
      const y=120+Math.abs(x)*11+Math.pow(x,8)*21
      return [mid+x*((b-a)*.5-5-offset),y+offset]
    }
    // The mouldings have an ogee outer edge and lobed inner edge.
    k.grid(mat,24,2,(u,v)=>{
      const [x,y]=path(u)
      return front(x,mix(111,y,v),.804)
    })
    for(const [offset,d,width] of [[0,.822,.011],[2.4,.815,.007],[5,.791,.008]]){
      const knots=Array.from({length:23},(_,j)=>point(...at(...path(j/22,offset),d)))
      k.rib('baseCourse',knots,width,offset===0?0xc7b292:0xa89279,6)
    }
    for(let j=0;j<5;j++){
      const knots=Array.from({length:8},(_,p)=>{
        const v=p/7,[x,y]=path((j+v)/5,5.5)
        return point(...at(x,y+3.5*(1-Math.sin(v*Math.PI)),.779))
      })
      k.rib('stone',knots,.007,0xb9a68b,5)
    }
    const [l,r,top]=[[66,105,143],[131,170,147],[197,235,148],
      [261,300,148],[327,364,147],[392,432,141]][i]
    const bottom=253,sample=inset('carelli'+(i+1),l,r,top,bottom,2.32)
    const cuts=robeCuts[i],row=y=>mix(top,bottom,y/320)
    const rows=[.01,.123,.212,.361,.477,.626,.78,.836].map((y,j)=>[
      mix(top,bottom,y),mix(l,r,cuts[2*j]/128),mix(l,r,cuts[2*j+1]/128),
      [.052,.106,.118,.152,.144,.131,.102,.079][j]])
    figure(rows,.669,sample,14)
    figure([[row(267),l+1,r-1,.153],[row(273),l+1,r-1,.164],
      [row(280),l+3,r-3,.155],[row(298),l+2,r-2,.144],
      [row(311),l+7,r-7,.108],[row(319),l+12,r-10,.061]],.669,sample)
    // Mitres and curls above each arch catch a small rim of light.
    medallion(mid,115,2.7,6.2,.83,.8,0x9e8b72)
  }
  for(const c of piers){
    slab(c-5,c+5,148,255,.807,.59)
    slab(c-6,c+6,239,256,.831,.807)
    slab(c-4,c+4,105,151,.795,.592)
    slab(c-6,c+6,150,155,.835,.793)
    for(const dx of [-2.5,2.5]){
      const a=point(...at(c+dx,156,.826)),b=point(...at(c+dx,238,.828))
      k.rib('baseCourse',[a,b],.0068,0xa89171,5)
      for(let i=0;i<7;i++)medallion(c+dx,159+i*5.4,1.35,1.68,.843,.812)
    }
  }
  for(const [a,b,t,r,d] of [[46,451,97,104,.835],[37,459,89,99,.896],
    [33,464,85,91,.927],[28,470,80,86,.964]]){
    slab(a,b,t,r,d)
  }
  // Recumbent donor, feet to the right, head on a cushion. The small
  // funerary inscription behind him is on the wall, not the coffin lid.
  const bed=[[85,73],[106,59],[153,54],[200,58],[258,58],[335,59],[396,67],[413,80],[83,80]]
  relief(bed,.649,.082)
  const effigy=inset('effigy',93,288,39,78,2.18)
  figure([[39,121,141,.015],[46,111,155,.051],[50,106,161,.082],[55,111,157,.119],
    [61,107,163,.124],[70,103,160,.111],[74,105,159,.081],[78,102,157,.052]],.651,effigy)
  figure([[50,187,254,.017],[54,163,262,.064],[56,149,341,.079],[61,148,374,.131],
    [68,146,383,.122],[75,151,399,.101],[80,141,405,.074]],.648)
  figure([[52,209,270,.048],[56,202,275,.063],[61,188,260,.083],
    [65,173,231,.091],[71,168,218,.052]],.741,effigy)
  slab(201,298,-16,32,.074,-.007,0x92836e)
  timbre(202,297,-15,31,.076,'carelliInscription',1.71)
}

function vimercati(k){
  const {slab,figure,medallion,relief,inset,timbre,at,point}=station(k,5,1.57)
  // Bambaia. Pendent ends below a tripartite relief; no central pedestal.
  for(const [a,b] of [[6,116],[357,472]]){
    slab(a+20,b-12,852,884,.229,-.016,0x897b6d)
    slab(a+14,b-8,843,862,.276,-.016,0x908676)
    slab(a+6,b-4,830,845,.311,-.016,0xaa9a85)
    slab(a,b,818,832,.353)
  }
  for(const [a,b,t,r,d] of [[107,362,824,836,.208],[7,470,813,825,.377],
    [6,470,805,815,.394],[16,461,792,808,.351],[22,457,786,796,.327]]){
    slab(a,b,t,r,d)
  }
  slab(31,440,649,793,.21)
  for(const [a,b] of [[31,109],[362,439]]){
    slab(a,b,648,792,.28,.208)
    slab(a+4,b-5,657,785,.294,.279)
    slab(a+11,b-12,664,777,.298,.291)
  }
  const frames=[[109,216],[219,251],[253,364]]
  for(const [a,b] of frames)slab(a,b,652,792,.239,.21)
  // Two inward-facing profiles are separate busts. Keep each sitter's
  // individual headdress, beard, nose, chin and folds of the robe.
  const busts=inset('brothers',110,363,656,791,1.82)
  timbre(110,363,656,791,.242,'brothers',1.63)
  figure([[667,161,184,.007],[673,142,205,.031],[685,143,199,.062],
    [693,147,192,.065],[699,154,186,.059],[711,154,193,.068],
    [718,159,193,.057],[726,157,185,.049],[733,153,182,.046],
    [751,142,193,.08],[767,132,203,.088],[784,133,207,.077],[789,141,201,.013]],.242,busts)
  figure([[667,284,305,.009],[672,268,328,.042],[685,269,330,.069],
    [693,274,328,.06],[701,279,322,.07],[712,272,315,.059],[718,271,315,.061],
    [726,273,316,.047],[733,276,322,.043],[748,273,333,.077],[769,265,343,.09],
    [783,270,346,.068],[790,282,338,.014]],.242,busts)
  for(const [a,b,t,r,d] of [[34,435,642,654,.308],[24,446,634,645,.341],[17,457,625,636,.368]]){
    slab(a,b,t,r,d)
  }
  // Winged flanking creatures carry the upper inscription.
  for(const dir of [-1,1]){
    const offset=dir===1?366:94
    const trace=[[0,429],[12,432],[15,448],[7,455],[8,483],[25,528],[49,560],
      [53,573],[49,582],[63,590],[61,606],[46,617],[57,623],
      [7,624],[5,616],[-9,614],[-7,592],[-18,545],[-18,488],[-13,454]]
    relief(trace.map(([s,r])=>[offset+dir*s,r]),.263,-.015)
    medallion(offset,441,11.5,11.1,.284,.26)
    const fold=(a,b,c,d)=>[a,offset+dir*b,offset+dir*c,d]
    figure([fold(450,-9,8,.025),fold(481,-15,8,.046),fold(519,-16,27,.058),
      fold(554,-14,46,.042),fold(574,-12,52,.073),fold(587,-5,52,.089),
      fold(598,-4,61,.073),fold(611,4,53,.063),fold(622,16,45,.039)],.265)
    // Scroll volute at each wing tip.
    const loop=Array.from({length:18},(_,i)=>{
      const t=i/17,a=9.114*t,r=11.72-9.16*t
      return point(...at(offset+dir*r*Math.sin(a),441+r*Math.cos(a),.297))
    })
    k.rib('baseCourse',loop,.008,0xd4c4b2,6)
  }
  slab(122,348,467,628,.157)
  slab(124,344,566,627,.22,.15)
  slab(140,325,469,569,.18,.156)
  timbre(143,324,476,568,.184,'putti',1.89)
  const angels=inset('putti',143,324,476,568,2.05)
  for(const [x,s] of [[179,-1],[272,1]]){
    figure([[494,x-9,x+8,.021],[506,x-17,x+17,.044],[516,x-21,x+19,.031],
      [534,x-18,x+18,.054],[546,x-21,x+21,.053],[556,x-22,x+24,.029],
      [565,x-21,x+25,.024]],.185,angels)
    figure([[498,x,x-s*16,.015],[510,x-s*13,x-s*44,.027],
      [516,x-s*19,x-s*39,.013]],.19,angels,6)
  }
  slab(126,342,228,471,.172)
  slab(146,320,251,440,.179,.167)
  for(const [a,b] of [[125,146],[317,343]]){
    slab(a,b,229,470,.192,.163)
    for(const r of [231,445])slab(a+2,b-1,r,r+19,.207,.179)
  }
  for(const [a,b,t,r,d] of [[120,332,218,232,.22],[115,337,210,220,.248],
    [104,343,197,213,.261],[102,358,190,200,.299],[95,365,178,191,.322]]){
    slab(a,b,t,r,d)
  }
  // The small bust holds the open book in a shallow arched niche.
  const sample=inset('canon',159,296,39,179,2.02)
  const arc=Array.from({length:23},(_,i)=>{
    const t=i*Math.PI/22
    return [227-66*Math.cos(t),84-45*Math.sin(t)]
  })
  relief([[158,179],...arc,[296,179]],.075,-.015,marble,sample)
  figure([[65,215,225,.029],[69,211,233,.067],[75,207,242,.091],[87,203,242,.102],
    [101,207,237,.103],[111,213,236,.081],[120,196,249,.069],
    [131,186,264,.087],[148,176,275,.104],[166,168,285,.139],[179,170,287,.131]],.076,sample)
}

function brentano(k){
  const {slab,medallion,figure,front}=station(k,5,2.01,'brentano')
  // The 1888 competition drawing is carved on this plaque. It is
  // deliberately confined to the relief, not used for the built facade.
  slab(64,430,115,698,.047,-.012)
  slab(75,416,127,568,.059,.045)
  for(const [a,b] of [[63,82],[412,431]])slab(a,b,111,566,.086,.042)
  slab(68,433,111,129,.089,.049)
  slab(37,439,568,700,.082,-.012)
  slab(51,430,583,683,.095,.081)
  slab(60,419,594,670,.109,.093)
  figure([[131,239,250,.008],[145,226,269,.028],[156,222,273,.047],
    [179,222,273,.071],[198,219,272,.051],[213,193,306,.047],
    [225,184,316,.058],[274,208,285,.063],[326,198,293,.031]],.064)
  for(const side of [-1,1]){
    k.grid(mat,16,6,(u,v)=>{
      const x=249+side*(47+127*u),y=228+72*u+(v-.5)*(44-18*u)
      return front(x,y,.064+.057*Math.sqrt(4*v*(1-v)))
    })
    medallion(250+side*167,300+6*side,14,17,.124,.077)
  }
  // Individual spearheads and the central triangular gable.
  slab(94,386,408,536,.103,.051)
  slab(146,341,371,421,.091,.058)
  for(const [x,top,foot,half] of [[108,305,537,10],[142,350,489,8],
    [172,288,523,8],[210,264,519,9],[244,222,373,7],
    [278,264,519,9],[311,288,523,9],[345,347,496,8],[378,306,534,10]]){
    figure([[top,x-1,x+1,.011],[top+41,x-half,x+half,.036],
      [top+61,x-half-2,x+half+2,.043],[foot,x-half-3,x+half+3,.038]],.092)
  }
  figure([[291,238,251,.022],[320,206,282,.034],[356,166,315,.046],
    [415,108,379,.044],[461,105,383,.058],[535,96,384,.047]],.094)
  slab(86,391,532,543,.143,.06)
}

function edict(k){
  const {slab,medallion,figure,relief,at,point}=station(k,5,1.72,'editto')
  // Text commemorating the Edict of Milan (313). The installation of
  // this memorial is much later than the historical event it records.
  slab(149,338,106,609,.027,-.012)
  slab(119,367,496,606,.093,-.012)
  slab(112,370,594,606,.161,.072)
  for(const x of [130,171,307,351]){
    for(const [t,b,d] of [[603,614,.149],[614,631,.13],[631,646,.111]]){
      slab(x-10,x+10,t,b,d,-.01)
    }
    const outline=[[x-13,497],[x,481],[x+12,496],[x+12,598],[x-10,598]]
    relief(outline,.135,.09)
  }
  const cross=[[228,514],[253,514],[253,531],[276,531],[276,558],
    [252,558],[252,582],[226,582],[226,559],[205,559],[205,532],[228,532]]
  relief(cross,.163,.087)
  relief(cross.map(([a,b])=>[241+.56*(a-241),548+.56*(b-548)]),.181,.159)
  for(const x of [153,329]){
    relief([[x-10,548],[x,526],[x+10,548],[x,568]],.168,.087)
  }
  slab(178,306,262,499,.087,.026)
  for(const [a,b] of [[180,191],[294,306]])slab(a,b,261,495,.112,.079)
  slab(182,303,248,267,.131,.023)
  slab(194,294,233,251,.105,.025)
  const pediment=[[197,155],[244,111],[294,154],[294,234],[196,234]]
  relief(pediment,.096,.024)
  const border=pediment.slice(-1).concat(pediment.slice(0,4)).map(([u,v])=>point(...at(u,v,.108)))
  k.rib('baseCourse',border,.014,0xd8c5a5,6)
  slab(241,247,142,212,.131,.095)
  slab(222,266,156,162,.136,.095)
  for(const [x,r] of [[192,239],[297,237],[154,437],[329,439]]){
    medallion(x,r,14,16,.151,.02)
    figure([[r-18,x-5,x+5,.017],[r-6,x-13,x+13,.044],
      [r+2,x-18,x+18,.039],[r+11,x-12,x+12,.042],[r+16,x-4,x+4,.017]],.151)
  }
  for(const x of [222,269])figure([[186,x-7,x+6,.011],[197,x-10,x+10,.034],
    [212,x-17,x+17,.038],[232,x-14,x+15,.018]],.097)
}

export function southMonuments(k){
  ariberto(k)
  visconti(k)
  registerOfBishops(k)
  carelli(k)
  vimercati(k)
  brentano(k)
  edict(k)
}
