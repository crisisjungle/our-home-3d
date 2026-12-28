// G59 / G86, first bay behind the west front. Only the crowns change.
// The plan coordinates and the lower arcaded drums stay on their pier grid.
// The revised exterior height is checked by flank/wings.py.
import {Stone,TAU,arch,marble,trim,lintel,CARVE} from './stone.js'
import {carve} from './sculpture.js'

// Sk19 and Pe5 independently put the first pair inside the generic
// 19.25 m line. Keep the 11.2 m bay and use Pa8 as a third view.
export const firstTip=48.438,firstAxis=18.804
// Heights down from the crown. The N figure bends forward over the knees.
// At south the raised forearm has clear sky on both sides of the wrist.
const profiles={
  59:{height:1.62,offset:[0,.011,.015,.026,.032,.019,-.018,-.024,-.021,.012,.028],
    joints:[[-.143,.698,.143],[-.135,.735,.279],[.137,.633,.014],[.121,.489,.073]]},
  86:{height:1.40,offset:[-.022,.006,.048,.086,.09,.051,.004,-.018,-.007,.035,.077],
    joints:[[-.136,.615,.018],[-.073,.546,.095],[.142,.61,.021],[.081,.538,.089]]}
}

function standing(b,id){
  // Interpolate the visible side silhouette before Stone computes its
  // normals. Retain the ordinary stone anatomy and robe for the unresolved
  // back, face and hands. No badge, book, staff or attribution is inferred.
  const {joints,offset,height}=profiles[id]
  const v=Object.create(b)
  v.matrix=b.matrix.clone().identity()
  v.coords=function(point){
    const [x,y,z]=Stone.prototype.coords.call(this,point)
    const t=Math.min(1,Math.max(0,y/(this.level===2 ? .996362 : 1)))
    const i=Math.min(9,Math.floor(10*t)),u=10*t-i
    const drift=offset[i]+u*(offset[i+1]-offset[i])
    // Preserve the width at the head and the extended arm.
    const width=1+.39*Math.max(0,Math.min(1,(t-.65)/.25))
    return b.coords([x*1.17*width,height*(y<0?y:t),drift+z*width*(id===86 ? .94 : 1.07)])
  }
  if(b.level===2)return carve(v,'robe','first',joints)
  v.shaft(0,0,0,[[0,.153],[.27,.148],[.53,.128],[.765,.166],[.816,.116],
    [.851,.046],[.911,.079],[.974,.055],[1,0]],b.level?8:5,marble,0,CARVE)
  if(!b.level&&id===86)return
  for(const s of [-1,1]){
    const j=s<0?0:2
    const wrist=joints[j+1]
    const end=id===59&&s<0?[-.126,.817,.285]:[wrist[0],wrist[1]-.049,wrist[2]+.011]
    v.sweep([[s*.114,.76,.006],joints[j],wrist,end],[.049,.041,.024,.015],trim,CARVE,5,1)
  }
}

// Read independently at each side in front.jpg (1920 px). South changes
// section at rows 383 and 426, north at 380 and 423. Their mean drops are
// 3.17 and 6.12 m from the top of the figures, not from the upper slab.
function upperDrum(b,sill,tip){
  const top=tip-3.17,ledge=tip-6.12
  const step=TAU/8
  if(!b.level){
    b.shaft(0,0,0,[[sill,.65088],[ledge,.459],[ledge+.12,.312],[top,.281]],8,lintel,step/2)
    return top
  }
  b.shaft(0,0,0,[[sill,.65088],[sill+.091,.497],[ledge-.267,.454],[ledge-.176,.484],
    [ledge-.132,.493],[ledge-.092,.431],[ledge-.043,.412],[ledge,.436],
    [ledge+.035,.311],[ledge+.149,.276],[top-.209,.248],[top-.127,.279],
    [top-.066,.338],[top-.018,.333],[top,.281]],8,lintel,step/2)
  for(let i=0;i<8;i++)b.at(0,0,0,step*i,v=>{
    v.pin(0,ledge+.019,.256,top-ledge-.08,.063,.052,marble,5,CARVE)
    v.pin(0,sill+.034,.448,ledge-sill-.135,.084,.061,marble,5,CARVE)
    if(b.level===1)return
    v.shaft(0,ledge-.012,.264,[[0,.069],[.09,.071],[.143,.05],[.17,.057]],6,trim,0,CARVE)
    v.shaft(0,top-.203,.255,[[0,.048],[.031,.06],[.058,.055],[.086,.072],[.123,.075]],6,trim,0,CARVE)
    v.at(0,0,0,step/2,w=>{
      const y=ledge-.719
      w.band([[-.164,sill+.09],...arch(0,y,.328,.334,4),[.164,sill+.09]],.439,.044,.088,marble,CARVE)
      w.band([[-.184,y-.08],[0,ledge-.206],[.184,y-.08]],.458,.037,.072,trim,CARVE)
      w.pin(0,ledge-.296,.463,.203,.052,.024,trim,5,CARVE)
    })
  })
  return top
}

function pinnacle(b,spring,height){
  const {level}=b
  const shoulder=height-.566-spring
  const ring=TAU/16
  // Above the projecting capital the old cone was too broad, and its
  // finial a continuous inverted bell. Both photos show a thin neck and
  // a short square foot with two changes of width.
  const skirt=[[0,.281],[.081,.257],[shoulder*.57,.166],[shoulder,.102]]
  const collar=[[0,.102],[.063,.161],[.091,.177],[.13,.172],[.168,.144],[.235,.149],
    [.263,.199],[.312,.201],[.337,.172],[.378,.157],[.438,.176],[.459,.189]]
  b.shaft(0,spring,0,skirt,8,lintel,ring)
  b.shaft(0,height-.566,0,level?collar:[[0,.102],[.139,.174],[.459,.189]],8,marble,ring,CARVE)
  b.box(0,height-.062,0,.407,.126,.395,marble,CARVE)
  if(!level)return
  b.box(0,height-.128,0,.426,.036,.418,trim,CARVE)
  for(let i=0;i<8;i++)b.at(0,spring,0,ring*i*2,v=>{
    const line=skirt.map(([y,r])=>[0,y,r*Math.cos(ring)-.004])
    for(let j=0;j<3;j++)v.rod(line[j],line[j+1],.031-.005*j,trim,5,.026-.005*j,CARVE)
    if(i%2)return
    // Leaf tips form a broken contour on the two visible flanks. Detail on
    // the reverse is estimated by rotation. No imagery baked into the mesh.
    for(const [j,t] of [.131,.377,.618,.858].entries()){
      const y=shoulder*t,r=(.268-.169*t)*Math.cos(ring)
      const a=.76-.063*j
      if(level===1){
        v.rod([0,y,r],[0,y+.122*a,r+.081*a],.063*a,trim,4,.031*a,CARVE)
      }else{
        v.at(0,y,r,0,w=>{
          w.sweep([[0,-.061,-.011],[0,.009,.043],[0,.041,.094],[0,.102,.118],[0,.137,.093]],
            [.034,.044,.047,.036,.011],marble,CARVE,6,2)
          for(const s of [-1,1])w.sweep([[0,-.004,.028],[s*.045,.033,.071],[s*.062,.081,.074],[s*.057,.103,.065]],
            [.028,.032,.027,.008],trim,CARVE,5,1)
        },a,a,a)
      }
    }
  })
}

export function firstNeedle(b,site,drum){
  const {id,x,z,a,base,scale,tip}=site
  const floor=tip-base-profiles[id].height
  // Keep the two measured changes of section below the head. The
  // junction at the base of the octagon cannot rise through the ledge.
  const sy=(tip-base-6.12-2.21)/8.725
  b.repeat('西侧首跨尖塔 '+id,x,base,z,a,v=>{
    v.at(0,0,0,0,drum,scale,sy,scale)
    const spring=upperDrum(v,sy*8.725,tip-base)
    pinnacle(v,spring,floor)
    v.at(0,floor,0,0,w=>standing(w,id))
  })
}
