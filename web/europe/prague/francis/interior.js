// Church of St Francis of Assisi, Křižovnické náměstí, IPR 80666.
// The separate interior uses the same threshold, dome centre and axes
// as the exterior. All textures are bundled for the offline viewer.
import * as T from 'three'
import {occlusion} from '../vitus/occlusion.js'
import data from './inside/indirect.bin'
import {masonry} from '../vitus/mesh.js'
import {finishes,illuminate} from './hallLight.js'
import {crossing,axis,canWalk,ground,piers} from './hallPlan.js'
import {wallsAndVaults} from './hallWalls.js'
import {pavement} from './hallFloor.js'
import {cupola} from './hallDome.js'
import {pulpit} from './hallPulpit.js'
import {chapels} from './hallGallery.js'
import {saints} from './hallFigures.js'
import {highAltar} from './hallAltar.js'

export const views=[
  {name:'圣方济各堂中殿',eye:[4.62,1.63,.08],target:[24.88,7.06,.02],fov:55},
  {name:'赖纳《最后的审判》',eye:[crossing,1.57,axis],target:[crossing-.072,32.14,axis],fov:48.98},
  {name:'四福音书作者',eye:[13.12,1.652,.34],target:[18.287,15.478,-3.738],fov:46},
  {name:'主祭坛',eye:[15.619,1.68,-.057],target:[29.479,6.942,-.047],fov:59.5},
  {name:'十字架侧祭坛',eye:[13.547,1.592,2.866],target:[13.418,5.331,-10.439],fov:56},
  {name:'木雕讲坛',eye:[13.016,1.64,-.237],target:[18.786,3.674,-3.76],fov:58},
  {name:'祭台侧廊管风琴',eye:[21.387,1.663,-.966],target:[25.835,7.114,4.14],fov:34.24},
  {name:'地面与长椅',eye:[5.269,1.605,.104],target:[9.015,.114,.126],fov:62},
]
export function structure(m){
  const group=new T.Group()
  group.name='Kostel sv. Františka z Assisi · interiér'
  const b=masonry(group,m)
  pavement(b)
  wallsAndVaults(b)
  cupola(b)
  highAltar(b)
  chapels(b)
  pulpit(b)
  saints(group,b,m)
  b.finish()
  group.traverse(mesh=>{if(mesh.isMesh)mesh.name=mesh.name.replace('Vitus · ','František · ')})
  return group
}
export async function interior(){
  const {m,night}=await finishes()
  const group=structure(m)
  group.userData.indirect=occlusion(group,data)
  const update=illuminate(group,night)
  update(0,0)
  return {id:'francis',group,views,canWalk,ground,piers,update}
}
export {interior as createFrancisInterior}
