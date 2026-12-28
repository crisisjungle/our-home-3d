// Check the two north-bank paths against the terrain used by the pilot.
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const {inflateSync}=require('node:zlib')
const bundle=buildSync({
  stdin:{contents:`
    export {createGround} from './ground.js'
    export {coveHeight} from './cove.js'
    export {batch} from '../outside-art.js'
    export {roads} from './settlement.js'
  `,resolveDir:resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,coveHeight,batch,roads}=mod.exports
const survey=require('../web/iceland/north-walk.json')
const walks=require('../web/iceland/walks.json')
const views=require('../scripts/iceland/compare/views.json')
const ground=createGround(),height=ground.elevation

// Check every seam vertex, including the rear side beyond the path.
const {nx,ny,e,n,pitch,unit}=survey
const bytes=inflateSync(Buffer.from(survey.correction,'base64'))
assert.equal(bytes.length,nx*ny*2)
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x=e+i*pitch,z=n-j*pitch
  const shift=unit*bytes.readInt16LE(2*(j*nx+i))
  if(i===0||j===0||i===nx-1||j===ny-1||z<=8||x<=-14.5)assert.equal(shift,0)
  if(x>4&&x<55&&z>12){
    const base=ground.scatterHeight(x,z)
    assert(Math.abs(height(x,z)-base-shift)<.00001,'Scatter datum drift at '+[x,z])
  }
}
// The two centre lines meet and leave the loop at the same points.
// Heights below are in metres, before the 42 mm paving finish.
const main=walks.splices[473963275][3].filter(([x])=>x<=62.9).reverse()
const loop=walks.splices[518422992][3]
for(const p of [loop[0],loop.at(-1)])assert(main.some(q=>q[0]===p[0]&&q[1]===p[1]))
for(const [x,z,y] of [[-14.8,9.7,22.75],[19.21,25.55,18.90],[31.7,29.68,15.68],
    [39.5,31.75,13.55],[48.3,34.26,11.34],[40.15,27.2,12.41],[47.35,14.3,10.96]]){
  assert(Math.abs(height(x,z)-y)<.13,'Tread height at '+[x,z])
}
for(const trail of [main,loop])for(let i=1;i<trail.length;i++){
  const [x,z]=trail[i-1],[u,v]=trail[i]
  const length=Math.hypot(u-x,v-z),steps=Math.ceil(length/.25)
  let last=height(x,z)
  for(let j=1;j<=steps;j++){
    const y=height(x+(u-x)*j/steps,z+(v-z)*j/steps)
    assert(Math.abs(y-last)<.43*length/steps,'Step on '+[x,z,u,v])
    last=y
  }
}

// Both bank cameras should see the exposed upper section over the
// earlier knoll. Check intervening terrain outside the local verge.
let tested=0,visible=0
for(const name of ['bank83','bank84']){
  const [cx,cz,cy]=views[name][0]
  for(let i=1;i<main.length;i++){
    const [a,b]=main[i-1],[u,v]=main[i]
    for(let j=0;j<24;j++){
      const x=a+(u-a)*j/24,z=b+(v-b)*j/24,y=height(x,z)+.042
      if(x<14||x>38)continue
      const range=Math.hypot(cx-x,cz-z)
      let gap=Infinity
      for(let d=1.85;d<range-1.;d+=.1){
        const t=d/range
        gap=Math.min(gap,y+(cy-y)*t-height(x+(cx-x)*t,z+(cz-z)*t))
      }
      tested++
      if(gap>0)visible++
    }
  }
}
assert(tested>100&&visible/tested>.95,'Upper path hidden by the grassy shelf')
const cove=require('../scripts/iceland/reconstruction/cove.json')
for(const [i,[x,z]] of [...cove.west,...cove.east].entries()){
  const top=survey.tops[i]
  assert(top-height(x,z)>.08,'Buried outcrop at '+[x,z])
  assert(coveHeight(x,z)>=top+.25,'Clearance under the exposed rocks')
}
// Verify the actual split pavement faces, including the hairpin and
// both intersections. They must stay on the rendered ground triangles.
const b=batch()
roads(b,ground,{drive(){}})
const road=b.geometry(),p=road.attributes.position,style=road.attributes.pattern
let faces=0
for(let i=0;i<road.index.count;i+=3){
  const a=road.index.getX(i)
  if(Math.abs(style.getZ(a)-1.022)>.0001)continue
  const v=[a,road.index.getX(i+1),road.index.getX(i+2)]
  const mean=axis=>v.reduce((sum,k)=>sum+p.getComponent(k,axis),0)/3
  const x=-mean(0),z=mean(2)
  assert(Math.abs(mean(1)-height(x,z)-.042)<.001,'Detached paving at '+[x,z])
  faces++
}
assert(faces>2000,'Missing dark gravel surfaces')
console.log('North bank',{visible,tested,faces,blocks:survey.tops.length})
