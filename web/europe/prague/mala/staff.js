import * as T from 'three'
import plates from './staff.webp'
import registration from '../../../../scripts/europe/prague/mala_check.json'

// Local +Z points out of the timetable case. The front of each pole has
// its own heading and its own plates, observed in 2014 and 2023.
const {staff:[x0,z0,x1,z1,H]}=registration
const stops=[[x0,z0,-.2725,.439],[x1,z1,-.0886,.400]]
export function atPost(x,z){
  if(x< -514||x> -501||z< -198||z> -165)return false
  return Math.hypot(x-x0,z-z0)<.497||Math.hypot(x-x1,z-z1)<.422
}

export async function stopPosts(parent,walk){
  const map=await new T.TextureLoader().loadAsync(plates)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const xyz=[],colors=[],uv=[],idx=[]
  const box=new T.BoxGeometry(1,1,1)
  const {position:corners,uv:coords}=box.attributes
  for(const [i,[X,Z,angle,width]] of stops.entries()){
    const y0=walk(X,Z),c=Math.cos(angle),s=Math.sin(angle)
    const red=0xbe2821,dull=0x88201a,iron=0x382e2c,white=0xdbd5c7
    function panel(x,y,z,w,h,d,color,face=null){
      const rgb=new T.Color(color),base=xyz.length/3
      for(let k=0;k<corners.count;k++){
        const u=x+w*corners.getX(k),v=z+d*corners.getZ(k)
        xyz.push(X+c*u+s*v,y0+y+h*corners.getY(k),Z-s*u+c*v)
        if(face&&k>=16&&k<20){
          const [left,top,l,t]=face
          uv.push((left+coords.getX(k)*l)/512,1-(top+(1-coords.getY(k))*t)/1024)
          colors.push(1,1,1)
        }else{
          uv.push(.75,.023)
          colors.push(rgb.r,rgb.g,rgb.b)
        }
      }
      for(const k of box.index.array)idx.push(k+base)
    }
    const cap=i?.446:.465
    panel(0,H-cap/2,.008,width,cap,.126,red,i?[282,6,190,208]:[6,6,252,276])
    panel(0,H+.006,0,width+.017,.015,.134,iron)
    panel(0,H-cap-.009,0,width-.009,.018,.116,dull)
    for(const side of [-1,1]){
      const u=side*(width/2-.031)
      panel(u,(H-cap)/2-.037,0,.038,H-cap+.074,.087,dull)
      panel(u,(H-cap)/2,.046,.045,H-cap,.009,red)
      panel(u,.009,0,.085,.018,.133,iron)
    }
    const sheet=(top,bottom,edge,face)=>{
      panel(0,(top+bottom)*.5,0,width-.052,top-bottom,.046,edge)
      panel(0,(top+bottom)*.5,.031,width-.078,top-bottom-.023,.018,edge,face)
    }
    if(i){
      sheet(2.699,2.087,red,[282,224,187,278])
      sheet(2.062,1.793,white,[282,516,186,145])
      sheet(1.769,1.116,red,[282,677,168,273])
      panel(0,.585,-.026,width-.057,1.026,.027,dull)
    }else{
      panel(0,2.54,.009,width-.051,.028,.063,white)
      sheet(2.522,2.237,red,[6,292,200,138])
      sheet(2.032,1.694,dull,[6,440,202,205])
      panel(0,1.662,.017,width+.061,.054,.139,red)
      panel(0,1.465,.037,width-.036,.34,.104,white,[6,656,249,202])
      panel(0,1.146,-.026,width-.049,.308,.018,dull)
      sheet(1.002,.791,dull,[6,872,218,131])
      // Open litter bin below the west stop case.
      panel(0,.104,.113,.344,.024,.214,iron)
      panel(0,.406,.016,.34,.605,.019,iron)
      panel(0,.399,.216,.34,.591,.012,0x312c2e)
      for(const sign of [-1,1])panel(.167*sign,.398,.112,.012,.59,.206,iron)
    }
  }
  box.dispose()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({map,vertexColors:true})
  mat.addEventListener('dispose',()=>map.dispose())
  const staff=new T.Mesh(g,mat)
  staff.castShadow=staff.receiveShadow=true
  staff.name='Malostranské náměstí · označníky'
  parent.add(staff)
}
