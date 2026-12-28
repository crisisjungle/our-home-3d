// Piazza San Giovanni and Piazza del Duomo, in local metres. The registry
// selects measured OSM buildings. Frontages are fitted to their own photographs,
// including the abutting narrow shop lots, not to a rectangular street grid.
import { PI, tex, ivory, cream, ash, coal, arch, column, frame, pediment } from './stonework.js'
import { block, sides, run, cornice, project } from './urban.js'
import { measuredRoof, measuredFronts, fitFront, roofSurface } from './firenze-roofs.js'
import { relief } from './carved-relief.js'
import { ranieriGondi, viaRicasoli } from './gondi.js'
import { streetCafe } from './mercato.js'

const limestone=0xb6ab9b,pietra=0x988675,iron=0x3c372e,plaster=0xe3d5bf
const both=[-1,1]
// A plain shutter is useful on obscured ground floors. Commercial signs
// stay on their own doors. The POI at 5r is behind the frontage.
const shutter=tex('rollDown',0xfff0d5,null,1.55)
const glass=tex('rippleDoor',0xffffff,(_,i)=>[i===1||i===2?.912:.195,i>1?.713:.024])

// These heights belong to the original façade plates. The 2023 laser
// survey controls the building elevations and the shape of each roof.
const buildings=[
  // South. From the fork at Via Roma to Piazza delle Pallottole.
  [491923451,24.27,'cornerTwo'],[491923445,18.19,'yellowHouse'],[491923453,19.262,'yellowHouse'],
  [7225172,18.478,'bigalloHouse'],[166821304,17.16,'bigallo'],
  [491923450,23.38,'goldBay'],[491923432,21.491,'goldBay'],[491923433,null,'limeBay'],
  [491923446,null,'goldBay'],[114220149,23.399,'misericordia'],[491889266,20.977,'limeBay'],
  [1594403,19.749,'canonici'],[114220146,19.749,'canonici'],[491889292,19.749,'canonici'],
  [114369700,15.933,'goldBay'],
  // North. From Borgo San Lorenzo towards Via dei Servi.
  [477257659,16.677,'bianchi'],[477257681,20.279,'bistro'],[477257685,15.197,'bucaDoor'],
  [477257684,21.534,'buca'],[477257667,20.597,'limeBay'],[477257657,null,'limeBay'],
  [477257658,null,'goldBay'],[477257661,null,'goldBay'],[477257663,null,'limeBay'],
  [477257671,null,'goldBay'],[477257672,null,'limeBay'],[477257678,null,'goldBay'],
  [477257680,null,'limeBay'],[477257683,null,'goldBay'],
  [480206292,27.13,'gamba'],[480206291,24.703,'leather'],[480206300,23.66,'scallops'],
  [480206295,23.66,'scallops'],[480206299,null,'limeBay'],[477749514,18.79,'gondi'],
  [477749413,19.616,'niccoliniWindow'],[477749507,20.533,'niccolini'],
  [477749439,20.533,'niccoliniSecond'],[477749523,20.48,'niccoliniSecond'],
  [477749482,null,'goldBay'],[477749534,null,'limeBay'],
  [306381525,19.809,'ghiberti'],[306381521,null,'goldBay'],
  // East. Via dei Servi, museum and the seat of the regional council.
  [307544530,19.63,'naldiniGate'],[456578417,15.861,'fiorentini'],
  [456578419,13.252,'museo'],[6748304,19.912,'sacratiL'],
].map(([id,y,map])=>{
  const site=block('fiore',id)
  return {...site,id,map,h:y??(site.levels||4)*3.675+1.481}
})
function contains(ring,x,z){
  let inRing=false
  for(let j=ring.length-1,i=0;i<ring.length;j=i++){
    const [a,c]=ring[i],[u,v]=ring[j]
    if((c>z)!==(v>z)&&x<a+(u-a)*(z-c)/(v-c))inRing=!inRing
  }
  return inRing
}
function attached(site,x,z){
  return buildings.some(other=>other!==site&&other.h>site.h-3.8&&contains(other.outer,x,z))
}
function balcony(b,w,y,d=1,offset=0){
  b.box(-d*.44,y,offset,d+.093,.199,w,limestone)
  b.box(-d+.074,y+1.034,offset,.086,.093,w,iron)
  for(const k of both)b.box(-d*.457,y+1.034,offset+k*w/2,d,.089,.059,iron)
  b.close(()=>{
    run(w,Math.round(w/.181),z=>b.box(-d+.08,y+.539,z+offset,.033,.964,.033,iron))
    run(w,Math.round(w/1.771),z=>b.box(-d*.31,y-.239,z+offset,d*.748,.29,.201,pietra))
  },2)
}
function cornices(b,w,h,levels){
  for(const y of levels)cornice(b,w,y,.18,.153,limestone)
  cornice(b,w,h-.143,.589,.18,pietra)
  cornice(b,w,h-.012,.726,.139,0x996c51)
}
function shade(b,z,w,y,depth){
  b.surface([[-.064,y,z-w/2],[-.064,y,z+w/2],[-depth,y-.575,z+w/2],[-depth,y-.575,z-w/2]],0xe9dec4)
  b.wall(-depth,y-.729,z,w,.165,0xd6c2a3)
}
function rear(b,w,h,map,id,far){
  if(w<2.49||far)return
  // Keep services off party walls. For the rear and courtyards the same
  // local window bay is extended where an orthogonal view is unavailable.
  const n=Math.max(1,Math.round(w/(h>20?3.513:3.924)))
  const upper=h>19?'limeBay':'goldBay'
  const face=tex(map==='gamba'?'gambaBay':id===6748304?'sacratiWindow':upper)
  run(w,n,(z,s,i)=>{
    const low=h*.265
    const t=map==='canonici'?tex('canonici',0xffffff,([,y,x])=>[.473+(x-z)/(s*8.72),(y-low)/(h-low)]):face
    if(map==='ghiberti'){
      b.wall(-.013,low,z,s,h-low,tex('ghibertiWest',0xffffff,([,y,p])=>[.214+(p-z)/(s*2),(y-low)/(h-low)*.9+.1]))
    }else if(map==='gamba')b.wall(-.017,.064,z,s,h-.138,t)
    else b.wall(-.017,low,z,s,h-low-.087,t)
    if(map==='gamba')return
    const m=map==='canonici'?'icoArch':map==='museo'?'museoArch':map==='ghiberti'?'ghibertiDoor':null
    if(m)b.wall(-.019,.146,z,s*.817,low-.163,tex(m),.76)
    else if(i===Math.floor(n/2))b.wall(-.022,.157,z,Math.min(2.361,s-.25),Math.min(low-.195,3.942),shutter,.927)
    else b.wall(-.022,1.007,z,Math.min(s*.474,1.62),Math.min(low-1.073,2.683),tex('mercGrate'))
  },0)
  cornice(b,w,h*.265,.162,.123,limestone)
}

function canonStatues(b,step){
  // A pair of seated figures by Luigi Pampaloni. Registered in the same
  // photograph as the Ionic loggia; the entrance is the central opening.
  const west=[[139,374,399],[153,366,405],[179,370,398],[198,341,412],[226,322,430],[273,318,437],[293,339,438],[334,325,446],[375,319,444],[384,331,441]]
  const east=[[145,1046,1067],[156,1033,1077],[182,1038,1070],[193,1022,1092],[216,1007,1103],[250,994,1121],[283,996,1107],[321,991,1114],[368,998,1112],[383,1003,1114]]
  for(const [s,rows,anchor]of [[-1,west,[382,384]],[1,east,[1055,384]]]){
    const z=s*step
    b.box(-.487,.888,z,.865,1.314,1.413,0xcebb98)
    b.box(-.499,1.608,z,1.027,.132,1.691,ivory)
    b.box(-.493,1.723,z,.931,.134,1.476,cream)
    relief(b,tex('giants'),[1440,564],rows,[-.523,1.774,z],anchor,step/337,.41,ivory,1.043)
    b.close(()=>{
      for(const y of [.234,1.333])b.box(-1.263,y,z,.049,.051,2.769,iron)
      run(2.769,8,q=>b.box(-1.263,.789,z+q,.037,1.102,.037,iron))
      for(const k of both)b.box(-.636,1.33,z+k*1.381,1.249,.058,.053,iron)
    },2)
  }
}
function canons(b,site,w,far){
  const central=site.id===114220146,h=site.h,s=w*.10162
  const lower=0xaea289
  b.wall(-.032,6.202,0,w,h-6.264,tex('canonici'),1.147)
  b.wall(-.029,-.125,0,w,6.351,lower)
  const canvas=tex('icoWindow')
  b.box(.301,h+.416,0,.371,.906,w-.241,0xd7cfbb)
  b.box(.337,h+.852,0,.473,.123,w-.213,ivory)
  if(central){
    if(far)b.wall(-.073,.13,0,s*4.278,6.22,tex('giants'))
    else {
      // Recesses and figures occupy separate layers. Leave the photographed
      // seated figures off the wall so that they have only one silhouette.
      const mat=project('giants',s*4.278,.13,6.22)
      b.wall(-.073,5.309,0,s*3.274,.947,mat)
      for(const k of both){
        const z=k*s
        b.wall(-.089,.131,z,2.542,3.967,0x827052)
        b.disc(-.092,4.092,z,1.271,1.361,0x827052,18,0,PI)
        b.ring(-.093,4.092,z,1.424,1.531,.161,.134,limestone,18,0,PI)
        for(const d of both)b.box(-.127,2.123,z+1.344*d,.217,4.01,.171,limestone)
      }
    }
  }
  if(far)return
  for(const [y,t,d]of [[.173,.276,.267],[4.042,.139,.138],[6.131,.21,.264],[6.421,.094,.32],[7.032,.125,.232],[11.819,.153,.175],[18.859,.104,.213],[19.314,.207,.472],[19.659,.166,.691]]){
    if(central&&y===4.042){
      for(const k of both)b.box(-d/2,y,(w*.25+2.74)*k,d,t,w*.5-5.48,limestone)
    }else cornice(b,w,y,d,t,limestone)
  }
  for(let i=-4;i<=4;i++){
    const z=s*i
    if(i===0&&!central)b.wall(-.048,7.192,0,2.342,3.883,canvas)
    if(central&&Math.abs(i)<=1)continue
    const shop=central&&i===-4?0:Math.abs(i)%2+1
    const mat=tex('shopsCanon',0xffffff,([,y,q])=>[(.5+shop+(q-z)/s)/3,(y-4.013)/2.023])
    b.wall(-.041,3.974,z,s,2.011,mat,1.189)
    if((central&&i===4)||(site.id===1594403&&i===-4)){
      if(central)b.wall(-.059,3.885,z,1.843,1.679,tex('gelato'))
      shade(b,z,2.981,3.833,1.24)
    }
    b.wall(-.077,.132,z,2.241,3.776,i%3===0?shutter:glass,.811)
    b.ring(-.073,4.042,z,1.424,1.443,.14,.107,limestone,14,0,PI)
    for(const k of both)b.box(-.095,2.056,z+k*1.356,.18,3.961,.162,limestone)
  }
  b.close(()=>{
    run(w,Math.round(w/.898),z=>b.box(-.161,19.445,z,.512,.42,.218,limestone))
    for(let i=-4;i<=4;i++){
      const z=i*s
      for(const y of [10.621,15.523]){
        b.box(-.12,y,z,.268,.173,2.292,limestone)
        b.box(-.135,y+.144,z,.318,.084,2.417,ash)
      }
    }
  })
  if(!central)return
  b.box(-.858,6.429,0,1.893,.582,3.353*s,limestone)
  b.wall(-1.849,6.629,0,3.303*s,1.011,tex('icoRail'),1.133)
  for(const y of [6.111,6.574,6.746,7.631])b.box(-.883,y,0,1.944,.127,3.371*s,ivory)
  for(const i of [-1.5,-.5,.5,1.5]){
    const z=i*s
    column(b,-1.487,z,.165,6.14,.354,limestone,0xd5c3a1,11)
    b.wall(-1.874,.216,z,.56,5.802,tex('icoColumn',0xffffff,([,y,q])=>[.47+(q-z)/1.019,(y-.165)/5.94]))
    for(const sign of both)b.disc(-1.907,5.907,z+sign*.274,.113,.124,ivory,10)
  }
  b.wall(-.121,.179,0,2.769,5.326,tex('icoArch'))
  b.close(()=>canonStatues(b,s))
}
function charity(b,w,h,far){
  const s=w/8
  b.wall(-.041,6.782,0,w,h-6.85,tex('misericordia'),1.044)
  b.wall(-.037,-.19,0,w,7.024,0xe2cead)
  if(far)return
  cornices(b,w,h,[.882,6.782,10.449])
  run(w,8,(z,d,i)=>{
    if(i===1||i===3){
      b.wall(-.066,.266,z,3.403,6.492,tex('mercDoor'))
      b.box(-.21,5.036,z,.404,.151,3.092,limestone)
      for(let j=0;j<3;j++)b.box(-.117-j*.203,.194-.061*j,z,.738,.31-j*.07,3.213+j*.162,ash)
      return
    }
    if(i===2||i===0||i===4){
      b.wall(-.069,2.053,z,i===2?2.423:1.61,3.972,tex(i===2?'mercCoat':'mercGrate'))
      b.box(-.178,6.024,z,.363,.224,2.684,limestone)
      return
    }
    b.wall(-.068,.047,z,s-.387,6.409,tex('mercPortal'))
    b.ring(-.083,4.53,z,(s-.33)/2,1.743,.174,.184,limestone,14,0,PI)
    if(i===7)shade(b,z,3.58,3.937,1.573)
  })
  b.disc(-.077,8.438,.964*s,.746,.736,tex('mercClock'))
  b.ring(-.078,8.438,.964*s,.784,.782,.062,.108,limestone,22)
}
// The Bigallo is an open corner loggia. Carve a through arch in both
// intersecting walls and continue their archivolts indoors to retain depth.
function openArch(b,w,end,far){
  const mat=end?'bigalloCross':'bigalloGate'
  const y0=.542,spring=5.538,top=9.79,r=w*.306,ry=2.334
  const face=project(mat,w,y0,top-y0)
  for(const s of both){
    const z=s*(w/2+r)/2
    b.box(.384,(spring+y0)/2,z,.804,spring-y0,w/2-r,0xc5b59e)
    b.wall(-.066,1.985,z,w/2-r,spring-1.985,face)
    b.wall(-.066,y0,z,w/2-r,1.985-y0,tex(mat,0xffffff,([,y,q])=>[.5+q/w,.212+.087*(y-y0)]))
  }
  let prev
  for(let i=0;i<=18;i++){
    const t=i*PI/18,y=spring+ry*Math.sin(t),z=r*Math.cos(t)
    if(i){
      const [a,c]=prev
      b.surface([[-.067,a,c],[-.067,y,z],[-.067,top,z],[-.067,top,c]],face)
      b.surface([[-.067,a,c],[.837,a,c],[.837,y,z],[-.067,y,z]],limestone)
      b.surface([[.837,a,c],[.837,y,z],[.837,top,z],[.837,top,c]],limestone)
    }
    prev=[y,z]
  }
  for(const s of both)b.wall(-.064,spring,s*(w/2+r)/2,w/2-r,top-spring,face)
  if(far)return
  for(const [delta,t,d]of [[.132,.153,.089],[.437,.235,.162],[.615,.081,.146]]){
    b.ring(-.084,spring,0,r+delta,ry+delta,t,d,delta>.4?face:ivory,18,0,PI)
  }
  for(const k of both){
    b.box(-.098,5.589,k*(w/2+r)/2,.334,.238,w/2-r+.283,cream)
    b.box(-.095,1.98,k*(w/2+r)/2,.31,.163,w/2-r+.154,cream)
  }
  for(const y of [.673,1.981])b.box(.27,y,0,.086,.077,2*r,iron)
  b.close(()=>run(2*r,18,z=>b.box(.264,1.313,z,.046,1.322,.034,iron)),2)
}
function loggia(b,site,far){
  const {outer,h}=site
  const width=Math.hypot(outer[2][0]-outer[3][0],outer[2][1]-outer[3][1])
  sides(b,outer,(w,[x,z],[u,v])=>{
    if(x<-36){
      b.wall(.009,.05,0,w,h,limestone)
      return
    }
    if(w<7||Math.max(z,v)>40){
      b.wall(-.011,9.77,0,w,h-9.716,tex('bigalloEnd'),1.047)
      openArch(b,w,true,far)
    }else{
      const end=w*.378,p=-(w-end)/2
      const elevation=project('bigallo',w,1.548,h-1.548)
      b.wall(-.016,9.752,0,w,h-9.752,elevation,1.079)
      b.wall(-.019,.594,end/2,w-end,9.165,elevation)
      b.frame(0,p,0,()=>openArch(b,end,false,far))
      if(!far){
        b.wall(-.087,9.843,p+.116,5.824,3.064,tex('bigalloTab'))
        b.wall(-.084,9.937,5.901,4.731,2.635,tex('bigalloPaint'),1.411)
        b.wall(-.047,.661,1.107,3.086,6.361,tex('bigalloDoor'))
        b.disc(-.056,7.131,5.992,.959,1.091,tex('bigalloEye'),20)
        b.ring(-.078,7.131,5.992,1.031,1.143,.12,.148,ivory,20)
        for(const z of [1.006,5.992]){
          b.ring(-.038,5.986,z,2.41,3.079,.162,.169,ivory,18,0,PI)
          b.box(-.138,5.094,z+2.39,.29,8.787,.31,limestone)
        }
        for(const z of [-5.344,.766,5.909]){
          b.ring(-.049,15.539,z,1.588,1.424,.157,.148,limestone,16,0,PI)
          b.box(-.104,14.211,z,.22,2.848,.206,pietra)
        }
      }
    }
    if(!far)cornices(b,w,h,[9.729,12.864])
  })
  // The two original external corners are not perpendicular.
  b.frame(-20.76,36.66,PI/2-Math.atan2(1.3,width),()=>{
    b.box(3.063,9.856,8.536,6.286,.176,16.93,limestone)
    for(let i=0;i<3;i++)b.box(3.042,.051+.211*i,8.659,7.968-i*.461,.292,18.705-i*.481,ash)
    b.box(3.126,5.14,6.08,6.163,9.198,.455,pietra)
    b.box(5.997,5.131,3.361,.392,9.079,5.782,pietra)
    b.wall(5.784,.627,3.27,5.71,8.819,tex('bigalloGate',0xffffff,([,y,z])=>[.221+(z-.437)*.077,.23+(y-.628)*.068]))
    b.frame(3.21,5.824,PI/2,()=>{
      b.wall(-.061,.648,0,5.128,8.789,tex('bigalloCross',0xffffff,([,y,z])=>[.523+z*.081,.034+(y-.648)*.082]))
    })
    b.box(3.131,h-.088,8.46,8.464,.245,18.576,0x584438)
    if(!far)run(width,14,z=>b.box(-.558,h-.236,z+8.542,.978,.268,.172,0x644737))
  })
}
function cornerShop(b,w,h,face,far){
  const bottom=face==='cornerRome'||face==='cornerTwo'?5.207:4.881
  b.wall(-.034,bottom,0,w,h-bottom,tex(face),1.051)
  if(far)return
  cornices(b,w,h,[bottom])
  const n=face==='bigalloHouse'?5:face==='yellowHouse'?3:3
  if(face==='bigalloHouse'){
    b.wall(-.05,.617,0,w,bottom-.613,tex('lowerHouse'),1.069)
    b.wall(-.074,.092,0,2.016,3.78,shutter)
  }else run(w,n,(z,s)=>{
    const corner=face==='cornerRome'||face==='cornerTwo'
    b.wall(-.079,.189,z,s-.491,bottom-.289,corner?tex('cornerGlass'):shutter,.954)
    if(corner)b.ring(-.094,3.349,z,(s-.415)/2,1.468,.151,.116,limestone,12,0,PI)
  })
  if(face==='cornerRome')balcony(b,3.872,5.319,.748)
}
function gambaFront(b,w,h,far,via=false){
  // The three square-facing bays turn into five along Via de' Martelli.
  // Use each elevation's own view, above the people at the pavement.
  const lower=via?3.437:1.479
  b.wall(-.033,lower,0,w,h-lower,tex(via?'gambaVia':'gamba'),1.086)
  b.wall(-.031,.011,0,w,lower+.031,0x908471)
  if(far)return
  cornices(b,w,h,[7.544,14.268,20.652])
  balcony(b,via?w*.607:w-.79,7.644,1.135,via?-w*.136:.383)
  const n=via?5:3,s=w*(via?.191:.31)
  for(let i=0;i<n;i++){
    const z=w*(via?-.402:-.274)+i*s
    const door=tex(!via&&i===2?'cafeEast':'cafeWest')
    const aperture=via?s*.553:s*.519
    b.wall(-.051,.073,z,aperture,3.933,door)
    b.ring(-.099,4.087,z,s*.314,1.447,.15,.127,limestone,14,0,PI)
    b.box(-.154,4.066,z,.366,.104,aperture+.267,ivory)
    for(const k of both)b.box(-.096,2.026,z+k*(aperture+.111)/2,.111,3.992,.118,pietra)
    b.ring(-.112,11.836,z,1.337,1.528,.124,.173,limestone,16,0,PI)
    b.box(-.128,11.924,z,.314,.181,3.51,limestone)
    pediment(b,-.088,18.378,z,2.982,.719,limestone,.117)
  }
  for(const k of both)for(let i=0;i<32;i++){
    b.box(-.065,i*.827+.332,k*(w*.5-.391),.164,.81,.694,limestone)
  }
}
function scallopedWindows(b,id,w,h,far){
  // The long balcony and its seven windows continue across two cadastral
  // lots. The four doors underneath follow the 2021 Bini photograph.
  const west=id===480206300
  const whole=18.507,u0=west?0:1-w/whole,deck=4.622
  const wall=tex('scallops',0xe8ded3,([,y,z])=>[u0+(z+w/2)/whole,(y-deck)/(h-deck)])
  b.wall(-.044,deck,0,w,h-deck,wall)
  b.wall(-.031,-.072,0,w,deck+.136,0xb0a08d)
  if(far)return
  cornices(b,w,h,[21.21])
  // One contiguous balcony. Only the two public ends have return bars.
  b.box(-.491,deck,0,1.026,.177,w,limestone)
  b.box(-.963,deck+.939,0,.042,.066,w,iron)
  b.box(-.486,deck+.939,w*.497*(west?-1:1),.939,.063,.048,iron)
  run(w,Math.round(w/.166),z=>b.box(-.962,deck+.478,z,.029,.912,.031,iron),0)
  run(w,west?2:6,z=>b.box(-.355,deck-.227,z,.812,.311,.214,pietra),0)
  const bays=west?[[.533,2.469,tex('rippleDoor')]]:[
    [.138,2.457,glass],[.452,2.232,shutter],[.781,2.386,tex('amberDoor',0xffd8b8)],
  ]
  for(const [t,width,finish] of bays){
    const z=(t-.5)*w
    b.wall(-.073,.098,z,width,3.634,finish)
    frame(b,-.092,.107,z,width+.145,3.739,.13,.118,pietra)
    if(!west&&t===.138)b.wall(-.131,3.017,z,width,.668,tex('gameWindow'))
    b.box(-.241,.081,z,.559,.156,width+.221,limestone)
  }
}
function palazzetto(b,site,w,far){
  const {map,h,id}=site
  if(map==='gamba')return gambaFront(b,w,h,far)
  if(map==='scallops')return scallopedWindows(b,id,w,h,far)
  const low=map==='buca'?6.35:map==='bucaDoor'?0:map==='bianchi'?2.294:.136
  if(map!=='bucaDoor')b.wall(-.047,low,0,w,h-low,tex(map),1.086)
  if(far)return
  const deck=map==='leather'?7.235:map==='bistro'?4.939:map==='buca'?6.311:4.753
  cornices(b,w,h,[deck])
  if(['bistro','leather','buca'].includes(map))balcony(b,w-.337,deck,.918)
  if(map==='bucaDoor'){
    b.wall(-.051,.1,0,w*.68,5.629,tex('bucaDoor'))
    b.wall(-.052,5.704,0,w,8.832,tex('ghibertiWest',0xc7bcb1))
  }
  if(map==='buca'||map==='limeBay'||map==='bianchi'){
    const n=map==='buca'?2:map==='bianchi'?5:3
    if(map==='limeBay')run(w,n,(z,s)=>b.wall(-.067,4.152,z,s,h-4.298,tex('limeBay')),0)
    run(w,n,(z,s,i)=>{
      const door=map==='buca'&&i===0?tex('bucaDoor'):glass
      b.wall(-.076,.142,z,s-.357,map==='buca'?5.091:3.622,door,1.144)
    })
  }
}
function niccoliniFront(b,site,w,far){
  const {h,map}=site
  b.wall(-.045,4.641,0,w,h-4.68,tex(map),1.462)
  if(far)return
  cornices(b,w,h,[4.581,8.727])
  run(w,Math.ceil(w/4.714),(z,s,i)=>{
    b.wall(-.049,.138,z,s-.056,4.513,tex('niccoliniDoor'),1.148)
    b.ring(-.065,2.89,z,s*.46,1.75,.164,.114,pietra,13,0,PI)
    if(map==='niccoliniWindow'&&i===0)shade(b,z,s*.869,3.257,1.256)
  })
}
function ghibertiFront(b,w,h,far,west){
  const n=west?2:3
  b.wall(-.024,2.727,0,w,h-2.683,tex(west?'ghibertiWest':'ghiberti'),1.111)
  if(far)return
  cornices(b,w,h,[5.963,12.386])
  run(w,n,(z,s,i)=>{
    const door=west&&i===0
    b.wall(-.067,.049,z,door?2.851:s-.391,door?4.721:2.855,door?tex('ghibertiDoor'):shutter)
    b.ring(-.074,2.872,z,door?1.558:s*.427,1.751,.14,.11,pietra,12,0,PI)
    for(const y of [10.921,17.243])b.box(-.123,y,z,.311,.263,2.069,limestone)
  })
  if(!west){
    const z=w/2-.269
    for(let i=0;i<25;i++)b.box(-.077,i*.77+.345,z,.255,.734,.571,limestone)
    b.box(-.171,11.1,z,.367,1.713,.91,limestone)
    b.wall(-.372,10.278,z,.792,1.658,tex('ghibertiArms'))
  }
}
function naldiniFront(b,w,h,far,servi){
  const n=servi?9:4
  run(w,n,(z,s)=>b.wall(-.038,6.432,z,s,h-6.431,tex('naldiniWindow')),0)
  if(far)return
  cornices(b,w,h,[6.469,13.69])
  run(w,n,(z,s,i)=>{
    b.wall(-.039,.088,z,s*.879,4.893,tex(servi?'naldiniDoor':'naldiniGate'))
    b.ring(-.055,3.329,z,s*.329,1.25,.16,.125,limestone,13,0,PI)
    if(!servi&&i===1){
      b.disc(-.084,5.316,z+s/2,.749,.757,tex('donatello'),22)
      b.ring(-.097,5.316,z+s/2,.798,.813,.141,.099,pietra,24)
      b.wall(-.079,3.568,z+s/2,1.453,.956,tex('donatelloTab'))
    }
  })
  if(servi)for(const s of both)b.box(-.138,3.377,s*1.429,.311,6.26,.384,limestone)
}
function cafe(b,w,h,far,n,map){
  if(n>1)b.wall(-.028,4.776,0,w,h-4.748,tex(map),1.166)
  else b.wall(-.027,4.783,0,w,h-4.791,tex('fiorentiniEast',0xffffff,([,y,z])=>[.179+z/(4*w),(y-4.783)/(h-4.791)]))
  if(far)return
  cornices(b,w,h,[4.749])
  run(w,n,(z,s,i)=>{
    b.wall(-.064,.101,z,s,4.747,tex(i===n-1?'fiorentiniTab':'fiorentiniCafe'),1.096)
    b.ring(-.082,2.993,z,s*.465,1.52,.147,.168,limestone,12,0,PI)
    for(const k of both)b.box(-.061,1.526,z+k*s*.478,.174,3.019,.21,limestone)
  },0)
}
function museoFront(b,w,h,far){
  b.wall(-.044,4.724,0,w,h-4.691,tex('museo'),1.089)
  b.wall(-.042,-.133,0,w,4.86,0xd3ba85)
  if(far)return
  cornices(b,w,h,[.209])
  run(w,7,(z,s,i)=>{
    const market=i===1||i===3
    if(i===4){
      b.wall(-.098,.114,z,s,7.845,tex('museoDoor'))
      b.ring(-.139,3.042,z,s*.342,1.456,.152,.176,limestone,14,0,PI)
      for(const k of both){
        const q=z+k*s*.52
        b.box(-.25,4.34,q,.554,.163,.216,iron)
        b.box(-.49,4.717,q,.202,.671,.204,0x98835a)
        b.box(-.49,5.069,q,.327,.093,.329,iron)
      }
      return
    }
    b.wall(-.072,.101,z,s,4.981,tex(market?'museoGlass':'museoArch'))
    b.ring(-.102,3.041,z,s*.47,1.726,.24,.151,limestone,14,0,PI)
    b.box(-.086,1.65,z+s*.474,.198,3.153,.291,pietra)
  },0)
}
function sacratiFront(b,w,h,far,right){
  const n=right?3:4
  b.wall(-.041,6.364,0,w,h-6.454,tex(right?'sacratiR':'sacratiL'),1.123)
  if(far)return
  cornices(b,w,h,[.963,6.363,13.217])
  run(w,n,(z,s,i)=>{
    const portal=!right&&i===3
    if(portal){
      b.wall(-.083,.303,z,4.328,6.124,tex('sacratiPortal'))
      b.ring(-.137,3.026,z,1.435,1.597,.153,.277,limestone,17,0,PI)
      for(const k of both)column(b,-.334,z+k*1.637,.17,5.901,.314,limestone,pietra,9)
      balcony(b,4.782,6.227,1.158,z)
      b.box(-.19,12.346,z,.374,1.805,1.472,pietra)
      b.wall(-.393,11.386,z,1.536,2.101,tex('sacratiCoat'))
      return
    }
    b.wall(-.069,1.052,z,3.523,4.81,tex('sacratiBay'))
    b.box(-.164,1.083,z,.341,.278,3.664,limestone)
    pediment(b,-.133,5.097,z,3.782,.837,limestone,.176)
    b.ring(-.079,10.368,z,1.543,1.003,.171,.146,limestone,12,0,PI)
    b.close(()=>run(2.189,11,q=>b.box(-.118,3.046,z+q,.058,3.211,.044,iron)),2)
  },0)
}
function streetSide(b,site,w,left,right,far){
  const {id,h,map}=site,x=(left[0]+right[0])/2,z=(left[1]+right[1])/2
  if(w<1.712)return
  // Avoid projecting extra windows onto shared courtyard and party walls.
  const dx=(left[1]-right[1])/w,dz=(right[0]-left[0])/w
  const south=dz<-.72,north=dz>.72
  if(map==='canonici'&&south&&w>33)return canons(b,site,w,far)
  if(map==='misericordia'&&south&&w>28)return charity(b,w,h,far)
  if(map==='cornerTwo'&&z<46&&left[0]>right[0])return cornerShop(b,w,h,south?'cornerRome':'cornerTwo',far)
  if((map==='bigalloHouse'||map==='yellowHouse')&&south&&z<42)return cornerShop(b,w,h,map,far)
  if(map==='gamba'&&dx<-.82&&w>16)return gambaFront(b,w,h,far,true)
  if(map==='gondi'&&w>24&&(north||dx<-.84))return ranieriGondi(b,w,h,far,!north)
  if(north&&z>-44.4&&x<30.32&&z<0)return palazzetto(b,site,w,far)
  if(map.startsWith('niccolini')&&dz>.315&&z>-64)return niccoliniFront(b,site,w,far)
  if(map==='ghiberti'&&dz>.712&&z>-68)return ghibertiFront(b,w,h,far,w<11)
  if(map==='naldiniGate'&&dx<-.52&&w>12)return naldiniFront(b,w,h,far,w>20)
  if(map==='fiorentini'&&dx<-.597&&z>-42)return cafe(b,w,h,far,w>11?4:2,'fiorentini')
  if(map==='museo'&&dx<-.55&&z>-26&&x<179){
    if(w>24)return museoFront(b,w,h,far)
    b.box(3.422,14.188,0,6.839,3.977,w+.079,plaster)
    b.box(3.398,16.231,0,7.678,.262,w+.256,0x9d6753)
    return cafe(b,w,16.144,far,w>5?3:1,'fiorentiniEast')
  }
  if(map==='sacratiL'&&dx<-.89&&w>18)return sacratiFront(b,w,h,far,z>33)
  if(Math.min(left[1],right[1])<-86.78||attached(site,x+.409*dx,z+.409*dz))return
  rear(b,w,h,map,id,far)
}
function roofAt(x,z){
  for(const site of buildings){
    const y=roofSurface(site,x,z)
    if(y!==null)return y
  }
  return null
}
function skyline(b){
  // The raised parapets and chimney stacks are visible in the south-facing
  // aerial views. Place the visible stacks, leaving unobserved roofs bare.
  for(const [x,z,,w]of [[26.3,72.94,21,.79],[30,72,21.1,.51],[43.24,68.8,21.09,.88],
    [43.16,70.992,21.23,.58],[30.525,78.211,21.91,.75],[38.439,78.847,21.73,.76],
    [76.184,62.936,20.8,.631],[82.226,64.548,21.17,.55],[86.42,62.691,21.31,.59],
    [68.178,66.584,21.47,.68],[113.91,66.812,21.74,.529],[120.021,64.692,21.346,.64],
    [182.476,21.88,21.176,.72],[184.259,30.588,21.786,.76],[188.093,42.221,21.616,.684]]){
    const base=roofAt(x,z)
    if(base===null)continue
    const y=base+.721
    b.box(x,y-.439,z,w,2.604,w*.798,0xbfa78e)
    b.box(x,y+.902,z,w+.189,.171,w*.961,0x9a5f45)
    b.box(x,y+.722,z,w*.698,.211,w*.666,coal)
  }
}
export function florence(b,far){
  for(const site of buildings){
    const ochre=['canonici','goldBay','museo','gamba','yellowHouse'].includes(site.map)
    measuredRoof(b,site,ochre?0xd9b77f:plaster,far,attached)
    if(site.id===166821304){
      loggia(fitFront(b,site.h,13.535),site,far)
      continue
    }
    measuredFronts(b,site,site.outer,(face,w,a,c)=>streetSide(face,site,w,a,c,far))
    if(!far)for(const ring of site.holes)measuredFronts(b,site,ring,(face,w)=>rear(face,w,site.h,site.map,site.id,false))
  }
  viaRicasoli(b,far,roofAt)
  if(!far)b.close(()=>{
    skyline(b)
    streetCafe(b)
  })
}
