import {organArch,organWeb,choirWeb,aisleMoulding} from './organ/vault.js'
import {aisleWindows} from './aisles/index.js'
import {meridian} from './aisles/meridian.js'
import {ambulatory} from './ambulatory/index.js'
import {footing,respond} from './bases.js'
import {capitals,halfPiers} from './capitals.js'
import {west} from './west.js'
import {westLamps} from './west-lamps.js'
import {bend,end,span,glazing} from './apse.js'
import * as T from 'three'
import {tau,workshop,line,arch,crown} from './stone.js'

import axial from './ambulatory/piers.json'
const bay=9.6,crossing=97.6,half=Math.PI/2
const gray=0xbcb3a5,gilt=0xb69961,dark=0x362c24
export function columnPlan(){
  const piers=[]
  // Fig. 1a, Coronelli et al.: 32 in the nave, 12 across the two arms,
  // four beside the choir, and four following the inner half-octagon.
  for(const s of [-1,1]){
    for(let i=1;i<=8;i++)for(let j=1;j<=2;j++)piers.push([1.6+bay*i,s*bay*j,j===1?'main':'side'])
    for(const x of [88,107.2])for(const z of [9.6,19.2,28.8])piers.push([x,s*z,z===9.6?'cross':'main'])
    for(const x of [116.8,126.4,134.4])piers.push([x,s*9.6,'main'])
    piers.push([140,s*axial.span,'main'])
  }
  return piers
}
function columns(group,mats,piers){
  for(const type of ['main','cross','side']){
    const k=workshop(mats,'束柱 '+type),side=type==='side'
    const R=type==='cross'?1.475:1.275
    const shoulder=side?15.45:17.5,top=side?16.8:31.2
    footing(k,R)
    // The lobes in the section of plate XXVI do not detach from the
    // central stone. An eight-lobed surface keeps shadows continuous.
    function shaft(lo,hi,r){
      const samples=[1,.996,.972,.929,.883,.865,.87,.891,.879,.865,.883,.929,.972,.996]
      k.grid('shaft',8*samples.length,7,(u,v)=>{
        const t=-u*tau,i=Math.round(u*samples.length*8)%samples.length
        const f=samples[i],d=r*f
        const gain=(.62+.37*Math.min(1,v*7,(1-v)*7))*(.68+(f-.865)*2.31)
        return [d*Math.cos(t),lo+(hi-lo)*v,d*Math.sin(t),2*u+.1875,(v*(hi-lo)+lo)/6.8,gain]
      },type==='cross'?0xe7e0d9:0xf3f1e8)
    }
    shaft(1.206,shoulder,R)
    if(side){
      k.lathe('stone',0,0,[[shoulder,R],[15.6,1.54],[15.66,1.4],[16.35,1.76],[16.48,1.86],[16.59,1.82],[16.78,1.95],[16.82,0]],16)
      for(let i=0;i<24;i++)k.lathe('stone',1.53*Math.cos(i*tau/24),1.53*Math.sin(i*tau/24),[[15.65,0],[16.04,.21],[16.3,.14],[16.53,0]],6,0xa29078)
    }else{
      shaft(23.96,top,R*.96)
      k.lathe('stone',0,0,[[30.63,R],[30.78,1.54],[31.06,1.62],[31.2,1.7],[31.3,.1]],8,gray)
    }
    k.finish(group,piers.filter(p=>p[2]===type).map(([x,z])=>new T.Matrix4().makeTranslation(x,0,z)))
  }
}
function vaults(k){
  const edges=new Set()
  // Heights differ on opposite edges of one web. Aisles spring at 16.8 m
  // and 24 m. The broad vault has a shallower curve above the clerestory.
  function web(poly,base,peak,main=false){
    const x=poly.reduce((s,p)=>s+p[0],0)/poly.length
    const z=poly.reduce((s,p)=>s+p[1],0)/poly.length
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length]
      const [dx,dz]=[b[0]-a[0],b[1]-a[1]]
      const len=Math.hypot(dx,dz),rise=peak-base
      const top=main?peak-(len<13?6:1):peak-.41
      const key=[a,b].map(([X,Z])=>[X.toFixed(2),Z.toFixed(2)].join(',')).sort().join(' ')+base
      const atOrgan=!main&&a[1]===9.6&&b[1]===9.6&&a[0]===107.2&&b[0]===116.8
      if(!edges.has(key)){
        edges.add(key)
        if(atOrgan)organArch(k)
        else arch(k,a,b,base,top,main?.53:.34,main?0xb6a793:gray)
        // On the west wall the end tie is concealed by masonry. In the
        // nave the visible tie across the wide span is above the impost.
        // Darafsh 67, 70 and 182 show the two west corner openings of
        // the transept uninterrupted, including the top narrative row.
        // The restoration slide at 11:51 also leaves V26 clear.
        // Hermoso Cuesta 01 and 02 show no tie across V38. The two
        // perpendicular ties still end inside the wall responds.
        const endLight=a[1]===b[1]&&(
          Math.abs(Math.abs(a[1])-38.4)<.01&&(Math.abs(x-83.2)<.01||a[1]<0&&Math.abs(x-112)<.01)||
          Math.abs(a[1]+28.8)<.01&&Math.abs(x-16)<.01)
        const hidden=a[0]===b[0]&&(a[0]===1.6||a[0]===end||a[0]===116.8&&Math.abs(a[1])>=28.8)
        // Neither oblique window carries a tie across its roundel.
        // The high stay in Zairon 65 belongs to the transverse bay.
        const eastLight=a[0]===end&&b[0]===bend
        if(!endLight&&!hidden&&!eastLight){
          // Across the two choir capitals the bar projects at 23.96–
          // 24.01 m in Zairon's short and long exposures (Chor 2 and
          // Chorrosette 3). Its ends disappear into the imposts.
          const central=a[0]===140&&b[0]===140&&base===24
          // The transverse stay at the last pier heads toward the
          // outward impost, offset from the foot of the engaged shaft.
          // Measured from Zairon Innen Chorfenster 5 and Ribeiro 2014.
          const last=a[0]===134.4&&b[0]===bend||b[0]===134.4&&a[0]===bend
          const y=atOrgan?23.54:last?23.629:central?23.978:main&&len>15?33.34:base-.26
          const endAt=([x,z])=>[last&&x===bend?138.57:x,y,z]
          k.rib('iron',[endAt(a),endAt(b)],atOrgan?.063:last?.051:.043,0x292320,6)
        }
      }
      const diagonal=Math.hypot(a[0]-x,a[1]-z)
      const surface=(u,v)=>{
        const t=Math.sin((1-v)*half),s=2*u-1
        const X=x+(a[0]+dx*u-x)*t,Z=z+(a[1]+dz*u-z)*t
        const h=base+crown(t,diagonal,rise)
        const y=h+(rise-(h-base))*(crown(s,len*.5,top-base)/(top-base))*(top-base)/rise
        return [X,y,Z,u,v,.93-.27*t**2-.14*Math.abs(s)]
      }
      if(main&&x===112&&z===0)choirWeb(k,surface,i)
      else if(atOrgan)organWeb(k,surface)
      else k.grid(main?'stone':'web',12,14,(u,v)=>{
        const [X,y,Z,U,V,K]=surface(u,v)
        if(!main)return [X,y,Z,U,V,K]
        // Warm western webs, with shadow along the diagonal ribs.
        // Keep the dark ribs themselves separate from the infill.
        const west=1-T.MathUtils.smoothstep(X,18.,37.6)
        const returnLight=1+west*(1.88-.65*Math.abs(2*U-1))
        return [X,y,Z,X/3.5,Z/3.5,K*returnLight]
      },main?0xe6cbac:0xf7e5cb)
      if(!main&&x===112&&Math.abs(z-14.4)<.001&&i<2)aisleMoulding(k,surface,i)
      k.rib('stone',line(14,t=>surface(0,t).slice(0,3)),main?.32:.205,0x8f7d65)
      if(main&&len<13){
        // Thin compound rib around each diagonal.
        k.rib('stone',line(14,t=>{const [X,y,Z]=surface(0,t);return [X,y-.26,Z]}),.106,0xb8a48e)
      }
    }
    k.lathe('stone',x,z,[[peak-.62,.1],[peak-.44,.46],[peak-.2,.46],[peak,.36]],10,0xb79e78)
    k.lathe('gold',x,z,[[peak-.67,.012],[peak-.5,.22],[peak-.42,.2]],10,gilt)
  }
  const rect=(x1,x2,z1,z2,base,peak,main)=>web([[x1,z1],[x2,z1],[x2,z2],[x1,z2]],base,peak,main)
  for(let i=0;i<=8;i++){
    const x=1.6+i*bay
    rect(x,x+bay,-9.6,9.6,31.2,45.6,true)
    for(const s of [-1,1]){
      rect(x,x+bay,9.6*s,19.2*s,24,31.2)
      if(i<8)rect(x,x+bay,19.2*s,28.8*s,16.8,24)
    }
  }
  for(const s of [-1,1]){
    for(let i=1;i<=3;i++){
      const z=i*bay*s
      rect(88,107.2,z,z+bay*s,31.2,45.6,true)
      if(i>1)rect(78.4,88,z,z+bay*s,24,31.2)
      rect(107.2,116.8,z,z+bay*s,24,31.2)
    }
    rect(116.8,126.4,9.6*s,19.2*s,24,31.2)
    web([[126.4,s*9.6],[134.4,s*9.6],[bend,s*19.2],[126.4,s*19.2]],24,31.2)
    web([[134.4,s*9.6],[140,s*axial.span],[end,s*span],[bend,s*19.2]],24,31.2)
  }
  rect(107.2,116.8,-9.6,9.6,31.2,45.6,true)
  rect(116.8,126.4,-9.6,9.6,31.2,45.6,true)
  rect(126.4,134.4,-9.6,9.6,31.2,45.6,true)
  web([[134.4,-9.6],[140,-axial.span],[140,axial.span],[134.4,9.6]],31.2,45.6,true)
  web([[140,-axial.span],[end,-span],[end,span],[140,axial.span]],24,31.2)
}
function jamb(k,a,b,base,archHeight,upper,top,tint=0xc6b8a8){
  const len=Math.hypot(a[0]-b[0],a[1]-b[1])
  k.grid('stone',20,4,(u,v)=>{
    const y0=base+crown(2*u-1,len/2,archHeight-base)
    const y1=upper+crown(2*u-1,len/2,top-upper)
    const y=y0+(y1-y0)*v
    return [a[0]+(b[0]-a[0])*u,y,a[1]+(b[1]-a[1])*u,u*len/3.4,y/4,.72+.24*Math.sin(v*Math.PI)]
  },tint)
}
function lancet(k,key,x,z,angle,w,bottom,h,count=3,brightness=0xfff7e9){
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const at=(dx,y,front=0)=>[x+dx*cs+front*sn,y,z+dx*sn-front*cs]
  const r=w/2,cap=.72*w,root=bottom+h-cap
  k.grid(key,16,3,(u,v)=>{
    const y=bottom+v*(h-cap+crown(u*2-1,r,cap))
    return [...at((u-.5)*w,y),u,(y-bottom)/h]
  },brightness)
  for(let i=0;i<=count;i++){
    const dx=-r+i*w/count,hi=root+crown(dx/r,r,cap)*.57
    const major=i===0||i===count
    k.rib('stone',[at(dx,bottom-.12,.05),at(dx,hi,.05)],major?.21:.055,major?0x997f6c:0x61554d)
    if(major)k.rib('stone',[at(dx*1.08,bottom,.11),at(dx*1.08,root,.11)],.13,0xd8c4a7)
  }
  k.rib('stone',line(18,u=>at((2*u-1)*r,root+crown(u*2-1,r,cap),.045)),.16,0xaa907b)
  k.rib('stone',[at(-r-.18,bottom,.13),at(r+.18,bottom,.13)],.16,0xd2c4ad)
}
function walls(k){
  // Dorsal glazing: the choir's rose is visible over the ciborium.
  for(const s of [1,-1]){
    for(let i=0;i<=8;i++){
      const x=1.6+bay*i,X=x+4.8
      jamb(k,[x,9.6*s],[x+bay,9.6*s],24,30.79,31.2,39.6)
      lancet(k,'dome',X,9.48*s,0,2.1,33.2,5.06,3)
      if(i<2)westLamps(k,i,s,X)
      else for(const j of [-1,1]){
        k.lathe('iron',X+j*3.07,s*9.43,[[28.73,.14],[28.91,.16],[29.04,.04]],7,0x363433)
        k.lathe('lit',X+j*3.07,s*9.43,[[28.67,.03],[28.81,.15],[28.86,.05]],7)
        // Directed pairs under the gallery, registered against mn53L.
        const xx=X+j*2.94
        for(const d of [-1,1]){
          const z=(8.964+d*.165)*s
          k.rib('iron',[[xx,29.64,9.566*s],[xx,29.687,z]],.055,0x3c382f)
          k.lathe('iron',xx,z,[[29.438,.161],[29.784,.136],[29.811,.003]],9,0x393736)
          k.lathe('lit',xx,z,[[29.39,0],[29.419,.126],[29.454,.116]],9)
        }
      }
      if(i===8)continue
      jamb(k,[x,19.2*s],[x+bay,19.2*s],16.8,23.59,24,30.79)
      if(i>0)respond(k,x,s)
      if(i===7)respond(k,x+bay,s)
      if(s<0&&i===0){
        // The meridian turns up this wall. Keep the brass visible all
        // the way down to the joint, including the skirting course.
        for(const [a,b] of [[x,meridian.x-.183],[meridian.x+.183,x+bay]])
          k.box('ashlar',(a+b)/2,.013,28.786*s,b-a,.546,.183,0xc1bbb0)
      }else if(s>0||i!==4)k.box(s>0&&i<5?'lowerWall':'ashlar',X,.013,28.786*s,bay,.546,.183,0xc1bbb0)
    }
    for(const x of [88,107.2]){
      for(let i=1;i<4;i++){
        const z=bay*i*s
        jamb(k,[x,z],[x,z+bay*s],24,30.79,31.2,39.6)
        lancet(k,'dome',x+(x<97?.12:-.12),z+4.8*s,half,2.1,33.2,5.06)
      }
    }
    for(const x of [78.4,116.8]){
      const side=x<97?-1:1
      const z0=side===1?19.2:28.8
      for(let i=z0;i<38;i+=9.6){
        k.box('ashlar',x+.32*side,0,(i+4.8)*s,.64,32,bay)
      }
    }
    // Angled chapels use their own glazing. All adjacent windows use the Veneranda Fabbrica numbers.
    k.box('ashlar',126.6,0,19.58*s,20.4,31.2,.72)
    ambulatory(k,s)
    for(const [x,X] of [[107.2,116.8],[116.8,126.4],[126.4,134.4]]){
      jamb(k,[x,9.6*s],[X,9.6*s],24,30.79,31.2,39.6)
      lancet(k,'dome',(x+X)/2,9.48*s,0,2.24,33,5.26)
    }
    jamb(k,[134.4,s*9.6],[140,s*axial.span],24,30.79,31.2,39.6)
  }
  jamb(k,[140,-axial.span],[140,axial.span],24,30.79,31.2,39.6)
  glazing(k)
  west(k)
}
function cupola(k){
  
  for(let i=0;i<4;i++){
    const t=i*half
    const pt=(off,level=9.6)=>[crossing+Math.cos(t)*level-Math.sin(t)*off,Math.sin(t)*level+Math.cos(t)*off]
    const a=pt(-9.6),b=pt(9.6)
    arch(k,a,b,31.2,44.6,.72)
    jamb(k,a,b,31.2,44.6,49.6,51.5,0x9b8974)
    k.rib('iron',[[a[0],31,a[1]],[b[0],31,b[1]]],.075,dark)
    // Squinches spanning the corners of the square below the eight facets.
    const c=pt(3.98),d=pt(9.6,3.98)
    k.quad('stone',[c[0],45.3,c[1]],[d[0],45.3,d[1]],[b[0],34,b[1]],[b[0],34,b[1]],gray)
    arch(k,c,d,44,48.7,.27)
  }
  for(let i=0;i<8;i++){
    const t=i*tau/8,cs=Math.cos(t),sn=Math.sin(t)
    const p=(u,r,y)=>[crossing+cs*r-sn*(u-.5)*.828427*r,y,sn*r+cs*(u-.5)*.828427*r]
    k.grid('stone',8,13,(u,v)=>{
      const a=v*half
      return [...p(u,9.6*(1-.984*Math.pow(v,1.76)),45.4+19.4*Math.sin(a)),u*2,v*4,.76+.23*Math.sin(u*Math.PI)]
    },0xe2be92)
    k.rib('stone',line(12,v=>p(0,9.6*(1-.984*v**1.76),45.4+19.4*Math.sin(v*half))),.32,0x9c7a50)
    lancet(k,'dome',crossing+cs*8.62,8.62*sn,t+half,3.51,48.87,4.62)
  }
  k.lathe('gold',crossing,0,[[63.7,0],[64.33,.97],[64.81,1]],8,gilt)
  k.rib('iron',[[116.8,45.3,0],[116.8,43.57,0]],.028,dark)
  // Suspended red light and rays marking the position of the Holy Nail.
  k.lathe('lit',116.8,0,[[42.7,.08],[43.2,.54],[43.72,.09]],12,0xfd4318)
  for(let i=0;i<32;i++){
    const t=tau*i/32,d=i%2?1.62:2.12
    k.rib('gold',[[116.8,43.2,0],[116.8,43.2+Math.sin(t)*d,d*Math.cos(t)]],.064,0xa25720,4)
  }
}
export function shell(group,mats,piers){
  columns(group,mats,piers)
  capitals(group,mats,piers)
  const k=workshop(mats,'拱券与铁拉杆')
  vaults(k);walls(k);halfPiers(k);cupola(k);aisleWindows(k)
  k.finish(group)
}
