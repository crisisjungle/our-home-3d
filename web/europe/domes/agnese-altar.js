// Sant'Agnese in Agone, west arm and the two adjoining diagonal chapels.
// Coordinates in this file are local to crossArm. X = 0 is 25.45 metres
// from the origin of the room. +X goes from the nave to the Guidi relief.
// Image measurements and independent references are in agnese_altars.py.
import { PI, TAU, tex, lit, frame } from './stonework.js'
import { pair, bronze, slab, lintel, pilaster, door } from './sanctuary.js'
import { relief } from './carved-relief.js'

const dark=0x48322a,gold=0xad7b3d,copper=0x804c32
const marble=0xb6a594,stone=0x9b8b80,velvet=0x591221,leaves=0x27301c
const lerp=(a,b,t)=>a+(b-a)*t
const crop=(map,left,top,right,bottom,gain=1)=>tex(map,0xffffff,
  (_,i)=>[i===1||i===2?right:left,1-(i<2?bottom:top)],gain)
const front=(l,t,r,b,k=1)=>crop('altarA',l/500,t/750,r/500,b/750,k)

// A shallow photographic carving, back and edge included. Coordinates
// are relative to the source plate rather than the packed atlas dimensions.
function figure(b,key,w,h,rows,x,y,z,u,v,scale,depth,back,gain=1.14){
  relief(b,tex(key),[w,h],rows,[x,y,z],[u,v],scale,depth,back,gain,.44)
}

// Register the unobstructed dove and broken scrolls in Chabe01 with the
// larger plate by Fallaner. The lamp hangs in front in one photo and below
// the relief in the other. No lamp, person or ceiling is in these strips.
function registered(x,y){
  const k=.0000255*x-.0001032*y+1
  const u=(1.2841702*x-.0379054*y-350.778938)/k
  const v=(.0241698*x+1.2000841*y-558.733334)/k
  return [u,v]
}
function summitPoint(x,y,offset){
  const [u,v]=registered(x,y)
  const z=(u-250)*.02058
  const curl=Math.min(1,Math.max(0,(Math.abs(z)-1.466)/.945))
  const cheek=Math.min(1,Math.max(0,(Math.abs(z)-2.802)/.624))
  return [3.287+.356*curl*curl+.31*cheek-offset,
    9.932+(194-v)*.020834+.117*curl,z]
}
function crest(b,rows,depth,thick,n=18,gain=1.41,finish=copper){
  let prev
  const mat=tex('agSummit',finish===marble?0xfcebe2:0xffdfc3)
  for(let j=0;j<rows.length;j++){
    const [y,l,r,q=0]=rows[j]
    const row=Array.from({length:n+1},(_,k)=>{
      const t=k/n,u=lerp(l,r,t)
      const p=summitPoint(u,y,q+depth*Math.sin(t*PI))
      const [a,v]=registered(u,y)
      return {p,back:[p[0]+thick,p[1],p[2]],uv:[(u-317)/305,(690-y)/198],ref:[a/500,1-v/750]}
    })
    if(prev){
      for(let i=1;i<=n;i++){
        const face=[prev[i-1],prev[i],row[i],row[i-1]]
        // The cable that crosses the left side of the cornice is in a
        // different position in the second exposure.
        const frieze=rows[0][0]===604
        if(frieze&&y>=620)b.surface(face.map(a=>a.p),tex('altarA'),face.map(a=>a.ref),1.138)
        else b.surface(face.map(a=>a.p),mat,face.map(a=>{
          const [u,v]=a.uv
          // The 1.7 pixel chain is over a continuous moulding. Sample
          // adjacent marble on the same course either side of the line.
          return frieze&&u>.348&&u<.386?[u+.019,v]:a.uv
        }),gain)
        b.surface(face.map(a=>a.back).reverse(),finish)
      }
      for(const i of [0,n])b.surface([prev[i].p,row[i].p,row[i].back,prev[i].back],finish)
    }
    if(!j||j===rows.length-1){
      for(let i=1;i<=n;i++)b.surface([row[i-1].p,row[i].p,row[i].back,row[i-1].back],finish)
    }
    prev=row
  }
}

export function corniceReturn(b,back,span){
  // The projecting course and rows of consoles are visible below the
  // blue marble panel. Preserve the separate wing returns and deep joints.
  const x=back-2.632
  const profile=[[13.271,0],[13.184,-.064],[13.156,-.081],[13.042,.038],[12.996,-.021],
    [12.949,-.08],[12.831,.098],[12.767,.174],[12.684,.271],[12.534,.302],
    [12.394,.343],[12.319,.366],[12.185,.324],[12.064,.421],[11.931,.474],[11.829,.555],
    [11.673,.593],[11.467,.777],[11.433,.703],[11.316,.804],[11.111,.831],[10.651,.861],[10.321,.87],[10.146,1.062],[9.983,1.063]]
  const step=span/18
  for(let j=0;j<18;j++){
    const z0=step*(j-9),z1=z0+step
    for(let k=1;k<profile.length;k++){
      const [y,d]=profile[k-1],[h,q]=profile[k]
      const hi=43+(13.271-y)*39,lo=43+(13.271-h)*39
      const u=j%2?90:104
      const top=hi>=114?92:hi,low=lo>=114?113:lo
      b.surface([[x+q,h,z0],[x+q,h,z1],[x+d,y,z1],[x+d,y,z0]],
        front(u,top,u+14,low,k<7?1.132:k<13?.896:.661))
    }
    b.box(x+.289,12.468,z0+.113,.279,.431,.229,0x584f47)
    b.wall(x+.146,12.244,z0+.113,.241,.441,front(83,70,97,96,.781))
  }
}

export function copperCrown(b){
  // The frieze turns forward over each pair of columns and under the axis
  // of the central rays. Separate projections leave daylight in the scrolls.
  b.box(4.634,9.416,0,1.712,1.094,7.083,0x58442e)
  for(const s of pair){
    // Stone beneath each seated figure follows the roll towards the
    // foot of the split pediment. Both curves meet the return below.
    b.beam([3.611,11.513,1.91*s],[3.589,11.094,2.499*s],.221,0x85573c,.348,[1,0,0])
    b.beam([3.601,11.098,2.454*s],[3.891,10.289,3.043*s],.124,copper,.241,[1,0,0])
  }
  crest(b,[
    [604,354,580,.202],[607,331,601,.224],[611,329,610,.244],
    [614,331,608,.271],[617,335,605,.199],[620,337,604,.156],
    [625,339,602,.11],[629,344,601,-.071],[633,345,600,-.153],
    [641,347,598,-.182],[647,344,599,-.028],[650,345,599,.006],
    [653,346,597,-.04],[658,349,595,.018],[660,351,592,-.043],
  ],.045,.412,54,1.264)
  // Central pedestal, dove and open rays.
  crest(b,[
    [501,474,480,.276],[505,463,488,.218],[513,451,496,.189],
    [521,437,506,.178],[529,427,513,.141],[536,429,515,.149],
    [544,437,510,.144],[551,439,507,.192],[561,440,505,.14],
    [571,443,502,.087],[582,442,505,.061],[590,438,511,.061],
    [596,433,519,.094],[601,426,529,.168],[605,419,533,.177],
    [608,414,536,.173],
  ],.108,.424,26,1.397)
  crest(b,[[548,470,475,.207],[552,462,482,.225],[555,459,485,.23],
    [558,462,482,.217],[561,470,477,.207]],.115,.14,8,1.519,marble)
  // Left and right volutiform pediments and the folds behind each angel.
  crest(b,[[554,401,417],[557,393,421,.034],[561,389,424,.093],
    [565,385,429,.152],[568,384,432,.187],[572,382,433,.174],
    [575,379,431,.105],[579,378,420,.067],[585,374,415,.047],
    [591,368,413,.06],[596,357,414,.125],[601,354,418,.154],[606,351,423,.198]],.074,.352)
  crest(b,[[551,526,537],[554,522,544,.083],[557,519,551,.128],
    [563,516,556,.167],[568,512,560,.134],[573,515,563,.112],
    [578,523,567,.067],[583,532,570,.077],[590,537,576,.114],
    [595,536,586,.155],[601,533,589,.179],[606,529,593,.209]],.076,.37)
  // The two white figures are seated in different poses, with their feet
  // clear of the copper. Split head, wings and limbs avoid a filled outline.
  for(const [z,rows]of [
    [-2.173,[[78,168,176],[81,164,178],[84,162,178],[90,161,176],
      [96,160,175],[100,151,178],[106,147,177],[111,148,178],[116,145,174],
      [121,139,168],[125,137,152],[127,132,149],[132,125,145],
      [138,117,137],[144,114,128],[149,114,119],[155,107,114],[157,103,109]]],
    [-2.173,[[83,143,148],[89,139,151],[93,136,154],[99,134,155],[104,133,151],
      [111,132,145],[117,128,141],[123,122,138],[129,117,132],[136,113,125],[144,111,117]]],
    [-2.173,[[101,154,162],[106,153,167],[110,156,177],[112,168,184],[115,177,186]]],
    [2.173,[[77,324,331],[81,321,333],[86,319,334],[94,323,334],
      [98,324,342],[103,321,345],[109,323,346],[114,329,351],[119,334,362],
      [124,344,365],[129,353,374],[135,363,382],[141,373,392],[147,383,395],[154,390,402],[157,396,407]]],
    [2.173,[[76,349,351],[81,346,356],[87,345,361],[93,342,363],[101,339,364],
      [105,345,367],[111,353,374],[115,362,377],[119,370,377]]],
    [2.173,[[92,337,339],[95,328,340],[98,317,336],[101,306,331],[103,303,317],[106,310,318]]],
  ]){
    const narrow=rows.length<8
    figure(b,'altarA',500,750,rows,narrow?3.208:3.34,z<0?10.681:10.556,
      z<0?-2.127:1.983,z<0?150:346,157,.02247,
      narrow?.092:.191,0x8f785f,1.159)
  }
  for(const rows of [
    [[520,437,441],[527,433,443],[532,430,438],[536,428,433],[540,424,431],[546,425,429]],
    [[516,502,507],[524,499,510],[531,502,512],[539,500,506],[547,499,504]],
  ])crest(b,rows.map(([v,l,r])=>[v,l,r,.163]),.169,.21,10,1.211,marble)
  // Rear returns at the two square ends of the entablature.
  for(const s of pair){
    b.box(4.699,9.763,3.478*s,1.477,.411,.729,0x5a3a2a)
    b.box(4.396,9.928,3.574*s,1.44,.16,.748,0x7f5232)
  }
}

// The lamp is not the dark spot in the relief. The rise of the three
// stays, rim and lower ball is visible separately in the wider Nikon view.
export function suspendedLamp(b){
  const x=-1.607,z=.109,h=7.375
  b.cylinder(x,z,h+1.907,18.887,.013,dark,7)
  b.lathe(x,z,[[h+1.785,.064],[h+1.836,.106],[h+1.93,.147],
    [h+2.047,.166],[h+2.105,.076],[h+2.143,.029]],tex('agHanging',0xffffff,([,y,v])=>[.707+(v-z)*.315,.653+(y-h-1.785)*.233],.728),16)
  const metal=0x48382b
  const rows=[[0,.012],[.102,.047],[.148,.136],[.21,.211],[.298,.248],
    [.382,.203],[.433,.171],[.532,.276],[.592,.336],[.677,.347],[.736,.302],
    [.838,.274],[.911,.291],[.999,.271],[1.077,.214],[1.116,.163],[1.167,.024]]
  const uv=([,y,v])=>[(261.4+67.4*(v-z))/500,1-(204-67.86*(y-h))/750]
  b.lathe(x,z,rows.map(([y,r])=>[y+h,r]),tex('altarA',0xffffff,uv,1.192),24)
  for(let j=0;j<3;j++){
    const a=TAU*j/3
    const at=(r,k)=>[x+r*Math.sin(a),h+k,z+r*Math.cos(a)]
    b.beam(at(.29,.899),at(.066,1.863),.014,metal)
    b.beam(at(.311,.695),at(.322,.979),.023,metal)
    b.beam(at(.322,.979),at(.241,1.048),.021,metal)
  }
  for(const [y,r]of [[.09,.044],[.445,.207],[.653,.363],[.721,.349],[.959,.314],[1.039,.27]])
    b.cylinder(x,z,h+y,h+y+.026,r,metal,21)
}

export function greenSocle(b,x,z,s){
  // Only the exposed marble can be used here. In both photographs a
  // freestanding candelabrum obscures the centre of each lower pedestal.
  const a=x-1.386,u=s<0?58:345
  b.wall(a,2.018,z,1.62,.824,front(u,565,u+97,617,1.195))
  const [l,r]=s<0?[71,94]:[371,381]
  b.wall(a,.52,z,1.624,1.523,front(l,625,r,685,1.332))
  for(const q of pair){
    const h=z+.357*q
    const [u0,v0,u1,v1]=s<0?(q<0?[70,625,91,681]:[85,625,99,682]):
      (q<0?[370,625,381,680]:[413,623,430,642])
    b.wall(a-.025,.641,h,.576,1.289,front(u0,v0,u1,v1,1.102))
    frame(b,a-.028,.594,h,.674,1.378,.041,.041,0x816043)
  }
  for(const [h,thick]of [[.519,.082],[.61,.039],[2.014,.045],[2.182,.041],[2.239,.045],
    [2.681,.043],[2.753,.079],[2.81,.046]]){
    b.box(x-.711,h,z,1.496,thick,1.722,0x765438)
    b.wall(x-1.467,h-thick*.5,z,1.718,thick,front(u,598,u+97,603,1.17))
  }
}

// Two separate runners in NikonZ7II. They stop at the dark plinth under
// the freestanding altar. Two red risers are visible below the marble.
export function altarRunners(b){
  const carpet=0x490814
  // The exposed landing and nose in the 2025 side view are rose stone,
  // appreciably darker than the lower aisle and the altar cloth.
  const landing=tex('agBowedStone',0xffffff,null,.754)
  for(let i=0;i<5;i++){
    const z=(i-2)*1.665
    slab(b,2.579,z,.447,3.191,1.665,landing)
    b.wall(.962,.307,z,1.664,.136,crop('agBowedStone',0,.5,1,.98,.717))
  }
  b.box(-.548,.009,0,1.501,.018,2.357,0x241a19)
  b.box(.618,.159,0,.773,.312,2.362,0x3a2922)
  slab(b,.616,0,.318,.769,2.357,tex('agBowedStone',0xffffff,null,.602))
  b.wall(.229,.014,0,2.361,.302,tex('agBowedStone',0xffffff,null,.639))
  for(const s of pair){
    const z=1.763*s,w=1.154
    for(const [x0,x1,y,riser,map,tile]of [[-1.233,-.846,.151,.003,'agRunnerFoot','agRunnerTread'],
      [-.847,1.014,.307,.15,'agRunnerRiser','agRunner']]){
      b.box((x0+x1)/2,y*.5,z,x1-x0,y-.004,w,carpet)
      b.wall(x0-.003,riser,z,w,y-riser,tex(map))
      const rows=tile==='agRunner'?3:1
      for(let j=0;j<rows;j++){
        const a=lerp(x0,x1,j/rows),c=lerp(x0,x1,(j+1)/rows)
        slab(b,(a+c)/2,z,y,c-a,w,tex(tile,0xffffff,null,.936))
      }
    }
  }
}

// The bowed marble dais is clearest in the 2025 oblique shot. In the
// 2020 and 2022 views a second table stands below the carpeted steps.
function roundedDais(b){
  const at=(a,r,w,y)=>[3.53-r*Math.sin(a),y,w*Math.cos(a)]
  for(const [y0,y,r,w,col]of [[.455,.537,1.474,2.596,0x916e55],
    [.537,.611,1.321,2.421,0xab8463],[.611,.681,1.167,2.201,0x8f674d]]){
    const s0=at(0,r,w,y)
    for(let i=0;i<36;i++){
      const a=i*PI/36,c=(i+1)*PI/36
      const p=at(a,r,w,y),q=at(c,r,w,y)
      if(i)b.surface([s0,p,q],col)
      const u=i%4/4,v=u+.25
      b.surface([at(a,r,w,y0),at(c,r,w,y0),q,p],tex('agBowedStone'),
        [[u,.011],[v,.011],[v,.497],[u,.497]],.976)
      b.surface([at(a,r+.017,w+.017,y-.02),at(c,r+.017,w+.017,y-.02),q,p],0xb48e65)
    }
    b.box(3.848,(y0+y)/2,0,.64,y-y0,2*w,col)
  }
}

function highTable(b){
  roundedDais(b)
  // Folded cloth on the flaring marble support. Use the oblique photo
  // instead of the straight-on one where the other table hides the base.
  const face=2.698
  const top=1.334
  const courses=[[.68,1.066,.085],[.722,1.129,.057],[.812,1.048,.08],
    [.917,1.173,.025],[.978,1.306,.014],[1.057,1.474,-.028],[1.124,1.503,-.045],
    [1.167,1.559,-.061],[1.212,1.587,-.07],[1.258,1.597,-.068],[top,1.607,-.056]]
  const img=tex('agMensa')
  for(let i=1;i<courses.length;i++){
    const [y0,w0,d0]=courses[i-1],[y1,w1,d1]=courses[i]
    const row=(u,y,w,d)=>[face+d+.009*Math.cos(46*PI*u),y,w*(u*2-1)]
    const uv=(u,y,w)=>[.503+(u-.5)*.921*w/1.607,.071+.881*(y-.68)/(top-.68)]
    for(let j=0;j<48;j++){
      const a=j/48,c=(j+1)/48
      b.surface([row(a,y0,w0,d0),row(c,y0,w0,d0),row(c,y1,w1,d1),row(a,y1,w1,d1)],img,
        [uv(a,y0,w0),uv(c,y0,w0),uv(c,y1,w1),uv(a,y1,w1)],1.161)
    }
    for(const u of [0,1]){
      const p=row(u,y0,w0,d0),q=row(u,y1,w1,d1)
      b.surface([p,q,[3.873,y1,q[2]],[3.873,y0,p[2]]],y1>1.16?marble:0x56362d)
    }
  }
  b.box(3.285,top-.036,0,1.165,.071,3.197,0xe2dad3)
  b.box(4.512,1.934,0,1.339,2.328,3.912,0x593728)
  // Avoid a second outline of the four tapers behind the real holders.
  b.wall(3.829,1.304,0,3.909,1.924,front(177,549,189,597,.61))
  // Two narrow ledges, a central tabernacle and the gilded candleholders.
  b.box(3.531,1.388,0,.776,.124,3.741,0x543b32)
  b.wall(3.136,1.343,0,3.733,.117,front(157,622,346,636,1.53))
  for(const [h,d,w]of [[1.456,.48,3.676],[1.857,.223,3.708],[2.989,.142,3.843]]){
    b.box(3.846-d/2,h,0,d,.051,w,0x936338)
  }
  const gilded=tex('agArms',0xdcd7ee,null,.443)
  const p=(u,v,d)=>[3.701-d,1.469+(322-v)*.007714,(u-286)*.00827]
  const uv=(u,v)=>[u/528,1-v/368]
  const reliefGrid=(edges,rows,depth)=>{
    for(let i=1;i<edges.length;i++)for(let j=1;j<rows.length;j++){
      const vertex=(x,y)=>[edges[x],rows[y],depth(x,y)]
      const q=[vertex(i-1,j),vertex(i,j),vertex(i,j-1),vertex(i-1,j-1)]
      b.surface(q.map(a=>p(...a)),gilded,q.map(a=>uv(...a)))
    }
  }
  reliefGrid([76,94,116,147,196,244,286,329,376,421,445,476,498],
    [127,148,169,203,221,242,269,291,322],(u,v)=>u===0||u===12?0:.041+.017*(v%2))
  const shrine=[[149,274,299],[159,268,304],[171,266,309],[186,257,317],
    [204,263,309],[214,253,318],[224,260,314],[230,272,303],[238,249,322],
    [247,244,327],[253,250,323],[296,250,320],[305,241,329],[318,239,330]]
  figure(b,'agArms',528,368,shrine,3.4,1.474,0,286,318,.00814,.248,gold,.452)
  b.box(3.558,1.895,0,.413,.807,.582,bronze)
  for(const u of [145,198,376,421]){
    const z=(u-286)*.00826
    const stand=[[134,u-3,u+3],[155,u-3,u+3],[165,u-15,u+15],
      [174,u-15,u+15],[186,u-7,u+7],[218,u-9,u+9],[244,u-8,u+8],
      [257,u-16,u+16],[269,u-12,u+12],[283,u-10,u+10],[303,u-18,u+18],[317,u-21,u+21]]
    figure(b,'agArms',528,368,stand,3.578,1.465,z,u,317,.00812,.102,bronze,.431)
    b.cylinder(3.52,z,2.899,3.081,.026,0xf0e5d5,8)
  }
  // White bouquets and the small ruby lamp on the edge of the cloth.
  for(const u of [196,303]){
    const z=(u-250)*.0182
    figure(b,'altarA',500,750,[[590,u-3,u+3],[594,u-8,u+7],[598,u-9,u+11],
      [604,u-13,u+12],[611,u-14,u+14],[617,u-12,u+12],[621,u-8,u+9]],
      3.059,1.386,z,u,621,.0175,.124,leaves,1.426)
  }
  b.lathe(2.804,-.479,[[top,.051],[1.447,.049],[1.473,.061],[1.541,.053]],0x661018,10)
  b.bead(2.804,1.54,-.479,.026,lit(0xffba83),7)
}

function cherubs(b){
  const x=-.731
  b.box(x,.937,0,.951,.064,2.244,0x977e65)
  b.box(x,.971,0,.976,.025,2.303,0xb4a99e)
  b.box(x,.98,0,.96,.021,2.288,0xc2b3a7)
  b.wall(x-.49,.898,0,2.285,.087,front(166,670,341,679,1.151))
  b.box(x,.043,0,.93,.076,2.018,0x433223)
  b.box(x,.082,0,.934,.024,2.034,0x594732)
  const rows=[[17,15],[22,16],[34,12],[45,21],[55,19],[68,13],[78,19],[91,25],
    [104,22],[119,17],[131,15],[145,20],[162,16],[178,12],[186,16],[200,19],[210,21]]
  for(const s of pair){
    const z=.771*s,c=s<0?162:355
    for(const u of [x-.26,x+.26]){
      const shape=rows.map(([v,r])=>[v,c-r-4*Math.sin(v*.09),c+r-3*Math.cos(v*.091)])
      figure(b,'agAngelFeet',460,256,shape,u,.091,z,c,210,.00423,.076,bronze,1.281)
      b.cylinder(u+.021,z,.098,.908,.038,bronze,8)
      b.cylinder(u,z,.102,.129,.112,dark,8)
    }
  }
}

function stems(b){
  for(const s of pair){
    const x=-.19,z=2.014*s,c=s<0?113:395
    // The tall bronze stands each carry a spread of white tapers.
    const rows=[[646,14],[651,12],[656,10],[662,9],[668,11],
      [674,8],[685,11],[695,9],[705,12],[713,13],[718,10],[727,12],[734,11],[739,14]]
    figure(b,'altarA',500,750,rows.map(([v,r])=>[v,c-r,c+r]),x,.133,z,c,739,.0132,.157,bronze,1.489)
    b.lathe(x+.027,z,[[.011,.214],[.033,.221],[.081,.165],[.151,.13],[.515,.096],
      [.861,.073],[1.252,.058],[1.316,.179],[1.394,.183]],0x604128,12)
    for(let j=0;j<5;j++){
      const a=j*TAU/5,px=x+.193*Math.cos(a),pz=z+.193*Math.sin(a)
      b.beam([x,1.247,z],[px,1.391,pz],.023,bronze)
      b.cylinder(px,pz,1.389,1.437,.047,gold,8)
      b.cylinder(px,pz,1.437,1.663,.022,0xe3dbce,8)
    }
    b.cylinder(x,z,1.423,1.704,.024,0xf1ede6,9)
  }
}

// Leaf outlines are measured on the potted plant between the cherubs.
// Tilt each blade independently. The two smaller pots stand at the stair.
function plant(b,x,z,s){
  const base=[[.003,.049],[.051,.145],[.242,.18],[.261,.197],[.285,.19]]
  b.lathe(x,z,base.map(([h,r])=>[h*s,r*s]),0x23241b,11)
  for(let j=0;j<10;j++){
    const a=TAU*j/10,top=[.62,.77,.48,.722,.813,.659,.79,.559,.509,.681][j]*s
    const reach=(.519+.132*Math.cos(a*3))*s
    let prev
    for(let k=0;k<=5;k++){
      const t=k/5,r=reach*t,y=top*Math.sin(1.705*t)+s*(.243-.042*t)
      const w=s*(.012+.102*Math.sin(PI*t))
      const row=[-1,0,1].map(u=>[x+r*Math.cos(a)+u*w*Math.sin(a),
        y-.022*s*Math.abs(u),z+r*Math.sin(a)-u*w*Math.cos(a)])
      if(prev){
        const key=j%2?'agAngelFeet':'agFern'
        for(let i=0;i<2;i++){
          const uv=(q,v)=>j%2?[(255+(q-1)*18)/460,1-(207-86*v)/256]:
            [(305+(q-1)*17)/396,1-(286-77*v)/356]
          b.surface([prev[i],prev[i+1],row[i+1],row[i]],tex(key),
            [uv(i,t-.2),uv(i+1,t-.2),uv(i+1,t),uv(i,t)],1.893)
        }
      }
      prev=row
    }
  }
}

function rope(b){
  for(const s of pair){
    const plan=[[-1.767,s*1.122],[-1.092,s*2.745],[-.484,s*3.904]]
    for(const [x,z]of plan){
      b.lathe(x,z,[[.008,.186],[.058,.178],[.102,.073],[.224,.053],
        [.304,.031],[.972,.024],[1.032,.049],[1.087,.051]],dark,10)
      b.bead(x,1.134,z,.067,dark,9)
    }
    for(let i=1;i<plan.length;i++){
      const [x,z]=plan[i-1],[u,v]=plan[i]
      const p=t=>[lerp(x,u,t),1.045-1.21*t*(1-t),lerp(z,v,t)]
      for(let j=0;j<10;j++)b.beam(p(j*.1),p((j+1)*.1),.043,velvet)
    }
  }
}

export function altarTables(b){
  highTable(b)
  cherubs(b)
  stems(b.elevation([[0,.307],[1.702,1.703]]))
  plant(b,-1.476,.012,.852)
  for(const s of pair)plant(b,-.32,s*2.795,.801)
  rope(b)
}

// The two side galleries flank the sanctuary. Their shallow returns are
// visible from the nave. A lectern and a red chair stand below the right one.
export function sanctuarySide(b,w,s){
  b.wall(0,0,0,w,14.4,0xc8bfb4)
  for(const q of pair){
    const z=q*(w*.5-.578)
    pilaster(b,0,z,0,12.742,1.081,marble,stone,8)
    b.wall(-.328,1.244,z,.99,10.449,tex('agPanels'),1.37)
    b.wall(-.644,11.45,z,1.411,1.217,tex('capA'),1.118)
    b.wall(-.489,2.587,z,.294,.287,crop('agChancelLamp',.607,.218,.786,.356,1.77))
  }
  lintel(b,-.108,12.401,0,w,1.999,.617,stone)
  // The doorway centre lies nearer the crossing than the midpoint of the
  // arm. The gallery front is short of the conspicuous moulding below it.
  b.frame(0,s*.485,0,()=>gallery(b.elevation([
    [0,0],[.441,.441],[3.19,2.991],[5.6,5.241],[7.5,6.951],[8.42,7.931],[11.4,11.4],
  ]),s))
}

function gallery(b,s){
  door(b,-.016,.421,0,1.734,2.772,stone)
  b.wall(-.221,.501,0,1.547,2.519,0x261d19)
  b.wall(-.286,2.673,0,1.817,.963,tex('agPanelDoor'),1.474)
  frame(b,-.098,3.592,0,2.42,2.131,.134,.166,marble)
  b.wall(-.288,3.728,0,2.096,1.853,tex('cherub'),1.486)
  lintel(b,-.121,5.639,0,2.621,.396,.491,0xb1a59a)
  b.wall(-.145,6.144,0,1.751,.807,tex('grilleA'),1.918)
  frame(b,-.126,6.045,0,1.942,1.064,.136,.076,stone)
  lintel(b,-.139,7.132,0,2.925,.31,.543,marble)
  b.wall(-.024,7.413,0,2.912,4.964,tex('agGallery'),1.623)
  b.box(-.249,7.409,0,.513,.174,2.498,0x765639)
  b.wall(-.487,7.499,0,2.434,.874,crop('agGallery',.083,.741,.916,.975,1.387))
  for(const h of [7.497,8.359,8.416])b.box(-.502,h,0,.065,.047,2.502,bronze)
  for(const q of pair){
    b.frame(-.248,q*1.217,q*PI/2,()=>{
      b.wall(-.004,7.501,0,.474,.869,crop('agGallery',.111,.754,.254,.966,1.197))
    })
    b.box(-.249,7.488,q*1.217,.502,.082,.081,bronze)
    b.box(-.249,8.366,q*1.217,.502,.087,.087,bronze)
    b.box(-.502,7.926,q*1.217,.074,.868,.077,bronze)
  }
  b.wall(-.209,9.812,0,2.386,1.728,tex('agCorbel'),1.588)
  const z=1.499*s
  // Projecting, pierced bronze bracket from the right wall.
  b.frame(-.091,z,-s*PI/2,()=>{
    for(const [j,y]of [[0,2.89],[1,2.573]]){
      const r=j?.134:.212,centre=(j?.286:.438)*s
      b.ring(-.043,y,centre,r,r*1.591,.029,.052,0x755637,18,.196,5.593)
      b.beam([-.067,y-.092,.011],[-.067,y-.091,centre],.039,bronze)
    }
    b.cylinder(-.066,.522*s,2.941,3.573,.017,bronze,7)
    b.cylinder(-.066,.522*s,3.459,3.579,.049,bronze,7)
    b.cylinder(-.066,.522*s,3.562,3.867,.034,0xe1d6bb,7)
    b.frame(-.118,.355*s,s>0?0:PI,()=>{
      figure(b,'agChancelLamp',301,519,[[263,210,216],[274,201,228],[290,194,222],
        [299,197,227],[319,195,234],[336,205,248],[352,209,248],[369,215,234],
        [381,212,228],[395,213,224]],0,2.361,-.263,221,395,.0062,.053,bronze,2.891)
    })
  })
}

function chancelReturns(b){
  for(const s of pair){
    const x=4.338,z=4.027*s,w=.757
    b.frame(x+.033,z+.796*s,s*PI/4,()=>{
      b.box(.263,6.169,0,.542,12.332,1.676,stone)
      b.wall(-.019,.695,0,1.634,10.488,tex('agPanels'),1.137)
      b.wall(-.038,11.146,0,1.672,1.183,tex('capA'))
      lintel(b,.146,12.335,0,1.89,1.939,.597,marble,stone)
      lintel(b,.144,.434,0,1.663,.397,.423,marble,stone)
    })
    b.box(x+.182,5.331,z,.341,9.797,w,stone)
    const plank=s<0?front(13,202,53,599,1.135):front(449,195,485,598,1.185)
    const pt=(j,y)=>{
      const t=j/28
      return [x-.023-.036*Math.cos(PI*j/2),y,z+w*(t-.5)]
    }
    for(let j=0;j<28;j++){
      const u=j/28,v=(j+1)/28
      const uv=t=>s<0?(13+40*t)/500:(449+36*t)/500
      b.surface([pt(j,.568),pt(j+1,.568),pt(j+1,10.084),pt(j,10.084)],
        tex('altarA',0xffffff,null,1.166),[[uv(u),.199],[uv(v),.199],[uv(v),.73],[uv(u),.73]])
    }
    b.wall(x-.091,.527,z,w,.182,plank)
    b.box(x-.022,10.53,z,.644,1.003,w+.232,stone)
    b.wall(x-.347,10.018,z,1.004,1.191,s<0?front(7,142,66,207,1.246):front(434,131,495,202,1.32))
    lintel(b,x+.179,11.039,z,1.121,.767,.691,stone,0x837469)
  }
}

export function chancelFurniture(b){
  chancelReturns(b)
  // Plate sequence agmaster_36 and agmaster_44. The chair is behind
  // the lectern and clear of the open passage beside the dais.
  const x=1.978,z=3.492
  const back=x+.259
  figure(b,'agChair',268,312,[[100,104,116],[111,78,139],[115,63,155],[121,61,155],
    [129,66,148],[173,64,141],[208,62,138],[218,64,138]],
    back,1.041,z,104,218,.0066,.041,velvet,1.258)
  b.box(x,1.01,z,.54,.078,.622,velvet)
  b.wall(x-.277,.949,z,.628,.14,crop('agChair',.19,.722,.49,.787,1.4))
  for(const q of pair)for(const r of pair)b.cylinder(x+.229*q,z+.264*r,.449,.946,.024,dark,6)
  const px=1.36,pz=2.936
  b.lathe(px,pz,[[.451,.242],[.512,.221],[.563,.088],[.656,.055],
    [1.318,.051],[1.447,.097],[1.502,.12]],bronze,9)
  figure(b,'agWood',212,188,[[30,94,125],[34,86,134],[47,88,151],[66,69,154],
    [79,66,158],[93,49,161],[108,45,84]],px-.062,1.354,pz,106,109,.00527,.11,bronze,2.189)
  b.beam([px-.116,1.906,pz],[px+.147,1.733,pz],.549,dark,.027,[0,1,0])
}

export function porphyry(b,side,z){
  // Distinct rose inlays at the springing of the arch, below the lateral
  // scrolls. The right slab and the left slab have different veins.
  const x=-.279
  b.box(x,14.185,z,.136,.779,1.029,0xaca395)
  b.wall(x-.074,13.818,z,.851,.833,tex(side>0?'agPorphyryR':'agPorphyry'),1.033)
  frame(b,x-.079,13.821,z,.876,.811,.029,.026,0xaa967f)
}

function flowers(b,x,h,z,white){
  if(white){
    figure(b,'agBouquet',552,452,[[105,203,219],[118,183,222],[127,177,221],
      [142,165,212],[158,172,229],[173,183,246],[187,161,244],[203,142,229],
      [223,156,254],[237,162,248],[251,175,236],[259,184,226]],x,h,z,203,259,.00442,.089,leaves)
  }else{
    figure(b,'agFlowers',512,416,[[262,375,398],[269,362,409],[281,349,415],
      [294,345,436],[313,335,452],[326,318,446],[341,324,452],[355,337,439]],
      x,h,z,389,355,.00457,.114,leaves,1.488)
  }
}

export function chapelImage(b,i){
  if(i===1){
    // Red drapery, figure and flowers in front of the Emerentiana panel.
    // This is the arrangement in Chabe01 and NikonZ7II, not a claim about
    // the older portable icon in the Sailko photograph.
    const key='agDrape'
    figure(b,key,296,307,[[29,168,178],[36,156,186],[50,140,196],[62,128,202],
      [77,115,209],[93,107,218],[111,102,221],[134,99,223],[183,98,224],
      [210,103,227],[224,100,229],[241,97,234]],.381,1.281,0,163,241,.00762,.068,velvet)
    figure(b,key,296,307,[[49,168,178],[61,162,181],[72,149,184],[91,144,193],
      [113,140,195],[139,140,195],[175,139,197],[213,137,200],[235,137,201]],
      .277,1.308,.032,170,235,.00722,.135,0xb29768,1.057)
    figure(b,key,296,307,[[237,153,206],[241,96,241],[251,61,251],
      [259,31,262],[271,37,236],[282,46,214]],-.144,1.188,0,151,282,.00584,.111,leaves)
    b.wall(-.341,.101,0,.854,1.152,crop('agBouquet',.474,.706,.81,.996,1.08))
  }
  if(i===7){
    b.box(.173,1.377,0,.47,.302,.917,bronze)
    b.wall(-.073,1.221,0,.99,.314,crop('agFlowers',.213,.701,.605,.849,1.273))
    // Preserve the oval and the open dark recess around the gilt frame.
    figure(b,'agPortrait',306,438,[[16,130,142],[26,95,158],[44,80,187],
      [66,70,205],[81,63,206],[108,50,217],[136,41,227],[174,39,230],
      [204,43,227],[238,53,218],[265,68,203],[287,84,191],[303,101,174],
      [311,119,155]],.159,1.499,0,134,311,.004388,.072,bronze,1.317)
  }
  if(i===5){
    figure(b,'agEustace',353,435,[[49,213,221],[66,181,244],[87,168,259],
      [113,121,278],[139,106,299],[167,92,313],[197,79,321],[239,71,325],
      [290,65,324],[342,63,312],[393,70,283],[433,88,247]],
      .115,1.224,0,193,433,.003614,.092,bronze,1.811)
  }
  if(i===1||i===7)for(const s of pair)flowers(b,.02,1.24,s*.948,i===1)
}
