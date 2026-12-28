// Two nested grids. Verify the indexed triangles, collision heights and
// shared vertices, then descend beside each support and along the new lane.
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const mod={exports:{}}
const bundle=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {driveAt,notice} from './rill.js'
  export {footGravel} from './round-stones.js'
  export {approachPosts} from './roadside.js'
  export {settlement} from './settlement.js'
  export {batch} from '../outside-art.js'
  export {Scene,ShaderMaterial,Vector3} from 'three'
`},format:'cjs',platform:'node',target:'node20',bundle:true,write:false})
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,driveAt,notice,footGravel,approachPosts,settlement,batch,Scene,ShaderMaterial,Vector3}=mod.exports
const terrain=createGround(),ground=terrain.elevation
const mat=new ShaderMaterial()
const blocks=terrain.build(mat)
const rings=new Map()
function ring(x,z,right,top,bottom,left,d,flags){
  if((x===left||x===right)&&z<=top&&z>=bottom||
     (z===top||z===bottom)&&x>=left&&x<=right){
    assert.equal((x-left)%d,0)
    assert.equal((z-bottom)%d,0)
    return flags
  }
}
const nets=['教会山','山脚 · 沟麓草坡','山脚 · 牧栏小径']
const area=[0,0,0]
// Count the finite flecks in the two narrow aprons. Tile seams share
// vertices, so count each surveyed half-metre site only once.
const aprons=[[-9,340,1,348],[-17,348,-8,357],[-22,357,-12,370],[-27,385,-16,408]]
const frost=aprons.map(()=>new Set())
let pale=0,green=0
for(const mesh of blocks.children){
  const k=nets.indexOf(mesh.name)
  if(k<0)continue
  const {attributes,index}=mesh.geometry
  const {position:p,normal:n,rills,drive}=attributes
  if(k){
    assert.equal(mesh.material.defines.KIRKJUFELL_FOOT,1)
    assert.equal(mesh.material.uniforms,mat.uniforms)
    assert.equal(rills.count,p.count)
    assert.equal(drive.count,p.count)
    for(let j=0;j<index.count;j+=3){
      const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2)
      const w=(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))
      assert(w<0,'Degenerate triangle or wrong winding')
      area[k]+=-w*.5
    }
  }
  for(const i of new Set(index.array)){
    const e=-p.getX(i),z=p.getZ(i)
    if(k){
      assert.equal(p.getY(i),ground(e,z),'Collision differs from render height')
      if(rills.getZ(i)>31)pale++
      if(rills.getZ(i)>45)aprons.forEach(([west,south,east,north],j)=>{
        if(west<=e&&e<east&&south<z&&z<=north)frost[j].add(4*e+1e5*z)
      })
      if(drive.getZ(i)>20)green++
      assert(drive.getZ(i)>=0&&drive.getZ(i)<=100)
      assert(rills.getY(i)<=31)
    }
    const levels=ring(e,z,64,548,320,-60,.5,3)||ring(e,z,44,516,428,-12,.25,6)
    if(!levels)continue
    const key=4*e+1e5*z
    const current=[p.getY(i),n.getX(i),n.getY(i),n.getZ(i)]
    const entry=rings.get(key)??{mask:levels,normal:current}
    assert.deepEqual(current,entry.normal,'Gap in edge height or normal at '+e+','+z)
    entry.mask&=~(1<<k)
    rings.set(key,entry)
  }
}
assert.deepEqual(area,[0,124*228-56*88,56*88])
assert.equal(rings.size,2*(124+228)/.5+2*(56+88)/.25)
for(const {mask} of rings.values())assert.equal(mask,0)
assert(pale>180&&green>500)
const uniforms={},scene=new Scene()
// Local crest-to-hollow relief in metres, independent of vertical datum.
for(const [x,n,u,v,min,max] of [[9,344,13,344,.18,.56],[-.5,362,-.5,364,.1,.43],
                                [-7.5,368,-7.5,371,.47,1.03]]){
  const rise=ground(x,n)-ground(u,v)
  assert(rise>min&&rise<max,'Shoulder profile changed at '+x+','+n)
}
const cover=frost.map(s=>s.size)
for(const [j,lo,hi] of [[0,28,65],[1,27,60],[2,7,26],[3,65,118]]){
  assert(cover[j]>lo&&cover[j]<hi,'Missing or merged frost band '+j)
}
// Settlement attaches the verge after terrain construction, as in scene.js.
scene.add(blocks)
const map=settlement(scene,uniforms,terrain)
const tufts=scene.getObjectsByProperty('name','山脚 · 沟坎草簇')
assert.equal(tufts.length,1)
const bank=tufts[0],sedge=scene.getObjectByName('54 号公路 · 路肩草丛')
const {root,aspect,form,position}=bank.geometry.attributes
assert.equal(bank.material,sedge.material,'The verge must reuse the existing grass shader')
assert.equal(form,sedge.geometry.attributes.form)
assert.equal(position,sedge.geometry.attributes.position)
assert(root.count>300&&root.count*bank.geometry.index.count/3<30000)
let feet=0
for(let i=0;i<root.count;i++){
  const x=-root.getX(i),n=root.getZ(i),y=root.getY(i)
  const [mid,half,scale]=driveAt(n)
  assert((x-mid)*scale-half>4.5&&root.getW(i)<.21)
  assert(Math.abs(y-ground(x,n))<.001)
  // Reproduce both edges of each blade at full detail, before any wind.
  for(let j=0;j<form.count;j++){
    if(position.getY(j)!==0)continue
    const a=form.getX(j)+aspect.getZ(i),radius=form.getY(j),w=position.getX(j)
    const dx=radius*Math.cos(a),dz=radius*Math.sin(a)
    const h=y+dx*aspect.getX(i)+dz*aspect.getY(i)-.022
    const gap=h-ground(x-dx+w*Math.sin(a),n+dz+w*Math.cos(a))
    assert(gap<0&&gap>-.06,'Detached or buried blade at '+x+','+n)
    feet++
  }
}
assert(feet>=18*root.count)
for(const [y,z,count] of [[18,357,root.count],[-18,357,0],[18,130,0],[18,358,root.count]]){
  bank.onBeforeRender(null,scene,{position:new Vector3(0,y,z)})
  assert.equal(bank.geometry.instanceCount,count)
}
console.log('Shoulder',cover,'frost sites,',root.count,'tufts,',feet,'blade roots')
const [e,z,w,h,top,yaw]=notice
const items=[]
approachPosts(batch(),(x,n,width,depth,t)=>{
  if(x< -62||x>1||n<390||n>434)return
  assert(map.height(x,n)>=t,'Support missing from collision map')
  items.push([x,n,t-ground(x,n)])
},terrain)
assert.equal(items.length,8)
assert.equal(items.filter(([x,n,y])=>y>.72&&y<.9).length,3)
assert(Math.abs(items[0][2]-top)<.01)
const gravel=footGravel(new Scene(),{},terrain)
const {anchor,axis}=gravel.geometry.attributes
assert(anchor.count>2000&&anchor.count<9000)
for(let i=0;i<anchor.count;i++){
  const x=-anchor.getX(i),n=anchor.getZ(i),r=axis.getX(i)
  const off=anchor.getY(i)-ground(x,n)
  assert(off>0&&off<.29*axis.getY(i),'Loose stone above ground')
  const u=Math.cos(yaw)*(x-e)+Math.sin(yaw)*(n-z)
  const v=-Math.sin(yaw)*(x-e)+Math.cos(yaw)*(n-z)
  assert(Math.hypot(Math.abs(u)-.44*w,v-.014)>.05+1.22*r,'Stone crosses a support')
}
assert(ground(e,z)+top-h>ground(e,z)+.72)
let prev,maxGrade=0,low=8,high=0
for(let n=321;n<=453;n+=.125){
  const [x,r,c]=driveAt(n)
  low=Math.min(low,r)
  high=Math.max(high,r)
  assert(r>1.88&&r<2.96&&c>.6&&c<=1)
  const y=ground(x,n)
  if(prev){
    const grade=Math.abs(y-prev.y)/Math.hypot(x-prev.x,.125)
    maxGrade=Math.max(maxGrade,grade)
  }
  // Physical extent and the flight envelope are different. Keep all
  // posts off the gravel, and test both wheel tracks against the
  // existing one-metre safety buffer around each post.
  for(const [u,v] of items)if(Math.abs(v-n)<.126)assert(Math.abs(u-x)*c>r+.08)
  for(const k of [-.868,0,.868]){
    const u=x+k/c
    assert(map.height(u,n)<=ground(u,n),'Obstacle on the drive at '+n)
  }
  prev={x,y}
}
assert(maxGrade<.25)
console.log('Trailhead',rings.size,'seam vertices,',anchor.count,'stones,',items.length,
            'objects, lane',2*low,2*high,'m, grade',maxGrade.toFixed(4))
