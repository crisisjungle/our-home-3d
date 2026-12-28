// The IPR 2009 polygons meet the projected eaves. The 2023 mesh places
// the walls 0.61–0.89 m further in. Distances are measured along the long
// edge, not the cardinal axes. The two corner frames share each arris.
import {frame,mix} from '../vitus/mesh.js'
import {maskOverhang} from './roof.js'

const W=[-557.264,-142.475],WL=[-548.49567,-141.96863]
const LS=[-544.86781,-152.74855],SE=[-531.37607,-145.66924]
const EN=[-519.23344,-167.35587],N=[-539.296,-178.948]
export const datum={
  E:[SE,EN,0,0,1.75],
  S:[LS,SE,0,0,1.1],
  N:[EN,N,818,0,1.1],
  W:[W,WL,0,944,1.55],
  L:[WL,LS,774,944,1.55],
}
const css='ESNWL'
const scale=45.1
const inset=scale/2
export const y=v=>29-v/scale
export const unroll=u=>inset+u*scale
export const rawUV=(u,v)=>[u/2048,v/2048]
export const sheets={}
for(const k of css){
  const [a,c,dx,dy,pitch]=datum[k],line=frame(a,c)
  const f=(u,v,d=0)=>line((u-inset)/scale,y(v),d)
  const key=k==='E'?'gromling':'returns'
  const uv=(u,v)=>[(dx+pitch*u)/2048,(dy+pitch*(v-('WL'.includes(k)?110:0)))/(k==='E'?1472:2048)]
  sheets[k]=Object.assign(f,{line,uv,key,k,left:inset,right:unroll(line.w)})
}

const marked=new WeakMap()
// Supersession is visual only. Survey, roof collision, surveyRelief,
// clayRidge and the ground triangles keep their original indices.
export function maskCollege(meshes,header){
  const ids=['76697','76583'].map(id=>header.features.findIndex(f=>f[0]===id))
  if(ids.some(i=>i<0))throw Error('Missing Malostranské náměstí 5/28 or 4/27')
  const sums=[0,0,0]
  for(const [host,key] of ['wall3','wall4'].entries()){
    const m=meshes[key]
    for(let i=0;i<m.owners.length;i++){
      // Both solids contain the same short party wall behind the
      // re-entrant corner. Otherwise its jutting edge divides the café.
      const joint=host===0&&m.owners[i]===ids[1]
      if(!joint&&m.owners[i]!==ids[host])continue
      const p=[0,1,2].map(j=>m.indices[i*3+j]*3)
      if(joint&&p.some(j=>!(Math.abs(m.position[j]+544.42)<.10&&
        m.position[j+2]>=-155.16&&m.position[j+2]<=-151.49)))continue
      if(host===1&&p.some(j=>m.position[j+2]<-151.51))continue
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
      sums[joint?2:host]++
    }
  }
  if(sums[0]!==13||sums[1]!==4||sums[2]!==2)throw Error('Check palace and café survey boundaries '+sums)
  maskOverhang(meshes,header,ids[0],sheets)
  marked.set(header,sums)
}
export const counts=header=>marked.get(header)

export const tone={
  limestone:[.425,.363,.282],carve:[.382,.307,.22],butter:[.66,.452,.258],
  marble:[.47,.44,.357],wood:[.085,.043,.026],ink:[.029,.024,.022],
  white:[.69,.683,.63],glass:[.072,.068,.065],oxide:[.082,.068,.057],
  tile:[.265,.078,.049],bronze:[.089,.067,.039],gilt:[.316,.232,.133],
}
// Grid distances follow the rectified elevations. U increases to the
// observer's right, V downwards. D is the outward depth in metres.
export function wall(b,f){
  const {uv,key}=f
  function plate(a,c,l,h,d=0,g=1,source=f,box,material=source.key){
    if(c-a<.001||h-l<.001)return
    const [x,y,X,Y]=box||[a,l,c,h]
    const pt=(s,t)=>f(mix(a,c,s),mix(h,l,t),d)
    const sample=(s,t)=>source.uv(mix(x,X,s),mix(Y,y,t))
    b.grid(material,Math.max(1,Math.ceil((c-a)/95)),Math.max(1,Math.ceil((h-l)/96)),pt,sample,g)
  }
  function solid(a,c,l,h,m,n,tint=tone.limestone){
    if(c-a<.001||h-l<.001||n-m<.0002)return
    b.prism('stone',f.line,(a-inset)/scale,(c-inset)/scale,y(h),y(l),m,n,tint)
  }
  function cross(a,c,l,h,m,n,tint){
    b.face('stone',f(a,l,m),f(c,h,m),f(c,h,n),f(a,l,n),tint)
  }
  function step(a,c,l,h,m,n,g=1,t=tone.carve){
    if(c-a<.001||h-l<.001||n-m<.0002)return
    plate(a,c,l,h,n,g)
    cross(a,c,l,l,m,n,t);cross(c,a,h,h,m,n,t)
    cross(a,a,l,h,m,n,t);cross(c,c,h,l,m,n,t)
  }
  function ribbon(a,c,points,shade=1){
    for(let i=1;i<points.length;i++){
      const [l,m]=points[i-1],[h,n]=points[i]
      if(l===h&&m===n)continue
      b.grid(key,Math.max(1,Math.ceil((c-a)/90)),1,
        (s,t)=>f(mix(a,c,s),mix(h,l,t),mix(n,m,t)),
        (s,t)=>uv(mix(a,c,s),mix(h,l,t)),(points[i][2]||1)*shade)
    }
  }
  // Sloped cornices, vaulted heads, and the side faces of shutters.
  function trace(points,lift,depth,g=1){
    for(let i=1;i<points.length;i++){
      const [a,l]=points[i-1],[c,h]=points[i]
      const [m,n]=depth
      b.face(key,f(a,l+lift,n),f(c,h+lift,n),f(c,h,n),f(a,l,n),g,
        [uv(a,l+lift),uv(c,h+lift),uv(c,h),uv(a,l)])
      cross(a,c,l,h,m,n,tone.marble)
      cross(c,a,h+lift,l+lift,m,n,tone.carve)
    }
  }
  const line=(a,c,r=.018,t=tone.oxide,sides=6)=>b.line('stone',f(...a),f(...c),r,sides,t)
  return {b,f,plate,solid,step,ribbon,cross,trace,line}
}
