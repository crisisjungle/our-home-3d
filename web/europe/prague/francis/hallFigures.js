import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import data from './inside/saints.bin'
import {arm,axis,chapel,diagonal,dz,shoe,walls} from './hallPlan.js'
import {bead} from './hallParts.js'

function pier(s,t){
  const f=diagonal({s,t})
  return (x,y,d)=>f(f.w*.5-s*t*.117+x,y+shoe,d-.107)
}
function wing(t){
  const a=arm(0,t)
  const z=axis+t*(walls.side-(walls.side-dz)*.5)
  return (x,h,d)=>[a(2*chapel*(t<0?1:0),0,0)[0]-d+.081,h+2.738,z+x]
}
const altar=s=>(x,y,d)=>[29.471-d,y+2.955,axis+x+s*2.364]
export function saints(group,b,m){
  const bytes=unzlibSync(data)
  const stream=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  let cursor=0
  const integer=()=>{const n=stream.getUint32(cursor,true);cursor+=4;return n}
  const int16=()=>{const n=stream.getInt16(cursor,true);cursor+=2;return n}
  const count=integer()
  const at=(x,y,z)=>(u,h,d)=>[x-d,y+h,axis+z+u]
  const canopy=(a,h,q)=>(u,v,d)=>[18.88+.636*(a+u)-.772*(q+d),h+v,-3.631+.772*(a+u)+.636*(q+d)]
  const centres=[
    pier(1,1),wing(1),wing(-1),pier(-1,1),pier(1,-1),pier(-1,-1),altar(-1),altar(1),
    canopy(-.023,5.131,.136),canopy(-.684,5.071,.386),canopy(.698,5.098,.35),
    at(21.354,1.138,-2.827),at(23.103,.522,2.117),
    at(29.783,13.023,-.795),at(29.807,11.507,.789),canopy(.823,4.026,.311),
  ]
  if(count!==centres.length)throw Error('Invalid number of figures in the side chapels')
  const positions=[],uv=[],colors=[],indices=[]
  for(let j=0;j<count;j++){
    const vertices=integer(),faces=integer()
    const v0=positions.length/3
    for(let i=0;i<vertices;i++){
      positions.push(...centres[j](int16()/1000,int16()/1000,int16()/1000))
      uv.push(int16()/30000,1-int16()/30000)
      colors.push(j<6?1.32:j<8?1.137:j===13||j===14?.844:1.127,0,.324)
    }
    for(let i=0;i<faces;i++){indices.push(v0+stream.getUint16(cursor,true));cursor+=2}
  }
  if(cursor!==bytes.length)throw Error('Truncated saint geometry')
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,m.statues)
  mesh.name='František · výklenky, oltář, andělé a kazatelna'
  group.add(mesh)
  // Attributes too slender for the closed contour, from I28 and I32.
  const p=altar(-1),q=altar(1)
  b.line('gilt',p(-.079,.823,.224),p(-.654,2.872,.174),.047,8,1.041)
  b.line('gilt',p(-.932,2.447,.191),p(-.171,2.642,.191),.054,8,1.036)
  b.line('gold',q(.536,.055,.156),q(.552,2.184,.19),.019,7,1.084)
  b.ring('gold',q,.554,2.236,.181,.122,.026)
  bead(b,'gold',q(.517,2.272,.175),.048)
  const f=canopy(0,5.131,.383)
  b.line('gold',f(-.08,.061,0),f(.411,1.336,0),.046,8)
  b.line('gold',f(.051,1.137,0),f(.587,.923,0),.053,8)
  // Gilt standing angel on the right edge of the carpet in I6/I29.
  b.lathe('bruno',23.103,.165,2.083,[[0,.29],[.07,.309],[.113,.23],[.241,.205],
    [.305,.227],[.337,.284],[.371,.291]],11,1.107)
  b.lathe('gold',23.103,1.746,2.083,[[0,.065],[.045,.126],[.072,.169],
    [.084,.174],[.131,.139]],10,.917)

}
