/* Coastal ground shading and the nine small complexes to the northwest.
 * Test the visible offsets at the stitched edges and verify all roof
 * extents against the public manual-flight controls. */
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const bundle=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {coastalPlan} from './coastal-houses.js'
  export {settlement} from './settlement.js'
  export {pilot} from './flight.js'
  export {origin} from './scene.js'
  export {default as atlas} from './map.json'
  export {Scene} from 'three'
`},format:'cjs',target:'node20',platform:'node',loader:{'.webp':'empty'},bundle:true,write:false})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,coastalPlan,settlement,atlas,origin,pilot,Scene}=mod.exports
const scene=new Scene(),ground=createGround(),town=settlement(scene,{},ground)
const sites=atlas.houses.filter(([id])=>coastalPlan.has(id))
const land=ground.build(null),edges=new Map()
let cells=0,seams=0,support=0,samples=0,wings=0,parts=0
land.traverse(o=>{
  const {position:p,swardTone:weights}=o.geometry?.attributes||{}
  if(!weights)return
  assert.equal(weights.count,p.count)
  for(let k=0;k<weights.count;k++){
    if(!weights.getX(k))continue
    cells++
    const e=-p.getX(k),n=p.getZ(k),h=p.getY(k)
    assert(e>=-1512&&e<=-608&&n>=2200&&n<=3872&&h>0&&h<35)
    const point=e+','+n,val=weights.array.slice(k*4,k*4+4)
    if(edges.has(point)){seams++;assert.deepEqual(val,edges.get(point))}
    edges.set(point,val)
  }
})
assert.equal(sites.length,9)
assert(cells>5000&&seams>25)
const object=scene.getObjectByName('格伦达菲厄泽 · 岸边村镇')
const p=object.geometry.attributes.position
let min=Infinity,worst=Infinity,passes=0
const outside={heightAt(x,z){
  const e=-origin.x-x,n=origin.z+z
  return Math.max(0,ground.elevation(e,n),town.height(e,n))-origin.y
}}
for(const [id,e,n,,,rot] of sites){
  const c=Math.cos(rot),s=Math.sin(rot)
  const plan=coastalPlan.get(id)
  let roofs=0,bases=0
  for(let k=0;k<p.count;k++){
    const de=-p.getX(k)-e,dn=p.getZ(k)-n,y=p.getY(k)
    if(Math.abs(de)>48||Math.abs(dn)>48)continue
    const x=-c*de-s*dn,z=-s*de+c*dn
    if(!plan.some(([l,r,a,b])=>x>l-.41&&x<r+.41&&z>a-.41&&z<b+.41))continue
    assert(Number.isFinite(y))
    const g=ground.elevation(e+de,n+dn)
    if(y-g>1.7)roofs++
    if(y-g<-.15)bases++
    min=Math.min(min,town.height(e+de,n+dn)-y)
    samples++
  }
  assert(roofs>6&&bases>1,'No structure at '+id)
  wings+=plan.length;parts+=roofs;support+=bases
  for(const fast of [false,true])for(const theta of [rot,rot+Math.PI/2,rot+Math.PI,rot-Math.PI/2]){
    const sn=Math.sin(theta),cs=Math.cos(theta)
    const f={x:-origin.x-e-87*sn,z:n-origin.z-87*cs,yaw:theta,alt:1}
    const helm=pilot(f,outside);helm.reset();helm.changeAltitude(-100)
    let crossed=false
    for(let i=0;i<265;i++){
      helm.move(1/30,0,1,-1,fast)
      const distance=Math.hypot(-origin.x-f.x-e,origin.z+f.z-n)
      if(distance>48&&crossed)break
      if(distance>47)continue
      if(distance<1.26)crossed=true
      for(let dx=-4.2;dx<=4.8;dx+=1.49)for(let dz=-8.6;dz<=6.61;dz+=1.9){
        const h=outside.heightAt(f.x+cs*dx+sn*dz,f.z+cs*dz-sn*dx)
        worst=Math.min(worst,f.alt-1.47-h)
      }
    }
    assert(crossed,'Course did not reach '+id)
    passes++
  }
}
console.log({cells,seams,samples,wings,parts,support,structureMargin:min,passes,clearance:worst})
assert(min>.1&&worst>.1)
