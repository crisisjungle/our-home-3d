// Checks the actual sanctuary generators, including integer subdivisions
// and the spacing of the four canvases from their wooden backings.
const {buildSync}=require('esbuild'),path=require('node:path')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../../web/europe/inside')
const data=buildSync({stdin:{contents:`
  export {sanctuary,tableX} from './sanctuary.js'
  export {workshop} from './stone.js'
  export {ciboriumX,shafts,crossCentre} from './ciborium.js'
`,resolveDir:root},bundle:true,platform:'node',target:'node18',format:'cjs',external:['three'],
  loader:{'.bin':'binary','.webp':'dataurl'},write:false}).outputFiles[0].text
const local={exports:{}}
new Function('module','exports','require',data)(local,local.exports,require)
const {sanctuary,workshop,tableX,ciboriumX,shafts,crossCentre}=local.exports
const T=require('three')
const atlas=require(path.join(root,'choir.json'))
const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
const group=new T.Group(),k=workshop(new Proxy({},{get:()=>mat}),'sanctuary')
let backing,cables=0,poles=0,cloth=0
const axes=[],doors=[]
sanctuary({...k,
  grid(kind,m,n,fn,...args){
    assert(Number.isInteger(m)&&Number.isInteger(n)&&m>0&&n>0,[kind,m,n])
    if(kind==='choir'&&m===96&&n===6){
      const p=fn(0,.5),q=fn(.5,.5),x=(p[0]+q[0])/2,z=(p[2]+q[2])/2
      const r=t=>Math.hypot(fn(t,.5)[0]-x,fn(t,.5)[2]-z)
      assert.ok(r(2/m)-r(0)>.005)
      axes.push([x,z])
    }
    k.grid(kind,m,n,fn,...args)
  },
  panel(kind,x,y,z,w,h,theta,c,tiles){
    if(kind==='cloth')cloth++
    if(kind==='choir'&&h>6&&w>3&&w<4){
      const [dx,dz,depth]=backing
      const margin=Math.abs((z-dz)*Math.cos(theta)-(x-dx)*Math.sin(theta))-depth*.5
      assert.ok(margin>3*100**2/(.043*2**24),margin)
      const image=['port','starboard','south','small'].find(key=>atlas[key][0]===tiles[2])
      assert(image)
      const a=.5*w*Math.cos(theta),b=.5*w*Math.sin(theta)
      doors.push({image,margin,x,y,z,w,h,ends:[[x+a,z+b],[x-a,z-b]]})
    }
    k.panel(kind,x,y,z,w,h,theta,c,tiles)
  },
  box(kind,x,y,z,w,h,d,...args){
    if(kind==='oak')backing=[x,z,d]
    k.box(kind,x,y,z,w,h,d,...args)
  },
  rib(kind,p,r,...args){
    if(kind==='iron'&&p.length===2&&p[0][0]===crossCentre.x&&p[1][1]>20)cables++
    k.rib(kind,p,r,...args)
  }
})
assert.equal(cloth,0)
assert.equal(cables,2)
assert.equal(new Set(doors.map(x=>x.image)).size,4)
assert.equal(axes.length,8)
for(let i=0;i<8;i++){
  assert.ok(axes[i].every((v,j)=>Math.abs(v-shafts[i][j])<1e-6))
  assert.ok(Math.abs(Math.hypot(axes[i][0]-ciboriumX,axes[i][1])-1.402)<.002)
}
k.finish(group)
let triangles=0
for(const {geometry:g} of group.children){
  const count=g.attributes.position.count
  for(const a of Object.values(g.attributes)){
    assert.equal(a.count,count)
    for(const v of a.array)assert(Number.isFinite(v))
  }
  for(const i of g.index.array)assert(i<count)
  triangles+=g.index.count/3
}
const stub={grid(){},box(){},rib(){},quad(){},
  panel(key){if(key==='cloth')cloth++},
  lathe(key,x,z,profile){if(key==='dusk'&&profile.at(-1)[0]===3.61)poles++}}
sanctuary(stub,{dressed:true})
assert.equal(cloth,1)
assert.equal(poles,6)
console.log(JSON.stringify({tableX,ciboriumX,axes,crossCentre,cables,doors,triangles},null,2))
