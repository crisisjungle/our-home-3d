import {frame,mix,TAU} from '../vitus/mesh.js'
import {bays,banks,stations,piers,capital,cornice,naveRadius,period} from './plan.js'
import {samples,half,pi,wall,relief,arch,profilePier,colonnade,radial,trim,wave,clamp,arc,doorway,mensa} from './architecture.js'

export function pavement(b){
  const x0=1.78,x1=63.68
  const w=period*10,h=period*2
  const uv=(u,v,p)=>[(23.54-p[0])/w,(.21+p[2])/h]
  // One continuous bedding joint across the whole central aisle.
  b.grid('paving',318,108,(u,v)=>[mix(x0,x1,u),0,mix(-15.33,15.33,v)],uv,
    (u,v,p)=>1-.16*clamp((Math.abs(p[2])-4.8)/2))
  for(const x of bays)for(const s of [-1,1]){
    // Curved boundary and the finer rhombic stonework beyond it,
    // individually clipped to each aisle opening.
    const edge=u=>8.34-.38*arc((2*u-1)*1.056)
    const point=(u,v)=>[x+8.5*(u-.5),.009,s*mix(edge(u),13.58,v)]
    b.grid('chapelStone',68,34,point,(u,v,p)=>{
      const a=(x-p[0])/.404
      return [a,(p[2]-s*8.)/.454-.5*a]
    },.86)
    b.grid('altarStep',68,2,(u,v)=>[x+8.5*(u-.5),.015,s*(edge(u)-.179*v)],
      (u,v)=>[u*8,v],.734)
  }
}

function pew(b,x,z,length,depth,count,chapel=false){
  const edges=[z-length/2,z+length/2]
  const w=depth/count
  b.box('walnut',x+depth/2,0,z,depth+.093,.102,length+.126,.82)
  for(let i=0;i<=count;i++){
    const xp=x+i*w
    const end=i===0||i===count
    // The intermediate backs do not close down to the floor. At the
    // front and rear of a bank there is a solid recessed oak panel.
    const a=frame([xp,z-length/2],[xp,z+length/2])
    if(end){
      b.prism('pewFront',a,0,length,.114,.923,-.044,.044,.86)
      for(const y of [.128,.204,.742,.859])b.box('walnut',xp,y,z,.134,.042,length+.038,.88)
      for(const edge of edges)b.box('walnut',xp,.118,edge,.134,.784,.078,.98)
    }else{
      b.prism('pewFront',a,0,length,.476,.897,-.044,.043,.95)
      b.prism('seat',a,0,length,.437,.482,-.096,.05,.969)
    }
    // Worn reading ledge and the narrow bevel at its polished edge.
    const rim=xp+.018
    b.box('walnut',rim,.873,z,.199,.048,length+.038,.951)
    b.grid('wood',3,13,(u,v)=>[rim+.228*(u-.5),.929-.032*u,z-length/2+length*v],undefined,1.064)
    b.line('walnut',[rim-.115,.923,edges[0]],[rim-.115,.923,edges[1]],.017,5,.93)
    for(const edge of edges){
      const side=edge<z?-1:1
      b.box('walnut',xp,.104,edge,.146,.783,.086,.906)
      if(chapel&&i<count){
        const f=frame([xp-.203,edge+side*.091],[xp+.514,edge+side*.091])
        relief(b,'carvedBench',f,.098,.94,(u,v)=>side*(.019+.052*arc(2*u-1)),.734,16,21)
      }else{
        const contour=[[.104,-.124,.163],[.141,-.145,.182],[.215,-.122,.172],
          [.376,-.108,.132],[.535,-.098,.128],[.593,-.108,.144],
          [.637,-.143,.159],[.707,-.146,.135],[.765,-.091,.086],
          [.817,-.089,.071],[.88,-.094,.096]]
        for(const rev of [-1,1]){
          b.grid('walnut',1,contour.length-1,(u,v,i,j)=>{
            const [y,l,r]=contour[j]
            return [xp+mix(l,r,u),y,edge+rev*.058]
          },undefined,1.08)
        }
        for(const k of [1,2])b.grid('walnut',1,contour.length-1,(u,v,i,j)=>{
          const row=contour[j]
          return [xp+row[k],row[0],edge+mix(-.058,.058,u)]
        },undefined,.968)
      }
    }
    if(i===count)continue
    b.prism('seat',a,.024,length-.024,.426,.484,-.404,.006)
    b.prism('walnut',a,.05,length-.05,.192,.242,-w+.061,-w+.251)
    for(const edge of edges){
      b.box('walnut',xp+.249,.108,edge,.103,.36,.069)
      b.line('walnut',[xp+.035,.504,edge],[xp+.362,.504,edge],.041,6,.974)
    }
  }
}

function retable(b,x,s,i){
  const key=(s<0?['aloysius','ignatius','michael']:['catherine','xavier','nepomuk'])[i]
  const f=frame([x,s*11.28-2.388],[x,s*11.28+2.388])
  // The bodies, secondary columns and cloth are parts of the same
  // photographed retable. They must not become free-standing paintings.
  relief(b,key,f,.34,9.27,(u,v)=>{
    const shaft=Math.exp(-(((Math.abs(u-.5)-.326)*21)**2))
    return .09+.28*shaft+.052*wave(v)+.18*clamp((.25-v)*18)
  },1.07,68,56)
  for(const u of [.056,.944]){
    const [px,pz]=f.plan(f.w*u,.18)
    b.lathe('roseDark',px,.35,pz,[[0,.15],[1.24,.18],[1.32,.24],[1.48,.17],
      [5.9,.141],[6,.185],[6.3,.214],[6.43,.181]],12,1.03)
    b.post('goldDust',px,pz,.227,6.38,6.72,12)
  }
  mensa(b,key,f,.337,1.55,1.104,.119,2.869)
  for(let j=0;j<2;j++){
    b.prism('altarStep',f,.166+j*.096,f.w-.166-j*.096,j*.171,(j+1)*.171,-.02,1.47-j*.294)
  }
}


// Location of the lunette cut into each of the three intersecting vaults.
// The six galleries spring from the same stations as the chapel openings
// below. Upper arch and mural share the vertices of their adjoining rims.
const reveal=3.15
const railPoint=u=>.071+.145*Math.cos(TAU*u)-.118*Math.cos(2*TAU*u)
const railDepth=x=>8.15-railPoint(.5+x/(2*reveal))
const high=(x,c)=>cornice+4.072*arc((x-c)/reveal)
function vaultEnd(x,c){
  const h=high(x,c),r=naveRadius(x)
  return [h,Math.sqrt(Math.max(0,r*r-((h-cornice)*.85)**2))]
}

function aisleArch(b,c,s,upper){
  const edge=c-reveal
  const summit=upper?4.072:2.82
  const spring=upper?cornice:7.18
  const ceiling=upper?20.51:10.46
  const inset=upper?2.14:1.356
  const y=x=>spring+summit*arc((x-c)/reveal)
  const get=(x,h,d=0)=>{
    const z=upper?vaultEnd(x,c)[1]:railDepth(x-c)
    return [x,h,s*(z+d)]
  }
  const n=60
  const faceX=u=>edge+u*2*reveal
  const point=(u,v)=>get(faceX(u),y(faceX(u)),inset*v)
  // In the lower arcade the spandrel follows the undulating balcony,
  // instead of a separate flat arch cutting through the rail.
  if(!upper){
    for(const d of [0,inset]){
      b.grid('rose',n,5,(u,v)=>{
        const x=faceX(u)
        return get(x,mix(y(x),ceiling,v),d)
      },(u,v)=>[u*2.36,v],1.03)
    }
  }else{
    b.grid('cream',n,8,(u,v)=>{
      const x=faceX(u)
      return get(x,mix(y(x),ceiling+.18,v),inset)
    },(u,v)=>[u*1.95,v],.991)
  }
  b.grid(upper?'buff':'ivory',n,16,point,(u,v)=>[u*3.05,v],.863)
  const profile=upper?
    [[0,0],[.059,-.041,'ivory'],[.12,-.064,'buff'],[.195,-.061,'rose'],
     [.239,-.131,'buff'],[.272,-.124,'ivory'],[.33,-.076,'roseDark'],[.447,.026,'buff']]:
    [[0,0],[.034,-.068,'roseDark'],[.117,-.081,'roseFrieze'],[.18,-.094,'roseDark'],
     [.24,-.125,'roseFrieze'],[.275,-.127,'roseDark'],[.34,-.02,'roseFrieze'],[.36,.03,'ivory']]
  for(let j=1;j<profile.length;j++){
    const [r0,d0]=profile[j-1],[r1,d1,key]=profile[j]
    b.grid(key,n,1,(u,v)=>{
      const a=2*u-1
      const r=mix(r0,r1,v)
      const x=c+a*reveal
      const p=get(x,y(x)+r*arc(a),mix(d0,d1,v))
      p[0]+=a*r
      return p
    },(u,v)=>[u*3,v],1.01)
  }
  // The underside follows the same course to the recessed chapel ceiling.
  for(const [k,d,width] of [['rose',.278,.047],['buff',.396,.041],['roseDark',.91,.028]]){
    b.rail(k,samples(n,t=>point(t,d)),width,7)
  }
  for(const x of [edge,c+reveal]){
    const a=x<c?c-4.25:c+4.25
    b.grid(upper?'cream':'rose',14,7,(u,v)=>{
      const X=mix(x,a,u)
      const depth=upper?vaultEnd(X,c)[1]:railDepth(x-c)
      return [X,mix(spring,ceiling+.08,v),s*depth]
    },(u,v)=>[u,v])
  }
}

function gallery(b,center,s,i){
  const a=center-4.25,c=center+4.25
  const inner=8.15,outer=13.54
  const side=radial(s*half,inner,8.5,center,0)
  const aperture=side.sub(4.25-reveal,4.25+reveal)
  const x=center
  aisleArch(b,x,s,false)
  aisleArch(b,x,s,true)
  const crown=aperture.sub(aperture.w/2-.674,aperture.w/2+.674,railPoint(.5)+.127)
  relief(b,'galleryCrest',crown,9.888,10.627,(u,v)=>.092*arc(2*u-1),1.03,12,7,
    (u,v)=>[u,clamp(v+.318*(.5-u))])
  for(let k=0;k<2;k++){
    const u=k?7.4:0
    b.prism('scagliola',side,u,u+1.11,0,16.328,-1.43,.048,.96,[1.31,9.4])
    b.prism('roseDark',side,u-.012,u+1.103,0,.72,-1.56,.062)
    b.prism('rose',side,u-.016,u+1.137,.72,2.3,-1.56,.08)
    // Profiled shafts against the side walls rather than isolated
    // round posts. The cornice is deep enough to join the arch spring.
    const q=k?7.61:.89
    const pier=side.sub(q-.201,q+.201)
    b.prism('green',pier,0,pier.w,0,7.26,-1.62,.24,1.,[.56,6.48])
    b.prism('rose',pier,-.068,pier.w+.068,0,.704,-1.621,.289)
    b.prism('ivory',pier,-.066,pier.w+.066,.701,.815,-1.63,.308)
    b.prism('corona',pier,-.118,pier.w+.118,6.55,7.01,-1.65,.285,.925)
    const bracket=side.sub(q-.362,q+.362)
    for(const [y,h,d,key]of [[7.01,.081,.34,'ivory'],[7.08,.161,.37,'roseFrieze'],
      [7.238,.071,.474,'roseDark'],[7.302,.117,.444,'roseFrieze'],[7.419,.041,.478,'roseDark']]){
      b.prism(key,bracket,0,bracket.w,y,y+h,-1.7,d,1.)
    }
    const neck=side.sub(q-.347,q+.347)
    b.prism('buff',neck,0,neck.w,11.24,15.97,-1.67,.21,.97,[.918,4.74])
    b.prism('corona',neck,-.085,neck.w+.085,15.17,15.84,-1.76,.285,.94)
    b.prism('buff',neck,-.132,neck.w+.132,15.82,16.22,-1.89,.413,.99)
  }
  const base=10.46
  b.grid('rose',60,3,(u,v)=>[
    center+2*reveal*(u-.5),base-.047,s*mix(8.15-railPoint(u),outer,v)
  ],(u,v)=>[u*2.37,v*2],.857)
  b.grid('altarStep',60,4,(u,v)=>[
    center+2*reveal*(u-.5),base,s*mix(8.15-railPoint(u),outer,v)
  ],(u,v)=>[u*2,v*2],.816)
  for(let j=0;j<9;j++){
    const v=j/9,w=(j+1)/9
    const sub=frame(aperture.plan(v*aperture.w,railPoint(v)),aperture.plan(w*aperture.w,railPoint(w)))
    colonnade(b,sub,base,.874,2)
    b.prism('rose',sub,0,sub.w,base-.069,base,-.082,.132)
    b.prism('roseFrieze',sub,0,sub.w,base+.834,base+.918,-.14,.162)
  }
  const outerFrame=radial(s*half,outer,8.5,center,0)
  wall(b,'cream',outerFrame,0,21.05,0,.892,[2.96,7.92])
  // South windows open onto the square. The north side looks over
  // the courtyard. Photograph i85 confirms the arch above St Michael.
  // In the gallery view i91 the lower south sill is substantially
  // higher than the aperture photographed on the courtyard side.
  const low=s>0?[4.055,7.769]:[3.24,8.34]
  for(const [lo,hi] of [low,[11.58,16.08]]){
    const window=outerFrame.sub(2.901,5.599)
    for(let k=0;k<2;k++){
      const sideWall=outerFrame.sub(k?5.6:1.57,k?6.93:2.9)
      wall(b,'green',sideWall,lo-2.36,hi+1.21,.018,.96)
      const shaft=sideWall.sub(.35,.91)
      b.prism('green',shaft,0,shaft.w,lo-2.618,hi-.048,-.07,.209,1.01,[1.,7.03])
      b.prism('corona',shaft,-.1,shaft.w+.1,hi-.49,hi+.021,-.084,.259,.909)
      b.prism('roseDark',shaft,-.16,shaft.w+.16,hi+.03,hi+.217,-.08,.31)
      b.prism('buff',shaft,-.217,shaft.w+.217,hi+.214,hi+.307,-.08,.348)
    }
    wall(b,'window',window,lo,hi,.025)
    for(const u of [0,window.w])b.prism('ivory',window,u-.12,u+.12,lo-.15,hi,-.01,.31)
    b.prism('ivory',window,-.21,window.w+.21,lo-.19,lo,.012,.35)
    const bow=samples(28,t=>window(window.w/2-1.357*Math.cos(t*pi),hi+1.13*Math.sin(t*pi),.24))
    b.rail('ivory',bow,.124)
    b.grid('window',30,6,(u,v)=>window(window.w*u,hi+1.13*v*Math.sqrt(4*u*(1-u)),.03),
      (u,v)=>[u,.78+v*.22])
  }
  const sill=outerFrame.sub(2.901,5.599)
  wall(b,'northPanel',sill,.08,low[0]-.033,.021,1.04)
  if(s===1){
    if(i===1)doorway(b,outerFrame.sub(3.71,4.82,.044),.002,2.32)
    else b.prism('walnut',outerFrame,3.24,5.22,.002,1.07,0,.39)
  }
  for(const p of [a,c]){
    const east=p===c
    const start=east?-.18:.18
    b.box('cream',p+start,0,s*11.51,.83,20.87,4.66,.76,[1.52,5])
    if(!east){
      const confessional=radial(pi,-1.162,2.65,p,s*11.35)
      wall(b,'confessional',confessional,0,3.83,.021,1.17)
      b.prism('walnut',confessional,0,2.65,0,3.55,-.58,0,.7)
    }
  }
  retable(b,c-.89,s,i)
  for(let j=0;j<2;j++)pew(b,center-1.58+j*.88,s*11.37,1.96,.74,1,true)
  const art='gallery'+(i+(s>0?3:0))
  const mural=i===0&&s===1?'chapelFresco':i===2&&s===-1?'michaelVault':'cream'
  for(const upper of [true,false]){
    // Keep the painted underside continuous right to the archivolt.
    // The strip starts at the *same* x,y,z course as its adjacent arch.
    const edges=(u,v)=>{
      const X=x+reveal*(2*u-1)
      const a=arc(u*2-1)
      const [start,d]=upper?vaultEnd(X,x):[7.18+2.82*a,railDepth(X-x)]
      const end=upper?16.18+2.78*a:7.18+2.343*a
      return [X,mix(start,end,v)+(upper?1.08:.393)*a*arc(v*2-1),
        s*mix(d+(upper?2.14:1.356),outer,v)]
    }
    b.grid(upper?art:mural,60,22,edges,(u,v)=>[1-u,s===1?1-v:v],.966)
    for(const k of [0,1]){
      const point=edges(k,0)
      const f=frame([point[0],point[2]],[point[0],s*outer])
      if(upper){
        wall(b,'green',f,base,point[1]+.032,.0,.843,[1.249,5.79])
        arch(b,f.sub(.046,f.w-.046),15.432,16.84,18.03,.24,
          {band:'cream',lintel:'buff',soffit:'cream',fillet:'ivory'},.142)
      }
      // Close the short strip between the soffit and the vertical return.
      b.grid('cream',2,6,(u,v)=>[
        point[0],mix(upper?15.88:7.0,upper?20.34:10.43,v),s*mix(Math.abs(point[2]),outer,u)
      ],(u,v)=>[u,v],.967)
    }
  }
  const cord=samples(32,t=>aperture(aperture.w*t,.94-.18*Math.sin(t*pi),.13))
  b.rail('brass',cord,.012,5)
}

function shaft(b,p){
  const {s,i}=p
  const x=p.x,z=p.z
  b.box('roseDark',x,0,z+s*.88,2.06,.72,2.46,.83,[1.34,1.21])
  b.box('rose',x,.72,z+s*.88,2.06,1.84,2.46,.91,[1.16,1.42])
  b.box('scagliola',x,2.56,z+s*.88,2.02,13.57,2.46,.861,[1.15,9.71])
  for(const side of [-1,1]){
    const section=frame([x,s*(Math.abs(z)-1.074)],[x+side*1.32,s*(Math.abs(z)+.049)])
    const f=side*s<0?section:section.sub(section.w,0)
    profilePier(b,f,1.16,capital,.992)
    b.line('gilt',f(0,2.6,.047),f(f.w,2.6,.047),.037)
  }
  const inset=radial(s*half,Math.abs(z)-1.065,.682,x,0)
  // Concave green marble panel immediately below each figure.
  wall(b,'pedestal',inset,.804,2.109,.117,1.14)
  for(const d of [0,inset.w])b.prism('rose',inset,d-.059,d+.059,.738,2.14,-.18,.146)
  trim(b,inset,.718,[[0,.153],[.128,.152,'roseDark'],[.175,.113]])
  if(i===3){
    const f=radial(s*half,Math.abs(z)-.78,2.62,x,0)
    profilePier(b,f,1.883,capital)
  }
}

// Lascar 4504593312 locates the low votive stand against the rear of
// the first southern pew block. The closer 4501479027 shows the tray,
// thin terracotta candles and the staggered heights of the flames.
function votives(b) {
  const x=banks[0][0]-.402,z=2.48
  for(const dz of [-.83,.83])b.box('walnut',x,0,z+dz,.342,.641,.059)
  b.box('pewFront',x-.067,.024,z,.083,.625,1.714,.893)
  b.box('pewFront',x,.642,z,.426,.052,2.087,.986)
  b.box('seat',x,.691,z,.312,.094,.58,.896)
  b.grid('votiveBed',9,5,(u,v)=>[x+.264*(u-.5),.789,z+.533*(v-.5)],(u,v)=>[u*5,v*6],1.18)
  for(const d of [-1,1]){
    b.box('metalTray',x+.145*d,.767,z,.024,.041,.579)
    b.box('metalTray',x,.767,z+.278*d,.308,.041,.023)
  }
  const points=[
    [-.203,.149],[-.172,.209],[-.131,.109],[-.061,.146],[.008,.127],[.072,.117],[.149,.144],
    [-.21,.052],[-.152,.057],[-.116,.042],[-.091,.063],[-.04,.038],[-.014,.069],
    [.022,.044],[.077,.052],[.117,.044],[.172,.045],
  ]
  for(const [i,[dz,h]]of points.entries()){
    const a=x+(i<7?.071:-.038)+.017*Math.cos(i*1.49)
    const c=z+dz,top=h+.788
    b.post('votiveWax',a,c,.0058,.787,top,7)
    b.post('metalTray',a,c,.0014,top,top+.005,5)
    b.lathe('wick',a,top+.004,c,[[0,0],[.0023,.0041],[.009,.0059],[.016,.0047],[.028,0]],7)
  }
}

export function nave(b){
  votives(b)
  for(const p of piers)shaft(b,p)
  for(const s of [-1,1]){
    bays.forEach((x,i)=>gallery(b,x,s,i))
    for(const [a,c,count,end]of banks)pew(b,a,s*(end+1.23)/2,end-1.23,c-a,count)
  }
  // Stefan's construction cuts three intersecting vault surfaces at
  // the planes of the four piers. Muchka gives 17 m across and a 10 m
  // rise above the cornice. The mural remains continuous at the cuts.
  for(const [i,c]of bays.entries()){
    const step=u=>c+(u<=.125?-4.25+8.8*u:u>=.875?4.25-8.8*(1-u):8.4*(u-.5))
    b.grid('kracker',80,96,(u,v)=>{
      const x=step(u),r=naveRadius(x)
      const start=Math.asin((high(x,c)-cornice)*.85/r)
      const a=mix(start,pi-start,v)
      return [x,cornice+r/.85*Math.sin(a),-r*Math.cos(a)]
    },(u,v,p)=>[v,1-(p[0]-stations[0])/25.5],.943)
  }
}
