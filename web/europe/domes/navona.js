import { collegioRoof } from './rome-roofs.js'
// The square is aligned with Sant'Agnese. Its actual geographic north is to
// the visitor's right (+Z) when facing the entrance. Only complete adjoining
// footprints within this section of the square are included.
import { PI, tex, cream, ivory, coal, column } from './stonework.js'
import { front, sides, run, cornice, envelope } from './urban.js'
import { navonaBlock, terrace93, pamWings } from './navona-roofs.js'
import { navonaEnds } from './navona-ends.js'
import { sideRange } from './navona-palace.js'

const plaster=0xdad4c9,iron=0x302d26,sill=0xc1b7a4,marble=0xeae2d3
const pairs=[-1,1]

function balcony(b,z,w,y,d,far){
  b.box(-d/2,y,z,d,.229,w,marble)
  if(far)return
  b.box(-d+.036,y+1.063,z,.067,.075,w,iron)
  b.box(-d+.036,y+.134,z,.067,.087,w,iron)
  for(const k of pairs)b.box(-d/2,y+1.046,z+k*w/2,d,.067,.061,iron)
  b.close(()=>{
    run(w,Math.ceil(w/.204),q=>b.box(-d+.039,y+.59,z+q,.04,.928,.043,iron))
    run(w,Math.ceil(w/2.219),q=>b.box(-d*.38,y-.223,z+q,d*.83,.236,.329,sill))
  },2)
}
// Side walls and internal courts are extrapolated from the registered bays
// of that same building. Street-facing projections are handled separately.
function ancillary(b,site,h,far,where,map='pamWindow',pitch=.27){
  envelope(b,site,h,plaster,far,{map:'agneseTile',slope:pitch,color:0xfff5ec,maxRise:2.45,size:3.5})
  for(const ring of [site.outer,...site.holes])sides(b,ring,(w,a,c)=>{
    if(w<2.51||where((a[0]+c[0])/2,(a[1]+c[1])/2))return
    const n=Math.max(1,Math.round(w/4.97))
    run(w,n,(z,s)=>b.wall(-.014,.28,z,s+.006,h-.699,tex(map),.965))
    if(!far)for(const y of [h*.312,h*.675,h-.39])cornice(b,w,y,.197,.199,sill)
  })
}
function palaceFacade(b,far,w){
  // Seventeen openings. Five at centre, six in each lateral range.
  const core=.342*w,side=(w-core)*.5
  b.wall(-.027,.113,0,core,22.65,tex('pamCentre'),1.18)
  b.wall(-.036,22.71,0,core,7.438,tex('pamTop'),1.038)
  b.box(4.317,28.52,0,8.647,3.65,core,plaster)
  b.box(4.31,30.484,0,9.371,.267,core+.861,sill)
  cornice(b,core,30.115,.66,.373)
  pamWings(b,core,side,far)
  for(const sign of pairs)sideRange(b,far,sign,core,side,balcony)
  for(const [y,d,dh,m]of [[.25,.25,.45,sill],[7.676,.231,.209,sill],[7.95,.29,.14,ivory],[15.11,.155,.167,sill],
    [22.094,.28,.111,sill],[22.489,.498,.48,cream],[23.19,.191,.171,sill],[26.89,.51,.36,ivory]])cornice(b,w,y,d,dh,m)
  if(far)return
  b.wall(-.202,.119,0,3.629,7.579,tex('pamDoor'),1.11)
  b.wall(-.191,15.765,0,3.519,5.952,tex('pamArms'))
  b.ring(-.218,5.335,0,1.924,2.169,.18,.198,marble,18,0,PI)
  for(const s of pairs){
    b.wall(-.201,1.574,s*4.424,2.589,5.057,tex('pamGrate'))
    for(const z of [2.596,6.614])column(b,-.588,z*s,.245,7.508,.384,ivory,cream,9)
    for(const z of [7.69,12.668]){
      b.box(-.133,15.019,z*s,.263,14.369,.549,marble)
      b.box(-.321,21.796,z*s,.643,.416,.727,sill)
      b.box(-.129,26.442,z*s,.256,6.701,.526,marble)
    }
    b.ring(-.091,18.062,s*10.761,.859,.771,.143,.09,ivory)
  }
  balcony(b,0,16.279,7.832,1.419,far)
  b.close(()=>run(w,Math.round(w/.933),z=>b.box(-.183,22.061,z,.401,.364,.242,cream)),2)
}
function pamphilj(b,far){
  const site=navonaBlock(413459)
  ancillary(b,site,27.06,far,x=>x<0)
  front(b,[-2.338,-111.965],[-3.212,-34.053],w=>palaceFacade(b,far,w))
  // The loggia which links the church and the palace is included in the
  // registered church footprint. It continues the straight building line.
  const link={outer:[[-3.213,-34.06],[-3.047,-22.46],[10.86,-22.56],[10.82,-34.02]],holes:[]}
  ancillary(b,link,30.591,far,x=>x<0,'pamWindow',.236)
  front(b,link.outer[0],link.outer[1],w=>{
    b.wall(-.03,.033,0,w,30.42,tex('pamBridge'),1.441)
    if(far)return
    for(const y of [7.843,15.266,18.47,23.673,29.92,30.479])cornice(b,w,y,y>29?.559:.214,.231,cream)
    b.ring(-.114,13.875,.11,2.197,2.311,.244,.21,marble,16,0,PI)
    balcony(b,.14,4.283,4.04,.936,far)
    for(const sign of pairs)b.box(-.137,17.91,sign*4.791,.28,19.82,.425,ivory)
  })
  const wing={outer:[[10.7,-34.07],[10.71,-22.54],[23.1,-22.53],[23.1,-16.29],[33.3,-16.29],[33.69,-33.97]],holes:[]}
  ancillary(b,wing,22.649,far,()=>false)
}
function borromini(source,far){
  const site=navonaBlock(52332561)
  // vetD: the eave at the nearer corner projects to x=383,y=369 and
  // 27.75 m. The roof falls toward the piazza as well as Via S. Agnese.
  // The iron parapet is set well back, above the orange service floor.
  const b=source.elevation([[0,0],[7.043,7.043],[23.17,21.831],[29.27,27.716]])
  ancillary(b,site,29.27,far,(x,z)=>x<0||z>44.383,'collegio',0)
  const tape=[[-2.842,22.56],[-2.823,25.139],[-2.61,44.598]]
  b.box(3.695,14.53,23.78,13.087,29.392,2.619,plaster)
  b.wall(-2.87,.13,23.827,2.624,28.973,tex('collegio'))
  front(b,tape[1],tape[2],w=>{
    // The Serliana range is on the church side. A single deep upper arch
    // precedes the corner. The two halves are not mirror images.
    const glass=w*.413,link=w*.32,side=w-glass-link,col=0xced3db
    b.wall(-.032,2.715,(glass-w)*.5,glass,26.317,tex('colGlass',col),1.019)
    b.wall(-.034,.511,(glass-side)*.5,link,28.448,tex('colLink',col))
    b.wall(-.033,.189,(w-side)*.5,side,28.741,tex('colCorner',col),1.019)
    b.wall(-.037,.116,(glass-w)*.5,glass,2.635,0xdcd6cc)
    if(far)return
    const z=(glass-w)*.5
    b.wall(-.042,.083,z,1.911,3.349,tex('colDoor'))
    b.ring(-.057,14.068,z,1.329,1.406,.16,.222,ivory,16,0,PI)
    b.wall(-.062,23.331,(glass-side)*.5,4.61,5.398,tex('colegGate',0xe2eeff),2.981)
    b.ring(-.057,26.149,(glass-side)*.5,1.466,1.322,.094,.197,cream,16,0,PI)
    balcony(b,z,3.262,3.955,.918,false)
    for(const y of [6.969,15.552,23.17,28.779,29.042])cornice(b,w,y,y>28?.572:.253,.172,0xcec5b8)
    run(w,5,(p,s)=>b.wall(-.521,28.541,p,s,.503,tex('colegCornice',0xc9e2ff),2.747))
    for(const p of [-w/2+.146,-w/2+glass,w/2-side,w/2-.24]){
      b.box(-.151,17.105,p,.31,22.032,.483,marble)
      b.box(-.248,23.11,p,.558,.326,.621,sill)
    }
    run(glass,3,(p,s)=>{
      for(const t of pairs){
        const u=z+p+t*s*.43
        b.box(-.163,25.992,u,.447,4.993,.412,0xd9d2cb)
        b.wall(-.396,23.577,u,.619,4.895,tex('colegPillar',0xcddcf6),3.7)
      }
    })
  })
  // The oblong upper windows below the attic differ from the front range.
  // Only the top openings are clear in vetD. The obscured lower floors
  // reuse the window surrounds from the front of this same building.
  front(b,[-2.631,44.612],[32.611,44.861],w=>{
    run(w,8,(z,d,j)=>{
      b.wall(-.056,.181,z,d+.016,22.997,tex('collegio',0xe7ebf8),1.046)
      b.wall(-.079,23.143,z,d+.016,5.523,tex('colegBay',0xccdeeb),1.81)
      if(far)return
      b.box(-.13,27.321,z,.28,.172,2.108,0xebe3d8)
      b.disc(-.128,27.973,z,.691,.449,tex('colegOculus',0xd2e8ff,null,1.402),18)
      b.ring(-.097,27.973,z,.777,.498,.095,.11,0xe6ded1,20)
      b.wall(-.521,28.541,z,d+.041,.503,tex('colegCornice',0xd3ebff),2.747)
      if(!j||j===7)b.box(-.165,17.742,z+(j?1:-1)*d*.441,.372,21.749,.666,0xdcd4cb)
      if(!j||j===4){
        b.beam([-.223,23.157,z+d*.478],[-.21,28.689,z+d*.478],.087,0x73665b)
        b.beam([-.182,28.683,z+d*.478],[-.488,29.131,z+d*.478],.097,0x73665b)
      }
    },0)
    if(!far)for(const y of [7.023,15.42,23.158,28.784,29.007])cornice(b,w,y,y>28?.523:.297,.231,marble)
  })
  // Projected roof edge and return. Both old wings are taller than the
  // building opposite, whose chimney pots partially obscure the corner.
  collegioRoof(source,far)
  const roof=[[9.684,34.337],[20.184,34.37],[20.197,41.133],[9.69,41.083]]
  source.box(14.942,29.354,37.73,10.478,3.454,6.791,0xbf8968)
  sides(source,[...roof].reverse(),(w,a,c)=>{
    if(a[1]>41&&c[1]>41)run(w,2,(p,d)=>{
      source.wall(-.083,29.035,p,3.154,1.95,tex('colegUpper',0xe1edff),1.003)
      if(!far)source.box(-.21,30.624,p,.434,.066,1.477,0xbda58d)
    })
    if(far)return
    source.box(-.026,31.129,0,.181,.099,w,0x564439)
    source.box(-.026,32.084,0,.039,.038,w,iron)
    source.close(()=>run(w,Math.ceil(w/.137),p=>source.box(0,31.587,p,.023,.984,.021,iron)))
  })
}

function east(b,far){
  const a=navonaBlock(1710626),c=navonaBlock(1710634)
  for(const [site,h]of [[a,18.481],[c,20.885]]){
    envelope(b,site,h,0xd2ab8e,far,{map:'agneseTile',color:0xfaf1ea,slope:.292,size:3.89})
    sides(b,site.outer,(w,[x,z],[u,v])=>{
      if(w<2.51||site.shared([x,z],[u,v])||Math.max(x,u)>-54.87||Math.min(x,u)>-56.45)return
      const n=Math.max(1,Math.round(w/11.841))
      run(w,n,(p,d,i)=>b.wall(-.027,.364,p,d,h-.631,tex(i%2?'navRed':'navPink'),1.14))
      if(!far)for(const y of [4.98,8.817,h-.351])cornice(b,w,y,.16,.17,ivory)
    })
  }
  front(b,[-76.727,32.529],[-55.302,32.396],w=>{
    run(w,2,(z,s)=>b.wall(-.065,4.284,z,s,14.052,tex('domSide')))
    if(!far){
      for(const y of [4.199,10.892,15.379,18.239])cornice(b,w,y,.338,.18,sill)
      run(w,5,(z,s)=>{
        b.wall(-.068,.065,z,s,4.23,0x66564a)
        b.wall(-.077,.091,z,1.624,3.531,tex('domDoor'),.742)
        b.box(-.277,2.014,z+s*.5,.701,4.182,.757,sill)
        b.box(-.274,4.046,z+s*.5,.781,.288,.953,marble)
      })
    }
  })
  // The backs of the shops are behind tiled fronts. The awnings are set
  // separately to leave the pedestrian route in the middle of the square free.
  const row=[
    [[-55.31,32.365],[-55.494,20.798],'domiziano',18.283,3],
    [[-55.494,20.798],[-55.694,7.062],'domBalcony',18.284,4],
    [[-55.694,7.062],[-55.779,-4.329],'domStair',20.689,3],
    [[-55.779,-4.329],[-55.903,-14.831],'domFrames',20.683,3],
    [[-55.903,-14.831],[-56.268,-34.718],'nav93',18.697,7],
    [[-56.268,-34.718],[-55.634,-50.267],'cuoreNorth',20.735,4],
  ]
  for(const [l,r,map,h,n]of row)front(b,l,r,w=>{
    const caf=map==='domiziano',ba=map==='domBalcony',door=map==='domStair'
    if(map==='nav93'){
      terrace93(b,w,far)
      b.wall(-.122,.148,0,w,6.481,0xd8b48b)
      b.wall(-.152,6.593,0,w,12.054,tex('nav93'),1.087)
      cornice(b,w,18.606,.396,.314,edgeStone)
      if(far)return
      balcony(b,w*.037,w*.29,6.187,1.121,false)
      balcony(b,w*.393,w*.191,6.11,.958,false)
      run(w,n,(z,s,i)=>{
        b.wall(-.166,.156,z,s*.872,4.819,tex('nav93Door'))
        b.wall(-.173,2.071,z,s*.921,3.726,tex(i?'nav93Arch':'nav93ArchDoor'))
        b.close(()=>b.ring(-.203,4.024,z,s*.412,1.489,.126,.093,cream,12,0,PI),2)
      })
      return
    }
    const finish=door?tex('domStair',0xffffff,([,y,z])=>[.5+z/w,.361+.636*(y-4.21)/(h-4.21)]):tex(map)
    b.wall(-.154,4.21,0,w,h-4.21,finish,1.105)
    b.wall(-.151,.041,0,w,4.224,0xb2957e)
    cornice(b,w,h,.447,.31,0xa58c76)
    if(far)return
    cornice(b,w,4.423,.343,.227,paleStone)
    if(n>4||map==='domFrames')balcony(b,w*.128,w*.57,6.014,1.074,false)
    if(ba){
      balcony(b,-1.38,w*.635,5.137,1.136,false)
      balcony(b,.314,4.332,10.258,.927,false)
    }
    run(w,n,(z,s,j)=>{
      b.wall(-.154,.055,z,s-.673,3.637,coal)
      if(caf){
        b.wall(-.162,.092,z,s-.269,4.05,0xb68366)
        b.wall(-.188,.134,z,1.73,3.527,tex('domDoor'),1.104)
        if(j===0)b.box(-.322,2.114,z-s*.406,.747,4.252,.748,sill)
        return
      }
      b.wall(-.156,.068,z,s-.177,4.238,tex('domGates',0xf4e9df),.995)
      if(ba||door){
        b.ring(-.173,2.59,z,(s-.57)*.5,1.397,.128,.139,sill,13,0,PI)
        return
      }
      b.wall(-.164,.189,z,s-.829,2.847,tex('navShade'),.781)
      if(j===1&&map==='cuoreNorth')b.wall(-.21,5.89,z,s*.814,4.453,tex('navBalcony'),1.16)
      b.surface([[-.141,3.73,z-s/2],[-.141,3.73,z+s/2],[-1.963,3.233,z+s/2],[-1.963,3.233,z-s/2]],cream)
      b.wall(-1.964,3.042,z,s,.198,0xcfc2ab)
      if(n>4)b.close(()=>b.ring(-.173,2.51,z,(s-.584)*.5,1.281,.125,.13,sill,10,0,PI),2)
    })
  })
}
const paleStone=0xd4c6ad,edgeStone=0xa48d76
export function navona(b,far){
  pamphilj(b.elevation([[0,0],[7.832,7.832],[22.481,21.744],[27.06,25.963],[30.591,29.691]]),far)
  borromini(b,far)
  east(b,far)
  navonaEnds(b,far,balcony)
}
