// Common section through the west wall. World x points into the nave.
// Photo x goes north to south, i.e. the reverse of the interior atlas.
import {ShapeUtils,Vector2} from 'three'
import {wingSillDrop} from './west-wings.js'
import atlas from './west-lights.json' with {type:'json'}

// Both centre panes sit behind the ironwork. The interior not only sees
// the glass but the deep return of the masonry. See counterfacade.py.
export const centrePlane=.636,centreDrop=.482
const centre={id:'trinity',axis:0,width:3.211,sill:32.098,apex:43.092,r:2.649}
const north={id:'sinagoga',axis:-13.819,width:2.579,sill:22.261-wingSillDrop,apex:29.899-wingSillDrop,r:2.164}
const south={id:'chiesa',axis:13.696,width:2.521,sill:22.332-wingSillDrop,apex:29.853-wingSillDrop,r:2.115}
const round=(id,axis)=>({id,axis,r:1.23,sill:12.964,apex:18.137})
export const lights={
  centre:[{id:'assunta',axis:0,r:1.715,sill:18.95,apex:26.64,pane:centrePlane},centre],
  north:[round('ambrogio',-13.819),north],south:[round('carlo',13.659),south],
  left:[round('tecla',-23.255)],right:[round('michele',23.115)]
}
const [W,H]=atlas.size
const mix=(a,b,t)=>a+(b-a)*t
const uv=(u,v)=>[u/W,1-v/H]

// The outer lip and inner tracery are at different depths. Foreground
// cornices hide part of both window panels from the photographer below.
// Use a one-dimensional projective correction down the long glass plane.
export function stencil(win){
  const central=win===centre
  const record=atlas.traces[central?0:1]
  const [u,v]=record.offset
  const scale=win.width/(central?3.317:2.579)
  const [ox,oy,span,height]=central?[334,302,338,905]:[373,638,291,669]
  // The earlier Wrose and sg23L rays met at x=.651 on the star.
  // Shift only the central web from its single-sided depth estimate.
  // Preserve the projected elevation from the square (84 m nominal).
  const front=central?-.543:-.935
  const pane=central?centrePlane:-front+.076,inner=pane+.036
  const reproject=y=>central?1.61+(y-1.61)*(1+(.543-.935)/84):y
  const top=reproject(win.sill+(central?9.93:scale*6.553))
  const bottom=reproject(win.sill+(central?.431:.271))
  const Y=y=>{
    const t=y/height
    return mix(top,bottom,t)-(central?.46:.161)*t*(1-t)
  }
  // Jamb widths include the dressed margins. Leave the south axis
  // untouched where there is no independent close frontal plate.
  const shift=central?.037:win===north?.015:0
  const breadth=win.width*(central?1.018:1)
  const X=x=>(x/span-.5)*breadth+shift
  const mullion=side=>shift+side*breadth/6
  const toUV=(x,y)=>uv(u+x,v+y)
  const sample=(x,y)=>toUV(ox+x,oy+y)
  const radius=win.width*.5+.052
  const spring=Y(central?253:204)
  const cap=top+(central?.096:.238)
  return {win,pane,inner,shift,breadth,mullion,record,central,scale,top,bottom,Y,X,toUV,sample,radius,spring,cap,front}
}

// Reduce only very short, nearly straight runs. Keep the original number
// and ordering of the holes in all three tiers, including the star tips.
function thin(points,level){
  if(level===2)return points
  let kept=points
  for(let pass=0;pass<(level?1:4);pass++){
    const size=kept.length
    if(size<=6)break
    kept=kept.filter(([x,y],j)=>{
      if(j%2===0||j===size-1)return true
      const [x1,y1]=kept[j-1],[x2,y2]=kept[j+1]
      const d=Math.hypot(x1-x2,y1-y2)
      return Math.abs((x-x1)*(y2-y1)-(y-y1)*(x2-x1))>d*(level?2.14:4.3)
    })
  }
  return kept
}

export function perforations(q,edge,level){
  const {record,central,sample,X,Y,win}=q
  const paths=record.holes.map(raw=>{
    const points=[]
    for(let i=0;i<raw.length;i+=2)points.push([raw[i],raw[i+1]])
    return thin(points,level).map(([x,y])=>[X(x),y>=(central?904:668)?win.sill+.01:Y(y),sample(x,y)])
  })
  const contours=[edge,...paths]
  const vectors=contours.map(p=>p.map(([x,y])=>new Vector2(x,y)))
  const faces=ShapeUtils.triangulateShape(vectors[0],vectors.slice(1))
  const points=contours.flat()
  return {paths,faces,points}
}

// Tie the transmitted light to corresponding rows, in each original,
// rectified photograph. Entries give the traced row, height in the
// interior plate, half-roll at its two ends and centreline of the lights.
// sinagoga/chiesa are the historic glassWest atlas keys.
const registers={
  trinity:[372,804,[[0,22,4,184],[117,130,3,188],[169,179,2,189],[231,230,3,188],
    [303,298,4,188],[356,344,4,188],[478,461,3,189],[567,541,2,190],
    [636,601,3,190],[678,664,3,190],[905,804,0,190]]],
  chiesa:[288,532,[[0,0,0,155],[58,42,1,153],[103,84,1,151],[148,128,1,151],
    [195,171,1,150],[247,221,1,149],[292,268,1,148],[356,320,1,148],
    [420,375,2,148],[476,437,1,147],[669,532,0,146]]],
  sinagoga:[411,347,[[0,0,0,207],[58,49,3,211],[103,90,4,211],[148,131,5,210],
    [195,170,6,209],[247,218,6,209],[292,258,4,207],[355,307,5,205],[392,347,0,204]]]
}

// The glass is a closed surface behind the openings. Horizontal strips
// share UV edges across all three lancets, even on the oblique plates.
export function glaze(q,quad){
  const {win,cap,Y,radius,shift,breadth}=q
  const [width,height,rows]=registers[win.id]
  const clip=a=>Math.max(0,Math.min(1,a))
  const partlyHidden=win.id==='sinagoga'
  const sill=partlyHidden?Y(392):win.sill
  let last
  for(let j=-1;j<rows.length;j++){
    const [row,v,roll,c]=j<0?[0,0,0,rows[0][3]]:rows[j]
    const y=j<0?cap:j===rows.length-1?sill:Y(row)
    const line=[-radius,shift,radius].map(x=>{
      const s=(x-shift)/breadth
      return [x,y,clip(1-c/width+s),clip((v-2*s*roll)/height)]
    })
    if(last)for(let h=0;h<2;h++)quad([line[h],line[h+1],last[h+1],last[h]])
    last=line
  }
  if(!partlyHidden)return
  // The tops of the three lower lancets, the transverse bar and sill
  // in im186L. The overexposed night image has no legible figure detail.
  const bands=[[sill,0],[Y(420),10],[Y(478),23],[win.sill,61]]
  const point=(s,[y,t])=>[s*radius,y,(s+1)*.5,t/61]
  for(let j=1;j<bands.length;j++){
    const a=bands[j-1],b=bands[j]
    quad([point(-1,b),point(1,b),point(1,a),point(-1,a)],'northFoot',j===3)
  }
}
