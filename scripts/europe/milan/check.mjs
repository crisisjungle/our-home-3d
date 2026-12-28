// Geometry and visitor clearance checks, independent of the city bundle.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import * as T from 'three'
import {summitCheck} from './flank/summit-check.mjs'
import {elements,sites} from '../../../web/europe/milan/church.js'
import {fingerprint} from '../../../web/europe/milan/fingerprint.js'
import opening from '../../../web/europe/inside/ambulatory/opening.json' with {type:'json'}
import {ridgeWalk,ridgeFloor} from '../../../web/europe/milan/nave-frame.js'
import {g54Label} from '../../../web/europe/milan/aisle-crowns.js'
import {PLATE, APSE, EAST_STONE, INCLINED_STONE, DOOR, DECOR, WING, CARTOUCHE, ATTIC_BLOCK, ATTIC_ROBE, ATTIC_SLOPE, SCREEN_CARVING, LOWER_DRAPE, PENDANT} from '../../../web/europe/milan/stone.js'
import {high,low} from '../../../web/europe/milan/transept.js'
import {walkLevel,atticBase} from '../../../web/europe/milan/attic-frame.js'
import {stair} from '../../../web/europe/milan/scala.js'
import {scale as shrink,sill as nSill,fromBay,deckHeight,deckZ,leafView} from '../../../web/europe/milan/north-frame.js'
import {northJoints,northCourses,northSeam,northEdge} from '../../../web/europe/milan/north-roof.js'
import {southJoints,southCourses} from '../../../web/europe/milan/south-roof.js'
import {lamps,LENS} from '../../../web/europe/milan/gilt.js'

const atlas=JSON.parse(readFileSync(new URL('../../../web/europe/milan/occlusion.json',import.meta.url)))
const values=inflateSync(Buffer.from(atlas.packed,'base64'))
const carving=JSON.parse(readFileSync(new URL('../../../web/europe/milan/west-carvings.json',import.meta.url)))
const wing=JSON.parse(readFileSync(new URL('../../../web/europe/inside/wingGlass.json',import.meta.url)))
const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
let errors=0
assert.deepEqual(sites.map(s=>s.id),Array.from({length:118},(_,i)=>i+1))
assert.deepEqual(sites.filter(s=>s.parapet).map(s=>s.id),[29,30,31,32])
for(let stage=0;stage<3;stage++){
  const {templates,chunks}=elements(stage)
  const meshes=[]
  const bbox=new T.Box3()
  for(const [name,geometry] of chunks)templates.set(name,{geometry,matrices:[new T.Matrix4()]})
  let faces=0
  for(const [name,{geometry:g,matrices}] of templates){
    assert.ok(g.index.count>0,name)
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),name)
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count),name)
    if(stage){
      const first=atlas.map[fingerprint(g)]
      if(first==null||first+g.attributes.position.count>values.length){
        console.warn('Stale visibility',name,stage)
        errors++
      }
    }
    g.computeBoundingBox()
    faces+=g.index.count/3*matrices.length
    for(const matrix of matrices){
      const mesh=new T.Mesh(g,mat)
      mesh.name=name
      mesh.applyMatrix4(matrix)
      mesh.updateMatrixWorld()
      meshes.push(mesh)
      bbox.expandByObject(mesh)
    }
  }
  summitCheck(stage,templates,meshes)
  const round=v=>v.toArray().map(x=>+x.toFixed(2))
  console.log({stage,objects:meshes.length,faces,min:round(bbox.min),max:round(bbox.max)})
  // The label used to be inside the post. Check the actual first hit at
  // both stops, in the centre and just inside all four edges of the stone.
  if(stage>0)for(const eye of [[51.65,33.29,-19.5],[53.74,32.52,-19.44]]){
    const origin=new T.Vector3(...eye)
    for(const [dz,dy] of [[0,0],[-.12,-.091],[.12,.091],[-.12,.091],[.12,-.091]]){
      const ray=new T.Vector3(...g54Label).add(new T.Vector3(0,dy,dz)).sub(origin)
      const test=new T.Raycaster(origin,ray.clone().normalize(),.01,ray.length()+.02)
      const [h]=test.intersectObjects(meshes,false)
      assert.equal(h?.object.geometry.attributes.milanUv.getZ(h.face.a),PLATE,
        'G54 from '+eye+' at '+[dz,dy]+' hidden by '+h?.object.name+' in level '+stage)
    }
  }
  if(stage){
    const origin=new T.Vector3(...leafView[0])
    const ray=new T.Vector3(...leafView[1]).sub(origin).normalize()
    const [h]=new T.Raycaster(origin,ray,.01,2.1).intersectObjects(meshes,false)
    assert.equal(h?.object.name,'下层飞扶壁卷叶','hidden pendant in level '+stage)
  }
  if(stage!==2)continue
  const cast=new T.Raycaster()
  const gilt=templates.get('雕像 mary open')
  const tip=gilt.geometry.attributes.milanUv
  let lens=0
  for(let i=0;i<tip.count;i++)if(tip.getZ(i)===LENS)lens++
  assert.equal(lens,21*10*3)
  assert.equal(lamps.filter(l=>!l.estimated).length,19)
  for(const {axis,cone} of lamps){
    assert(Math.abs(Math.hypot(...axis)-1)<1e-5)
    assert(cone>=Math.cos(50*Math.PI/180)&&cone<=Math.cos(5*Math.PI/180))
  }
  // Both levels have real openings. Cast through the outside ring first,
  // then through the taller cusp, stopping before the recessed core.
  const crown=meshes.filter(m=>m.name.startsWith('金圣母塔'))
  const windows=crown.filter(m=>m.name==='金圣母塔楼窗台')
  assert.equal(windows.length,8)
  assert.equal(crown.filter(m=>m.name.startsWith('金圣母塔翼像')).length,8)
  assert.equal(crown.filter(m=>m.name==='金圣母塔棱卷叶').length,8)
  for(const panel of windows)for(const [x,y,z,r] of [
    [-.548,92.902,2.438,.44],[0,92.902,2.438,.44],[.548,92.902,2.438,.44],
    [-.18,93.64,1.942,.464],[.18,93.64,1.942,.464]
  ]){
    cast.set(new T.Vector3(x,y,z).applyMatrix4(panel.matrixWorld),
      new T.Vector3(0,0,-1).transformDirection(panel.matrixWorld))
    cast.far=r
    const hit=cast.intersectObjects(crown,false)[0]
    assert(!hit,'Solid tower opening at '+hit?.point.toArray())
  }
  console.log('21 lamp lenses, 8 seated figures, 8 carved ribs, 40 clear upper openings')
  // An image of a doorway can hide a solid wall from this angle. Check
  // that the opening is a clear, full-width passage and both projecting
  // figures stand on real plinths centred over it.
  const flight=templates.get('上层飞扶壁与穿廊')
  assert.equal(flight.matrices.length,16)
  const hasSurface=(geometry,kind)=>{
    const a=geometry.attributes.milanUv
    for(let i=0;i<a.count;i++)if(Math.floor(a.getZ(i))===kind)return true
    return false
  }
  assert(hasSurface(flight.geometry,ATTIC_SLOPE))
  assert(hasSurface(flight.geometry,ATTIC_BLOCK))
  assert(hasSurface(templates.get('雕像 robe mantle').geometry,ATTIC_ROBE))
  const screens=meshes.filter(m=>m.name==='上层飞扶壁与穿廊')
  for(const s of [-1,1])for(const off of [-.37,0,.37])for(const h of [.1,1,2.06]){
    cast.set(new T.Vector3(5,walkLevel+h,s*17.48+off),new T.Vector3(1,0,0))
    cast.far=74.25
    const hit=cast.intersectObjects(screens,false)[0]
    assert(!hit,'Blocked portal at '+hit?.point.toArray())
  }
  const plinths=meshes.filter(m=>m.name.startsWith('飞扶壁龛盖 '))
  assert.equal(plinths.length,32)
  assert.equal(templates.get('飞扶壁龛盖 watch').matrices.length,15)
  assert.equal(templates.get('飞扶壁龛盖 watch · Dfilm').matrices.length,1)
  assert.equal(templates.get('飞扶壁龛盖 mantle').matrices.length,16)
  for(const [pose,name] of [['watch','雕像 soldier watch'],['mantle','雕像 robe mantle']]){
    const group=templates.get(name)
    assert.equal(group.matrices.length,16)
    for(const matrix of group.matrices){
      const xyz=new T.Vector3().setFromMatrixPosition(matrix)
      assert(Math.abs(xyz.y-atticBase-4.332)<1e-5&&Math.abs(Math.abs(xyz.z)-17.48)<1e-5)
      const offset=pose==='watch'?-.586:.586
      const bay=(xyz.x-offset-11.2)/9.6
      assert(Math.abs(bay-Math.round(bay))<.0001&&bay>-.01&&bay<7.01)
      for(const delta of [-.035,.035]){
        cast.set(xyz.clone().add(new T.Vector3(0,.082,delta)),new T.Vector3(0,-1,0))
        cast.far=.14
        const hit=cast.intersectObjects(plinths,false)[0]
        const film=pose==='watch'&&xyz.z>0&&Math.round(bay)===4
        assert.equal(hit?.object.name,'飞扶壁龛盖 '+pose+(film?' · Dfilm':''))
        assert(Math.abs(hit.point.y-xyz.y)<1.e-4)
      }
    }
  }
  const nave=meshes.find(m=>m.name==='长堂')
  assert.deepEqual(southJoints.map(row=>row.length-1),[12,11,11,12])
  assert.equal(southCourses.length,5)
  for(const [i,z] of southCourses.entries()){
    const y=i<2?25.8405:25.36+(29.78-z)*1.959/10.551+.029
    cast.set(new T.Vector3(35.2,27.6,z-.0002),new T.Vector3(0,-1,0))
    cast.far=2.1
    const hit=cast.intersectObject(nave,false)[0]
    assert(hit&&Math.abs(hit.point.y-y)<.003,'Aisle course '+i+' edge at '+hit?.point.y+' expected '+y)
  }
  // Every observed longitudinal joint has a pair of stone arrises.
  // Both stand proud of the bed. The groove between them stays open.
  const surfaceHeight=(x,z)=>{
    const p=[x,27.6,z]
    cast.set(new T.Vector3(...(z<0?fromBay(p,64):p)),new T.Vector3(0,-1,0))
    cast.far=2.1
    const hit=cast.intersectObject(nave,false)[0]
    assert(hit,'Missing slab '+[x,z])
    return z<0?25.835+(hit.point.y-nSill)/shrink:hit.point.y
  }
  let cuts=0
  for(const [i,row] of southJoints.entries()){
    const z=(southCourses[i]+southCourses[i+1])*.5
    for(const x of row.slice(1,-1)){
      const floor=surfaceHeight(x,z)
      for(const sign of [-1,1]){
        const raised=surfaceHeight(x+.024*sign,z)-floor
        assert(Math.abs(raised-.006)<.0002,'Southern arris '+[i,x,sign,raised])
      }
      cuts++
    }
  }
  // Sample the entire junction at the end of the level footway.
  for(const x of [31.4,34.2,38.6]){
    let last=surfaceHeight(x,27.74)
    for(let z=27.73;z>=26.39;z-=.01){
      const h=surfaceHeight(x,z)
      assert(Math.abs(h-last)<.009,'Southern lip at '+[x,z])
      last=h
    }
  }
  assert.equal(cuts,42)
  console.log('16 upper flights, 64 statue contacts, 4 observed courses, 1 continuation and',cuts,'southern joints')
  // Check the added lower doors and both supports in every transverse
  // wall, independently of the five eye paths tested at the end.
  const lowerWalls=meshes.filter(m=>m.name.startsWith('下层飞扶壁 11.95'))
  const lowerSeats=meshes.filter(m=>m.name.startsWith('下层穿廊龛盖 '))
  assert.equal(lowerWalls.length,14)
  assert.equal(lowerSeats.length,28)
  const foliage=templates.get('下层飞扶壁卷叶')
  const northBud=templates.get('北坡第七跨垂叶')
  assert.equal(northBud.matrices.length,1)
  const fifth=templates.get('下层飞扶壁卷叶 北五内')
  const inner=templates.get('下层飞扶壁卷叶 北廊内')
  assert.equal(foliage.matrices.length,22)
  assert.equal(inner.matrices.length,4)
  assert(hasSurface(inner.geometry,PENDANT))
  assert.equal(fifth.matrices.length,1)
  assert(hasSurface(fifth.geometry,PENDANT))
  assert.equal(northBud.matrices.length+foliage.matrices.length+inner.matrices.length+fifth.matrices.length,28)
  assert(hasSurface(foliage.geometry,LOWER_DRAPE))
  for(const side of [-1,1])for(const off of [-.496,0,.496])for(const y of [25.964,27.119,27.926]){
    // Retain the physical clearance test at both edges and all three
    // heights, even as the recovered gallery dimensions change.
    const datum=side<0?nSill:25.835,midline=side<0?deckZ(-28.54):28.54
    cast.set(new T.Vector3(5,y-25.835+datum,midline+off),new T.Vector3(1,0,0))
    cast.far=69
    const hit=cast.intersectObjects(lowerWalls,false)[0]
    assert(!hit,'Lower lintel occlusion at '+hit?.point.toArray())
  }
  for(const [name,count] of [['雕像 robe lowRobe',24],['雕像 robe lowShawl',2],['雕像 soldier lowCloak',2]]){
    const {geometry,matrices}=templates.get(name)
    assert.equal(matrices.length,count)
    assert(hasSurface(geometry,LOWER_DRAPE))
    for(const mat of matrices){
      const pt=new T.Vector3().setFromMatrixPosition(mat)
      const west=pt.z<0&&Math.abs(pt.x-59.2)<1.2,east=pt.z<0&&Math.abs(pt.x-68.8)<1.2
      if(west||east)assert(Math.abs(Math.abs(pt.x-(west?59.2:68.8))-(4.8-(4.8-(west?.572:.494))*shrink))<1e-5)
      const z=west?28.5:east?28.235:28.54,base=west?29.681:east?29.789:29.654
      const section=pt.z<0?[deckZ(-z),deckHeight(base)]:[z,base]
      assert(Math.abs(pt.z-section[0])<1e-5&&Math.abs(pt.y-section[1])<1e-5,'Statue position '+pt.toArray())
      for(const dz of [-.049,.049]){
        cast.set(pt.clone().add(new T.Vector3(0,.061,dz)),new T.Vector3(0,-1,0))
        cast.far=.111
        const hit=cast.intersectObjects(lowerSeats,false)[0]
        assert(hit&&Math.abs(hit.point.y-pt.y)<.0001,'Unsupported statue '+pt.toArray())
      }
    }
  }
  let apertures=0
  for(const [tier,count,posts] of [['下层',96,112],['中殿上层',96,112],['上层',96,108]]){
    const name=tier+'山花石栏'
    const all=meshes.filter(m=>m.name===name||m.name===name+' 北七')
    assert.equal(all.length,count)
    assert.equal(all.filter(m=>m.name.endsWith(' 北七')).length,tier==='下层'?6:0)
    assert.equal(templates.get(tier+'立柱石栏').matrices.length,posts)
    assert(hasSurface(all[0].geometry,SCREEN_CARVING))
    for(const unit of all)for(const [x,h] of [[-.353,.609],[.353,.609],[0,1.603],[0,2.481]]){
      cast.set(new T.Vector3(x,h,.322).applyMatrix4(unit.matrixWorld),
        new T.Vector3(0,0,-1).transformDirection(unit.matrixWorld))
      cast.far=.654
      const hit=cast.intersectObject(unit,false)[0]
      assert(!hit,'Solid '+name+' '+hit?.point.toArray())
      apertures++
    }
  }
  const carvings=JSON.parse(readFileSync(new URL('../../../web/europe/milan/terrace-relief.json',import.meta.url)))
  assert.equal(Object.keys(carvings).length,8)
  for(const {rect:[x,y,w,h],span,rise} of Object.values(carvings)){
    assert(x>=4&&x+w<1532&&y>=1028&&y+h<2044)
    if(span)assert(span.length===rise.length&&span.every(s=>s>0&&s<=1))
  }
  for(const row of northJoints){
    assert.equal(row.length,13)
    assert(row.every((x,i)=>i===0||x>row[i-1]))
  }
  for(const [i,z] of northCourses.entries()){
    const y=i<2?25.8405:25.36+(29.78-z)*1.959/10.551+.029
    cast.set(new T.Vector3(...fromBay([64,27.6,-z+.0002],64)),new T.Vector3(0,-1,0))
    cast.far=2.1
    const hit=cast.intersectObject(nave,false)[0]
    assert(hit&&Math.abs(hit.point.y-deckHeight(y))<.003,'Northern joint '+i+' at '+hit?.point.y)
  }
  let arrises=0
  for(let i=0;i<2;i++)for(let j=1;j<=11;j++)for(const t of [.197,.499,.821]){
    const x=northSeam(i,j,t)
    const z=-T.MathUtils.lerp(northEdge(i,x),northEdge(i+1,x),t)
    const channel=surfaceHeight(x,z)
    for(const sign of [-1,1]){
      const dh=surfaceHeight(x+sign*.018,z)-channel
      assert(Math.abs(dh-.006)<.00029,'North arris '+[i,j,t,sign,dh])
      arrises++
    }
  }
  assert.equal(arrises,132)
  for(const x of [60.262,63.588,67.02]){
    let last=surfaceHeight(x,-28.826)
    for(let u=28.816;u>26.6;u-=.01){
      const h=surfaceHeight(x,-u)
      assert(Math.abs(h-last)<.009,'Northern transition '+[x,u])
      last=h
    }
  }
  console.log('14 lower passages, 56 plinth contacts, 28 hanging leaves, 132 lip heights,',apertures,'open rail rays, 24 north slabs')
  for(const s of [-1,1]){
    const end=s<0?'N':'S'
    for(const window of ['high','back','left','right']){
      const big=window==='high',key=window+end
      const part=templates.get(big?'横厅高窗 '+end:'礼拜堂三联窗 '+key)
      const {position:p,milanUv:q}=part.geometry.attributes
      const {bottom,apex,width}=big?high:low
      const start=window==='back'?12.84:bottom
      const [left,base,u,v]=wing[key]
      const location=new T.Vector3().setFromMatrixPosition(part.matrices[0])
      const lateral=window==='left'?5.3265:window==='right'?-5.3265:0
      const longitudinal=big?39.958:window==='back'?45.058:42.508
      assert.ok(Math.abs(location.x-(97.6+s*lateral))<.0001)
      assert.ok(Math.abs(location.z-s*longitudinal)<.0001)
      let count=0,min=Infinity,max=-Infinity
      for(let i=0;i<p.count;i++){
        if(q.getZ(i)!==WING)continue
        assert.ok(Math.abs(q.getX(i)-(left+u*(.5-p.getX(i)/width)))<1e-5)
        assert.ok(Math.abs(q.getY(i)-(base+v*(p.getY(i)-start)/(apex-start)))<1e-5)
        min=Math.min(min,p.getY(i));max=Math.max(max,p.getY(i))
        count++
      }
      assert.ok(count>32&&Math.abs(min-start)<1e-4&&Math.abs(max-apex)<1e-4,key)
    }
  }
  let sculpture=0
  for(const {geometry:g} of templates.values()){
    const attr=g.attributes.milanUv
    for(let i=0;i<attr.count;i++)if(attr.getZ(i)===CARTOUCHE)sculpture++
  }
  assert.ok(sculpture>=2*51*27)
  console.log('Eight reversed transept windows and north lintel relief')
  for(const side of [0,1,2]){
    const {geometry:g}=templates.get('后殿巨窗 '+side)
    const {position:p,milanUv:q}=g.attributes
    let count=0,stone=0,deepest=-Infinity
    const centre=side===1,w=opening.width,bottom=opening.sill
    const kind=centre?EAST_STONE:INCLINED_STONE+side/2
    const columns=new Set(),rows=new Set()
    for(let i=0;i<p.count;i++){
      if(q.getZ(i)===kind){
        assert.ok(q.getX(i)>=(centre?.25:0)&&q.getX(i)<=1&&q.getY(i)>=0&&q.getY(i)<=1)
        stone++
        deepest=Math.max(deepest,p.getZ(i)+opening.z)
      }
      if(q.getZ(i)!==APSE+side)continue
      assert.ok(Math.abs(q.getX(i)-(.5-p.getX(i)/w))<1e-5)
      assert.ok(Math.abs(q.getY(i)-(p.getY(i)-bottom)/23.7)<1e-5)
      assert.ok(Math.abs(p.getZ(i)+opening.z)<1e-5)
      if(!centre&&p.getY(i)<bottom+11*1.168+.001){
        columns.add(Math.round(p.getX(i)*12/w))
        rows.add(Math.round((p.getY(i)-bottom)/1.168))
      }
      count++
    }
    if(centre)assert.ok(count>=200&&stone>=45000&&deepest>.85)
    else {
      assert.ok(count>=12*11*4&&stone>=10000&&deepest>1)
      assert.deepEqual([...columns].sort((a,b)=>a-b),Array.from({length:13},(_,i)=>i-6))
      assert.deepEqual([...rows].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i))
    }
  }
  const portal=templates.get('中门石雕').geometry.attributes
  const door=new T.Box3()
  let metal=0
  for(let i=0;i<portal.position.count;i++)if(portal.milanUv.getZ(i)===DOOR){
    door.expandByPoint(new T.Vector3().fromBufferAttribute(portal.position,i))
    metal++
  }
  const size=door.getSize(new T.Vector3())
  assert.ok(Math.abs(size.x-5)<1e-5&&Math.abs(size.y-10.3)<1e-5)
  assert.equal(metal,177*363)
  assert.ok(size.z>.18&&size.z<.27&&Math.abs(door.min.y)<1e-6)
  const westPair=meshes.find(m=>m.name==='西门两侧的双垛')
  const {milanUv:uv,position:xyz}=westPair.geometry.attributes
  const crops=Object.entries(carving.figures).map(([name,box])=>({name,box,area:new T.Box3(),vertices:0}))
  assert.equal(crops.length,30)
  for(let i=0;i<uv.count;i++){
    if(uv.getZ(i)!==DECOR)continue
    const u=uv.getX(i)*carving.size[0],v=(1-uv.getY(i))*carving.size[1]
    if(v<2420&&!(u>=1284&&u<1705&&v>519&&v<875))continue
    const hit=crops.filter(({box:[x,y,w,h]})=>u>=x-.01&&u<=x+w+.01&&v>=y-.01&&v<=y+h+.01)
    assert.equal(hit.length,1,'carving UV '+[u,v])
    hit[0].area.expandByPoint(new T.Vector3().fromBufferAttribute(xyz,i).applyMatrix4(westPair.matrixWorld))
    hit[0].vertices++
  }
  for(const {name,area,vertices} of crops){
    assert(vertices>90,name)
    if(name.startsWith('niche')){
      assert.equal(vertices,65*289)
      assert.ok(area.min.y>5.18&&area.min.y<5.31&&area.max.y>9.42&&area.max.y<9.65)
      const edge=name==='nicheS'?area.min.z:-area.max.z
      assert.ok(edge>4.21&&edge<4.41&&area.min.x< -2.70&&area.max.x> -1.97)
      continue
    }
    const high=name.startsWith('saint')
    if(!high&&!name.startsWith('bearer'))continue
    const j=Number(name.at(-1)),k=high?j:Math.floor(j/2)
    const x=[-9.329,-6.211,6.211,9.329][k]+(high?0:(j%2?1:-1)*1.205)
    const [bottom,top]=high?[8.083,10.236]:[5.082,7.393]
    assert(Math.abs(area.min.y-bottom)<1e-5&&Math.abs(area.max.y-top)<1e-5,name)
    assert(area.min.z<x&&area.max.z>x&&area.max.x<-3.19,name)
    cast.set(new T.Vector3(high?-3.638:-3.454,bottom+.01,x),new T.Vector3(0,-1,0))
    cast.far=.03
    const contact=cast.intersectObject(westPair,false)
    assert(contact.some(p=>Math.abs(p.point.y-bottom)<1e-5),name+' needs a plinth')
  }
  console.log('64,251 bronze vertices, 30 pier crops, 12 plinth heights and two separate inner returns')
  for(const z of [-13.819,13.659])for(const h of [.52,1.44,3.5]){
    cast.set(new T.Vector3(-3.5,h,z),new T.Vector3(1,0,0))
    cast.far=5
    const hit=cast.intersectObjects(meshes,false)[0]
    assert.ok(hit?.object.name.startsWith('开启侧门')&&hit.point.x>1.2)
  }
  console.log('Three reversed choir plates, 5 m x 10.30 m bronze, two open vestibules')
  // These are static geometry checks, independent of the five walking
  // tracks exposed by the city. Test both ends of each stair tread.
  const {lower,landing,upper,x0,x1,x2,z0,z1,z2}=stair
  for(const s of [-1,1]){
    const xm=(x0+x1)*.5,zm=(z1+z2)*.5
    let samples=0
    function tread(x,z,y){
      cast.set(new T.Vector3(x,y+.337,z*s),new T.Vector3(0,-1,0))
      cast.far=.389
      const hit=cast.intersectObjects(meshes,false)[0]
      assert.ok(hit&&Math.abs(hit.point.y-y)<.012,
        JSON.stringify({s,x,z,y,surface:hit?.object.name,at:hit?.point.y}))
      cast.set(new T.Vector3(x,y+.12,z*s),new T.Vector3(0,1,0))
      cast.far=1.745
      const obstruction=cast.intersectObjects(meshes,false)[0]
      assert.ok(!obstruction,JSON.stringify({s,x,z,y,obstruction:obstruction?.object.name,at:obstruction?.point.y}))
      samples++
    }
    // Include the two walking limits at the handrails as well as a
    // buffer for the camera. Test both sides of the L-shaped landing.
    for(const [dx,dz] of [[-.315,-.315],[-.216,-.205],[0,0],[.216,.205],[.315,.315]]){
      for(let j=1;j<=10;j++)tread(x2-(x2-x1)*(j-.5)/10,zm+dz,lower+(landing-lower)*j/10)
      tread(xm+dx,zm+dz,landing)
      tread(xm+dx,zm-dz,landing)
      for(let j=1;j<=25;j++)tread(xm+dx,z1-(z1-z0)*(j-.5)/25,landing+(upper-landing)*j/25)
      tread(xm+dx,9.979,upper)
      tread(xm+dx,9.828,upper)
    }
    assert.equal(samples,195)
    console.log(s===1?'SW':'NW','35 treads, 2 landings,',samples,'contacts and headroom rays')
  }
  for(const [name,from,to,center,span,y] of [
    ['ridge',4.5,81,0,.75,ridgeWalk],
    ['upper S',5,74,17.48,.23,walkLevel],
    ['upper N',5,74,-17.48,.23,walkLevel],
    ['lower N',5,74,deckZ(-28.54),.38,nSill],
    ['lower S',5,74,28.54,.38,25.835]
  ]){
    const traces=[]
    for(const z of [center-span,center,center+span])for(const h of [.11,.9,1.35,1.63,1.865]){
      cast.set(new T.Vector3(from,y+h,z),new T.Vector3(1,0,0))
      cast.far=to-from
      const first=cast.intersectObjects(meshes,false)[0]
      if(first)traces.push({h,z,obj:first.object.name,at:round(first.point)})
    }
    // A clear sightline is not enough. Verify the stone course under
    // both feet and its level at intervals across the complete path.
    for(const z of [center-span,center,center+span])for(let j=0;j<=24;j++){
      const x=from+(to-from)*j/24
      cast.set(new T.Vector3(x,y+.36,z),new T.Vector3(0,-1,0))
      cast.far=.412
      const at=cast.intersectObjects(meshes,false)[0]
      const expected=name==='ridge'?ridgeFloor(z):y
      if(!at||Math.abs(at.point.y-expected)>.012)traces.push({x,z,expected,floor:at?.point.y})
    }
    if(traces.length){errors++;console.warn(name,traces.slice(0,5))}
    else console.log(name,'15 clear lines and 75 floor contacts')
  }
}
assert.equal(errors,0,'Regenerate the ambient data and check all five roof walks')
