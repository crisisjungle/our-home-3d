import * as T from 'three'
import columns from './crown.json'
import {lerp} from '../vitus/mesh.js'

// The sampled plan is considerably wider on the bench side. Use the
// observed column heights for the outline, with finer, inferred foliage
// between them. Instancing keeps the hundreds of small sprays in one draw.
function spray(){
  const xyz=[],colors=[]
  function face(a,b,c,shade,tone){
    xyz.push(...a,...b,...c)
    for(const y of shade)for(const s of tone)colors.push(s*y)
  }
  for(let j=0;j<11;j++){
    const theta=2.399962*j,v=Math.sin(theta),u=Math.cos(theta)
    const h=.097-.019*j,r=.059+.042*Math.sin(.97*j)
    const droop=.028+.064*((j*3)%11)/10
    const f=(l,k=0,w=0)=>[(r+l)*u-k*v,h+w-l*droop/.109,(r+l)*v+k*u]
    const a=f(-.024),b=f(.045,-.047,.027),c=f(.052,.046,.007),d=f(.133),e=f(.066,0,.036)
    const tone=[.068,.129,.023].map(t=>t*(.62+.053*j))
    face(a,e,b,[.56,.89,1.24],tone)
    face(b,e,d,[1.24,.89,1.36],tone)
    face(a,c,e,[.56,.97,.89],tone)
    face(e,c,d,[.89,.97,1.36],tone)
    // Slender, paler drooping bracts visible among the dark leaves.
    if(j%3===1){
      const p=f(.029,.032),q=f(.078,.021,-.029),t=f(.088,.049,-.028),s=f(.113,.068,-.078)
      face(p,q,t,[.63,1.08,1.27],[.427,.479,.183])
      face(q,s,t,[1.08,1.45,1.27],[.427,.479,.183])
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}
export function summerCrown(b,stem){
  let k=37821
  const random=()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/4294967296}
  const placements=[]
  let j=0
  for(const [dx,low,high,dz,r,g,c,depth]of columns){
    const x=-97+dx*.01,z=-171+dz*.01,h=high*.01,y=low*.01
    const levels=Math.max(1,Math.ceil((h-y-.19)/.318))
    for(let i=0;i<=levels;i++){
      const shell=i===0||i===levels||depth<48
      if(!shell&&random()<(depth>96?.88:.588))continue
      const w=(h-y)*.5
      const a=y+Math.min(.173,w)+(h-y-Math.min(w,.173)*2)*i/levels
      const light=(.421+.291*Math.min(1,depth*.013)+.569*i/levels)
                  *(.319+Math.min(1.53,(r+g+c)/261))
      placements.push([x+(random()-.5)*.244,a+(random()-.5)*.084,z+(random()-.5)*.244,light])
    }
    if(depth===30&&++j%3===0){
      // The dense silhouette hangs well below the main fork. Carry
      // the finer branchlets back to the central leader.
      const mid=Math.min(12.072,.67*h+.33*y)
      const base=[-97.19,Math.max(9.64,mid-.676),-170.59]
      const tip=[x,mid,z]
      const bend=lerp(base,tip,.582)
      bend[1]+=.461
      b.line('solid',base,bend,.034,6,[.09,.049,.024])
      b.line('solid',bend,tip,.016,5,[.072,.042,.019])
      b.line('solid',tip,[x+.086,y+.11,z-.182],.007,5,[.081,.045,.026])
    }
  }
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const leaf=new T.InstancedMesh(spray(),m,placements.length)
  leaf.name='Cihelná · koruna'
  const p=new T.Object3D(),col=new T.Color()
  for(let i=0;i<placements.length;i++){
    const [x,y,z,t]=placements[i]
    p.position.set(x,y,z)
    p.rotation.set(random()*.949-.525,random()*Math.PI*2,random()*.836-.413)
    p.scale.setScalar(.851+.526*random())
    p.updateMatrix()
    leaf.setMatrixAt(i,p.matrix)
    leaf.setColorAt(i,col.setRGB(t*(.837+.342*random()),t,t*(.767+.362*random())))
  }
  leaf.receiveShadow=leaf.castShadow=true
  leaf.computeBoundingSphere()
  stem.add(leaf)
  m.addEventListener('dispose',()=>leaf.dispose())
}
