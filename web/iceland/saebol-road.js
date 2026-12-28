// West Grundarfjörður. The GRU 2025 orthophoto resolves the kerbs, turning
// heads, line paint and dropped crossings. OSM is retained at the outer
// joins and at the routing nodes used by the cross-country itinerary.
import {townEN,townUV,streetAngle,streetSin as S,streetCos as C} from './saebol-plan.js'
import {blueArrow,lamp,outletRadius,outletCuts} from './saebol-outbound.js'
import {roadsideEN,bayWalk,hillWalk} from './saebol-walk.js'
import {pave} from './paving.js'
import map from './map.json'

const branches=new Set([203731700,203731686,1270227790,51857877,203754664,203754655,51857876,51857861])
const westernTurns=new Set([51857859,51857860,51857862,203730946,203730998])
export function replaceRoad(id,i){
  return branches.has(id)||westernTurns.has(id)||id===543484979&&i>=4&&i<=7||id===51857878&&i===8
}
const alongUV=points=>points.map(p=>townEN(...p))
const west=[[-42.45,5.37],[-32.34,5.44],[-13.31,5.68],[-6.7,5.68],[2.04,5.5]]
const walk=[[-83.1,6.7],[-78.8,5.3],[-71,5.06],[-59.21,5.1],[-48.71,5.2],west[0]]
export function saebolChart(roads){
  return roads.map(r=>{
    switch(r.id){
      case 203731700:return {...r,width:4.86,coords:[r.coords[0],...alongUV([[2.04,39.5],[1.8,51.72]])]}
      case 203731686:return {...r,width:4.48,coords:[...alongUV(west),[2147.2,-75.6]]}
      case 51857877:return {...r,width:10.9,coords:[r.coords[0],...alongUV([[121,3.1],[82,.76],[11,.63]]),r.coords.at(-1)]}
      case 51857876:return {...r,width:6.8,coords:alongUV([[-80.8,-106.26],[-80.8,-95],[-80.3,1.2],[-80.3,5.78]])}
      case 1270227790:return {...r,width:10.29}
      default:return r
    }
  }).concat({id:-203731686,width:1.49,coords:alongUV(walk)})
}

// Preserve the full cut at the edge of a retained OSM segment. The two
// roads on the west and south still have their incoming miter. The first
// segment heading east out of the new mesh starts with a perpendicular.
function join(id,i,miter=true){
  const [,width,line]=map.roads.find(r=>r[0]===id)
  const dir=([x,y],[u,v])=>[(u-x)/Math.hypot(u-x,v-y),(v-y)/Math.hypot(u-x,v-y)]
  const [e,n]=line[i],[a,b]=dir(line[i],line[i+1])
  const [x,y]=miter?dir(line[i-1],line[i]):[a,b]
  const scale=.5*width/Math.max(.66,1+x*a+y*b)
  return [1,-1].map(k=>townUV(e+k*(b+y)*scale,n-k*(a+x)*scale))
}

const asphalt=.092,sidewalk=.166,drop=.107
const bitumen=0x605e57
const road=[1.29,bitumen],main=[1.31,bitumen],east=[1.32,bitumen]
const westLane=[1.33,bitumen],route54=[1.34,bitumen]
const outbound=[1.19,0x515153,.97]
const slab=[1.143,0xa6a299],kerb=[1.144,0xbbb7af],gravel=[1.145,0x978775]
const island=[1.146,0x9a9181]
const level=(ground,e,n)=>ground.elevation(e,n)
const cutV=([v,l,r,h=asphalt])=>[[l,v,h],[r,v,h]]
const cutU=([u,l,r,h=asphalt])=>[[u,l,h],[u,r,h]]
const world=([u,v])=>{const [e,n]=townEN(u,v);return [-e,0,n]}
const span=([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])
const mix=(a,b,t)=>a+(b-a)*t

export function saebolRoads(b,ground,shades,obstacle){
  // The western crossing spans two nested DEM levels. Cut the concrete
  // on one lattice on both sides: otherwise differently rounded vertices
  // can leave a sub-millimetre opening under a foot at the dropped kerb.
  const walkGround={elevation:ground.elevation,spacing:()=>2}
  // Cut each panel by the DEM's east, north and diagonal edges before
  // raising it. This matters even on apparently flat tarmac. Interpolate
  // only the local lip height, never the height of the ground itself.
  function strip(cuts,[style,color,light=1],walls=3){
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],d=cuts[i],w=span(a),W=span(d)
      const sides=walls&3|(i===1?walls&4:0)|(i===cuts.length-1?walls&8:0)
      const turnout=style===gravel[0]&&a[1][1]>0&&a[1][0]< -71
      // The loose gravel thins out into the grass. Drop the exposed
      // edge onto the DEM itself instead of drawing a solid brown fascia.
      const height=(r,t)=>{
        const y=mix(mix(a[0][2]??asphalt,a[1][2]??asphalt,r),
          mix(d[0][2]??asphalt,d[1][2]??asphalt,r),t)
        if(!turnout)return y
        const u=mix(a[0][0],d[0][0],t)
        const edge=Math.min((1-r)*mix(w,W,t),u+92.56)
        return mix(y,.004,Math.max(0,1-edge/.91)*Math.min(1,(-71-u)/3.7))
      }
      pave({facet(points){
        const verts=points.map(([x,y,z,r,t])=>[x,y-.042+height(r,t),z,r,mix(w,W,t)])
        b.facet(verts,color,light,style)
        for(let j=0;j<points.length;j++){
          const k=(j+1)%points.length,[,,,r,t]=points[j],[,,,R,T]=points[k]
          if(!(sides&1&&r+R<1e-6||sides&2&&r+R>2-1e-6||
               sides&4&&t+T<1e-6||sides&8&&t+T>2-1e-6))continue
          if(turnout&&(r+R>2-1e-6||a[0][0]< -92&&t+T<1e-6))continue
          const A=verts[j].slice(0,3),B=verts[k].slice(0,3)
          if(style===road[0]||style===gravel[0]){
            // These edges have no upright kerb. Taper into the turf along
            // the outward normal, following the actual shoulder height.
            const dx=B[0]-A[0],dz=B[2]-A[2],L=Math.hypot(dx,dz)
            if(L<.0001)continue
            const [X,,Z]=verts[(k+1)%verts.length]
            const sign=(X-A[0])*dz-(Z-A[2])*dx<0?1:-1
            const bevel=([x,,z])=>{
              const k=sign*(.162+.046*Math.sin(x*6.38+z*4.83))/L
              const u=x+k*dz,v=z-k*dx
              return [u,ground.elevation(-u,v)-.018,v]
            }
            b.quad(A,B,bevel(B),bevel(A),style<1.17?0x80725c:0x635a4b,.91)
          }else b.quad(A,B,[B[0],B[1]-.21,B[2]],[A[0],A[1]-.21,A[2]],style<1.17?0x817d74:0x51493d,.82)
        }
      }},style===slab[0]||style===kerb[0]?walkGround:ground,[a[0],a[1],d[1],d[0]].map(world),color,style,level)
    }
  }
  const vertical=(rows,material=road,edges)=>strip(rows.map(cutV),material,edges)
  const horizontal=(rows,material=road,edges)=>strip(rows.map(cutU),material,edges)
  // A separate 14 cm concrete coping follows both radii around the corner.
  // Rows at driveways lower it without a collision wall across the opening.
  function pavement(cuts){
    const lip=[],panels=[]
    for(const [p,q] of cuts){
      const [u,v,h=sidewalk]=p,H=h+.012
      const f=.14/Math.hypot(q[0]-u,q[1]-v),x=mix(u,q[0],f),z=mix(v,q[1],f)
      lip.push([[u,v,H],[x,z,h]])
      panels.push([[x,z,h],[q[0],q[1],h]])
    }
    strip(lip,kerb,13)
    strip(panels,slab,14)
  }
  const along=(rows,cut)=>pavement(rows.map(([s,l,r,h=sidewalk])=>cut([s,l,r,h])))
  const edgeV=(l,r,rows)=>along(rows.map(([s,h])=>[s,l,r,h]),cutV)
  const edgeU=(l,r,rows)=>along(rows.map(([s,h])=>[s,l,r,h]),cutU)

  // Grundargata and the outside tie-ins. Leave the entire western island
  // and its centre paint to the crossing survey. Only one continuous bed.
  const western=join(543484979,3),eastern=join(543484979,7,false)
  const [,,line]=map.roads.find(r=>r[0]===543484979)
  const [e,n]=line[3],[E,N]=line[4],L=Math.hypot(E-e,N-n)
  const section=t=>[1,-1].map(k=>townUV(mix(e,E,t)+3.6*k*(N-n)/L,mix(n,N,t)-3.6*k*(E-e)/L))
  const joint=section(outletCuts.at(-1)/L),bend=section(1)
  strip([western,section(.04),joint],outbound,0)
  strip([joint,bend,
    ...[[-124,-110.18,-102.35],[47,-110.18,-102.35]].map(cutU),eastern],route54)
  // These OSM side streets end on the centreline. Keeping those ends
  // would cover half a lane, including the paint beside the west island.
  const cos=(E-e)/L,sin=(N-n)/L
  const axis=([x,z])=>[(x-e)*cos+(z-n)*sin,(z-n)*cos-(x-e)*sin]
  const fromAxis=(s,r)=>townUV(e+s*cos-r*sin,n+s*sin+r*cos)
  // The first branch straddles the bend at E1824.1. West of the actual
  // mitre the seaward edge follows the incoming tangent. Extending the
  // eastern straight here left a wedge of turf below the crossing.
  const [tip]=axis(townEN(...western[1])),[prev,offset]=axis(line[2])
  const ways=new Map()
  for(const [id,width,points] of map.roads){
    if(!westernTurns.has(id))continue
    const pair=points.map(axis).sort((a,b)=>Math.abs(a[1])-Math.abs(b[1]))
    const [[s,r],[t,h]]=pair,side=Math.sign(h),slope=(t-s)/(h-r)
    const throat=width*.5*Math.hypot(1,slope)
    const outer=id===51857859||id===51857860
    // Keep the full width of the outermost bar on asphalt even at the
    // oblique edge of the two broad, flared mouths.
    const radius=outer?4.46:throat
    const far=[-1,1].map(k=>fromAxis(t+k*throat,h))
    const mid=s+(side*3.6-r)*slope
    ways.set(id,(edge,k)=>fromAxis(s+(k-r)*slope+edge*radius,k))
    // Use the same knots as the outbound mesh. Between knots the
    // polygon edge is straight, unlike the fitted profile used to draw it.
    const spanAt=x=>{
      if(id===51857859&&x<tip)return 3.6+(x-tip)*offset/prev
      const j=outletCuts.findIndex(k=>k>=x)
      const a=outletCuts[j-1],b=outletCuts[j]
      return j<1?3.6:mix(outletRadius(a),outletRadius(b),(x-a)/(b-a))
    }
    // Solve each side of the oblique mouth on the actual refuge flare.
    // A fixed 3 m apron leaves millimetre gaps in the dropped crossings.
    const [left,right]=[-1,1].map(edge=>{
      const start=mid+edge*radius
      let x=start
      for(let i=0;i<4;i++)x=start+side*(spanAt(x)-3.6)*slope
      return x
    })
    const mouth=[left,...outletCuts.filter(k=>k>left&&k<right),right]
    if(id===51857859)mouth.splice(1,0,tip)
    const apron=mouth.map(x=>{
      const q=spanAt(x)
      return [fromAxis(x,side*q),fromAxis(x+side*(6.6-q)*slope,side*6.6)]
    })
    strip(apron,outbound,12)
    const run=[[apron[0][1],apron.at(-1)[1]]]
    if(outer)run.push(...[8.13,13.25].map((d,i)=>[-1,1].map(k=>
      fromAxis(s+(d-r)*slope+k*(i?throat:radius),d))))
    strip([...run,far],outbound,11)
  }
  strip([join(51857878,7).reverse(),...[
    [-151,-4.96,.24],[-121,-4.96,.24],[-117,-5.37,.68],[-114,-6.45,1.8],
    [-112,-8.19,3.37],[-110.18,-11,6.27]
  ].map(cutV)],road)
  // This mouth spans a change of bearing. A straight cut at v=-102.35
  // would leave a narrow strip of grass all the way across the lane.
  const corner=(u,[a,v],[b,w])=>[u,mix(v,w,(u-a)/(b-a))]
  strip([[corner(-161.9,joint[1],bend[1]),[-159.46,-100]],
    [bend[1],[-155.5,-100]],[corner(-149.03,bend[1],[-124,-102.35]),[-151.39,-100]]],road,12)
  vertical([[-100,-159.46,-151.39],[-96,-158,-152.81],[-28,-157.3,-152.1]],road,11)
  vertical([[-102.35,-87.03,-74.45],[-100.91,-85.59,-75.95],[-99.26,-84.7,-76.91],
    [-97.14,-84.13,-77.45],[-2.11,-83.69,-76.91]],westLane)
  // The asphalt runs out unevenly below the gravel turnaround. Its
  // broken lip and the south edge of the gravel share every vertex.
  const head=[[-83.69,.19,8.87],[-82.73,1.04,8.52],[-81.56,.31,8.74],
    [-80.07,-.74,8.38],[-79.48,-.66,7.46],[-78.7,.14,7.93],[-76.91,-.24,6.95]]
  horizontal(head.map(([u,v])=>[u,-2.11,v]),road,12)
  horizontal([[-92.56,4.63,5.16,.063],[-91.31,3.45,7.68,.066],
    [-89.46,1.82,8.06,.07],[-86.93,1.31,9.14,.075],[-85.97,.81,9.36,.078],
    [-85.65,-2.11,9.42,.078],[-83.69,-2.11,8.87,.078]],gravel,7)
  horizontal([...head.map(([u,v,h])=>[u,v,h,.078]),
    [-76.89,1.16,6.93,.075],[-75.28,2.41,5.91,.071],
    [-74.71,3.71,5.98,.06],...walk.slice(2).map(([u,v],i)=>{
      const r=[.665,.785,.75,1.2][i]
      return [u,v-r,v+r,i===3?asphalt:.061]
    })],gravel,3)

  // Sæból's south leg narrows to two short crossing ramps before the
  // highway. Its east edge curls round to the wide, marked residential road.
  const curve=[[2.88,-11.84],[3.21,-9.88],[3.85,-8.47],[4.87,-7.14],
    [6.12,-6.15],[7.64,-5.42],[9.2,-5.07],[10.5,-4.95]]
  vertical([[-102.35,-10,5.5],[-101.72,-7.81,3.2],[-100.91,-6.43,1.87],
    [-99.5,-5.52,.98],[-96.6,-5.25,.65],[-92.8,-5.25,.65],[-89.6,-7.43,2.88],
    ...curve.map(([u,v])=>[v,-7.43,u])],main)
  vertical([[-4.95,-7.43,10.5],[1.17,-7.43,10.5],[2.37,-7.53,10.5],
    [3,-7.79,10.5],[3.5,-8.63,10.5]],main,1)
  vertical([[3.5,-8.63,10.5],[6.28,-8.63,10.5]],road,0)
  vertical([[6.28,-8.63,6.76],[6.52,-8.63,5.56],[7.04,-8.63,4.88],[7.88,-8.63,4.48]],road,2)
  horizontal([...west.slice(0,3).map(([u,v],i)=>{
    const r=[2.435,2.3,2.175][i]
    return [u,v-r,v+r]
  }),[-8.63,3.5,7.88]],road,7)

  // North spur and turning head. The visibly lighter apron stops before
  // the private drive on the far side of the garage.
  vertical([[7.88,-.4,4.48],[39.4,-.4,4.48],[40,-.67,4.48],[42.3,-1.8,5.99],
    [43,-3,6.45],[51.72,-3,6.45]],road,11)
  horizontal([[-8.8,43,51.72,.113],[-3,43,51.72,.113]],slab,15)

  horizontal([[10.5,-4.95,6.28],[82,-4.95,6.28],[96,-3.11,6.21],[121,.5,5.7]],east)
  const [uEnd,vEnd]=townUV(2516.4,55.4)
  horizontal([[121,.5,5.7],[uEnd,vEnd-2.6,vEnd+2.6]],road,11)
  vertical([[6.28,54.97,61.52],[7.52,55.56,60.68],[37.81,55.56,60.68],
    [40.73,53.64,62.18],[43.04,52.95,62.2],[47.18,52.95,62.2]],road,11)
  vertical([[-85.23,71.63,76.83],[-8,70.93,76.13],[-6.24,70.82,76.34],[-4.95,69.95,77.53]],road,7)

  edgeV(-7.43,-8.53,[[-89.6],[-76],[-74.95,drop],[-64.31,drop],[-63.1],[-42],[-40.7,drop],
    [-32.9,drop],[-31.8],[-11.1],[-9.99,drop],[-4.1,drop],[-3],[1.17,drop]])
  pavement([[[-7.43,1.17,drop],[-8.53,1.17]],[[-7.53,2.37,drop],[-8.58,2.04]],
    [[-7.79,3,drop],[-8.73,2.35]],[[-8.63,3.5,drop],[-9,2.57]]])
  edgeV(2.88,4.18,[[-89.6],[-75.6],[-74.37,drop],[-60.94,drop],[-59.89],[-54.5],
    [-53.48,drop],[-44.51,drop],[-43.5],[-22],[-20.63,drop],[-15.26,drop],[-14.21],[-11.84]])
  const outside=[[4.18,-11.84],[4.47,-10.19],[5,-9.06],[5.84,-8.02],
    [6.85,-7.23],[8.08,-6.64],[9.43,-6.35],[10.5,-6.25]]
  pavement(curve.map((p,i)=>[p,outside[i]]))
  edgeU(-4.95,-6.25,[[10.5],[12.26],[13.47,drop],[46.94,drop],[48.15],[63.1],[64.2,drop],[69.95,drop]])
  edgeU(-4.95,-6.25,[[77.53,drop],[79.3],[82]])
  edgeU(6.28,7.55,[[6.76],[11.7],[12.64,drop],[23.65,drop],[24.69],[42.11],
    [43.17,drop],[54.97,drop]])
  pavement([[[6.76,6.28],[6.76,7.55]],[[5.56,6.52],[6.14,7.71]],
    [[4.88,7.04,drop],[5.91,7.83]],[[4.48,7.88,drop],[5.65,7.98]]])
  edgeU(6.28,7.55,[[61.52,drop],[63],[67.1],[68.77,drop],[71.06,drop],[72.62],[82]])

  // Wide concrete build-outs meet the sidewalk behind the grass verge.
  // Follow the actual tapered kerb on each side of the small crossing.
  for(const right of [false,true]){
    const rim=right?[[2.88,-89.6],[.65,-92.8],[.65,-94.96],[.65,-96.6]]:
      [[-7.43,-89.6],[-5.25,-92.8],[-5.25,-94.96],[-5.25,-96.6]]
    const outer=right?4.18:-8.53
    pavement(rim.map(([u,v],i)=>[[u,v,i<2?sidewalk:drop],[outer,v]]))
    const side=right?1:-1
    const x=outer+side*3.88
    pavement([[[outer-side*1.43,-96.6,drop],[outer,-96.6]],
      [[outer-side*1.14,-97.59],[outer+side*.35,-97.2]],
      [[x-side*.95,-100.32],[x-side*.63,-99.04]],
      [[x,-100.55],[x,-99.35]]])
    edgeU(-100.55,-99.35,right?[[x],[9.97],[11.13,drop],[38,drop],[42]]:
      [[x],[-19.38],[-20.53,drop],[-23.12,drop],[-24.24],[-74.19]])
  }
  edgeU(-100.55,-99.35,[[-147],[-90],[-87,drop]])
  // The narrow walks curl up both side streets to dropped kerbs at the
  // marked crossings. Keep their far ends on the actual asphalt edges.
  pavement([[[-74.19,-100.55],[-74.19,-99.35]],[[-75.69,-99.93],[-74.91,-98.84]],
    [[-76.8,-98.72],[-75.24,-98.15]],[[-77.45,-97.14,drop],[-75.94,-97.25]],
    [[mix(-77.45,-76.91,2.15/95.03),-94.99,drop],[-75.94,-95.55]]])
  pavement([[[-87,-100.55,drop],[-87,-99.35]],[[-85.93,-99.72],[-86.47,-98.91]],
    [[-84.69,-98.68],[-85.92,-97.91]],[[-84.13,-97.14,drop],[-85.55,-96.99]],
    [[mix(-84.13,-83.69,2.32/95.03),-94.82,drop],[-85.47,-94.82]]])
  pavement([[[-147,-100.55],[-147,-99.35]],[[-149.48,-100.33],[-149.19,-99.08]],
    [[-151.39,-100,drop],[-150.29,-98.5]],[[-152.1,-98,drop],[-150.54,-97.86]]])
  const cut=([t,r],offset=.61,h=sidewalk)=>[r-offset,r+offset].map(k=>[...townUV(...roadsideEN(t,k)),h])
  const boundary=(id,d,r,w,y)=>[r-w,r+w].map(k=>[...ways.get(id)(d,k),y])
  pavement([[[-158.212,-96.58,drop],[-159.95,-96.29]],[[-159.46,-100,drop],[-160.21,-98.39]],
    [[-161.32,-100.87],[-161.49,-99.61]],cut(bayWalk[0]),cut(bayWalk[1]),
    cut(bayWalk[2],.68,drop),boundary(51857862,1,5.57,.88,drop)])
  pavement([boundary(51857862,-1,5.57,.88,drop),cut(bayWalk[3],.68,drop),cut(bayWalk[4]),
    cut(bayWalk[5]),cut([594.83,5.69],.61,drop),cut([592.37,5.69],.61,drop)])
  // A pair of short crosswalks brings the footway to the gap in the
  // western island. The bars sit 8 mm above their respective roads.
  const white=[1.19,0xe2e0d8]
  // The player can also ignore the route at the last pedestrian island
  // and keep walking on the seaward pavement to the next two streets.
  const endCut=cut([591.6,5.22],.645,.126)
  const repair=cut([583.9,5.24],.645,.135)
  strip([cut([592.37,5.69],.61,drop),endCut,repair],[1.145,0x77736e])
  pavement([repair,cut([575,5.22]),cut([560,5.20]),cut([550,5.24]),cut([546,5.34]),
    cut([545,5.4]),cut([544,6.04],.64,.14),cut([543.1,6.8],.64,drop),
    boundary(51857860,1,6.4,.95,drop)])
  pavement([boundary(51857860,-1,6.4,.95,drop),cut([532.45,6.78],.635,drop),
    cut([532,6.52],.65,.121),cut([531,5.84]),cut([530,5.4]),cut([529,5.2]),
    cut([525,5.16]),cut([510,5.16]),cut([500,5.06]),cut([495,5.36],.79),
    cut([480,5.28],.81),cut([470,5.02],.79),cut([469,5],.76,.132),
    cut([468.42,5.59],.68,drop),boundary(51857859,1,5.42,.83,drop)])
  // Read the paint in one fixed frame per crosswalk. A change of road
  // bearing through a bar would fan out its upper edge. The short row of
  // yield triangles points up each side street, away from the crossing.
  const origin=470-axis(roadsideEN(470,0))[0]
  const paintAt=(s,r)=>[...fromAxis(s-origin,r),.1]
  for(const [bars,y,giveWay,near] of [
    [[533.88,534.8,535.78,536.8,537.92,538.94,539.84,540.88],5.53,
      [534.28,535.34,536.44,537.38],6.96],
    [[459.54,460.62,461.58,462.4,463.54,464.58,465.58,466.58],4.48,
      [460.44,461.52,462.46],7.38]
  ]){
    for(const t of bars)strip([-.246,.246].map(d=>[paintAt(t+d,y-1.22),paintAt(t+d,y+1.22)]),white,0)
    for(const t of giveWay)strip([[-.268,.268].map(d=>paintAt(t+d,near)),
      [-.01,.01].map(d=>paintAt(t+d,near+.58))],white,0)
  }
  for(let i=-3;i<=3;i++){
    const u=-155.47+i*1.02
    horizontal([[u-.21,-100.56,-98.06,.1],[u+.21,-100.56,-98.06,.1]],white,0)
  }
  for(let i=-2;i<=2;i++)strip([-.21,.21].map(d=>cut([612.69+i*1.01+d,5.57],1.22,.1)),white,0)
  const landing=(lo,hi)=>strip([592.37,594.83].map(t=>cut([t,(lo+hi)*.5],(hi-lo)*.5,drop)),slab)
  landing(4.69,5.08)
  landing(-7.21,-4.69)
  // Darker gravel trail below the lamps, interrupted by a driveway.
  const trail=[1.145,0x686666],track=p=>cut(p,.73,.061)
  strip([track([592.37,-6.48]),track(hillWalk[1]),boundary(203730946,1,-6.25,.73,.061)],trail)
  // End on the oblique edge of the retained spur, not across its width.
  const [,width,spur]=map.roads.find(([id])=>id===1591303593)
  const [x,z]=spur.at(-2),[X,Z]=spur.at(-1),D=Math.hypot(X-x,Z-z)
  const end=[1.36,4.17].map(l=>[...townUV(x+((X-x)*l+(Z-z)*width/2)/D,
    z+((Z-z)*l-(X-x)*width/2)/D),.061])
  strip([boundary(203730946,-1,-6.18,.73,.061),...hillWalk.slice(3,-1).map(track),end],trail)
  // Connect the crossing to both walks over the gap in the grass verge.
  vertical([[-102.35,-23.15,-20.28,drop],[-100.55,-23.12,-20.53,drop]],slab)
  horizontal([[-26.55,-112.07,-111.57,.098],[-26.3,-112.23,-110.83,.127],
    [-25.75,-112.33,-110.38,.152],[-25.14,-112.41,-110.18,sidewalk],
    [-24.19,-112.41,-110.18,sidewalk],[-23.07,-112.41,-110.18,.124],[-20.37,-112.41,-110.18,.124],
    [-19.42,-112.41,-110.18,sidewalk],[-11,-112.41,-110.18,sidewalk]],slab)
  horizontal([[6.27,-112.43,-110.18,sidewalk],[8.2,-112.43,-110.18,sidewalk],
    [8.9,-112.43,-110.18,drop],[11.14,-112.43,-110.18,drop],
    [12.04,-112.43,-110.18,sidewalk],[41.8,-112.43,-110.18,sidewalk]],slab)
  pavement([[[-11,-110.18],[-11,-112.41]],[[-8.19,-112],[-9.52,-113.41]],
    [[-6.45,-114],[-8.1,-114.98]],[[-5.37,-117],[-7.33,-117]],
    [[-4.96,-121,drop],[-7.32,-121]]])
  pavement([[[6.27,-110.18],[6.27,-112.43]],[[3.37,-112],[4.81,-113.39]],
    [[1.8,-114],[3.57,-114.92]],[[.68,-117],[2.76,-117]],
    [[.24,-121,drop],[2.76,-121]]])
  islands(strip)
  streetFurniture(b,ground,shades,obstacle)
}

// Two separate refuge noses. Keep the 2.7 m central passage at road
// height, including the bars between the two ends. No coincident paint.
function islands(strip){
  for(const [tip,base] of [[-26.53,-23.12],[-15.33,-20.39]]){
    const sign=Math.sign(base-tip)
    const rows=[[tip,.14],[tip+sign*.19,.53],[tip+sign*.52,.75],
      [base-sign*.32,.79],[base-sign*.1,.66],[base,.48]]
    strip(rows.map(([u,r])=>cutU([u,-106.27-r,-106.27+r,.179])),island,15)
  }
}

function streetFurniture(b,ground,shades,obstacle){
  // The shadows locate the lamp bases, not the heads. KartaView
  // 2855622/115,122,139,146 show the short black columns. 41,43 and 376
  // resolve the taller curved arms, crossing signs and yellow island tips.
  // Tube diameters, pole heights and the smaller details are estimates.
  const steel=0x818480,black=0x343537
  function fixture(u,v,draw,c=S,s=C){
    const [e,n]=townEN(u,v),base=ground.elevation(e,n)
    const bound=(w,d,h)=>{
      obstacle?.(e,n,w,d,base+h,-c,s)
      shades?.project?.(e,n,Math.min(w,.16),Math.min(d,.16),streetAngle,h)
    }
    b.frame([-e,n],c,s,()=>draw(base,bound))
  }
  function shortLamp(y,bound){
    b.tube(0,y-.12,0,.091,.082,.38,0x787876)
    b.tube(0,y+.235,0,.059,.046,3.19,black)
    b.tube(0,y+3.41,0,.039,.032,2.33,black)
    b.tube(0,y+3.39,0,.052,.046,.083,0x46474a)
    b.slab(.232,y+5.703,0,.513,.076,.212,0x858688)
    b.slab(.234,y+5.766,0,.444,.038,.156,0xb9b7ad)
    b.slab(.24,y+5.68,0,.452,.035,.186,0x35373a)
    const glass=(x,z)=>[x,y+5.673,z]
    b.quad(glass(.119,-.075),glass(.456,-.075),glass(.456,.075),glass(.119,.075),0xe7e4d9,1,1,1,1.148)
    bound(1,.197,5.81)
  }
  for(const [u,v,c,s] of [[5.26,7.63,-S,-C],[4.71,38.38,C,-S],
    [4.13,-13.51,C,-S],[4.13,-37.37,C,-S],[4.13,-63.41,C,-S],
    [4.13,-89.42,C,-S],[12.88,-6.37,S,C],[55.81,-6.38,S,C]]){
    fixture(u,v,shortLamp,c,s)
    shades?.light?.(...townEN(u-.27*c*C+.27*s*S,v+.27*c*S+.27*s*C),4.16,.48)
  }
  for(const [u,v] of [[-198.1,-110.85],[-157.6,-110.57],[-117.2,-110.76],
    [-76.1,-111.08],[-17.64,-112.49],[9.64,-112.47],[49.07,-112.49]]){
    fixture(u,v,(y,bound)=>lamp(b,y,bound))
    shades?.light?.(...townEN(u,v+2.18),5.3,.53)
  }
  for(const [u,face] of [[-25.59,-1],[-16.31,1]]){
    fixture(u,-106.27,(y,bound)=>{
      b.tube(0,y+.15,0,.035,.028,.898,steel,8)
      b.tube(0,y+.174,0,.056,.049,.064,0x57504a,8)
      blueArrow(b,face,y+.861)
      bound(.51,.16,1.11)
    })
  }
  for(const [u,v,face,c,s] of [[-23.69,-110.61,-1,S,C],[-19.86,-101.38,1,S,C],
    [1.76,-96.78,-1,C,-S],[-5.74,-92.77,1,C,-S]]){
    fixture(u,v,(y,bound)=>{
      b.tube(0,y-.12,0,.034,.027,2.81,steel)
      b.slab(0,y+2.19,0,.603,.603,.041,0xbabcb9)
      const p=(a,h,t=0)=>[a*face,y+2.49+h,face*(.022+t)]
      const panel=(r,t,color)=>b.quad(p(-r,-r,t),p(r,-r,t),p(r,r,t),p(-r,r,t),color)
      panel(.288,0,0xeeeeeb)
      panel(.263,.003,0x23579e)
      b.tri(p(-.249,-.183,.007),p(.249,-.183,.007),p(0,.243,.007),0xf2d235)
      const stroke=(x,h,u,v,w)=>{
        const L=2*Math.hypot(x-u,h-v),a=w*(h-v)/L,z=w*(u-x)/L
        b.quad(p(x-a,h-z,.01),p(x+a,h+z,.01),p(u+a,v+z,.01),p(u-a,v-z,.01),0x222421)
      }
      for(const x of [-.15,-.05,.05,.15])stroke(x-.021,-.164,x+.021,-.164,.023)
      stroke(-.014,.11,-.014,.092,.042)
      stroke(-.011,.072,.017,-.031,.038)
      stroke(-.011,.046,-.091,-.012,.019)
      stroke(.001,.041,.075,-.026,.019)
      stroke(.015,-.026,-.063,-.132,.024)
      stroke(.017,-.026,.089,-.132,.024)
      bound(.61,.13,2.8)
    },c,s)
  }
  // Street-name blade at the west mouth of Sæból (2855622/43).
  fixture(-9.28,-98.56,(y,bound)=>{
    b.tube(0,y-.09,0,.034,.031,2.84,0x565a5a)
    b.slab(0,y+2.45,0,.956,.245,.061,0x828686)
    const point=(x,z,t)=>[x,y+2.572+z,t]
    for(const face of [-1,1]){
      const at=(x,z,t=.042)=>point(x*face,z,t*face)
      b.quad(at(-.461,-.11,.034),at(.461,-.11,.034),at(.461,.11,.034),at(-.461,.11,.034),0xf2f0e6)
      const strokes=[
        [[4,6],[1,6],[0,5],[1,3.5],[3,3],[4,1],[3,0],[0,0]],
        [[5,4],[7,4],[8,3],[8,0]],[[8,2.6],[5.8,2.4],[5,1],[6,0],[8,.4]],
        [[8,2],[11,2],[11,3.1],[10,4],[9,4],[8,3],[8,1],[9,0],[11,0]],
        [[12.5,6],[12.5,0],[14.6,0],[15.6,1],[15.6,3],[14.6,4],[12.5,3.7]],
        [[17.5,1],[17.5,3],[18.4,4],[20,4],[21,3],[21,1],[20,0],[18.4,0],[17.5,1]],
        [[19,5],[20.2,6.4]],[[22.5,6],[22.5,0]]
      ]
      for(const path of strokes)for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],[X,Z]=path[i],L=Math.hypot(X-x,Z-z)
        const dx=.38*(Z-z)/L,dz=.38*(x-X)/L
        const pos=(a,h)=>at((a-11.25)*.023,(h-3.15)*.023)
        b.quad(pos(x-dx,z-dz),pos(x+dx,z+dz),pos(X+dx,Z+dz),pos(X-dx,Z-dz),0x242829)
      }
    }
    bound(.97,.12,2.76)
  })
}

// The settlement fragment supplies the same lighting and aggregate sample
// as the rest of route 54. Keep markings in street metres across adjacent
// panels. A camera move or a change of terrain grid must not reset them.
export const saebolSurface=`
  vec2 street=mat2(.9427546655,-.3334870921,.3334870921,.9427546655)*vec2(-p.x-2146.,p.z+78.);
  float u=street.x,v=street.y;
  float rim=min(style.x,1.-style.x)*style.y;
  float aggregate=farmSample(street*.673,.0);
  float dust=noise(street*1.14),chip=noise(street*14.);
  float close=1.-smoothstep(12.,108.,dist);
  float aa=max(.007,.5*length(fwidth(street)));
  float fresnel=pow(1.-clamp(abs(dot(n,ray)),.0,1.),3.);
  if(abs(style.z-1.148)<.0004){
    sparkle=.82*lightMix.z+.37*lightMix.y;
  }else if(style.z<1.15){
    if(abs(style.z-1.145)<.00038){
      // The old gravel cut between the cul-de-sacs, with turf creep.
      float verge=1.-smoothstep(.02,.33,rim+.14*(dust-.5)+.075*(chip-.5));
      float dark=farmSample(street*1.33,.0);
      c=mix(c,c*vec3(.59,.71,.43),verge*.68);
      c*=.21+1.23*aggregate+.96*dark+.29*chip+.17*dust;
      if(v> -3.&&u< -67.){
        // The 2025 image resolves a grey compacted patch, a paler
        // western turnout and turf breaking into the north edge.
        float fine=1.-smoothstep(.018,.114,aa);
        float grains=noise(street*36.7);
        float loose=.51*dust+.29*chip+.20*grains;
        float west=1.-smoothstep(-86.,-83.,u+.51*(dust-.5));
        vec3 stone=mix(c,vec3(dot(c,vec3(.24,.63,.13))),.78-.53*west);
        stone*=vec3(.84,.82,.81)+west*vec3(.33,.27,.21);
        stone*=.78+.44*loose+fine*(.36*(grains-.5)+.53*(dark-.31));
        vec2 mark=street-vec2(-81.36,4.13);
        mark.x+=mark.y*.47;
        float d=length(mark*vec2(.487,.522))+.34*(loose-.5)+.13*(dark-.29);
        float stain=1.-smoothstep(.83,1.15,d);
        stone*=mix(vec3(1.),vec3(.55,.45,.36),stain);
        stone*=1.-.21*(1.-smoothstep(1.,1.76,d));
        float outside=min(u+92.56,(1.-style.x)*style.y);
        float ragged=noise(street*4.37);
        float bite=.45+.66*(dust-.5)+.56*(ragged-.5)+.44*(chip-.5)+.78*(grains-.5);
        float shore=1.-smoothstep(-74.7,-71.,u);
        if(outside<shore*clamp(bite,.12,1.13))discard;
        float turf=1.-smoothstep(bite-.32,bite+1.18,outside);
        vec3 moss=pastureTint(vec3(.196,.201,.095)*(.3+.72*loose+1.1*dark));
        stone=mix(stone,moss,.74*turf);
        c=mix(c,stone,1.-smoothstep(-74.7,-67.,u));
      }
    }else{
      bool lip=abs(style.z-1.144)<.00038;
      bool refuge=style.z>1.1456;
      float across=abs(dFdx(style.x)*dFdy(u)-dFdy(style.x)*dFdx(u));
      float along=abs(dFdx(style.x)*dFdy(v)-dFdy(style.x)*dFdx(v));
      float joint=seam((across>along?u:v)*(lip?1.003:.541),lip?.013:.008);
      float wall=1.-smoothstep(.0,.042+aa,rim);
      c*=.492+.193*dust+.232*chip+.714*aggregate+.16*noise(street*.37);
      c*=.31+1.33*texture2D(streetMap,street/4.04,-.34).g;
      c*=1.-.43*joint-.21*wall-.12*(1.-smoothstep(.01,.19,rim));
      if(refuge){
        float stones=max(seam(u*3.1,.07),seam(v*3.1,.07));
        c*=1.-stones*.22;
        c=mix(c,vec3(.66,.476,.136),(1.-smoothstep(.09,.146+aa,rim))*.64);
      }
      shine=mist(reflect(ray,n))*(.004+.016*fresnel)*close;
    }
  }else{
    bool highway=style.z>1.335;
    float broad=noise(street*.313);
    float blot=noise(street*.089);
    float edge=1.-smoothstep(.0,.26+aa,rim+.033*(dust-.5));
    // Do not darken an imaginary gutter across a side street.
    if(abs(u)<11.&&v> -5.1&&v<8.2||v< -101.8&&v> -110.7)edge=0.;
    float axis=-1.,paint=0.;
    if(highway){
      // Western island paint belongs to the adjacent crossing mesh.
      float y=(style.x-.5)*style.y;
      float d=abs(y);
      float split=(1.-smoothstep(5.3,16.,abs(u+20.94)))*1.086;
      axis=abs(d-(1.87+split));
      float stripe=1.-smoothstep(.035,.06+aa,abs(d-split));
      float dash=1.-smoothstep(1.43,1.5+aa,abs(mod(u+.4,6.)-3.));
      float cut=1.-smoothstep(1.19,1.29+aa,abs(u+21.75));
      float bars=1.-smoothstep(.144,.207+aa,abs(abs(d-2.63)-.91));
      stripe*=max(smoothstep(.0,.09,split),dash)*(1.-cut);
      paint=max(stripe*.62,bars*cut);
      paint*=smoothstep(1990.,1994.,-p.x)*(1.-smoothstep(74.,90.,u));
    }else if(style.z>1.305){
      bool south=style.z<1.315,west=style.z>1.325;
      float y=south?u+2.27:west?(style.x-.5)*style.y:v-.68;
      float station=south||west?v:u;
      float d=abs(y);
      axis=abs(d-2.16);
      float stripe=1.-smoothstep(.022,.056+aa,d);
      float dash=1.-smoothstep(1.19,1.29+aa,abs(mod(station+1.,7.8)-3.9));
      float end=south?smoothstep(-91.,-88.,v)*(1.-smoothstep(-12.,-5.,v)):
        west?smoothstep(-95.,-93.,v)*(1.-smoothstep(-2.,.0,v)):1.-smoothstep(80.,93.,u);
      paint=stripe*dash*end*(south?.18:west?.57:.29);
      if(!south&&!west){
        float parking=1.-smoothstep(.037,.061+aa,abs(v-4.75));
        parking*=1.-smoothstep(.324,.397+aa,abs(mod(u,1.84)-.92));
        paint=max(paint,.57*parking*end);
      }
      if(west||!south){
        float crossing=1.-smoothstep(1.09,1.19+aa,abs(station-(west?-96.3:69.98)));
        float bars=1.-smoothstep(.183,.248+aa,abs(mod(y,1.04)-.52));
        paint=max(paint,bars*crossing*smoothstep(.05,.37,rim)*.93);
      }else{
        float bar=1.-smoothstep(.121,.193+aa,abs(rim-.18));
        float worn=1.-smoothstep(.167,.236+aa,abs(mod(u+.115,1.017)-.5));
        float inner=worn*mix(.035,.41,chip*dust);
        paint=max(paint,max(bar,inner)*(1.-smoothstep(1.06,1.21+aa,abs(v+94.51))));
      }
    }
    float wheel=axis<.0?.0:1.-smoothstep(.07,.42,abs(axis-.78)+.13*(blot-.5));
    // Cast-iron utility covers near the two mouths of the short alleys.
    // Metal, rings, tar patch and backing are on the same paved triangle.
    vec2 lid=street-(u<30.?vec2(2.11,5.94):vec2(57.92,5.87));
    float radius=length(lid);
    if(radius<.68){
      float iron=1.-smoothstep(.301,.324+aa,radius);
      float ring=1.-smoothstep(.006,.019+aa,abs(radius-.265));
      float slots=seam((lid.x+lid.y)*19.,.144)*seam((lid.x-lid.y)*19.,.144);
      float tar=1.-smoothstep(.367,.57,radius+.059*dust+.043*chip);
      c*=1.-.33*tar;
      c=mix(c,vec3(.099,.087,.074)*(1.-.53*ring-.46*slots),iron);
    }
    c*=.437+.147*blot+.164*broad+.19*dust+mix(.067,.172,close)*chip+.63*aggregate;
    c*=1.-.19*edge-.087*wheel;
    c*=mix(1.,.88*bitumen(street,close),smoothstep(1997.,2020.,-p.x));
    if(highway&&p.x> -2020.){
      vec3 outer=vec3(.07982,.07982,.08385)*(.64+.28*noise(p.xz*3.3)+
        .11*noise(p.xz*12.)+.54*farmSample(p.xz*.71,.0));
      c=mix(outer,c,smoothstep(1997.,2020.,-p.x));
    }
    c=mix(c,vec3(.656,.649,.594),paint*clamp(.57+.56*chip+.34*dust-.31*broad,.27,1.)/(1.+.012*dist));
    shine=mist(reflect(ray,n))*(.006+.043*fresnel)*(.67+.38*broad)*close;
  }
`
