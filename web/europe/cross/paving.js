import {patterns,d,origin,world,local,oct,mix,lift,inside} from './shape.js'
import regions from './regions.json'

const border=1.04
const lip=(x,z)=>inside(x,z,d.curb,d.straight)
const margin=(x,z)=>inside(x,z,d.curb,d.straight,border)
const fence=(x,z,pad)=>inside(x,z,d.iron,d.half,pad)
function deck(x,z,surface){
  if(!margin(x,z))return null
  if(!lip(x,z))return surface(x,z)
  if(inside(x,z,d.high,d.hw))return origin[1]+d.step
  if(inside(x,z,d.low,d.lw))return origin[1]+d.sill
  return Math.max(origin[1]+d.lip,surface(x,z)+.025)
}

// The metal enclosure prevents walking through the display. The raised
// curb outside it remains available to the walker all the way round.
export function pavement(group,materials,prague){
  const k=patterns(materials,'Křižovnické náměstí · dlažba',.154)
  const surface=(x,z)=>prague.walk(...world(x,z))+.021
  const at=(x,z)=>deck(x,z,surface)
  const ground=(x,z)=>at(...local(x,z))
  const blocks=(x,z)=>fence(...local(x,z),.145)
  function height(x,z){
    const [u,v]=local(x,z)
    if(!margin(u,v))return -Infinity
    const a=Math.max(Math.abs(u),Math.abs(v))
    if(a<.91)return origin[1]+9.48
    if(u<-.72&&u>-1.27&&v>.43&&v<.97)return origin[1]+7.53
    if(inside(u,v,1.36,.81))return origin[1]+5.1
    if(a<d.shelf&&Math.min(Math.abs(u),Math.abs(v))<.61)return origin[1]+3.47
    if(fence(u,v,.085)&&!fence(u,v,-.085))return origin[1]+d.lip+d.fence
    return at(u,v)
  }
  // Orthorectified empty strip from Radler59, at 80 pixels/metre.
  // Clip each tile against each octagonal band. The outer stone follows
  // the actual Prague terrain, including the slope up to the bridge.
  const [x0,y0,width,length]=regions.square
  const uStep=width/80,vStep=length/80
  const outer=oct(d.curb+border,d.straight+border*(Math.SQRT2-1))
  const inner=oct(d.curb-.016,d.straight-.007)
  function clip(poly,id,limit,sign){
    const out=[]
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length]
      const p=(a[id]-limit)*sign>=0,q=(b[id]-limit)*sign>=0
      if(p)out.push(a)
      if(p!==q)out.push(mix(a,b,(limit-a[id])/(b[id]-a[id])))
    }
    return out
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    const polygon=[outer[i],outer[j],inner[j],inner[i]]
    const xs=polygon.map(p=>p[0]),zs=polygon.map(p=>p[2])
    const n=12,m=50,du=uStep/n,dv=vStep/m
    for(let a=Math.floor(Math.min(...xs)/du);a<Math.max(...xs)/du;a++){
      const x=a*du
      const col=clip(clip(polygon,0,x,1),0,x+du,-1)
      if(!col.length)continue
      for(let b=Math.floor(Math.min(...zs)/dv);b<Math.max(...zs)/dv;b++){
        const z=b*dv
        const poly=clip(clip(col,2,z,1),2,z+dv,-1)
        if(poly.length<3)continue
        const points=poly.map(([u,_,v])=>{
          const s=(u-Math.floor(a/n)*uStep)/uStep
          const t=(v-Math.floor(b/m)*vStep)/vStep
          return [u,surface(u,v)-origin[1],v,(x0+.5+s*(width-1))/2048,1-(y0+.5+t*(length-1))/1536,1]
        })
        for(let h=1;h<points.length-1;h+=2){
          const patch=[points[0],points[h],points[h+1],points[h+2]||points[0]]
          k.grid('street',1,1,(u,v)=>patch[v?3-u:u])
        }
      }
    }
  }
  const {curb,straight,lip:y,iron,half,low,lw,sill,high,hw,step}=d
  // Joints in the perimeter granite, three blocks on a broad face
  // and two in a return. The iron posts have leaded sockets on top.
  const levels=[
    oct(curb,straight,-.32),oct(curb,straight,y-.014),
    oct(curb-.014,straight-.006,y),oct(iron-.081,half-.034,y)
  ]
  k.ring(levels[0],levels[1],'edge',.58,[3,2])
  k.ring(levels[1],levels[2],'edge',1.02,[3,2])
  k.ring(levels[2],levels[3],'edge',.93,[3,2])
  for(let i=0;i<8;i++){
    const count=i%2?2:3
    for(let j=0;j<count;j++){
      const joint=levels.map(p=>mix(p[i],p[(i+1)%8],j/count))
      k.rib('plain',joint,.009,0xd0bba0,5)
    }
  }
  // Light limestone panels inside the fence. Each side has a
  // recessed ground light and the access hatch is on the north side.
  const middle=oct((iron+low)/2-.043,(half+lw)/2-.018,y)
  const foot=oct(low,lw,y)
  k.ring(levels[3],middle,'white',.94,[4,3])
  k.ring(middle,foot,'white',.92,[4,3])
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    const count=i%2?3:4
    k.rib('plain',[middle[i],middle[j]],.0054,0xc3b4a0,4)
    for(let l=0;l<count;l++){
      k.rib('plain',[mix(levels[3][i],levels[3][j],l/count),mix(foot[i],foot[j],l/count)],.0054,0xc3b4a0,4)
    }
    const [x,_,z]=mix(mix(levels[3][i],levels[3][j],.5),mix(middle[i],middle[j],.5),.46)
    k.lathe('plain',x,z,[[y-.01,.121],[y+.006,.12],[y+.006,.094],[y+.001,.089]],16,0x91908a)
    k.lathe('light',x,z,[[y+.0023,.09],[y+.0023,0]],16,0x989994)
  }
  k.box('plain',.42,y,-2.346,.413,.008,.461,0x974739)
  k.box('plain',.42,y+.008,-2.346,.351,.002,.402,0xa9896d)
  // Granite slab courses, varying exposure between the tread and riser.
  const treads=oct(low-.014,lw-.007,sill)
  k.courses([
    [y,low,lw],[sill-.016,low,lw,'step',.535,[3,2]],
    [sill,low-.014,lw-.007,'step',.876,[3,2]],
    [sill,high,hw,'step',.858,[3,2]],
    [step-.06,high,hw,'granite',.86,[2,1],true],
    [step,high-.062,hw-.026,'step',1.1,[3,2]],
    [step,1.09,.612,'step',.97,[3,2]],
    [step,.003,.002,'step',.92]
  ])
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    for(let l=0;l<(i%2?1:2);l++){
      const a=mix(treads[i],treads[j],i%2?.5:(l+1)/3)
      const b=mix(oct(high,hw,sill)[i],oct(high,hw,sill)[j],i%2?.5:(l+1)/3)
      k.rib('plain',[lift(a,y-sill),a,b],.006,0x6d6054,4)
    }
  }
  // The southwest corner of the surveyed street rises above the
  // nominal curb by 7 cm. Let the last slabs follow it locally with
  // 25 mm of clearance. The upright sides of the base remain plumb.
  const start=group.children.length
  k.finish(group)
  for(const m of group.children.slice(start)){
    if(m.material===materials.street)continue
    const g=m.geometry,pos=g.attributes.position
    for(let i=0;i<pos.count;i++){
      const y0=pos.getY(i)
      if(y0<0||y0>d.lip+.038)continue
      const floor=surface(pos.getX(i),pos.getZ(i))+.025-origin[1]
      if(floor>d.lip)pos.setY(i,y0+floor-d.lip)
    }
    g.computeVertexNormals()
    g.computeBoundingSphere()
  }
  return {height,ground,blocks}
}
