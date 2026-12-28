import * as T from 'three'
import {oldTown} from './oldtown.js'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {workshop} from '../inside/stone.js'
import {nepomuk} from './nepomuk.js'
import image from './bridge.webp'
import crest from './shield.webp'
import left from './dog.webp'
import right from './martyr.webp'
import base from './jan-base.webp'
import jan from './jan-front.webp'
import encoded from './depth.bin'
import masonry from '../prague/data/parapet.webp'
import parts from './parts.json'
import contacts from './contacts.json'

function uv(slot,u,v,base=false){
  const i=slot-1
  const offset=(base?381:3)+(base?127:368)*v
  return [((i%6)*384+3+378*u)/2304,(Math.floor(i/6)*512+offset)/2560]
}
function rotation(slot){
  const i=slot-1
  const a=parts[i<2?i:i-2],b=parts[i>=28?i:i+2]
  return Math.atan2(b[3]-a[3],b[1]-a[1])+(slot%2?0:Math.PI)
}
function project(part){
  const [slot,px,py,pz]=part,a=rotation(slot),c=Math.cos(a),s=Math.sin(a)
  const [shift]=contacts[slot-1]
  return (x,y,z)=>[px+c*x-s*(z+shift),py+y,pz+s*x+c*(z+shift)]
}
function sculpture(step,map,depths){
  const position=[],color=[],uvs=[],indices=[]
  let offset=0
  for(const part of parts){
    const [slot,,,,,h,,width,height,n,m]=part,toWorld=project(part)
    const scale=slot===15?.37:Math.min(.68,width*.34)
    const nx=Math.ceil((n-1)/step)+1,ny=Math.ceil((m-1)/step)+1
    const base=position.length/3,valid=new Uint8Array(nx*ny)
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const col=Math.min(i*step,n-1),row=Math.min(j*step,m-1)
      const u=col/(n-1),v=row/(m-1)
      const val=depths[offset+row*n+col]/255
      const x=(u-.5)*width,y=h+(1-v)*height-(slot===15?.004:.03),d=scale*val
      const bottom=h+.06
      const a=.88+val*.24+.25*Math.min((y-bottom)*1.3,.69)
      for(const side of [1,-1]){
        const k=side===1?a:a*.57
        position.push(...toWorld(x,y,d*side));uvs.push(...uv(slot,u,v))
        color.push(k,k,k)
      }
      if(val>0)valid[j*nx+i]=1
      if(i&&j){
        const c=j*nx+i,d=c-1,a=d-nx,b=a+1
        for(const [l,r,s] of [[a,d,c],[c,b,a]]){
          if(!valid[l]&&!valid[r]&&!valid[s])continue
          indices.push(base+l*2,base+r*2,base+s*2,base+l*2+1,base+s*2+1,base+r*2+1)
        }
      }
    }
    offset+=n*m
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,map)
  mesh.name='Karlův most · 30 组雕像 · 摄影浮雕'
  return mesh
}

function monuments(group,mats){
  const kit=workshop(mats,'查理大桥 · 石雕基座')
  for(const part of parts){
    const [slot,,,,w,h,d]=part,toWorld=project(part)
    const angle=rotation(slot)
    const [,front,sill,rail]=contacts[slot-1]
    const color=slot===5?0xfff3e3:0xd9d4d2
    function block(start,width,depth,e,col=color){
      kit.box('masonry',...toWorld(0,start,0),width,e,depth,col,angle)
    }
    // At the projecting piers the distance to the back of the rail varies
    // by over two metres. Terminate the stonework inside the measured wall.
    const rear=slot===15?-.56:-d/2-.063
    kit.box('masonry',...toWorld(0,-.86,(front+rear)/2),slot===15?2.43:w+.24,
      sill+.86,front-rear,0xd0ccc5,angle)
    if(slot===15){
      nepomuk(kit,toWorld,rail)
    }else{
      block(sill-.16,w+.11,d,.195)
      block(sill+.035,w,d-.08,.087,0xe3d8ca)
      block(sill+.122,w-.23,d-.18,h-sill-.19)
      block(h-.23,w+.06,d-.06,.11)
      block(h-.125,w+.25,d+.07,.16)
      kit.grid('map',1,1,(u,v)=>{
        const [xx,yy]=uv(slot,u,1-v,true)
        const bottom=Math.min(rail+.026,h-.32)
        return [...toWorld((u-.5)*(w-.165),bottom+(h-.14-bottom)*v,d/2-.073),xx,yy,.94]
      })
    }
  }
  kit.finish(group)
}
export async function statues(prague){
  const group=new T.Group(),loader=new T.TextureLoader()
  const square=await oldTown(prague,group)
  const materials={stone:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    gilt:new T.MeshLambertMaterial({color:0xfbd265,emissive:0xa76916,side:T.DoubleSide})}
  await Promise.all(Object.entries({map:image,crest,left,right,base,jan,masonry}).map(async ([key,url])=>{
    const map=await loader.loadAsync(url)
    map.colorSpace=T.SRGBColorSpace;map.flipY=key!=='map';map.anisotropy=4
    if(key==='masonry'||key==='base')map.wrapS=map.wrapT=T.RepeatWrapping
    materials[key]=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide})
  }))
  const depths=unzlibSync(encoded)
  const coarse=sculpture(4,materials.map,depths),detail=sculpture(1,materials.map,depths)
  group.add(coarse,detail)
  monuments(group,materials)
  group.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=true})
  prague.setHiddenStatues(parts.map(x=>x[0]))
  function update(t,n,camera){
    square.update(n,camera)
    const p=camera.position
    const d=Math.abs(p.z-p.x*.213)+Math.max(-330-p.x,p.x-164,0)+Math.abs(p.y-15)
    detail.visible=d<108;coarse.visible=!detail.visible
    materials.map.emissive.setRGB(.041*n,.027*n,.013*n)
  }
  const stations=parts.map(p=>{
    const [i,,,,w,h,d,,top]=p,[x,y,z]=project(p)(0,0,0),a=rotation(i)
    return {x,z,y:y+h+top+(i===15?.18:0),c:Math.cos(a),s:Math.sin(a),u:i===15?1.22:w/2+.125,v:i===15?.49:d/2+.035}
  })
  function height(x,z){
    if(x<-303||x>143||Math.abs(z-x*.213)>20)return square.height(x,z)
    for(const q of stations){
      const dx=x-q.x,dz=z-q.z
      if(Math.abs(dx*q.c+dz*q.s)<=q.u&&Math.abs(dz*q.c-dx*q.s)<=q.v)return q.y
    }
    return -Infinity
  }
  return {group,update,height}
}
