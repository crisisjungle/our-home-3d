// The two choir piers framing the Raza. The small figures have individual
// bodies, including folded cloth on the wings, and are separate from the
// corbels. UVs in the western half use the 132 mm registration while the
// 61 mm photograph constrains the centres and the coronet on both sides.
import * as T from 'three'
import piers from './piers.json'
import bodies from './choirFigures.bin'
import {workshop,line,tau} from '../stone.js'

const project=([x,y,z])=>{
  const eye=piers.projection
  const f=([a,b,c,d])=>a*x+b*y+c*z+d
  const w=f(eye[2])
  const u=4*f(eye[0])/w,v=4*f(eye[1])/w
  const clamp=(t,b)=>Math.min(b-1,Math.max(1,t))
  return [(clamp(u-(z<0?0:2220),1024)+(z<0?0:1024))/2048,1-clamp(v-240,2148)/2148]
}
function statues(mats,group){
  const rd=new DataView(bodies.buffer,bodies.byteOffset,bodies.byteLength)
  const n=rd.getUint32(0,true),f=rd.getUint32(4,true)
  if(n>=65536||!n||8+6*(n+f)!==bodies.byteLength)throw Error('Invalid choir figures')
  const source=new Int16Array(bodies.buffer,bodies.byteOffset+8,n*3)
  const tri=new Uint16Array(bodies.buffer,bodies.byteOffset+8+n*6,f*3)
  const xyz=new Float32Array(3*n),uv=new Float32Array(2*n),rgb=new Float32Array(3*n)
  for(let i=0;i<n;i++){
    const x=140-source[i*3+2]/2096,y=19+source[i*3+1]/2096,z=source[i*3]/2096
    xyz.set([x,y,z],3*i)
    uv.set(project([x,y,z]),2*i)
    rgb.set([1,1,1],3*i)
  }
  const g=new T.BufferGeometry()
  for(const [k,a,s] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(k,new T.BufferAttribute(a,s))
  g.setIndex(new T.BufferAttribute(tri,1));g.computeVertexNormals()
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,mats.choirFigures)
  mesh.name='唱经楼 · 两柱间的四位天使'
  group.add(mesh)
}
const mix=(a,b,t)=>a+(b-a)*t
export function choirCapitals(group,mats){
  statues(mats,group)
  const k=workshop(mats,'东窗前的柱头')
  // Plinth, corbel and capital. The ogival opening is trefoiled.
  const plate=(nx,ny,p,l=1)=>k.grid('choirFigures',nx,ny,(u,v)=>{
    const q=p(u,v)
    return [...q,...project(q),l]
  })
  for(const s of [-1,1]){
    const z0=piers.span*s
    const point=(a,y,d)=>[140-Math.cos(a)*d,y,z0+Math.sin(a)*d]
    for(const i of [0,1]){
      const angle=-s*i*tau/8,c=Math.cos(angle),sn=Math.sin(angle)
      const p=(u,y,d)=>[140-(c*d-sn*u),y,z0+sn*d+c*u]
      const bed=i?s<0?19.683:19.697:s<0?19.659:19.69
      const strips=(rings,span,shape=0)=>{
        for(let j=1;j<rings.length;j++){
          const [h,r]=rings[j-1],[y,d]=rings[j]
          plate(8,1,(u,v)=>p((u-.5)*2*span*mix(r,d,v),mix(h,y,v),mix(r,d,v)+shape))
        }
      }
      strips([[17.485,1.237],[17.815,1.521],[17.884,1.68],[18.128,1.694],[18.349,1.784],
        [18.491,1.842],[18.61,1.874],[18.713,1.754],[18.878,1.624],[18.919,1.453]],.416)
      strips([[22.201,1.432],[23.129,1.471],[23.238,1.68],[23.371,1.733],[23.51,1.79],
        [23.589,1.827],[23.663,1.723],[23.804,1.486],[23.843,1.431]],.418)
      // West face of the canopy. Stop the return at the arris instead
      // of continuing the inner wall across the arch in the next bay.
      const shape=(u,v)=>p((u-.5)*1.23,18.81+v*4.498,1.46-.013*Math.sin(Math.PI*u))
      k.grid('choirFigures',20,19,(u,v)=>{
        const q=shape(u,v)
        const [x,h,z]=q
        const U=(u-.5)*(s<0?1:-1)
        const mask=Math.min(Math.max(0,h-18.856)*5.6,Math.max(0,21.741-h)*5.2,1)
        const t=U>.02?.446:-.452
        const tex=project(shape(mix(u,t*(s<0?1:-1)+.5,mask*.92),v))
        return [x,h,z,...tex,.931-(i?.16:0)]
      })
      const shelf=[[18.754,.051],[18.918,.152],[bed-.345,.277],[bed-.17,.441],[bed-.113,.427],[bed-.064,.442],[bed-.006,.39],[bed+.004,.152],[bed+.002,.005]]
      for(let j=1;j<shelf.length;j++){
        const [h,r]=shelf[j-1],[H,R]=shelf[j]
        plate(12,1,(u,v)=>{
          const a=tau*u
          const u0=mix(r,R,v)
          return p(Math.sin(a)*u0,mix(h,H,v),1.759+u0*Math.cos(a))
        })
      }
      for(const sign of [-1,1]){
        // Radial engaged shafts. Top and bottom belong to the same
        // diagonal, so the adjoining front shares one shaft.
        if(i===1&&sign===s)continue
        const post=[[18.543,.16],[18.91,.191],[19.099,.175],[19.179,.204],[19.223,.213],
          [19.275,.137],[19.38,.124],[21.741,.113],[21.826,.157],[21.913,.117],
          [22.06,.109],[22.22,.124],[22.42,.081],[22.843,.056],[23.164,.014]]
        for(let j=1;j<post.length;j++){
          const [h,r]=post[j-1],[H,R]=post[j]
          plate(9,1,(u,v)=>{
            const a=tau*u
            const d=mix(r,R,v)
            return p(sign*.695+d*Math.sin(a),mix(h,H,v),1.674+d*Math.cos(a))
          })
        }
        const rib=(Q,rad)=>{
          const dir=Q.map((q,j)=>{
            const a=Q[j?j-1:0],b=Q[j+1]||q
            const du=sn*(b[0]-a[0])+c*(b[2]-a[2]),dy=b[1]-a[1]
            const m=Math.hypot(du,dy)
            return [dy/m,-du/m]
          })
          plate(7,Q.length-1,(u,v)=>{
            const j=Math.round(v*(Q.length-1)),[x,y,z]=Q[j]
            const [du,dh]=dir[j]
            const t=tau*u,dx=rad*Math.sin(t),d=rad*Math.cos(t)
            return [x+dx*du*sn-d*c,y+dx*dh,z+dx*du*c+d*sn]
          })
        }
        for(const [lo,d,r]of [[0,1.705,.063],[.104,1.661,.039],[-.055,1.644,.034]]){
          const A=sign*(.631+lo*.42)
          const h=21.307
          const profile=line(20,t=>{
            const u=1-t
            return p(A*(u*u*u+2.874*u*u*t+1.191*u*t*t),
              h+.748*t*u*u+2.211*u*t*t+(1.038+lo)*t*t*t,d)
          })
          const Q=[p(A,19.306,d),...profile]
          rib(Q,r)
        }
        const q=(x,y)=>p(x*sign,y,1.614)
        rib([q(.571,21.121),q(.514,21.493),q(.451,21.655),q(.324,21.722),
          q(.226,21.698),q(.231,21.846),q(.162,21.974),q(0,22.051)],.034)
      }
      const cap=point(angle,22.,1.754)
      k.lathe('stone',cap[0],cap[2],[[22.292,.061],[22.392,.094],[22.474,.062],
        [22.531,.116],[22.673,.058],[22.817,.072],[22.953,.017]],7,0xb19e7e)
    }
  }
  k.finish(group)
}
