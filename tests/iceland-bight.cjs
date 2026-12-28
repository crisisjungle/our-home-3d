/* Test decoded triangles, shared edges, anchored stones and simultaneous
 * water channels. Run node tests/iceland-bight.cjs from the project. */
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const bundle=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {bayPatches,bightRocks,tideChart} from './bight.js'
  export {mouthMap} from './foreshore.js'
  export {RGFormat,LinearFilter} from 'three'
`},bundle:true,format:'cjs',target:'node20',platform:'node',write:false})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,bayPatches,bightRocks,tideChart,mouthMap,RGFormat,LinearFilter}=mod.exports
const terrain=createGround(),land=terrain.elevation,blocks=terrain.build(null)
assert.equal(bayPatches.length,2)
let surf=0,base=0,shared=0,upper=0,maxDiff=0,internal=0,minY=Infinity,maxY=-Infinity
const seen=new Map()
const inside=(x,z)=>bayPatches.some(t=>x>=t.e&&x<=t.e+t.nx-1&&z<=t.n&&z>=t.n-t.ny+1)
blocks.traverse(o=>{
  const child=o.name==='教会山 · 东南岸'
  if(!child&&o.name!=='教会山')return
  const g=o.geometry,idx=g.index.array,{position:p,normal:n,mineral}=g.attributes
  for(let k=0;k<idx.length;k+=3){
    const [i,j,h]=[idx[k],idx[k+1],idx[k+2]]
    const x=-p.getX(i),z=p.getZ(i)
    if(!child&&(x<520||x>792||z<424||z>948))continue
    const a=-p.getX(j),b=p.getZ(j),c=-p.getX(h),d=p.getZ(h)
    assert((a-x)*(d-z)-(b-z)*(c-x)>0,'Seam triangle reversed or flat')
    const e=(x+a+c)/3,f=(z+b+d)/3
    assert.equal(inside(e,f),child,'Overlapping terrain at '+[e,f])
    if(child){
      surf++
      maxDiff=Math.max(maxDiff,Math.abs(land(e,f)-(p.getY(i)+p.getY(j)+p.getY(h))/3))
    }else base++
  }
  for(const k of new Set(idx)){
    const x=-p.getX(k),z=p.getZ(k),y=p.getY(k)
    if(!inside(x,z))continue
    const normal=[n.getX(k),n.getY(k),n.getZ(k)]
    if(mineral&&Math.max(mineral.getX(k),mineral.getY(k),mineral.getZ(k))>0){
      minY=Math.min(y,minY);maxY=Math.max(y,maxY)
      if(mineral.getY(k)>12)upper++
      assert(y<=18&&y>=-1&&x>=380&&x<=790&&z>=300&&z<=1620)
    }
    const key=1024*z+x,other=seen.get(key)
    if(!other)seen.set(key,{y,normal,child})
    else if(other.child!==child||x===684&&z>608&&z<748){
      if(other.child!==child)shared++
      else internal++
      assert.equal(other.y,y,JSON.stringify({x,z,y,other,child}))
      for(let j=0;j<3;j++)assert(Math.abs(other.normal[j]-normal[j])<1e-6,'Normal split at '+[x,z])
    }
  }
})
assert(maxDiff<.0001&&shared>320&&internal>42&&surf>42000&&upper>800)
const map=mouthMap(terrain),{width,height,data:r}=map.image
assert.equal(width,441);assert.equal(height,281)
const used=tideChart(map,terrain)
assert.equal(used.format,RGFormat)
assert.equal(used.minFilter,LinearFilter)
assert.equal(used.magFilter,LinearFilter)
const rg=used.image.data
let finiteBed=0
for(let i=0;i<width*height;i++){
  assert.equal(r[i],rg[2*i])
  const h=land(366+i%width,328+2.1*Math.floor(i/width))
  if(Math.abs(h)>2.6)continue
  assert(Math.abs((rg[2*i+1]-128)/48-h)<=1/96+1e-6)
  finiteBed++
}
assert(finiteBed>1200)
const rocks=bightRocks(land,{}).geometry,{anchor,scaleRock}=rocks.attributes
let worst=0
for(let k=0;k<rocks.instanceCount;k++){
  const e=-anchor.getX(k),z=anchor.getZ(k),h=anchor.getY(k)
  assert(e>380&&e<790&&z>300&&z<1620)
  const d=Math.abs(h-land(e,z)-.047*scaleRock.getX(k))
  worst=Math.max(worst,d)
  assert(d<.0001&&scaleRock.getY(k)>scaleRock.getX(k)*.3)
}
assert(rocks.instanceCount>1600&&rocks.instanceCount<9000)
console.log({surf,base,shared,internal,upper,minY,maxY,maxDiff,finiteBed,stones:rocks.instanceCount,worst})
