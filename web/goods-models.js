// 以米为单位。商城缩略图、照片配色和放入屋内的模型共用同一个生成器。
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export const catalog=[
  {key:'lamp',name:'蘑菇台灯',price:98,colors:['#cc6342','#397971','#f0c170','#dedcca'],cm:32,kg:1.1,note:'点亮柔黄的灯罩，给夜读留一盏灯。'},
  {key:'plant',name:'小叶榕盆栽',price:58,colors:['#598679','#c1794b','#ebdfbd','#6984ac'],cm:46,kg:1.8,note:'挑一只陶盆，摆在窗边或工作桌一角。'},
  {key:'table',name:'奶油边几',price:158,colors:['#f3dfb7','#608488','#a45140','#8d6c52'],cm:48,kg:4.5,note:'榉木脚、双层置物面。对准桌面可摆放小件。'},
  {key:'cup',name:'条纹咖啡杯',price:28,colors:['#486faa','#d7902f','#267168','#bd5a49'],cm:10,kg:.31,note:'倒一杯热咖啡，拿在手里喝一口。'},
  {key:'clock',name:'晨光座钟',price:78,colors:['#dc9833','#679884','#ba6066','#344b62'],cm:18,kg:.62,note:'小巧的指针钟，跟随本机时间走动。'},
  {key:'bin',name:'橡木口纸篓',price:42,colors:['#74816c','#d18559','#ebe1c9','#526780'],cm:33,kg:.7,note:'投进小件或拿着物品对准纸篓，随时可以取回。'}
]
const tau=Math.PI*2,V=T.Vector3
const white='#fcf0d3',wood='#ba8358',brass='#c29552',ink='#3a3930'
function compose(kind,color){
  const group=new T.Group()
  let points=[],normals=[],colors=[]
  // 将同一材质的零件烘焙为一张有顶点色的网格，避免每片叶子单独发起绘制。
  function flush(name=''){
    const g=new T.BufferGeometry()
    for(const [k,a] of [['position',points],['normal',normals],['color',colors]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
    const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.62}))
    m.name=name
    group.add(m)
    points=[];normals=[];colors=[]
    return m
  }
  function part(g,x,y,z,c,rx=0,ry=0,rz=0){
    const rgb=new T.Color(c)
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
    const {position:p,normal:n}=g.attributes
    for(let i=0;i<(g.index?.count||p.count);i++){
      const j=g.index?g.index.getX(i):i
      points.push(p.getX(j)+x,p.getY(j)+y,p.getZ(j)+z)
      normals.push(n.getX(j),n.getY(j),n.getZ(j))
      colors.push(rgb.r,rgb.g,rgb.b)
    }
    g.dispose()
  }
  const cylinder=(x,y,z,rt,rb,h,c,rx=0,ry=0,rz=0)=>part(new T.CylinderGeometry(rt,rb,h,28),x,y,z,c,rx,ry,rz)
  const ring=(x,y,z,r,w,c,rx=Math.PI/2)=>part(new T.TorusGeometry(r,w,8,40),x,y,z,c,rx)
  const leaf=(x,y,z,a,b,d,c,rx=0,ry=0,rz=0)=>part(new T.SphereGeometry(1,14,10).scale(a,b,d),x,y,z,c,rx,ry,rz)
  const rect=(x,y,z,a,b,d,c,rz=0)=>part(new T.BoxGeometry(a,b,d),x,y,z,c,0,0,rz)
  const orbit=(n,r,fn)=>{for(let i=0;i<n;i++){const a=tau*i/n;fn(r*Math.sin(a),r*Math.cos(a),a,i)}}
  const profile=(rows,c)=>part(new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),40),0,0,0,c)
  if(kind==='lamp'){
    cylinder(0,.009,0,.078,.083,.018,brass)
    cylinder(0,.021,0,.064,.078,.012,color)
    cylinder(0,.123,0,.021,.039,.194,color)
    ring(0,.032,0,.039,.003,brass)
    cylinder(0,.181,0,.03,.023,.024,brass)
    cylinder(0,.193,0,.138,.138,.008,white)
    ring(0,.197,0,.137,.004,brass)
    leaf(.055,.024,.03,.008,.008,.008,ink)
    flush()
    profile([[.136,.196],...[...Array(11)].map((_,i)=>[.141*Math.cos(i*tau/40),.203+.117*Math.sin(i*tau/40)])],color)
    flush('shade')
  }
  if(kind==='plant'){
    cylinder(0,.067,0,.092,.066,.134,color)
    ring(0,.123,0,.091,.007,white)
    ring(0,.008,0,.068,.005,color)
    cylinder(0,.134,0,.084,.084,.004,'#594333')
    orbit(24,.079,(x,z,a)=>cylinder(x,.065,z,.0029,.0029,.091,white,0,a,-.18))
    for(let j=0;j<3;j++){
      const t=j*tau/3, x=.039*Math.cos(t), z=.039*Math.sin(t)
      const h=.296-j*.037
      cylinder(x,.13+h/2,z,.0021,.0042,h,'#576237')
      for(let i=0;i<7;i++){
        const a=t+i*2.4, r=.044-.002*i
        leaf(x+r*Math.sin(a),.179+i*h/7,z+r*Math.cos(a),.03,.007,.057,['#325a37','#699149','#477a46','#85a74b'][i%4],-.37-i*.05,a,.27)
      }
    }
    flush()
  }
  if(kind==='table'){
    orbit(4,.222,(x,z)=>cylinder(x,.22,z,.021,.016,.44,wood))
    cylinder(0,.126,0,.202,.202,.023,color)
    cylinder(0,.445,0,.246,.245,.024,wood)
    cylinder(0,.465,0,.263,.263,.03,color)
    ring(0,.463,0,.259,.007,brass)
    ring(0,.479,0,.238,.0014,wood)
    flush()
  }
  if(kind==='cup'){
    profile([[0,0],[.036,0],[.038,.008],[.044,.014],[.046,.096],[.044,.099],[.041,.096],[.04,.018],[0,.018]],white)
    ring(0,.097,0,.043,.0025,color)
    ring(0,.011,0,.041,.002,color)
    orbit(18,.045,(x,z,a)=>part(new T.BoxGeometry(.007,.068,.0022),x,.054,z,color,0,a))
    ring(.047,.056,0,.027,.006,color,0)
    flush()
    cylinder(0,.086,0,.041,.041,.002,'#572d16')
    ring(0,.087,0,.036,.002,'#bc7e44')
    flush('coffee')
  }
  if(kind==='clock'){
    part(new RoundedBoxGeometry(.195,.159,.077,3,.025),0,.099,0,color)
    for(const x of [-.067,.067])cylinder(x,.015,0,.013,.011,.03,brass)
    cylinder(0,.101,.038,.069,.069,.008,white,Math.PI/2)
    ring(0,.101,.043,.068,.0035,brass,0)
    orbit(12,.058,(x,z,a,i)=>rect(x,.101+z,.042,.0028,i%3?.006:.011,.003,ink,-a))
    cylinder(0,.101,.046,.005,.005,.012,brass,Math.PI/2)
    flush()
    for(const [name,l,w,c] of [['hour',.033,.006,ink],['minute',.05,.003,'#bc542a']]){
      rect(0,l/2,0,w,l,.002,c)
      flush(name).position.set(0,.101,name==='hour'?.044:.047)
    }
  }
  if(kind==='bin'){
    profile([[0,.001],[.109,.001],[.146,.319],[.132,.319],[.098,.021],[0,.021]],color)
    ring(0,.316,0,.14,.009,wood)
    ring(0,.011,0,.11,.006,wood)
    ring(0,.29,0,.142,.002,white)
    ring(0,.282,0,.142,.002,white)
    cylinder(0,.025,0,.097,.097,.003,'#493e35')
    flush()
  }
  return group
}
export function makeProp(product,record){
  const group=compose(product.key,record.color)
  const bounds=new T.Box3().setFromObject(group)
  const ext=bounds.getSize(new V()),off=bounds.getCenter(new V()),ratio=record.cm/100/ext.y
  const o=new T.Group()
  for(const m of group.children){
    m.geometry.scale(ratio,ratio,ratio)
    m.position.sub(off).multiplyScalar(ratio)
    m.castShadow=m.receiveShadow=true
    m.owner=o
  }
  o.add(group)
  o.extent=ext.multiplyScalar(ratio)
  const {x:w,y:h,z:d}=o.extent,shapes=[]
  const shape=(x,y,z,a,b,c)=>shapes.push([[x,y,z],[a,b,c],[0,0,0,1]])
  if(product.key==='table'){
    shape(0,h*.45,0,w*.91,h*.1,d*.91)
    shape(0,-h*.237,0,w*.73,h*.048,d*.73)
    for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0]])shape(x*w*.42,-h*.05,z*d*.42,.04*ratio,h*.9,.04*ratio)
  }else shape(0,0,0,w*(product.key==='plant'?.6:.94),h,d*(product.key==='plant'?.6:.94))
  o.name=record.name
  o.userData={good:true,kind:product.key,label:o.name,role:'fixed',kg:Math.max(.05,Math.round(product.kg*ratio**2*100)/100),shapes}
  o.userData.quake=!['table','bin'].includes(product.key)&&o.extent.y<.55
  return o
}

// 用已有 WebGL 上下文渲染缩略图。预览场景不写入模型或游戏状态。
export function thumbnail(renderer,product,color){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.001,12)
  const obj=makeProp(product,{color,cm:product.cm,name:product.name})
  const light=new T.DirectionalLight(0xfff5df,2.85)
  light.position.set(3,6,4)
  scene.add(obj,new T.HemisphereLight(0xfffcff,0xffdac7,1.73),light)
  camera.position.set(1.25,1.07,2.7)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const bb=new T.Box3()
  for(const mesh of obj.children[0].children){
    if(mesh.name==='coffee')mesh.visible=false
    if(mesh.name==='hour')mesh.rotation.z=.91
    if(mesh.name==='minute')mesh.rotation.z=-1.05
    mesh.updateWorldMatrix(true,false)
    const m=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld)
    const p=mesh.geometry.attributes.position,v=new V()
    for(let i=0;i<p.count;i++)bb.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(m))
  }
  const side=bb.getSize(new V()),c=bb.getCenter(new V())
  const radius=Math.max(side.x,side.y)*.605
  Object.assign(camera,{left:c.x-radius,right:c.x+radius,top:c.y+radius,bottom:c.y-radius})
  camera.updateProjectionMatrix()
  const n=244,canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(n,n),bytes=new Uint8Array(n*n*4)
  const target=new T.WebGLRenderTarget(n,n,{samples:2})
  target.texture.colorSpace=T.SRGBColorSpace
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),dirty=renderer.shadowMap.needsUpdate
  try{
    renderer.setClearAlpha(0)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.readRenderTargetPixels(target,0,0,n,n,bytes)
  }finally{
    renderer.setRenderTarget(old)
    renderer.setClearAlpha(alpha)
    renderer.shadowMap.needsUpdate=dirty
    target.dispose()
    obj.traverse(m=>{if(m.isMesh){m.material.dispose();m.geometry.dispose()}})
  }
  for(let y=0;y<n;y++)img.data.set(bytes.subarray((n-y-1)*n*4,(n-y)*n*4),y*n*4)
  ctx.putImageData(img,0,0)
  return canvas.toDataURL()
}
