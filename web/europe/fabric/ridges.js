import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import data from './ridges.bin'

// Surveyed convex seams only. Geometry follows the bisector of the two
// measured slopes. Keep the photographic projection on the ridge itself,
// including dark and repaired sections. The ceramic cap profile and
// spacing of the overlaps are estimates, not a per-tile laser scan.
export function ridgeCaps(roofs,header){
  const raw=unzlibSync(data)
  const words=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4)
  const [n,nv,nf,no]=words
  if(nv*3!==roofs.position.length||nf*3!==roofs.indices.length||
    no!==header.features.length||4+4*n!==words.length)throw Error('布拉格屋顶测绘已变更，需重算屋脊')
  const sides=7,stride=2*(sides+1),triangles=2*sides+2*(sides-1)
  const position=new Float32Array(n*stride*3),uv=new Float32Array(n*stride*2)
  const indices=new Uint32Array(n*triangles*3),owners=new Uint16Array(n*triangles)
  const origin=new T.Vector3(),end=new T.Vector3(),up=new T.Vector3(),across=new T.Vector3(),point=new T.Vector3()
  const angles=Array.from({length:sides+1},(_,j)=>(j/sides-.5)*4.42)
  const radius=.127
  let offset=0
  for(let i=0;i<n;i++){
    const row=4+4*i,start=stride*i,normal=words[row+3]
    origin.fromArray(roofs.position,3*words[row])
    end.fromArray(roofs.position,3*words[row+1])
    up.set((normal&1023)-511,((normal>>>10)&1023)-511,(normal>>>20)-511).normalize()
    const length=end.distanceTo(origin)
    across.subVectors(end,origin).cross(up).normalize()
    for(let j=0;j<=sides;j++){
      const angle=angles[j],a=Math.sin(angle)*radius,h=Math.cos(angle)*radius-.023
      const b=start+2*j
      for(let k=0;k<2;k++){
        point.copy(k?end:origin).addScaledVector(up,h).addScaledVector(across,a)
        point.toArray(position,3*(b+k))
        uv[2*(b+k)]=k*length/.35
        uv[2*(b+k)+1]=j/sides
      }
      if(j){
        indices.set([b-2,b-1,b,b,b-1,b+1],offset)
        offset+=6
        if(j>1){
          indices.set([start,b-2,b,start+1,b+1,b-1],offset)
          offset+=6
        }
      }
    }
    owners.fill(words[row+2],i*triangles,(i+1)*triangles)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(position,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setIndex(new T.BufferAttribute(indices,1))
  geometry.userData.attachment=true
  geometry.userData.seams=n
  return {geometry,indices,owners,position}
}
export function ridgeFinish(group){
  const m=group.getObjectByName('Praha · clayRidge').material
  const before=m.onBeforeCompile.bind(m)
  m.onBeforeCompile=(s,r)=>{
    before(s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      float t = pragueCliffUv.x;
      float visibility=(1.-smoothstep(.23,.87,fwidth(t)))*(1.-smoothstep(32.,78.,distance(praguePosition,cameraPosition)));
      float seam=fract(t);
      float k=smoothstep(.008,.135,seam)*(1.-smoothstep(.958,.993,seam));
      float lip=smoothstep(.79,.93,seam)*(1.-smoothstep(.93,.982,seam));
      float tileTint=fract(sin(floor(t)*1.27)*465.17);
      diffuseColor.rgb*=mix(1.,.53+.44*k+.19*lip+.104*tileTint,visibility);
      #include <color_fragment>
    `)
  }
}
