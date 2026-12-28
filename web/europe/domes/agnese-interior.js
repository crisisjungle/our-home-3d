// Sant’Agnese in Agone. Directions below are as seen from the entrance.
// The 8 walls, the wide lateral arms and the four chapels in the piers have
// independent geometry. The stonemasonry is dimensioned from the plan and
// the front plates. Relief depth and heights are visual estimates.
import { PI, TAU, tex, lit, cream, ivory, ash, coal, frame, column } from './stonework.js'
import { pair, gilt, bronze, slab, lintel, pilaster, spandrels, door, candle, sconce } from './sanctuary.js'
import { relief } from './carved-relief.js'
import { altarRunners, corniceReturn, greenSocle, altarTables, suspendedLamp, copperCrown, sanctuarySide, chapelImage, porphyry, chancelFurniture } from './agnese-altar.js'
import { armVault, pendentive, impostBand, lateralWindow, lampHook } from './agnese-vaults.js'

const marble=0xdfd8c7,pavonazzo=0xa89a8b,snow=0xf5f0e3
const dark=0x493525,verde=0x455448,serravezza=0xb88e7a,carpet=0x6f0c20
const sun=0xffcf73
const sheets={altarA:750,organA:753,sebastian:750,sebastianBody:750,saintAgnes:663}
function plate(name,l,t,r,d,gain=1){
  return tex(name,0xffffff,(p,i)=>[(i===1||i===2?r:l)/500,1-(i<2?d:t)/sheets[name]],gain)
}

// A separate chain and bowl at every altar. Project the brass photograph
// over a curved silhouette, with three stays and an open flared rim.
function lamp(b,x,z,y,end,k=1){
  const r=.292*k
  b.cylinder(x,z,y+.6*k,end,.018*k,dark,5)
  b.cylinder(x,z,y+.976*k,y+.992*k,r*.522,bronze,10)
  // Sweep the traced photograph around the lamp. The same bronze is
  // visible from the reverse side, including when the eye is off axis.
  const px=.0108*k
  const bowl=[[76,25,29],[64,22,31],[58,15,37],[51,13,41],
    [42,8,45],[33,2,49],[24,4,46],[13,9,40],[7,19,35]]
  const metal=tex('brassLamp',0xffffff,([,h,v])=>{
    const j=Math.round(66-(h-y)/px)
    const [,l,q]=bowl.find(a=>a[0]===j)
    return [((l+q)*.5+(v-z)/px)/55,1-j/84]
  },1.551)
  b.lathe(x,z,bowl.map(([j,l,q])=>[y+(66-j)*px,(q-l)*px*.463]),metal,18)
  for(let j=0;j<3;j++){
    b.beam([x+r*.91*Math.sin(TAU*j/3),y+.404*k,z+r*.91*Math.cos(TAU*j/3)],[x,y+.981*k,z],.0125*k,gilt)
  }
  b.bead(x,y+.58*k,z,.05*k,lit(0xffebab),6,.069*k)
}

function fluted(b,x,z,w,top=12.681) {
  pilaster(b,x,z,0,top,w,marble,pavonazzo,8)
  b.wall(x-.324,1.56,z,w*.97,top-2.625,tex('flutingA'),.89)
  b.wall(x-.664,top-1.18,z,w*1.423,1.19,tex('capA'),1.27)
}

function armSide(b,w,i,side){
  if(i===0)return sanctuarySide(b,w,side)
  const spring=14.4,entry=i===4
  b.wall(0,0,0,w,spring,marble)
  for(const k of pair)fluted(b,0,(w*.5-.579)*k,1.038)
  lintel(b,-.08,spring-1.73,0,w,1.73,.59,pavonazzo)
  const curtain=i===6&&side>0||i===2&&side<0
  door(b,-.07,0,0,1.74,2.911,pavonazzo)
  if(curtain){
    for(let j=0;j<10;j++)b.box(-.113-.064*(j%2),2.05,j*.196-.883,.085,2.183,.189,j%2?carpet:0x521326)
    b.box(-.19,3.071,0,.297,.13,2.031,bronze)
  }
  frame(b,-.108,3.644,0,2.452,1.989,.173,.18,pavonazzo)
  b.wall(-.308,3.79,0,2.113,1.713,tex('cherub'),1.44)
  lintel(b,-.147,5.623,0,2.79,.428,.439,marble)
  b.wall(-.181,6.195,0,1.891,.86,tex('grilleA'),2.23)
  frame(b,-.193,6.112,0,2.113,1.033,.105,.063,pavonazzo)
  lintel(b,-.168,7.207,0,2.96,.404,.569,marble)
  b.wall(-.03,7.579,0,2.936,4.839,tex('choirA'),2.085)
  b.box(-.464,7.513,0,.949,.297,2.792,bronze)
  b.wall(-.944,7.588,0,2.849,.91,tex('choirA',0xffffff,(p,j)=>[[0,0],[1,0],[1,.218],[0,.218]][j]),1.78)
  for(const h of [7.629,8.485,8.562])b.box(-.964,h,0,.103,.067,2.91,gilt)
  for(const k of pair){
    b.box(-.51,8.509,k*1.394,.934,.097,.083,gilt)
    b.box(-.976,8.047,k*1.394,.084,.859,.084,gilt)
  }
  if(!entry)sconce(b,-.349,3.419,side*1.732)
}

// The dark green shafts are reeded above a smooth, polished lower third.
// The two pairs show different mottling and have different capitals.
function verdeShaft(b,x,z,inner) {
  const i=z<0?(inner?136:97):(inner?362:401)
  const shaft=tex('altarA',0xfefcf8,([,y,v])=>[(i+(v-z)*45.2)/500,
    1-(554-253*(y-3.074)/6.322)/750],1.239)
  const point=(j,h,d)=>{
    const a=TAU*j/48,r=.337-(h-3.074)*.0058+.007*d*Math.cos(16*a)
    return [x+r*Math.cos(a),h,z+r*Math.sin(a)]
  }
  for(let j=0;j<48;j++){
    const a=point(j,3.074,0),c=point(j+1,3.074,0)
    const u=point(j,5.181,1),v=point(j+1,5.181,1)
    b.surface([a,c,v,u],shaft)
    b.surface([u,v,point(j+1,9.437,1),point(j,9.437,1)],shaft)
  }
  const brass=0x967041
  b.lathe(x,z,[[2.801,.421],[2.864,.414],[2.936,.358],[2.987,.367],[3.051,.34],[3.087,.339]],brass,16)
  b.lathe(x,z,[[9.409,.306],[9.461,.329],[9.649,.344],[9.812,.407],[10.051,.439]],bronze,16)
  const c=z<0?(inner?137:100):(inner?363:398),h=inner?289:298
  const bands=[[0,15],[6,18],[10,20],[17,21],[22,22],[26,18],[29,22],[36,24],[40,23]]
  relief(b,tex('altarA'),[500,750],bands.reverse().map(([v,r])=>[h-v,c-r,c+r]),
    [x-.276,inner?9.109:9.017,z],[c,h],.0234,.179,bronze,1.188)
  b.box(x,10.092,z,.823,.094,.891,brass)
}

// Domenico Guidi's panel sits between *two pairs* of green columns.
// The lower tabernacle, copper tympanum, pediment group and black frieze
// are distinct from the altar table standing towards the nave.
function highAltar(room,back,span,y){
  const x=back-.123
  altarRunners(room)
  // In both frontal photographs the angel group stops at the underside
  // of the lintel. Preserve the terrace and tie that vertex to the lintel.
  // Neither the cross frieze nor the window is part of this adjustment.
  const b=room.elevation([[0,0],[y,y],[14.5825,12.842]])
  room.box(x,6.469,0,.31,12.179,6.874,0x69584d)
  b.box(x-.299,6.941,0,.38,7.878,3.939,0x453528)
  b.wall(x-.494,3.356,0,3.891,6.443,plate('altarA',157,268,344,538,1.119))
  const panel=(z,v)=>[x-.511-.089*Math.sin(PI*v)*(1-z*z),3.667+5.748*v,z*1.669]
  const uv=(u,v)=>[(171+(u+1)*79.3)/500,1-(524-236*v)/750]
  for(let i=0;i<14;i++)for(let j=0;j<20;j++){
    const a=i/7-1,c=(i+1)/7-1,t=j/20,w=(j+1)/20
    b.surface([panel(a,t),panel(c,t),panel(c,w),panel(a,w)],tex('altarA'),[uv(a,t),uv(c,t),uv(c,w),uv(a,w)],.968)
  }
  frame(b,x-.527,3.543,0,3.565,5.973,.063,.101,0x815333)
  frame(b,x-.541,3.477,0,3.704,6.124,.051,.157,0x4d4135)
  for(const s of pair){
    const z=2.882*s
    b.box(x-.686,1.646,z,1.371,2.416,1.657,verde)
    greenSocle(b,x,z,s)
    verdeShaft(b,x-.753,s*3.23,false)
    verdeShaft(b,x-1.039,s*2.483,true)
  }
  altarTables(room)
  chancelFurniture(room)
  copperCrown(room)
  // The marble panel and the course under the glazing step forward from
  // the back wall above the pediment, visible obliquely in agmaster_36.
  lintel(room,back-1.844,12.842,0,span-.238,1.556,.861,pavonazzo,0x796956)
  lintel(room,back-.116,12.842,0,span-.149,1.556,1.739,pavonazzo,0x796956)
  room.box(back-1.189,13.561,0,1.596,1.321,span-.234,0x6f6255)
  room.wall(back-2.528,13.181,0,span-.633,.939,tex('altarCross',0xcba376,null,1.431))
  corniceReturn(room,back,span)
  room.wall(back-2.664,13.228,0,span-1.381,.822,plate('altarA',89,0,411,43,1.073))
  const glass=tex('lunetteA',0xffffff,([,v,z])=>[.5+z/7.26,(v-14.4)/3.44])
  room.disc(back-.16,14.4,0,3.59,3.45,glass,32,0,PI)
  room.ring(back-.234,14.4,0,3.84,3.74,.23,.24,gilt,30,0,PI)
  suspendedLamp(room)
}

function pipeOrgan(b,back){
  const x=back-.354
  door(b,back,0,0,3.626,4.982,pavonazzo)
  for(const s of pair)b.wall(back-.01,.02,3.19*s,1.46,5.42,0x704948)
  b.box(x,8.73,0,.763,7.192,6.814,pavonazzo)
  b.wall(x-.392,5.263,0,6.877,3.591,plate('organA',46,535,449,753))
  b.wall(x-.392,8.855,0,6.877,1.294,plate('organA',51,455,449,535))
  b.wall(x-.392,10.13,0,6.877,1.404,plate('organA',50,378,448,456))
  for(const [h,d]of [[5.143,1.34],[8.611,1.733],[9.711,1.721],[10.117,1.223],[11.239,1.309]]){
    b.box(x-.182,h,0,d,.183,7.08,marble)
  }
  b.box(x-.821,10.58,0,.723,.85,6.559,bronze)
  b.wall(x-1.191,10.164,0,6.645,.832,plate('organA',59,406,443,455))
  // Innocent X and the two allegories sit under the instrument's loft.
  relief(b,tex('organA'),[500,753],[
    [587,242,265],[604,236,271],[617,224,285],[629,210,292],[640,146,351],
    [658,139,356],[668,135,364],[685,119,382],[709,114,389],[741,107,394],
  ],[x-.417,5.351,0],[250,741],.016915,.433,ivory)
  b.wall(x-.09,11.371,0,7.865,3.209,plate('organA',22,196,478,378))
  const glass=plate('organA',22,7,478,196)
  glass.uv=([,h,z])=>[.5+z/8.57,.741+(h-14.56)*.071]
  b.disc(x-.09,14.561,0,3.932,4.109,glass,36,0,PI)
  b.ring(x-.228,14.561,0,4.042,4.179,.199,.26,bronze,36,0,PI)
  // Pipe lengths traced on the Pufui PcPifpef plate.
  for(const s of pair)for(const [px,py,w]of [
    [260,89,17],[278,139,15],[291,183,11],[301,211,8],[311,222,8],[320,234,8],[329,252,8],
    [338,268,7],[346,264,7],[356,195,9],[366,248,8],[372,254,6],[379,263,5],[385,274,5],
    [391,291,5],[398,287,6],[403,278,5],[409,271,6],[415,259,5],[420,244,5],[426,238,5],
    [432,263,5],[438,282,5],
  ]){
    const z=(px-250)*s*.01714,r=w*.00813,top=11.54+(371-py)*.018851
    b.cylinder(x-.226,z,11.631,top,r,0xc4c6c7,8)
    b.cylinder(x-.226,z,11.453,11.631,r*.251,ash,6,r)
    b.box(x-.226-r,11.65+r*2.55,z,.009,r*.773,r*1.621,coal)
  }
}

function statue(b,agnes,x,y){
  const map=tex(agnes?'saintAgnes':'sebastianBody')
  const shape=agnes?[500,663]:[500,750]
  const anchor=agnes?[236,400]:[249,427],scale=agnes?.01237:.01588
  const add=(rows,dx=0,k=.414)=>relief(b,map,shape,rows,[x+dx,y,0],anchor,scale,k,ivory,1.041)
  if(agnes){
    add([[135,235,248],[141,231,253],[149,226,258],[163,225,256],[172,219,253],[181,207,269],
      [197,190,276],[208,185,272],[230,186,262],[253,193,272],[268,190,281],[288,187,279],
      [303,188,274],[320,179,265],[340,186,244],[361,187,227],[386,185,232],[400,173,262]])
    add([[161,159,167],[171,153,178],[182,158,207],[191,166,207],[205,172,206],
      [223,159,202],[232,148,190],[239,151,175],[253,148,157]],-.082,.163)
    add([[196,271,276],[202,270,313],[205,272,324],[213,270,321],[221,271,316],[233,273,305]],-.088,.16)
    add([[310,285,296],[324,253,306],[336,222,327],[346,217,335],[362,217,305],
      [376,211,282],[386,215,293],[401,183,295]],-.092,.211)
    add([[326,151,159],[336,143,171],[348,147,193],[362,148,211],[383,169,212],[398,169,195]],-.047,.183)
  }else{
    add([[227,242,257],[234,237,263],[243,235,265],[258,235,258],[268,225,271],[277,218,267],
      [293,229,269],[312,228,271],[325,226,271],[339,225,277],[352,229,274],[366,231,252],
      [395,228,246],[410,222,247],[425,202,241]])
    add([[235,286,290],[240,271,294],[250,267,288],[268,254,277],[280,256,266]],-.054,.156)
    add([[277,213,231],[286,211,227],[296,216,227],[316,221,231],[339,221,232],[347,227,234]],-.128,.132)
    add([[342,256,272],[362,254,270],[384,257,270],[412,250,264],[421,249,259]],-.039,.152)
    add([[376,281,294],[386,273,303],[408,263,303],[426,228,309]],.05,.221)
  }
}

function saints(b,back,agnes,y,span){
  const x=back-.147,sky=0xc1c5c8,bay=tex('nicheA',0xffffff,null,1.391)
  b.box(x,6.315,0,.222,12.58,span-.319,0xbaa996)
  // Three pairs of increasingly tall green pilasters. The inner pair
  // frames the bright niche and the three coloured archivolts.
  for(const k of pair){
    fluted(b,x-.389,k*3.753,.839,12.758)
    b.box(x-.74,5.771,k*2.929,.821,10.256,.896,0xb68158)
    b.wall(x-1.161,.989,k*2.929,.886,9.811,plate('sebastianBody',79,190,112,437))
    for(let i=0;i<5;i++)b.box(x-1.175,5.761,k*2.929+(i-2)*.137,.027,9.113,.025,0x794f39)
  }
  const r0=1.326,y0=6.751
  b.wall(x-.146,2.209,0,r0*2.2,4.611,sky)
  b.disc(x-.147,y0,0,r0+.15,r0+.06,sky,22,0,PI)
  for(let j=0;j<3;j++){
    const a=x-.285-j*.329,r=r0+.378*j,spring=y0+.407*j
    for(const k of pair){
      const z=k*(r+.218)
      b.box(a-.149,(spring+1.118)/2,z,.293,spring-1.118,.449,verde)
      b.wall(a-.304,1.271,z,.435,spring-1.383,bay)
      lintel(b,a,spring-.283,z,.531,.307,.403,pavonazzo)
    }
    b.ring(a-.175,spring,0,r+.473,r+.524,.537,.34,tex('brecciaA'),28,0,PI)
    for(const t of [0,.153,.377])b.ring(a-.348,spring,0,r+t,r+t+.061,.081,.079,t===.153?serravezza:0x58413d,28,0,PI)
    if(j>0){
      for(let i=0;i<24;i++){
        const p=(k,e)=>[a+.329*e,spring-.407*e+(r+.048-.378*e)*Math.sin(k*PI/24),(r+.029-.378*e)*Math.cos(k*PI/24)]
        b.surface([p(i,0),p(i+1,0),p(i+1,1),p(i,1)],tex('brecciaA'))
      }
    }
  }
  const angels=agnes?'agnesAngels':'sebastianAngels'
  b.box(x-.691,11.367,0,.972,2.684,5.102,0xa3927f)
  b.wall(x-1.186,9.672,0,5.176,2.763,tex(angels),1.164)
  lintel(b,x-.22,12.341,0,6.952,.361,.984,marble)
  lateralWindow(b,back,agnes?2:6)
  const lift=agnes?4.206:4.126
  const support=x-.87
  statue(b,agnes,x-.537,lift)
  b.box(support-.154,2.763,0,1.241,2.662,2.393,verde)
  if(agnes){
    b.wall(support-.792,1.388,0,2.431,2.693,plate('saintAgnes',116,410,345,655))
    for(const s of pair)candle(b,support-.687,1.523,s*1.356,1.518)
  }else{
    b.wall(support-.792,1.394,0,2.431,2.743,plate('sebastianBody',160,431,334,599))
  }
  b.box(support-.084,lift-.102,0,1.336,.226,2.851,gilt)
  const altar=x-2.062
  for(const s of pair)b.box(altar,y+.192,1.269*s,.691,.401,.447,0x7d4231)
  b.surface([[altar-.53,y+.303,-1.478],[altar-.53,y+.303,1.478],
    [altar-.623,y+1.044,2.046],[altar-.623,y+1.044,-2.046]],plate('sebastianBody',108,608,381,686,1.275))
  b.box(altar,y+1.081,0,1.311,.119,4.172,ivory)
  for(const s of pair){
    b.beam([altar,y+.38,s*1.478],[altar,y+1.016,s*2.024],.176,0x885748,.865,[1,0,0])
    candle(b,altar,y+1.11,1.883*s,1.375)
  }
  lamp(b,2.74,.167,7.274,18.942,1.173)
}

export function crossArm(b,i,width,length,stairs){
  const span=8.61,back=length-.09
  // Aisle walls step out beyond the piers in the sanctuary. In the plan
  // the opposing door jambs span 393 units to 315 at the arch. The cantorie
  // project back into this wider recess, not into the span of the opening.
  const bay=i===0?width:span
  slab(b,length/2,0,.001,length+.08,bay,marble)
  for(const side of pair){
    const w=(width-span)/2,z=side*(span+w)/2
    b.wall(.001,0,z,w,14.954,marble)
    b.box(.018,7.2,side*(span/2+.014),.037,14.4,.045,pavonazzo)
    b.box(-.12,14.22,z,.313,.656,w,pavonazzo)
    porphyry(b,side,z)
    if(i===0){
      b.box(length/2,14.338,z,length+.005,.124,w+.026,0x908375)
      b.box(length/2,.209,z,length+.003,.449,w+.343,0x887364)
      b.wall(length,0,z,w+.017,14.326,marble)
    }
  }
  for(const s of pair)b.frame(length/2,s*bay/2,s*PI/2,()=>armSide(b,length,i,s))
  armVault(b,i,length)
  b.wall(length,0,0,span+.04,18.912,marble)
  if(i===4){
    pipeOrgan(b,back)
  }else{
    const n=i===0?3:2,y=stairs(b,.24,span-.18,n)
    const a=.24+n*.37
    b.box((back+a)*.5,y/2,0,back-a,y,span-.141,marble)
    lintel(b,length-.03,12.891,0,span,1.506,.64,pavonazzo)
    if(i===0)highAltar(b,back,span,y)
    else saints(b,back,i===2,y,span)
  }
}

function sculptedConch(b,r,spring,glass,white){
  const pt=(a,y,rr=r)=>[rr*Math.sin(a),y,rr*Math.cos(a)]
  const q=(a,t)=>pt(a,spring+r*Math.sin(t),r*Math.cos(t))
  const uv=(a,t)=>[.5+.489*Math.cos(a)*Math.cos(t),.008+.98*Math.sin(t)]
  for(let i=0;i<24;i++){
    const a=PI*i/24,d=PI*(i+1)/24
    b.surface([pt(a,0),pt(d,0),pt(d,spring),pt(a,spring)],0x90634e)
    for(let j=0;j<10;j++){
      const t=j*PI/20,e=t+PI/20
      b.surface([q(a,t),q(d,t),q(d,e),q(a,e)],tex(white),[uv(a,t),uv(d,t),uv(d,e),uv(a,e)],1.019)
    }
    // The white marble scenes are on the curved back of the niche.
    // Preserve the side frames, curve the central field slightly forward.
    for(let j=0;j<12;j++){
      const ay=1.446+6.136*j/12,by=ay+6.136/12
      const p=(k,y)=>pt(PI*(.094+.812*k/24),y,r-.082-.082*Math.sin((y-1.446)*PI/6.136))
      // Each portable image obscures part of the low plinth. Stop the UV
      // at its crown and continue the stone immediately above the overlap.
      // For the right panel use the second exposure beyond the hanging lamp.
      const emerging=glass==='emerentiana'
      const left=emerging&&i>=8
      const key=left?'agEmerentiana':glass
      const photo=(k,l)=>{
        const a=PI*(.094+.812*k/24),v=l/12
        const u=glass==='alexis'?1-k/24:.5+.5*Math.cos(a)/Math.cos(.094*PI)
        const bump=(c,d,h)=>h*Math.exp(-((Math.abs(u-c)/d)**4))
        const corner=glass==='cecilia'?bump(.491,.216,.248):
          glass==='eustace'?bump(.265,.221,.323):emerging?bump(.516,.257,.134):0
        return [u,v+Math.max(0,1-v/.692)*corner]
      }
      b.surface([p(i,ay),p(i+1,ay),p(i+1,by),p(i,by)],tex(key),[
        photo(i,j),photo(i+1,j),photo(i+1,j+1),photo(i,j+1),
      ],emerging?(left?.833:.979):1.128)
    }
    for(const h of [1.21,1.39,7.69,7.913])b.beam(pt(a,h,r-.074),pt(d,h,r-.074),.137,h===1.21?bronze:serravezza)
  }
}

export function agneseNiche(b,i,width){
  const [scene,conch]={
    1:['emerentiana','conchM'],
    3:['alexis','conchX'],
    5:['eustace','conchE'],
    7:['cecilia','conchC'],
  }[i]
  const r=2.015,spring=8.058
  spandrels(b,0,width,2*r,spring,r,0,13.77,marble,cream)
  sculptedConch(b,r,spring,scene,conch)
  for(const s of pair){
    fluted(b,0,s*(width/2-.456),.821)
    b.box(-.229,6.793,2.641*s,.147,8.147,.062,pavonazzo)
    b.box(-.041,4.313,(r-.035)*s,.154,7.541,.119,serravezza)
  }
  b.wall(-.077,10.224,0,4.071,1.839,tex(i===3?'aurelianA':'angelTablet'),.849)
  frame(b,-.092,10.174,0,4.173,1.945,.081,.124,pavonazzo)
  b.box(.245,.586,0,1.109,1.151,3.439,dark)
  b.wall(-.314,.064,0,3.455,1.077,tex('saintTable'),1.625)
  b.box(.179,1.173,0,1.336,.106,3.581,snow)
  for(const s of pair)candle(b,.109,1.225,s*1.438,1.148)
  chapelImage(b,i)
  const [x,h,z]=lampHook(b,i)
  lamp(b,x,z,3.476,h,.831)
  lintel(b,0,12.26,0,width,.77,.56,pavonazzo)
  impostBand(b,-.104,0,width)
  pendentive(b,i)
}
