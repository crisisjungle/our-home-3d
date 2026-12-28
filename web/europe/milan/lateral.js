// The nave, the two sides of each transept, and its two outer end windows.
// The other eight windows of the projecting chapels are in transept.js.
import {sill as northSill} from './north-frame.js'
import {paneFraction} from '../inside/aisles/north-lights.js'
import {windows,sites,tracery,arch,naveLight} from '../inside/aisles/register.js'
import {marble,shade,lintel,trim,GLASS,METAL,AISLE,CARVE} from './stone.js'
import {northWindow} from './north-facade.js'
import {sideWindow} from './carving.js'

// Real section through the aisle wall, independent of the sculpted frames.
// Inside sees the glass at |Z| = 28.8 + .552 - .041. The surrounding face
// sits at |Z| = 29.76. Keep both the return and the sill in the distant LOD.
function masonry(b,window,north){
  const eaves=north?northSill-.052:25.24
  const {bottom,apex,rise,width}=window
  const top=apex-rise,half=width/2,open=window.north?2.1455:1.4,low=bottom-.202
  const n=b.level?13:5
  const outer=arch(0,top,2*open,rise+(window.north?1.322:.304),n),inner=arch(0,top,width,rise,n)
  const corners=([x,y],z)=>[x,y,z]
  const cell=(x,X,y,Y)=>b.box(.5*(x+X),.5*(y+Y),-.266,X-x,Y-y,.532,marble)
  for(const s of [-1,1]){
    cell(s<0?-4.8:open,s<0?-open:4.8,-1.27,eaves)
    if(window.north){
      b.face([s*half,bottom,-.449],[s*1.322,bottom,-.302],[s*1.322,top,-.302],[s*half,top,-.449],lintel,CARVE)
      b.face([s*1.916,4.397,-.289],[s*open,4.397,0],[s*open,top,0],[s*1.916,top,-.289],marble,CARVE)
      continue
    }
    b.face([s*half,bottom,-.449],[s*open,low,0],[s*open,top,0],
      [s*half,top,-.449],shade,CARVE)
  }
  cell(-open,open,-1.27,window.north?4.395:low)
  if(!window.north)b.face([-half,bottom,-.449],[half,bottom,-.449],[open,low,0],[-open,low,0],trim,CARVE)
  for(let i=1;i<outer.length;i++){
    const p=outer[i-1],q=outer[i]
    b.face(corners(p,0),corners(q,0),[q[0],eaves,0],[p[0],eaves,0],marble)
    const edge=window.north?-.093:0
    b.face(corners(p,edge),corners(q,edge),corners(inner[i],-.449),corners(inner[i-1],-.449),shade,CARVE)
  }
}

function face(b,window,nave){
  const {width:w,bottom:y0,apex:y1,rise,plate}=window
  const xy=arch(0,y1-rise,w,rise,b.level?13:5)
  const shift=nave?-.513:0
  const pane=(x,y)=>[x,y,.064+shift]
  const uv=(x,y)=>[plate[0]+(.5-x/w)*plate[2],plate[1]+paneFraction(window,y)*plate[3]]
  for(let i=1;i<xy.length;i++){
    const [a,c]=xy[i-1],[d,e]=xy[i]
    // Split the plate at the same course boundaries as the interior.
    // Clip each plane strip to the ogive, so no two wedges can overlap.
    const right=Math.max(c,e),left=Math.min(c,e)
    const crossing=y=>a+(d-a)*(y-c)/(e-c)
    const strip=y=>y<=left?[a,d]:c<e?[crossing(y),d]:[a,crossing(y)]
    const slab=(low,high)=>{
      const [l,r]=strip(low),[p,q]=strip(high)
      b.face(pane(l,low),pane(r,low),pane(q,high),q>p+1e-8?pane(p,high):null,
        plate?0xffffff:0x36454a,plate?AISLE:GLASS,
        plate?[uv(l,low),uv(r,low),uv(q,high),uv(p,high)]:undefined)
    }
    // A knot may meet only one edge of the arch. Cut that triangle too,
    // sharing both the Y and the V at its intersection with the diagonal.
    const cuts=[y0,left,right]
    for(const [h] of window.alignment||[])if(h>y0&&h<right)cuts.push(h)
    cuts.sort((u,v)=>u-v)
    for(let j=1;j<cuts.length;j++)if(cuts[j]>cuts[j-1]+1e-8)slab(cuts[j-1],cuts[j])
  }
  const stone=(p,z,r,light)=>b.band(p,z+.066+shift,r,2*r,[shade,marble,trim][light],CARVE)
  const bar=(p,z,r)=>b.band(p,z+.051+shift,r,r*1.56,
    window.north&&z>.05?0x695f52:0x39332e,METAL)
  tracery(window,stone,bar,b.level)
  if(b.level&&!window.north){
    const frame=nave?2.8:w
    const outer=[[-frame/2-.324,y0],...arch(0,y1-rise,frame+.648,rise+.304,10),[frame/2+.324,y0]]
    b.band(outer,.122,.146,.233,shade,CARVE)
    b.band(outer,.296,.067,.175,trim,CARVE)
    const y=nave?y0-.1:y0
    b.box(0,y-.055,.301,frame+.832,.204,.549,lintel)
    b.box(0,y-.013,.233,frame+.449,.183,.446,marble)
  }
}

export function lateral(b,nave){
  for(const site of sites){
    const {n,externalX:x,externalZ:z,ox,oz}=site
    const opening=nave?naveLight(n):windows[n]
    if(opening.sacristy||(n<=8||n>=32)!==nave)continue
    const angle=Math.atan2(-ox,-oz)
    const width=nave?3.413:opening.width+.506
    // Two bays can share a surround and still have different
    // reveals. The solid template includes the splayed jamb.
    const north=nave&&z<0
    const key=(north?'北':'')+width+'/'+opening.bottom+'/'+opening.height+(n===2||opening.north?'/'+opening.width:'')
    if(b.level||nave)b.repeat('侧廊外券 '+key,x,0,z,angle,v=>{
      if(nave)masonry(v,opening,north)
      if(v.level&&!opening.north)sideWindow(v,0,opening.bottom,0,width,opening.height,null,nave)
    })
    if(opening.north)b.repeat('北侧廊外壁 V'+n,x,0,z,angle,v=>northWindow(v,39-n,opening))
    b.repeat('侧廊花窗 V'+n,x,0,z,angle,v=>face(v,opening,nave))
  }
}
