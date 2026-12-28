// Check the real mesh in metres, before the first render. No browser or
// photography needed. Run node tests/iceland-peat.cjs from the project.
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const pack=require('../web/iceland/peat.json')
const {grid:g,rubble:b}=pack
const app=buildSync({
  stdin:{contents:`
    export {createGround} from './ground.js'
    export {riverHeight} from './falls.js'
    export {peatBank,peatHeight} from './peat.js'
    export {Scene} from 'three'`,resolveDir:resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',app.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,riverHeight,peatBank,peatHeight,Scene}=mod.exports
const ground=createGround(),scene=new Scene()
assert(peatHeight(17,14)>11&&peatHeight(1,2)===0)
peatBank(scene,{},ground)
const [bank,rocks,tufts]=scene.children.map(m=>m.geometry)
assert(bank.index.count>400000&&rocks.index.count>37000&&tufts.index.count>110000)
const pos=bank.attributes.position.array
const count=g.nx*g.ny
const edges=new Uint8Array(count*2)
let maximum=-Infinity,minimum=Infinity,checks=0,exposed=0
for(const geom of [bank,rocks,tufts]){
  const xyz=geom.attributes.position.array,ix=geom.index.array
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2]
    assert(a!==b&&b!==c&&a!==c,'Degenerate triangle indices')
    if(geom===bank){
      if(b-a===1)edges[a*2]++
      if(c-a===1)edges[a*2]++
      if(c-b===1)edges[b*2]++
      if(b-a===g.nx)edges[a*2+1]++
      if(c-a===g.nx)edges[a*2+1]++
      if(c-b===g.nx)edges[b*2+1]++
    }
    const x=-(xyz[3*a]+xyz[3*b]+xyz[3*c])/3
    const z=(xyz[3*a+2]+xyz[3*b+2]+xyz[3*c+2])/3
    const h=(xyz[3*a+1]+xyz[3*b+1]+xyz[3*c+1])/3
    const clearance=peatHeight(x,z)-h
    minimum=Math.min(minimum,clearance)
    assert(clearance>.001,`Flight below face at ${[x,z,h]}`)
    checks++
  }
  for(let j=0;j<xyz.length;j+=3){
    if(xyz[j]===0)continue
    const x=-xyz[j],z=xyz[j+2],h=xyz[j+1]
    assert(Number.isFinite(h)&&x>5&&x<27&&z>6&&z<25)
    const clearance=peatHeight(x,z)-h
    minimum=Math.min(minimum,clearance)
    assert(clearance>.001&&riverHeight(x,z)>=h,`Flight below vertex at ${[x,z,h]}`)
  }
}
// Exterior perimeter elements must be buried at both ends and throughout
// the connecting segment, including where it tucks beneath the new wall.
let boundary=0
for(let i=0;i<edges.length;i++){
  assert(edges[i]<=2)
  if(edges[i]!==1)continue
  const j=3*(i>>1),k=j+3*(i%2?g.nx:1)
  for(let t=0;t<1.001;t+=.1){
    const x=pos[j]*(t-1)-pos[k]*t,z=pos[j+2]*(1-t)+pos[k+2]*t,h=pos[j+1]*(1-t)+pos[k+1]*t
    maximum=Math.max(maximum,h-ground.elevation(x,z))
    if(h>ground.elevation(x,z)-.02)exposed++
  }
  boundary++
}
assert(boundary>750&&maximum<-.02,`Exposed bank edge ${maximum} / ${exposed} samples`)

// The chart is affine on each rendered triangle, even when the slope
// rolls over. Recover the exact root under every stalk and gravel centre.
function sample(x,z,h){
  const u=(x-g.e)/g.dx,v=(z+g.slope*(h-g.offset)-g.t)/g.dt
  const i=Math.min(g.nx-2,Math.max(0,Math.floor(u)))
  const j=Math.min(g.ny-2,Math.max(0,Math.floor(v)))
  const a=3*(i+g.nx*j)+1,c=a+3*g.nx
  const s=u-i,t=v-j
  return s+t<=1?(1-s-t)*pos[a]+s*pos[a+3]+t*pos[c]:(s+t-1)*pos[c+3]+(1-t)*pos[a+3]+(1-s)*pos[c]
}
const {position,tone}=tufts.attributes
let stalks=0,pebbles=0,error=0
for(let i=0;i<position.count;){
  if(tone.getX(i)>=0){
    const x=-(position.getX(i)+position.getX(i+1))*.5
    const z=(position.getZ(i)+position.getZ(i+1))*.5
    const h=position.getY(i)+.013
    error=Math.max(error,Math.abs(h-sample(x,z,h)))
    stalks++
    i+=5
  }else{
    const x=-position.getX(i),z=position.getZ(i)
    const h=position.getY(i)+(position.getY(i+13)-position.getY(i))/1.82
    error=Math.max(error,Math.abs(h-sample(x,z,h)))
    pebbles++
    i+=14
  }
}
assert(stalks>4000&&pebbles>400&&error<.00002,`Detached accents ${error}`)
// UV seams and poles are split, but the stones have no open side.
const buf=rocks.attributes.position
const ring=b.sides+1
for(let k=0;k<b.count;k++){
  const a=k*b.rows*ring
  let lo=Infinity,hi=-Infinity
  for(let j=0;j<b.rows;j++){
    const start=a+j*ring
    for(let i=0;i<ring;i++){
      const v=start+i,x=-buf.getX(v),z=buf.getZ(v),h=buf.getY(v)
      if(i===ring-1||j===0||j===b.rows-1){
        assert(buf.getX(start)===-x&&buf.getZ(start)===z&&buf.getY(start)===h)
      }
      const d=Math.min(h-ground.elevation(x,z),h-sample(x,z,h))
      lo=Math.min(lo,d)
      hi=Math.max(hi,d)
    }
  }
  assert(lo<-.005,`Detached block ${k}, ${[lo,hi]}`)
}
for(let e=8;e<=14;e+=.125)for(let n=7.5;n<11;n+=.125)
  assert(riverHeight(e,n)>=11.28,`Submerged floor below the jet allowance at ${[e,n]}`)
console.log('Upper pool terrace',{checks,boundary,maximum,minimum,stalks,pebbles,error,blocks:b.count})
