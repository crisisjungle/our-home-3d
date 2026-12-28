// Counterfacade, seen from the nave (+X). Looking west, north is on the
// right. The same openings, glass plane and registers face the piazza.
import {DoubleSide,MeshLambertMaterial,ShapeUtils,Vector2} from 'three'
import {arch} from '../milan/stone.js'
import {glaze,lights,perforations,stencil,centreDrop} from '../milan/west-apertures.js'
import glass from './glassWest.json' with {type:'json'}
import {uv} from './reliefs.js'

const wall=1.60,back=.86,limit=28.80,height=46.40
const ivory=0xe4d6c7,shadow=0x938272
const windows=[lights.north[1],lights.centre[1],lights.south[1]]

// Keep the original unbroken texture coordinates of the nave wall.
// Only the three recesses interrupt its face.
function masonry(k,left,right,lo,hi){
  for(const x of [wall,back])k.grid('stone',1,1,(u,v)=>{
    const z=right+(left-right)*(x===wall?u:1-u),y=lo+v*(hi-lo)
    return [x,y,z,(limit-z)/2.8,y/3.5]
  })
}

function glassPane(k,q){
  const {pane,win:{id,axis}}=q
  glaze(q,(points,key=id)=>k.grid('glassWest',1,1,(u,v)=>{
    const [x,y,s,t]=points[v?3-u:u]
    // The lower register of sg23L is nearly clipped in the atlas. Restore
    // its observed relative luminance before the shared day/night fade.
    const fade=q.central?Math.min(1,Math.max(0,(t-.65)/.105)):0
    return [pane,y,axis+x,...uv(glass,key,1-s,1-t),1-.16*fade]
  }))
}

// The exposed bevel receives coloured light from the leaded panes.
// The texture and real-time light multiplier belong to the same glass.
// The marble remains an opaque Lambertian surface, not a second screen.
export function westScatter(glazing){
  const stone=new MeshLambertMaterial({color:0x374464,vertexColors:true,
    emissiveMap:glazing.map,emissiveIntensity:1.53,side:DoubleSide})
  stone.emissive=glazing.color
  return stone
}

// Flare the nave face, keeping every vertex on the glass side of the
// rebate fixed. Limit the bevel at narrow tips and near adjacent holes.
function splay(paths,edge,depth){
  const segments=[]
  for(const ring of [...paths,edge])for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length]
    const x=b[0]-a[0],y=b[1]-a[1]
    segments.push({a,b,x,y,inv:1/(x*x+y*y),
      left:Math.min(a[0],b[0])-.12,right:Math.max(a[0],b[0])+.12,
      bottom:Math.min(a[1],b[1])-.12,top:Math.max(a[1],b[1])+.12})
  }
  return paths.map(path=>{
    const n=path.length
    const sign=Math.sign(path.reduce((s,[z,y],i)=>s+z*path[(i+1)%n][1]-y*path[(i+1)%n][0],0))
    return path.map((p,i)=>{
      const [z,y]=p,[a,b]=path[(i+n-1)%n],[c,d]=path[(i+1)%n]
      const l=Math.hypot(z-a,y-b),r=Math.hypot(c-z,d-y)
      const dx=(y-b)/l+(d-y)/r,dy=(a-z)/l+(z-c)/r
      let gap=.12*.12
      for(const s of segments){
        if(z<s.left||z>s.right||y<s.bottom||y>s.top||p===s.a||p===s.b)continue
        const u=z-s.a[0],v=y-s.a[1]
        const t=Math.max(0,Math.min(1,(u*s.x+v*s.y)*s.inv))
        gap=Math.min(gap,(u-t*s.x)**2+(v-t*s.y)**2)
      }
      const offset=Math.min(depth,.41*Math.sqrt(gap))*sign/Math.max(.65,Math.hypot(dx,dy))
      return [z+dx*offset,y+dy*offset]
    })
  })
}

function carving(k,q,edge){
  const {inner,pane,win:{axis,sill,id},Y,central,X}=q
  const {paths}=perforations(q,edge,2)
  const flare=splay(paths,edge,inner-pane)
  const contours=[edge,...flare]
  const vectors=contours.map(pts=>pts.map(([z,y])=>new Vector2(z,y)))
  const faces=ShapeUtils.triangulateShape(vectors[0],vectors.slice(1))
  const rows=[]
  glaze(q,(points,key=id)=>rows.push({points,key}))
  const vertex=([z,y],x=inner)=>{
    const a=[x,y,axis+z]
    if(y<Y(central?685:id==='sinagoga'?392:486))return [...a,.5+.118*z,.834+.004*(y-q.spring),false]
    const {points:[l,r,c,d],key}=rows.find(({points:p})=>
      y>=p[0][1]-1e-6&&y<=p[3][1]+1e-6&&z>=p[0][0]-1e-6&&z<=p[1][0]+1e-6)
    const dx=(z-l[0])/(r[0]-l[0]),dy=(y-l[1])/(d[1]-l[1])
    const interp=t=>(1-dy)*(l[t]+dx*(r[t]-l[t]))+dy*(d[t]+dx*(c[t]-d[t]))
    return [...a,...uv(glass,key,1-interp(2),1-interp(3)),true]
  }
  const draw=(points,face)=>{
    const lit=points.every(p=>p[5])
    const surface=points.map(([x,y,z,s,t])=>lit?[x,y,z,s,t]:[x,y,z,.5+.118*(z-axis),.834+.004*(y-q.spring)])
    const [a,b,c,d]=surface
    const spare=d||[...a,0]
    k.grid(lit?'westScatter':'stone',1,1,(u,v)=>u?v?c:b:v?spare:a,face?ivory:shadow,!d)
  }
  // Earcut yields CCW triangles in Z,Y. Reverse them for the nave.
  const front=contours.flat().map(p=>vertex(p))
  for(const [a,b,c] of faces)draw([front[a],front[c],front[b]],true)
  for(const [i,path] of paths.entries()){
    const rim=flare[i].map(p=>vertex(p)),foot=path.map(p=>vertex(p,pane))
    for(let j=0;j<path.length;j++){
      const h=(j+1)%path.length
      draw([rim[j],rim[h],foot[h],foot[j]],false)
    }
  }
  // On im64L the chamfer follows the opening around all five vanes.
  // The annuli are measured on the tracing. Don't bridge the star tips.
  for(const [r,thickness,d] of (central?[[138,.037,.025],[30,.046,.017]]:
    [[96,.029,.018],[30,.015,.011]])){
    const points=[]
    for(let j=0;j<=72;j++){
      const a=j*Math.PI/36
      points.push([inner+d,Y((central?169:103)+r*Math.sin(a)),axis+X((central?167:146)+r*Math.cos(a))])
    }
    k.rib('stone',points,thickness,ivory,7)
  }
  // im64L shows the three cusped stems and the paired sloping beads
  // on their backs. Place them on the measured solid between the lights.
  const axes=central?[53,169,284]:[46,146,246]
  for(const [i,u] of axes.entries()){
    const middle=i===1
    const root=central?485:middle?342:307
    const stem=central?[[middle?372:326,.026],[408,.033],[423,.081],[444,.083],[459,.031],[root,.031]]:
      [[middle?275:223,.023],[middle?287:248,.033],[middle?302:262,.063],[middle?312:270,.065],[root,.026]]
    const pos=(s,t)=>[inner+.019,Y(t),axis+X(u+s)]
    k.rib('stone',stem.map(([row])=>pos(0,row)),stem.map(([,r])=>r),ivory,7)
    for(const s of [-1,1]){
      const end=central?598:420
      k.rib('stone',[pos(0,root),pos(s*(central?47:41),end)],central?.029:.023,ivory,7)
    }
  }
  for(const side of [-1,1]){
    const z=axis+q.mullion(side)
    k.rib('stone',[[inner+.017,sill,z],[inner+.017,Y(central?323:212),z]],.031,ivory,7)
  }
}

function reveal(k,q){
  const {inner,pane,win:{axis,sill},spring,radius:r,cap}=q
  const n=27
  function rim(radius,peak,low=sill){
    return [[-radius,low],...arch(0,spring,radius*2,peak-spring,n),[radius,low]]
  }
  const top=cap+.29,w=r+.28
  // The projecting ledge at the foot of the three lancets is visible
  // in sg23L below the glass, not level with the ends of the mullions.
  const drop=q.central?centreDrop:0
  const edge=rim(r,cap),lip=rim(w,top,sill-drop)
  carving(k,q,edge)
  glassPane(k,q)
  for(let j=1;j<edge.length;j++){
    const [x,y]=edge[j-1],[a,b]=edge[j]
    const [u,v]=lip[j-1],[s,t]=lip[j]
    k.quad('stone',[inner,y,axis+x],[inner,b,axis+a],[wall,t,axis+s],[wall,v,axis+u],0xcab79f,
      Math.hypot(a-x,b-y)/2.8,(wall-inner)/3.5,(limit-axis-x)/2.8,y/3.5)
    // Infill both spandrels. Keep the exact arch vertex at the crown.
    if(j===1||j===edge.length-1)continue
    k.grid('stone',1,1,(l,m)=>{
      const z=axis+(l?u:s),h=m?top:l?v:t
      // At either side of the crown the upper corner lies on the
      // curved rim; omit that corner's zero-area triangle.
      const keep=m&&!l&&Math.abs(t-top)<1e-7||!m&&l&&Math.abs(v-top)<1e-7?0:1
      return [wall,h,z,(limit-z)/2.8,h/3.5,keep]
    },0xffffff,true)
  }
  k.quad('stone',[inner,sill,axis+r],[inner,sill,axis-r],[wall,sill-drop,axis-w],[wall,sill-drop,axis+w],
    shadow,2*r/2.8,Math.hypot(wall-inner,drop)/3.5)
  k.quad('stone',[pane,sill,axis+r],[pane,sill,axis-r],[inner,sill,axis-r],[inner,sill,axis+r],shadow)
  for(const [d,f,hue,rad] of [[.076,.37,shadow,.052],[.043,.75,ivory,.071],[.143,1,ivory,.067]]){
    const x=inner+(wall-inner)*f
    const pts=rim(r+(w-r)*f,cap+.29*f,sill-drop*f)
    k.rib('stone',pts.map(([z,y])=>[x+d*.32,y,axis+z]),rad,hue,8)
  }
  return [w,top,sill-drop]
}

export function westHigh(k){
  let previous=-limit
  for(const win of windows){
    const {axis}=win
    const [w,top,sill]=reveal(k,stencil(win))
    masonry(k,previous,axis-w,0,height)
    if(axis===0){
      // The central lower window now has an actual reveal. Continue the
      // wall only outside this semicircle so the infill cannot hide it.
      const {sill:floor,r,apex}=lights.centre[0]
      masonry(k,-w,w,0,floor)
      masonry(k,-w,-r,floor,apex)
      masonry(k,r,w,floor,apex)
      for(const x of [wall,back])k.grid('stone',38,1,(u,v)=>{
        const t=Math.sin((u-.5)*Math.PI),z=r*t
        const y=apex-(v?0:r*(1-Math.sqrt(Math.max(0,1-t*t))))
        return [x,y,z,(limit-z)/2.8,y/3.5]
      })
      masonry(k,-w,w,apex,sill)
    }else masonry(k,axis-w,axis+w,0,sill)
    masonry(k,axis-w,axis+w,top,height)
    previous=axis+w
  }
  masonry(k,previous,limit,0,height)
  for(const z of [-limit,limit])
    k.quad('stone',[back,0,z],[wall,0,z],[wall,height,z],[back,height,z],0xffffff,(wall-back)/2.8,height/3.5)
  for(const y of [0,height])
    k.quad('stone',[back,y,-limit],[wall,y,-limit],[wall,y,limit],[back,y,limit],0xffffff,(wall-back)/2.8,2*limit/3.5)
  return windows
}
