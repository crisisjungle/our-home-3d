import * as T from 'three'
import {build} from './room.js'
import {ground,canWalk,piers} from './plan.js'
import lime from './lime.webp'
import wood from './wood.webp'
import high from './high.webp'
import grain from '../lime.webp'
import {illuminate} from './light.js'

export const naveViews=[
  {name:'圣救主堂中殿',eye:[10.864,1.63,.108],target:[46.309,9.382,0],fov:54},
  {name:'主祭坛及后殿彩绘',eye:[32.194,1.63,.108],target:[61.693,7.97,.105],fov:33},
  {name:'八角穹顶',eye:[35.46,2.041,.016],target:[38.524,22.87,0],fov:46},
  {name:'灰泥拱顶与穹隅天使',eye:[22.918,1.63,0],target:[39.543,17.669,-1.529],fov:54},
  {name:'鎏金讲道台',eye:[32.516,1.63,1.238],target:[33.998,4.134,-4.17],fov:72},
  {name:'北侧廊的圣依纳爵小堂',eye:[41.781,1.63,-8.271],target:[55.614,4.085,-8.449],fov:40},
  {name:'南侧圣方济各·沙勿略小堂',eye:[41.612,1.63,8.188],target:[56.518,4.38,8.316],fov:41},
  {name:'西廊管风琴',eye:[27.861,1.63,.082],target:[6.257,10.562,-.025],fov:33},
  {name:'西门廊的铁花门',eye:[15.479,1.625,.033],target:[6.811,1.827,-.019],fov:43},
  {name:'回望门廊与管风琴',eye:[28.728,1.631,0],target:[5.741,5.882,.297],fov:47},
]
export async function interior(){
  const maps={},materials={},loader=new T.TextureLoader()
  await Promise.all(Object.entries({plaster:grain,lime,wood,high}).map(async([name,url])=>{
    const map=maps[name]=await loader.loadAsync(url)
    map.anisotropy=6
    map.colorSpace=T.SRGBColorSpace
    if(name==='plaster')map.wrapS=map.wrapT=T.MirroredRepeatWrapping
    materials[name]=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide})
    materials[name].name=name
  }))
  materials.glass=new T.MeshBasicMaterial({map:maps.lime,side:T.DoubleSide,vertexColors:true})
  materials.glass.name='glass'
  materials.acrylic=new T.MeshPhongMaterial({color:0xc1dbe1,shininess:98,specular:0xffffff,
    transparent:true,opacity:.19,side:T.DoubleSide,depthWrite:false})
  materials.acrylic.name='acrylic'
  const {group,emitters}=build(materials)
  const update=illuminate(group,materials,emitters)
  function dispose(){
    group.traverse(m=>m.geometry?.dispose())
    for(const m of Object.values(materials))m.dispose()
    for(const tex of Object.values(maps))tex.dispose()
    group.clear()
  }
  update(0,0)
  return {group,views:naveViews,canWalk,ground,piers,update,dispose}
}
