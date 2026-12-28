// The two projecting supports below the statues in Strebewek 10.
// Outlines in mm on the local tangential plane. The recess and the
// backs of the curls are estimates. No image of the carving is applied.
import {ShapeUtils,Vector2} from 'three'
import {TAU,CARVE,marble,trim,lintel} from './stone.js'

const leftRight=[-1,1],quarter=TAU/4
const old=0xbdab95,cream=0xeaddc7

// A pair of hanging lobes, a hollow beneath the tip and a slender
// cut along the inner fold. Retain the openings through the actual
// thickness of the relief, even on the returns at a grazing angle.
function pattern(loop,...cuts){
  const loops=[loop,...cuts].map((line,i)=>{
    const p=line.map(([x,y])=>new Vector2(x,y))
    if((ShapeUtils.area(p)<0)===(i===0))p.reverse()
    return p
  })
  return {faces:ShapeUtils.triangulateShape(loops[0],loops.slice(1)),loops}
}

const volute=pattern([
  [5,117],[7,148],[19,164],[56,167],[94,155],[108,145],[111,128],
  [98,107],[93,90],[99,73],[104,55],[100,37],[91,26],[66,23],
  [48,27],[20,37],[7,30],[2,44],[14,57],[26,55],[47,48],
  [65,48],[73,58],[72,69],[59,82],[40,85],[28,81],[15,72],
  [7,79],[19,93],[45,103],[52,111],[47,114],[19,106]
],[[30,131],[45,125],[75,117],[71,128],[49,135]])
const folded=pattern([
  [3,164],[44,163],[80,157],[104,153],[105,106],[94,77],[91,38],
  [79,22],[58,16],[34,25],[7,45],[1,58],[26,61],[47,72],[55,82],
  [48,88],[23,86],[9,94],[4,116]
],[[27,129],[47,125],[68,137],[50,139]],
  [[58,113],[71,112],[85,102],[76,93],[67,105]],
  [[39,42],[62,52],[76,62],[72,49],[51,39]])
const leaf=pattern([
  [0,-95],[3,-61],[0,-20],[6,3],[19,17],[10,49],[5,72],[14,98],
  [28,108],[46,106],[59,92],[65,75],[61,57],[46,39],[64,31],
  [82,13],[90,-13],[86,-43],[73,-61],[55,-66],[40,-59],[32,-46],
  [30,-31],[37,-23],[49,-29],[57,-30],[58,-22],[50,-12],[36,-8],
  [24,-13],[21,-29],[25,-66],[18,-89],[9,-108]
],[[23,4],[38,15],[60,9],[49,1],[31,-2]],
  [[22,48],[36,53],[48,72],[31,66]])
const floret=pattern([
  [0,0],[21,11],[34,38],[32,60],[21,78],[5,87],[-14,76],[-18,57],
  [-28,50],[-28,29],[-19,27],[-8,44],[-3,25]
],[[6,39],[15,55],[14,67],[4,54]])

export const consoleContours={volute,folded,leaf,floret}
export function carvedLeaf(b,form,x,y,z,sign,w,h,depth,col,bevel=true){
  // The turn of the hanging lip projects past the pierced inner fold.
  // Round over the edges in two flights, including the rims of the cuts.
  const front=[],back=[],edge=[]
  const roll=bevel&&form!==floret
  let count=0
  for(const loop of form.loops){
    for(const p of loop){
      const xx=x+sign*w*p.x*.001,yy=y+h*p.y*.001
      const curl=form!==floret?.139*Math.cos(.049*p.y-.594):.157*Math.sin(.06*p.y)
      const crest=.794+.119*Math.sin(.033*p.x)+curl
      const height=z+depth*crest
      const dx=roll?.000053*(42-p.x):0
      const dy=roll?.000053*((form===leaf?0:87)-p.y):0
      front.push([xx+sign*dx*w,yy+dy*h,height])
      edge.push([xx,yy,height-.195*depth])
      back.push([xx,yy,z])
    }
    for(let j=0;j<loop.length;j++){
      const a=count+j,bx=count+(j+1)%loop.length
      const rim=(lo,hi)=>sign>0?b.face(lo[a],lo[bx],hi[bx],hi[a],col,CARVE)
                               :b.face(lo[a],hi[a],hi[bx],lo[bx],col,CARVE)
      if(roll){rim(back,edge);rim(edge,front)}
      else rim(back,front)
    }
    count+=loop.length
  }
  for(const [a,j,k] of form.faces){
    const l=sign>0?j:k,r=sign>0?k:j
    b.face(front[a],front[l],front[r],null,col,CARVE)
    b.face(back[a],back[r],back[l],null,col,CARVE)
  }
}

// The feet are unchanged. Fit the upper plate of the two complete
// brackets to three readable corners. The detailed soles retain 4 mm
// clearance to every edge, the coarser pair of lofts at least 3 mm.
// Local tangent, radial offset, angle in degrees, width and depth.
export const plinths={
  61:[.006,-.004,-9.9,.151,.184],
  62:[-.017,-.002,25.8,.19,.208]
}
export function stoneBracket(b,id,side,y,d){
  const first=id===61,visible=side===(first?-1:1)
  if(visible){
    const [x,z,angle,w,l]=plinths[id]
    b.at(x,y,d+z,angle*TAU/360,v=>{
      v.box(0,-.021,0,w,.042,l,first?trim:lintel,CARVE)
      v.box(0,-.046,0,w-.004,.01,l-.004,first?0xb1a18f:0x86715d,CARVE)
    })
    b.box(0,y-.059,d,.207,.019,.202,lintel,CARVE)
  }else{
    b.box(0,y-.021,d,.215,.042,.218,trim,CARVE)
    b.box(0,y-.054,d,.193,.027,.191,lintel,CARVE)
  }
  b.box(0,y-.273,.908,.154,.274,.492,marble,CARVE)
  b.shaft(0,y,d-.036,[[-.498,.086],[-.45,.108],[-.345,.126],[-.311,.153],[-.27,.105],
    [-.223,.087],[-.209,.107],[-.179,.073],[-.1,.071],[-.064,.139]],4,lintel,TAU/8,CARVE)
  if(b.level!==2)return
  b.box(0,y-.062,d,.214,.01,.211,first?cream:old,CARVE)
  b.box(0,y-.313,d-.034,.23,.019,.221,cream,CARVE)
  for(const s of leftRight){
    carvedLeaf(b,first?volute:folded,0,y-.211,1.136,s,1.065,1,.077,trim,visible)
    if(visible){
      // The side turns are visible underneath the lip of the shelf.
      b.at(.063*s,y-.205,1.105,s*quarter,v=>{
        carvedLeaf(v,floret,0,0,0,1,1.91,1.61,.058,marble)
      })
    }
  }
  if(visible){
    // A small centre rib and the rolled ends of the shelf. The shaded
    // slot on G62 is narrower and penetrates the two oblique returns.
    b.shaft(0,y,1.135,[[-.193,.021],[-.135,.036],[-.1,.025],[-.055,.03]],
      5,first?lintel:trim,0,CARVE)
    if(first)for(const s of leftRight){
      const crease=[[.011,-.139],[.037,-.118],[.077,-.103],[.092,-.093],
        [.096,-.072],[.087,-.058],[.069,-.064]]
      b.band(crease.map(([x,h])=>[s*x,y+h]),1.201,.007,.031,cream,CARVE)
    }
  }
  if(first){
    for(let j=-2;j<=2;j++)b.box(.036*j,y-.347,1.196,.015,.046,.017,marble,CARVE)
  }
}

// The dark console has a short moulding across the foot of the
// weathered run. The lighter one continues in tall, closely set folds.
export const leafRuns={
  61:[[44.113,1.14,.901],[43.93,.727,.748],[43.727,.694,.717],[43.538,.745,.692]],
  62:[[44.141,1.382,1.279],[43.818,1.39,1.287],[43.503,1.355,1.252],[43.194,1.13,1.087]]
}
export function foliage(b,id,side){
  const first=id===61,visible=side===(first?-1:1)
  const ivory=first?marble:trim
  b.shaft(0,0,.963,[[42.706,.159],[42.725,.201],[43.256,.185],
    [43.451,.173],[43.759,.164],[44.045,.161],[44.224,.144],[44.31,.129]],
    4,first?lintel:marble,TAU/8,CARVE)
  // Two sloping ribs descend to the lower blind gable. The stone
  // between them is continuous, distinct from the open arcade behind.
  b.polygon([[-.138,42.717],[.138,42.717],[0,43.226]],1.072,.068,ivory,CARVE)
  b.band([[-.138,42.728],[0,43.236],[.138,42.728]],1.106,.018,.034,ivory,CARVE)
  if(first){
    b.box(0,43.426,1.035,.281,.051,.244,cream,CARVE)
    b.shaft(0,43.312,1.042,[[0,.128],[.028,.161],[.094,.197]],4,lintel,TAU/8,CARVE)
  }
  for(const s of leftRight){
    // The stem runs into the blind gable under the last row of leaves.
    b.rod([s*.116,42.736,1.105],[s*.016,43.183,1.105],.026,ivory,5,.017,CARVE)
    if(visible)for(let j=0;j<3;j++){
      const x=.108-.034*j
      carvedLeaf(b,floret,s*x,42.753+.143*j,1.091,s,.936,1.23,.065,ivory)
    }
  }
  const runs=leafRuns[id]
  for(let j=0;j<runs.length;j++){
    const [y,w,h]=runs[j]
    const col=first&&j?old:ivory
    for(const s of leftRight){
      // G61 has two separate narrow stems rising through the dark run.
      const x=first&&j?.027:.004
      carvedLeaf(b,leaf,x*s,y,1.037,s,w,h,.127,col,visible)
      if(visible){
        b.at(.082*s,y-h*.057,1.024,s*quarter,v=>{
          carvedLeaf(v,floret,0,0,0,1,1.66*w,1.74*h,.082,col)
        })
      }
    }
    if(visible&&(!first||j===0)){
      b.shaft(0,y,1.054,[[-.099*h,.021],[-.037*h,.041],[.051*h,.023],[.114*h,.029]],
        6,ivory,0,CARVE)
      carvedLeaf(b,floret,0,y-h*.114,1.058,1,1.38,1.793,.142,ivory)
    }
  }
}
