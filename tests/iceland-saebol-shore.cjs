// Local DEM, the shore batch and actual hiker contacts, without a renderer.
const {buildSync}=require('esbuild')
const path=require('node:path')
const assert=require('node:assert/strict')
const contents=`
  export {createGround} from './ground.js'
  export {footing} from './footing.js'
  export {saebolShore,saebolSurface} from './saebol-shore.js'
  export {townEN,townUV} from './saebol-plan.js'
  export {default as shore} from './saebol-shore.json'
  export {batch} from '../outside-art.js'
  export {Scene,Mesh,ShaderMaterial} from 'three'
`
const bundle=buildSync({stdin:{contents,resolveDir:path.resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,footing,saebolShore,saebolSurface,townEN,townUV,shore,batch,Scene,Mesh,ShaderMaterial}=js.exports

const base=new ShaderMaterial(),mat=saebolSurface(base)
base.uniforms.yardPaths={value:null}
assert.equal(mat.uniforms.yardPaths,base.uniforms.yardPaths,'late-bound yard atlas')
assert.match(mat.vertexShader,/shoreOffset=across-mix/)
assert.match(mat.fragmentShader,/shoreOffset\.x/)
assert.match(mat.fragmentShader,/yardSurface\(col,p\)/)
assert.doesNotMatch(mat.fragmentShader,/textureGrad\(grass,turfAt/,'valley atlas tiled over the beach')
const stations=mat.uniforms.shoreBands.value
assert(stations.every(Number.isFinite)&&stations.length<=4*96)
for(const u of [-31,-28])assert.equal(stations[(u+142)/3*4],shore.turf.find(([x])=>x===u)[1])

const ground=createGround(),scene=new Scene(),b=batch()
let blocks=0
saebolShore(b,ground,{ambient(){}},(e,n,w,d,top,c,s)=>{
  assert([e,n,w,d,top,c,s].every(Number.isFinite))
  assert(w>0&&d>0&&Math.abs(c*c+s*s-1)<1e-5)
  assert(top>=ground.elevation(e,n))
  blocks++
})
const mesh=new Mesh(b.geometry())
mesh.name='Sæból · 潮线与礁石'
mesh.userData.footing='rock'
mesh.userData.wind=true
scene.add(mesh)
const {attributes,index}=mesh.geometry,{position:p,pattern}=attributes
assert(index.count/3<21000&&blocks>0&&blocks<500)
assert(index.array.every(i=>i<p.count))
for(const a of Object.values(attributes))assert(a.count===p.count&&a.array.every(Number.isFinite))
const feet=footing(ground,scene)
let contact=0,buried=0,blades=0
for(let i=0;i<p.count;i++){
  const e=-p.getX(i),n=p.getZ(i),h=p.getY(i),style=pattern.getZ(i)
  assert(e>1960&&e<2260&&n> -260&&n<100)
  // Probe the interior of wind-blown grass faces above the bare slope.
  // They use the rock batch for drawing, but cannot raise the hiker.
  if(style>3.5&&pattern.getY(i)>.75){
    const x=e*.8-.1*(p.getX(i-1)+p.getX(i-2)),z=n*.8+.1*(p.getZ(i-1)+p.getZ(i-2))
    const [u,v]=townUV(x,z)
    if(u> -57&&u< -47&&v<55){
      const hit=feet.sample(x,z)
      assert.equal(hit.h,hit.bed,'a grass blade is a foothold')
      blades++
    }
  }
  if(style>.3||pattern.getY(i)<.5)continue
  const v=townUV(e,n)[1],delta=h-ground.elevation(e,n)
  assert(delta<.16&&delta>(v>56?-.032:.028),'strip lifted off the slope or buried early')
  if(delta<0)buried++
  else contact++
}
assert(contact>100&&buried>0,'strip should disappear at the tide line')
assert(blades>0,'no grass sampled at the loop bend')

function walk(route,onTurf){
  let prev=feet.sample(...route[0])
  for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1],[e,n]=route[i],count=Math.ceil(Math.hypot(e-x,n-y)/.12)
    for(let j=1;j<=count;j++){
      const u=x+(e-x)*j/count,v=y+(n-y)*j/count
      prev=feet.walk(u,v,prev,u-prev.e,v-prev.n)
      assert(prev,`blocked at E${u} N${v}`)
      if(onTurf)assert.equal(prev.h,prev.bed,'shore geometry intruded on the grass loop')
      else assert(prev.h-prev.bed<.16,'unexpected step on the strip')
    }
  }
}
const turf=[[2065.8,-71.9],[2076.1,-62.6],[2078.25,-51.5],[2084.5,-41.3],[2090.7,-34.9]]
const strip=shore.linearFeature.slice(0,3).map(p=>townEN(...p))
for(const path of [turf,strip]){
  walk(path,path===turf)
  walk([...path].reverse(),path===turf)
}
const end=feet.sample(...townEN(...shore.linearFeature.at(-1)))
assert(end.h<end.wet,'the far tip must not be a bridge into the sea')
console.log(`Sæból shore: ${index.count/3} triangles, ${blocks} obstacles, grass and strip walk both ways`)
