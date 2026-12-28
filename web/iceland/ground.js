import {finishBuild} from './assembly.js'
// Map coordinates are metres east and north of Kirkjufellsfoss. The home's
// balcony looks along +Z, so Three's +X axis points west, not east.
import * as T from 'three'
import {inflateMap} from './decode.js'
import {eastSurvey} from './eastern-cover.js'
import {lowerSamples} from './lower-film.js'
import {westernSnow} from './western-snow.js'
import {vergeGrid} from './fellsendi-road.js'
import {halsabolMaterial} from './halsabol.js'
import {footSurface,footFinish} from './rill.js'
import {headwaterBanks} from './headwaters.js'
import relief from './relief.json'
import detail from './detail.json'
import crestTip from './crest-tip.json'
import horizon from './horizon.json'
import eastRidge from './east-ridge.json'
import valley from './south-valley.json'
import {tideGrade,causewayMaterial} from './causeway.js'
import {gradeApproaches,gradeLink,westernDrain} from './road-profile.js'
import {foothills,fieldLOD,fieldMaterial} from './swales.js'
import {gradeParking} from './parking-grade.js'
import {gradeCottages} from './site-cottages.js'
import {easternFace} from './eastern-bench.js'
import {meadowFinish} from './coastal-meadow.js'
import {mouthMaterial,mouthStones} from './foreshore.js'
import foreshoreData from './foreshore.json'
import {townBank,townSurface} from './town-spur.js'
import saebolGrid from './saebol-grid.json'
import approachGrid from './saebol-grade.json'
import eastCourt from './saebol-east.json'
import {lagoonGrid} from './saebol-lagoon.js'
import {armourAttribute,armourMaterial,gradeArmour} from './saebol-revetment.js'
import {vergeAttribute} from './saebol-turf.js'
import {pastureGrids} from './saebol-pasture.js'
import {ridingGround,ridingMask} from './saebol-court.js'
import {saebolSurface} from './saebol-shore.js'
import {northwestBeach} from './strand.js'
import {bayPatches,bightRocks,bightFinish,joinBight} from './bight.js'
import {gradeShingle,gradeRiverToe,gradeTidalBank,gradeTidalCuts} from './shingle.js'
import {gradeForeground,gradeGravel} from './foreground.js'
import {gradePiers} from './piers.js'
import {gradeSpill} from './spillway.js'
import {gradeOutlet} from './upper-outlet.js'
import {gradeLanding} from './landing.js'
import {gradeChute} from './south-chute.js'
import terraceBank from './overlook-bank.json'
import northWalk from './north-walk.json'
import peat from './peat.json'

const {clamp}=T.MathUtils
function decode({e,n,step,nx,ny,scale,z},parent){
  const bytes=inflateMap(z)
  const h=new Int16Array(bytes.buffer,bytes.byteOffset,nx*ny)
  const heights=new Float32Array(h.length)
  for(let k=nx;k<h.length;k++)h[k]+=h[k-nx]
  for(let j=0,k=0;j<ny;j++){
    let previous=0
    for(let i=0;i<nx;i++,k++){
      previous+=h[k]
      let y=previous/scale
      if(parent){
        const edge=Math.min(i,j,nx-1-i,ny-1-j)*step
        const a=clamp(1-edge/(1.42*parent.step),0,1)
        if(a>0)y+=(parent.sample(e+step*i,n-step*j)-y)*a*a*(3-2*a)
      }
      heights[k]=y
    }
  }
  return lattice(e,n,nx,ny,step,heights)
}
function lattice(e,n,nx,ny,step,heights){
  const east=e+(nx-1)*step,south=n-(ny-1)*step
  function sample(x,z){
    const a=clamp((x-e)/step,0,nx-1),b=clamp((n-z)/step,0,ny-1)
    const i=Math.min(nx-2,Math.floor(a)),j=Math.min(ny-2,Math.floor(b))
    const u=a-i,v=b-j,k=i+nx*j
    // Same diagonal used by the rendered triangles.
    if(u+v<1)return heights[k]*(1-u-v)+heights[k+1]*u+heights[k+nx]*v
    return heights[k+1]*(1-v)+heights[k+nx]*(1-u)+heights[k+nx+1]*(u+v-1)
  }
  return {e,n,east,south,step,heights,nx,ny,sample,
    contains:(x,z)=>x>=e&&x<=east&&z<=n&&z>=south}
}
// Relative heights are in the same metric frame as the DEM. Edges retain
// the parent's exact triangles. The collision and render paths share data.
function applyDetail(layers,{e,n,pitch,nx,ny,parent,unit,offsets,insets=[],cover,kind}){
  const p=layers[parent],bytes=inflateMap(offsets)
  const delta=new Int8Array(bytes.buffer,bytes.byteOffset,nx*ny)
  if(pitch===p.step){
    const first=(e-p.e)/pitch+(p.n-n)/pitch*p.nx
    for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
      p.heights[first+i+j*p.nx]+=unit*delta[k]
    }
    return
  }
  const heights=new Float32Array(nx*ny)
  const parents=insets.map(index=>layers[index])
  for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
    const x=e+i*pitch,y=n-j*pitch
    let base=p
    for(const grid of parents)if(grid.contains(x,y))base=grid
    heights[k]=base.sample(x,y)+unit*delta[k]
  }
  const grid=lattice(e,n,nx,ny,pitch,heights)
  if(cover){
    grid.cover=inflateMap(cover)
    if(grid.cover.length!==nx*ny*2)throw Error('Invalid terrain attributes')
  }
  grid.kind=kind
  layers.push(grid)
}

// The decks and the north footpaths were surveyed from separate camera
// pairs. Patch the actual falls lattice so collision, reflections and the
// projected photograph all follow the same ground triangles.
function gradeBank(falls,{e,n,pitch,nx,ny,unit,correction}){
  const bytes=inflateMap(correction)
  if(pitch!==falls.step||bytes.length!==2*nx*ny)throw Error('Incompatible bank correction')
  const delta=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const old=new Float32Array(nx*ny)
  const start=(e-falls.e+(falls.n-n)*falls.nx)/pitch
  for(let j=0,k=0;j<ny;j++){
    const row=start+j*falls.nx
    old.set(falls.heights.subarray(row,row+nx),k)
    for(let i=0;i<nx;i++,k++)falls.heights[row+i]+=unit*delta.getInt16(2*k,true)
  }
  const before=lattice(e,n,nx,ny,pitch,old)
  return (x,z)=>before.contains(x,z)?before.sample(x,z):undefined
}
// Most offshore cells have no visible terrain. Keep only referenced vertices
// and split each coarse triangle touching the next ring along its shared edge.
// Linear subdivision preserves the exact height function of the parent.
function offshore(xyz,norm,indices,cuts,step,seams){
  const used=new Uint16Array(xyz.length/3)
  let vertices=0,count=indices.length
  for(let i=0;i<count;i++)if(!used[indices[i]])used[indices[i]]=++vertices
  const extra=cuts.reduce((k,cut)=>k+step/cut[2].step-1,0)
  const size=3*(vertices+extra)
  const p=new Float32Array(size),n=new Float32Array(size)
  const ix=new Uint16Array(count+3*extra)
  for(let i=0;i<used.length;i++)if(used[i]){
    const k=3*(used[i]-1)
    for(let j=0;j<3;j++){p[k+j]=xyz[3*i+j];n[k+j]=norm[3*i+j]}
  }
  for(let i=0;i<count;i++)ix[i]=used[indices[i]]-1
  let split=-1,head=-1
  for(const [source,side,child] of cuts){
    // At the re-entrant corner of two touching bay patches the same
    // coarse triangle meets both finer edges. Subdividing the first
    // creates a fan. Its final triangle now carries the next edge.
    let face=source,edge=side
    if(source===split){
      if(side===(head+1)%3){face=count-3;edge=1}
      else edge=2
    }
    split=source;head=side
    const seam=seams.get(child),ratio=step/child.step
    const a=ix[face+edge],b=ix[face+(edge+1)%3],tip=ix[face+(edge+2)%3]
    let prev=a
    for(let i=0;i<=ratio;i++){
      const v=i===0?a:i===ratio?b:vertices++
      if(v!==a&&v!==b)for(let j=0;j<3;j++){
        p[3*v+j]=(p[3*a+j]*(ratio-i)+p[3*b+j]*i)/ratio
        n[3*v+j]=(n[3*a+j]*(ratio-i)+n[3*b+j]*i)/ratio
      }
      // Copy the child's Float32 height so both sides are bit-identical,
      // including points where the interpolated height rounds to sea level.
      const k=(-p[3*v]-child.e)/child.step+(child.n-p[3*v+2])/child.step*child.nx
      p[3*v+1]=child.heights[k]
      // At a three-way junction both parents contribute this corner.
      // Keep the first normal in every block that shares the sample.
      if((child.kind==='myrarhyrna'||child.kind==='town-foreshore'||child.kind==='bight'||child.kind==='east-ridge'||child.kind?.startsWith('saebol')||child.sward)&&seam.has(k))n.set(seam.get(k),v*3)
      else seam.set(k,n.subarray(v*3,v*3+3))
      if(i){
        const at=i===1?face:count
        ix[at]=prev;ix[at+1]=v;ix[at+2]=tip
        if(i>1)count+=3
      }
      prev=v
    }
  }
  return [p,n,ix]
}
// Retain every edge vertex across resolution changes. Both levels share
// positions and normals. Distant blocks can skip three quarters of their
// interior triangles, even when adjacent blocks use the full resolution.
function distantCrown(mesh,w,h){
  if(!(w&1)||!(h&1))throw Error('Unpaired cells on a summit block')
  const indices=[]
  for(let y=0;y<h-1;y+=2)for(let x=0;x<w-1;x+=2){
    const a=y*w+x,b=a+w*2,c=b+2,d=a+2
    if(x&&y&&x+3<w&&y+3<h){
      indices.push(a,b,d,d,b,c)
      continue
    }
    const edge=[a]
    if(!x)edge.push(a+w)
    edge.push(b)
    if(y+3===h)edge.push(b+1)
    edge.push(c)
    if(x+3===w)edge.push(d+w)
    edge.push(d)
    if(!y)edge.push(a+1)
    for(let j=0;j<edge.length;j++)indices.push(edge[j],edge[(j+1)%edge.length],a+w+1)
  }
  const g=new T.BufferGeometry()
  for(const [key,attr] of Object.entries(mesh.geometry.attributes))g.setAttribute(key,attr)
  g.setIndex(indices)
  const distant=new T.Mesh(g,mesh.material)
  distant.name=mesh.name+' · 远'
  mesh.geometry.computeBoundingSphere()
  const lod=new T.LOD()
  lod.position.copy(mesh.geometry.boundingSphere.center)
  mesh.position.copy(lod.position).multiplyScalar(-1)
  distant.position.copy(mesh.position)
  lod.addLevel(mesh,0)
  lod.addLevel(distant,935,.116)
  return lod
}
// The tide lattice is independent of the indexed summit and river data.
// Continue the grade onto the adjacent inlet tile only along its eastern
// road shoulder. The two .5 m lattices share every boundary sample.
function tidalBank(parent,inlet){
  const e=inlet.east,n=inlet.n,nx=361,step=inlet.step,ny=1+Math.round((n+96)/step)
  const heights=new Float32Array(nx*ny)
  function grade(x,z,y){
    const edge=Math.min(x-256,500-x,n-z,z+96)
    const w=T.MathUtils.smoothstep(edge,.5,11.)
    return w?y+w*(tideGrade(x,z,y)-y):y
  }
  for(let j=0;j<inlet.ny;j++){
    for(let i=inlet.nx-1;i>=0;i--){
      const x=inlet.e+i*step,k=j*inlet.nx+i
      if(x<256)break
      inlet.heights[k]=grade(x,n-j*step,inlet.heights[k])
    }
  }
  for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
    const x=e+i*step,z=n-j*step
    heights[k]=i===0&&j<inlet.ny?inlet.heights[(j+1)*inlet.nx-1]:grade(x,z,parent.sample(x,z))
  }
  return lattice(e,n,nx,ny,step,heights)
}
// In the north-west the road turns through the top of the photogrammetry
// tile. Continue the lattice for 48 m, before shaping both embankments.
// Preserve every height on the boundary with the surrounding 4 m grid.
function northernBend(parent,base){
  const {nx,ny,e,step}=base
  const n=base.n+48,rows=48/step
  const heights=new Float32Array(nx*(ny+rows))
  heights.set(base.heights,nx*rows)
  for(let j=0,k=0;j<rows;j++)for(let i=0;i<nx;i++,k++){
    heights[k]=parent.sample(e+i*step,n-j*step)
  }
  return lattice(e,n,nx,ny+rows,step,heights)
}
// A grassy toe sits under the overhang at the end of the east wall.
// The plan sees the projecting rock. Height across this hidden strip
// is estimated from the waterline and the visible turf in view 83.
function gradeApron(tile){
  const {step,nx,heights}=tile
  const e=63,n=27,w=1+7/step,h=1+7/step
  const old=new Float32Array(w*h)
  const smooth=T.MathUtils.smoothstep
  for(let j=0;j<h;j++){
    const z=n-j*step,k=(e-tile.e+(tile.n-z)*nx)/step
    old.set(heights.subarray(k,k+w),j*w)
    for(let i=1;i<w-1;i++){
      const x=e+i*step
      // The return is tapered toward the natural grassy bank instead
      // of stopping on a square grid edge. The high back follows the
      // visible line below the block in 83. Water level is modelled.
      const s=z-22
      const run=.14*Math.sin(2.91*s-.4)+.071*Math.sin(7.49*s)
      const setback=66.03+.225*s+.285*smooth(s,.43,3.81)+run
      const r=x-setback
      const cusp=.12*Math.sin(4.47*x+2.89*z)+.053*Math.sin(7.46*z-5.03*x)
      const amount=smooth(z+cusp,20.42,21.87)*(1.-smooth(z,24.41,26.93))
        *smooth(x,63.,64.62)*(1.-smooth(r,.57,1.67))
      const rise=.086*Math.sin(5.27*x+.83*z)+.062*Math.cos(4.13*z-3.49*x)
      const knoll=smooth(s,.51,1.53)*(1.-smooth(s,2.14,3.83))
      const ledge=1.-smooth(r+.35*cusp-.41*knoll,-.94,.43)
      const brow=1.-smooth(r+.13*cusp-.32*knoll,-.13,.42)
      const toe=1.-smooth(r+cusp,.12,1.39)
      const shelf=2.32+.097*toe+.77*rise
      const level=shelf+toe*.172+brow*(.51+.33*rise)+ledge*(1.12+.2*s)
      heights[k+i]+=amount*Math.max(0.,level-heights[k+i])
    }
  }
  const before=lattice(e,n,w,h,step,old)
  return (x,z)=>before.contains(x,z)?before.sample(x,z):undefined
}
export function createGround(){
  // Preserve the relief indices referenced by the local detail offsets.
  // Only the outer 57 m of the 4.8 km bay grid meet the new 40 m parent.
  const far=decode(relief[0]),range=decode(horizon[0],far)
  const ridge=decode(eastRidge,range)
  ridge.kind='east-ridge'
  const lightBreak=new Int8Array(inflateMap(eastRidge.light).buffer)
  if(lightBreak.length!==ridge.nx*ridge.ny*3)throw Error('Invalid ridge contrast map')
  const islets=horizon.slice(1).map(data=>decode(data,range))
  const local=[far,decode(relief[1],range)]
  for(let i=2;i<relief.length;i++)local.push(decode(relief[i],local[Math.min(i-1,2)]))
  // Retain the original acceptance surface for the seeded rocks. A
  // changed draw on this slope would move every later stone on the island.
  const oldRelief=new Map()
  for(const patch of detail){
    if(patch.kind==='western-runout'||patch.kind==='south-shoulder'||patch.kind==='east-turn'||patch.kind==='eastern-gullies'||patch.kind==='north-tooth'){
      const {e,n,pitch,nx,ny,parent}=patch,t=local[parent]
      if(pitch!==t.step||oldRelief.has(patch.kind))throw Error('Unexpected relief patch')
      const h=new Float32Array(nx*ny)
      const first=(e-t.e+(t.n-n)*t.nx)/pitch
      for(let j=0;j<ny;j++){
        const row=first+j*t.nx
        h.set(t.heights.subarray(row,row+nx),j*nx)
      }
      oldRelief.set(patch.kind,lattice(e,n,nx,ny,pitch,h))
    }
    applyDetail(local,patch)
  }
  // This correction is entirely inside the old south shoulder. Keep
  // its pre-survey stone sampling surface and update the visible ground,
  // flight clearance and foot contacts together.
  applyDetail(local,crestTip)
  const [,bay,peninsula,falls,summit,cliffs,,crown,toe]=local
  // Above the headwaters, the southern ridge was only sampled every 20 m.
  // Keep the indices of the original grids unchanged. The two nested layers
  // share all of their outer edges with the coarser surrounding surface.
  const southBasin=decode(valley[0],bay),southWall=decode(valley[1],southBasin)
  const foreground=gradeForeground(falls,lattice)
  const gravelHeight=gradeGravel(falls,lattice)
  const mouth=gradeRiverToe(falls,lattice)
  const apronHeight=gradeApron(falls)
  const bar=gradeShingle(falls,lattice)
  const spill=gradeSpill(falls,lattice)
  const piers=gradePiers(falls,lattice)
  const outlet=gradeOutlet(falls,lattice)
  const chute=gradeChute(falls,lattice)
  const lookout=gradeBank(falls,terraceBank)
  const uncut=gradeBank(falls,peat.seat)
  const footpath=gradeBank(falls,northWalk)
  const landing=gradeLanding(falls,lattice)
  gradeApproaches(peninsula)
  gradeLink(peninsula)
  gradeParking(peninsula)
  gradeCottages(peninsula)
  const drain=westernDrain(peninsula,lattice)
  const fields=foothills(peninsula,summit,lattice)
  const myrar=local.find(tile=>tile.kind==='myrarhyrna')
  const tread=local.find(tile=>tile.kind==='tread')
  const foot=footSurface(peninsula,lattice)
  const inlet=local[6]=northernBend(peninsula,local[6])
  gradeTidalBank(falls)
  gradeTidalCuts(inlet)
  const crossing=tidalBank(peninsula,inlet)
  const cape=local.find(tile=>tile.kind==='northern-cape')
  // The western stream mouth spans the 4 m and 20 m lattices.
  applyDetail(local,foreshoreData)
  const tidalShelf=local[local.length-1]
  const foreshore=local[local.length-1]=vergeGrid(tidalShelf,bay,peninsula,lattice)
  const bight=bayPatches.map(patch=>{
    applyDetail(local,patch)
    return local[local.length-1]
  })
  applyDetail(local,saebolGrid)
  const street=local[local.length-1]
  applyDetail(local,approachGrid)
  const approach=local[local.length-1]
  applyDetail(local,eastCourt)
  const court=local[local.length-1]
  const [westPaddock,stables]=pastureGrids(bay,foreshore,lattice)
  local.push(westPaddock,stables)
  const westTown=[street,approach,court,westPaddock,stables]
  const lagoon=gradeArmour(lagoonGrid(peninsula,lattice))
  const town=townBank(bay,lattice)
  const beach=northwestBeach(bay,lattice)
  const gorge=headwaterBanks(peninsula,falls,lattice)
  const layers=[far,range,ridge,...islets,...local.slice(1),southBasin,southWall,crossing,gorge,beach,town,drain,lagoon,...fields]
  layers.splice(tread?layers.indexOf(tread):layers.length,0,foot)
  function elevation(east,north){
    for(let i=layers.length-1;i>0;i--)if(layers[i].contains(east,north))return layers[i].sample(east,north)
    return layers[0].sample(east,north)
  }
  // Half-metre coverage samples are also used to distribute fragments,
  // away from paths and buildings, at the foot of the measured scarps.
  function scarp(e,n,band=0){
    if(!toe?.cover||!toe.contains(e,n))return 0
    const i=Math.round((e-toe.e)/toe.step),j=Math.round((toe.n-n)/toe.step)
    return toe.cover[(i+toe.nx*j)*2+band]/255
  }
  // The lattices of this site are nested, aligned at the local origin.
  // A finer spacing also includes every edge of the coarser triangles.
  function spacing(west,south,east,north){
    let step=layers[0].step
    for(const t of layers){
      if(t.e<=east&&t.n>=south&&t.east>=west&&t.south<=north)step=Math.min(t.step,step)
    }
    return step
  }
  function build(...materials){
    return finishBuild(buildTiles(...materials))
  }
  function* buildTiles(mat,myrarMaterial=mat,bankMaterial=mat,status){
    let since=status?performance.now():0
    const group=new T.Group()
    const lower=lowerSamples(),snowCover=westernSnow(),gullies=eastSurvey()
    const finishMeadow=meadowFinish()
    const finishFoot=footFinish(mat),finishBight=bightFinish(mat)
    group.name='冰岛 · 分区地形'
    // The western tiles never touch the river orthophoto. Reuse that
    // sampler for a fixed chart of the western chutes, without a new pass.
    const flank=mat?.uniforms?.flankPhoto?new T.ShaderMaterial({
      defines:{KIRKJUFELL_WEST:1},vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,
      uniforms:{...mat.uniforms,bankPhoto:mat.uniforms.flankPhoto}
    }):mat
    // The most southerly point of any of these blocks is north of
    // the farm. Dropping its yard pass releases the northern sampler.
    const seaward=m=>m?.uniforms?.northPhoto?new T.ShaderMaterial({
      defines:{...m.defines,KIRKJUFELL_NORTH:1},vertexShader:m.vertexShader,
      fragmentShader:m.fragmentShader,uniforms:m.uniforms
    }):m
    const north=seaward(mat),corner=seaward(flank),eastFace=easternFace(mat)
    const peak=mat?.uniforms?.crownPhoto?new T.ShaderMaterial({
      defines:{KIRKJUFELL_PEAK:1},vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,
      uniforms:mat.uniforms
    }):mat
    // Substitute one sampler only. Settlement attaches yardPaths, farm
    // and houseShade later, after these tiles have already been created.
    // A shallow copy here leaves active samplers unbound in the valley.
    const valleyMat=mat?.uniforms?.valleyDetail?new T.ShaderMaterial({
      defines:{SOUTH_VALLEY:1},vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,
      uniforms:Object.assign(Object.create(mat.uniforms),{slopePhoto:mat.uniforms.valleyDetail})
    }):mat
    const seabank=causewayMaterial(mat),harbour=townSurface(mat),shore=mouthMaterial(mat)
    const saebol=saebolSurface(mat)
    const bank=armourMaterial(mat)
    const paddock=ridingGround(valleyMat)
    const farm=new T.Group(),hay=fieldMaterial(mat)
    farm.name='教会山 · 西南牧场'
    group.add(farm)
    const seams=new Map([crossing,inlet,range,ridge,bay,southBasin,southWall,crown,toe,myrar,beach,drain,foot,tread,cape,town,...westTown,foreshore,lagoon,...bight,...fields].filter(Boolean).map(grid=>[grid,new Map()]))
    // Share edge coordinates and normals; cull patches behind the window or camera.
    const regions=[
      [far,'远山',[range]], [range,'峡湾外岸',[bay,ridge,...islets],80],
      [ridge,'峡湾 · 东部岩脊',[],124],
      ...islets.map(grid=>[grid,'外海岛礁',[]]),
      [bay,'峡湾',[peninsula,beach,cape,town,...westTown,southBasin].filter(Boolean)], [beach,'峡湾 · 西北砾岸',[]],
      [southBasin,'教会山河 · 南谷',[southWall]], [southWall,'教会山河 · 西南岩壁',[]],
      [peninsula,'教会山',[falls,summit,inlet,crossing,gorge,drain,cape].filter(Boolean)],
      ...(cape?[[cape,'教会山 · 北角',[]]]:[]),
      [town,'格伦达菲厄泽 · 镇西石堤',[],160],
      [street,'格伦达菲厄泽 · 海湾住宅街',[],100],
      [approach,'格伦达菲厄泽 · 西侧坡道',[],100],
      [court,'格伦达菲厄泽 · 坡上公寓',[]],
      [westPaddock,'格伦达菲厄泽 · 马场西坡',[foreshore]],
      [stables,'格伦达菲厄泽 · 马场与西入口',[foreshore],96],
      [drain,'54 号公路 · 西弯排水沟',[]],
      [crossing,'54 号公路 · 海堤与潮沟',[],96],
      [inlet,'教会山河口 · 砾滩',[],96],
      [falls,'瀑布岩台',[],96], [summit,'教会山顶',[cliffs,crown]], [cliffs,'教会山 · 断崖',[crown]],
      [crown,'教会山 · 岩台',[]]
    ]
    for(const tile of bight){
      regions.find(([grid])=>grid===peninsula)[2].push(tile)
      regions.push([tile,'教会山 · 东南岸',[],96])
    }
    regions.find(([grid])=>grid===peninsula)[2].push(lagoon)
    regions.push([lagoon,'54 号公路 · 浅水与石堤',[],94])
    // This survey crosses two of the existing grid boundaries. Remove its
    // footprint on all three parents and match each edge to the finest one.
    if(toe){
      for(const [grid,,children] of regions)if(grid===peninsula||grid===summit||grid===cliffs)children.push(toe)
      regions.push([toe,'教会山 · 南坡岩坎',[]])
    }
    // The east face of Mýrarhyrna spans both sides of E=-1200.
    // Preserve the 20 m bay mesh and the 4 m peninsula at its four edges.
    if(myrar){
      for(const [grid,,children] of regions)if(grid===bay||grid===peninsula)children.push(myrar)
      regions.push([myrar,'Mýrarhyrna · 东坡',[]])
    }
    regions.find(([grid])=>grid===peninsula)[2].push(foot)
    regions.push([foot,'山脚 · 沟麓草坡',tread?[tread]:[]])
    if(tread)regions.push([tread,'山脚 · 牧栏小径',[]])
    for(const [grid,,children] of regions)if(grid===bay||grid===peninsula)children.push(foreshore)
    regions.push([foreshore,'格伦达菲厄泽 · 双砾滩',[],160])
    // The inland field crosses E=-200, where the 2 m summit takes
    // over from the 4 m peninsula. Share both parent edges.
    for(const field of fields){
      regions.find(([grid])=>grid===peninsula)[2].push(field)
      if(field.east>summit.e)regions.find(([grid])=>grid===summit)[2].push(field)
      regions.push([field,'教会山 · 草沟',[],144])
    }
    for(const [grid,name,children,block=128] of regions){
      const {e,n,nx,ny,step,heights:h}=grid
      const ring=children.some(child=>child!==myrar&&seams.has(child))
      const seam=seams.get(grid)
      const eastParent=grid===summit?peninsula:grid===cliffs?summit:null
      for(let j=0;j<ny-1;j+=block)for(let i=0;i<nx-1;i+=block){
        if(status&&performance.now()-since>145){
          yield status('铺设山坡和海岸…')
          since=performance.now()
        }
        const w=Math.min(block+1,nx-i),d=Math.min(block+1,ny-j)
        const west=e+i*step,top=n-j*step,right=west+(w-1)*step,south=top-(d-1)*step
        const holes=children.filter(t=>t.e<=right&&t.east>=west&&t.n>=south&&t.south<=top)
        if(holes.some(t=>t.contains(west,top)&&t.contains(right,south)))continue
        const stitch=holes.filter(child=>seams.has(child))
        const xyz=new Float32Array(w*d*3),norm=new Float32Array(w*d*3)
        const cover=grid.cover?new Uint8Array(w*d*2):null
        const sward=grid.sward?new Uint8Array(w*d*2):null
        const indices=new Uint16Array((w-1)*(d-1)*6)
        const cuts=[]
        let count=0
        for(let y=0;y<d;y++)for(let x=0;x<w;x++){
          const k=i+x+(j+y)*nx,o=y*w+x,a=o*3
          const east=e+(i+x)*step,north=n-(j+y)*step
          xyz[a]=-east;xyz[a+1]=h[k];xyz[a+2]=north
          if(cover){
            cover[o*2]=grid.cover[k*2];cover[o*2+1]=grid.cover[k*2+1]
          }
          if(sward){
            sward[o*2]=grid.sward[k*2];sward[o*2+1]=grid.sward[k*2+1]
          }
          const dx=h[k+(x+i<nx-1?1:0)]-h[k-(x+i>0?1:0)]
          const dz=h[k+(y+j<ny-1?nx:0)]-h[k-(y+j>0?nx:0)]
          const s=1/Math.sqrt(dx*dx+4*step*step+dz*dz)
          norm[a]=dx*s;norm[a+1]=2*step*s;norm[a+2]=dz*s
          // The two pre-existing, coarser eastern joins are already
          // coincident in height. Keep their centred derivative on
          // the fine side too, including the corner facing the toe.
          if(eastParent&&(x+i===nx-1||y+j===ny-1)&&
            (grid===summit?east===summit.east&&north>=800&&north<=1944:
              east>=(toe?.east??520)&&north<=crown.south)){
            const t=eastParent.step,get=eastParent.sample
            const a0=get(east+t,north)-get(east-t,north)
            const a1=get(east,north-t)-get(east,north+t)
            const inv=1/Math.sqrt(a0*a0+4*t*t+a1*a1)
            norm[a]=a0*inv;norm[a+1]=2*t*inv;norm[a+2]=a1*inv
          }
          if(seam&&(i+x===0||j+y===0||i+x===nx-1||j+y===ny-1)&&seam.has(k))norm.set(seam.get(k),a)
          // The joined plots have internal seams at 2 m spacing.
          // Use centred derivatives on both sides of each seam and
          // through the internal junction, keeping the four outer corners.
          if((east===street.e&&north>court.south&&north<approach.n||
              east===stables.e&&north>westPaddock.south&&north<westPaddock.n||
              east===approach.e&&north>approach.south&&north<stables.n||
              north===street.south&&east>=street.e&&east<court.east)&&westTown.includes(grid)){
            const xSlope=elevation(east+step,north)-elevation(east-step,north)
            const zSlope=elevation(east,north-step)-elevation(east,north+step)
            const inv=1/Math.sqrt(xSlope*xSlope+4*step*step+zSlope*zSlope)
            norm[a]=xSlope*inv;norm[a+1]=2*step*inv;norm[a+2]=zSlope*inv
          }
          if(x===w-1||y===d-1)continue
          // The south-east tip meets a tidal flat. Preserve its bed on
          // both levels so a distance switch cannot expose a missing tile.
          if(grid!==toe&&h[k]<-.42&&h[k+1]<-.42&&h[k+nx]<-.42&&h[k+nx+1]<-.42)continue
          let hidden=false
          for(let c=0;c<holes.length;c++)if(holes[c].contains(east+step*.5,north-step*.5)){hidden=true;break}
          if(hidden)continue
          for(const child of stitch){
            // Face offset and the first vertex of the edge to subdivide.
            if(east>=child.e&&east<child.east){
              if(north===child.south)cuts.push([count,2,child])
              if(north-step===child.n)cuts.push([count+3,1,child])
            }
            if(north<=child.n&&north>child.south){
              if(east===child.east)cuts.push([count,0,child])
              if(east+step===child.e)cuts.push([count+3,2,child])
            }
          }
          indices[count++]=o;indices[count++]=o+w;indices[count++]=o+1
          indices[count++]=o+1;indices[count++]=o+w;indices[count++]=o+w+1
        }
        if(!count)continue
        const [positions,normals,faces]=ring||cuts.length||grid===crossing||grid===beach||grid===cape||grid===town||westTown.includes(grid)||grid===lagoon||grid===ridge||islets.includes(grid)?
          offshore(xyz,norm,indices.subarray(0,count),cuts,step,seams):
          [xyz,norm,indices.slice(0,count)]
        const geo=new T.BufferGeometry()
        geo.setAttribute('position',new T.BufferAttribute(positions,3))
        geo.setAttribute('normal',new T.BufferAttribute(normals,3))
        // After remapping water and edge vertices, recover the sampled
        // lighting at their final coordinates. A negative third channel
        // keeps this measure disjoint from the south-face observations.
        if(grid===ridge){
          const tint=new Int8Array(positions.length)
          for(let k=0;k<positions.length;k+=3){
            const v=3*((-positions[k]-e)/step+(n-positions[k+2])/step*nx)
            tint[k]=lightBreak[v];tint[k+1]=lightBreak[v+1];tint[k+2]=lightBreak[v+2]
          }
          geo.setAttribute('bedTint',new T.BufferAttribute(tint,3,true))
        }
        if((grid===lagoon||grid===peninsula||grid===bay||grid===foreshore||grid===westPaddock||grid===stables)&&
          right>=448&&west<=1456&&top>=-582&&south<=-42)vergeAttribute(geo,positions)
        if(cover)geo.setAttribute('uv',new T.BufferAttribute(cover,2,true))
        if(sward)geo.setAttribute('uv1',new T.BufferAttribute(sward,2,true))
        else{
          const foot=lower(positions,west,south,right,top)
          const samples=snowCover(positions,west,south,right,top,foot)
          const film=gullies(positions,west,south,right,top,samples)
          if(film)geo.setAttribute('uv1',new T.BufferAttribute(film,film===samples?2:4,true))
        }
        geo.setIndex(new T.BufferAttribute(faces,1))
        const seaEdge=grid===crossing||(grid===inlet&&right>256)
        const mesh=new T.Mesh(geo,sward?hay:grid===myrar?myrarMaterial:seaEdge?seabank:grid===town?harbour:grid===street?saebol:grid===foreshore?shore:mat)
        if(grid===lagoon){
          armourAttribute(geo,grid,positions)
          mesh.material=bank
          mesh.userData.prepareArrival=true
        }
        if(grid===town||westTown.includes(grid)||grid===foreshore)mesh.userData.prepareArrival=true
        if(grid===southBasin||grid===southWall||grid===westPaddock||grid===stables||
           ((grid===bay||grid===peninsula)&&south< -156&&top<320&&right> -2000&&west<1600&&top> -3000))
          mesh.material=valleyMat
        if(grid===stables){
          ridingMask(geo,positions)
          mesh.material=paddock
        }
        if(grid.kind==='bight')joinBight(grid,positions,normals,bight)
        if((grid.kind==='bight'||grid===toe||grid===peninsula)&&
           right>=380&&west<=790&&top>=328&&south<=945)finishBight(mesh)
        if(grid===foot||grid===tread)finishFoot(mesh)
        if((grid===summit||grid===cliffs||grid===crown)&&right> -193&&west<209&&south<2040&&top>1162)
          mesh.material=flank
        if((grid===cape||grid===peninsula||grid===summit||grid===cliffs||grid===crown)&&
            right> -599&&west<642&&south<2932&&top>1916)
          mesh.material=mesh.material===flank?corner:north
        if(grid===crown&&right>287&&west<391&&south<1297&&top>1155)mesh.material=eastFace
        if(grid===crown&&mesh.material===mat&&right>111&&west<346&&south<1564&&top>1140)
          mesh.material=peak
        if(grid===peninsula&&west===-176&&south===240&&right===336&&top===752)
          mesh.material=halsabolMaterial(mat)
        mesh.name=name
        // Only the six inner tiles are wholly inside the orthomosaic
        // and intersect the parallel projection of the daylight ray.
        if(grid===falls&&right>=-43&&west<=105&&south<54&&top>=-49){
          mesh.material=bankMaterial
          mesh.userData.riverCaster=true
        }
        if((grid===bay||grid===beach||grid===peninsula)&&
           west< -608&&right> -1512&&south<3872&&top>2200)finishMeadow(mesh)
        if(sward)farm.add(fieldLOD(mesh,w,d))
        else group.add(grid===crown||grid===toe?distantCrown(mesh,w,d):mesh)
      }
    }
    if(mat?.isShaderMaterial)group.add(bightRocks(elevation,mat.uniforms))
    if(mat?.isShaderMaterial)group.add(mouthStones(tidalShelf,mat.uniforms,shore.uniforms.bankPhoto.value))
    group.add(gorge.build(valleyMat))
    return group
  }
  // Keep the same random draws for gravel farther down the river.
  // Only change the final anchor, not the original acceptance sample.
  function uncutHeight(e,n){
    const z=uncut(e,n),h=elevation(e,n)
    return z===undefined?h:h+(z-footpath(e,n))
  }
  const oldFlank=oldRelief.get('western-runout'),oldShoulder=oldRelief.get('south-shoulder'),oldTurn=oldRelief.get('east-turn')
  const oldGullies=oldRelief.get('eastern-gullies'),oldTooth=oldRelief.get('north-tooth')
  const stoneLayout=(x,z)=>oldGullies?.contains(x,z)?oldGullies.sample(x,z):
    oldTooth?.contains(x,z)?oldTooth.sample(x,z):
    oldFlank?.contains(x,z)?oldFlank.sample(x,z):
    oldShoulder?.contains(x,z)?oldShoulder.sample(x,z):
    foot.contains(x,z)&&!tread?.contains(x,z)?peninsula.sample(x,z):
    oldTurn?.contains(x,z)?oldTurn.sample(x,z):apronHeight(x,z)??gravelHeight(x,z)??elevation(x,z)
  return {elevation,build,buildTiles,spacing,foreshore:tidalShelf,lagoon,scarp,fields,uncutHeight,stoneLayout,apronHeight,gravelHeight,
    townBase:(e,n)=>street.contains(e,n)||approach.contains(e,n)||court.contains(e,n)?bay.sample(e,n):elevation(e,n),
    scatterHeight:(e,n,raw=false)=>foreground(e,n)??gravelHeight(e,n)??bar(e,n)??mouth(e,n)
      ??apronHeight(e,n)??spill(e,n)??piers(e,n)??outlet(e,n)??chute(e,n)??lookout(e,n)
      ??(raw?uncut(e,n):undefined)??footpath(e,n)??gorge.scatterHeight(e,n)??landing(e,n)}
}
