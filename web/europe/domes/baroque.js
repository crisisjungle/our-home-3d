import { gallery } from './agone-terrace.js'
import rainaldi from './navona/rainaldi.webp'
import { lowerOrder } from './agone-order.js'
import { agoneEntrance } from './agone-portals.js'
import { agoneSteps } from './agone-threshold.js'
import { leadCover } from './agone-roof.js'
import { navonaWash, loretoWash, nomeWash } from './rome-night.js'
import { loretoBell } from './loreto-bell.js'
import { loretoFront, loretoOctagon } from './loreto-front.js'
import { loretoLantern } from './loreto-cage.js'
import nomeMetallo from './nome-metallo.webp'
import { marianCupola } from './marian-cupola.js'
import { nomePediment } from './nome-pediment.js'
import { nomeParapet } from './nome-parapet.js'
import { hip } from './rome-roofs.js'
import { campanile, tambour, belvedere } from './rainaldi.js'
import { PI, TAU, Carving, assemble, tex, lit, arch, column, frame, pediment, cross, stair, ivory, ash, cream, shadow, coal, lead, gold } from './stonework.js'
import { figure, agneseSculpture } from './rome-reliefs.js'

const C=Math.cos(PI/8),S=Math.sin(PI/8),E=PI/8,eachSide=[-1,1]
const stone=0xe0d4bd,shade=0xaf9f88,white=0xefe9d9,soft=0xd4c9b7,iron=0x4d4c47
const glass=0x394349,sienna=0xbf7650

function cornice(b,x,y,z,width,h,m=cream,depth=.4){
  b.box(x-depth*.36,y,z,depth*.79,h,width,m)
  b.box(x-depth*.6,y+h*.36,z,depth,h*.22,width+.1,white)
  b.box(x-depth*.23,y-h*.57,z,depth*.65,h*.19,width-.11,shade)
}
function pilaster(b,x,z,y,top,width,m=cream){
  const s=width*.5
  b.box(x-s*.31,(y+top)/2,z,s*.63,top-y,width,m)
  for(const [h,g,w] of [[.32,.67,1.29],[.94,.32,1.14]]){
    b.box(x-s*.48,y+s*h,z,s,s*g,width*w,m)
  }
  b.box(x-s*.52,top-.73*s,z,1.11*s,1.19*s,width*1.16,ivory)
  b.box(x-s*.55,top-.14*s,z,1.27*s,.33*s,width*1.39,m)
  b.close(()=>{
    for(const t of eachSide)b.bead(x-s,top-.48*s,z+t*s,s*.26,white,6)
    for(let j=-2;j<=2;j++)b.box(x-s*1.04,top-.92*s,z+j*s*.37,.19*s,(j%2?.69:.88)*s,.22*s,white)
  })
}
function balusters(b,y,z,w,h,n,x=0){
  b.box(x,y+.09*h,z,h*.44,h*.18,w,stone)
  b.box(x,y+h*.91,z,.47*h,.18*h,w,white)
  b.close(()=>{
    for(let i=0;i<n;i++){
      const at=z-w/2+w*(i+.5)/n,r=Math.min(w/n*.26,h*.1)
      b.lathe(x,at,[[y+.16*h,r],[y+.224*h,r],[y+.274*h,r*.626],[y+.428*h,r*1.09],
        [y+.501*h,r*1.15],[y+.537*h,r*.883],[y+.688*h,r*.457],[y+.784*h,r*.839],[y+.873*h,r*.876]],ivory,6,0,false)
    }
  })
}
// A rectangular panel for a curved bay. In the local frame the front is -X.
function roundPanel(b,x,y,z,w,h,m=cream){
  b.wall(x,y,z,w,h,m)
  frame(b,x-.02,y,z,w,h,.13,.1,shade)
  frame(b,x-.06,y+.11,z,w-.22,h-.22,.09,.12,white)
}
function segment(b,x,y,z,w,h,m=cream){
  b.box(x,y,z,.42,.26,w,m)
  b.disc(x-.11,y,z,w*.47,h,soft,18,0,PI)
  b.ring(x-.19,y,z,w*.5,h+.1,.17,.27,m,18,0,PI)
}
function agneseFront(b){
  const curve=z=>Math.abs(z)<5.88?0:.92-3.56*Math.pow((Math.abs(z)-5.88)/7.13,1.93)
  const project=tex('navona',0xfffbf2,([,y,z])=>[.503+z/45.31,Math.max(0,(y-1.44)/22.23)])
  b.box(10,11.26,0,17.8,22.52,45.1,soft)
  // Segment only the two concave portions of Borromini's front.
  b.wall(.018,1.44,0,11.76,21.55,project,1.64)
  b.box(.91,11.72,0,1.76,22.12,11.76,cream)
  for(const s of eachSide){
    b.surface([[.018,1.44,5.88*s],[.92,1.44,5.88*s],[.92,23,5.88*s],[.018,23,5.88*s]],cream)
    const end=13
    for(let i=0;i<14;i++){
      const a=s*(5.88+(end-5.88)*i/14),c=s*(5.88+(end-5.88)*(i+1)/14)
      const u=curve(a),v=curve(c)
      b.surface([[u,1.44,a],[v,1.44,c],[v,23,c],[u,23,a]],project,null,1.69)
      b.surface([[u,23,a],[v,23,c],[3,23,c],[3,23,a]],cream)
    }
    b.box(4.31,10.98,s*17.81,13.95,23.85,9.67,cream)
    b.wall(-2.711,1.44,s*17.81,9.69,21.52,project,1.59)
    b.box(-2.6,19.13,s*17.77,1.33,.46,10.11,cream)
    for(const h of [2.85,16.47,17.82,19,22.87])cornice(b,-2.72,h,s*17.77,9.9,h===19?.61:.258)
    const at=s*17.46
    campanile(b,1.63,at)
    b.box(13.9,23.07,18.21*s,18.23,.63,8.81,stone)
    // Low tiled hips behind the towers, distinct from the lead-clad domes.
    hip(b,[[5.41,13.854*s],[23.14,13.854*s],[23.14,22.69*s],[5.41,22.69*s]],
      23.458,[9.43,24.614,18.272*s],[19.102,24.614,18.272*s],false,true)
    gallery(b,curve,s)
  }
  lowerOrder(b,curve)
  for(const y of [16.59,17.81,19.16])cornice(b,-.1,y,0,12.73,y>18?.61:.29)
  pediment(b,-1.01,19.3,0,13.09,3.91,stone,.35)
  // Three tiers of moulding and two small dark vents can be resolved
  // in the pediment on d3_2. The upper parapet rises behind the shield.
  b.box(.491,23.701,0,1.241,1.564,11.823,stone)
  b.box(.289,24.552,0,1.577,.307,11.933,cream)
  for(const s of eachSide){
    b.wall(-1.085,19.574,s*1.354,.941,.353,0x262423)
    frame(b,-1.084,19.491,s*1.354,1.061,.509,.076,.094,cream)
    b.beam([-1.209,19.456,s*6.365],[-1.209,22.992,0],.177,white,.19,[1,0,0])
    b.beam([-1.173,19.455,s*5.949],[-1.173,22.724,0],.134,shade,.137,[1,0,0])
    b.box(-.208,23.656,s*5.202,.411,1.641,.609,white)
    balusters(b,24.031,s*3.904,1.923,.785,5,-.329)
  }
  agneseSculpture(b)
  // Rear entrance, lunette, two blocked openings and central aedicule.
  b.frame(32.43,0,PI,()=>{
    b.box(7.01,10.98,0,14.03,23.39,32.51,stone)
    for(const s of eachSide){
      for(const u of [4.7,7.08])pilaster(b,0,s*u,.66,10.25,.83)
      roundPanel(b,-.03,.43,s*3.1,2.16,6.41)
      segment(b,-.17,6.97,s*3.1,2.81,.94)
    }
    cornice(b,0,10.64,0,16.81,.49)
    b.disc(-.049,13.51,0,5.79,5.48,glass,28,0,PI)
    b.ring(-.08,13.51,0,6.55,6.11,.58,.37,cream,24,0,PI)
    cornice(b,0,22.24,0,32.96,.41)
    pediment(b,-.19,7.88,0,3.35,1.24)
  })
  for(const s of eachSide){
    b.frame(15.9,s*16.21,-s*PI/2,()=>{
      b.wall(-.13,.13,0,31.68,22.46,soft)
      for(let j=-2;j<=2;j++)pilaster(b,-.17,j*5.4,1.17,20.37,.92)
      cornice(b,-.17,21.71,0,32.04,.62)
    })
  }
  b.box(12.91,.11,0,30.98,2.63,44.96,stone)
  for(const sign of eachSide){
    b.frame(16,sign*22.57,-sign*PI/2,()=>{
      b.wall(-.049,.01,-5.55*sign,17.08,21.92,soft)
      for(const y of [1.29,2.48,17.83,20.69,22.34])cornice(b,0,y,-5.25*sign,16.47,.31,white,.51)
    })
  }
  b.box(16.521,22.92,0,30.848,.32,30.91,soft)
  b.surface([[1.097,23.097,-15.413],[32.095,23.097,-15.413],[32.095,23.097,15.413],[1.097,23.097,15.413]],
    tex('terraCotta',0xe4d4c5),[[0,0],[12,0],[12,14],[0,14]])
  agoneSteps(b)
  agoneEntrance(b.elevation([[1.44,1.71],[2.924,2.924],[15,15]]))
}

function agneseDrum(b){
  tambour(b,16.02)
  leadCover(b)
  belvedere(b.elevation([[53.30,52.142],[53.78,52.399],[60.377,59.282],[64.25,64.25]]),16.02)
}
// Sight-lines from the square, Vittoriano and the east corner distinguish
// the four central figures and the two flank groups. The partly hidden
// statues by the rear bell gable use the closest recorded profiles.
const sculptureBays=[[],[1],[5,0],[6,7],[1,2],[4,0],[5,3],[]]
function prophets(b,i,length){
  const subjects=sculptureBays[i],w=i%2?.357:.309
  subjects.forEach((index,j)=>{
    const z=(subjects.length===1?1:j?1:-1)*length*w
    b.frame(-.036,z,0,()=>{
      b.box(0,15.035,0,1.058,2.092,1.307,stone)
      b.box(-.032,14.621,0,1.124,.314,1.424,white)
      b.box(-.028,15.979,0,1.149,.182,1.473,ivory)
      b.box(-.038,16.146,0,1.242,.169,1.507,white)
      if(i!==4)frame(b,-.541,14.866,0,1.109,.946,.104,.113,ivory)
      figure(b,index,16.23)
    })
  })
}
const plasterColour=0xede7d7,lightColour=0xf9f4e9
const smooth=tex('nomePlaster',0xf6f6f3,null,1.176)
function holyNameFront(b) {
  // The papal devices flank the paired columns, not the door frame.
  for(const sign of eachSide){
    const edge=4.514*sign
    const wax=tex(sign<0?'nomeSealL':'nomeSealR',0xfffffa,([,y,z])=>[.5+(z-edge)/1.021,(y-9.209)/1.393])
    let last
    for(const [y,w] of [[9.211,.14],[9.313,.266],[9.496,.312],[9.854,.446],[10.038,.464],[10.242,.286],[10.381,.358]]){
      const a=[-.397,y,edge-w],c=[-.397,y,edge+w]
      if(last){
        b.surface([last[0],last[1],c,a],wax)
        for(const [u,v]of [[last[0],a],[last[1],c]])b.surface([u,v,[-.135,v[1],v[2]],[-.135,u[1],u[2]]],cream)
      }
      last=[a,c]
    }
    b.box(-.522,4.627,sign*2.612,.281,1.472,.126,coal)
  }
  b.wall(-.156,.684,0,3.541,7.256,tex('nomeDoor'))
  frame(b,-.168,.694,0,3.502,5.052,.134,.199,cream)
  frame(b,-.203,5.723,0,3.771,1.768,.147,.194,ivory)
  b.wall(-.408,6.407,0,3.172,1.117,tex('nomePlaque'))
  b.wall(-.409,5.822,0,3.181,.576,smooth)
  cornice(b,-.151,7.916,0,4.016,.434)
  b.box(-.162,9.313,0,.284,2.184,3.793,smooth)
  frame(b,-.276,8.418,0,3.593,1.961,.081,.082,plasterColour)
}
function rowDentils(b,width) {
  const n=Math.round(width/.229)
  for(let j=0;j<n;j++)b.box(-.527,13.816,(j+.5-n/2)*width/n,.251,.129,.128,lightColour)
}
function nomeBase(b){
  const x=12.41,D=12.38,w=13.18,diagonal=(D+w/2)/Math.SQRT2
  b.frame(x,0,0,()=>{
    const points=[[-D,-w/2],[-D,w/2],[-w/2,D],[w/2,D],[D,w/2],[D,-w/2],[w/2,-D],[-w/2,-D]]
    for(let j=0;j<8;j++){
      const [a,c]=points[j],[d,e]=points[(j+1)%8]
      b.surface([[a,-.8,c],[d,-.8,e],[d,14.27,e],[a,14.27,c]],smooth)
      b.surface([[0,14.27,0],[a,14.27,c],[d,14.27,e]],tex('lead',0xcac4b9,
        ([x,,z])=>[x*.364,z*.411]))
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4,offset=i%2?diagonal:D,length=i%2?(D-w/2)*Math.SQRT2:w
      b.frame(offset*Math.cos(a),offset*Math.sin(a),a+PI,()=>{
        for(const [h,t,m] of [[.19,.48,ash],[1.78,.31,stone],[11.73,.61,stone],[12.34,.33,white],[13.51,.68,ivory],[14.04,.39,stone]]){
          if(i===4&&h===1.78){
            for(const s of eachSide)cornice(b,.07,h,s*4.31,4.6,t,m,.54)
          }else cornice(b,.07,h,0,length,t,m,.54)
        }
        for(const s of eachSide){
          pilaster(b,-.036,s*(length/2-.59),1.72,11.53,1.07,smooth)
          if(i%2 || (i!==4&&i!==2&&i!==6))pilaster(b,-.031,s*(length/2-1.68),1.72,11.53,.92,smooth)
          else b.box(-.071,6.44,s*4.735,.191,9.424,1.136,smooth)
          const cap=tex('nomeDrumCaps',0xfffdfb,([,y,z])=>[.5+.813*(z-s*(length/2-.59)),(y-10.58)/.946])
          b.box(-.427,11.048,s*(length/2-.59),.389,.931,1.237,cap)
        }
        b.close(()=>rowDentils(b,length),2)
        if(i===4||i===2||i===6){
          for(const s of eachSide)for(const j of [2.236,3.352])column(b,-.196,j*s,.73,11.64,.491,tex('nomeShaft',0xfffbf7,null,1.119),white,12)
          if(i!==4)segment(b,-.37,14.07,0,10.52,2.55,white)
          b.box(-.139,13.475,0,.689,1.256,7.106,smooth)
          b.box(-.321,14.021,0,.994,.174,7.254,white)
          for(const s of eachSide){
            const cap=tex('nomeCapital',0xfffffe,([,y,z])=>[.5+(z-2.795*s)/2.335,(y-10.449)/1.196],1.339)
            for(const u of [2.236,3.352]){
              b.lathe(-.196,u*s,[[10.479,.463],[10.78,.556],[11.139,.618],[11.485,.687]],cap,12)
              b.box(-.178,11.587,u*s,1.372,.142,1.367,white)
            }
          }
          if(i===4){
            holyNameFront(b)
          }else{
            // The lateral portals were walled up in 1751.
            roundPanel(b,-.038,1.96,0,3.61,6.23,stone)
          }
        }else roundPanel(b,-.035,2.24,0,Math.max(1.4,length-4.72),8.5,smooth)
        if(i===3||i===5){
          nomeParapet(b,length,sculptureBays[i])
          return
        }
        if(i!==4){
          balusters(b,14.27,0,length,1.56,Math.round(length*1.92),-.18)
          b.box(.047,15.813,0,.536,.122,length,smooth)
        }else{
          for(const s of eachSide)balusters(b,14.27,s*5.342,2.41,1.56,5,-.18)
        }
        prophets(b,i,length)
      })
    }
  })
  stair(b,-.08,0,0,6.52,4,.171,.44)
  // Slender rear bell gable and paired bells.
  b.frame(23.1,-6.54,PI,()=>{
    for(const s of eachSide)b.box(0,17.92,1.42*s,.91,7.31,.64,stone)
    b.ring(-.28,20.37,0,1.7,1.71,.58,.4,ivory,16,0,PI)
    b.box(0,22.14,0,.96,.44,3.49,stone)
    pediment(b,-.42,22.33,0,3.93,1)
    for(const h of [17.63,19.34]){
      b.box(.11,h+.58,0,.34,.18,2.62,iron)
      b.cylinder(0,0,h-.44,h+.48,.69,0x584d36,12,.33)
    }
  })
}
function loretoApse(b){
  // The apse lies underneath the flat roof of the adjacent 1871
  // confraternity headquarters. The surrounding plate is in insula.js.
  // The rectory wall runs diagonally from [20.65,-10.7] to
  // [42.97,1.22]. Keep the back corner inside that line so it cannot
  // pierce the centre bay and its pediment.
  const ring=[[19.72,-5.284],[29.763,-5.284],[31.441,-4.478],[31.441,5.284],[19.72,5.284]]
  const deck=tex('terraCotta',0xf5e0bd,([x,,z])=>[x/3.821,z/1.381])
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
    const top=[x,12.291,z],other=[u,12.291,v]
    b.surface([[x,-.68,z],[u,-.68,v],other,top],0xc6956b)
    b.surface([top,other,[25.7,12.291,0]],deck)
    b.beam([x,12.077,z],[u,12.077,v],.167,ivory,.269)
  }
}
function romanSkyline(b,type){
  const a=type==='agnese',l=type==='loreto'
  const x=a?16.02:l?10:12.41
  if(a){
    b.box(16.25,11.47,0,32.1,22.94,33.21,stone)
    b.box(9,11.42,0,17.7,22.84,45.38,soft)
    const front=tex('navona',0xffffff,([,y,z])=>[.503+z/45.31,(y-1.44)/22.23])
    b.wall(.084,1.44,0,26.05,21.64,front,1.59)
    b.box(-2.16,.32,0,9.99,1.83,25.52,cream)
    for(const s of eachSide){
      const z=17.47*s
      b.box(1.78,11.54,z,8.75,23.08,10.27,stone)
      b.wall(-2.65,1.44,z,10.37,21.54,front,1.6)
      b.around(1.63,z,3.91,4,()=>b.wall(0,23.09,0,7.83,20.42,tex('belfry'),1.54))
      b.lathe(1.63,z,[[43.4,4.26],[45.42,3.41],[47.56,1.27,lead],[49.7,.83,lead],[52,.16]],stone,8)
    }
    b.lathe(x,0,[[22.12,13.45],[26.14,11.86],[36.41,11.86],[38.121,12.35]],stone,8)
    b.around(x,0,11.001,8,()=>{
      b.wall(-.13,27.54,0,2.895,4.46,tex('RainaldiGlass'))
      b.wall(-.13,31.99,0,5.491,4.751,tex('drumAg'),1.787)
    })
  }else if(l){
    b.box(x,5.379,0,19.87,11.083,19.87,sienna)
    b.around(x,0,10,4,i=>{if(i)b.wall(0,.31,0,19.97,10.621,tex('bakers'))})
    b.box(25.65,6,0,11.74,12.57,10.46,0xc6956b)
    b.box(21.38,7.39,-8,4.38,15.12,4.38,0xc88861)
    b.around(21.38,-8,2.19,4,()=>b.wall(0,14.93,0,4.42,7.291,tex('bellL')))
    b.lathe(21.38,-8,[[22.22,1.782],[23.58,1.405],[24.68,.21],[26.88,.026]],tex('drumBellRoof'),8)
    b.lathe(x,0,[[10.884,9.86],[18.885,9.38,sienna],[19.454,9.88],[22.296,8.64]],stone,8)
    b.around(x,0,8.84,8,i=>b.wall(-.16,11.163,0,7.51,7.619,tex(i%2?'bakersNiche':'bakersDrum')))
    loretoLantern(b,true)
    return
  }else{
    b.lathe(x,0,[[-.34,13.58],[12.88,13.58],[13.09,14.1],[14.599,13.67],[14.821,11.12]],stone,8)
    b.wall(-.21,.56,0,12.38,14.868,tex('nomeFront'))
    b.around(x,0,12.624,8,i=>{
      if(i!==4)b.wall(-.043,12.977,0,10.281,2.337,tex('nomeBalcony'))
    })
    marianCupola(b,true)
    return
  }
  const H=52.399,top=68.6,r=3.25
  leadCover(b,true)
  b.lathe(x,0,[[H-.11,r],[H+4.98,r],[H+5.26,r*1.1],[top-2.3,.65],[top,.11]],cream,8)
  b.around(x,0,r*.94,8,()=>b.wall(0,H+.77,0,r*.36,3.68,coal))
}

export function createAgnese(bounds){
  const b=new Carving()
  b.flood=navonaWash
  agneseFront(b);agneseDrum(b)
  b.distant(()=>romanSkyline(b,'agnese'))
  // The pearl-grey travertine here has much less yellow than the
  // ochre facades around the two churches of the Trajan Forum.
  for(const {map,colors}of b.batches.values()){
    if(map!=='stone'&&map!=='atlasAgnese'&&map!=='leadA'&&map!=='rainaldi')continue
    const face=map==='atlasAgnese',metal=map==='leadA',tower=map==='rainaldi'
    for(let i=0;i<colors.length;i+=3){
      const mean=colors[i]*.29+colors[i+1]*.57+colors[i+2]*.14
      if(mean<.42)continue
      const k=face?.021:metal?.016:tower?.38:.591
      colors[i]=(colors[i]*(1-k)+mean*k)*(face?1.132:metal?.988:tower?.918:1.016)
      colors[i+1]=(colors[i+1]*(1-k)+mean*k)*(face?1.201:metal?1.064:tower?1.018:1.105)
      colors[i+2]=(colors[i+2]*(1-k)+mean*k)*(face?1.369:metal?1.183:tower?1.209:1.271)
    }
  }
  return assemble(b,{rainaldi},'罗马 · 纳沃纳圣依搦斯堂',bounds)
}
export function createLoreto(bounds){
  const b=new Carving()
  b.flood=loretoWash
  loretoFront(b)
  loretoApse(b)
  loretoBell(b)
  loretoOctagon(b)
  loretoLantern(b)
  b.distant(()=>romanSkyline(b,'loreto'))
  return assemble(b,null,'罗马 · 洛雷托圣母堂',bounds)
}
export function createNome(bounds){
  const b=new Carving()
  b.flood=nomeWash
  nomeBase(b.elevation([[0,0],[.684,.684],[7.94,7.735],[11.64,10.645],[14.27,12.954],[16.23,15.417],[18.64,17.829],[23.33,22.56]]))
  nomePediment(b)
  marianCupola(b)
  b.distant(()=>romanSkyline(b,'nome'))
  return assemble(b,{nomeMetallo},'罗马 · 圣母圣名堂',bounds)
}
