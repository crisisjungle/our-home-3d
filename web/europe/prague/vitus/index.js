import * as T from 'three'
import {materials,lighting} from './materials.js'
import {masonry} from './mesh.js'
import indirect from './data/indirect.bin'
import {occlusion} from './occlusion.js'
import {walkable} from './walk.js'
import {columnPlan} from './plan.js'
import {shell} from './shell.js'
import {furnish} from './interior.js'

export const naveViews=[
  {name:'中殿与银像',eye:[15.2,1.71,.51],target:[97,15.83,-.48],fov:45},
  {name:'帕尔莱日网肋',eye:[33.2,1.63,-.48],target:[57,33,.08],fov:58},
  {name:'慕夏彩窗',eye:[26.2,1.63,-10.12],target:[26.31,6.61,-20.14],fov:65},
  {name:'西面创世玫瑰窗',eye:[39.34,1.62,.18],target:[6,18.25,0],fov:59},
  {name:'圣灵降临窗',eye:[12.5,1.63,9.08],target:[11.55,6.88,20.05],fov:56},
  {name:'南翼末日审判',eye:[55.45,1.63,-.43],target:[55.45,18.73,25.86],fov:63},
  {name:'北翼管风琴',eye:[55.92,1.67,9.76],target:[55.54,11.53,-14.43],fov:58},
  {name:'圣瓦茨拉夫礼拜堂',eye:[60.36,1.63,17.41],target:[68.97,4.95,21.45],fov:67},
  {name:'波希米亚王陵',eye:[65.41,1.63,1.45],target:[73,1.75,0],fov:48},
  {name:'东端高窗',eye:[78.96,1.63,1],target:[103.25,19.85,.32],fov:59},
  {name:'主祭坛',eye:[80.11,1.63,-1.72],target:[96.05,4.47,.14],fov:47},
  {name:'圣若望银墓',eye:[92.47,1.63,7.62],target:[96.95,3.61,11.27],fov:49},
]
export async function interior() {
  const group=new T.Group()
  group.name='圣维特主教座堂 · 内堂'
  const finish=await materials()
  const piers=columnPlan()
  const b=masonry(group,finish.m)
  shell(b,piers)
  furnish(b)
  b.finish()
  group.userData.indirect=occlusion(group,indirect)
  // Hide the complete 2025 instrument when matching pre-installation views.
  // The old loft and the earlier north-transept organ remain in both dates.
  const westernOrgan=group.children.filter(mesh=>mesh.name.startsWith('Vitus · gren'))
  function setLegacyWest(legacy){
    for(const mesh of westernOrgan)mesh.visible=!legacy
  }
  const relight=lighting(group)
  function ground(){return 0}
  const canWalk=walkable(piers)
  function update(time,night=0) {
    relight(night)
    finish.update(night)
  }
  update(0,0)
  return {group,views:naveViews,canWalk,ground,piers,update,setLegacyWest}
}
