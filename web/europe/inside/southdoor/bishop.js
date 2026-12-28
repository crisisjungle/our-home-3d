// Chabe01 IT25-7. Keep each visible surface on its own 3D section.
// Coordinates in the traces are source pixels and perpendicular offsets
// in metres from the wall. See scripts/europe/southdoor/bishop.py for
// the 24 correspondences against IT25-15, and the two camera solutions.
import calibration from './project.json' with {type:'json'}
import {mix,line} from './parts.js'
const {eye,axis:[f,r,t],focal,centre,distortion,wall}=calibration
const material='mitreMarble'
const base=0xf8f1e1,carve=0xf3ecdb,moon=0xeae8e4
const tau=2*Math.PI
function ray(x,y,d){
  const a=(x-centre[0])/focal,b=(centre[1]-y)/focal
  const k=1/(1+distortion*(a*a+b*b))
  const axis=f.map((s,j)=>s+k*(a*r[j]+b*t[j]))
  const q=(wall-eye[2]-d)/axis[2]
  return axis.map((h,i)=>eye[i]+h*q)
}
function sample(x,y){
  return [(x-255.5)/1024,1-(y-63.5)/1024]
}
// Camera projection onto the narrow foreshortened returns. Clamp the
// lower edge at the measured contour rather than stretching a stone
// photograph across the mitre, fingers or book.
function projected(pt,g=1.44,outside=false){
  const d=pt.slice(0,3).map((a,i)=>a-eye[i])
  const q=a=>d[0]*a[0]+d[1]*a[1]+d[2]*a[2]
  const nx=q(r)/q(f),ny=-q(t)/q(f),k=focal*(1+distortion*(nx*nx+ny*ny))
  let x=centre[0]+nx*k,y=centre[1]+ny*k
  if(outside){
    const outline=[[719,516,543],[735,404,554],[745,347,566],[786,328,603],
      [814,316,617],[837,314,624],[879,326,622],[904,337,601],
      [932,349,571],[966,370,542],[996,414,491],[1027,422,488],[1049,436,477]]
    y=Math.max(719,Math.min(1049,y))
    for(let i=1;i<outline.length;i++){
      const [y0,l,r]=outline[i-1],[y1,l1,r1]=outline[i]
      if(y>y1)continue
      const u=(y-y0)/(y1-y0)
      x=Math.max(mix(l,l1,u),Math.min(x,mix(r,r1,u)))
      break
    }
  }
  return [...pt.slice(0,3),...sample(x,y),g]
}
function carving(k){
  // Front and return of a fold. The reverse has no photograph. It is
  // modelled in plain stone, with no repeated face, lettering or fingers.
  // Each row is y, x_left, x_right, centre depth, rounding, optional
  // right-edge drop, optional depth slope from centre to right.
  const part=(rows,thick,steps=12,drape=()=>0)=>{
    const bands=rows.length-1
    function cast(u,v,back=0){
      const [y,a,b,d,radius,tilt=0,slope=0]=rows[Math.round((1-v)*bands)]
      const ang=(u-.5)*Math.PI
      const horizontal=Math.sin(ang),s=.5+.5*horizontal
      const x=mix(a,b,s),h=y+tilt*s
      const h0=d-radius*(1-Math.cos(ang))+slope*horizontal
      const p=ray(x,h,h0+drape(s,1-v)*Math.cos(ang))
      if(back){
        // Close at the same silhouette. Limit the back to the measured wall.
        p[2]=Math.min(wall-.009,p[2]+back*thick*(.026+.827*Math.cos(ang)))
        return [...p,u*.274,v*.603,.83]
      }
      return [...p,...sample(x,h),1.69-.273*Math.sin(ang)**4]
    }
    k.grid(material,steps,bands,(u,v)=>cast(u,v))
    k.grid('stone',steps,bands,(u,v)=>cast(1-u,v,1),base)
    for(const end of [0,1]){
      k.grid('stone',1,bands,(u,v)=>cast(end,v,end?1-u:u).slice(0,3),base)
      k.grid(material,steps,3,(u,v)=>{
        const p=cast(end?1-u:u,end,v)
        return projected(p,1.36-.19*v)
      })
    }
  }
  const wave=(u,v)=>.017*Math.sin(4*tau*(u+.051*v))+.011*Math.sin(6*tau*(u+.042*v))
  // Cope, chasuble and two longer edges, split where the feet break
  // the silhouette. The frame is seen from below, so row heights vary
  // appreciably with the depth of a particular fold.
  part([
    [256,428,499,.53,.026,-7],[278,414,543,.578,.049,-3],
    [309,377,585,.611,.075,-9],[341,359,603,.635,.095,-7],
    [370,342,619,.613,.106,-2],[403,309,627,.598,.151,4],
    [443,306,635,.561,.154,-14],[486,309,634,.534,.176,-11],
    [525,315,641,.527,.162,-5],[565,328,644,.524,.145,-3],
    [610,354,646,.531,.113,-9],[664,373,641,.526,.07,-9],
    [694,394,589,.493,.04,-11]
  ],.394,20,wave)
  part([
    [405,299,361,.641,.012,9],[455,301,374,.544,.034,18],
    [518,301,374,.48,.063,-3],[563,305,369,.478,.067,-9],
    [629,312,371,.458,.053,-21],[692,318,367,.429,.046,-16],
    [744,326,382,.392,.05,-7],[780,331,358,.352,.037,-16]
  ],.208,9,wave)
  part([
    [352,594,623,.58,.028,4],[430,582,638,.562,.038,-12,.042],
    [481,572,641,.519,.059,-36,.048],[544,575,646,.464,.086,-28],
    [597,573,649,.439,.072,-21],[655,580,653,.438,.06,-22],
    [689,588,653,.481,.047,-32,-.059],[702,586,639,.425,.058,-34,-.037],
    [734,594,641,.398,.043,-22,-.038],[786,610,647,.366,.046,-20],
    [823,629,655,.322,.03,-9],[828,638,649,.298,.019,-5]
  ],.19,10,wave)
  // Stole and lower pleated vestment.
  part([
    [310,438,485,.627,.019,-3],[340,411,523,.639,.038,3],
    [392,397,530,.655,.04,-7],[438,390,537,.652,.038,-12],
    [497,374,544,.649,.046,-7],[563,374,551,.641,.041,-7],
    [615,384,554,.61,.031,-9],[657,409,553,.589,.033,-6],
    [698,407,520,.543,.032,-37]
  ],.155,14,wave)
  part([
    [390,460,502,.671,.014,-3],[399,438,530,.688,.023,-5],
    [443,416,533,.701,.032,-7],[489,410,532,.706,.039,-3],
    [536,405,543,.693,.034,1],[556,404,547,.688,.028,9],
    [566,405,548,.674,.022,4],[572,419,546,.643,.011,4]
  ],.071,13,wave)
  // The undercuts of the walking feet recede into the top slab.
  part([
    [648,425,479,.577,.038,-2],[680,423,477,.572,.032,-9],
    [697,418,475,.611,.052,-3],[719,413,491,.669,.051,-6],
    [728,409,494,.688,.036,-6],[735,399,496,.658,.017,-9]
  ],.184,9)
  part([
    [641,494,535,.541,.024,-3],[665,495,544,.563,.029,-7],
    [696,499,544,.56,.028,-4],[710,502,543,.597,.042,-3],
    [723,500,546,.62,.035,-5],[727,503,545,.646,.024,-2]
  ],.184,10)
  // Raised hood around the collar and shoulders.
  part([
    [254,441,505,.583,.016,-7],[269,419,529,.619,.048,-2],
    [283,412,558,.657,.073,-3],[294,397,568,.67,.076,-7],
    [316,373,586,.683,.089,-13],[335,366,593,.684,.09,-20]
  ],.164,13,wave)
  for(const [i,rows]of [
    [[303,438,462,.685,.011],[327,401,435,.681,.019],[351,359,409,.685,.019,-12],
      [370,322,395,.679,.03,-19],[385,321,385,.664,.037,-13]],
    [[298,470,495,.668,.009],[308,471,532,.688,.012,-4],
      [322,490,589,.673,.025,-9,-.025],[342,518,599,.651,.035,-15,-.031],[365,555,585,.633,.021,-16]]
  ].entries())part(rows,.139,i?9:10)
  // Mitre, face and chin. The mitre inclines to the viewer's left.
  part([
    [91,413,426,.775,.003,1],[99,405,445,.775,.014,1],
    [111,398,460,.776,.032,-4],[129,391,478,.757,.052,-8],
    [157,388,487,.743,.061,-19],[181,398,491,.731,.069,-22],
    [193,404,492,.719,.061,-22],[203,408,491,.702,.051,-21],
    [207,413,488,.683,.035,-19]
  ],.199,12)
  part([
    [184,427,471,.704,.021,-11],[191,414,485,.712,.044,-11],
    [205,411,491,.725,.058,-16],[212,413,496,.727,.064,-12],
    [221,416,500,.725,.062,-12],[232,420,497,.71,.065,-14],
    [246,423,493,.701,.058,-12],[256,430,487,.687,.047,-10],
    [263,437,475,.667,.034,-9],[267,444,466,.648,.015,-5]
  ],.186,16,(u,v)=>.019*Math.exp(-((u-.52)**2*71+(v-.417)**2*52)))
  // Right arm, cuffs and the projecting thumb.
  part([
    [379,309,371,.712,.053,8],[391,306,382,.724,.044,1],[410,309,389,.718,.053,-2],
    [422,312,380,.716,.054,-1],[432,327,374,.694,.044,-2],[442,340,360,.659,.027,-1]
  ],.21,10)
  part([
    [378,305,320,.775,.008,1],[387,302,332,.791,.018,-4],
    [398,297,336,.802,.028,-6],[409,299,338,.809,.028,-4],
    [416,305,338,.802,.019,-4],[421,311,333,.786,.011,-2],[425,314,325,.765,.012,-2]
  ],.118,10)
  part([
    [372,284,295,.81,.009,2],[378,284,304,.805,.012,2],
    [383,289,306,.798,.019,2],[390,298,306,.788,.009,-2]
  ],.084,7)
  // Left fist and book. Mark the narrow, rising fore edge separately.
  part([
    [345,588,610,.731,.016,-8],[361,577,629,.757,.032,-10],
    [386,570,633,.756,.053,-15],[402,585,618,.713,.049,-8],[426,604,624,.679,.029,-6],[436,613,628,.671,.022,-5],[449,618,625,.626,.012,-2]
  ],.193,9)
  part([
    [367,567,650,.792,.017,-24,-.003],[372,566,653,.818,.014,-27,-.004],
    [378,569,656,.839,.009,-28,-.007],[391,575,655,.838,.009,-29,-.006],
    [394,585,647,.818,.009,-27,-.008]
  ],.104,9)
}
function bracket(k){
  const axis=103.581
  // Horizontal section of the upper plinth, projected through the
  // 2022 image to y=5.91. Four dressings taper to the small rosette.
  const upper=[[.298,-.02],[.31,.432],[.231,.623],[-.197,.682],[-.318,.391],[-.318,-.02]]
  const face=[[.33,-.02],[.337,.436],[.262,.61],[.13,.704],
              [-.112,.717],[-.256,.61],[-.346,.413],[-.348,-.02]]
  const tier=[
    [5.818,.999,.999,1.23],[5.79,1.025,1.002,1.26],[5.775,1,.976,.91],
    [5.751,.931,.926,.686],[5.722,.906,.886,.739],[5.707,.976,.909,1.21],
    [5.678,.945,.888,.923],[5.656,.895,.861,.761],[5.647,.927,.884,1.15],
    [5.619,.901,.848,.974],[5.595,.818,.801,.769],[5.586,.826,.806,1.14],
    [5.563,.777,.759,.935],[5.549,.69,.723,.802],[5.537,.695,.726,1.1],
    [5.521,.529,.674,.721],[5.509,.478,.657,1.25],[5.5,.49,.642,.956],
    [5.491,.475,.627,.76],[5.48,.381,.578,1.07]
  ]
  // The small courses narrow before they reach the wall. A full-depth
  // box here obscures the underside and creates a false second shelf.
  const back=(w,d,y)=>w*mix(1,.57,Math.min(1,Math.max(0,(5.86-y)*2.82))*Math.min(1,Math.max(0,(.296-d)*3.667)))
  const course=(outline,rows,c)=>{
    for(let i=1;i<outline.length;i++){
      const a=outline[i-1],b=outline[i]
      k.grid(material,4,rows.length-1,(u,v)=>{
        const [y,h,d,shade]=rows[Math.round((1-v)*(rows.length-1))]
        const x=mix(a[0],b[0],u)*h,z=mix(a[1],b[1],u)*d
        return projected([axis+back(x,z,y),y,wall-z],1.974*(.644+.356*shade),true)
      },c)
    }
    for(const [y,h,d]of [rows[0],rows.at(-1)]){
      for(let j=1;j<outline.length/2;j++){
        const [a,b,e,f]=[j-1,j,outline.length-1-j,outline.length-j].map(i=>outline[i])
        const at=p=>[axis+back(p[0]*h,p[1]*d,y),y,wall-p[1]*d]
        k.grid(material,4,3,(u,v)=>{
          const p=[0,1].map(i=>mix(mix(a[i],b[i],u),mix(f[i],e[i],u),v))
          return projected(at(p),1.526,true)
        },c)
      }
    }
  }
  course(upper,[[5.917,1,1,1.32],[5.848,1,1,1.05],[5.84,.991,.989,.765]],carve)
  course(face,[[5.844,.937,.967,.853],[5.83,.996,.994,1.32],...tier],moon)
  // A short projecting neck carries the downward-facing foliate boss.
  const z=wall-.296,x=103.589
  k.lathe('stone',x,z,[[5.432,.086,.824],[5.453,.097,1.11],[5.471,.093,.812],[5.488,.121,1.23]],8,moon,.361,true)
  k.grid(material,12,12,(u,v)=>{
    // Map a square grid to the circular aperture without a pole.
    const a=2*u-1,b=2*v-1,s=a*Math.sqrt(1-b*b*.5),t=b*Math.sqrt(1-a*a*.5)
    return [x-s*.091,5.428-.012*(1-s*s-t*t),z+t*.091,...sample(455+s*38,1029+t*19),2.184]
  })
}
function wallFace(k){
  // Unlike the adjacent moulded jamb, the wall below IT25-7 is flat.
  // Slide the support into its photographed recess while leaving the
  // base and the west side of the San Giovanni Bono chapel in place.
  // The San Giovanni return begins at x=102.538 (tr53 and tr80).
  // Keep the surveyed bishop, the pictured wall and its right edge fixed.
  k.box('stone',103.58175,0,38.195,2.0875,21.56,.663,0xdcd1bc)
  k.box('stone',103.541,0,37.247,2.005,1.816,1.271,0xb8a28d)
  for(const y of [.081,.184,1.68,1.778])k.box('stone',103.572,y,37.23,2.067,.092,1.386,0xd5bfac)
  k.box('ashlar',104.505,1.816,37.802,.172,19.453,.365,0xa29083)
  for(const [y0,y1,v]of [[1.816,5.121,.121],[8.979,21.269,.598]]){
    k.grid('stone',6,5,(u,t)=>{
      const y=mix(y0,y1,t)
      const a=v>.4?t:1-t
      return [104.434-1.719*u,y,wall,u*.52+.216,y/3.4,1.25-.319*a]
    },0xefe7da)
  }
  k.grid(material,1,1,(u,v)=>[
    104.434-1.719*u,5.121+3.858*v,wall,(448.5+u*575)/1024,(.5+v*1023)/1024,1.301
  ])
  // The oblique photograph shows two long and two shorter gables
  // terminating the first run of narrow flutes. Keep those unfigured.
  const post=(a,y)=>[102.787-.249*a,y,37.43+.343*a+.326*a**5]
  const green=0xb0a497
  k.grid('stone',18,5,(u,v)=>{
    const [x,y,z]=post(u,1.816+19.68*v)
    return [x,y,z,u*.91,v*5.6,.89]
  },carve)
  for(const edge of [0,1]){
    const [x,,z]=post(edge,0)
    k.box('stone',x+.03,1.81,(z+38.447)/2,.081,19.68,38.447-z,moon)
  }
  for(let i=0;i<=12;i++){
    const at=(h,off=0)=>{
      const [x,y,z]=post(i/12,h)
      return [x-.011+off,y,z-.026]
    }
    const y=i===0||i===12?5.34:i===3||i===9?5.84:6.127
    k.rib('stone',[at(1.816),at(21.315)],i%3?.022:.032,i%3?base:green,6)
    if(i%3)continue
    const a=i/12,b=a+.25
    if(i<12){
      const h=i>0&&i<9?6.122:5.695
      const arc=line(12,t=>{
        const [x,y,z]=post(mix(a,b,t),h+.309*(1-Math.abs(t*2-1)**.814))
        return [x-.031,y,z-.042]
      })
      k.rib('stone',arc,.028,carve,7)
      k.rib('stone',arc.map(([x,y,z])=>[x,y-.097,z]),.012,green,6)
      const [x,,z]=arc[6]
      k.lathe('stone',x,z,[[h+.265,.027],[h+.324,.046],[h+.389,.021],[h+.409,.038],[h+.478,.004]],7,base)
    }
    k.rib('stone',[at(y-.1,-.017),at(y+.294,-.022)],[.032,.007],base,6)
  }
}
export function bishop(k){
  wallFace(k)
  bracket(k)
  carving(k)
}
