import { Carving, assemble, PI, tex, column, frame, cross, ivory, cream, ash, coal } from './stonework.js'
import { baptisteryRails, fenced } from './basamenti.js'
import { relief } from './carved-relief.js'
import { florence } from './canonici.js'

const bounds=[-86,-87,239,88],centre=[-44.65,1.25]
const C=Math.cos(PI/8),S=Math.sin(PI/8)
const radius=17.54,flat=radius*C,width=radius*2*S
const dark=0x424943,iron=0x353835,white=0xf0eee6,bronze=0x584d3e
const sides=[-1,1]

// Baptism of Christ, East; John preaching, North; execution, South.
// Dimensions of the tracings refer to the original measurement thumbnail.
function sculptureGroup(b,i){
  const y=7.86
  const figure=(mat,size,rows,index,anchor,scale,depth=.28,back=bronze)=>{
    const z=index*1.32
    b.cylinder(-.52,z,y-.092,y+.082,.397,back,12)
    relief(b,tex(mat),size,rows,[-.51,y+.067,z],anchor,scale,depth,back,1.18)
  }
  if(i===0){
    const f=(...args)=>figure('baptism',[525,365],...args,.225,cream)
    f([[35,101,153],[58,72,169],[103,53,176],[168,45,149],[238,63,121],[301,59,101],[316,66,124]],-1,[103,317],.00828)
    f([[44,278,304],[67,267,308],[91,270,289],[113,258,315],[141,252,318],[173,266,314],[202,262,316],[247,259,302],[307,250,301],[318,249,304]],0,[279,319],.00854)
    f([[32,394,427],[78,390,443],[99,353,443],[137,368,468],[186,394,454],[212,381,460],[258,379,458],[310,411,454],[318,392,449]],1,[422,319],.00846)
    relief(b,tex('baptism'),[525,365],[[21,286,313],[30,285,333],[52,318,351],[80,338,381],[104,342,384],[125,351,365]],[-.52,y+.067,1.32],[422,319],.00846,.124,cream)
    b.beam([-.66,y+.5,1.03],[-.81,y+2.11,2.07],.034,iron,.035)
    b.beam([-.81,y+1.87,1.76],[-.81,y+1.75,2.11],.027,iron,.035)
    return
  }
  if(i===6){
    const n=(...args)=>figure('rustici',[960,577],...args)
    n([[18,111,162],[44,103,171],[89,113,151],[109,81,196],[141,54,219],[218,42,248],[277,35,213],[383,44,215],[446,39,179],[514,33,196]],-1,[112,517],.00474)
    n([[15,474,503],[29,461,523],[86,467,527],[108,443,527],[138,418,554],[185,418,566],[226,421,571],[294,401,541],[352,400,530],[420,409,518],[481,426,493],[506,402,519]],0,[460,516],.00477)
    n([[28,762,791],[51,750,804],[83,764,808],[103,779,865],[130,729,879],[178,700,922],[216,683,904],[269,718,891],[339,740,901],[420,754,914],[503,778,887],[514,799,891]],1,[818,515],.00473)
    relief(b,tex('rustici'),[960,577],[[39,379,382],[63,368,389],[94,366,382],[130,363,379],[160,363,411],[188,370,416],[201,375,383]],[-.54,y+.067,0],[460,515],.00477,.09,bronze)
    return
  }
  const d=(...args)=>figure('danti',[960,536],...args)
  d([[83,85,109],[98,73,122],[145,82,116],[174,89,182],[208,69,201],[247,109,189],[312,73,183],[417,59,172],[483,51,151]],-1,[115,484],.00548)
  d([[191,463,497],[213,453,496],[251,443,475],[272,399,483],[320,381,495],[375,391,505],[442,377,539],[479,381,524],[491,379,443]],0,[454,488],.00516)
  d([[46,751,774],[76,741,790],[119,754,788],[135,715,804],[178,698,824],[223,752,814],[297,753,859],[337,750,854],[384,750,787],[471,758,783],[486,745,782]],1,[792,484],.00551)
  relief(b,tex('danti'),[960,536],[[345,803,843],[408,862,887],[458,902,920],[494,906,938],[503,899,924]],[-.54,y+.06,1.32],[792,484],.00551,.109,bronze)
  b.beam([-.56,y+2.33,1.14],[-.57,y+2.63,1.62],.063,bronze,.079)
}
function gate(b,i,far){
  const [mat,w,h]=i===0?['paradise',3.05,5.20]:i===2?['portaSud',2.65,4.94]:['portaNord',3.10,5.10]
  const start=.263
  b.wall(-.05,start,0,w+.59,h+.35,0x302a21)
  b.wall(-.083,start,0,w,h,tex(mat))
  if(far)return
  frame(b,-.138,start,0,w+.42,h+.16,.144,.171,dark)
  frame(b,-.151,start+.035,0,w+.093,h+.057,.063,.12,bronze)
  b.box(-.177,start+h/2,0,.075,h,.047,0x39291e)
  for(const s of sides){
    column(b,-.387,s*2.25,.26,6.42,.23,white,ivory,10)
    if(i===0)column(b,-.377,s*5.49,.29,6.58,.286,0x624541,0x69524c,12)
  }
  for(const [top,t,w]of [[6.43,.17,5.53],[6.78,.51,5.77],[7.14,.24,5.86],[7.68,.24,6.02]]){
    b.box(-.369,top,0,.64,t,w,white)
  }
  b.close(()=>{
    // Two rows of five gilded panels face the cathedral. The other two
    // doors each carry 28 quatrefoils (four columns by seven rows).
    const rows=i===0?5:7,n=i===0?2:4
    for(let j=0;j<n;j++)for(let k=0;k<rows;k++){
      const at=(j+.5-n/2)*(i===0?1.446:w*.239)
      const pitch=i===0?h*.176:h*.1376
      const y=start+h*.5+pitch*(k+.5-rows*.5)
      frame(b,-.105,y-pitch*.467,at,i===0?1.03:w*.229,pitch*.934,.021,.058,bronze)
      b.bead(-.154,y+pitch*.467,at+(i===0?.604:w*.121),.044,0xb18843,6)
    }
    // Continue the blind arcade behind the freestanding statues. This
    // hides the figures baked into the east elevation from frontal views.
    b.wall(-.058,7.74,0,4.393,3.794,0xe9e7df,1.16)
    for(const z of [-1.273,0,1.273]){
      b.box(-.087,9.012,z-.612,.08,2.686,.093,dark)
      b.ring(-.109,10.341,z,.682,.631,.091,.097,dark,15,0,PI)
    }
    b.box(-.086,8.032,0,.11,.177,4.392,dark)
    for(const s of sides)column(b,-.223,s*.786,7.769,10.983,.079,cream,ivory,8)
    b.box(-.177,11.018,0,.38,.224,1.932,white)
    b.box(-.209,11.188,0,.43,.106,2.007,cream)
    sculptureGroup(b,i)
  })
}
function gallery(b,i,far){
  const east=i===0,hasGate=east||i===2||i===6
  const mat=tex(east?'bapEast':'bapSide',east?0xfff6ea:0xd9e6ff,([,y,z])=>[
    .5+z/width,east?(y-.205)/23.26:(y-1.54)/21.92])
  b.wall(-.023,.208,0,width,23.26,mat,east?1.645:2.126)
  if(hasGate)gate(b,i,far)
  if(far)return
  for(const [y,t,d,m]of [[.32,.239,.28,cream],[1.18,.168,.17,dark],[6.78,.11,.23,dark],[7.14,.113,.34,white],[7.33,.11,.36,ivory],[16.95,.22,.215,dark],[17.53,.2,.45,cream],[17.85,.27,.37,dark],[22.62,.21,.34,white],[22.94,.19,.52,dark],[23.34,.131,.54,ivory]]){
    if(hasGate&&y<7.67){
      for(const s of sides)b.box(-d/2,y,s*4.865,d,t,width/2-3.013,m)
    }else b.box(-d/2,y,0,d,t,width+.071,m)
  }
  for(let k=-1;k<=1;k++){
    const z=k*4.384,r=k===0?2.28:2.01
    b.wall(-.058,17.81,z,4.34,5.56,tex('bapTop'),1.02)
    b.ring(-.051,14.21,z,r,2.31,.114,.135,dark,22,0,PI)
    b.ring(-.093,14.21,z,r-.13,2.12,.114,.209,white,22,0,PI)
    b.ring(-.095,14.21,z,r-.26,2.01,.131,.176,dark,22,0,PI)
    b.box(-.188,11.69,z,.33,.191,2.037,white)
    b.box(-.212,11.47,z,.33,.094,2.179,dark)
    for(const s of sides)b.box(-.092,13.05,z+s*.731,.16,2.63,.131,white)
    if(east?k===0:k!==0){
      for(const s of sides)b.beam([-.175,14.36,z+s*.966],[-.175,14.96,z],.124,white,.23,[1,0,0])
      b.box(-.178,14.39,z,.33,.13,1.96,dark)
    }else b.ring(-.147,13.85,z,.827,.813,.134,.17,ivory,18,0,PI)
    if(k===0&&hasGate)continue
    b.close(()=>{
      for(let j=-1;j<=1;j++){
        const q=z+j*1.127
        b.ring(-.058,10.548,q,.56,.51,.081,.114,dark,10,0,PI)
        b.box(-.071,9.86,q-.531,.106,1.423,.067,dark)
      }
    })
  }
  for(const s of sides){
    column(b,-.157,2.224*s,7.53,14.29,.186,dark,ash,9)
    if(!hasGate)column(b,-.158,2.224*s,.27,6.83,.186,dark,ash,9)
    b.box(-.094,20.276,4.068*s,.171,4.017,.109,white)
  }
}
function scarsella(b,far){
  // The rectangular western apse interrupts the regular octagon.
  b.frame(-flat,0,0,()=>{
    b.box(-1.987,7.864,0,3.986,15.693,12.79,white)
    b.wall(-4.003,.27,0,12.8,15.51,tex('bapWest',0xbad6ff),1.923)
    for(const s of sides){
      b.surface([[-4.26,15.83,s*6.6],[.19,15.83,s*6.6],[.19,17.78,0],[-4.26,17.78,0]],tex('bapRoof'))
      b.beam([-4.214,15.81,s*6.6],[-4.214,17.81,0],.178,ivory,.281,[1,0,0])
      b.surface([[-4.063,15.73,s*6.57],[-4.063,15.73,0],[-4.063,17.73,0]],cream)
      b.box(-2.01,15.84,6.54*s,4.35,.28,.421,white)
      if(far)continue
      b.frame(-2,6.411*s,-s*PI/2,()=>{
        b.wall(-.026,.44,0,3.986,14.98,tex('bapWest',0xbad6ff,([,y,z])=>[.25+z/8.1,y/15.56]),1.71)
        for(const y of [1.33,7.71,8.28,14.68,15.64])b.box(-.077,y,0,.17,.189,4.18,ivory)
      })
      b.ring(-4.068,9.84,s*3.108,2.98,3.42,.155,.204,white,26,0,PI)
    }
    for(const y of [.33,1.31,8.24,14.78,15.66])b.box(-4.06,y,0,.33,.19,13.03,white)
    b.box(-1.98,.03,0,4.76,.44,13.29,ash)
  })
}
function roof(source,far){
  // The 2023 point cloud resolves both the stone pitch and the level lip
  // where it meets the upper course. The small cross is below grid size.
  const b=source.elevation([[23.45,23.45],[31.63,34.247],[35.38,37.256],[37.29,38.72],[39.46,40.411]])
  const edge=17.06,neck=2.27
  b.lathe(0,0,[[23.31,17.74],[23.485,17.74],[23.485,16.89]],ivory,8,PI/8,false)
  b.around(0,0,0,8,i=>{
    const w=edge*S,p=neck*S
    b.surface([[edge*C,23.45,-w],[edge*C,23.45,w],[neck*C,31.63,p],[neck*C,31.63,-p]],tex('bapRoof',0xe9e3d7),[[0,0],[1,0],[.645,1],[.355,1]])
    if(far)return
    b.beam([edge*C,23.492,w],[neck*C,31.689,p],.153,cream,.163)
    for(let j=1;j<17;j++){
      const t=j/17,r=edge+(neck-edge)*t,y=23.45+8.18*t+.019
      b.beam([r*C,y,-r*S],[r*C,y,r*S],.028,0xc5bdb2,.027)
    }
    if(i!==1)return
    for(const s of sides)b.beam([edge*C,24.44,s*w],[neck*C,32.67,s*p],.033,iron,.046)
    b.close(()=>{
      for(let j=0;j<14;j++)for(const s of sides){
        const t=j/13,r=edge+(neck-edge)*t,y=23.45+8.18*t
        b.cylinder(r*C,s*r*S,y,y+1.03,.024,iron,5)
      }
    })
  })
  b.lathe(0,0,[[31.55,2.29],[31.93,2.25],[34.78,2.1,dark],[35.06,2.32],[35.38,2.17],[37.21,.41],[37.29,.52,ivory]],cream,8)
  b.around(0,0,2.012,8,()=>{
    b.wall(-.051,31.96,0,.85,2.72,coal)
    if(!far)column(b,-.006,.714,31.88,34.97,.149,white,cream,8)
  })
  cross(b,0,0,39.46,2.55,0xad8642)
}

export async function baptistery(){
  const b=new Carving()
  const build=far=>b.frame(centre[0],centre[1],0,()=>{
    const paving=tex('bapStone',0xf5eee8,([x,,z])=>[x*.37,z*.911])
    b.lathe(0,0,[[-.32,18.46],[.076,18.46,ash],[.088,18.391,paving]],paving,8)
    b.lathe(0,0,[[.076,17.97],[.237,17.97,cream],[.251,17.97,paving]],paving,8)
    b.cylinder(0,0,.241,23.45,radius,white,8)
    b.around(0,0,flat,8,i=>{
      gallery(b,i,far)
      if(!far)b.close(()=>baptisteryRails(b,i,flat),2)
    })
    if(!far)b.around(0,0,radius,8,()=>{
      b.box(.096,8.826,0,.821,17.264,.918,white)
      for(let j=0;j<17;j++){
        const y=.62+.921*j
        b.box(.08,y,0,.841,.324,.937,dark)
      }
      b.box(.057,17.04,0,.989,.34,1.162,ivory)
    },PI/8)
    scarsella(b,far)
    roof(b,far)
  })
  build(false)
  florence(b,false)
  b.distant(()=>{build(true);florence(b,true)})
  const scene=await assemble(b,null,'佛罗伦萨 · 主教座堂广场与圣若望洗礼堂',bounds)
  return {...fenced(scene,b),id:'fiore',bounds}
}
