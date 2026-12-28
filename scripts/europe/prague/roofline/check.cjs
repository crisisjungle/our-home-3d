// Node-side checks use the actual city, mask, and survey code. Canvas
// drawing is not needed for the empty set of imported paving rectangles.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../../../..')
const T=require('three')
const {buildSync}=require('esbuild')
const {outputFiles:[compiled]}=buildSync({
  stdin:{resolveDir:root,contents:`
    export {roofline} from './web/europe/prague/roofline/index.js'
    export {cutLoft} from './web/europe/prague/roofline/loft.js'
    export {stacks} from './web/europe/prague/roofline/stacks.js'
    export {frame} from './web/europe/prague/vitus/mesh.js'
    export {decode,survey} from './web/europe/prague/survey.js'
    export {relief} from './web/europe/fabric/relief.js'
    export {ridgeCaps} from './web/europe/fabric/ridges.js'
  `},
  target:'es2022',bundle:true,write:false,platform:'node',format:'cjs',
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}
})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {decode,survey,relief,ridgeCaps,frame,stacks,roofline}=mod.exports
const {header,meshes}=decode(fs.readFileSync(path.join(root,'web/europe/prague/data/city.bin')))
const loftCuts=mod.exports.cutLoft(meshes,header)
assert.equal(loftCuts,2)
meshes.surveyRelief=relief(header)
meshes.clayRidge=ridgeCaps(meshes.roofs,header)
const {group,survey:roof,dispose}=roofline(meshes,header)
const summary=group.userData.roofline
const expected={
  roofs:{77337:41,77503:17,77513:20,77698:44,77777:64,77913:17,77921:30,77962:28,78089:5,77974:23,78053:55,78103:28},
  surveyRelief:{77503:196,77513:54,77698:54,77777:40,77921:60,77962:10,77974:24,78053:10},
  wall3:{77513:4,77698:2,77962:3,77921:4},
  wall7:{77513:9,77698:18,77962:1,77921:21},
  clayRidge:{77503:26,77513:26,77974:26,77962:26,77921:26}
}
for(const [key,wanted] of Object.entries(expected)){
  const m=meshes[key],observed={}
  for(let i=0;i<m.owners.length;i++){
    if(!m.superseded?.[i])continue
    const id=header.features[m.owners[i]][0]
    observed[id]=(observed[id]||0)+1
    if(key==='roofs'&&m.retired?.[i])assert(['77513','77698','77921','77962','78089'].includes(id),'retired roof owner')
    if(key==='surveyRelief')assert(m.retired[i],'old attachments must be retired')
  }
  assert.deepEqual(observed,wanted,key)
}
assert.equal(group.children.length,9)
assert.deepEqual(summary.openings,{sashes:6,panes:36,ventGrilles:3,attic:1})
assert.equal(summary.terrace.id,'77513')
assert(summary.terrace.triangles>0&&summary.terrace.triangles<6900)
assert(summary.triangles-summary.terrace.triangles-summary.outlet.triangles-summary.frontPair.triangles<20000)
assert.deepEqual(summary.outlet.panels,[0,6])
assert.equal(summary.outlet.guards,25)
assert.deepEqual(summary.outlet.back,[6,19])
assert.deepEqual(summary.outlet.lid,{roofs:19,wall7:18})
assert.equal(summary.outlet.retired,108)
assert(summary.frontPair.triangles<26500&&summary.frontPair.triangles>16500)
assert.deepEqual(summary.frontPair.details[0],{back:82,pipes:5,blades:6})
assert.deepEqual(summary.frontPair.details[1],{back:91,caps:5,vents:8,receivers:3,windows:2,panes:9,valley:2})
assert.deepEqual(summary.frontPair.details[2],{old:5,windows:4,chimney:1,hooks:6,tiles:5})
assert.equal(summary.outlet.caps,7)
const {rise}=require('../../../../web/europe/prague/roofline/moss.json')
assert.equal(rise.length,3)
assert(summary.outlet.runs.every((n,i)=>Math.abs(n-rise[i][1])<.043))
assert(summary.outlet.triangles>22900&&summary.outlet.triangles<24800)
assert.equal(summary.triangles,roof.indices.length/3)
assert.equal(roof.owners.length,summary.triangles)
assert.equal(new Set(roof.owners).size,12)
const exterior=require('../../../../web/europe/prague/roofline/eaves.json')
for(const pt of exterior.corners.flat()){
  let distance=Infinity
  const q=new T.Vector3(...pt)
  for(const child of group.children){
    const pos=child.geometry.attributes.position
    for(let i=0;i<pos.count;i++)distance=Math.min(distance,q.distanceTo(new T.Vector3().fromBufferAttribute(pos,i)))
  }
  assert(distance<.066,'Courtyard reveal lost '+[pt,distance])
}
// The four reprojected gable tips must actually be emitted vertices.
for(const p of require('./crests.json').world){
  let nearest=Infinity
  for(let k=0;k<roof.position.length;k+=3){
    const q=roof.position
    nearest=Math.min(nearest,Math.hypot(p[0]-q[k],p[1]-q[k+1],p[2]-q[k+2]))
  }
  assert(nearest<.001,'dormer tip moved from '+p)
}
const tri=new T.Triangle()
for(const {geometry:g,name} of group.children){
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),name)
  const v=g.attributes.position
  for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=g.index.array.subarray(i,i+3)
    assert(Math.max(a,b,c)<v.count,name)
    tri.setFromAttributeAndIndices(v,a,b,c)
    assert(tri.getArea()>1e-8,name+' degenerate face '+i/3)
  }
  g.computeBoundingBox()
  assert(g.boundingBox.min.y>17.64&&g.boundingBox.max.y<34,name+' strayed off roof')
  // Only the newly measured gutter, yard and its lower pitch may be
  // below the 20 m floor of the previous nine houses.
  for(let j=0;j<v.count;j++)if(v.getY(j)<=20){
    const apron12=v.getX(j)> -380.96&&v.getX(j)< -375&&v.getZ(j)> -98.6&&v.getZ(j)< -95.31&&v.getY(j)>19.94
    assert(apron12||v.getX(j)> -376&&v.getX(j)< -358.2&&v.getZ(j)> -115.6&&v.getZ(j)< -91.15,
      'out-of-scope low vertex in '+name)
  }
}
const ctx={beginPath(){},fill(){},stroke(){},translate(){},fillRect(){}}
global.document={createElement(type){assert.equal(type,'canvas');return {getContext:()=>ctx}}}
const query=survey({...meshes,rooflineRoof:roof},header,[])
delete global.document
group.updateMatrixWorld(true)
const ray=new T.Raycaster()
let shots=0
function check(x,z,id,lo,hi){
  ray.set(new T.Vector3(x,55,z),new T.Vector3(0,-1,0))
  const p=ray.intersectObjects(group.children,false)[0]
  assert(p,'No geometry '+[x,z,id])
  const hit=query.lookup(x,z)
  assert.equal(hit.id,id,'owner at '+[x,z])
  assert(p.point.y>=lo&&p.point.y<=hi,'outside section '+[x,z,p.point.y,lo,hi])
  assert(Math.abs(hit.y-p.point.y)<.035,'survey mismatch '+[x,z,hit.y,p.point.y])
  shots++
}
const a=[-406.45,-111.95],b=[-403.35,-144.65],c=[-393.95,-110.15],d=[-391.65,-142.85]
const f={east:frame(a,b),street:frame(a,c),back:frame(c,a),north:frame(b,d)}
const wing=frame([-457.65,-69.7],[-447.35,-68.05])
for(const original of [true,false]){
  query.setOriginal(original)
  const bay47=frame([-394,-109.90],[-386.15,-108.60])
  // Projecting ridge, its two low dormer noses and the two side panes.
  for(const [u,d,h] of [[.797,5.944,22.465],[7.351,6.118,22.566],
    [2.506,2.228,25.794],[5.481,2.128,25.682],[3.964,5.95,25.197],
    [4.,4.33,25.207],[4.,3.88,25.203]]){
    check(...bay47.plan(u,d),'77513',h-.031,h+.031)
  }
  for(const [x,z,h,id] of [[-391.353,-111.299,25.271,'77513'],[-388.599,-110.891,25.424,'77513'],
    [-384.519,-111.605,25.825,'77698'],[-380.337,-109.871,26.296,'77698']])check(x,z,id,h-.029,h+.029)

  const fg=require('../../../../web/europe/prague/roofline/forefield.json')
  const axes=fg.axes.map(pair=>frame(...pair))
  for(const [i,rows] of fg.ridges.entries()){
    for(const [u,d,h] of rows.slice(1,i===2?3:-1)){
      check(...axes[i].plan(u,d),i?'77921':'77962',h+.031,h+.087)
    }
  }
  // Check both the masonry rim and shafts. A solid block at cap height
  // would pass the first five tests but cannot pass the next eight.
  const wells={square:[[0,0]],double:[[0,-.25],[0,.25]],
    elbow:[[-.2575,-.25],[-.2575,.25],[.2425,.271]],brick:[[0,0]],mast:[[0,0]]}
  for(const [key,[x,z,h,w,d,angle]] of Object.entries(fg.caps)){
    const t=frame([x,z],[x+Math.sin(angle),z-Math.cos(angle)])
    check(...t.plan(-.396*w,.44*d),'77921',h-.014,h+.016)
    for(const [u,v] of wells[key])check(...t.plan(w*u,d*v),'77921',h-.329,h-.302)
  }
  for(const key of ['single','eight']){
    const [u,d,h,w,l,r,q]=fg[key],pitch=axes[2]
    for(const s of (key==='single'?[.46]:[.125,.375,.625,.875])){
      for(const t of (key==='single'?[.47]:[.25,.75])){
        const a=(s-.5)*w,b=(t-.5)*l,c=b*Math.cos(q)-.012*Math.sin(q)
        const xy=pitch.plan(u+a*Math.cos(r)-c*Math.sin(r),d+a*Math.sin(r)+c*Math.cos(r))
        const level=h-b*Math.sin(q)-.012*Math.cos(q)
        check(...xy,'77921',level-.018,level+.018)
      }
    }
  }
  const g52=frame([-361.85,-92.40],[-361.25,-108.70])
  for(const [u,d,h] of [[9.67,-.276,19.739],[12.39,-.697,19.276],[4.393,1.168,19.354],
    [2.824,1.126,19.32],[11.767,.311,20.029],[15.531,.133,20.014],[.5,-.06,20.16],[4,.127,20.187]]){
    check(...g52.plan(u,d),'78089',h-.029,h+.029)
  }
  check(-362.872,-108.386,'78089',23.461,23.506)
  for(const [x,z] of [[-379.562,-95.387],[-374.29,-94.336],[-368.654,-92.268],[-363.53,-91.464]]){
    assert(query.height(x,z)<14,'front obstructed '+[x,z])
  }
  // Pixel centres from the IPR 34 mm grid. Check the transferred roof
  // as well as the fitted surface on both sides of the new inflection.
  for(const [x,z,h] of [[-384.8438,-105.7207,25.895],[-384.0487,-104.7879,25.439],[-383.7129,-101.1088,23.369],
    [-382.1112,-103.3787,24.931],[-381.1425,-106.1611,26.739],[-380.7657,-103.2214,25.077],
    [-386.3456,-101.2219,23.084],[-382.5694,-99.3446,22.6],[-383.8966,-99.6023,22.551],
    [-383.2097,-100.3216,23.025],[-384.4895,-99.2374,22.272],[-385.2098,-99.6868,22.397],
    [-386.5189,-99.9286,22.343]])check(x,z,'77698',h-.03,h+.03)
  const here=require('../../../../web/europe/prague/roofline/hearth.json')
  for(const [name,[x,z,h]] of Object.entries(here.caps)){
    check(x+.026,z+.023,['bay','rear'].includes(name)?'77513':'77698',h-.015,h+.674)
  }
  for(const [i,[x,z,y,r,h,a]] of here.dormers.entries()){
    for(const d of [.07,.61,1.192]){
      const top=y+d*rise[i][0]
      check(x+d*Math.sin(a),z-d*Math.cos(a),'77698',top-.005,top+.107)
    }
    for(const s of [-.82,.82]){
      check(x+s*r*Math.cos(a)+.27*Math.sin(a),z+s*r*Math.sin(a)-.27*Math.cos(a),'77698',y-.82*h-.021,y-.82*h+.096)
    }
  }
  for(const [name,u,v,w,l,h,r,n,turn] of stacks){
    for(let i=0;i<n;i++){
      const span=(turn?l:w)/2,margin=name==='back'?.298:.258
      const t=(span-margin)*(2*i/(n-1)-1)
      const [x,z]=f[name].plan(u+(turn?0:t),v+(turn?t:0))
      const height=h+r*(name==='back'&&i===n-1?.718:1)
      check(x+.034,z+.008,'77503',height-.15,height+.026)
    }
  }
  for(const [u,v] of [[11.675,5.65],[15.96,5.5],[21.095,5.45],[24.19,5.88]])
    check(...f.east.plan(u,v),'77503',27.2,27.59)
  for(const v of [1.2,2.05,3.1,4.2])for(const u of [6.1,7.05,8.18])
    check(...f.east.plan(u,v),'77503',26.82,30.3)
  // This was a solid false-positive box generated by the old fit.
  check(...f.east.plan(12.85,1.377),'77503',28.94,29.89)
  for(const u of [1.78,3.81,5.86,8.66])check(...wing.plan(u,-5.1),'77974',27.4,28.31)
  for(const u of [2.03,4.08,6.15,8.21])check(...wing.plan(u,4.75),'77974',27.55,27.85)
  check(...wing.plan(3.11,.005),'77974',29.32,29.5)
  for(const x of [-481.55,-478.75,-475.88])check(x,-68.3,'78103',24,24.55)
  for(const z of [-46.27,-49.58,-52.72])check(-473.55,z,'78103',24,24.55)
  for(const x of [-434,-423,-407,-398,-395]){
    const z=-92.5+.299*(x+397)
    assert(query.height(x,z)<14,'street obstructed '+[x,z])
  }
}
console.log(JSON.stringify({...summary,shots}))
query.mask.dispose()
dispose()
for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose()}
