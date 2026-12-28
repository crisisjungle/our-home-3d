// Extract the actual chapel in local metres. No scene build, services or
// image requests. Barycentric lookup checks the number of distinct surfaces
// bearing a given spot on the atlas, independent of an observer or light.
const path=require('node:path')
const {buildSync}=require('esbuild')
const root=path.resolve(__dirname,'../../../web/europe/domes')
const {outputFiles}=buildSync({stdin:{resolveDir:root,contents:`
  export {Carving} from './stonework.js'
  export {loretoSanctuary} from './twin-altars.js'`},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three'],
  loader:{'.webp':'empty','.bin':'empty'}})
const scope={exports:{}}
Function('module','exports','require',outputFiles[0].text)(scope,scope.exports,require)
const {Carving,loretoSanctuary}=scope.exports

const niches=[],vault=[]
class Profile extends Carving{
  ring(x,y,z,rx,ry,t,...rest){
    const px=this.ox+this.c*x-this.s*z,pz=this.oz+this.s*x+this.c*z
    // Primary arch mouldings on the two splayed walls only.
    if(px>23.2&&Math.abs(pz)>1.4&&rx>.4&&rx<.7&&t>.04)niches.push([px,y,pz])
    super.ring(x,y,z,rx,ry,t,...rest)
  }
  surface(points,m,uv,shade){
    if(m.map==='altarVaultL'){
      const q=points.map((p,i)=>{
        const [x,y,z]=p,[u,v]=m.uv?m.uv(p):uv[i]
        return [this.ox+this.c*x-this.s*z,y,this.oz+this.s*x+this.c*z,u*882,(1-v)*496]
      })
      for(let i=2;i<q.length;i++)vault.push([q[0],q[i-1],q[i]])
    }
    super.surface(points,m,uv,shade)
  }
}
const b=new Profile()
b.frame(17.36,0,0,()=>loretoSanctuary(b,4.49,9.09,7.04,2.245,11.34,.13))
function printedAt(u,v){
  const points=[]
  for(const [a,b,c]of vault){
    const x=b[3]-a[3],y=b[4]-a[4],r=c[3]-a[3],s=c[4]-a[4],det=x*s-y*r
    if(Math.abs(det)<1e-7)continue
    const j=((u-a[3])*s-(v-a[4])*r)/det,k=((v-a[4])*x-(u-a[3])*y)/det
    if(Math.min(1-j-k,j,k)<-1e-6)continue
    const p=a.slice(0,3).map((h,i)=>h+j*(b[i]-h)+k*(c[i]-h))
    if(!points.some(q=>q.every((h,i)=>Math.abs(p[i]-h)<1e-5)))points.push(p)
  }
  return points
}
const cloud=vault.flat(),mouth=Math.min(...cloud.map(p=>p[0]))
const rim=cloud.filter(p=>Math.abs(p[0]-mouth)<.0001).map(p=>p.slice(0,3))
const extreme=(axis,s)=>rim.reduce((p,q)=>s*q[axis]>s*p[axis]?q:p)
console.log(JSON.stringify({
  mouth:[extreme(2,-1),extreme(1,1),extreme(2,1)],
  niches:niches.sort((p,q)=>p[2]-q[2]),
  // Inside the cross, the triangular gable, the flared foot, and a boss.
  cross:printedAt(449.6,313.4),gable:printedAt(449.6,399.4),
  base:printedAt(450.3,358.5),boss:printedAt(444.4,158.7)
}))
