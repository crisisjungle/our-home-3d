// Cappella di San Giovanni Bono, metres in the nave frame. U increases
// to the visitor's right (west). D increases toward the south window.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {line} from '../stone.js'
import {uv} from '../reliefs.js'
import tiles from '../bono.json'
import relief from './sections.bin'
import details from './sections.json'

export const ivory=0xe9decc,warm=0xdbc09b,rose=0xab7c63,night=0x241d1c,coal=0x131517,bronze=0x967549
export const mix=(a,b,t)=>a+(b-a)*t
export const pos=(x,y,d)=>[97.6-x,y,d]
export const metal='gold',mat='bonoRelief'
const {size:[tw,th],plates,sections}=details
export function sample(name,u,v){
  const [x,y,w,h]=plates[name]
  return [(x+.5+(w-1)*u)/tw,1-(y+.5+(h-1)*(1-v))/th]
}

export function studio(k){
  const block=(x,y,d,w,h,t,c=ivory,key='stone')=>k.box(key,97.6-x,y,d,w,h,t,c)
  const spool=(x,d,p,c=ivory,sides=12,key='stone')=>k.lathe(key,97.6-x,d,p,sides,c)
  const pipe=(pts,rad,c=ivory,n=7,key='stone')=>k.rib(key,pts.map(p=>pos(...p)),rad,c,n)
  const curve=(n,fn,rad,c=ivory,sides=7,key='stone')=>pipe(line(n,fn),rad,c,sides,key)
  function surface(name,n,m,point,tint=0xffffff){
    const key=plates[name]?mat:'bono'
    k.grid(key,n,m,(s,t)=>{
      const [u,y,d,a=s,b=t,gain=1]=point(s,t)
      return [...pos(u,y,d),...(key===mat?sample(name,a,b):uv(tiles,name,a,b)),gain]
    },tint)
  }
  const panel=(name,x,y,d,w,h,g=1,c=0xffffff,flip=false)=>surface(name,1,1,
    (u,v)=>[x+(u-.5)*w,y+h*v,d,flip?1-u:u,v,g],c)

  // One indexed mesh for the carved fronts, unphotographed backs and
  // the bevels connecting the two. The boundary loops in each section
  // come from the survey plate, including open space between the arms.
  const bytes=unzlibSync(relief)
  const data=new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
  const batches=Array.from({length:2},()=>({xyz:[],tex:[],colors:[],indices:[]}))
  function figure(name,x,y,d,width,height,halfDepth,gain=1,skew=0,lean=0){
    const principal=!plates[name]
    const {xyz,tex,colors,indices}=batches[principal?1:0]
    const [off,n,m,count]=sections[name],base=xyz.length/3
    const lower=base+n
    const scale=Math.hypot(height,lean)
    const pale=['putti','leftArm','rightArm','leftMitre','rightMitre','scrolls','cherub','friezeFace'].includes(name)
    for(const seen of [true,false])for(let j=0;j<n;j++){
      const i=off+j*3,s=data[i]/65535,v=1-data[i+1]/65535,h=data[i+2]/65535
      const a=(s-.5)*width,b=(seen?-1:.72)*h*halfDepth
      xyz.push(...pos(x+a,y+v*height+b*lean/scale,d+a*skew-v*lean+b*height/scale))
      if(principal)tex.push(...(seen?uv(tiles,name,s,v):uv(tiles,'baseS',.32+s*.19,.052+v*.074)))
      else tex.push(...(seen?sample(name,s,v):sample('stone',s,v)))
      const fill=principal&&name!=='Sbishop'?.823+.684*v:1
      const value=seen?gain*(.74+.49*h)*fill:.613
      if(seen&&pale)colors.push(value*.564,value*.614,value*.703)
      else colors.push(value,value,value)
    }
    let p=off+n*3
    for(let j=0;j<m;j++,p+=3){
      const a=data[p],b=data[p+1],c=data[p+2]
      indices.push(base+a,base+c,base+b,lower+a,lower+b,lower+c)
    }
    for(let j=0;j<count;j++,p+=2){
      const a=data[p],b=data[p+1]
      indices.push(base+a,base+b,lower+b,lower+b,lower+a,base+a)
    }
  }
  function put(batch,group,mats,key,title){
    const {xyz,tex,colors,indices}=batch
    const g=new T.BufferGeometry()
    for(const [key,arr,size]of [['position',xyz,3],['uv',tex,2],['color',colors,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
    g.setIndex(indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    if(!mats[key])throw Error('Missing San Giovanni Bono atlas '+key)
    const mesh=new T.Mesh(g,mats[key])
    mesh.name='南横厅 · 圣若望礼拜堂 / '+title
    group.add(mesh)
  }
  function finish(group,mats){
    put(batches[0],group,mats,mat,'祭坛群像和拱肩雕刻')
    put(batches[1],group,mats,'bono','主教与两侧群雕')
  }
  const story=(i,u,v)=>bytes[bytes.length-10*273+i*273+Math.round(20*v)*13+Math.round(12*u)]/255
  return {k,block,spool,pipe,curve,surface,panel,figure,finish,story}
}
