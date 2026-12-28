// Orthographic intersection of the actual water and basalt triangles.
// Positions refer to the centres of the cells. The static mask is made
// before the flutter shader and the plunge into the pool.
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const fs=require('node:fs')
const dir=require.main===module?resolve('work/feed21'):null
if(dir)fs.mkdirSync(dir,{recursive:true})
const result=buildSync({
  stdin:{contents:`
    export {createGround} from './ground.js'
    export {makeFalls,stages} from './falls.js'
    export {bridgeSlopes} from './landing.js'
    export {returnGrid} from './alcove.js'
    export {summerThread} from './south-chute.js'
    export {Scene} from 'three'
  `,resolveDir:resolve(__dirname,'../../../web/iceland')},
  bundle:true,format:'cjs',platform:'node',target:'node20',write:false})
const m={exports:{}}
new Function('module','exports','require',result.outputFiles[0].text)(m,m.exports,require)
const {createGround,makeFalls,stages,Scene,bridgeSlopes,returnGrid}=m.exports
const scene=new Scene(),ground=createGround(),falls=makeFalls(scene,{},ground)
const W=256,H=512,E=-7.4,N=-11.7,s=.05
const cell=(x,y)=>W*y+x
const field=()=>new Float32Array(W*H)
const save=(name,arrays)=>fs.writeFileSync(resolve(dir,name+'.bin'),
  Buffer.concat(arrays.map(a=>Buffer.from(a.buffer))))
const channel=field(),material=field(),support=field(),indices=field()
for(let j=0;j<H;j++)for(let i=0;i<W;i++)
  channel[cell(i,j)]=ground.elevation(E+s*(i+.5),N+s*(j+.5))
function raster(mesh,initial,wall=0){
  const g=mesh.geometry,{position:p,uv,inlet,flow}=g.attributes
  const top=initial||field(),arrival=field(),neck=field(),blend=field(),speed=field(),open=field()
  const triangles=g.index.array
  const releases=new Set()
  if(!initial)for(const i of triangles){
    if(flow.getY(i)>0&&inlet.getW(i)>=0&&p.getY(i)>17.88&&p.getX(i)>-7.)
      releases.add(uv.getY(i))
  }
  const east=i=>(-p.getX(i)-E)/s-.5, north=i=>(p.getZ(i)-N)/s-.5
  for(let k=0;k<triangles.length;k+=3){
    const a=triangles[k],b=triangles[k+1],c=triangles[k+2]
    if(wall===1&&g.attributes.soil.getW(a)>2.5)continue
    const ha=p.getY(a),hb=p.getY(b),hc=p.getY(c)
    if(Math.max(ha,hb,hc)<17.91||!initial&&(inlet.getW(a)<0||
      Math.min(uv.getX(a),uv.getX(b),uv.getX(c))>.02||flow.getY(a)>.12))continue
    const ax=east(a),bx=east(b),cx=east(c),left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)))
    const right=Math.min(W-1,Math.max(ax,bx,cx))
    if(left>right)continue
    const ay=north(a),by=north(b),cy=north(c),low=Math.max(0,Math.ceil(Math.min(ay,by,cy)))
    const high=Math.min(H-1,Math.max(ay,by,cy))
    if(low>high)continue
    const det=(ax-cx)*(by-cy)-(bx-cx)*(ay-cy)
    if(Math.abs(det)<1e-7)continue
    const v=initial?0:Math.min(4,Math.abs(det*s/((uv.getX(a)-uv.getX(c))*(by-cy)-(uv.getX(b)-uv.getX(c))*(ay-cy)))||0)
    for(let y=low;y<=high;y++)for(let x=left;x<=right;x++){
      const u=((x-cx)*(by-cy)-(y-cy)*(bx-cx))/det
      const z=((ax-cx)*(y-cy)-(ay-cy)*(x-cx))/det
      const w=1-u-z
      if(Math.min(u,z,w)<-1e-7)continue
      const id=cell(x,y),level=ha*u+hb*z+hc*w
      if(top[id]>level)continue
      if(wall){
        material[id]=-100*wall
        support[id]=wall===1?g.attributes.soil.getW(a):0
        indices[id]=a
      }else if(initial){
        const q=g.attributes.weather
        material[id]=u*q.getW(a)+z*q.getW(b)+w*q.getW(c)
        support[id]=u*q.getY(a)+z*q.getY(b)+w*q.getY(c)
        indices[id]=a
      }else{
        const t=u*uv.getX(a)+z*uv.getX(b)+w*uv.getX(c)
        if(t>.04)continue
        arrival[id]=t
        blend[id]=u*inlet.getX(a)+z*inlet.getX(b)+w*inlet.getX(c)
        neck[id]=u*flow.getZ(a)+z*flow.getZ(b)+w*flow.getZ(c)
        open[id]=u*Number(releases.has(uv.getY(a)))+z*Number(releases.has(uv.getY(b)))+
          w*Number(releases.has(uv.getY(c)))
        speed[id]=v
      }
      top[id]=level
    }
  }
  return [top,arrival,blend,neck,open,speed]
}
const object=word=>scene.children.find(o=>o.name.includes(word))
raster(object('河床'),channel)
// These banks have their own triangulation above the coarse terrain.
// Count the stones and soil, but allow the current under blades of grass.
bridgeSlopes(scene,{})
raster(object('翼墙'),channel,1)
raster({geometry:returnGrid(ground)},channel,2)
const surfaces=[],textures=[]
const texture=scene.children.find(o=>o.name.includes('两级溪瀑')).material.uniforms.riverVelocity.value
const bounds={W,H,E,N,s}
if(dir)save('bed',[channel,material,support,indices])
for(const stage in stages){
  falls.setStage(+stage)
  const river=raster(object('两级溪瀑'))
  surfaces.push(river)
  textures.push(texture.image.data.slice())
  if(dir)save('surface'+stage,river)
  if(dir)console.log(stages[stage],river[0].filter((q,i)=>q>channel[i]).length)
}
if(dir)fs.writeFileSync(resolve(dir,'grid.json'),JSON.stringify(bounds))
module.exports={bounds,stages,surfaces,channel,textures,object,falls,ground,summerThread:m.exports.summerThread}

