import {structure} from './build.js'
import {materials,lights} from './light.js'
import {floorAt,piers,banks} from './plan.js'
import {occlusion} from '../vitus/occlusion.js'
import indirect from './data/indirect.bin'

export const views=[
  {name:'小城圣尼古拉中殿',eye:[6.76,1.53,.27],target:[30.76,8.56,.08],fov:55},
  {name:'克拉克尔天顶画',eye:[24.15,1.65,-.32],target:[25.23,26.17,-.29],fov:61},
  {name:'北侧讲坛',eye:[27.87,1.62,-.08],target:[36.42,6.33,-5.67],fov:56},
  {name:'天使与拱肩',eye:[34.1,1.67,.36],target:[51.25,29.41,-.19],fov:58},
  {name:'帕尔科穹顶',eye:[48.39,1.68,.05],target:[48.52,54.52,.05],fov:42},
  {name:'圣尼古拉主祭坛',eye:[46.36,1.64,-.38],target:[60.87,7.5,.32],fov:55},
  {name:'圣母访亲祭坛',eye:[47.73,1.62,3.81],target:[48.39,7.53,-11.11],fov:56},
  {name:'圣若瑟祭坛',eye:[47.74,1.68,-3.61],target:[48.84,7.93,11.5],fov:58},
  {name:'西侧管风琴',eye:[48.52,1.64,.18],target:[6.24,13.68,-.14],fov:50},
  {name:'圣弥额尔礼拜堂',eye:[31.72,1.61,-7.38],target:[37.19,3.79,-11.23],fov:63},
  {name:'西廊南侧的烛台',eye:[banks[0][0]-2.508,1.58,3.15],target:[15.4,1.98,.82],fov:56},
]

export async function interior(){
  const finish=await materials()
  const group=structure(finish.m)
  group.userData.indirect=occlusion(group,indirect)
  const relight=lights(group)
  function update(time,night=0){
    finish.night.value=night
    relight(night)
  }
  update(0,0)
  return {group,views,canWalk:floorAt,ground:()=>0,piers,update}
}
