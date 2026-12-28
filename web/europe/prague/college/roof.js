// The cadastral roof extends all the way to the *outside* of the
// cornice. G16 shows a parapet and a separate tiled drip edge in front.
// Keep the original faces for lookup in both city modes. Only the display
// meshes are clipped, with every UV/normal/colour attribute interpolated.
import * as T from 'three'

const inserts=new WeakMap()
const distance=({a,dx,dz},[x,,z])=>(z-a[1])*dx-(x-a[0])*dz
function clip(poly,line){
 const kept=[]
 for(let i=0;i<poly.length;i++){
   const a=poly[i],c=poly[(i+1)%poly.length]
   const m=distance(line,a)-.003,n=distance(line,c)-.003
   if(m<=0)kept.push(a)
   if(m*n<0)kept.push(a.map((x,j)=>x+(c[j]-x)*m/(m-n)))
 }
 return kept
}
function triangle(mesh,i){
 const arr=[]
 for(let j=0;j<3;j++){
   const id=mesh.indices[3*i+j],a=3*id,p=mesh.position
   arr.push([p[a],p[a+1],p[a+2],+(j===0),+(j===1),+(j===2)])
 }
 return arr
}
function supersede(mesh,i){
 mesh.superseded??=new Uint8Array(mesh.owners.length)
 mesh.superseded[i]=1
}
export function maskOverhang(meshes,header,id,sheets){
 const patches={}
 const {E,N}=sheets
 for(const k of ['roofs','clayRidge']){
   const mesh=meshes[k]
   if(!mesh)continue
   const keep=[]
   for(let i=0;i<mesh.owners.length;i++){
     if(mesh.owners[i]!==id)continue
     const p=triangle(mesh,i)
     if(p.some(q=>q[1]<22))continue
     // At the N return the high IPR triangle ends 0.41 m across the
     // new gable. Clip it in its own plane. Retain the lower hip below.
     const upper=k==='roofs'&&p.some(([x,y,z])=>Math.abs(x+523.55)<.002&&
         Math.abs(y-25.58)<.002&&Math.abs(z+169.50)<.002)
     if(!upper&&p.every(q=>distance(E.line,q)<=.003&&distance(N.line,q)<=.003))continue
     let left=clip(clip(p,E.line),N.line)
     if(upper){
       const [x,,z]=N(258,141)
       left=clip(left,{a:[x,z],dx:-N.line.dz,dz:N.line.dx})
     }
     supersede(mesh,i)
     for(let j=1;j<left.length-1;j++)keep.push({i,pts:[left[0],left[j],left[j+1]]})
   }
   if(keep.length)patches[k]=keep
 }
 // Three existing attic triangles in the NW-facing elevation project
 // through the registered return. Keep the actual roof and ground data.
 const attic=meshes.wall7
 let ends=0
 for(let i=0;i<attic.owners.length;i++){
   if(attic.owners[i]!==id)continue
   const tri=triangle(attic,i)
   const seam=tri.some(([x,,z])=>Math.abs(x+523.55)<.002&&Math.abs(z+169.50)<.002)
   if(!seam||tri.some(([,y])=>y<23.64))continue
   if(!tri.every(([x,y,z])=>x>=-535.21&&x<=-523.54&&z<=-165.64&&y<=27.995))continue
   supersede(attic,i)
   ends++
 }
 if(ends!==3)throw Error('Check north gable of 76697 '+ends)
 const m=meshes.surveyRelief
 // Only two boxes over the vent openings and the two east dormers.
 // The ranges are the bounds of connected IPR survey attachments.
 if(m){
   const boxes=[[151,259,-3.27,-.87],[961,1039,-3.63,-1.35],
                [659,813,-7.37,-4.21],[833,916,-9.19,-6.33]]
   const count=boxes.map(()=>0)
   for(let i=0;i<m.owners.length;i++){
     if(m.owners[i]!==id)continue
     const p=triangle(m,i).map(pt=>{
       const {a,dx,dz}=E.line
       return [22.55+45.1*((pt[0]-a[0])*dx+(pt[2]-a[1])*dz),distance(E.line,pt)]
     })
     const j=boxes.findIndex(([x,X,d,D])=>p.every(([u,v])=>u>=x&&u<=X&&v>=d&&v<=D))
     if(j<0)continue
     supersede(m,i)
     count[j]++
   }
   if(count.join()!=='14,14,14,10')throw Error('New attachment bounds at 76697 '+count)
 }
 inserts.set(header,patches)
}
export function attachOverhang(group,meshes,header){
 for(const [k,faces]of Object.entries(inserts.get(header))){
   const mesh=meshes[k],parent=group.getObjectByName('Praha · '+k)
   const geometry=new T.BufferGeometry()
   for(const [name,attr]of Object.entries(mesh.geometry.attributes)){
     const a=[]
     for(const {i,pts}of faces)for(const p of pts){
       for(let j=0;j<attr.itemSize;j++){
         let v=0
         for(let h=0;h<3;h++)v+=p[h+3]*attr.getComponent(mesh.indices[3*i+h],j)
         a.push(v)
       }
     }
     geometry.setAttribute(name,new T.Float32BufferAttribute(a,attr.itemSize))
   }
   // Share the native clay-tile shader, including the surveyed UVs.
   const insert=new T.Mesh(geometry,parent.material)
   insert.name='Malostranské náměstí 5/28 · '+k
   insert.castShadow=insert.receiveShadow=true
   parent.add(insert)
 }
}
