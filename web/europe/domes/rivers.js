// Piazza Navona. The church faces east in Rome, so that in this scene's
// church coordinates +X is geographic west and +Z is geographic north.
import { Carving, PI, TAU, assemble, tex, lit, ivory, cream, ash } from './stonework.js'
import { movingWater } from './water.js'
import { relief } from './carved-relief.js'
import { obelisk } from './navona-obelisk.js'
import obelisco from './navona/obelisco.webp'
import { navona } from './navona.js'
import { underPassetto } from './navona-north.js'
import navonaNorth from './navona/navonaNorth.webp'
import palazzo58 from './navona/palazzo58.webp'
import agonale from './navona/agonale.webp'
import cinqueLune from './navona/cinqueLune.webp'
import pamphiljWing from './navona/pamphiljWing.webp'

const bounds=[-96,-174,47,175]
const cx=-28.5,cz=17.4
const stone=0xd8cfb9,iron=0x423e36
const rough=tex('rupe',0xfffcf4,([x,y,z])=>[.45+(x*.299+z*.294),.21+y*.32-z*.15])
const wet=tex('rupe',0xbdbaa9,([x,y,z])=>[(x*.472+z*.49),y*.31-z*.14])
const cos=Math.cos,sin=Math.sin

// Rome's inventory gives a 23 by 20 m overall footprint. The OpenStreetMap
// pool perimeter (way 52332687) is smaller and slightly off the obelisk axis.
function basin(b,far){
  const edge=(y,x,z,m)=>[y,x,m,z]
  const ring=[edge(-.17,9.98,11.49),edge(.08,9.98,11.49,ash),edge(.12,9.93,11.44,cream),
    edge(.12,8.39,9.86,stone),edge(.19,8.39,9.86,ivory),edge(.19,8.06,9.51,ash),
    edge(.33,8.0,9.45,ivory),edge(.42,7.89,9.34,stone),edge(.51,8.04,9.49,cream),
    edge(.58,8.01,9.46,cream),edge(.58,7.61,9.06,ivory),edge(.52,7.55,9,ivory),edge(.29,7.57,9.02,ash)]
  b.lathe(0,-.15,far?[ring[0],ring[1],ring[4],ring[8],ring.at(-1)]:ring,stone,far?28:96,0,false)
  const water=tex('acqua',0xddffff,([x,,z])=>[x*.183,z*.602])
  b.lathe(0,-.15,[[.32,7.62,water,9.07],[.412,7.62,water,9.07]],water,far?28:80)
  if(far)return
  const band=[[8.39,9.86],[8.56,10.03],[9.71,11.19],[9.93,11.44]]
  const tile=(a,i,h=.125)=>[band[i][0]*cos(a),h,band[i][1]*sin(a)-.15]
  const n=28
  for(let i=0;i<n;i++){
    const a=i*TAU/n,t=a+TAU/n
    for(const j of [0,2])for(let k=0;k<3;k++){
      const l=a+(t-a)*k/3,r=l+(t-a)/3
      b.surface([tile(l,j),tile(r,j),tile(r,j+1),tile(l,j+1)],0x635f5c)
    }
    b.surface([tile(a-.012,1),tile(a+.012,1),tile(a+.012,2),tile(a-.012,2)],0x635f5c)
    b.surface([tile(a+.031,1),tile((a+t)/2,1),tile(t-.031,1),tile((a+t)/2,2)],0x9c9283)
    const [x,,z]=tile(a,2)
    b.lathe(x,z,[[.119,.235],[.43,.21],[.574,.19],[.653,.122],[.678,.046]],ash,10)
    b.close(()=>{
      const point=(q,y)=>tile(a+q*(t-a),2,y)
      b.beam(point(.071,.376),point(.93,.376),.029,iron)
      b.beam(point(.081,.131),point(.91,.131),.04,iron)
      for(const s of [-1,1]){
        const p=(j)=>point((s<0?.239:.761)+s*.052*cos(j),.273+.103*sin(j))
        for(let j=0;j<6;j++)b.beam(p(PI*.5+j*.791),p(PI*.5+(j+1)*.791),.022,iron)
      }
    },2)
  }
}

// Four independent supports keep both axes open through the grotto. The
// courses are offset from the centre at successive elevations, leaving space
// for the rock shelves carrying the river figures.
function crag(b,x,z,rows,n,m,phase){
  let prev
  for(let i=0;i<rows.length;i++){
    const [y,d,rx,rz,h=.22]=rows[i]
    const row=Array.from({length:n},(_,j)=>{
      const t=TAU*j/n+phase+.032*sin(i)
      const q=1+.116*sin(4*t+.35*i)+.072*cos(t*7+.84*i)
      return [x+rx*q*cos(t)+d,y+h*sin(t*5+.54*i)*cos(2*t+.1*i),z+rz*q*sin(t)]
    })
    for(let j=0;j<n;j++){
      const k=(j+1)%n
      if(prev)b.surface([prev[k],prev[j],row[j],row[k]],m,null,1.18+.09*sin(j*8.7+i))
      if(!i||i===rows.length-1)b.surface([[x+d,y,z],row[i?k:j],row[i?j:k]],m)
    }
    prev=row
  }
}
function grotto(base,far){
  // The corner crags flank the altar-like plinth, leaving its lower
  // pedestal and both papal shields visible in the two axial views.
  const b=base.elevation([[0,0],[3.56,3.56],[5.38,4.53],[8.6,7.13]])
  b.around(0,0,2.47,4,i=>{
    const rows=[[.23,-.63,1.98,1.45],[.84,-.72,2.08,1.47],[1.61,-.49,1.97,1.37],
      [2.35,-.57,1.98,1.36],[2.93,-.58,2.05,1.38],[3.56,-.36,1.37,1.21],
      [4.37,.28,1.08,1.06],[5.56,.57,1.15,1.19],[6.89,1.05,1.29,1.56],
      [7.77,1.38,1.13,1.31],[8.55,1.46,1.08,1.09,.05]]
    crag(b,0,0,far?[rows[0],rows[4],rows[6],rows.at(-1)]:rows,far?7:14,rough,i*.61)
    crag(b,-1.45,0,[[2.32,.38,.81,1.05],[2.86,-.15,1.06,1.51,.11],[3.33,-.15,1.12,1.48,.07]],far?7:12,rough,.7*i)
    if(far)return
    b.close(()=>{
      for(const s of [-1,1]){
        crag(b,-1.06,s*.94,[[.21,-.09,1.06,.64],[.64,-.31,.76,.53],[1.9,.24,.59,.46],[2.6,.38,.44,.57]],8,wet,i+.36*s)
        crag(b,.79,s*1.02,[[4.23,-.71,.43,.19],[5.01,-.48,.63,.54],[6.68,0,.72,.5],[7.6,.65,.55,.49],[8.27,.95,.16,.13]],7,rough,i+1.8*s)
      }
      crag(b,.44,0,[[6.11,-.27,.42,.66],[7.32,-.04,.52,.42],[8.51,.63,.27,.27]],11,rough,.37*i)
      crag(b,-1.37,.45,[[.22,-.29,.79,.95],[.89,-.32,.76,.68],[1.72,-.16,.69,.71],[2.49,.02,.52,.65]],11,wet,.27*i)
    })
  },PI/4)
  crag(base,0,0,[[4.53,0,1.19,1.56],[5.29,0,2.22,2.48],[5.99,0,1.91,2.06],[6.26,0,1.64,1.81,0]],far?7:14,rough,.45)
}

// Source-image silhouettes are followed separately for the torsos, limbs,
// flowing fabric, covered head of the Nile and the hand of the Rio de la Plata.
function rivers(b,i){
  const specs=[
    ['plata',758,465,250,.00782],['nilo',752,387,251,.00838],
    ['gange',671,460,220,.00827],['danubio',757,462,244,.00751],
  ]
  const [name,h,v,u,s]=specs[i]
  const figure=(rows,x=0,r=.47,gain=1.43)=>relief(b,tex(name),[500,h],rows,[x,3.37,0],[u,v],s,r,stone,gain,1.24)
  if(i===0){
    figure([[229,111,118],[237,97,140],[255,85,154],[282,81,228],[308,105,265],[326,105,238],[355,86,255],[407,103,271],[445,127,229],[463,158,222]])
    figure([[265,167,187],[286,175,257],[314,213,304],[342,236,354],[398,282,396],[423,264,365],[486,235,344],[532,186,298],[536,217,267]],.049,.24)
    figure([[113,237,259],[126,226,265],[147,226,271],[166,246,280],[200,262,302],[228,266,306],[255,223,290],[272,193,279],[302,235,276]],-.04,.193)
    for(const [a,c,end,d]of [[199,108,235,140],[208,93,242,126],[233,83,251,124],[259,83,256,123],[198,149,241,156]]){
      b.beam([-.12,3.37+s*(v-c),s*(a-u)],[-.12,3.37+s*(v-d),s*(end-u)],.066,stone)
      b.bead(-.12,3.37+s*(v-c),s*(a-u),.035,cream,6)
    }
    figure([[391,108,129],[440,124,150],[450,101,151],[459,45,160],[466,19,155],[479,16,36],[497,13,24]],.07,.162)
    figure([[400,344,373],[422,349,399],[460,352,414],[509,360,418],[560,359,417],[631,375,409],[663,370,435],[687,371,470],[705,437,481]],.12,.25)
    figure([[346,221,227],[361,204,252],[393,188,288],[421,217,318],[443,247,333],[469,297,361],[480,329,427],[490,353,432],[524,391,407]],-.27,.319)
  }
  if(i===1){
    figure([[86,343,355],[104,308,384],[130,297,399],[149,297,406],[172,309,409],[214,346,448],[258,364,464],[290,350,462],[313,322,445],[356,297,425],[383,306,429]],.01)
    figure([[294,188,206],[314,165,268],[328,153,331],[360,148,287],[409,141,181],[438,129,159],[452,63,132],[464,58,94]],.112,.214)
    figure([[311,371,386],[332,323,422],[366,255,388],[391,220,342],[422,210,272],[471,222,279],[505,226,276],[607,234,262],[627,226,273],[652,191,267],[678,171,188]],-.257,.298)
    figure([[174,391,407],[186,371,424],[199,235,427],[211,267,420],[225,309,363]],-.204,.167)
    figure([[149,220,229],[159,230,251],[186,234,261],[200,237,269]],-.242,.128)
  }
  if(i===2){
    figure([[195,136,142],[206,115,157],[233,107,175],[263,116,170],[280,80,178],[311,55,199],[357,72,211],[385,83,222],[420,111,231],[455,160,211]])
    figure([[280,88,107],[306,59,99],[336,31,88],[356,19,57],[382,27,63],[414,33,54],[434,23,56],[452,38,49]],-.101,.175)
    figure([[306,182,194],[333,197,217],[353,200,295],[363,213,308],[379,222,241]],.08,.132)
    figure([[303,330,337],[319,304,343],[341,302,333],[365,311,330]],-.067,.143)
    figure([[362,303,331],[375,265,342],[402,187,354],[437,151,263],[463,178,232]],-.225,.28)
    figure([[374,318,337],[405,309,356],[462,346,388],[503,389,465],[516,408,460],[534,404,422]],-.155,.203)
    b.beam([.046,4.81,.877],[.115,1.31,.556],.149,ivory,.161)
    b.beam([-.123,4.05,-1.464],[.112,1.6,-2.577],.115,stone,.124)
  }
  if(i===3){
    figure([[189,394,410],[203,378,428],[227,370,439],[251,369,444],[277,365,441],[289,351,441],[315,349,468],[366,332,456],[408,312,431],[441,351,391]])
    figure([[364,188,211],[382,174,269],[390,165,317],[404,131,319],[421,125,178],[474,101,130],[488,45,116],[509,62,96],[527,82,96]],.047,.223)
    figure([[382,255,285],[400,251,315],[427,246,306],[457,240,289],[506,275,306]],-.071,.113)
    figure([[298,410,424],[314,379,446],[332,315,437],[351,299,400],[366,324,356]],-.201,.19)
    figure([[267,279,293],[299,253,294],[312,274,294],[338,292,347],[355,307,357]],-.243,.149)
    figure([[411,363,388],[436,315,397],[458,294,389],[487,260,331],[507,251,305],[527,242,284],[554,273,317],[617,316,346],[655,340,359],[670,337,382],[694,336,362],[714,319,338]],-.222,.251)
  }
}

function animals(b){
  // Horse emerges on the Danube side and lion drinks beneath the palm.
  b.frame(2.39,0,PI,()=>{
    const horse=(rows,x,r)=>relief(b,tex('cavallo'),[500,749],rows,[x,.45,0],[219,548],.0078,r,ash,1.46)
    horse([[68,184,237],[85,175,267],[133,161,292],[196,170,252],[271,181,267],[312,171,303],[378,138,351],[447,140,343],[480,175,331],[516,251,304]],0,.55)
    horse([[64,183,243],[95,150,233],[131,148,238],[152,137,249],[178,171,248],[211,201,254],[241,230,268],[266,246,273]],-.312,.312)
    horse([[465,92,132],[484,89,174],[517,61,110],[555,41,78],[564,46,69]],-.167,.213)
    horse([[446,248,257],[466,223,273],[491,211,248],[542,178,222],[564,181,207]],-.453,.211)
  })
  b.frame(-2.53,0,0,()=>{
    const lion=(rows,x,r)=>relief(b,tex('leone'),[500,750],rows,[x,.475,0],[239,598],.0079,r,ash,1.15)
    lion([[219,296,339],[253,273,400],[316,226,412],[386,179,426],[436,158,425],[492,167,382],[534,219,348],[558,260,297]],0,.49)
    lion([[312,245,265],[357,182,319],[409,148,327],[467,134,341],[529,119,306],[553,153,287],[582,179,252]],-.232,.424)
    lion([[440,169,203],[477,141,209],[512,121,196],[538,133,184],[551,157,174]],-.557,.241)
    lion([[528,76,179],[560,54,160],[583,90,151]],-.32,.156)
  })
  b.frame(-3.37,.6,0,()=>{
    const centre=t=>[-.39*Math.sin(t*PI*.73),.568+6.18*t,.19*t]
    for(let i=0;i<15;i++){
      const l=centre(i/15),r=centre((i+1)/15)
      b.beam(l,r,.237,rough,.232)
      b.cylinder(l[0],l[2],l[1]-.043,l[1]+.113,.202,stone,8,.139)
    }
    const [x,y,z]=centre(1)
    b.around(x,z,0,11,i=>{
      const L=1.47+.33*cos(i*3.24),h=.72+1.1*(i%3)/2
      const side=(t,s)=>[-t*L,y+t*h+.62*sin(t*PI)-Math.abs(s)*.083,.31*s*(.125+sin(t*PI))]
      for(let j=0;j<7;j++)for(const s of [-1,1]){
        const l=j/7,r=(j+1)/7
        b.surface([side(l,0),side(l,s),side(r,s),side(r,0)],rough,null,s<0?.83:.72)
      }
    })
  })
  b.around(0,0,2.434,2,()=>{
    relief(b,tex('stemma'),[199,244],[[19,83,105],[35,50,132],[66,31,157],[102,24,171],
      [122,36,170],[148,60,149],[174,63,131],[201,65,138],[219,56,161],[229,136,154]],
      [0,5.81,0],[100,122],.0118,.43,stone,1.29)
  },PI*.5)
}

// The spray follows gravity. V coordinates flow from the outlets to the
// water while the basin uses a separate UV phase for the reflected ripples.
function jets(b){
  const fall=tex('acqua',0xe5ffff)
  b.around(0,0,5.22,4,i=>{
    const slots=[[-.54,.46],[-.86,.81],[-.78,.78],[.14,.84]][i]
    for(const z of slots){
      const width=i===0?.136:i===3?.203:.088
      const y=[2.63,2.71,2.68,2.779][i],d=1+.17*cos(i*1.29+z)
      const trail=(t,s)=>[.13-d*t+.033*sin(35*t)*s,y-(y-.378)*t*t,z+z*.32*t+width*s*(1-.23*t)]
      for(let j=0;j<11;j++){
        const a=j/11,e=(j+1)/11
        const face=[trail(a,-1),trail(a,1),trail(e,1),trail(e,-1)]
        b.surface(face,fall,[[0,13+a*2],[.139,13+a*2],[.139,13+e*2],[0,13+e*2]],1.23)
      }
      const [x,,u]=trail(1,0)
      b.beam([.43,y+.026,z],[.113,y+.05,z],2.84*width,stone,.111)
      b.close(()=>{
        const foam=lit(0xdefbff)
        for(let j=0;j<7;j++){
          const t=(j+.3)/7
          const l=trail(t,(j%2?1:-1)*1.17),q=trail(t+.04,1)
          b.beam(l,q,.017,foam)
        }
        for(let j=0;j<8;j++){
          const a=TAU*j/8
          b.beam([x,.414,u],[x+.243*cos(a),.439+.081*sin(j*5),u+.212*sin(a)],.023,foam,.013)
        }
      },2)
    }
  },PI/4)
}

export async function fountain(){
  const b=new Carving()
  function build(far){
    navona(b,far)
    b.frame(cx,cz,0,()=>{
      basin(b,far)
      grotto(b,far)
      obelisk(b,far)
      if(far)return
      b.around(0,0,4.418,4,i=>rivers(b,i),PI/4)
      animals(b)
      jets(b)
    })
  }
  build(false)
  b.distant(()=>build(true))
  const site=await assemble(b,{obelisco,pamphiljWing,agonale,cinqueLune,navonaNorth,palazzo58},'纳沃纳广场 · 四河喷泉与阿戈纳莱方尖碑',bounds)
  const d=(x,z)=>Math.hypot((x-cx)/9.98,(z-cz+.15)/11.49)
  return {...movingWater(site),id:'agnese',bounds,height(x,z){
    return Math.max(d(x,z)<.979?.93:0,site.height(x,z))
  },approach(x,z){
    if(underPassetto(x,z))return 0
    const r=d(x,z)
    return r>=.99&&r<=1?.12:null
  }}
}
