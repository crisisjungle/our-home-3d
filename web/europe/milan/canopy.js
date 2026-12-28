// The consoles over the attic doors are not the springing shafts of the
// arch. Each one projects from the solid wall above the carved lintel.
// Dimensions here are relative to the figure height. Y=0 is the sole.
// See calibrate-guard.py for the observations along the vertical pan.
import {TAU,arch,marble,trim,lintel,CARVE} from './stone.js'
import {figure} from './statues.js'
import {flower} from './foliage.js'
import {guardCanopy} from './guard-canopy.js'

const oct=TAU/8
const ochre=0xbca893
const axis=1.76,projection=.586,height=1.34,sole=4.332
const sides=[-1,1]
const rosette=(v,x,y,z,r)=>{
  const row=[]
  for(const [t,h] of [[.03,.019],[.27,.023],[.58,.005],[1,.012],[.92,-.012]])row.push(
    Array.from({length:24},(_,i)=>{
      const a=TAU*i/24,d=r*t*(1+.162*Math.cos(6*a))
      return [x+d*Math.cos(a),y+d*Math.sin(a),z+h+.004*t*Math.sin(6*a)]
    }))
  v.skin(row,marble,CARVE)
}
function shrine(v,front,film){
  // The base has a smaller foot, a band of blind niches and a projecting
  // cap. The tips of the sandals overhang its front arris slightly.
  const shaft=(pairs,col=lintel,z=0)=>v.shaft(0,0,z,pairs,8,col,oct*.5,CARVE)
  shaft([[-.428,.058],[-.385,.081],[-.352,.143],[-.331,.183],[-.318,.193],
    [-.31,.179],[-.183,.177],[-.163,.192],[-.149,.199],[-.136,.199],
    [-.114,.151],[-.082,.134],[-.062,.135],[-.055,0]],lintel,-.028)
  shaft([[-.067,.118],[-.052,.122],[-.016,.12],[0,.121],[0,0]],marble)
  // Leave the shadow between the brow and the pendant on the underside.
  if(film)guardCanopy(v)
  else shaft([[1.172,0],[1.174,.112],[1.197,.151],[1.225,.166],[1.327,.169],
    [1.444,.172],[1.456,.19],[1.52,.193],[1.53,.204],[1.55,.207],
    [1.565,.174],[1.582,.129],[1.627,.118],[1.646,.129],[1.652,.133],
    [1.663,.121],[1.672,.075]],marble,-.012)
  shaft([[1.658,.071],[1.728,.078],[1.757,.115],[1.769,.115],[1.79,.081],
    [2.467,.047],[2.487,.051],[2.506,.058],[2.518,.055],[2.528,.03]],lintel,.002)
  if(v.level<2)return
  for(let i=-2;i<=2;i++){
    const a=i*oct
    v.at(0,0,-.028,a,b=>{
      b.band(arch(0,-.255,.116,.073,4),.166,.009,.025,marble,CARVE)
      for(const s of sides)b.pin(s*.063,-.311,.163,.13,.008,.009,trim,5,CARVE)
      b.pin(0,-.278,.165,.024,.012,.015,ochre,5,CARVE)
      rosette(b,0,-.203,.166,.014)
    })
    if(film)continue
    v.at(0,Math.abs(i)===2?.06:0,-.012,a,b=>{
      // The folded lower edge is hollow. Each bay carries two springers,
      // and a rosette beneath the middle of the shallow pointed arch.
      const archLine=arch(0,1.183,.159,.08,7)
      b.band(archLine,.176,.013,.059,marble,CARVE)
      b.band(archLine,.203,.004,.012,trim,CARVE)
      rosette(b,0,1.227,.17,.041)
      for(const s of sides){
        const x=s*.081
        b.pin(x,1.153,.177,.377,.015,.021,trim,6,CARVE)
        b.pin(x,1.139,.183,.029,.018,.02,lintel,6,CARVE)
        flower(b,x,1.134,.182,.025,a)
      }
      if(front){
        // In frame 343 the central bay has six narrow flutes. They start
        // on the arch, below a separate carved frieze under the coping.
        for(let j=0;j<6;j++){
          const x=(j-2.5)*.0255
          const base=1.269-.035*(x/.066)**2
          b.pin(x,base,.166,1.445-base,.0078,.0083,trim,5,CARVE)
          b.band(arch(x,1.417,.024,.022,2),.169,.004,.011,marble,CARVE)
        }
        for(let j=-1;j<=1;j++)rosette(b,.046*j,1.487,.181,.018)
        b.box(0,1.453,.177,.157,.011,.024,trim,CARVE)
      }else{
        // The north stair photograph instead shows a scroll on each facet.
        for(let j=0;j<3;j++)rosette(b,0,1.29+j*.077,.165,.038)
        b.band([[0,1.537],[-.074,1.472],[-.074,1.214]],.174,.008,.019,trim,CARVE)
        b.band([[0,1.537],[.074,1.472],[.074,1.214]],.174,.008,.019,trim,CARVE)
      }
    })
  }
  // The central arris runs between two thinner ribs and remains distinct
  // from the edge of the inclined screen half a metre behind it.
  for(const s of sides)v.sweep([[s*.032,1.655,.065],[s*.032,1.724,.064],
    [s*.024,2.296,.047],[s*.022,2.509,.054]],[.006,.009,.006,.005],trim,CARVE,6)
  if(front){
    for(let j=0;j<11;j++){
      const h=1.819+.063*j,t=j/10
      const z=.079-.023*t,u=.023-.005*t
      v.band([[0,h-.034],[-u,h],[0,h+.034],[u,h],[0,h-.034]],z,.005,.014,trim,CARVE)
      v.pin(0,h-.009,z+.003,.018,.008,.009,ochre,4,CARVE)
    }
  }else{
    for(let i=-2;i<=2;i++)v.at(0,0,0,i*oct,b=>{
      b.pin(0,1.675,.053,.818,.013,.009,trim,6,CARVE)
    })
  }
  for(let j=0;j<7;j++)v.at(0,.09,0,j*TAU/7,b=>{
    b.sweep([[0,2.425,.015],[0,2.462,.039],[0,2.503,.058],
      [0,2.529,.042],[0,2.506,.031]],[.012,.02,.021,.017,.005],marble,CARVE,7,2)
  })
  flower(v,0,2.616,0,.037,.28)
}

// Keep the two faces of the support aligned when the nave changes side.
// This is a pose study, not an identification of the figure in each bay.
// Zairon's Strebewek 10 shows a longer gown opposite the short tunic.
export function canopy(b,side){
  for(const sign of sides){
    const a=sign===1?0:Math.PI,z=sign*projection
    const front=side!==sign
    const [type,pose]=front?['soldier','watch']:['robe','mantle']
    figure(b,axis,sole,z,height,a,type,pose)
    const u=front?axis+.023*sign:axis
    // Only the existing Dfilm comparison station. The footage does not
    // identify the bay or show the same stonework repeated elsewhere.
    const film=front&&side===1&&Math.abs(b.coords([0,0,0])[0]-49.6)<1e-5
    const name='飞扶壁龛盖 '+pose+(film?' · Dfilm':'')
    if(b.level)b.repeat(name,u,sole,z,a,v=>shrine(v,front,film),height,height,height)
  }
}
