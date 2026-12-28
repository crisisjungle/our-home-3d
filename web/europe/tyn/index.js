// The public interior uses the west portal as origin. The vestibule,
// sanctuary and north and south chapels follow the parish's own key plan.
import {illuminate} from './light.js'
import {finish} from './masonry.js'
import {buildModel} from './room.js'
import {axes,canWalk,centrePier} from './plan.js'

export const naveViews=[
  {name:'泰恩圣母教堂中殿',eye:[12.58,1.63,0],target:[49.88,10.13,0],fov:51},
  {name:'东端主祭坛',eye:[33.94,1.63,-.12],target:[50.35,8.42,0],fov:54},
  {name:'圣母升天',eye:[33.99,1.68,.21],target:[50.35,5.28,0],fov:22},
  {name:'拱顶与高窗',eye:[17.47,1.63,.22],target:[29.74,27.71,-.3],fov:72},
  {name:'西廊管风琴',eye:[26.54,1.63,.014],target:[8.59,8.62,0],fov:43},
  {name:'哥特式华盖',eye:[22.75,1.63,-.613],target:[27.12,3.428,-5.56],fov:60},
  {name:'雕花讲道坛',eye:[26.61,1.63,-.651],target:[29.75,3.253,3.91],fov:59},
  {name:'第谷·布拉赫纪念碑',eye:[34.05,1.63,.953],target:[37.18,1.977,4.457],fov:54},
  {name:'北侧廊',eye:[10.61,1.63,-9.82],target:[47.9,5.04,-9.82],fov:60},
  {name:'受难祭坛',eye:[41.32,1.63,-9.77],target:[48.04,3.72,-9.91],fov:62},
  {name:'南侧廊',eye:[14.11,1.63,9.89],target:[47.9,4.91,9.81],fov:60},
  {name:'痛苦圣母祭坛',eye:[40.58,1.63,9.26],target:[48.48,4.85,9.81],fov:68},
]

export async function interior(){
  const model=await finish(buildModel(),'泰恩圣母教堂 · 内堂')
  const {group}=model
  const relight=illuminate(group)
  function update(time,night=0,camera){
    relight(night)
    model.update(time,night,camera)
  }
  const piers=axes.flatMap(x=>[[x,-centrePier],[x,centrePier]])
  function ground(){return 0}
  update(0,0)
  return {...model,views:naveViews,canWalk,ground,piers,update}
}
