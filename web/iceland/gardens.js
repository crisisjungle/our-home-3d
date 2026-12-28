import * as T from 'three'
import {finishCabins} from './farmstead.js'
import {cottageGravel} from './cottage-gravel.js'
import {sideDeck,gateX,rearLip,bathLength,bathDepth,porchApproach} from './site-cottages.js'
import {pastureFringe} from './pasture-bands.js'
import {shared} from './light.js'
import {wireSpans} from './wire.js'
import {thatch} from './thatch.js'
import {yardLight,sandFrame,swingFrame,bridgeFrame,yardPoint,yardLocal,drainBed,drainEdge} from './yard.js'
import {hummock,meadow} from './sward.js'
import {random} from '../outside-art.js'

// Rope and wire follow a sagging line. Two thin crossed strips keep the line
// readable from above and from the bridge at eye level.
export function cord(b,A,B,r,col,sag=0){
  const dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz)
  const u=len>0?dz/len*r:r,v=len>0?-dx/len*r:0
  let [x,y,z]=A
  const count=sag?4:1
  for(let j=1;j<=count;j++){
    const t=j/count
    const X=A[0]+dx*t,Y=A[1]+(B[1]-A[1])*t-4*sag*t*(1-t),Z=A[2]+dz*t
    b.quad([x-u,y,z-v],[x+u,y,z+v],[X+u,Y,Z+v],[X-u,Y,Z-v],col)
    if(len>.002)b.quad([x,y-r,z],[x,y+r,z],[X,Y+r,Z],[X,Y-r,Z],col,.82)
    else b.quad([x,y,z-r],[x,y,z+r],[X,Y,Z+r],[X,Y,Z-r],col,.8)
    x=X;y=Y;z=Z
  }
}

// Along the uphill edge, low woody clumps share a windswept side. A small
// fan of off-axis leaf sprays joins each clump to the one growing beside it.
// Use the porous shoot material here too. The town's tree batch is separate.
function spray(b,x,y,z,h,r,c,s,side,reach,top,color,shade,extent){
  const w=r*side
  const X=x+c*reach,Z=z+s*reach,m=x+.51*c*reach,n=z+.51*s*reach
  const foot=[x,y,z,0,.033],tip=[X,top,Z,0,.91]
  const a=[m-w*s,y+h*.61,n+w*c,-.621,.431]
  const f=[m+w*s,y+h*.47,n-w*c,.582,.512]
  const g=[m-w*c*.27,y+h*.89,n-w*s*.27,.051,.541]
  const flat=reach>w*1.673
  // The longest branches finish in thin, lighter shoots. Their
  // broken top line is visible from the footpath below the fence.
  const tips=[tip,a,f,g]
  if(reach>r*.82&&h>.23){
    const bud=.5+.5*Math.sin(6.7*x-13.1*z+5.9*y+2.9*s)
    const tone=bud>.67?0x7b793c:bud>.28?0x5a6330:0x475527
    // Start the shorter fork on the shaded side of the main branch.
    for(const turn of [1,-1]){
      const u=turn>0?bud:1-bud
      const d=.41+.27*u
      const point=(t,v,lift,edge,light)=>{
        const k=v*w*turn
        return [x+c*t*reach-s*k,Math.min(extent.limit,y+lift*h),
          z+s*t*reach+c*k,edge,light]
      }
      const root=point(d-.13,.08,d*.78,0,.121)
      const left=point(d,.41,d*.69+.244,-.534,.413)
      const right=point(d+.06,.04,d*.83+.211,.471,.524)
      const end=point(d+.136,.273+.46*u,d+.31+.17*u,0,.931)
      tips.push(left,right,end)
      b.facet([root,left,end],tone,shade*(.77+.351*u),5.25)
      b.facet([root,end,right],tone,shade*(.63+.181*u),5.25)
    }
  }
  // The low shoots can reach much farther sideways than the trunk.
  // Include the bent tips and their maximum wind excursion.
  for(const [X,,Z] of tips){
    extent.w=Math.max(extent.w,2*Math.abs(X-x)+.094)
    extent.d=Math.max(extent.d,2*Math.abs(Z-z))
  }
  b.facet(flat?[a,tip,foot]:[a,tip,g,foot],color,shade,5.25)
  b.facet(flat?[f,foot,tip]:[f,foot,g,tip],color,shade*.86,5.25)
}

const needles=[0x31412a,0x3e4a2a,0x3a4429,0x454f30,0x384533]
export function tree(b,e,n,y,h,shades,rnd,ground){
  const r=h*(.221+rnd()*.179)
  const tint=needles[Math.floor(rnd()*needles.length)]
  const x=-e,z=n
  // Compact canopy core plus small, irregular silhouettes on the outside.
  const spread=ground?1.361+.518*hummock(e*.079,n*.107):1
  const low=ground?.823+.297*hummock(e*.124,n*.189):1
  const extent=ground?{w:h*.51,d:h*.51,limit:y+h*1.036}:null
  if(ground)b.tube(x,y-.143,z,.049,0,h*low*.756,0x47332a,4)
  else b.pebble(x,y+h*.51,z,r*.58,h*.319,r*.515,tint)
  const count=9
  for(let j=0;j<count;j++){
    const a=j*2.4013+.51*rnd(),c=Math.cos(a),s=Math.sin(a)
    const f=(j+rnd())/count,d=r*(1-f*.71)
    const base=y+h*(f*.73-.065),top=base+h*(.394+rnd()*.195)*(1-f*.32)
    const R=r*(1.01+rnd()*.76)*(1-f*.39)
    const col=needles[Math.floor(rnd()*needles.length)],light=.71+.53*rnd()
    if(ground){
      const radius=d*spread*(1.36+.579*(R/r))
      const bank=ground.elevation(e-c*radius,n+s*radius)-y
      const root=y-.08+Math.max(0,base-y)*low*.69
      const slope=T.MathUtils.clamp(.83*bank,-.21*h,.211*h)
      const t=Math.min(y+1.038*h,y+low*(top-y)+slope)
      spray(b,x,root,z,t-root,R,c,s,.819*spread,radius,t,
        j%3?col:tint,light*(.49+.662*f),extent)
    }else{
      const xx=x+c*d*.73,zz=z+s*d*.73
      const X=xx-c*d*.69,Z=zz-s*d*.69
      b.quad([xx+s*R,base,zz-c*R],[xx-s*R,base,zz+c*R],
        [X-s*R*.73,top,Z+c*R*.73],[X+s*R*.73,top,Z-c*R*.73],col,light,1,1,5)
    }
  }
  shades.tree(e,n,r*(ground?1.421*spread:.92),h*low)
  return extent
}

// Along the near row each bough tapers from the trunk through a broken
// whorl to an irregular tip. Shared 3D edges stay together in the wind.
// The pattern coordinates set the width and flex at each shoot tip.
function windbreak(b,e,n,y,nominal,shades,rnd){
  const x=-e,z=n
  // The two municipal views and the oblique pass show a clear verge
  // beside the barn and a taller, closely interlocked central stand.
  // Keep the seeded stem positions and branch counts independent of age.
  const edge=T.MathUtils.smoothstep(e,-137.5,-132.4)
  const high=T.MathUtils.smoothstep(e,-106,-99)*(1-T.MathUtils.smoothstep(e,-94,-85))
  const low=T.MathUtils.smoothstep(e,-91,-77)
  const mass=hummock(.139*e,.079*n)
  // Both obliques show an irregular skirt below the middle of the
  // windbreak. Keep every surveyed root and the same wind clearance.
  const swell=(centre,width)=>Math.max(0,1-((e-centre)/width)**2)**2
  const apron=edge*(1-T.MathUtils.smoothstep(e,-78,-67))
  const flank=apron*(.489+.451*swell(-113,12)+.489*swell(-87,12))
  const split=.17*swell(-125,4.3)+.115*swell(-118,1.8)+.279*swell(-69,4.6)
  const h=nominal*(.37+.734*edge+.088*high-.169*low+.076*mass)
  // Bound the actual bent whorls, including the maximum east-west
  // wind excursion in the vertex shader. Keep the old trunk envelope.
  const extent={w:nominal*.51,d:nominal*.51,top:y+Math.max(nominal,h)*1.06}
  function include([X,Y,Z]){
    extent.w=Math.max(extent.w,2*Math.abs(X-x)+.094)
    extent.d=Math.max(extent.d,2*Math.abs(Z-z))
    extent.top=Math.max(extent.top,Y)
  }
  const patch=hummock(e*.123,n*.151),gust=hummock(e*.286,n*.246)
  const r=h*(.253+.156*rnd())*(1+.22*patch)
  const bark=0x45372d,tint=needles[Math.floor(rnd()*needles.length)]
  b.tube(x,y-.24,z,h*.023,h*.007,h*.783,bark,6)
  function crown(a,f,reach,size,top,lit,color,core,twig){
    top=Math.min(1.049,top)
    const X=Math.cos(a),Z=Math.sin(a)
    const ring=[],count=core?7:5
    const lean=h*(.029+.091*gust+.039*mass)
    const root=[x,y+f*h,z,0,.027]
    const tip=[x+lean*top*top+X*reach,y+top*h,z+Z*reach,0,.986]
    include(tip)
    for(let j=0;j<count;j++){
      const t=(j+.327*rnd())*6.283/count
      const u=size*Math.cos(t)*(.7+.51*rnd())
      const v=size*Math.sin(t)*(.84+.42*rnd())
      const d=reach*(.44+.22*rnd())
      const Y=.483*(top-f)*h
      const dy=core?(.11*rnd()-.046)*h:v*.8
      ring.push([x+d*X-u*Z-(core?1:.39)*v*X,y+f*h+Y+dy,z+d*Z+u*X-(core?1:.39)*v*Z,
        core?.36:.82+.158*rnd(),.326+.301*rnd()])
    }
    for(const A of ring)include(A)
    if(!core){
      // Stretch the downslope whorl into the opening between stems.
      // The tip and all ring points stay in the original envelope.
      const lower=1-T.MathUtils.smoothstep(f,.27,.87)
      const overhang=flank*lower*T.MathUtils.clamp(.34-.68*Z,0,1)
      const spread=extent.d*.5
      for(const A of ring){
        const t=(z-A[2])/spread
        A[2]-=overhang*.494*spread*(1-t*t)
        A[1]-=(A[1]-y)*(.22*overhang+.69*split)
      }
      tip[2]-=.396*overhang*spread*(1-((z-tip[2])/spread)**2)
      tip[1]-=(tip[1]-y)*(.131*overhang+.78*split)
    }
    for(let j=0;j<count;j++){
      const A=ring[j],B=ring[(j+1)%count]
      A[3]=-Math.abs(A[3]);B[3]=Math.abs(B[3])
      b.facet([root,A,B],color,lit*.69,5.31)
      b.facet([tip,B,A],color,lit,5.31)
    }
    if(twig){
      // The woody centre ends inside the bent whorl.
      const end=tip.slice(0,3).map(t=>t*.32)
      for(const A of ring)for(let k=0;k<3;k++)end[k]+=.68*A[k]/count
      cord(b,root,end,.016,bark)
    }
  }
  crown(.722,.07,.123*rnd(),r*.688,1.018,.641,tint,true)
  const branches=27+Math.floor(nominal*1.48)
  for(let j=0;j<branches;j++){
    const f=(j+rnd())/branches,a=j*2.39996+.49*rnd()
    const u=f*f
    const rise=.32+.68*T.MathUtils.smoothstep(f,.58,.94)
    const reach=r*(.99+.574*rnd())*(1-.591*u+.23*patch*f)
    const height=.029+.779*f*(.919+.063*gust-.085*patch)
    const size=r*(.306+.369*rnd())*(1-.36*u)
    const color=rnd()<.53?tint:needles[Math.floor(rnd()*needles.length)]
    const lit=(.55+.63*rnd())*(.69+.527*f)
    const boost=.093*rise*(1+.39*gust)
    crown(a,height,reach,size,height+.073+.157*rnd()+boost,lit,color,false,j%3===1)
  }
  shades.tree(e,n,r*1.58,h)
  if(flank>.15)shades.ambient(e,n-r*(1.032+1.613*flank),2.54*r,r*(1.03+1.21*flank),.216,.801,2.296)
  return extent
}

const stone=[0x453b33,0x4b473e,0x625445,0x605850,0x5c5043,0x5d5148,0x726554]
// Four shallow courses of broken stone. Adjacent stones overlap under
// their bevel, and the first course extends into the actual ground.
function stoneWall(b,ground,shades,e,n,dx,dz){
  const rnd=random(4953363),len=Math.hypot(dx,dz),c=dx/len,s=dz/len
  const base=(u,v)=>ground.elevation(e+c*u+s*v,n+s*u-c*v)
  const seam=(u,row)=>base(u,0)+row*.153+.061*hummock(u*1.73,.813*row)
    +.037*hummock(u*.627,row+.23)
  for(let row=0;row<4;row++)for(let start=0;start<len;){
    const end=Math.min(len,start+.128+.414*rnd())
    const stop=end>len-.13?len:end
    const p=(start+stop)*.5,k=.626*(stop-start)
    const throat=.184+.144*rnd()-.013*row
    const toe=(rnd()-.5)*.101,bottom=seam(p,row)-.06,top=seam(p,row+1)+.017
    const angle=.1+.72*rnd(),tilt=(rnd()-.5)*.373
    const point=(u,v,y,r)=>[-e-c*u-s*v,y,n+s*u-c*v,-c*r[0]-s*r[1],s*r[0]-c*r[1]]
    const rings=[]
    for(let i=0;i<6;i++){
      const a=angle+(i+.194*rnd())*Math.PI/3
      const x=Math.cos(a),z=Math.sin(a)
      const u=x*k*(.933+.28*rnd()),v=z*throat*(.92+.298*rnd())
      const q=p+u,w=toe+v
      const h=base(q,w),foot=row?bottom+.023*rnd():h-.071
      const side=bottom+(top-bottom)*(.411+.324*rnd())
      const cap=top+tilt*u+.079*(rnd()-.5)
      const m=.48+.387*rnd()
      rings.push([
        point(q-.061*u,w-.053*v,foot,[1.11*x,1.11*z]),
        point(q,w,side,[.821*x,.821*z]),
        point(p+m*u,toe+m*v,cap,[.374*x,.374*z])
      ])
    }
    const rock=rnd()
    const col=rock<.22?0x846e58:rock<.41?0x745849:stone[Math.floor(rock*stone.length)]
    const head=point(p-.097*k,toe,top+.033,[0,0])
    const foot=point(p,toe,row?bottom:base(p,toe)-.061,[0,0])
    for(let i=0;i<6;i++){
      const [a,belt,cap]=rings[i],[d,edge,tip]=rings[(i+1)%6]
      const lit=.868+.72*rnd()
      b.facet([a,d,edge,belt],col,lit*.913,3.12)
      b.facet([belt,edge,tip,cap],col,lit*1.37,3.12)
      b.facet([cap,tip,head],col,lit*1.29,3.12)
      b.facet([d,a,foot],col,.36,3.12)
    }
    if(!row)shades.ambient(e+c*p,n+s*p,.392,.566,Math.atan2(s,c),.91,.684)
    start=stop
  }
}
// White posts along the uphill edge of the pasture at Hálsaból.
// Relative to the windbreak, not the driveway. The two owner angles
// cover its west end. The July 2024 slope photo constrains the turn,
// apparent heights and spacing. Stop where the rows may overlap.
const hillPosts=[
  [-80,686,.96],[-78,687.3,1.07],[-74.4,689.7,.96],[-71.1,691.4,.94],
  [-67.3,693.3,.99],[-63.4,694,1.01],[-61.1,694.1,.88],[-59.5,694.2,.95],
  [-56,693.7,.94],[-53,693.2,1.04],[-49.1,692.1,.96],[-47.8,691.9,.91],
  [-44.4,691,.96],[-40.8,690.1,.89],[-37.1,688.7,.93],
  [-33.7,687.7,.91],[-30.1,688.2,.86],[-27.4,688.6,.89],[-23.9,689.2,1.02],
  [-20.3,689.8,.97],[-17,691.4,.91],[-14.4,692.8,.92],[-12.1,694,.94],
  [-8.3,695.9,.98],[-4.8,697.4,1.04],[-1.5,698.7,.97],[1.3,699.9,.95],
  [4.9,701.4,.98],[8.8,703.1,.85],[12,704.4,.92],[13.6,705,1.08],
  [16.3,706,.97],[20,707.4,.86],[23.2,708.6,.89],[26.2,709.7,.9],
  [26.7,709.9,.93],[30.2,711.3,.99],[33.7,712.7,.94],[38.3,714.6,.89],
  [42.2,716.2,1.05],[44.6,717.1,.83],[46.2,717.7,.88],[50.2,719.3,.95],
  [52.6,720.2,1.13],[54.5,720.9,.96],[57.1,721.9,1.1],[58.9,722.6,1.04],
  [61,723.5,1.11],[62.4,724,1.01],[64.3,724.7,1.14],[66.7,725.4,1.04],[67.6,725.8,1.07],
  [71.1,725.2,1.14],[74.3,725.7,1.05],[76.8,726.9,.94],[79.4,728.3,.97],
  [81,729.6,.94],[83.1,731.6,1.12]
]

// Sawn, tapered posts, with the strands clipped to the outer face.
// The wood is a few centimetres off plumb and slopes at the cut.
function fence(b,floor,wires,shades,e,n,E,N){
  const dx=e-E,dz=N-n,len=Math.hypot(dx,dz),count=Math.ceil(len/4.3)
  const c=dx/len,s=dz/len
  fenceLine(b,floor,wires,shades,Array.from({length:count+1},(_,j)=>
    [e-dx*j/count,n+dz*j/count,1.052,c,s]))
}

function fenceLine(b,floor,wires,shades,line,obstacle){
  let prev
  for(let j=0;j<line.length;j++){
    const [e,z,rise]=line[j],x=-e,y=floor(e,z)
    const left=line[Math.max(j-1,0)],right=line[Math.min(j+1,line.length-1)]
    const dx=left[0]-right[0],dz=right[1]-left[1],len=Math.hypot(dx,dz)
    const c=line[j][3]??dx/len,s=line[j][4]??dz/len
    const heights=[.41,.704,.933].map(h=>h*(rise/1.052))
    const phase=3.741*x+9.133*z
    const shift=.047*Math.sin(phase)
    const lift=.031*Math.cos(phase*.916)
    const cap=rise+lift
    const pale=line===hillPosts
    const tint=pale?0xf0e4c5:0x9d896d
    const clips=heights.map(h=>{
      const u=shift*h,v=.051
      return [x+c*u-s*v,y+h+.53*lift,z+s*u+c*v]
    })
    b.frame([x,z],c,s,()=>{
      const pt=(i,high)=>{
        const a=(i+.5)*Math.PI*.25
        const r=high?.047:.057,v=Math.sin(a)*r
        const h=high?cap-.117*v:-.158
        return [r*Math.cos(a)+shift*h,y+h,v,h+5.61*shift,.039*i+5.77*lift]
      }
      for(let i=0;i<8;i++){
        const light=(pale?1.04+.07*Math.cos(phase):.73)+.21*Math.sin(i+1)
        b.facet([pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1)],tint,light,.226)
      }
      b.facet(Array.from({length:8},(_,i)=>pt(i,1)),pale?0xd2be98:0xc0a17c,.921,.23)
      for(const h of heights)b.slab(shift*h,y+h+.53*lift-.021,.052,.012,.042,.017,0x4e4841)
    })
    if(prev)for(let i=0;i<3;i++)wires.add(prev[i],clips[i],.0059,0x49473e,.043)
    if(obstacle){
      obstacle(e,z,.244,.244,y+cap+.009)
      if(prev){
        // Collision follows the upper wire in short runs on the slope.
        const [X,Y,Z]=prev[2],a=clips[2]
        const u=X-a[0],v=a[2]-Z,d=Math.hypot(u,v),count=Math.ceil(d/1.42)
        for(let i=0;i<count;i++){
          const t=(i+.5)/count
          const top=Y+(a[1]-Y)*t+.5*Math.abs(a[1]-Y)/count
          obstacle(-X+u*t,Z+v*t,d/count,.049,top+.01,u/d,v/d)
        }
      }
    }
    shades.ambient(-x,z,.133,.156,0,.741,.29)
    prev=clips
  }
}
function crossing(b,bed,shades,obstacle){
  // Set each abutment just above the high side of the bank. Continuous
  // curved stringers carry the individual boards across the open drain.
  const [e,n,c,s]=bridgeFrame,angle=Math.atan2(-s,c)
  const point=(x,z)=>yardPoint(bridgeFrame,x,z)
  const foot=(x,z)=>bed.elevation(...point(x,z))
  const half=1.302,width=.531
  const [start,end]=[-1,1].map(k=>Math.max(foot(-width,k*half),foot(width,k*half))+.085)
  const cap=t=>start+(end-start)*(.5+.5*t)+(.453+.081*t)*Math.cos(Math.PI*.5*t)
  let high=0
  b.frame([-e,n],c,s,()=>{
    const ochre=[0x763c27,0x703c29,0x6e3725,0x773f29,0x7b412e]
    const count=19
    for(let i=0;i<count;i++){
      const t=i*2/count-1,r=t+1.926/count,u=t+2/count
      const z=t*half,Z=r*half,y=cap(t),Y=cap(r)
      const col=ochre[(i*3)%5],v=(22+i)*.16
      b.facet([[-width,y,z,0,v],[width,y,z,width*2,v],[width,Y,Z,width*2,v+.144],
        [-width,Y,Z,0,v+.144]],col,1.09,3.104)
      b.quad([-width,y-.058,z],[width,y-.058,z],[width,Y-.058,Z],[-width,Y-.058,Z],0x39221c)
      for(const k of [-1,1]){
        const x=k*width,A=k*.369,B=k*.476,h=k<0?y:Y,w=k<0?z:Z
        b.quad([-width,h,w],[width,h,w],[width,h-.058,w],[-width,h-.058,w],0x46261d)
        b.quad([x,y,z],[x,Y,Z],[x,Y-.058,Z],[x,y-.058,z],0x592a1c)
        for(const X of [A,B])b.quad([X,y-.057,z],[X,cap(u)-.057,u*half],
          [X,cap(u)-.173,u*half],[X,y-.173,z],0x4b271a)
        b.quad([A,y-.173,z],[B,y-.173,z],[B,cap(u)-.173,u*half],[A,cap(u)-.173,u*half],0x36251c)
        b.tube(k*.423,(y+Y)*.5-.007,(z+Z)*.5,.009,.008,.011,0x4c3a29,5)
      }
      high=Math.max(high,y,Y,(y+Y)*.5+.005)
    }
    for(const k of [-1,1]){
      const z=k*(half-.046),height=cap(k)
      const low=Math.min(foot(-width,z),foot(width,z))-.152
      b.slab(0,low,z,1.084,height-low-.051,.174,0x45382b)
      // Only the approach has above-deck timber posts in the photographs.
      if(k<0)for(const side of [-1,1]){
        const x=.574*side,base=foot(x,z)-.157
        b.slab(x,base,z,.083,height-base+.369,.084,0x958061)
        b.slab(x,height+.366,z,.086,.012,.087,0xa59371)
        high=Math.max(high,height+.378)
      }
      // Five weathered flags make up the downhill approach. The other
      // end of the bridge meets the gravel beside the slide directly.
      if(k<0)for(let j=0;j<2;j++)for(let i=0;i<3-j;i++){
        const X=.358*(i-1)+.119*j,Z=z-.279-.367*j-.018*Math.sin(i*5+j)
        const base=foot(X,Z),top=j?base+.051:Math.max(base+.04,height-.078)
        const a=.179*Math.cos(i+3*j),col=(i+j)%2?0x756d60:0x686458
        b.frame([X,Z],Math.cos(a),Math.sin(a),()=>{
          const corner=[[-.152,-.114],[-.117,-.15],[.131,-.152],[.151,-.128],
            [.151,.119],[.127,.151],[-.104,.152],[-.15,.13]]
          const at=(k,y,r)=>{
            const [x,z]=corner[k%8]
            return [r*x,y+.046*z+.026*x,r*z]
          }
          b.facet(corner.map(([x,z],k)=>[...at(k,top,.94),.5+3*x,.5+3*z]),col,1.09,.31)
          for(let j=0;j<8;j++){
            b.quad(at(j,top,.94),at(j+1,top,.94),at(j+1,top-.016,1),at(j,top-.016,1),col)
            b.quad(at(j,top-.016,1),at(j+1,top-.016,1),at(j+1,base-.137,1),at(j,base-.137,1),col,.63)
          }
        })
        shades.contact(...point(X,Z),.312,.31,angle-a,.698,.173)
      }
    }
  })
  shades.ambient(e,n,1.033,2.47,angle,.763,.56)
  obstacle(e,n,1.26,half*2,high,c,-s)
}

// A low drystone wall and shallow water-worn cuts. Each stone has an
// irregular basal plane and an offset top, wider and flatter than a ball.
export function fieldstone(b,rnd,x,y,z,a,h,d,col){
  const base=[],top=[]
  const spin=rnd()*3.14
  const count=6
  for(let j=0;j<count;j++){
    const t=spin+(j+rnd()*.36)*6.283/count
    const u=a*Math.cos(t)*(.894+.245*rnd()),v=d*Math.sin(t)*(.89+.29*rnd())
    const edge=.51+.51*rnd()
    base.push([x+u,y-h*(.36+.42*rnd()),z+v])
    top.push([x+u*edge+.16*a,y+h*(.32+.42*rnd()),z+v*edge])
  }
  const crown=[x-a*.21,y+h*.776,z+d*.16]
  for(let j=0;j<count;j++){
    const k=(j+1)%count
    b.quad(base[j],base[k],top[k],top[j],col,.56+.39*rnd())
    b.tri(top[j],top[k],crown,col,.83+.17*rnd())
  }
}

// A winding line of dark, broken stone in the shallow yard drain. Keep
// occasional gaps with low turf so it reads as a cut, not a masonry wall.
function swale(b,bed,shades,rnd){
  // Coarse split faces project above the cut. Anchor each foot to
  // its own bank height and retain the fieldstone draw sequence so
  // that the pebbles on the drive do not move with the drain.
  const rubble=[0x463e2f,0x383932,0x5f5039,0x514f42,0x484239,0x615439,0x695440]
  function rock(e,n,r,aspect){
    const y=bed.elevation(e,n)
    const h=r*(.682+.478*rnd())
    const col=rubble[Math.floor(rnd()*rubble.length)]
    const sink=.016*rnd(),a=r*aspect,d=r*(.68+.56*rnd())
    const spin=rnd()*Math.PI,rings=[]
    const top=y+h-sink
    for(let j=0;j<6;j++){
      const t=spin+(j+rnd()*.34)*Math.PI/3
      const u=Math.cos(t),v=Math.sin(t)
      const x=a*u*(.914+.298*rnd()),z=d*v*(.897+.316*rnd())
      const m=.524+.353*rnd()
      const belt=y+h*(.112+.291*rnd())-sink
      const crown=Math.max(belt+.069*h,top-h*(.158+.384*rnd())+.122*x)
      const foot=bed.elevation(e-x,n+z)-.045
      rings.push([
        [-e+x,Math.min(foot,belt-.033),n+z,1.15*u,1.15*v],
        [-e+x,belt,n+z,.846*u,.846*v],
        [-e+x*m+.103*a,crown,n+z*m,.391*u,.391*v]
      ])
    }
    const head=[-e-a*.13,top,n+d*.095,0,0]
    for(let j=0;j<6;j++){
      const [base,low,lid]=rings[j],[toe,high,tip]=rings[(j+1)%6]
      const side=.625+.559*rnd()
      b.facet([base,toe,high,low],col,side*.732,3.118)
      b.facet([low,high,tip,lid],col,side*1.02,3.118)
      b.facet([lid,tip,head],col,.861+.647*rnd(),3.118)
    }
    if(r>.078)shades.contact(e,n,1.28*r,1.21*r,.31,.86,.066+.64*r)
  }
  for(let i=0;i<411;i++){
    const z=-2.68+9.61*(i+rnd())/411,x=drainEdge(z)
    const spread=.177+.209*Math.abs(hummock(.82*x,.65*z))
    const offset=(rnd()-.5)*2*spread
    const r=(.047+.141*rnd()**3.1)*(1-.78*Math.abs(offset))
    if(rnd()<.119+.126*Math.sin(1.55*z))continue
    const [e,n]=yardPoint(bridgeFrame,x+offset,z)
    rock(e,n,r,.697+.579*rnd())
    if(i%8===0)shades.ambient(e,n,.223,.67,.253,.719,.365)
  }
  for(let j=0;j<264;j++){
    const t=(j+rnd())/264
    const x=1.31-7.62*t+.239*(rnd()-.5)
    const z=drainBed(x)+(.436+.176*Math.sin(10.13*t))*(rnd()-.5)
    const [e,n]=yardPoint(bridgeFrame,x,z)
    const r=(.046+.164*rnd()**2.673)*(Math.abs(x)<.61?.56:1)
    rock(e,n,r,.798+.537*rnd())
    if(j%9===0)shades.ambient(e,n,.52,.216,.253,.782,.347)
  }
}

function verge(b,ground,shades){
  const rnd=random(47500)
  const palette=[0x534d40,0x736149,0x403e37,0x807563,0x8c7960,0x908376]
  swale(b,ground,shades,rnd)
  for(let j=0;j<1931;j++){
    const [e,n]=yardPoint(swingFrame,-6+11*rnd(),-7.61+10*rnd()),d=shades.shoulder(e,n)
    if(d<.139||rnd()<.79*(d-.26))continue
    const y=ground.elevation(e,n),r=.014+.048*rnd()**3
    fieldstone(b,rnd,-e,y-.003,n,r,r*.626,r*1.31,palette[j%6])
    if(r>.032)shades.contact(e,n,1.31*r,1.4*r,.17,.76,.062)
  }
  for(let i=0;i<29800;i++){
    const e=i<19700?-109+42*rnd():-173+42*rnd()
    const n=i<19700?574+84*rnd():662+57*rnd()
    const coverage=shades.chips(e,n)
    if(!coverage||rnd()>coverage)continue
    const r=.019+.058*Math.pow(rnd(),3)
    const y=ground.elevation(e,n)
    b.pebble(-e,y-.005,n,r*1.36,r*.581,r*.82,palette[i%6])
  }
}

// In the reverse view of the play area a pale round swing hangs to the
// right of the tyre. Form a stitched cover and a short shackle at the top.
function buoy(b,Y,deck){
  const x=1.368,y=deck+.369,z=.006,teal=0x23675e
  cord(b,[x,Y+2.23,z],[x,y+.311,z],.018,teal)
  b.slab(x,Y+2.17,z,.079,.169,.149,0x225646)
  b.slab(x,y+.277,z,.071,.101,.069,darkSteel)
  for(let j=0;j<5;j++)b.tube(x,y+.343+j*.019,z,.027,.026,.015,j%2?0x377b70:0x1b534a,8)
  const point=(i,j)=>{
    const a=i*Math.PI/12,v=(j/15-.5)*Math.PI,r=Math.cos(v)*.267
    return [x+r*Math.cos(a),y+.296*Math.sin(v),z+r*Math.sin(a)]
  }
  for(let j=0;j<15;j++){
    const col=j<4?0xc47f4d:j>12?0xb6ad9a:0xe5ded1
    for(let k=0;k<24;k++){
      b.quad(point(k,j),point(k+1,j),point(k+1,j+1),point(k,j+1),col,.855+.014*j,1,1,.124)
    }
  }
}

const darkSteel=0x384039
function playFrame(b,x,y,k,foot){
  // Timber legs meet steel shoes. The two ends of the brace have different
  // elevations where the gravel falls toward the old stone drain.
  const top=y+2.221,z=k*.826,a=.058
  const corner=(i,j,h)=>[x+a*i,h?top:foot,h?k*.038+a*j:z+a*j]
  for(const side of [-1,1]){
    b.quad(corner(side,-1,0),corner(side,1,0),corner(side,1,1),corner(side,-1,1),0x856d4f)
    b.quad(corner(-1,side,0),corner(1,side,0),corner(1,side,1),corner(-1,side,1),0x9d8361)
  }
  b.slab(x,foot-.056,z,.137,.157,.156,darkSteel)
  b.slab(x,top-.102,k*.086,.156,.177,.091,0x315668)
  b.slab(x+.078,top-.027,k*.113,.018,.041,.041,0x8a8a81)
}

// The covered timber box sits beside the chute, clear of both the stone
// drain and the footbridge. Use the finished yard surface under its rim.
function sandpit(b,bed,shades,obstacle){
  const [e,n,c,s]=sandFrame
  const elevation=(x,z)=>bed.elevation(e-c*x+s*z,n+s*x+c*z)
  let top=-Infinity,bottom=Infinity
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    const y=elevation(i*.237,j*.216)
    top=Math.max(top,y);bottom=Math.min(bottom,y)
  }
  top+=.111
  b.frame([-e,n],c,s,()=>{
    // In the two opposite views the cover falls towards the drain.
    // Keep the original box, marker and clearance. Boards span its width
    // and the two halves have different rows of transverse battens.
    const low=bottom-.103,depth=1.217,center=-.058
    const plane=(x,z)=>top+.024-.054*x-.011*(z-center)
    const plank=(x,z,w,d,raise,thick,tint,row,flip=false)=>{
      const corner=[[-1,-1],[1,-1],[1,1],[-1,1]]
      const upper=corner.map(([a,b])=>{
        const X=x+a*w*.5,Z=z+b*d*.5
        return [X,plane(X,Z)+raise,Z,(flip?1+b:1+a)*(flip?d:w)*.5,
          row*.16+(flip?1+a:1+b)*(flip?w:d)*.5]
      })
      const lower=upper.map(([u,h,v])=>[u,thick?h-thick:low,v])
      b.facet(upper,tint,1.,3.104)
      b.quad(...lower,0x321c13)
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        const length=i%2?d:w,v=(i+18)*.16
        const point=(p,t,h)=>[p[0],p[1],p[2],t,v+h]
        b.facet([point(lower[i],0,0),point(lower[j],length,0),
          point(upper[j],length,.107),point(upper[i],0,.107)],tint,thick?.54:.461,3.104)
      }
    }
    plank(0,center,1.393,depth-.061,-.046,0,0x4a2c1c,0)
    for(const k of [-1,1]){
      plank(k*.715,center,.045,depth,-.021,0,0x7c422c,2,true)
      plank(0,center+k*(depth*.5-.019),1.382,.038,-.023,0,0x70402a,3)
    }
    const stain=[0x754828,0x6f3f26,0x6e4027,0x734630,0x683e25]
    for(let j=0;j<13;j++){
      const z=center+depth*(j-6)/13
      plank(0,z,1.461,depth/13-.008,0,.048,stain[(j*3)%5],j+1)
    }
    for(const k of [-1,1]){
      const row=k<0?[-.538,-.311,-.041,.473]:[-.307,.013,.239,.476]
      for(const [j,x] of row.entries()){
        const pale=j===2
        const z=center+.249*k
        plank(x,z,.041,.487,.017,.018,pale?0xbe8963:0x935839,14+j,true)
        for(const u of [-.154,.166]){
          const Z=z+u
          b.tube(x,plane(x,Z)+.015,Z,.006,.006,.004,0x38281d,5)
        }
      }
    }
    const v=elevation(-1.191,.647)
    b.tube(-1.191,v-.044,.647,.112,.081,.094,0xd65c22,12)
  })
  shades.ambient(e,n,1.47,1.37,Math.atan2(-s,c),.874,.38)
  obstacle(e,n,1.49,1.34,top+.084,c,-s)
  // The red marker is on the far lip, beyond the lid. The sightline
  // from the reverse side just clears it to the left of the swing.
  const [postE,postN]=yardPoint(sandFrame,-.285,2.554),Y=bed.elevation(postE,postN)
  b.slab(-postE,Y-.137,postN,.119,.943,.115,0x9f9781)
  b.slab(-postE,Y+.806,postN,.122,.032,.12,0xa64631)
  shades.ambient(postE,postN,.24,.26,.0,.81,.214)
  obstacle(postE,postN,.146,.14,Y+.842)
}

// The open triangular end looks down the slide. Its ridge is perpendicular
// to the swing beam, which terminates against the side rail of the tower.
function canopy(b,Y,timber){
  const peak=Y+2.894,lip=Y+2.418,span=.829,depth=.882
  for(const k of [-1,1]){
    const x=span*k
    b.quad([x,lip,-depth],[x,lip,depth],[0,peak,depth],[0,peak,-depth],
      0x176abe,1.18,2*depth,.956,3.4)
    b.quad([x,lip-.019,-depth],[x,lip-.019,depth],[0,peak-.019,depth],[0,peak-.019,-depth],
      0x7c643d,.824,2*depth,.956,3.1)
    b.slab(x,lip-.037,0,.026,.043,2*depth,0x184779)
    b.slab(k*.664,Y+2.312,0,.092,.138,1.662,timber)
    b.slab(0,Y+2.306,k*.646,1.384,.109,.077,0xa38656)
    for(const side of [-1,1]){
      const a=side*.713,d=side*.814
      for(const z of [a,d]){
        b.quad([0,peak-.016,z],[0,peak-.132,z],[x,lip-.132,z],[x,lip-.016,z],timber)
      }
      b.quad([0,peak-.132,a],[0,peak-.132,d],[x,lip-.132,d],[x,lip-.132,a],0x795f42)
      b.quad([0,peak,side*depth],[x,lip,side*depth],[x,lip-.021,side*depth],
        [0,peak-.021,side*depth],0x2c6592)
      b.slab(k*.652,Y+2.361,side*.706,.033,.032,.019,0x655e51)
    }
    b.slab(0,Y+2.367,k*.759,.063,.429,.067,0x907149)
  }
  b.slab(0,peak-.121,0,.121,.094,1.721,0x765f40)
  b.slab(0,peak-.012,0,.073,.036,1.787,0x174c79)
}

function swing(b,ground,shades,obstacle){
  // The timber uprights stand on the finished gravel, with all roof
  // and rail heights still referenced to the base of the slide tower.
  const [e,n,c,s]=swingFrame,Y=ground.elevation(e,n)
  const timber=0xbca883,point=(x,z)=>yardPoint(swingFrame,x,z)
  const bed=(x,z)=>ground.elevation(...point(x,z))
  const angle=Math.atan2(-s,c)
  function highest(x1,x2,z1,z2){
    let top=-Infinity
    for(let i=0;i<=12;i++)for(let j=0;j<=8;j++){
      top=Math.max(top,bed(x1+(x2-x1)*i/12,z1+(z2-z1)*j/8))
    }
    return top
  }
  // The short deck fits between the A-frame and tower. Its back stops
  // short of the cut, avoiding the higher gravel under the back shoe.
  const platform=highest(.708,2.901,-.769,.463)+.085
  const pad=highest(-1.456,-.487,-.044,.59)+.029
  const drop=highest(-.31,.31,-2.932,-2.87)+.077-Y
  b.frame([-e,n],c,s,()=>{
    canopy(b,Y,timber)
    for(const k of [-1,1]){
      for(const j of [-1,1]){
        const base=bed(k*.66,j*.64)-.19
        b.slab(k*.66,base,j*.64,.097,Y+2.449-base,.101,timber)
        b.slab(k*.66,base+.093,j*.64,.109,.169,.117,0x555146)
      }
      for(let i=-3;i<=3;i++){
        const slat=k<0&&i%2===0?0x4b7bb0:i%3?timber:0x926e4a
        b.slab(k*.66,Y+1.297,i*.175,.057,.617,.119,slat)
        if(i!==0)b.slab(k*.696,Y+1.371,i*.175,.018,.016,.016,darkSteel)
      }
      b.slab(k*.66,Y+1.878,0,.097,.092,1.423,timber)
      b.slab(k*.66,Y+1.296,0,.093,.083,1.412,0x926d45)
      // Painted slats flank the back ladder. The handholds and the
      // centre of the deck remain open between them.
      b.slab(k*.449,Y+1.296,.624,.212,.553,.081,0xe6c247)
      b.slab(k*.489,Y+1.797,.625,.355,.092,.093,timber)
      b.slab(k*.338,Y+1.463,.696,.046,.351,.037,0xe7bb41)
    }
    b.slab(0,Y+1.196,0,1.45,.105,1.39,timber)
    b.slab(1.907,Y+2.19,0,2.522,.136,.132,timber)
    b.slab(.688,Y+2.122,0,.143,.219,.176,0x2a6c78)
    // A single level platform on two joists. Follow the high side of
    // the grade and extend all six narrow feet into the gravel.
    for(let k=-8;k<=8;k++){
      const x=1.804+.129*k
      const tint=k%2?0x947c5a:0xa08a6a,v=(49+k)*.16
      // Gravel shows between the ends of the boards from both sides.
      const edge=[[x-.054,-.763],[x+.054,-.763],[x+.054,.455],[x-.054,.455]]
      const lower=edge.map(([u,z])=>[u,platform-.053,z])
      const face=edge.map(([u,z])=>[u,platform,z,z+.763,v+u-x+.054])
      b.facet(face,tint,1.094,3.104)
      b.quad(...lower,tint,.436)
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        b.quad(lower[i],lower[j],face[j].slice(0,3),face[i].slice(0,3),tint,i%2?.689:.952)
      }
      for(const z of [-.65,.342])b.tube(x,platform-.007,z,.009,.008,.011,0x58534c,5)
    }
    for(const z of [-.65,.342]){
      b.slab(1.804,platform-.166,z,2.177,.117,.086,0x7c6648)
      for(const x of [.796,1.804,2.812]){
        const base=bed(x,z)-.152
        b.slab(x,base,z,.112,platform-base-.055,.114,0x514739)
      }
    }
    // The worn yellow chute, ladder, blue balance board and tyre swing
    // follow the courtyard photograph. Small fitting dimensions are estimates.
    for(const k of [-1,1]){
      const x=k*.65
      b.slab(x,Y+2.04,-.64,.132,.171,.129,0x96805b)
      b.slab(k*.327,Y+1.302,-.626,.099,.347,.096,0xe7bf53)
      b.slab(k*.472,Y+1.436,-.627,.334,.074,.09,0xe3be4e)
      b.slab(k*.452,Y+1.308,-.627,.311,.071,.094,0xb48c35)
      playFrame(b,2.967,Y,k,bed(2.967,k*.826)-.057)
    }
    b.slab(-.971,pad,.273,.968,.061,.634,0x27568c)
    for(const z of [-.007,.526]){
      b.slab(-.976,pad-.054,z,.952,.068,.082,0x88693d)
      for(const x of [-1.326,-.617])b.slab(x,bed(x,z)-.132,z,.115,pad-bed(x,z)+.131,.089,0x5a4934)
      cord(b,[-.714,Y+1.981,z],[-.851,pad+.033,z],.012,0x4e766f)
    }
    for(let i=1;i<=5;i++){
      const h=pad+i*.205,x=-.851+.137*(h-pad-.033)/(Y+1.948-pad)
      b.slab(x,h,.259,.054,.043,.589,i%2?0x82a597:0xb59a62)
      for(const z of [-.007,.526])b.tube(x,h-.027,z,.022,.021,.031,0x275545,6)
    }
    // A separate, slightly inclined ladder goes up to the rear opening.
    // Both stiles extend through the gravel at the foot of the bank.
    const top=Y+1.286,ladder=y=>.698+.241*(top-y)
    for(const x of [-.316,.316]){
      const low=bed(x,.967)-.154
      const at=(i,j,y)=>[x+i*.036,y,ladder(y)+j*.039]
      for(const k of [-1,1]){
        b.quad(at(k,-1,low),at(k,1,low),at(k,1,top),at(k,-1,top),0x876938)
        b.quad(at(-1,k,low),at(1,k,low),at(1,k,top),at(-1,k,top),0x967950)
      }
      b.slab(x,top-.013,ladder(top),.074,.019,.086,0x546f70)
    }
    for(let i=0;i<5;i++){
      const y=top-.067-.219*i,z=ladder(y)
      b.slab(0,y,z,.619,.058,.092,i%2?0x70624b:0x507579)
      for(const k of [-1,1])b.slab(k*.316,y+.019,z+.039,.019,.022,.015,0x383f39)
    }
    buoy(b,Y,platform)
    const axle=2.371,seat=platform+.218
    for(const k of [-1,1]){
      const x=axle+.118*k
      b.slab(x,Y+2.129,-.013,.061,.126,.157,0x414b47)
      for(const side of [-1,1]){
        const X=axle+.195*k,z=.119*side
        cord(b,[x,Y+2.161,-.016],[X,seat+.076,z],.009,side<0?0x45433d:0x697369)
        b.tube(X,seat+.049,z,.019,.015,.053,darkSteel,7)
      }
    }
    // Rolled shoulders and a bottom wall keep the tyre closed when
    // seen through the swing from low on the drain side.
    const profile=[[.158,.037],[.181,.071],[.271,.082],[.306,.059],
      [.313,-.039],[.286,-.071],[.181,-.068],[.158,-.049]]
    const edge=(i,[r,h])=>[axle+r*Math.cos(i*Math.PI/16),seat+h,r*Math.sin(i*Math.PI/16)]
    for(let i=0;i<32;i++)for(let j=0;j<profile.length;j++){
      const a=profile[j],d=profile[(j+1)%profile.length]
      const tread=j===3?(i%2?0x232328:0x2d2d2d):j>3?0x16161a:0x343337
      b.quad(edge(i,a),edge(i+1,a),edge(i+1,d),edge(i,d),tread,1,1,1,.164)
    }
    const chute=t=>{
      const u=t*t*(3-2*t)+.054*Math.sin(4*Math.PI*t)*Math.sin(Math.PI*t)**2
      return [Y+1.315+(drop-1.315)*u,-.65-2.25*t]
    }
    const steps=36
    for(let i=0;i<steps;i++){
      const [y,z]=chute(i/steps),[a,v]=chute((i+1)/steps)
      for(const k of [-1,1]){
        const x=.263*k
        b.quad([0,y-.009,z],[x,y,z],[x,a,v],[0,a-.009,v],0xf7d56a,1,1,1,.124)
        b.quad([x,y,z],[x,y+.099,z],[x,a+.099,v],[x,a,v],0xe4b954,1,1,1,.124)
        b.quad([x,y+.099,z],[x+k*.012,y+.119,z],[x+k*.012,a+.119,v],[x,a+.099,v],0xffe28d,1,1,1,.124)
        b.quad([x+k*.012,y+.119,z],[x+k*.035,y+.108,z],[x+k*.035,a+.108,v],[x+k*.012,a+.119,v],0xf7d151,1,1,1,.124)
        b.quad([x+k*.035,y+.108,z],[x+k*.035,y-.029,z],[x+k*.035,a-.029,v],[x+k*.035,a+.108,v],0xce9e39,1,1,1,.124)
      }
      b.quad([-.298,y-.029,z],[.298,y-.029,z],[.298,a-.029,v],[-.298,a-.029,v],0xc69a29)
    }
    const [y,z]=chute(.937)
    for(const x of [-.191,.191]){
      const base=bed(x,z)-.156
      b.tube(x,base,z,.033,.034,y-base-.023,0x575657,7)
      b.tube(x,base,z,.067,.047,.176,0x645e53,7)
    }
    b.slab(0,Y+drop-.042,-2.903,.592,.045,.038,0xe3b635)
    for(const x of [-.279,.279]){
      b.slab(x,Y+drop-.029,-2.903,.038,.156,.037,0xe8bd47)
      const toe=bed(x,-2.884)-.019
      b.slab(x,toe,-2.884,.041,Y+drop-toe-.028,.067,0xa77729)
    }
  })
  for(const [x,z,w,d] of [[-1.17,.251,.64,.51],[0,-.39,1.19,.941],
    [2.967,.826,.22,.22],[2.967,-.826,.22,.22],[0,-2.638,.63,.432],[1.804,-.154,2.189,1.218]]){
    shades.contact(...point(x,z),w,d,angle,.412,.32)
  }
  obstacle(e,n,1.822,1.822,Y+2.99,c,-s)
  obstacle(...point(0,.916),.754,.427,Y+1.313,c,-s)
  obstacle(...point(1.942,0),2.59,1.818,Y+2.351,c,-s)
  obstacle(...point(-1.026,.249),.947,.769,Y+2.045,c,-s)
  obstacle(...point(0,-1.841),.704,2.207,Y+1.448,c,-s)
}
function junction(b,ground,shades,obstacle){
  // The long side of the low container and the lane wall meet at nearly
  // right angles in the six oblique frames. Preserve the junction centre.
  const x=91.52,z=575.91,base=ground.elevation(-x,z)
  const angle=.406,c=Math.cos(angle),s=Math.sin(angle)
  const e=-96.05,n=592.71,dx=5.97,dz=-14.92,run=Math.hypot(dx,dz)
  stoneWall(b,ground,shades,e,n,dx,dz)
  // The owner photo shows a wheel leaning against the road face.
  // Its support is hidden. Seat the axle on a brace inside the last course.
  const X=e+.623*dx,Z=n+.623*dz,y=ground.elevation(X,Z)+.761
  b.frame([-X,Z],-dx/run,dz/run,()=>{
    const at=(a,r,w)=>[r*Math.cos(a),y+r*Math.sin(a),w-.188*r*Math.sin(a)]
    function ring(outer,inner,front,back,tone,rim,count){
      for(let j=0;j<count;j++){
        const u=j*6.2831853/count,v=(j+1)*6.2831853/count
        const a=at(u,outer,front),d=at(u,inner,front)
        const f=at(v,outer,front),g=at(v,inner,front)
        const A=at(u,outer,back),D=at(u,inner,back)
        const F=at(v,outer,back),G=at(v,inner,back)
        const wear=.97+.107*Math.cos(23*u)
        b.quad(a,f,g,d,tone,wear)
        b.quad(A,D,G,F,tone,.814)
        b.quad(a,A,F,f,rim,.9)
        b.quad(d,g,G,D,tone,.684)
      }
    }
    ring(.479,.422,.364,.267,0x8c7960,0x413b35,36)
    ring(.463,.43,.37,.358,0xcdbeaa,0x857b6f,36)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      cord(b,at(a,.061,.318),at(a,.436,.318),.018,0xd8c8aa)
    }
    b.slab(0,y-.346,.033,.091,.389,.134,0x4a3830)
    ring(.084,.024,.414,.018,0xa69274,0x746249,16)
    ring(.032,.002,.439,.383,0x786957,0x6b5c4b,12)
  })
  // Recess corrugated sheets inside the corner rails. The foundation
  // runs into the uphill bank while the opposite sill remains visible.
  const width=6.04,depth=2.42,top=base+2.04,bottom=base-.81
  b.frame([x,z],c,-s,()=>{
    b.slab(0,bottom,0,5.913,2.764,2.287,0x39534b,3.31)
    for(const side of [-1,1]){
      for(let j=-11;j<=11;j++){
        const q=j*.249
        b.slab(q,bottom,side*1.149,.099,2.706,.071,0x41574f,3.31)
      }
      for(let j=-4;j<=4;j++){
        b.slab(side*2.959,bottom,j*.237,.056,2.72,.101,0x3a514a,3.31)
      }
      for(const end of [-1,1]){
        b.slab(side*2.946,bottom,end*1.14,.146,2.822,.139,0x394941,3.31)
      }
      b.slab(0,top-.171,side*1.143,width-.08,.137,.092,0x394c49)
    }
    b.slab(0,top-.083,0,width,.067,depth,0x79817c,.157)
    for(let j=-12;j<=12;j++)b.slab(j*.232,top-.029,0,.094,.028,2.18,0x828881,.156)
    for(const end of [-1,1])b.slab(0,top-.062,end*1.173,width,.062,.073,0x949991)
  })
  shades.project(-x,z,width,depth,angle,top-base)
  shades.ambient(-x,z,width+.077,depth+.076,angle,.947,.523)
  obstacle(-x,z,width,depth,top+.04,c,s)
  b.tube(101.56,ground.elevation(-101.56,583)-.1,583,.054,.052,1.28,0xdaac43,6)
}

// Low outcrops between the upper bushes. Take the same draws as
// fieldstone (one bearing and six groups of eight) to retain the stand.
// Sink the heel into the local slope and use the Mýrar basalt surface.
function hillStone(b,rnd,ground,x,y,z,r,tint){
  const spin=rnd()*Math.PI,base=[],edge=[],cap=[],tones=[]
  const peak=.372+.111*Math.cos(3.12*spin+.131*x)
  const crest=[x+.114*r,y+peak*r,z-.054*r,0,0]
  let bottom=y
  for(let i=0;i<6;i++){
    const a=spin+(i+.317*rnd())*Math.PI/3,c=Math.cos(a),s=Math.sin(a)
    const u=c*r*(.612+.283*rnd()),v=s*r*(.482+.22*rnd())
    const roll=.41+.28*rnd(),lift=.037+.11*rnd(),chip=.59+.206*rnd()
    const t=ground.elevation(-x-u,z+v)
    const rise=T.MathUtils.clamp(t-y,-.25*r,.26*r)
    bottom=Math.min(t,bottom)
    base.push([x+u,0,z+v,1.26*c,1.26*s])
    edge.push([x+u,y+rise*.72+lift*r,z+v,.874*c,.874*s])
    cap.push([x+roll*u,y+.258*rise+peak*r*chip,z+roll*v,roll*c,roll*s])
    tones.push([.683+.376*rnd(),.88+.279*rnd()])
  }
  bottom-=.154*r+.065
  for(const p of base)p[1]=bottom
  for(let j=0;j<6;j++){
    const k=(j+1)%6,[shade,top]=tones[j]
    b.facet([base[j],base[k],edge[k],edge[j]],tint,shade*.74,3.12)
    b.facet([edge[j],edge[k],cap[k]],tint,shade,3.12)
    b.facet([edge[j],cap[k],cap[j]],tint,shade*1.09,3.12)
    b.facet([cap[j],cap[k],crest],tint,top,3.12)
    b.facet([base[k],base[j],[x,bottom,z,0,0]],tint,.36,3.12)
  }
}

// The lower shelterbelt is continuous. Higher up, the 12.5 s drone frame
// shows narrow clumps separated by grass and boulders. Each centre was
// back-projected from the image to the slope, so the offsets are estimates.
function shelterbelt(b,ground,obstacle,shades){
  const rnd=random(223927330),bough=random(263341)
  function shrub(e,n,h,close){
    const y=ground.elevation(e,n)
    if(close){
      const crown=windbreak(b,e,n,y,h,shades,bough)
      obstacle(e,n,crown.w,crown.d,crown.top)
    }else{
      const extent=tree(b,e,n,y,h,shades,rnd,ground)
      obstacle(e,n,extent.w,extent.d,y+h*1.06)
    }
  }
  const row=[[-137,685],[-101,692],[-84,703],[-65,701]]
  for(let j=1;j<row.length;j++){
    const [x,z]=row[j-1],[X,Z]=row[j],size=Math.ceil((X-x)*1.53)
    for(let i=0;i<size;i++){
      const t=(i+rnd())/size
      const e=x+(X-x)*t+(rnd()-.5)*2.4
      const n=z+(Z-z)*t+(rnd()-.5)*6.6
      const h=(3.53+2.67*rnd())*(1-.1*(j-1+t)+.081*Math.sin(.431*e))
      shrub(e,n,h,true)
    }
  }
  // East, north, spread along and across the slope, number of crowns,
  // typical height. A few low outcrops continue past the last trees.
  const stands=[
    [-64,710,7,5,25,2.13],[-56,726,8,10,47,2.61],[-47,746,9,8,48,2.37],
    [-38,718,9,6,33,2.52],[-33,732,7,11,31,1.94],[-25,754,11,9,49,2.16],
    [-19,722,8,11,41,2.03],[-15,738,6,8,26,1.83],[-6,718,9,7,31,1.68],
    [0,746,8,6,19,1.46],[6,730,7,9,28,1.89],[11,765,9,8,18,1.62],
    [18,725,9,5,26,1.51],[23,754,7,6,14,1.23],[31,741,11,8,18,1.16],
    [39,723,6,6,12,1.12],[45,744,5,8,4,.91]
  ]
  for(const [x,z,rx,rz,count,height] of stands){
    shades.ambient(x,z,rx*.97,rz*.854,.414,.49,.612*Math.min(rx,rz))
    for(let j=0;j<count;j++){
      const a=rnd()*6.283,r=Math.sqrt(rnd())
      const e=x+rx*r*Math.cos(a),n=z+rz*r*Math.sin(a)+.42*(e-x)
      const h=height*(1.12+.57*rnd()-.5*r)
      if(rnd()<.09+.24*(e+66)/111){
        const y=ground.elevation(e,n),size=.343+.78*rnd()
        hillStone(b,rnd,ground,-e,y,n,size,stone[Math.floor(rnd()*stone.length)])
        shades.ambient(e,n,1.44*size,size,.32,.73,1.16)
        obstacle(e,n,size*2.1,size*1.5,y+size*.83)
      }else shrub(e,n,h,false)
    }
  }
}

// Small yellow flowers are visible beside the plank bridge and between the
// cottages in the summer photographs. Each cup follows its stem in the same
// wind as the other short plants in the garden batch.
export function flower(b,x,y,z,h,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  const X=x+.214*h*c,Y=y+h,Z=z+.214*h*s
  const point=(x,y,z,wind)=>[x,y,z,0,wind]
  const stem=(u,v)=>b.facet([point(x-u,y-.032,z-v,0),point(x+u,y-.032,z+v,0),
    point(X+u,Y,Z+v,1),point(X-u,Y,Z-v,1)],0x77812b,.87,4)
  stem(.0014,0);stem(0,.0014)
  const tip=point(X,Y,Z,1)
  const petal=(a,r)=>point(X+r*Math.cos(a),Y+.006+.38*r*Math.sin(a-angle),Z+r*Math.sin(a),1)
  for(let i=0;i<5;i++){
    const a=angle+2*Math.PI*i/5,r=.012+.0029*Math.cos(a*3)
    b.facet([tip,petal(a,r),petal(a+1.087,r)],i%2?0xeaa61c:0xf3c42b,1.27,4)
  }
}

// Broken patches on the slope either side of the gravel climb. The
// obliques resolve centres and broad footprints, not the individual
// stones or stems. East, north, two radii, bearing and relative density.
// Caio Cezar 34476928 and 34476920, registered to both cottage eaves.
const drivePatches=[
  [-48.0,586.0,.77,.41,1.52,.63],[-82.1,586.8,1.3,.46,-1.2,.81],
  [-85.0,587.5,.74,.41,-1.27,.63],[-87.3,588.4,1.27,.52,-1.41,.72],
  [-87.6,590.5,1.32,.65,1.56,.71],[-67.0,591.7,.99,.41,-1.41,.65],
  [-82.2,593.4,1.34,.41,-1.15,.88],[-84.9,594.0,1.46,.78,.63,.7],
  [-77.0,594.2,.62,.41,-1.42,.62],[-94.4,595.4,1.59,.65,-1.54,.65],
  [-82.6,596.1,1.29,.47,-1.16,.89],[-84.1,596.8,1.66,1.09,-.12,.64],
  [-92.7,596.9,1.05,.86,1.42,.69],[-72.9,597.0,1.23,.48,1.5,.74],
  [-87.0,599.1,.41,.41,-1.57,.63],[-70.6,599.3,1.21,.7,.7,.79],
  [-77.3,600.9,1.25,.54,-1.14,.85],[-48.5,601.7,1.16,.61,1.29,.67],
  [-91.5,601.7,1.32,.85,-1.1,.76],[-74.0,604.2,1.14,1.0,-.82,.68],
  [-85.0,605.1,1.01,.87,-1.48,.99],[-92.4,605.2,1.41,1.05,-1.36,.72],
  [-48.0,606.6,1.22,.41,-1.51,.6],[-89.1,606.8,1.52,1.05,.13,.68],
  [-82.9,606.9,1.23,.82,1.11,.88],[-75.1,608.4,1.0,.92,-.12,.84],
  [-73.2,608.9,1.52,.8,-.37,.73],[-79.6,608.9,1.07,.62,-1.04,.6],
  [-69.0,609.2,.72,.42,1.54,.82],[-88.3,610.0,1.19,1.04,1.19,.63],
  [-104.8,610.2,1.09,.58,-1.32,.74],[-102.4,610.9,1.6,.92,.99,.71],
  [-92.0,613.7,1.66,.66,1.38,.82],[-102.7,613.7,1.36,.87,-1.23,.65],
  [-106.0,614.6,1.01,.71,-1.03,.69],[-55.7,615.6,1.3,.48,1.39,.78],
  [-87.1,616.1,1.53,1.12,-.22,.74],[-87.3,618.1,1.5,1.2,-.1,.76],
  [-55.5,618.5,1.21,.48,-1.54,.79],[-49.0,619.3,1.31,.43,-1.05,.78],
  [-52.0,619.5,1.39,1.06,.63,.7],[-88.9,619.9,1.55,.82,-1.54,.8],
  [-77.5,621.8,1.19,.57,-1.31,.93],[-105.7,622.4,1.17,.96,-.8,.62],
  [-50.9,622.7,1.36,.83,-.76,.77],[-54.5,622.9,1.41,.92,-.53,.62],
  [-102.2,623.3,.98,.94,.12,.76],[-79.4,623.5,1.53,.83,-.71,.87],
  [-100.8,623.8,.95,.91,-.21,.78],
  // Larger, partly connected turf patches along the cut east of the
  // track. The peak of the dark band lies 4–6 m from the tyre line.
  [-94.1,595.5,2.4,.91,1.21,.63],[-93.4,599.4,2.6,1.31,1.5,.68],
  [-92.7,603.6,2.9,1.53,1.39,.84],[-92.5,607.4,2.8,1.69,1.4,.76],
  [-91.7,610.8,2.1,1.13,1.27,.77],[-91.8,614.2,2.3,1.23,1.51,.79],
  [-90,617.7,2.5,1.6,1.39,.82],[-89.3,622,2.9,1.72,1.27,.84]
]

function driveVerge(b,rows,bed,shades){
  const rnd=random(7692028),floor=bed.elevation
  const turf=[0x424d26,0x655b31,0x51522a,0x62692f,0x766339]
  for(const [E,N,a,d,phi,m] of drivePatches){
    const c=Math.cos(phi),s=Math.sin(phi)
    const stems=Math.ceil((66+74*a*d)*m)
    const light=hummock(.483*E,.367*N)
    for(let j=0;j<stems;j++){
      const spin=rnd()*6.283,r=j===0?0:1.72*rnd()**.623
      const u=1.07*a*r*Math.cos(spin),v=1.389*d*r*Math.sin(spin)
      const e=E+c*u-s*v,n=N+s*u+c*v
      if(n<585.29||shades.shoulder(e,n)>.008)continue
      const y=floor(e,n)
      const tuft=hummock(e*2.12+.6*n,n*1.677)
      const fold=hummock(e*.793+n*.278,n*.563)
      // Leave open shingle in the inside curve. Vary the width of
      // the rougher cut without planting across either wheel track.
      const edge=shades.shoulder(e-1.24,n)+shades.shoulder(e+1.24,n)
      const crown=Math.max(.08,.943-.548*r+.421*tuft+.339*fold-.681*edge)*m
      const dx=(floor(e-.1,n)-floor(e+.1,n))/.2
      const dz=(floor(e,n+.1)-floor(e,n-.1))/.2
      const h=.115+(.181+.151*rnd())*crown+.113*rnd()
      const bend=.59+.472*rnd()-.187*tuft
      const dry=.411+.379*rnd()+.217*light+.16*r-.278*crown
      rows.add(-e,y,n,h,dx,dz,.191+.364*rnd(),rnd(),
        3.11+.584*tuft+.79*fold+1.131*rnd(),bend,dry,.512+.399*rnd()+.264*r)
      if(j%36===1&&crown>.12&&tuft>.21)flower(b,-e,y,n,h*.86,spin)
      if(r>1.352||crown<.14)continue
      shades.ambient(e,n,.329+.557*crown,.221+.352*crown,phi,Math.min(.956,.405+.581*crown),.676)
      if(j%7===1&&rnd()<.54&&edge<.015){
        const size=.139+(.217+.419*rnd())*Math.min(crown,.846)
        hillStone(b,rnd,bed,-e,y,n,size,stone[Math.floor(rnd()*stone.length)])
        shades.ambient(e,n,1.61*size,1.26*size,phi,.981,.228+size*.56)
      }else if(j%3===0){
        const reach=.237+.21*crown+.258*rnd(),t=spin+.716*tuft+.63*fold
        const top=y+.094+.193*crown+.163*rnd()
        spray(b,-e,y-.07,n,top-y+.07,reach,Math.cos(t),Math.sin(t),.72,
          .78*reach,top,turf[Math.floor(rnd()*turf.length)],.798+.39*rnd(),
          {w:0,d:0,limit:top})
      }
    }
  }
}

// Broken patches of grass at the foot of the white posts. Share
// the pasture's existing blades, distance fade and ground normals.
function hillVerge(rows,floor){
  const rnd=random(1412024)
  for(let i=0;i<hillPosts.length;i++){
    const [X,Z]=hillPosts[i]
    const [E,N]=hillPosts[i+1]||hillPosts[i-1]
    for(let j=0;j<43;j++){
      const t=j<13?.091*rnd():rnd(),angle=rnd()*6.283
      const r=j<13?.117+.324*rnd():.313+2.41*rnd()**1.49
      const e=X+(E-X)*t+r*Math.cos(angle),n=Z+(N-Z)*t+r*Math.sin(angle)
      const light=hummock(e*.416,n*.343)
      if(j>=13&&rnd()<.28-.27*light)continue
      const dx=(floor(e-.1,n)-floor(e+.1,n))/.2
      const dz=(floor(e,n+.1)-floor(e,n-.1))/.2
      const h=(.129+.154*rnd())*(j<13?1.13:.83)
      rows.add(-e,floor(e,n),n,h,dx,dz,.156+.268*rnd(),rnd(),
        3.313+.623*light+1.109*rnd(),.31+.48*rnd(),
        .51+.276*rnd()-.18*light,.96+.281*rnd())
    }
  }
}

export function garden(b,scene,uniforms,ground,onTrail,obstacle,shades,lodges,west){
  // Preserve the original garden sequence after separating the 209 wall stones.
  const rnd=random(3800540113)
  const cabins=finishCabins(scene,uniforms,ground,shades)
  shelterbelt(b,ground,obstacle,shades)
  const wires=wireSpans(scene,uniforms,'牧场 · 围网')
  fenceLine(b,ground.elevation,wires,shades,hillPosts,obstacle)
  fence(b,ground.elevation,wires,shades,-150,646,-165.78,674.7)
  fence(b,ground.elevation,wires,shades,-165.78,674.7,-166.2,682.3)
  fence(b,ground.elevation,wires,shades,-166.2,682.3,-182,735)
  fence(b,ground.elevation,wires,shades,-649.03,596.14,-719.47,631.8)
  fence(b,ground.elevation,wires,shades,-644.013,593.49,-605.27,574.47)
  fence(b,west.floor,wires,shades,-781.09,484.4,-805.22,482.52)
  fence(b,west.floor,wires,shades,-805.22,482.52,-816.1,479.628)
  fence(b,west.floor,wires,shades,-816.1,479.628,-845.267,481.873)
  fence(b,west.floor,wires,shades,-845.267,481.873,-874,487.73)
  fence(b,west.floor,wires,shades,-796,516,-896,532)
  fence(b,ground.elevation,wires,shades,487,533,478,578)
  wires.finish()
  for(const {isWest,w,half,point} of cabins){
    const path=porchApproach(isWest,w,half)
    for(let j=1;j<path.length;j++){
      shades.drive(...point(...path[j-1]),...point(...path[j]),j===1?3.71:2.338,false)
    }
  }
  shades.drive(-73.84,634.1,-70.98,635.17,4.87,false)
  const strip=(frame,x,z,X,Z,width)=>shades.drive(
    ...yardPoint(frame,x,z),...yardPoint(frame,X,Z),width,false)
  strip(swingFrame,-.924,-.669,2.94,-.882,3.68)
  strip(swingFrame,-.671,-2.492,3.35,-2.612,2.993)
  strip(sandFrame,.033,-.682,-.167,1.927,2.105)
  strip(bridgeFrame,-.057,1.58,-1.34,2.294,1.68)
  strip(bridgeFrame,.05,-1.496,.094,-2.531,1.49)
  shades.drive(-71.136,635.94,...yardPoint(bridgeFrame,.094,-2.531),1.827,false)
  shades.drive(-101.2,583.04,-97.3,583.91,8.76,false)
  shades.drive(-163.68,693.77,-159.49,692.5,6.91,false)
  shades.drive(-162.1,697,-157.3,695.9,5.73,false)
  shades.drive(-162.1,697,-157.01,700.51,5.82,false)
  junction(b,ground,shades,obstacle)
  const bed=meadow(scene,uniforms,ground,shades,cabins)
  const chips=cottageGravel(scene,uniforms,bed,shades)
  shades.setFloor((e,n)=>e< -500?west.floor(e,n):bed.elevation(e,n))
  // The yard timbers join the two cottages in the static shadow pass.
  const playObstacle=(e,n,w,d,h,c,s)=>obstacle(e,n,w,d,h,c,s,true)
  swing(lodges,bed,shades,playObstacle)
  crossing(lodges,bed,shades,playObstacle)
  sandpit(lodges,bed,shades,playObstacle)
  verge(b,bed,shades)
  // Clumps of perennial grass, interspersed with flattened dry stalks.
  // The length of each clump, lean and colour follow the local lay of
  // grass. A narrow shadow ties the roots into the shared ground atlas.
  const field=fieldPatches(scene,uniforms)
  const litter=thatch(scene,uniforms,true),rows=thatch(scene,uniforms,false)
  const green=new T.Color(0x698032),straw=new T.Color(0xc6ad75),tint=new T.Color()
  function blade(e,n,h,lean,swivel,dry,hue){
    // Consume the same spin when pruning a tuft under a raised floor.
    const spin=rnd()*6.283
    for(const {e:E,n:N,w,half,c,s,isWest,exit} of cabins){
      const x=(E-e)*c-(n-N)*s,z=(E-e)*s+(n-N)*c
      if(x>w*.5-.28||x<-w*.5-2.5)continue
      if(x>w*.5-rearLip-bathLength-.12&&z<0&&z>-half-bathDepth-.098)return
      if(x> -w*.5-.07&&z< -half&&z> -half-sideDeck-.115)return
      if(Math.abs(x-gateX(w))<.901&&z*exit>half-.141&&z*exit<half+sideDeck+1.261)return
      if(Math.abs(z)<half+.115){
        const rim=x+w*.5
        if(rim>.61)return
        if(rim>-.43){
          h=Math.min(.179,h*.421)
          dry*=.21
          hue*=.62
        }else h*=isWest?.241:.58
      }
    }
    const y=bed.elevation(e,n)
    const dx=(bed.elevation(e-.075,n)-bed.elevation(e+.075,n))/.15
    const dz=(bed.elevation(e,n+.075)-bed.elevation(e,n-.075))/.15
    if(e> -67&&e< -50&&n>630&&n<645&&dry<.3){
      h*=.456
      lean*=1.329
    }
    if(n<629.5&&n>616&&e< -60&&e> -90){
      const crown=hummock(e*1.196,n*1.184+.18*lean)
      const lay=hummock(e*.47+.164*n,n*.517)
      h*=.814+.196*crown+.138*lay
      hue*=1.06+.507*crown+.296*lay
      dry=T.MathUtils.clamp(dry+.206*lay,.08,1)
    }
    // Summer growth through last year's dead leaves. In autumn the whole
    // meadow cures together via pastureTint, including these sheltered plots.
    const tufts=hummock(e*1.38+n*.49,n*1.87)
    const cured=T.MathUtils.smoothstep(.71*dry+.346*tufts+.17*Math.cos(spin),.304,.939)
    tint.copy(green).lerp(straw,.688*cured).multiplyScalar(hue)
    // Keep the channel open and the lids, stepping stones and swing
    // planks free of long leaves even where the gravel thins out.
    if(n>638&&n<652&&e> -77&&e< -63){
      const [x,z]=yardLocal(bridgeFrame,e,n)
      const [u,v]=yardLocal(sandFrame,e,n)
      const [a,d]=yardLocal(swingFrame,e,n)
      const edge=Math.min(Math.max(Math.abs(x)-.62,Math.abs(z)-1.85),
        Math.max(Math.abs(u)-.79,Math.abs(v)-.71),
        Math.max(Math.abs(a-.814)-2.32,Math.abs(d)-.932))
      if(edge<.068)return
      if(Math.abs(x-drainEdge(z))<.167&&z> -2.531&&z<6.75)return
      if(Math.abs(z-drainBed(x))<.136&&x> -5.8&&x<1.3)return
      const rim=Math.min(
        Math.max(Math.abs(x-drainEdge(z)),Math.abs(z-2.109)-4.536),
        Math.max(Math.abs(z-drainBed(x)),Math.abs(x+2.25)-3.55))
      const open=T.MathUtils.smoothstep(rim,.126,.809)
      h*=T.MathUtils.smoothstep(edge,.037,.421)*(.318+.682*open)
      lean*=.582+.418*open
      const lawn=1-T.MathUtils.smoothstep(Math.max(Math.abs(x-2.54)-1.322,Math.abs(z-1.43)-2.319),0,1.886)
      h*=1-.63*lawn
      lean*=1-.346*lawn
      tint.lerp(green,.276*(1-open)+.533*lawn)
    }
    if(e> -102&&e< -56&&n>614&&n<654&&h>.128&&spin>2.27&&
      tufts+.58*hummock(e*.67,n*.93)+.25*Math.sin(spin)>.54&&shades.shoulder(e,n)<.21){
      flower(b,-e,y,n,Math.min(.413,h*1.16+.028),spin)
    }
    field.add(-e,y,n,h,dx,dz,spin,swivel,lean,tint)
  }
  const scatter=(x0,z0,rx,rz,count,tall)=>{
    for(let i=0;i<count;i++){
      const a=6.2831853*rnd(),r=Math.sqrt(-Math.log(1-rnd()))
      const e=x0+rx*r*Math.cos(a),n=z0+rz*r*Math.sin(a)
      const shoulder=shades.shoulder(e,n)
      if(shoulder>.55||(!shoulder&&onTrail(e,n)))continue
      const patch=hummock(e*.257+n*.114,n*.309-e*.068)
      const clump=hummock(e*1.218+.62*patch,n*1.152+e*.59)
      const short=T.MathUtils.smoothstep(shoulder,.027,.512)
      if(r>1.97+.32*patch||rnd()<.096-.358*clump-.213*patch+.24*short)continue
      const dry=T.MathUtils.smoothstep(.48*rnd()+.49*patch+.201*clump+.401*tall,.216,.99)
      const brush=hummock(e*.694+n*.32,n*.87+patch)
      const lodged=T.MathUtils.smoothstep(brush+.78*dry+.41*rnd(),.147,.94)
      const h=(.143+.228*rnd())*(1+.57*clump+.362*patch)*(1+.512*tall)*(1-.69*short)
      const lean=.341+1.086*lodged+.26*rnd()
      const swivel=1.582*hummock(e*1.172+.36*clump,n*.857)+1.91*patch+.926*clump+.953*(rnd()-.5)
      const hue=.653+.281*patch+.16*clump+.408*rnd()
      if(h>.113){
        const bend=h*lean*.214
        shades.ambient(e-bend*Math.cos(swivel),n+bend*Math.sin(swivel),.194+h*.46,.237,
          -swivel,.248+.286*h,.351)
      }
      blade(e,n,h,lean,swivel,dry,hue)
    }
  }
  // Keep the wider sprays clear of the porch, its steps and the bath.
  // Let the shorter individual stems continue beneath the outer beam.
  function bankClearance(e,n){
    let gap=Infinity
    for(const {e:E,n:N,w,half,c,s,exit} of cabins){
      const x=(E-e)*c-(n-N)*s+w*.5,z=(E-e)*s+(n-N)*c
      const wall=Math.max(-x,x-w+rearLip,z-half,-z-half-sideDeck)
      const bath=Math.max(w-rearLip-bathLength-.12-x,x-w,z,-z-half-bathDepth-.139)
      const step=Math.max(Math.abs(x-w*.5-gateX(w))-.91,half-.14-z*exit,z*exit-half-sideDeck-1.28)
      gap=Math.min(gap,wall,bath,step)
    }
    return T.MathUtils.smoothstep(gap,.076,.766)
  }
  // The south bank in the cabin photograph has coarse, wind-combed
  // tussocks. Each has a crown of partly folded leaves.
  // Long culms rise here and there through last season's low dead grass.
  function hay(e0,n0,rx,rz,count,gold,depth,thick=false){
    for(let j=0;j<count;j++){
      const a=rnd()*6.283,r=Math.sqrt(rnd())
      const x=e0+Math.cos(a)*rx*r,z=n0+Math.sin(a)*rz*r
      if(shades.shoulder(x,z)>.312)continue
      const wave=hummock(x*.341+.127*z,z*.416)
      const patch=hummock(x*1.451-z*.291,z*1.528+wave*.417)
      const bend=hummock(x*.471+z*.282,z*.792-x*.342)
      const turn=2.23*wave+1.52*bend+.598*(rnd()-.5)
      const tilt=.536+1.083*T.MathUtils.smoothstep(.57*rnd()+patch*.61+bend*.71,.111,.94)
      const spread=.208+.217*rnd()
      const height=depth*(.258+.137*rnd())*(1+.25*wave+.481*patch)
      const dry=gold+.172*wave+.237*patch
      const hue=(.915+.384*rnd()+.527*patch+.254*wave)*(1-.31*Math.max(0,r-.796))
      const blades=6+Math.floor(4.17*rnd())
      const clear=thick?bankClearance(x,z):0
      if(clear>.13){
        // Tie the raised centre to the same wind direction and tint as
        // the individual culms. Sample the completed sod under each spray.
        const dx=(bed.elevation(x-.117,z)-bed.elevation(x+.117,z))/.234
        const dz=(bed.elevation(x,z+.117)-bed.elevation(x,z-.117))/.234
        litter.add(-x,bed.elevation(x,z),z,Math.min(.517,height*.917)*clear,dx,dz,
          spread*2.32*clear,a/6.283,turn,tilt+.29,dry*.917,hue*.904)
      }
      shades.ambient(x-.114*Math.cos(turn),z+.108*Math.sin(turn),spread*1.21,.23,
        -turn,.317+.284*height-.094*wave,.284)
      for(let i=0;i<blades;i++){
        const dir=2.39996*i+turn+.5*rnd(),ring=Math.sqrt((i+rnd())/blades)
        const e=x-Math.cos(dir)*spread*ring,n=z+Math.sin(dir)*spread*ring
        const edge=shades.shoulder(e,n)
        if(edge>.461)continue
        const long=ring<.39&&rnd()>.59
        const h=height*(long?1.214:.727+.473*rnd())*(1-.751*edge)*(thick?(long?.884:.641):1)
        const lean=long?.32+.31*rnd():.854*tilt+.639*ring+.317*rnd()
        const swivel=turn+1.57*Math.sin(dir-turn)*ring+.74*(rnd()-.5)
        const tone=T.MathUtils.clamp(dry+.178*(rnd()-.5),.02,1)
        const strength=hue*(.76+.339*rnd())
        if(thick&&!long&&i%2){
          // The understorey fills this part of the fan. Advance the spin
          // so the later stands retain their positions in the meadow.
          rnd()
          continue
        }
        blade(e,n,h,lean,swivel,tone,strength)
      }
    }
  }
  scatter(-97,590,14,27,3180,.5)
  scatter(-88,632,47,38,2840,.0)
  scatter(-156,691,22,23,1687,.19)
  scatter(-141,696,6.76,13.14,1186,.456)
  scatter(-157,678,6.3,4.19,671,.524)
  scatter(-131,681,12,3.16,915,.39)
  scatter(-96,686,24,6.9,691,.292)
  scatter(-99,653,7.2,7.8,1810,.86)
  hay(-73.54,624.52,12.497,6.214,815,.849,1.137,true)
  hay(-76.18,626.6,5.988,3.29,304,.828,1.142,true)
  hay(-71.3,617.16,10.543,4.728,121,.659,.897,true)
  hay(-97.33,647.76,5.74,3.286,146,.547,.956)
  hay(-78.83,646.52,5.521,2.423,137,.473,.721)
  scatter(-98,652,3.42,3.81,530,1.28)
  scatter(-80,638,8.3,6.4,1380,.35)
  hay(...yardPoint(bridgeFrame,1.37,2.433),1.94,4.676,97,.375,.667)
  hay(...yardPoint(bridgeFrame,-1.41,.1),4.471,1.396,81,.338,.584)
  scatter(...yardPoint(bridgeFrame,2.19,.96),1.54,3.84,318,.421)
  scatter(...yardPoint(bridgeFrame,-1.82,-.86),2.442,2.762,429,.47)
  hay(...yardPoint(swingFrame,1.13,1.83),2.31,4.54,109,.479,.76)
  hay(...yardPoint(swingFrame,3.91,-.33),2.93,2.87,89,.386,.712)
  scatter(-85,632,13.28,3.39,527,.25)
  hay(-88.9,625.41,5.49,4.23,97,.387,.57)
  hay(-144.27,698.54,3.74,8.39,83,.337,.676)
  hay(-158.03,679.14,5.027,4.236,65,.469,.662)
  hay(-58.13,635.7,3.63,1.805,53,.456,.819)
  hay(-77.46,623.11,7.943,3.347,166,.893,1.012,true)
  hay(-91.4,646.05,5.493,1.372,88,.374,.59)
  // Both directions show a low grass lip between the sandpit and
  // the stones, including the part inside the soft drive mask.
  const lip=random(51493)
  for(let i=0;i<383;i++){
    const x=.781+.964*lip(),z=2.86*lip()-1.47
    const [e,n]=yardPoint(sandFrame,x,z)
    const [u,v]=yardLocal(bridgeFrame,e,n)
    const verge=drainEdge(v)-u
    if(verge<.16)continue
    const y=bed.elevation(e,n),a=lip()*6.283
    const dx=(bed.elevation(e-.068,n)-bed.elevation(e+.068,n))/.136
    const dz=(bed.elevation(e,n+.068)-bed.elevation(e,n-.068))/.136
    const wave=hummock(e*2.13,n*2.49),brush=hummock(e*5.69,n*4.61)
    const h=(.091+.078*lip()+.041*wave)*(1-.53*T.MathUtils.smoothstep(Math.abs(z),.84,1.47))
    tint.copy(green).lerp(straw,.132+.24*lip()).multiplyScalar(.619+.417*lip()+.237*brush)
    field.add(-e,y,n,h,dx,dz,a,1.63*wave+1.17*brush,.412+.513*lip(),tint)
    if(h>.12&&lip()<.062)flower(b,-e,y,n,h*1.21,a)
  }
  // A ragged lip of grass between the gravel and the piles in photos
  // 02 and 15. Keep it below the deck, clear of the stair at either end.
  const edge=random(472201)
  for(const {point,w,half,Y} of cabins){
    for(let j=0;j<171;j++){
      const z=half+.021-(2*half+sideDeck)*edge()
      const x=-w*.5-.197+.267*edge()+.063*Math.sin(7.37*z)
      const [e,n]=point(x,z),y=bed.elevation(e,n)
      const crown=.553+.45*hummock(e*2.16,n*2.39)
      const h=Math.min(.083+(.083+.208*edge())*crown,Y-y-.39)
      if(h<.067||edge()>.28+crown)continue
      const dx=(bed.elevation(e-.05,n)-bed.elevation(e+.05,n))/.1
      const dz=(bed.elevation(e,n+.05)-bed.elevation(e,n-.05))/.1
      tint.copy(green).lerp(straw,.039+.246*edge()).multiplyScalar(.476+.721*edge())
      field.add(-e,y,n,h,dx,dz,6.28*edge(),3.17*edge(),.29+.377*edge(),tint)
    }
  }
  pastureFringe(random(34476928),blade)
  west.grow(field,b,rows)
  hillVerge(rows,ground.elevation)
  driveVerge(b,rows,bed,shades)
  const stems=field.finish(),mats=litter.finish(),pasture=rows.finish()
  const update=camera=>{stems(camera);mats(camera);pasture(camera);chips(camera)}
  update.elevation=(e,n)=>e< -500?west.raised(e,n):bed.overlay(e,n)
  return update
}

// A tuft is an instance of a twisted fan of separate, tapering leaves.
// Roots follow the measured slope. Keeping the anchor fixed avoids a line
// of clipped tips when distant blades are shortened. The extra fine
// leaves disappear over 10–19 m, and the last bent stems by 46 m.
const tuftVertex=`
  uniform float seconds,screenHeight,autumn;
  attribute vec4 root,bank;
  attribute vec2 lean;
  attribute vec3 tint;
  attribute vec4 leaf,filament,bow;
  attribute vec3 chord;
  attribute float edge;
  varying vec2 coverage;
  varying vec4 lay;
  varying vec3 p,N,col;
  void main(){
    float d=length(root.xyz-cameraPosition);
    float keep=1.-smoothstep(mix(22.,10.,leaf.w),mix(46.,19.,leaf.w),d);
    if(keep<.034){
      gl_Position=vec4(0.,0.,2.,1.);
      return;
    }
    float h=root.w*keep;
    float t=leaf.x;
    float variation=fract(dot(root.xz,vec2(.6451,.891))+leaf.z*7.83);
    float vigor=.68+.56*variation;
    // Each leaf fans away from the wind lay. Avoid a sheaf of parallel
    // lines when sparse, folded stems are seen nearly edge on.
    float part=fract(dot(root.zx,vec2(1.116,2.325))+leaf.y*5.74+leaf.z);
    float bend=.33+.75*part;
    float fold=clamp((length(lean)*bend-.24)*.63,.0,.87);
    mat2 spin=mat2(bank.z,bank.w,-bank.w,bank.z);
    vec2 radial=spin*position.xz;
    float low=1.-step(.0,leaf.z);
    float coarse=(1.-smoothstep(626.8,629.1,root.z))*smoothstep(616.,621.,root.z)
      *smoothstep(59.,64.,root.x)*(1.-smoothstep(82.,88.,root.x));
    lay=vec4(low,part,t,coarse);
    float stalk=step(1.9,leaf.z);
    float head=stalk*step(.704,fract(root.x*6.281+root.z*3.173));
    float reach=.043+h*(.037+.626*t);
    vec2 bent=(lean*bend+vec2(-lean.y,lean.x)*(.632*variation-.316))*h*(1.-.473*head);
    vec2 shift=radial*reach+bent*t*(.246+.55*t);
    // Distant, subpixel leaves share the slower ground-swell of the
    // canopy. Only the larger stems show the quicker tip motion.
    float gust=sin(1.18*seconds+root.z*.58)+.23*sin(seconds*2.34+root.x*1.67);
    float breeze=(.054-.036*smoothstep(2.4,11.7,d))*(1.-.73*low);
    shift.x+=gust*h*breeze*t*t;
    // A buried collar keeps both vertices of the root below the soil
    // even across the sharp edge of a small hollow.
    float droop=1.-fold*(.116+.716*t*t)*(1.-.67*head);
    float stem=h*vigor*(1.-.54*stalk+.687*head);
    float height=stem*position.y*droop;
    // By the edge of the high-detail range the intermediate vertices
    // lie on the long segments. The root, tip and gust agree at both LODs.
    if(chord.x>.0){
      float f=smoothstep(2.361,3.484,d);
      shift+=f*(spin*(bow.xy*(.043+.037*h)+bow.zw*h)+.55*bent*chord.x);
      shift.x+=f*gust*h*breeze*chord.x;
      height+=f*stem*(chord.y-fold*(1.-.67*head)*(.116*chord.y+.716*chord.z));
    }
    p=root.xyz+vec3(shift.x,dot(bank.xy,shift)+height-.038,shift.y);
    // The stem is a curved centre line. Project its cross section normal
    // to its tangent. Expand subpixel strands, compensating their coverage,
    // so an oblique stem stays legible without flickering into isolated dots.
    vec2 dx=spin*filament.xz*reach+radial*.626*h+bent*(.246+1.1*t);
    dx.x+=gust*h*breeze*2.*t;
    float dy=stem*(filament.y*droop-1.432*t*position.y*fold*(1.-.67*head));
    vec3 tangent=vec3(dx.x,dot(bank.xy,dx)+dy,dx.y);
    vec3 widthAxis=cross(p-cameraPosition,tangent);
    float pixel=2.*d/(projectionMatrix[1][1]*screenHeight);
    float radius=filament.w*(.173+.242*root.w)*(.529+.471*smoothstep(.83,3.78,d));
    radius*=1.-coarse*(.573*low+.243*variation+.116);
    // Keep the projected root narrow where the collar enters a bank.
    float span=min(.006+.16*t,max(radius,min(.019,.693*pixel)));
    widthAxis*=inversesqrt(max(.00001,dot(widthAxis,widthAxis)));
    p+=edge*widthAxis*span;
    vec2 fn=(radial+.53*lean)*(.63+.19*variation)-bank.xy;
    N=normalize(vec3(fn.x,.813+.3*t,fn.y));
    float ao=.117+1.019*smoothstep(.091,.723,t);
    vec3 blade=tint*mix(vec3(.69,.97,.72),vec3(1.24,1.05,1.1),part);
    // Folded leaves dry against the soil. Keep the shaded collar below
    // the bright outer curl and the occasional upright seed heads.
    blade=mix(blade,vec3(.386,.277,.113)*(.47+.714*part),.52*low);
    col=blade*leaf.y*(1.+.076*edge)*ao+vec3(.026,.019,.011)*abs(leaf.z)*t;
    col+=vec3(.163,.116,.046)*stalk*smoothstep(.815,.95,t);
    col*=1.+.48*autumn;
    coverage=vec2(edge,keep*(.193+.807*min(1.,radius/span))*(1.-.154*coarse));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
// Soften the nearest blades against the 45 cm ground-level near plane.
// Reciprocal fragment W is positive eye-space depth in this perspective pass.
const tuftFragment=shared+yardLight+`
  varying vec2 coverage;
  varying vec4 lay;
  uniform vec3 craft;
  uniform float flying;
  varying vec3 col;
  void main(){
    vec3 ray=p-cameraPosition;
    // The main half-float render target is single-sampled. Filter the
    // thin silhouettes analytically before the final canvas resolve.
    float span=max(fwidth(coverage.x),.01);
    float edge=clamp((1.-abs(coverage.x))/span+.36,.0,1.);
    float alpha=(.308+.692*edge)*coverage.y*clamp(3.1/span,.691,1.);
    alpha*=smoothstep(.45,1.163,1./gl_FragCoord.w);
    if(alpha<.034)discard;
    // A small fold across each blade breaks up the uniform flat faces.
    float midrib=1.-smoothstep(.0,.23+.46*span,abs(coverage.x));
    float close=1.-smoothstep(.51,1.54,span);
    vec3 n=normalize(N+close*vec3(.46*coverage.x,.085*midrib,-.21*coverage.x));
    vec3 vein=col*(1.+close*(.16*coverage.x+.204*midrib-.124));
    float sunBleach=noise((p.xz+p.y*vec2(1.53,-.77))*24.86);
    vein*=.659+.663*sunBleach;
    // The wider, fallen stems carry several fine fibres along the
    // curve. Fade the individual strands once they approach a pixel.
    float fibres=(1.27+1.27*lay.y+.51*lay.w)*coverage.x+.211*sin(7.31*lay.z+lay.y*16.7);
    float resolved=1.-smoothstep(.193,.713,fwidth(fibres));
    float strand=sin(6.2832*fibres);
    float nest=lay.x*resolved;
    vein*=1.-nest*(.357*strand+.083);
    alpha*=1.-nest*.794*smoothstep(.13,.86,strand);
    vec3 shade=yardFactor(p);
    float tips=lay.w*smoothstep(.231,.714,lay.z)*lightMix.x;
    shade+=tips*.52*max(vec3(.0),vec3(.897)-shade);
    vec3 cured=pastureTint(vein)*mix(vec3(1.),vec3(1.097,.945,.828),lay.w*autumn);
    vec3 lit=surface(cured,n,.94)*shade*shipShadow(p,craft,flying);
    gl_FragColor=vec4(air(lit,normalize(ray),length(ray)),alpha);
    #include <colorspace_fragment>
  }
`

function leafFan(){
  const pos=[],leaf=[],filament=[],edges=[],bow=[],chord=[],indices=[],near=[],rnd=random(157109)
  let coarse=0
  for(let i=0;i<19;i++){
    const fine=i>=7,a=2.39996*i+rnd()*.61,x=Math.cos(a),z=Math.sin(a)
    const seed=i===17,low=!seed&&(i%4===1||i===6)
    const r=.056+.599*rnd(),bend=seed?.36:.211+1.36*rnd(),height=seed?1.357:(.746+.537*rnd())*(low?.578:1)
    const tint=.492+.824*rnd(),width=(seed?.006:low?.057:fine?.013:.0187)*(.623+.642*rnd())
    const twist=.574+.426*rnd(),turn=(rnd()-.5)*1.34
    const base=pos.length/3
    const stride=!seed&&i%3!==0?6:4
    const point=(t,side,j,head=1)=>{
      const along=r+bend*t*(.137+.591*t)
      const arc=seed?.17:low?2.461+.241*bend:.884+.247*bend,slope=seed?1.23:low?2.831:1.966
      const y=t*height*(slope-arc*t),dr=bend*(.137+1.182*t)
      const thick=width*head*(1-.621*t)*(.83+.27*twist+.16*t*turn)
      pos.push(x*along,y,z*along)
      filament.push(x*dr,height*(slope-2*arc*t),z*dr,thick)
      edges.push(side)
      leaf.push(t,tint,seed?2.13:low?-bend:bend,fine?1:0)
      // For each additional near vertex, store the displacement from
      // the curve to its coarse chord. In the shader horizontal reach
      // is cubic and the bent stem height includes a quartic term.
      const u=j<12?(j%stride)/stride:0,step=stride/12*(seed?.834:1)
      const a=t-step*u,b=t+step*(1-u)
      const d2=(1-u)*a*a+u*b*b-t*t
      const d3=(1-u)*a*a*a+u*b*b*b-t*t*t
      const d4=(1-u)*a**4+u*b**4-t**4
      const offset=bend*.591*d2,tip=.626*bend*(.137*d2+.591*d3)
      bow.push(x*offset,z*offset,x*tip,z*tip)
      chord.push(d2,-height*arc*d2,height*(slope*d3-arc*d4))
    }
    const end=seed?14:12
    for(let j=0;j<end;j++){
      const t=seed?(j<13?j*.0695:.899):j/12
      const scale=j===13?2.48:1
      point(t,-1,j,scale);point(t,1,j,scale)
    }
    point(seed?1.027:1,0,end)
    function stitch(list,skip){
      for(let i=0;i<end;){
        const j=seed&&i>=12?i+1:i+skip
        const s=base+2*i,t=base+2*j
        list.push(s,s+1,t)
        if(j<end)list.push(t,s+1,t+1)
        i=j
      }
    }
    stitch(indices,stride)
    stitch(near,1)
    if(!fine)coarse=indices.length
  }
  const far=indices.length
  indices.push(...near)
  const attributes={position:new T.Float32BufferAttribute(pos,3),edge:new T.Float32BufferAttribute(edges,1),
    leaf:new T.Float32BufferAttribute(leaf,4),filament:new T.Float32BufferAttribute(filament,4),
    bow:new T.Float32BufferAttribute(bow,4),chord:new T.Float32BufferAttribute(chord,3)}
  return {attributes,index:new T.Uint16BufferAttribute(indices,1),coarse,far}
}
function fieldPatches(scene,uniforms){
  const tiles=new Map(),point=new T.Vector3()
  function add(x,y,z,h,dx,dz,angle,swivel,lean,tint){
    // Small tiles along the denser southern bank and both porches stop a
    // low pass from switching the whole play yard into the nearest LOD.
    const fine=x>60&&x<91&&z>616&&z<631
    const yard=x>62&&x<104&&z>=631&&z<657
    const uphill=x>51&&x<63&&z>630&&z<643
    const west=x>706&&x<893&&z>444&&z<556
    const step=fine?3:yard?7:west?10:18
    const id=Math.floor(x/step)*1024+Math.floor(z/step)+(fine?1048576:yard?2097152:uphill?3145728:0)
    let tile=tiles.get(id)
    if(!tile){
      tile={root:[],bank:[],lean:[],tint:[],bounds:new T.Box3(),extent:new T.Box3()}
      tiles.set(id,tile)
    }
    tile.root.push(x,y,z,h)
    tile.bank.push(dx,dz,Math.cos(angle),Math.sin(angle))
    tile.lean.push(Math.cos(swivel)*lean,Math.sin(swivel)*lean)
    tile.tint.push(tint.r,tint.g,tint.b)
    tile.bounds.expandByPoint(point.set(x,y,z))
    // Visibility uses the largest bent leaf, including gust and the
    // vertical change over a sloping bank. LOD uses the roots alone.
    const reach=.114+h*(1.227+.913*lean),slope=reach*Math.hypot(dx,dz)
    tile.extent.expandByPoint(point.set(x-reach,y-.067-slope,z-reach))
    tile.extent.expandByPoint(point.set(x+reach,y+.049+2.32*h+slope,z+reach))
  }
  function finish(){
    const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:tuftVertex,fragmentShader:tuftFragment,
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor})
    const {attributes,index,coarse,far}=leafFan()
    const patches=[]
    for(const {bounds,extent,...attr} of tiles.values()){
      const geo=new T.InstancedBufferGeometry()
      for(const [key,values] of Object.entries(attributes))geo.setAttribute(key,values)
      geo.setIndex(index)
      geo.instanceCount=attr.root.length/4
      for(const [key,values] of Object.entries(attr)){
        geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(values),values.length/geo.instanceCount))
      }
      geo.boundingBox=extent
      geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere())
      const mesh=new T.Mesh(geo,material)
      mesh.name=bounds.min.x>500?'Mýrar · 草甸':'Hálsaból · 草甸'
      mesh.renderOrder=9
      scene.add(mesh);patches.push({mesh,bounds})
    }
    return camera=>{
      for(const {mesh,bounds} of patches){
        const geo=mesh.geometry,d=bounds.distanceToPoint(camera.position)
        mesh.visible=d<46
        if(d<3.51)geo.setDrawRange(far,index.count-far)
        else geo.setDrawRange(0,d<19?far:coarse)
      }
    }
  }
  return {add,finish}
}
