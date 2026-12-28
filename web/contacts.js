import {Quaternion,Vector3,Euler} from 'three'
import R from '@dimforge/rapier3d-compat'

// 「可拿取」也包括挂画、抽屉和附着的衣物。只释放已经校过支撑的独立散件。
const loose=new Set([
  '茶几 · 桃粉抽纸','茶几 · 深灰小支架','编织蒲团','奶白色小圆坐垫','路由柜 · 黑色小风扇',
  '搁架 · 玻璃罩香薰蜡烛','搁架 · 叶片标本相框','电视旁 · 灰色遥控器','电视旁 · 桃粉小盒',
  '电视旁 · 木梨摆件','天蓝色湿巾包','窗边 · 奶油色音箱','黄把玻璃壶','飘窗 · 小方盒',
  '云朵脚凳','花形杯垫','不锈钢小碗','碗里的勺子','搁架相框','搁架 · 绿萝盆栽',
  '香薰瓶','红玫瑰与花瓶','玻璃水杯','免洗洗手液','电视遥控器','白色移动暖气片',
  '紫色纸巾提箱','深色玻璃瓶','快递牛皮纸盒','天蓝色扁盒','纸质购物袋',
  '床头柜 · 粉色纸巾包','床头柜 · 乳霜罐','床头柜 · 玻璃水杯','空调遥控器',
  '粉色喷雾瓶','床边 · 眼罩','床边 · 护手霜','窗边 · 合起的银色电脑','窗边 · 透明饮用水瓶',
  '窗边 · 米色抽纸盒','窗边 · 折叠支架和平板电脑','阅读区 · 低矮白脚踏',
  '洗洁精按压瓶','薄荷绿随手杯','白糖罐','辣椒面罐','盐罐','胡椒罐','黄盖调料瓶',
  '棕色酱料罐','蓝边调料盒','红黄调味袋','粉盖玻璃油瓶','蓝盖酱油瓶','小香料罐',
  '白瓷餐盘','青边饭碗','瓷汤匙','黄色圆凳','瓶装洗衣液','小瓶柔顺剂',
  '红色包装盒','微波炉顶白色卷筒','透明电水壶','白色方盒','木盖玻璃罐','纯净水瓶',
  '绿白纸巾包','陶杯与茶水','护唇膏','黑框眼镜','无线鼠标','粉色渐变吸管杯',
  '白色马克杯','粉色便利贴','白色蓝牙耳机盒','手机','黄色笔袋',
  '洗发水','沐浴露','护发素','精油瓶','深蓝洁面露','黄瓶洗手乳','粉色洗面奶',
  '乳白洗手液','深蓝洗发露','玻璃化妆水','粉色护肤水','绿盖洁面泡沫',
  '深色小滴管瓶','白色乳液瓶','蓝瓶护理液','旅行装爽肤水','棕色精华露'
])
const numbered=/^(路由柜 · 旅行图册|搁架 · 小瓶|小摆件 · 迷你挂件|飘窗柜 · 藏书|窗边矮柜 · 藏书|窗边 · 藏书|备用卷纸|备用方巾|镜柜 · 备用牙膏|镜柜 · 备用香皂|收藏册|桌面瓶罐|透明水杯|面霜罐|窗台小物|飘窗 · 整理篮) \d+$/
export function isLoose(o){
  const d=o.userData
  return d.kg>0&&(d.good?d.quake===true:loose.has(o.name)||numbered.test(o.name))
}

// 干燥、清洁表面的有效接触参数估计，并非各物品实测值。Rapier 0.12 使用同一
// 库仑系数处理起滑和滑动。普通表面取两者均值，脚轮以较小值近似滚动阻力。
// 有轮/无轮量级参考 Yeow 等振台试验 https://bulletin.nzsee.org.nz/article/view/41
const profile=(label,friction,restitution)=>({label,friction,restitution})
const wood=profile('木材',.4,.17),stone=profile('石材或瓷砖',.32,.22)
const ceramic=profile('陶瓷',.29,.2),glass=profile('玻璃',.23,.24)
const metal=profile('金属',.28,.19),plastic=profile('塑料',.34,.13)
const paper=profile('纸品',.47,.045),cloth=profile('纺织物',.63,.025)
const pad=profile('防滑软垫',.83,.04),caster=profile('脚轮',.11,.065)
const food=profile('食材',.54,.08),other=profile('复合材料',.42,.11)
const soap=profile('香皂',.26,.05),sponge=profile('海绵',.66,.025)
const feet=profile('防滑机脚',.59,.07)
const goods={table:wood,cup:ceramic,bin:plastic,plant:ceramic,clock:plastic,lamp:metal}
// 显示的是实际接触到的部件。WeakMap 的键随演练世界一起回收。
const surfaces=new WeakMap()
// 记录刚体局部变换。手持时 Rapier 暂停模拟，预览仍需按网格的最新姿态查询。
const partsOf=new WeakMap()
export function contactParts(body){return partsOf.get(body)}
export function materialFor(o,collider){
  if(collider&&surfaces.has(collider))return surfaces.get(collider)
  const d=o.userData,n=o.name
  if(d.good)return goods[d.kind]||other // 玩家可自由命名
  if(n==='浅绿香皂')return soap
  if(n==='水槽边的海绵刷')return sponge
  if(/地毯|坐垫|脚凳|小桌巾|条纹篮|收纳包|拉链袋|平板拖把/.test(n))return cloth
  if(n==='工作区白色吊灯')return metal
  if(n==='吊灯上的红帽老人')return cloth
  if(/客厅电视|扩展显示器|透明电水壶|双眼灶/.test(n))return glass
  if(/笔记本电脑|银色电脑|平板电脑|毛巾挂架|高脚衣帽架|衣架 · 弯钩|晾衣架/.test(n))return metal
  if(/收纳匣|路由器|沥水碗|调料小包装|红提手水壶|扫把|簸箕|电动剃须刀|马桶刷|牙膏|皂托/.test(n))return plastic
  if(/黑胶唱机|顶柜门|水槽地柜|柜门|橱柜|吊柜|转角窄柜|浴室柜|侧墙小搁架/.test(n))return wood
  if(n==='飘窗 · 分格柜与台面')return stone
  if(/转椅|移动暖气片|折叠拖车|拉杆箱/.test(n))return caster
  if(/脚垫|吸水垫|桌垫|厨房垫|鞋 ·|杯垫/.test(n))return pad
  if(/木地板|茶几|搁架相框|展示搁架|床架|工作桌|小边桌|层板|画架|画框|矮柜|路由柜|鞋柜|抽屉|菜板|竹筷|餐筷|木饭勺|两斗边柜|开放柜|木入户门/.test(n))return wood
  if(/石英石|地砖|方砖|贴砖|门槛石|墙体/.test(n))return stone
  if(/盆栽|饭碗|筷筒|瓷|陶杯|马克杯|马桶$/.test(n))return ceramic
  if(/玻璃|香薰瓶|花瓶|透明水杯|油瓶|酱油瓶|调料瓶|酱料罐|香料罐|糖罐|辣椒面罐|盐罐|胡椒罐|小滴管瓶|精油瓶|精华露|手机|穿衣镜|圆镜|镜柜|透明锅盖/.test(n))return glass
  if(/不锈钢|钢架|调味架|置物梯架|角篮|铜|勺子|锅|剪刀|龙头|花洒|洗衣机$|冰箱|微波炉$|落地灯|开瓶器|漏勺|小勺|长臂台灯|挂钩|挂杆|铁架/.test(n))return metal
  if(/窗台小物|整理篮|脏衣筐|洗衣篮|湿巾包|纸篓|纸巾盒|奶白紫边|水瓶|洗手|洗发|护发|护理液|洁面|洗面|洗衣液|洗洁精|沐浴露|柔顺剂|爽肤水|护肤水|喷雾瓶|乳液|护手霜|护唇膏|霜罐|瓶罐|随手杯|漱口杯|吸管杯|圆凳|浴凳|牙刷|遥控器|鼠标|耳机盒|眼镜|调料盒|调味袋|收纳盒|拉链袋|水桶|垃圾桶|厨余桶|黑胶唱片/.test(n))return plastic
  if(/纸|收藏册|书册|藏书|封套|扁盒|方盒|包装盒|便利贴|印刷品|卷筒/.test(n))return paper
  if(/坐垫|靠垫|床垫|沙发|脚凳|脚踏|小熊|小摆件|眼罩|织物|衣物|家居衣|挂袋|发带|浴袍|巾|被|枕|毯|帘$|绒|针织|长袖|外套|上衣|毛衣|风衣|睡衣|长裤|衫|笔袋|布袋|帆布|折叠布|挂布|发圈/.test(n))return cloth
  if(/橙子|番茄|鸡蛋 |小白菜|胡萝卜/.test(n))return food
  return other
}

const C=R.ColliderDesc,up=new Vector3(0,1,0)
const round=/透明水杯|玻璃水杯|薄荷绿随手杯|罐|瓶|洗手|洗发|护发|护理液|洁面|洗面|沐浴露|柔顺剂|爽肤水|护肤水|护唇膏|精华露|卷筒|花形杯垫|黑胶唱片|黑色沥水碗|纸篓|绿提手水桶|红提手水壶/
const neck=/油瓶|小香料罐|瓶$|洗手|洗发|护发|护理液|洁面|洗面|沐浴露|柔顺剂|爽肤水|护肤水|精华露/
// 形状局部坐标对应 model/*.py 的米制几何，Y 向上。先标质量份额，再归一化，
// 多个碰撞体不能重复计入整件质量。模型中 8 g 的磁贴也保留其质量。
export function attachColliders(world,b,o,shapes=o.userData.shapes){
  const {kg,good,kind}=o.userData,n=good?'':o.name,m=materialFor(o)
  const parts=[]
  const part=(desc,weight=1,mat=m)=>parts.push({desc,weight,mat})
  const cylinder=(r,h,y=0,x=0,z=0)=>C.cylinder(h/2,r).setTranslation(x,y,z)
  const box=(w,h,d,x,y,z)=>C.cuboid(w/2,h/2,d/2).setTranslation(x,y,z)
  const rod=(from,to,r)=>{
    const a=new Vector3(...from),v=new Vector3(...to).sub(a)
    return C.capsule(v.length()/2,r).setTranslation(...a.addScaledVector(v,.5).toArray())
      .setRotation(new Quaternion().setFromUnitVectors(up,v.normalize()))
  }
  // 用薄底和环形斜壁保留容器内部空间，勺子可在碗内独立运动。
  function bowl(base,rim,height,thick){
    part(cylinder(base,thick,(thick-height)/2),.38)
    const dr=rim-base,h=height-thick/2,count=12
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count,r=(base+rim)/2
      const q=new Quaternion().setFromEuler(new Euler(Math.atan2(dr,h),a,0,'YXZ'))
      part(box(2*rim*Math.tan(Math.PI/count),Math.hypot(h,dr),.006,r*Math.sin(a),thick/4,r*Math.cos(a)).setRotation(q),.62/count)
    }
  }
  if(n==='客厅 · 六臂卷草铜吊灯'){
    // 吊杆上端是球铰，吸顶盘不参与运动碰撞。灯臂之间留空。
    part(cylinder(.022,.46,.042),.13)
    part(cylinder(.1,.22,-.19),.27)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,x=.353*Math.cos(a),z=.353*Math.sin(a)
      part(rod([0,-.22,0],[x,-.23,z],.024),.045)
      part(cylinder(.085,.17,-.11,x,z),.055,glass)
    }
  }else if(n==='工作区白色吊灯'){
    part(cylinder(.125,.126,-.414),.96)
    // 吸顶端嵌进吊顶的一段不产生接触，否则静止时就会被挤歪。
    part(cylinder(.005,.59,-.051),.04)
  }else if(n==='不锈钢小碗')bowl(.071,.11,.102,.014)
  else if(n==='青边饭碗')bowl(.03,.066,.078,.012)
  else if(n==='筷筒')bowl(.051,.058,.163,.012)
  else if(n==='薄荷色漱口杯')bowl(.036,.044,.119,.008)
  else if(n==='碗里的勺子'){
    part(box(.054,.014,.036,-.056,-.063,.053),.034)
    part(rod([-.038,-.06,.048],[.083,.066,-.07],.006),.018)
  }else if(n==='奶白色拉杆箱'){
    part(box(.425,.742,.328,0,.018,0),.92,plastic)
    for(const x of [-.169,.169])for(const z of [-.119,.119])
      part(C.ball(.031).setTranslation(x,-.389,z),.02)
  }else if(n==='白色移动暖气片'){
    const [[pos,size,rotation],...wheels]=shapes
    part(box(...size,...pos).setRotation(new Quaternion(...rotation)),.91,metal)
    for(const [at,dim] of wheels)part(C.ball(dim[0]/2).setTranslation(...at),.09/wheels.length)
  }else if(n==='黄色圆凳'){
    part(cylinder(.168,.035,.147),.52)
    for(const x of [-1,1])for(const z of [-1,1])
      part(rod([x*.111,-.137,z*.111],[x*.075,.128,z*.075],.03),.12)
  }else if(n==='飘窗落地灯'){
    const [[base,size],[post,pole],[shade]]=shapes
    const top=[post[0],post[1]+pole[1]/2,post[2]]
    const elbow=[shade[0],shade[1]+.159,shade[2]]
    part(cylinder(size[0]/2,.041,base[1],base[0],base[2]),.68)
    part(cylinder(.011,pole[1],post[1],post[0],post[2]),.11)
    part(rod(top,elbow,.013),.06)
    // 锥形灯罩向外探出，分两段逼近，下沿保留比上沿更大的半径。
    part(cylinder(.197,.127,shade[1]-.074,shade[0],shade[2]),.085,cloth)
    part(cylinder(.156,.144,shade[1]+.061,shade[0],shade[2]),.065,cloth)
  }else if(n==='圆镜'){
    for(const [i,[pos,size,rot]] of shapes.entries()){
      const [w,h]=size
      const c=C.cylinder(h/2,w/2).setRotation(new Quaternion(...rot))
      part(c.setTranslation(...pos),[.68,.08,.24][i],i===2?glass:metal)
    }
  }else if(n.startsWith('飘窗 · 整理篮 ')){
    part(box(.404,.06,.526,0,-.044,0),.75)
    for(const z of [-.25,.25])part(box(.396,.106,.014,0,.021,z),.125)
  }else if(n==='黑胶唱机'){
    part(box(.428,.109,.34,0,-.024,0),.77,wood)
    part(cylinder(.15,.017,.038,.029),.23,metal)
  }else if(n==='透明电水壶'){
    part(cylinder(.102,.038,-.1025,0,.0145),.32,plastic)
    part(cylinder(.079,.19,.0115,0,.0145),.59,glass)
    part(box(.024,.15,.05,0,.005,-.094),.09,plastic)
  }else if(n==='双层调味架'){
    for(const [pos,size] of shapes)part(box(...size,...pos),1)
    // 保留两侧护栏。原盒只包含端板和层板，罐子会从栏杆中穿出。
    for(const x of [-.093,.087])for(const y of [-.082,.134])
      for(const dy of [.013,.035,.064])part(box(.006,.006,.47,x,y+dy,0),.064)
  }else if(n==='红玫瑰与花瓶'||n==='搁架 · 绿萝盆栽'||good&&kind==='plant'){
    const h=good?o.extent.y:n==='红玫瑰与花瓶'?.3:.206
    const t=good?.31:.49
    part(cylinder(good?.17*h:.05,h*t,-h*(1-t)/2),.89)
    part(cylinder(good?.18*h:.071,h*(1-t),h*t/2),.11,cloth)
  }else if(n==='白色马克杯'||n==='陶杯与茶水'||good&&kind==='cup'){
    const h=good?o.extent.y:n==='陶杯与茶水'?.104:.114
    const r=good?.455*h:n==='陶杯与茶水'?.046:.038
    const dx=good?-.17*h:-.021
    part(cylinder(r,h,0,dx),.91)
    part(box(h*.38,h*.56,h*.12,dx+r+h*.17,.03*h,0),.09)
  }else if(good&&kind==='lamp'){
    const h=o.extent.y
    part(cylinder(.255*h,.09*h,-.455*h),.42)
    part(cylinder(.095*h,.51*h,-.155*h),.21)
    part(cylinder(.431*h,.27*h,.23*h),.28)
    part(cylinder(.285*h,.135*h,.4325*h),.09)
  }else if(n==='粉色渐变吸管杯'){
    part(cylinder(.037,.19,-.038),.98)
    part(rod([0,.057,0],[0,.129,.01],.004),.02)
  }else{
    for(const [i,[pos,sz,rot]] of shapes.entries()){
      const [x,y,z]=sz.map(v=>Math.max(.0027,v/2)),r=Math.min(x,z)
      let c=C.cuboid(x,y,z),mat=m,weight=x*y*z
      if(n==='橄榄绿折叠拖车'&&shapes.length>1){
        // 横轴轮、竖杆和车斗分别使用脚轮、金属和布料接触。
        if(x===z&&x>y)c=C.cylinder(y,x)
        else mat=y>.13?metal:cloth
      }else if(/^(橙子|番茄)/.test(n))c=C.ball(Math.min(x,y,z))
      else if(/^鸡蛋 /.test(n))c=C.capsule(Math.max(0,y-r),r)
      else if(n==='薰衣草圆枕'){
        c=C.cylinder(z,Math.min(x,y))
        c.setRotation(new Quaternion().setFromEuler(new Euler(Math.PI/2,0,0)))
      }
      else if(n.startsWith('搁板小熊'))c=C.cuboid(Math.min(x,.067),y,z)
      else if(n.startsWith('窗台小物 ')&&Math.abs(x-y)<.001)c=C.cylinder(y,r)
      else if(n==='白色小圆茶几'||n==='奶白色小圆坐垫'||n==='编织蒲团'||n.endsWith('色发圈'))c=C.cylinder(y,r)
      else if(n==='茶几 · 深灰小支架'&&i===0)c=C.cylinder(y,r)
      else if(n==='圆顶落地灯'){
        c=C.cylinder(y,r)
        weight=[.69,.17,.14][i]
      }else if(/奶白色小汤锅|木柄深炒锅/.test(n)){
        if(i===0)c=C.cylinder(y,r)
        else mat=wood
        weight=i===0?.86:.14
      }else if(n.startsWith('扩展显示器')){
        mat=[glass,metal,feet][i]
        weight=[.51,.18,.31][i]
      }else if(n.includes('笔记本电脑')){
        mat=i===0?metal:glass
        weight=i===0?.69:.31
      }else if(n==='浴室镜柜'&&i<8)mat=wood
      else if(n==='黑晶双眼灶'&&i>0)mat=metal
      else if(n==='灶尾转角窄柜'&&i===6)mat=stone
      else if(n==='飘窗 · 分格柜与台面'&&i!==shapes.length-1)mat=wood
      else if(/长柄扫把|平板拖把|簸箕/.test(n)&&i===1)mat=metal
      else if(good&&['table','bin'].includes(kind))c=C.cylinder(y,r)
      else if(n.includes('转椅')){
        if(i>=5)mat=i===5?metal:cloth
        weight=[2,2,2,2,2,20,33,27,5,5][i]??1
      }else if(shapes.length===1&&round.test(n)&&Math.max(x,z)<1.28*r){
        if(neck.test(n)){
          part(cylinder(r,1.56*y,-.22*y),.91)
          part(cylinder(.57*r,.44*y,.78*y),.09)
          continue
        }
        c=C.cylinder(y,r)
      }
      if(n!=='薰衣草圆枕')c.setRotation(new Quaternion(...rot))
      part(c.setTranslation(...pos),weight,mat)
    }
  }
  // GLB 用 0 表示固定。演练中仅吊灯绕锚点转动，需要给出估计质量。
  const mass=kg||(n==='客厅 · 六臂卷草铜吊灯'?6:n==='工作区白色吊灯'?1.2:0)
  const total=parts.reduce((sum,p)=>sum+p.weight,0)
  const local=[]
  partsOf.set(b,local)
  for(const {desc,weight,mat} of parts){
    if(mass)desc.setMass(mass*weight/total)
    desc.setFriction(mat.friction).setRestitution(mat.restitution)
      .setRestitutionCombineRule(R.CoefficientCombineRule.Min)
    if(mat===caster)desc.setFrictionCombineRule(R.CoefficientCombineRule.Min)
    if(mat===pad)desc.setFrictionCombineRule(R.CoefficientCombineRule.Max)
    surfaces.set(world.createCollider(desc,b),mat)
    local.push({offset:new Vector3().copy(desc.translation),rotation:new Quaternion().copy(desc.rotation),shape:desc.shape})
  }
  // 19 mm 窄边竖立的封套在默认迭代数下会无外力倾倒。只加密这一组的接触求解。
  if(n.startsWith('唱片封套 '))b.setAdditionalSolverIterations(6)
  b.setLinearDamping(m===cloth?.35:m===paper?.29:.07)
  b.setAngularDamping(m===cloth?2:m===paper?1.6:1)
}

// 直接计算当前复合碰撞体沿重力方向的支撑点，旋转后圆柱侧面不应按盒角算。
export function colliderBottom(b,position=b.translation(),rotation=b.rotation()){
  const axis=new Vector3(),q=new Quaternion()
  let bottom=Infinity
  const along=new Vector3().copy(up).applyQuaternion(q.copy(rotation).invert())
  for(const {offset,rotation:local,shape:s} of contactParts(b)){
    axis.copy(along).applyQuaternion(q.copy(local).invert())
    const {x,y,z}=axis
    let reach
    if(s.type===R.ShapeType.Cylinder)reach=s.halfHeight*Math.abs(y)+s.radius*Math.hypot(x,z)
    else if(s.type===R.ShapeType.Capsule)reach=s.halfHeight*Math.abs(y)+s.radius
    else if(s.type===R.ShapeType.Ball)reach=s.radius
    else reach=s.halfExtents.x*Math.abs(x)+s.halfExtents.y*Math.abs(y)+s.halfExtents.z*Math.abs(z)
    bottom=Math.min(bottom,position.y+along.dot(offset)-reach)
  }
  return bottom
}
