// The two spires either side of Moser c. The north walk goes through
// the jamb below each spire. Its outer plinth rests against the aisle
// buttress. The shaft rises over the lintel, closer to the observer.
// The photographs constrain the visible arrises and shoulders. The
// depth of the back of each capital and the upper needles are estimates.
import {TAU,arch,marble,trim,lintel,CARVE} from './stone.js'
import {flower} from './foliage.js'

const step=TAU/8,side=[-1,1]
const ash=0xbdb1a2,pale=0xe8ddd1
export const shaftOffset=.176,shaftZ=-29.215
const rib=(b,p,r,c=marble)=>b.sweep(p,r,c,CARVE,6,2)

// The broad ends of the leaf turn back over the tip of the stem. The
// projecting returns should still be legible in the shadowed western bay.
function scroll(b,x,y,z,r,s){
  const p=(u,v,w)=>[x+s*u*r,y+v*r,z+w*r]
  rib(b,[p(0,-.77,-.11),p(.047,-.116,.33),p(.351,.257,.57),p(.697,.267,.653),
    p(.784,.033,.574),p(.63,-.065,.575),p(.455,.085,.745)],
    [.088,.267,.283,.227,.217,.19,.037].map(a=>a*r))
  rib(b,[p(.055,-.611,.088),p(.241,-.234,.603),p(.379,-.144,.771),p(.524,-.34,.623)],
    [.058,.109,.094,.018].map(a=>a*r),trim)
}
export function scallop(b,x,y,z,width){
  const p=(s,h,w)=>[x+s*width,y+h*width,z+w*width]
  for(const s of side){
    rib(b,[p(0,0,-.051),p(.116*s,.504,.207),p(.46*s,.738,.252),
      p(.438*s,1.087,.158),p(.16*s,1.161,.283),p(.11*s,.864,.322),p(.29*s,.866,.338)],
      [.023,.125,.098,.097,.114,.082,.022].map(a=>a*width),pale)
  }
}
function divider(b,detail,id,index){
  const east=id===52
  const base=east?31.922:31.812
  const bottom=base-.915
  b.shaft(0,0,.62,[[bottom,.097],[base-.753,.113],[base-.215,.103],[base-.128,.137],
    [base,.131],[base+.044,.106],[34.819,.097],[34.948,.137],[35.026,.128],
    [35.327,.093],[35.877,.106],[36.006,.133],[36.061,.101],[36.101,0]],6,
    marble,0,CARVE)
  const path=[[.105,base-.277],[0,base-.099],[-.105,base-.277]]
  b.band(path,.718,.021,.056,trim,CARVE)
  b.shaft(0,34.93,.668,[[0,.072],[.038,.107],[.073,.103],[.094,.062],
    [.23,.055],[.238,.061],[.491,.023],[.724,0]],6,lintel,step/2,CARVE)
  if(!detail)return
  for(const s of side){
    b.pin(s*.064,base,.687,34.938-base,.018,.023,trim,6,CARVE)
    b.pin(s*.073,34.991,.69,.941,.019,.029,marble,6,CARVE)
    for(let j=0;j<5;j++){
      const h=35.146+.158*j+.023*(s>0?1:0)
      scroll(b,.016*s,h,.698,.085,s)
    }
    if(east||index===7)scallop(b,.027*s,34.802,.713,.059)
  }
}
function panel(b,detail,id,index){
  const east=id===52
  const base=east?31.94:31.84
  // The shadow line around the recessed ashlar is continuous behind
  // the short returned moulding at the bottom of the upper panel.
  const start=base+.096
  b.box(0,(start+34.984)*.5,.505,.389,34.984-start,.074,east?marble:lintel,CARVE)
  for(const s of side){
    b.box(s*.196,(start+34.974)*.5,.557,.057,34.974-start,.082,lintel,CARVE)
    b.pin(s*.15,start,.563,34.974-start,.025,.026,trim,5,CARVE)
    b.pin(s*.215,35.011,.597,.962,.043,.062,pale,6,CARVE)
  }
  const sill=east?34.162:34.054
  b.box(0,sill,.559,.349,.058,.143,trim,CARVE)
  b.box(0,sill-.057,.542,.313,.063,.101,ash,CARVE)
  b.box(0,34.978,.581,.391,.04,.126,trim,CARVE)
  b.box(0,35.462,.548,.394,.91,.11,lintel,CARVE)
  if(!detail)return
  for(const h of [base+.071,sill-.029,sill+.036,34.991,35.939]){
    b.box(0,h,.604,.413,.017,.094,marble,CARVE)
  }
  const sprig=(i,t,c)=>{
    const axis=t*.118
    const z=.62+.009*Math.sin(index*3.54)
    const h=35.063+i*.236
    const k=i%2===0?1:-1
    if(c==='round')flower(b,axis,h+.049,z,.063,.369*i)
    else {
      scroll(b,axis-.008*k,h+.076,z,.081,k)
      scroll(b,axis+.016*k,h+.129,z,.068,-k)
    }
  }
  for(let j=0;j<3;j++){
    const u=(j-1)*.118
    rib(b,[[u,35.014,.602],[u-.028,35.226,.611],[u+.014,35.496,.608],
      [u-.015,35.73,.606],[u,35.919,.616]],[.023,.019,.021,.017,.002],ash)
    for(let i=0;i<4;i++)sprig(i,j-1,(i+j+(east?1:0))%4?'curl':'round')
  }
  for(const s of side){
    const bar=[[s*.215,35.021],[s*.215,35.447],[s*.107,35.937]]
    b.band(bar,.609,.012,.051,pale,CARVE)
    if(east)scallop(b,.149*s,35.166,.584,.077)
  }
  if(!east){
    b.pin(0,34.046,.546,.899,.055,.051,marble,6,CARVE)
    b.pin(0,34.098,.59,.877,.023,.026,trim,5,CARVE)
  }
}

function foot(b){
  // The first three stones are behind the level walk. The bearing
  // expands only above the lintel. Keep a clear passage at z=-28.54.
  const x=-shaftOffset,z=-31.126-shaftZ
  b.shaft(0,0,0,[[25.305,.934,lintel,1.551,x,z],
    [25.457,.927,trim,1.551,x,z],[25.564,.826,marble,1.49,x,z],
    [27.991,.721,marble,1.402,x,z],[28.139,.765,lintel,1.409,x,z],
    [28.222,.795,trim,1.421,x,z],[28.722,.803,marble,1.33,x,z+.34],
    [29.63,.699,marble,.988,x*.71,z+.75],[30.514,.597,marble,.745,x*.61,z+1.009],
    [31.811,.388,lintel,.439,x*.41,z+1.277],[31.845,0,marble,0,0,z+1.287]],
    8,lintel,step/2,CARVE)
  b.shaft(0,0,0,[[28.254,.312],[28.562,.375],[29.122,.498],[30.059,.534],
    [30.217,.654],[30.842,.671],[31.113,.709],[31.151,.776],
    [31.206,.792],[31.249,.733],[31.784,.71],[31.855,.729]],8,lintel,step/2,CARVE)
  for(const dir of side){
    b.pin(x+.525*dir,25.472,z-1.086,2.472,.094,.089,trim,6,CARVE)
    b.pin(x+.537*dir,27.944,z-1.088,.227,.168,.137,marble,6,CARVE)
  }
}

function needle(b,h,close){
  // The street photographs fix the overall height. Distribute the six
  // leaves along the new taper without moving the shoulder seen in FMc.
  b.shaft(0,0,0,[[35.934,.674],[35.987,.739],[36.067,.739],[36.139,.617],
    [36.322,.55],[36.365,.498],[37.644,.484],[38.028,.612],[38.127,.507],
    [h-.409,.181],[h-.302,.248],[h-.266,.261],[h-.254,.249],[h-.159,.32],
    [h-.146,.338],[h-.058,.323],[h-.051,.353],[h,.351],[h,0]],
    8,lintel,step/2,CARVE)
  for(let j=0;j<8;j++)b.at(0,0,0,j*step,v=>{
    const col=j%2===0?trim:marble
    v.pin(0,36.127,.5,1.864,.081,.046,col,5,CARVE)
    v.rod([0,38.056,.514],[0,h-.343,.162],.043,col,5,.022,CARVE)
    if(!close)return
    v.band(arch(0,37.056,.312,.507,7),.461,.022,.09,trim,CARVE)
    for(let i=0;i<6;i++){
      const u=(i+.5)/6
      const y=38.056+(h-.343-38.056)*u,r=.514+(.162-.514)*u
      scallop(v,0,y,r,.124-i*.008)
    }
    v.shaft(0,h-.288,.218,[[0,.029],[.076,.048],[.103,.055],
      [.142,.082],[.151,.08],[.179,0]],6,col,0,CARVE)
  })
}
export function northPinnacle(b,{id,x,z,tip}){
  b.repeat('北坡尖塔 G'+id,x,0,z,0,v=>{
    const top=tip-2.22
    if(!v.level){
      v.shaft(-shaftOffset,25.31,-1.911,[[0,.834],[2.846,.701],[3.66,.486]],
        8,marble,step/2,CARVE)
      v.shaft(0,0,0,[[28.15,.456],[30.47,.611],[31.154,.737],[35.96,.728],
        [36.163,.577],[38.152,.509],[top-.363,.218],[top,.342],[top,0]],8,marble,step/2,CARVE)
      return
    }
    const close=v.level===2
    foot(v)
    v.shaft(0,0,0,[[31.773,.704],[31.812,.753],[31.879,.768],[31.934,.65],
      [31.973,.571],[34.93,.566],[34.978,.681],[35.038,.697],
      [35.099,.619],[35.89,.625],[35.973,.715],[36.038,.701]],8,marble,step/2,CARVE)
    for(let j=0;j<8;j++)v.at(0,0,0,j*step,q=>{
      const exposed=j<3||j>5
      panel(q,close&&exposed,id,j)
      q.at(0,0,0,step*.5,p=>divider(p,close&&exposed,id,j))
    })
    needle(v,top,close)
  })
}
