/* Verify the decoded stereo surface and view-dependent Gaussian field
 * using the exact terrain, GPU attribute packing and sort used in the game. */
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const bundle=buildSync({
  stdin:{contents:`
    export {createGround} from './ground.js'
    export {basaltShelf} from './shelf.js'
    export {riverbank} from './riparian.js'
    export {rockGaussians} from './gaussian.js'
    export {fragments} from './talus.js'
    export {ledges} from './ledges.js'
    export {Scene,PerspectiveCamera,Vector3} from 'three'
  `,resolveDir:resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,basaltShelf,rockGaussians,Scene,PerspectiveCamera,Vector3}=mod.exports
const terrain=createGround(),scene=new Scene()
// Check the actual near and distant triangle lists. Every boundary vertex
// must survive simplification, including half-metre points where two tiles
// can change level at different moments as the viewer crosses the summit.
const blocks=terrain.build(null),lods=blocks.children.filter(o=>o.isLOD)
assert(lods.length>40)
// Mýrarhyrna covers the transition from the 20 m bay to the 4 m
// peninsula. The horizontal coordinate unfolds the far side of the ridge.
{
  const tile=require('../web/iceland/detail.json').find(row=>row.kind==='myrarhyrna')
  assert(tile&&tile.parent===1&&tile.insets.includes(2))
  const {e:w,n:t,nx,ny,pitch}=tile,r=w+(nx-1)*pitch,b=t-(ny-1)*pitch
  assert(r<=-850&&w< -1200&&r> -1200&&20%pitch===0&&4%pitch===0)
  const edges=new Map()
  const key=(x,y)=>x*10000+y
  let area=0,faces=0,lip=0,minGap=Infinity
  const inside=(x,y)=>x>w&&x<r&&y>b&&y<t
  const edge=(x,y)=>((x===w||x===r)&&y>=b&&y<=t)||((y===b||y===t)&&x>=w&&x<=r)
  for(const block of blocks.children){
    const west=block.name==='Mýrarhyrna · 东坡'
    if(!west&&block.name!=='峡湾'&&block.name!=='教会山')continue
    const {position:p,normal:n,uv}=block.geometry.attributes
    const index=block.geometry.index.array,used=new Uint8Array(p.count)
    for(let i=0;i<index.length;i+=3){
      const a=index[i],c=index[i+1],d=index[i+2]
      used[a]=used[c]=used[d]=1
      if(!west){
        assert(!inside(-(p.getX(a)+p.getX(c)+p.getX(d))/3,(p.getZ(a)+p.getZ(c)+p.getZ(d))/3))
        continue
      }
      const cross=(p.getZ(c)-p.getZ(a))*(p.getX(d)-p.getX(a))-(p.getX(c)-p.getX(a))*(p.getZ(d)-p.getZ(a))
      assert.equal(cross,pitch*pitch)
      area+=cross*.5
      faces++
    }
    if(west)assert.equal(uv.count,p.count)
    const unfolded=i=>-p.getX(i)-.72*p.getY(i)-127.5*uv.getX(i)
    for(let k=0;k<p.count;k++)if(used[k]){
      const x=-p.getX(k),y=p.getZ(k),z=p.getY(k)
      if(west){
        assert(Math.abs(terrain.elevation(x,y)-z)<.0001)
        assert(unfolded(k)>=-2240&&unfolded(k)<=-880)
        if(k>0&&p.getZ(k-1)===y)minGap=Math.min(minGap,unfolded(k)-unfolded(k-1))
      }
      if(!edge(x,y))continue
      const id=key(x,y),prior=edges.get(id)||{height:z,normal:[n.getX(k),n.getY(k),n.getZ(k)]}
      assert.equal(prior.height,z)
      assert.deepEqual(prior.normal,[n.getX(k),n.getY(k),n.getZ(k)])
      prior[west?'child':'parent']=true
      edges.set(id,prior)
    }
  }
  assert.equal(area,(r-w)*(t-b))
  assert.equal(edges.size,2*(nx+ny-2))
  for(const entry of edges.values())assert(entry.child&&entry.parent)
  assert(minGap>.5)
  for(let x=w;x<=r;x+=pitch*.5)for(const y of [t,b]){
    lip=Math.max(lip,Math.abs(terrain.elevation(x,y+1e-6)-terrain.elevation(x,y-1e-6)))
  }
  for(let y=b;y<=t;y+=pitch*.5)for(const x of [w,r]){
    lip=Math.max(lip,Math.abs(terrain.elevation(x+1e-6,y)-terrain.elevation(x-1e-6,y)))
  }
  assert(lip<.0001)
  for(const [x,y,h] of [[-1209.23,-189.66,291],[-1296.12,-78.57,272],[-1454.10,94.10,313]]){
    assert(Math.abs(terrain.elevation(x,y)-h)<3)
  }
  console.log('Mýrarhyrna',{pitch,faces,area,shared:edges.size,lip,minGap})
}
const fly=new PerspectiveCamera()
const seams=new Map()
const crestFaces=[0,0]
let nearFaces=0,farFaces=0
blocks.updateMatrixWorld(true)
for(const tile of lods){
  const [fine,far]=tile.levels.map(l=>l.object)
  const a=fine.geometry.attributes.position,b=far.geometry.attributes.position
  assert.equal(a,b)
  assert(a.array.every(Number.isFinite))
  assert(fine.geometry.attributes.normal.array.every(Number.isFinite))
  const width=Math.round((a.getX(0)-a.getX(a.count-1))*2)+1,rows=a.count/width
  assert(Number.isInteger(rows)&&width%2===1&&rows%2===1)
  for(const [index,obj] of [fine,far].entries()){
    const ids=obj.geometry.index.array,used=new Uint8Array(a.count)
    let area=0
    for(let j=0;j<ids.length;j+=3){
      const x=ids[j],y=ids[j+1],z=ids[j+2]
      const cross=(a.getZ(y)-a.getZ(x))*(a.getX(z)-a.getX(x))-(a.getX(y)-a.getX(x))*(a.getZ(z)-a.getZ(x))
      assert(cross>0)
      area+=cross*.5;used[x]=used[y]=used[z]=1
      if(a.getX(x)<=-253&&a.getX(x)>=-266&&a.getZ(x)>1392&&a.getZ(x)<1411){
        const e=-(a.getX(x)+a.getX(y)+a.getX(z))/3
        const n=(a.getZ(x)+a.getZ(y)+a.getZ(z))/3
        if(e>254&&e<264&&n>1394&&n<1409){
          crestFaces[index]++
          const h=(a.getY(x)+a.getY(y)+a.getY(z))/3
          if(!index)assert(Math.abs(terrain.elevation(e,n)-h)<.0001,'Crest surface disagrees with collision')
          assert.equal(cross,index?1:.25)
        }
      }
    }
    assert.equal(area,(width-1)*(rows-1)*.25)
    if(index)farFaces+=ids.length/3
    else nearFaces+=ids.length/3
    for(let i=0;i<a.count;i++){
      if(i%width!==0&&i%width!==width-1&&i>=width&&i<a.count-width)continue
      assert(used[i],'Missing edge sample')
      const x=-a.getX(i),n=a.getZ(i),v=a.getY(i)
      const key=x*10000+n
      if(seams.has(key))assert.equal(seams.get(key),v)
      seams.set(key,v)
      assert(Math.abs(terrain.elevation(x,n)-v)<.0001)
    }
  }
  for(const [d,close] of [[625,true],[1050,false],[906,false],[782,true]]){
    fly.position.copy(tile.position);fly.position.z-=d
    fly.updateMatrixWorld(true);tile.update(fly)
    assert.equal(fine.visible,close);assert.equal(far.visible,!close)
  }
}
assert(farFaces<nearFaces*.36)
assert.deepEqual(crestFaces,[1200,300])
assert.equal(terrain.elevation(238,1452),463)
for(const [e,n,h] of [[260,1398,458.11],[258,1400,457.39],[259.5,1399.5,458.485]])
  assert(Math.abs(terrain.elevation(e,n)-h)<.001,'South crest patch missing or applied twice')
// The toe crosses three different parent spacings. Test edge values
// at the corners, the intermediate 0.5m vertices and between vertices.
let maxLipJump=0
const checkEdge=(e,n,de,dn)=>{
  const a=terrain.elevation(e-de,n-dn),b=terrain.elevation(e+de,n+dn)
  maxLipJump=Math.max(maxLipJump,Math.abs(a-b))
}
for(let x=96;x<=520;x+=.25){
  checkEdge(x,408,0,1e-6)
  checkEdge(x,1040,0,1e-6)
}
for(let n=408;n<=1040;n+=.25){
  checkEdge(96,n,1e-6,0)
  checkEdge(520,n,1e-6,0)
}
assert(maxLipJump<.0001,'A gap opens at a terrace boundary')
for(const [e,n,h] of [[217,488,47],[329,616,63],[303,639,78],[280,850,128],[294,975,181]]){
  assert(Math.abs(terrain.elevation(e,n)-h)<7,'A shelf moved off the measured step')
  let contact=0
  for(let x=-4;x<=4;x++)for(let z=-6;z<=6;z++)contact=Math.max(contact,terrain.scarp(e+x,n+z))
  assert(contact>.26,'Missing observed rock contact')
}
const walls=mod.exports.ledges(terrain,null),attrs=walls.geometry.attributes
assert.equal(attrs.position.count,attrs.uv.count)
let obs=0
for(let i=0;i<attrs.position.count;i++){
  if(attrs.uv.getX(i)<.25)continue
  const a=attrs.position
  assert(a.getY(i)-terrain.elevation(-a.getX(i),a.getZ(i))<=.95)
  obs++
}
assert(obs>35000)
walls.geometry.dispose()
console.log('Low contacts',obs,'vertices, worst change at border',maxLipJump)
const chips=mod.exports.fragments(terrain,{})
const {fragment:stones,lean}=chips.geometry.attributes
assert(stones.array.every(Number.isFinite)&&lean.array.every(Number.isFinite))
assert(stones.count>1000)
for(let i=0;i<stones.count;i++){
  const x=-stones.getX(i),n=stones.getZ(i),v=stones.getY(i)
  assert(v<terrain.elevation(x,n)+.0001)
  assert(stones.getW(i)*lean.getW(i)<1.15)
}
console.log('Summit and toe tiles',lods.length,'near/far',nearFaces,farFaces,'fragments',stones.count)
chips.geometry.dispose();chips.material.dispose()
blocks.traverse(o=>o.geometry?.dispose())
const cliff=basaltShelf(scene,{},terrain)
const {attributes:{position,sampleAt,normal},index}=scene.children[0].geometry
for(const a of [position,sampleAt,normal]){
  assert.equal(a.count,position.count)
  assert(a.array.every(Number.isFinite))
}
assert(index.array.every(i=>i<position.count))
let mapped=0,exposed=0,unprotected=0,worst=0,uvLeaks=0
for(let i=0;i<position.count;i++){
  const e=-position.getX(i),n=position.getZ(i),h=position.getY(i),ground=terrain.elevation(e,n)
  const w=sampleAt.getZ(i),s=sampleAt.getX(i),t=sampleAt.getY(i)
  assert(w>=0&&w<=1)
  if(w>.05){
    mapped++
    if(s<0||s>1||t<0||t>1)uvLeaks++
    if(h>ground)exposed++
  }
  const margin=Math.max(ground,cliff(e,n))-h
  if(margin<-.001)unprotected++
  worst=Math.min(margin,worst)
}
console.log({vertices:position.count,mapped,exposed,uvLeaks,unprotected,worst})
assert(mapped>10000&&exposed>9000,'The bank masks the measured basalt')
assert.equal(uvLeaks,0,'A weighted photograph sample falls outside the calibrated crop')
assert.equal(unprotected,0,'Collision height misses part of the bank')
// The east and west halves of the spit meet at E204. Sample both
// triangles at every edge vertex plus an interior point in each interval.
for(let i=0;i<=480;i++){
  const n=i*.25
  assert(Math.abs(terrain.elevation(204-1e-6,n)-terrain.elevation(204+1e-6,n))<.0001)
}
const shore=mod.exports.riverbank(scene,{},terrain),mesh2=scene.children.at(-1)
for(const [name,min] of [['草坡',750],['野花',4]]){
  const m=scene.getObjectByName('东岸 · '+name)
  const {root,tilt,form,position}=m.geometry.attributes
  for(const a of [root,tilt,form,position])assert(a.array.every(Number.isFinite))
  assert.equal(root.count,m.geometry.instanceCount)
  assert.equal(root.count,tilt.count)
  assert(root.count>min,'Missing east bank '+name)
  let gap=-Infinity
  for(let i=0;i<root.count;i++){
    const x=root.getX(i),z=root.getZ(i),y=root.getY(i),h=root.getW(i)
    assert(h>0&&h<=.306)
    assert(m.geometry.boundingSphere.containsPoint(new Vector3(x,y,z)))
    assert(y-terrain.elevation(-x,z)<.0001)
    for(let j=0;j<form.count;j++)if(position.getY(j)===0&&position.getX(j)<0){
      const angle=tilt.getZ(i)+form.getX(j)
      const dx=-Math.sin(angle)*form.getY(j),dz=Math.cos(angle)*form.getY(j)
      const base=y+tilt.getX(i)*dx+tilt.getY(i)*dz-.017
      gap=Math.max(gap,base-terrain.elevation(-x-dx,z+dz))
    }
  }
  console.log('East bank',name,root.count,'maximum exposed stem base',gap)
  assert(gap<.001,'Hovering stem on the east bank')
  for(const [x,expected] of [[-84,true],[-300,false]]){
    shore.update({position:new Vector3(x,7,2.5)})
    assert.equal(m.visible,expected)
  }
}
const {position:xyz,cover}=mesh2.geometry.attributes
assert(xyz.array.every(Number.isFinite)&&cover.array.every(Number.isFinite))
const detail=mesh2.geometry.index.count
const at=[0,0,0,0,0]
for(let i=0;i<cover.count;i++){
  const k=cover.getX(i),e=-xyz.getX(i),h=xyz.getY(i),n=xyz.getZ(i)
  assert(Number.isInteger(k)&&Math.abs(k)<=2)
  if(k<=0)assert(h<shore.height(e,n)+.0001)
  if(k===2&&cover.getY(i)===0)assert(Math.abs(terrain.elevation(e,n)-h-.022)<.001)
  at[k+2]++
}
assert(at.every(x=>x>2500))
// Both mouth rocks emerge in the 2021 orthomosaic. Require an embedded
// foot, exposed faces and a protected crown at each surveyed centre.
for(const [x,z,level,min,max] of [[84.15,18.82,.98,1.56,1.9],[103.64,29.45,0,.29,.66]]){
  let base=0,top=0,crown=-Infinity
  for(let i=0;i<cover.count;i++){
    if(cover.getX(i)!==0)continue
    const e=-xyz.getX(i),n=xyz.getZ(i),y=xyz.getY(i)
    if(Math.hypot(e-x,n-z)>.95)continue
    const bed=terrain.elevation(e,n)
    if(y<bed)base++
    if(y>Math.max(level+.13,bed))top++
    crown=Math.max(crown,y)
  }
  assert(base>10&&top>18&&crown>min&&crown<max,'Missing exposed river mouth rock')
  assert(shore.height(x,z)+.001>=crown)
}
// The wet notch interrupts the low turf just below the square rock.
assert(terrain.elevation(90,19.5)<.34&&terrain.elevation(90,17)>.66)
assert(terrain.elevation(91,19)<.29&&terrain.elevation(92,19)>.68)
// At the mapped tide mark, open cuts flank the two low bars.
for(const [e,n] of [[208.5,57.5],[212.5,61],[216.5,62],[212.5,75],[239.5,64.5],[242.5,58.5]]){
  assert(terrain.elevation(e,n)<-.035,'Blocked tidal channel')
}
for(const [e,n] of [[215.5,55],[239.5,74]])assert(terrain.elevation(e,n)>.02,'Submerged gravel bar')

// Keep the photographed gravel and grass out of the distant draw range
// for both approaches. Positive east runs along negative world X.
for(const e of [240,330]){
  shore.update({position:new Vector3(-e,3,39)})
  assert(mesh2.visible&&mesh2.geometry.drawRange.count<detail*.36)
}
// The cut below the lip must leave the gravel tongue intact. It is
// visible to both the photographer and a pilot approaching the bank.
{
  let exposed=0
  for(let i=0;i<cover.count;i++)if(cover.getX(i)===-2){
    const e=-xyz.getX(i),h=xyz.getY(i),n=xyz.getZ(i)
    const rise=h-terrain.elevation(e,n)
    assert(rise>-.02&&rise<.041,'Gravel skin detached from bank')
    if(h>10.86)exposed++
  }
  assert(exposed>35*16*16&&exposed<66*16*16,'Missing or oversized shingle bar')
  console.log('Exposed gravel area',exposed/256,'m2')
}
// Fly along the toe of the grass island. A vertical skirt, an exposed
// boundary or a detached patch here produces dark slits at grazing angles.
{
  const sides=new Map(),wetMetres=new Set(),indices=mesh2.geometry.index.array
  const lift=i=>xyz.getY(i)-terrain.elevation(-xyz.getX(i),xyz.getZ(i))
  let buried=0,shared=0
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(cover.getX(a)!==1)continue
    const dx=j=>xyz.getX(j)-xyz.getX(a),dz=j=>xyz.getZ(j)-xyz.getZ(a)
    assert(Math.abs(dz(b)*dx(c)-dx(b)*dz(c)-.01)<1e-5,'Folded or vertical turf triangle')
    for(const [j,k] of [[a,b],[b,c],[c,a]]){
      assert.equal(cover.getX(j),1)
      assert(lift(j)>-.021&&lift(j)<.22)
      const e=-xyz.getX(j),n=xyz.getZ(j)
      assert(shore.height(e,n)+.001>=xyz.getY(j),'Unprotected turf')
      if(n<0&&lift(j)>0&&Math.abs(cover.getY(j))<.08)wetMetres.add(Math.floor(e))
      const side=Math.min(j,k)*cover.count+Math.max(j,k)
      sides.set(side,(sides.get(side)||0)+1)
    }
  }
  for(const [side,count] of sides){
    if(count===2){shared++;continue}
    assert.equal(count,1,'Overlapping turf cells')
    assert(lift(Math.floor(side/cover.count))<-.01&&lift(side%cover.count)<-.01,
           'An open edge of the turf projects above the slope')
    buried++
  }
  assert(buried>0&&shared>buried&&wetMetres.size>=24,'Missing continuous wet edge')
  console.log('Grass island',{shared,buried,wetMetres:wetMetres.size})
}
for(const [e,visible] of [[0,true],[237,true],[830,false]]){
  shore.update({position:new Vector3(e,27,21)})
  assert.equal(mesh2.visible,visible)
  assert.equal(mesh2.geometry.drawRange.count===detail,!e)
}
console.log('Bank detail',detail/3,'triangles and',at,'vertices by cover')
mesh2.geometry.dispose()
mesh2.material.dispose()
const field=rockGaussians(terrain,{})
const {mesh}=field,{geometry,material}=mesh
const data=material.uniforms.lobes.value.image.data
const size=geometry.instanceCount
assert.equal(geometry.attributes.primitive.count,size)
assert(data.length>=size*16&&data.every(Number.isFinite))
let opacity=0,toe=0
for(let i=0;i<size;i++){
  const j=i*16,x=data[j],y=data[j+1],z=data[j+2]
  const up=Math.hypot(data[j+4],data[j+5],data[j+6])
  assert(Math.abs(1-up)<1e-5)
  assert(Math.abs(1-Math.hypot(data[j+7],data[j+11],data[j+15]))<1e-5)
  assert(Math.abs(y-terrain.elevation(-x,z))<.31)
  const {center,radius}=geometry.boundingSphere
  assert(Math.hypot(x-center.x,y-center.y,z-center.z)<radius)
  if(z<806&&y<104)toe++
  assert(data[j+3]>=0&&data[j+3]<=1)
  opacity+=data[j+3]
  for(let d=0;d<3;d++)assert(data[j+12+d]>0&&data[j+12+d]<3)
}
assert(opacity>size*.02&&size>50000)
assert(toe>5000,'Missing fine observations on the lower terraces')
const cam=new PerspectiveCamera(),v=new Vector3(),ids=geometry.attributes.primitive
for(const [e,h,n] of [[41,199,318],[267,290,2176],[951,451,1422],[-653,240,1129]]){
  cam.position.set(-e,h,n)
  cam.lookAt(geometry.boundingSphere.center)
  field.update(cam)
  assert(mesh.visible)
  cam.getWorldDirection(v)
  const seen=new Uint8Array(size)
  let far=Infinity
  for(let i=0;i<size;i++){
    const id=ids.getX(i),j=id*16
    assert(id>=0&&id<size&&!seen[id])
    seen[id]=1
    const d=data[j]*v.x+data[j+1]*v.y+data[j+2]*v.z
    assert(d<=far+.501,'Gaussian sort must preserve back-to-front half-metre bins')
    far=Math.min(far,d)
  }
}
cam.position.set(-5000,0,0)
field.update(cam)
assert(!mesh.visible)
field.dispose()
console.log({gaussians:size,lowSouthernFace:toe,meanOpacity:opacity/size,views:4})

