import * as T from 'three'
import body from './apostle.bin'
import {frame,stone} from './frame.js'

// The 2025 move placed the figure between Mondragone and Caracciolo.
// Both axes are constrained by the ashlar bed joints in three views.
const angle=Math.PI+41.75*Math.PI/180
export const statue=frame(135.965,16.883,angle)
export const stand=frame(135.976,16.846,angle-.2361)
export const datum=1.932

// Local positions are in tenths of a millimetre. UV seams must share
// normals. Keep those of the continuous mesh before the atlas cut.
export function signedFigure(group,mat,key,bytes,b,h,gain,lower=.23){
  const source=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const n=source.getUint32(0,true),f=source.getUint32(4,true)
  if(8+n*14+f*6!==bytes.byteLength)throw new Error('Invalid statue '+key)
  const xyz=new Float32Array(n*3),uv=new Uint16Array(n*2),colors=new Float32Array(n*3)
  const normals=new Int8Array(bytes.buffer,bytes.byteOffset+8+10*n,n*3)
  for(let i=0;i<3*n;i++)xyz[i]=source.getInt16(8+2*i,true)*.0001
  for(let i=0;i<2*n;i++){
    const v=source.getUint16(8+n*6+2*i,true)
    uv[i]=i%2?65535-v:v
  }
  for(let i=0;i<n;i++){
    const c=bytes[8+13*n+i]*gain/255
    const t=Math.min(1,Math.max(0,(xyz[3*i+1]+.171)/1.313))
    const level=c*(lower+(1-lower)*t*t*(3-2*t))
    colors[3*i]=level*1.014
    colors[3*i+1]=level*.938
    colors[3*i+2]=level*.866
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,bytes.byteOffset+8+14*n,3*f),1))
  g.computeBoundingSphere()
  const figure=new T.Mesh(g,mat)
  figure.rotation.y=b.angle
  figure.position.set(b.x,h,b.z)
  figure.name=key
  group.add(figure)
}
export function apostle(group,mats){
  signedFigure(group,mats.bartMarble,'马尔科·达格拉泰 · 圣巴多禄茂',body,statue,datum,1.37)
}
export function octagon(k,p,rows,material='stone',col=0xcab59f){
  function corners([y,w,d,r]){
    return [[-w+r,d],[w-r,d],[w,d-r],[w,-d+r],[w-r,-d],[-w+r,-d],[-w,-d+r],[-w,d-r]]
  }
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],A=corners(a),B=corners(b)
    for(let j=0;j<8;j++){
      const e=(j+1)%8
      const span=Math.hypot(B[j][0]-B[e][0],B[j][1]-B[e][1])
      k.grid(material,1,1,(u,v)=>{
        const C=v?B:A,R=v?b:a
        return [...p(C[j][0]+u*(C[e][0]-C[j][0]),R[0],C[j][1]+u*(C[e][1]-C[j][1])),span*u/2.7+j*.117,R[0]/3.2,R[4]??1]
      },col)
    }
  }
  const top=rows[rows.length-1],A=corners(top)
  for(let j=0;j<8;j++){
    const [x,z]=A[j],[X,Z]=A[(j+1)%8]
    k.grid(material,1,1,(u,v)=>{
      const a=(x+(X-x)*u)*(1-v),b=(z+(Z-z)*u)*(1-v)
      return [...p(a,top[0],b),a+.5,b+.5]
    },col)
  }
}

export function pedestal(k){
  const {p,plate}=stone(k,stand)
  // DamianoMartinoPhoto, 2024. The top and bottom breaks recovered from
  // the oblique view belong to the pedestal, not to the inscribed slab.
  octagon(k,p,[
    [0,.493,.432,.171,.29],[.035,.493,.432,.171,.65],[.232,.493,.432,.171,.79],
    [.241,.493,.432,.171,1.32],[.254,.478,.419,.168,.91],[.279,.451,.394,.159,1.1],
    [.29,.448,.391,.158,.62],[.301,.454,.397,.158,.94],[.316,.454,.397,.158,1.16],
    [.327,.436,.382,.154,.76],[1.509,.436,.382,.154,.78],[1.52,.444,.39,.157,.55],
    [1.534,.473,.411,.165,.8],[1.552,.476,.414,.165,1.25],[1.572,.469,.408,.165,.91],
    [1.582,.447,.392,.156,.69],[1.643,.447,.392,.156,1.01],[1.655,.456,.395,.159,.63],
    [1.674,.467,.406,.161,1.19],[1.706,.467,.406,.161,.73],[1.724,.484,.42,.168,.59],
    [1.743,.506,.439,.171,.79],[1.779,.506,.439,.171,1.12],[1.798,.493,.432,.17,1.33]
  ])
  const x=.436,z=.382,a=.154
  const side=[[-x+a,z],[x-a,z],[x,z-a],[x,-z+a],[x-a,-z],[-x+a,-z],[-x,-z+a],[-x,z-a]]
  for(let j=0;j<8;j++){
    const [u0,d0]=side[j],[u1,d1]=side[(j+1)%8],w=Math.hypot(u1-u0,d1-d0)
    const local=(u,y,t)=>p(u0+(u1-u0)*u+(d0-d1)*t/w,y,d0+(d1-d0)*u+(u1-u0)*t/w)
    const high=j%2?1.155:1.504
    plate(j%2?'fillet':'stand',(u,v)=>local(u,.331+v*(high-.331),.006),j%2?1.01:1.12)
    for(const u of [.039,.961])k.rib('dusk',[local(u,.334,.008),local(u,high,.008)],.008,0x958778,5)
    if(j%2===0)continue
    const rows=[[1.148,.009],[1.164,.031],[1.155,.078],[1.169,.103],[1.223,.115],[1.263,.11],[1.32,.069],[1.406,.033],[1.518,.021]]
    plate('console',(u,v)=>{
      const [y,d]=rows[Math.round(v*(rows.length-1))]
      return [...local(u,y,d+.014*Math.sin(3*u*Math.PI)**2),.82+.26*v]
    },1.17,[14,rows.length-1])
    for(const r of [0,1])k.grid('stone',1,rows.length-1,(u,v)=>{
      const [y,d]=rows[Math.round(v*(rows.length-1))]
      return [...local(r,y,d*u),u*.07,v*.17,.58+.42*u]
    },0x9d8a79)
  }
  // Distinct faceted rock below the lettered marble. Keep the source
  // photo wrapping towards the back, with the support clear of the feet.
  const rock=stone(k,statue)
  for(let s=0;s<3;s++){
    rock.plate('rock',(u,v,h)=>{
      const t=2*Math.PI*(u/3+s/3-1/6)
      const r=(.954+.055*Math.sin(v*Math.PI)+h*2.1)*(.95+.06*Math.cos(7*t+v*.52))
      return [...rock.p(.411*r*Math.sin(t),1.792+.139*v,.308*r*Math.cos(t)),.83+.19*v]
    },1.38)
  }
  k.grid('stone',40,1,(u,v)=>{
    const t=u*Math.PI*2
    return [...rock.p(.39*v*Math.sin(t),1.93,.29*v*Math.cos(t)),u,v]
  },0x9f8e7e)
}
