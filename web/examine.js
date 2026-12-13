// 暂时单独观察选中的模型。几何体、材质与室内对象共享，预览不改原姿态。
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {dialog,$} from './ui.js'
export function examine(o){
 const {zone,kg}=o.userData
 const dims=[o.extent.x,o.extent.z,o.extent.y].map(n=>(n*100).toFixed(1)).join(' × ')
 const s=dialog(o.name,'<canvas id="showcase" style="width:100%;height:min(40dvh,370px);display:block;border-radius:15px;cursor:grab"></canvas><p>拖动旋转，滚轮或双指缩放</p><div class="line">所在区域 <b>'+zone+'</b></div><div class="line">初始包围盒 <b>约 '+dims+' cm</b></div><div class="line">模拟重量 <b>'+(kg?(kg>=1?kg+' kg':Math.round(kg*1000)+' g'):'固定')+'</b></div>')
 const canvas=$('showcase'),scene=new T.Scene(),camera=new T.PerspectiveCamera(35,canvas.clientWidth/canvas.clientHeight,.001,44)
 scene.background=new T.Color('#e9e6dd')
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
 const group=new T.Group()
 o.children[0].traverse(m=>{if(m.isMesh){const q=new T.Mesh(m.geometry,m.material);q.position.copy(m.position);q.quaternion.copy(m.quaternion);group.add(q)}})
 scene.add(group,new T.HemisphereLight(0xfffff8,0xffded2,1.97))
 const lamp=new T.DirectionalLight(0xfff8ed,2.75);lamp.position.set(3,5,2);scene.add(lamp)
 camera.position.set(1,.74,o.name.includes('小黄鸭')?-1.48:1.48).normalize().multiplyScalar(o.extent.length()*1.4)
 const controls=new OrbitControls(camera,canvas)
 controls.enablePan=false;controls.minDistance=o.extent.length()*.36;controls.maxDistance=o.extent.length()*3.7
 const draw=()=>renderer.render(scene,camera)
 controls.addEventListener('change',draw);controls.update();draw()
 $('modal').addEventListener('close',()=>{controls.dispose();renderer.dispose();renderer.forceContextLoss();s.replaceChildren()},{once:true})
}
