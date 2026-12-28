// Piazza Navona, Fontana del Moro. In this frame the positive X axis on
// the central group points towards the Fallaner camera in the south-east.
// Front sections are from Paolo Villa. Join the two observed silhouettes
// instead of extruding a flat, unpainted back. Absolute depth is estimated.
import { tex, PI } from '../domes/stonework.js'
import { relief } from '../domes/carved-relief.js'

const south=tex('moorSouth'),face=tex('moro'),sea=tex('tritone')
const ivory=0x938e87
const photo=(u,v)=>[u/816,1-v/512]
const back=(u,v)=>photo(8+u-884,8+v-2240)
const west=(u,v)=>[(u-372)/144,1-(v-28)/350]
const torrent=(u,v)=>[(u-8)/255,1-(v-85)/315]
const backSea=(u,v)=>photo(220+u-1112,8+v-592)
const range=[-1,-.914,-.703,-.381,0,.381,.703,.914,1]
function paired(b,data,front,rear,tile,unit,gain,cold){
  // h, both projected sections, fore/aft centre, half-depth. A shared
  // perimeter keeps the joins closed even at oblique viewing angles.
  let last
  for(let j=0;j<data.length;j++){
    const [y,a,d,v,l,r,x,depth]=data[j]
    const [h,m,width]=unit(y,a,d,v,l,r)
    const row=range.map(t=>{
      const z=m+width*.5*t,df=depth*Math.sqrt(1-t*t)
      return {a:[x-df,h,z],b:[x+df,h,z],
        f:front((a+d+t*(d-a))*.5,y),r:rear((l+r-t*(r-l))*.5,v)}
    })
    for(let i=1;i<range.length;i++){
      if(last){
        const poly=[last[i],last[i-1],row[i-1],row[i]]
        b.surface(poly.map(p=>p.a),tile,poly.map(p=>p.f),gain)
        poly.reverse()
        b.surface(poly.map(p=>p.b),south,poly.map(p=>p.r),cold)
      }
      if(!j||j===data.length-1){
        const a=row[i-1],c=row[i]
        b.surface([a.a,c.a,c.b,a.b],ivory)
      }
    }
    last=row
  }
}
function central(b,jet){
  const section=rows=>paired(b,rows,west,back,face,
    (y,a,d,v,l,r)=>[4.296-(v-2251)/159.6,(970-(l+r)*.5)/160,
      .73*(r-l)/160+.27*(d-a)/112],1.111,1.258)
  section([
    [35,433,448,2251,990,1011,.004,.039],
    [39,421,454,2257,979,1021,.003,.139],
    [47,413,467,2272,965,1018,-.018,.23],
    [55,417,469,2282,962,1015,-.036,.233],
    [67,418,469,2295,967,1013,-.047,.211],
    [77,423,461,2304,976,1012,-.051,.154],
    [84,427,459,2318,973,1023,-.017,.19],
    [91,409,466,2326,967,1046,.006,.238],
    [99,395,478,2342,940,1057,.016,.279],
    [113,392,485,2357,942,1061,.016,.283],
    [127,392,479,2382,956,1057,.006,.274],
    [136,397,479,2396,957,1050,-.01,.27],
    [149,398,480,2419,960,1048,-.01,.241],
    [158,394,480,2433,967,1049,.016,.236],
    [170,398,482,2450,966,1056,.041,.241],
    [181,392,488,2464,959,1052,.057,.261],
    [191,390,483,2480,962,1051,.052,.238],
    [201,389,474,2496,976,1051,.048,.186],
    [207,389,468,2504,992,1050,.039,.146]
  ])
  // Near arm, from the shoulder over the elbow to the dolphin's tail.
  section([
    [97,470,478,2338,943,953,.039,.055],
    [106,468,484,2353,928,950,.038,.101],
    [123,468,483,2377,928,952,.033,.107],
    [137,467,479,2400,930,954,.032,.098],
    [151,462,480,2418,923,954,.022,.105],
    [164,458,475,2443,919,946,.004,.092],
    [176,455,474,2461,915,935,-.003,.078],
    [183,447,474,2477,893,928,-.017,.085],
    [188,449,468,2486,893,911,-.016,.055]
  ])
  // Supporting leg and the two carved masses behind it.
  section([
    [177,399,449,2462,993,1042,.003,.111],
    [188,397,450,2485,987,1053,.044,.181],
    [211,389,444,2512,997,1050,.048,.186],
    [229,387,439,2540,1000,1047,.022,.171],
    [247,390,430,2566,1007,1040,-.015,.13],
    [258,398,433,2584,998,1036,-.03,.135],
    [275,410,442,2603,988,1029,-.009,.128],
    [291,417,447,2622,986,1023,.02,.132],
    [318,425,448,2656,981,1008,.009,.099],
    [340,428,447,2683,976,997,.009,.084],
    [347,424,449,2696,969,1004,-.024,.128],
    [355,414,454,2708,958,1015,-.023,.157]
  ])
  section([
    [166,456,470,2441,952,965,.006,.055],
    [178,458,482,2454,941,963,.011,.076],
    [190,466,491,2472,925,961,.016,.106],
    [201,471,504,2485,915,964,.023,.128],
    [216,456,510,2504,927,987,.036,.165],
    [229,457,496,2523,936,996,.015,.186],
    [240,454,486,2542,948,997,-.006,.153],
    [252,453,478,2563,962,1002,-.045,.117],
    [263,449,476,2571,971,998,-.044,.097]
  ])
  // Forearm over the chest and the lower group on the Villa face. The
  // viewpoint behind this part is masked by the relief on the plinth.
  const cast=(rows,x,d)=>relief(b,face,[144,350],rows.map(([v,l,r])=>[v-28,l-372,r-372]),
    [x,1.43,0],[74,337],.00874,d,ivory,1.067)
  cast([[101,398,412],[112,391,417],[132,393,424],[144,400,434],[155,414,460],
    [163,428,464],[171,444,461]],-.134,.137)
  cast([[189,432,448],[210,426,453],[234,421,451],[251,417,444],[265,412,439],
    [289,415,442],[301,418,449],[327,423,449],[341,425,447],[356,418,455]],-.088,.151)
  cast([[236,404,412],[246,397,421],[256,389,422],[268,382,423],[282,388,422],
    [296,393,421],[308,399,416]],-.181,.152)
  cast([[238,456,475],[254,451,470],[270,437,498],[290,444,492],[323,441,477],
    [342,445,502],[361,418,505]],.008,.246)
  // Lower shell and the strip of projecting coral, visible on the
  // oblique Villa plate, run behind the leg into the pedestal. The cut
  // planes of the opposite relief are not exposed to the southern camera.
  b.frame(0,0,PI,()=>{
    const shell=(rows,d,m)=>relief(b,south,[816,512],rows.map(([y,l,r])=>
      [y-465+16,l-786+504,r-786+504]),[d,.866,0],[504+142,456],.004,
      m,ivory,1.039)
    shell([[499,922,943],[509,906,962],[522,901,990],[540,912,1029],
      [575,934,1044],[599,932,1051],[629,919,1055],[664,903,1047],
      [703,897,1012],[735,886,1006],[786,876,976],[819,856,955],
      [861,855,947],[891,916,951]],-.122,.23)
    shell([[517,949,962],[540,947,991],[568,952,1003],[604,960,1004],
      [629,963,1011],[655,968,1014],[683,959,1015],[703,941,1003],
      [724,940,988],[751,931,983],[789,930,966],[801,945,962]],-.284,.089)
    shell([[630,872,898],[648,859,934],[660,798,945],[685,802,950],[711,824,932],
      [752,816,936],[782,819,927],[819,832,921],[854,867,930]],-.017,.181)
  })
  jet(b,-.284,2.012,-.427,.664,.019,.811)
}
function triton(b,jet){
  // Front at 300 px in the Grandmont reference, back on the northern
  // Triton in the Villa photograph. Each leg and horn has its own return.
  const section=rows=>paired(b,rows,torrent,backSea,sea,
    (y,a,d)=>[.889+(391-y)*.00468,((a+d)*.5-133)*.00468,(d-a)*.00468],1.06,.973)
  section([
    [94,153,172,611,1222,1242,-.137,.026],
    [103,132,183,619,1217,1253,-.158,.114],
    [123,130,188,636,1213,1257,-.144,.13],
    [143,136,192,654,1218,1261,-.161,.139],
    [155,131,197,659,1206,1264,-.126,.127],
    [164,108,211,667,1187,1280,-.069,.131],
    [185,88,211,677,1171,1281,-.024,.173],
    [223,84,187,712,1168,1274,.006,.149],
    [239,86,186,725,1167,1266,.02,.168],
    [266,95,179,753,1170,1257,.055,.162],
    [281,87,176,770,1169,1255,.053,.144],
    [298,70,189,792,1163,1254,.085,.183],
    [315,59,217,812,1158,1263,.108,.19],
    [342,41,227,841,1158,1293,.093,.161],
    [361,39,224,857,1152,1323,.076,.136],
    [387,54,200,876,1170,1317,.083,.088]
  ])
  const cast=(rows,x,d)=>relief(b,sea,[255,315],rows.map(([v,l,r])=>[v-85,l-8,r-8]),
    [x,.889,0],[125,306],.00468,d,ivory,1.084)
  cast([[164,102,120],[181,87,128],[199,79,148],[226,68,144],[237,77,107]],-.038,.119)
  cast([[151,152,177],[163,148,202],[182,165,212],[205,199,238],[222,220,248],[236,222,246]],
    -.078,.092)
  cast([[136,144,167],[147,142,177],[168,130,192],[181,123,199],[193,128,191],[207,143,181]],-.221,.087)
  cast([[294,71,111],[319,29,127],[350,20,113],[379,29,103],[390,43,84]],-.037,.157)
  cast([[294,146,195],[321,143,220],[337,147,239],[369,163,245],[391,171,203]],-.049,.165)
  for(const u of [.015,.193])jet(b,-.304,1.836,u,.347,.014,.816)
}
// The two masks alternate at the re-entrant corners. The middle face,
// wings and tails are distinct cuts; a single convex silhouette would
// include the dark windows, construction tape and the water in the jets.
function pairedFish(b,jet){
  const material=tex('delfini')
  const cast=(rows,x,d,gain=1.038)=>relief(b,material,[478,287],rows,
    [x,.918,0],[241,278],.00331,d,ivory,gain,.822)
  // Bearded face below a scroll, flanked by the two raised fish heads.
  cast([[27,234,265],[36,210,281],[48,201,290],[63,196,298],[79,192,307],
    [105,188,305],[120,196,301],[139,197,294],[153,211,293],[169,215,287],
    [188,224,279],[202,225,269]],-.117,.162)
  cast([[165,220,265],[183,203,287],[207,186,300],[229,199,298],[243,205,277],
    [260,183,314],[270,176,311],[277,193,278]],-.026,.096)
  cast([[108,145,173],[119,138,177],[144,138,192],[165,149,192],
    [183,140,190],[202,157,198],[231,159,186]],-.159,.091)
  cast([[114,320,338],[128,304,347],[146,302,349],[157,310,341],
    [171,300,341],[193,310,358],[211,319,354]],-.159,.097)
  // Curl and fins on either side, rising behind the face.
  cast([[127,84,111],[131,73,126],[147,50,134],[168,37,135],[187,30,165],[202,30,173],
    [224,74,176],[240,87,171],[260,109,157],[267,132,160]],.009,.164)
  cast([[181,25,51],[207,12,86],[226,13,99],[243,18,95],[256,28,93],[262,49,75]],
    -.101,.113)
  cast([[134,372,394],[149,358,431],[173,353,448],[198,335,455],[216,336,435],
    [235,325,411],[252,332,397],[264,345,388]],.008,.169,.958)
  cast([[175,411,445],[198,398,463],[221,397,466],[234,411,459],[253,405,441],[264,409,427]],
    -.104,.122,.964)
  cast([[257,12,79],[269,22,112],[276,71,167]],.013,.114)
  cast([[259,376,436],[270,342,451],[277,304,422]],.015,.112)
  jet(b,-.257,1.331,0,.544,.015,.168)
}
function shellMask(b,jet){
  const material=tex('maschera')
  const cast=(rows,x,d)=>relief(b,material,[126,113],rows.map(([y,u,v])=>[y-159,u-198,v-198]),
    [x,.92,0],[83,100],.00815,d,ivory,1.16)
  cast([[166,286,292],[173,268,302],[180,259,305],[187,265,303],
    [193,265,303],[203,267,299],[214,269,297],[222,272,290],[242,273,289],
    [255,267,296],[259,276,287]],-.098,.147)
  // One split curled tail on each side. The opposite return has the
  // same form. Its tip was outside the original crop.
  for(const s of [1,-1]){
    b.frame(0,0,s<0?PI:0,()=>{
      cast([[193,255,262],[202,248,269],[214,243,267],[229,239,267],
        [245,245,259],[252,251,258]],.004,.104)
      cast([[228,218,230],[232,208,236],[239,205,253],[246,215,252],
        [250,227,245]],.008,.117)
    })
  }
  jet(b,-.222,1.302,0,.547,.015,.168)
}
export function moorGroup(b,jet){
  b.frame(0,0,-PI/4,()=>central(b,jet))
  const granite=0x999285
  b.lathe(0,0,[[.77,.409],[.885,.799],[.961,.832],[1.057,.693],[1.24,.59],
    [1.349,.779],[1.428,.746],[1.467,.479]],granite,16)
  b.around(0,0,3.359,4,()=>{
    triton(b,jet)
    b.lathe(0,0,[[.773,.542],[.838,.583],[.882,.531],[.923,.429]],granite,14)
  })
  // Coordinates relative to the registered basin. The near mask falls
  // between the 17th and 18th points of the inner loop in the survey.
  for(const [x,z,angle,sculpture] of [
    [3.73,-2.54,-.63,shellMask],[2.59,2.85,.812,pairedFish],
    [-2.879,2.967,2.351,shellMask],[-2.447,-3.115,-2.239,pairedFish]
  ]){
    b.frame(-z,x,angle-PI/2,()=>sculpture(b,jet))
  }
}
// The reddish Portasanta edge is stepped on the outside and rounded
// beneath the joint. The two photographs show a different waterline to
// that of the northern fountain. Use the extant inner survey outline as
// a proxy for the lobes, retaining the Moor's own surveyed outer basin.
export function portasanta(b,loop){
  const cut=[
    [.109,.944,0],[.161,.966,1],[.188,1.017,.985],[.249,1.041,.923],
    [.325,1.046,.593],[.371,1.041,.486],[.397,1.026,.328],[.419,1.028,.283],
    [.434,1.039,.194],[.452,1.035,.164],[.469,1.021,.082],[.479,1.018,.032],
    [.48,1.018, .992],[.727,1.018,.436],[.752,1.027,.411],[.833,1.031,.149],
    [.853,1.048,.134],[.881,1.055,.085],[.907,1.053,.036],[.934,1.041,.02]
  ]
  const rose=0xb4a096,rim=0xcbb6ad
  for(let i=0;i<loop.length;i++){
    const j=(i+1)%loop.length
    const p=(k,y,w)=>[loop[k][0]*w,y,loop[k][1]*w]
    const u=(i*107%13)/40
    const extent=Math.min(.634,Math.hypot(loop[i][0]-loop[j][0],loop[i][1]-loop[j][1])/2.38)
    for(let k=1;k<cut.length;k++){
      if(k===11)continue
      const [a,d,v]=cut[k-1],[h,w,t]=cut[k]
      const band=level=>k<11?426+level*71:334+level*76
      const q=(s,v)=>photo(221+261*(u+s*extent),band(v))
      b.surface([p(i,a,d),p(i,h,w),p(j,h,w),p(j,a,d)],south,
        [q(0,v),q(0,t),q(1,t),q(1,v)],k<11?1.91:1.737)
    }
    const a=p(i,.934,1.041),c=p(j,.934,1.041),d=p(i,.934,.955),e=p(j,.934,.955)
    b.surface([a,d,e,c],rim)
    b.surface([d,p(i,.75,.955),p(j,.75,.955),e],rose)
  }
}
export function southRail(b,border){
  const n=24,metal=0x393337,stone=0x56504d
  for(let i=0;i<n;i++){
    const p=border.getPoint(i/n),q=border.getPoint((i+1)/n)
    const at=(u,y)=>[p.x+(q.x-p.x)*u,y,p.y+(q.y-p.y)*u]
    b.lathe(p.x,p.y,[[0,.174],[.096,.176],[.133,.161],[.62,.16],
      [.653,.163],[.67,.146],[.737,.113],[.791,.048],[.796,.006]],stone,12)
    b.beam(at(0,.546),at(1,.546),.022,metal)
    // A pair of slim curled braces, not a second straight rail.
    b.close(()=>{
      const k=1/p.distanceTo(q)
      for(const s of [1,-1]){
        let last
        for(const [u,v]of [[.136,.305],[.249,.363],[.322,.365],[.437,.381],
          [.457,.401],[.462,.443],[.436,.493],[.384,.512],[.357,.498],
          [.343,.463],[.361,.433],[.384,.423],[.407,.437],[.399,.453]]){
          const a=at(s>0?u*k:1-u*k,v)
          if(last)b.beam(last,a,.012,metal)
          last=a
        }
      }
    },1)
  }
}

// Surface batches duplicate the boundary vertices for distinct photo
// coordinates. Smooth the shared section normals, preserving the hard
// cuts at the rim and sharp undercuts between separate sculpted parts.
export function sculptureNormals(group){
  for(const mesh of group.children){
    if(!/ · (moro|moorSouth|tritone|maschera|delfini|net(?:Nettuno|NereidWest|NereidEast|HorseSouth|HorseNorth|MaskSE|MaskSW|FishNE|FishNW))$/.test(mesh.name))continue
    if(/ · (tritone|delfini)$/.test(mesh.name)){
      // The Grandmont views have direct midday sun. Compress deep baked
      // shadows in just these two marble photographs before relighting them.
      const material=mesh.material,original=material.onBeforeCompile
      material.customProgramCacheKey=()=>'Fontana del Moro · stone'
      material.onBeforeCompile=shader=>{
        original(shader)
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\n diffuseColor.rgb=vec3(.099,.094,.086)+.645*sqrt(max(diffuseColor.rgb,vec3(0.)));')
      }
    }
    const g=mesh.geometry.attributes
    const p=g.position.array,n=g.normal.array
    const cache=new Map()
    for(let i=0;i<p.length;i+=3){
      if(p[i+1]<.957)continue
      const key=p[i]+' '+p[i+1]+' '+p[i+2]
      if(!cache.has(key))cache.set(key,[])
      cache.get(key).push(i)
    }
    const last=n.slice()
    for(const list of cache.values())for(const i of list){
      let x=0,y=0,z=0
      for(const j of list){
        if(last[i]*last[j]+last[i+1]*last[j+1]+last[i+2]*last[j+2]<.438)continue
        x+=last[j];y+=last[j+1];z+=last[j+2]
      }
      const l=Math.hypot(x,y,z)||1
      n[i]=x/l;n[i+1]=y/l;n[i+2]=z/l
    }
    g.normal.needsUpdate=true
  }
}
