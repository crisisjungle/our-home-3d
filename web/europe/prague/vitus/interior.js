import {crossingCorner} from './piers.js'
import {crossingFigures,pulpit} from './crossing.js'
import {frame,TAU,mix} from './mesh.js'
import {archivolt,balustrade,opening,windowBay,cornice} from './stone.js'
import {quadripartite,rectPlan} from './vaults.js'
import {organ} from './north.js'
import {adalbert,pews,royalTomb,sanctuary,sculpture} from './fittings.js'
const courses=[4.04,6.74]

function oratory(b) {
  const f=frame([90.87,12.56],[84.1,12.56])
  const w=f.w
  // The royal oratory has a suspended centre pendant and branch-like
  // ribs. It is cantilevered over the route into the royal palace.
  for(let s of [0,1]){
    const g=f.sub(w*s/2,w*(s+1)/2)
    const [x,z]=f.plan(w*s,0)
    b.post('trim',x,z,.267,.08,6,12)
    const u=g.w/2
    archivolt(b,g,g.w*.49,3.72,3.72,5.21,.036,.157,'limestone',22,1)
    for(const v of [-1,1]){
      const q=[g(u+v*g.w*.479,3.6,.074),g(u+v*.97,4.53,.117),g(u+v*.55,4.69,.127),g(u-v*.31,5.44,.136)]
      b.rail('trim',q,.096,7)
      for(let j=1;j<=2;j++)b.line('trim',q[j],g(u+v*(j===1?1.34:.93),j===1?5.25:5.42,.223),.052)
    }
  }
  b.prism('limestone',f,-.07,w+.07,5.29,5.68,-1.92,.24,1.22)
  b.prism('limestone',f,.05,w-.05,5.68,6.82,-.052,.187,1.19)
  b.panel('crest',f,.058,w-.058,5.71,6.81,.203,1.31)
  for(const y of [5.64,6.82]){
    b.line('trim',f(-.1,y,.24),f(w+.11,y,.24),.117,7,1.22)
  }
  const [x,z]=f.plan(w*.5)
  b.lathe('trim',x,3.25,z,[[0,.033],[.3,.17],[.45,.26],[.84,.247],[1.94,.523],[2.15,.71]],10,1.16)
}

function silverTomb(b) {
  // Tomb of John of Nepomuk. Its red canopy hangs from the vault. The
  // three independent photographs show different angles of the same work.
  const f=frame([98.98,11.08],[95.42,11.08])
  const w=f.w
  for(let j=0;j<3;j++){
    b.prism('block',f,-.31+j*.112,w+.31-j*.112,j*.139,(j+1)*.14,-1.44+j*.11,1.62-j*.11,.92)
  }
  b.prism('marble',f,.14,w-.14,.413,1.24,-1.04,.77,.73)
  b.prism('silverMetal',f,.22,w-.22,1.19,1.35,-.98,.94,.91)
  b.prism('ivory',f,.43,w-.43,1.32,1.387,.74,1.31,.95)
  const body=[
    [.08,.420,.435,.01,0],[.112,.373,.472,.21,0],[.162,.354,.486,.27,0],
    [.20,.381,.504,.21,0],[.243,.356,.512,.295,0],[.34,.301,.557,.341,0],
    [.395,.262,.584,.437,0],[.421,.222,.715,.572,0],[.47,.146,.793,.75,0],
    [.51,.11,.873,.91,0],[.57,.139,.773,.88,0],[.63,.231,.694,.76,.031],
    [.675,.285,.691,.7,0],[.723,.235,.68,.64,0],[.81,.2,.723,.91,0],
    [.886,.164,.79,.76,.04],[.923,.101,.78,.845,0],[.969,.103,.745,.92,0],
  ]
  sculpture(b,'silver',f,w*.5,1.23,.075,4.09,5.65,.78,body,1.36)
  for(let s of [-1,1]){
    const a=f.plan(w*.5+s*1.365,-.685*s),c=f.plan(w*.5+s*1.365,.685*s)
    sculpture(b,s===1?'silverRight':'silverLeft',frame(a,c),.69,1.125,.05,2.17,3.668,.427,[
      [.371,.233,.59,.21,0],[.414,.196,.727,.33,0],[.512,.115,.871,.62,0],
      [.656,.202,.796,.77,0],[.729,.079,.772,.63,.09],[.815,.143,.808,.812,.11],
      [.913,.166,.888,.475,0],[.98,.104,.895,.921,0],
    ],1.32)
    const [x,z]=f.plan(w*.5+s*1.887,.431)
    b.lathe('silverMetal',x,.332,z,[[0,.34],[.143,.391],[.24,.25],[.37,.176],[.56,.218],[.7,.13],
      [1.08,.13],[1.32,.242],[1.46,.19],[1.54,.36],[1.61,.363],[1.86,.164],[1.947,.024]],12,1.085)
    b.line('gilt',[x,2.06,z],[x,2.841,z],.048)
    b.post('candle',x,z,.033,2.77,2.97)
  }
  // Scalloped draperies, gathered at the four actual suspension points.
  for(let j=0;j<4;j++){
    const corner=[f(-.302,8.43,-1.117),f(w+.302,8.43,-1.117),f(w+.302,8.43,1.032),f(-.302,8.43,1.032)]
    const a=corner[j],c=corner[(j+1)%4]
    b.line('cable',a,[a[0],12.88,a[2]],.027)
    const at=(u,v)=>{
      const t=Math.sin(Math.PI*u)
      const fold=.10*Math.sin(10*Math.PI*v+.4*u)
      const dx=mix(a[0],c[0],u),dz=mix(a[2],c[2],u)
      const sag=(j%2===0?1.06:1.84)+.82*v
      return [dx+(dx-97.2)*(.087*v+fold),8.45-sag*t-fold*.65-(j%2?.17:0),dz+(dz-11.08)*(.11*v+fold)]
    }
    b.grid('red',22,18,at,null,(u,v)=>.92+.17*Math.sin(10*Math.PI*v+.4*u))
    b.rail('gilt',Array.from({length:25},(_,k)=>at(k/24,1)),.027)
  }
}

function chandelier(b) {
  const x=64.69,z=20.67
  b.post('gilt',x,z,.027,5.17,13.18,6)
  for(const [r,y,n] of [[.974,5.62,18],[.704,6.47,12],[.32,7.48,8]]){
    const pts=Array.from({length:n*2+1},(_,i)=>[x+r*Math.cos(i*Math.PI/n),y,z+r*Math.sin(i*Math.PI/n)])
    b.rail('gilt',pts,.061)
    for(let k=0;k<n;k++){
      const t=TAU*k/n,A=pts[k*2],u=Math.cos(t),v=Math.sin(t)
      b.post('gilt',A[0],A[2],.031,y-.072,y+.213,6)
      b.post('candle',A[0],A[2],.043,y+.175,y+.323,7)
      b.lathe('gilt',A[0],y-.262,A[2],[[0,.01],[.053,.058],[.131,.035],[.2,.008]],6)
      if(k%3===0)b.line('gilt',A,[x+u*.28,y+1.48,z+v*.28],.019,6)
    }
  }
  for(let i=0;i<12;i++){
    const t=TAU*i/12
    b.rail('gilt',Array.from({length:10},(_,j)=>{
      const r=.94*(j/9)**.65
      return [x+Math.cos(t)*r,4.733+j*.096,z+Math.sin(t)*r]
    }),.024)
  }
  b.lathe('gilt',x,4.681,z,[[0,.028],[.103,.144],[.254,.241],[.362,.148],[.682,.072],[.771,.022]])
}

function chapel(b) {
  // Saint Wenceslas. South-east of the crossing in the original masonry.
  const x0=59.35,x1=70,z0=15.38,z1=25.89
  const shape=rectPlan(x0,z0,x1,z1)
  const north=frame([x0,z0],[x1,z0]),east=frame([x1,z0],[x1,z1])
  const south=frame([x1,z1],[x0,z1]),west=frame([x0,z1],[x0,z0])
  // The high walls at the transept and two lower arches overlap the
  // older enclosure. There is no corridor through the treasury.
  b.grid('chapelFloor',26,26,(u,v)=>[mix(x0,x1,u),.0078,mix(z0,z1,v)],(u,v)=>[u*5.53,1-v*5.49],.97)
  b.grid('tiles',12,3,(u,v)=>[mix(x0,x1,u),.002,mix(14.32,z0,v)],(u,v)=>[u*2.06,1-v*.23])
  b.prism('ashlar',west,0,west.w,13.02,25.02,-.21,.00,.89,courses)
  b.prism('ashlar',north,0,north.w,0,13.69,-.46,.0,.85,courses)
  b.prism('ashlar',east,0,east.w,0,13.69,-.27,.0,.85,courses)
  const pass=west.sub(7.22,9.58)
  b.prism('ashlar',west,0,7.24,0,13.69,-.26,0,.89,courses)
  b.prism('ashlar',west,9.56,west.w,0,13.69,-.26,0,.89,courses)
  opening(b,pass,{lo:0,spring:2.44,apex:3.62,r:1.086,top:13.69,face:.02,back:-.27,steps:3})
  archivolt(b,pass,1.176,0,2.42,3.71,-.31,.107,'limestone')
  for(let i=0;i<2;i++){
    const f=south.sub(i*south.w*.5,(i+1)*south.w*.5)
    windowBay(b,f,'chapelWindow',{base:0,lo:4.04,r:1.237,spring:9.05,apex:11.74,top:13.66,depth:.22,face:.085})
  }
  const northWall=frame([x1,14.77],[x0,14.77])
  // The northern portal is recessed under the historic painted arms.
  // The secondary edge of the wall joins the chamfer facing the crossing.
  const g=northWall.sub(3.72,northWall.w)
  b.prism('ashlar',northWall,0,3.72,0,14.19,-.26,.03,.94,courses)
  opening(b,g,{r:1.514,lo:0,spring:4.313,apex:5.972,top:14.19,face:.032,back:-.478,steps:3,n:32})
  for(let s of [-1,1]){
    const [x,z]=g.plan(g.w*.5+s*1.577,.09)
    b.lathe('trim',x,0,z,[[0,.242],[.65,.262],[.71,.195],[1.04,.186],
      [1.141,.106],[4.028,.106],[4.124,.161],[4.184,.164],[4.268,.225],[4.311,.221]],9)
  }
  b.panel('wenceslasDoor',g,g.w*.5-1.407,g.w*.5+1.407,.007,3.91,-.092,1.06)
  archivolt(b,g,1.423,0,3.64,4.33,-.013,.109,'limestone')
  for(const [i,f] of [north,east,south,west].entries()){
    const w=f.w
    const width=i===3?7.176:w
    const stone=[
      ['crucifix','northStone','resurrection'],
      ['northStone','eastPassion','northStone'],
      ['southStone','southStone','passion'],
      ['northStone','passion','northStone'],
    ][i]
    const edges=i===1?[0,.241,.759,1]:[0,.333,.667,1]
    for(let j=0;j<3;j++){
      const a=width*edges[j],e=width*edges[j+1]
      b.panel(stone[j],f,a+.021,e-.017,1.23,3.95,.124,1.085,null,7,4)
      b.prism('gildedOak',f,a-.017,a+.045,1.27,3.943,.126,.164,.96)
    }
    b.prism('marble',f,0,width,0,1.27,.04,.15,1.14)
    for(const y of [1.17,1.267,3.99,4.073]){
      b.line('gilt',f(0,y,.175),f(width,y,.175),.031,6,.83)
    }
    if(i===1){
      // The upper central register and all four surrounding panels are
      // taken from below the chandelier. It is a separate object here.
      const cut=[0,.246,.754,1]
      for(let j=0;j<3;j++){
        const u=f.sub(w*cut[j],w*cut[j+1])
        b.panel(['eastLeft','eastCycle','wenceslas'][j],u,.026,u.w-.026,4.088,12.54,.105,.974,null,12,15)
        archivolt(b,u,u.w*.488,4.08,9.28,12.46,.149,.047,'gildedOak')
        b.prism('gildedOak',f,w*cut[j]-.048,w*cut[j]+.048,3.996,9.25,.097,.165,.96)
      }
      // The standing sculpture in the painting has a separate metre-scale
      // profile. Its head and feet remain on the same image control points.
      const sc=[[.006,.431,.46,.012],[.06,.367,.581,.227],[.124,.326,.639,.256],
        [.187,.361,.58,.234],[.227,.212,.745,.478],[.303,.138,.86,.68],
        [.456,.166,.852,.704],[.556,.217,.802,.754],[.714,.206,.831,.642],
        [.868,.23,.814,.579],[.939,.213,.793,.576],[.986,.222,.814,.604]]
      sculpture(b,'eastSaint',f,w*.503,4.14,.225,.963,1.931,.189,sc.map(t=>[...t,0]),1.11)
      b.line('brass',f(w*.464,4.17,.429),f(w*.454,6.289,.398),.015,6)
      b.prism('brass',f,w*.461,w*.546,4.08,4.152,.096,.477)
    }else if(i!==2){
      const painted=i===0?['legends','northLegend']:['legends','wenceslasSouth']
      for(let j=0;j<2;j++){
        const u=f.sub(w*j/2,w*(j+1)/2)
        b.panel(painted[j],u,.04,u.w-.04,4.088,12.54,.105,.993,null,6,11)
        archivolt(b,u,u.w*.487,4.08,9.28,12.46,.17,.057,'gildedOak')
      }
    }else{
      const u=f.sub(w*.375,w*.625)
      b.panel('wenceslasSouth',u,0,u.w,4.08,11.93,.115,1.04)
    }
    const [x,z]=f.plan(.19,.197)
    b.post('gildedOak',x,z,.068,1.27,9.55,7)
  }
  // Liturgical altar and the reliquary chest below the southern windows.
  b.panel('wenceslasDoor',west,2.62,4.547,0,3.255,.18,1.16)
  const c=east.w*.5
  b.prism('marble',east,c-1.31,c+1.31,0,1.136,.17,1.143,.89)
  b.prism('brass',east,c-1.58,c+1.58,0,.126,.16,1.338,.79)
  b.panel('chapelAltar',east,c-1.29,c+1.29,.113,1.116,1.171,1.23)
  b.prism('ivory',east,c-1.47,c+1.47,1.114,1.202,.14,1.29,.985)
  b.prism('red',east,c-1.247,c+1.247,1.199,1.239,.189,1.033,.791)
  for(let side of [-1,1]){
    for(let i=0;i<3;i++){
      const [x,z]=east.plan(c+side*(.363+i*.253),.59)
      b.lathe('brass',x,1.219,z,[[0,.072],[.052,.076],[.102,.032],[.257,.023],[.297,.047],[.336,.023]],8)
      b.post('ivory',x,z,.038,1.551,1.851)
    }
  }
  const tomb=frame([68.11,23.20],[63.768,23.20])
  b.prism('marble',tomb,0,tomb.w,.008,.23,-1.82,.16,.79)
  b.prism('gilt',tomb,.12,tomb.w-.12,.23,1.497,-1.683,-.03,.95)
  b.panel('wenceslasTomb',tomb,.11,tomb.w-.11,.24,1.45,.0,1.15)
  b.panel('wenceslasFront',frame(tomb.plan(tomb.w-.014,-1.68),tomb.plan(tomb.w-.014,.006)),.0,1.681,.24,1.445,.024,1.11)
  b.prism('red',tomb,.085,tomb.w-.085,1.44,1.506,-1.76,.028)
  const shrine=frame([66.84,23.24],[66.84,24.92])
  b.prism('oak',shrine,0,shrine.w,1.466,3.048,-1.24,.0,.984)
  for(let side of [0,shrine.w]){
    b.face('oak',shrine(side,3.048,-1.24),shrine(.84,3.96,-1.24),shrine(.84,3.96,0),shrine(side,3.048,0))
    b.line('gilt',shrine(side,3.048,.025),shrine(.84,3.96,.025),.039,6)
    b.line('gilt',shrine(side,1.47,.023),shrine(side,3.056,.023),.033,6)
  }
  b.face('oak',shrine(0,3.048,-1.24),shrine(.84,3.96,-1.24),shrine(shrine.w,3.048,-1.24))
  b.line('gilt',shrine(.84,3.96,-1.24),shrine(.84,3.96,.04),.041,6)
  b.panel('chapelPanel',shrine,.041,shrine.w-.041,1.48,3.051,.02,.97)
  for(let i=0;i<5;i++){
    const q=tomb.plan(.443+i*.844,-.267)
    b.post('gilt',q[0],q[1],.041,1.49,1.748)
    b.post('ivory',q[0],q[1],.053,1.75,2.009)
  }
  quadripartite(b,shape,8.39,12.55,13.15,{n:19,r:.094,gold:true,star:true})
  chandelier(b)
}

function galleryBust(b){
  // John of Luxembourg, after the surviving stone portrait in the
  // triforium. A single recorded likeness, never repeated as other people.
  const f=frame([81.67,-6.396],[83.28,-6.396])
  b.prism('trim',f,.29,1.29,14.89,15.041,-.36,.28)
  sculpture(b,'kingJohn',f,.804,15.03,0,.905,.961,.238,[
    [.096,.594,.61,.0,0],[.109,.529,.748,.31,0],[.189,.477,.79,.63,0],
    [.27,.442,.782,.74,.16],[.434,.409,.764,.87,.128],[.533,.397,.75,.94,.134],
    [.638,.391,.758,.89,.021],[.731,.245,.81,.79,0],[.792,.14,.905,.861,.046],
    [.854,.063,.977,.93,.087],[.954,.022,.967,1,.123],[.98,.122,.915,.74,.11],
  ],1.27)
}

function altars(b){
  // The three-leaf retable in the axial chapel and the two neighbouring
  // relic chapels are fitted between the radiating piers.
  const mary=frame([116.58,-1.83],[116.58,1.83])
  b.prism('marble',mary,.0,mary.w,.0,1.18,-.45,.66)
  b.prism('gilt',mary,.06,mary.w-.06,1.04,3.36,-.14,.15)
  b.panel('triptych',mary,.11,mary.w-.11,1.12,3.32,.16,1.14)
  const relics=frame([112.96,7.61],[111.17,11.65])
  b.prism('marble',relics,.44,relics.w-.44,.0,.98,-.3,.65)
  b.panel('relics',relics,.84,relics.w-.84,.876,4.38,.02,1.12)
  const sigismund=frame([65.62,-20.18],[68.91,-20.18])
  b.prism('oakDark',sigismund,.18,sigismund.w-.18,.0,.93,-.27,.39)
  b.panel('sigismund',sigismund,.38,sigismund.w-.38,.841,4.19,.12,1.0)
}

export function furnish(b){
  pews(b)
  adalbert(b)
  sanctuary(b)
  organ(b)
  royalTomb(b)
  oratory(b)
  silverTomb(b)
  chapel(b)
  crossingFigures(b)
  crossingCorner(b)
  pulpit(b)
  galleryBust(b)
  altars(b)
}
