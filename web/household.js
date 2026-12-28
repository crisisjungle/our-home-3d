import * as T from 'three'
import {p} from './studio.js'

export function setupHousehold(api){
  const {scene,objects,state,set,toast,move,held,root}=api
  const by=n=>objects.find(o=>o.name===n)
  const delivery=by('外卖 · 番茄鸡蛋饭')
  const pots=objects.filter(o=>/香草育苗盆|绿萝盆栽/.test(o.name))
  const herb=new T.SphereGeometry(1,12,8)
  const leaf=new T.MeshStandardMaterial({color:0x65954c,roughness:.96})
  const bloom=new T.MeshStandardMaterial({color:0xffc550})
  const plants=pots.map(o=>{
    const plant=new T.Group();o.add(plant)
    plant.position.y=o.extent.y*.38
    for(let i=0;i<17;i++){
      const a=i*2.4
      const part=new T.Mesh(herb,i>11?bloom:leaf)
      if(i<12){
        part.scale.set(.056,.014,.022)
        part.position.set(.036*Math.cos(a),i*.009,.036*Math.sin(a))
        part.rotation.set(0,-a,.47,'YXZ')
      }else{
        part.scale.set(.02,.011,.02)
        part.position.set(.018*Math.cos(a),.134,.018*Math.sin(a))
      }
      plant.add(part)
    }
    return {o,plant,key:'grow'+o.userData.id}
  })
  const dust=new T.Group();scene.add(dust)
  const earth=new T.MeshStandardMaterial({color:0x976447})
  for(let i=0;i<24;i++){
    const crumb=new T.Mesh(herb,earth)
    crumb.scale.set(.006+i%4*.002,.004,.008)
    crumb.position.set(Math.sin(i*7)*.173,.005,Math.cos(i*2.4)*.095)
    dust.add(crumb)
  }
  const sweepTool=o=>/扫把|拖把/.test(o?.name)
  let notified=false
  function update(){
    if(!state.orderAt)notified=false
    for(const {plant,key} of plants){
      plant.visible=!!state[key]
      plant.scale.setScalar(state[key]===1?.46:1)
      plant.children.forEach((m,i)=>{m.visible=i<12||state[key]===3})
    }
  }
  function tick(t){
    const ready=!!state.orderAt&&Date.now()>=state.orderAt+5000
    if(ready&&!notified){notified=true;toast('外卖到了，在玄关门口取餐')}
    if(delivery.visible!==ready){
      delivery.visible=ready
      if(held()!==delivery)delivery.body.setEnabled(ready)
      api.studio.shadow()
    }
    const elapsed=Date.now()-(state.swept||0)
    dust.visible=!!state.crumbs&&(!state.swept||elapsed<950)
    if(dust.visible){
      dust.position.fromArray(state.crumbs)
      dust.scale.setScalar(state.swept?Math.max(.01,1-elapsed/950):1)
    }
  }
  function actions(o,h){
    const name=o?.name||'',list=[]
    const add=(label,run,space=false)=>list.push({label,run,space})
    const action=api.baskets.action(o,h)
    if(action)list.push(action)
    const pot=plants.find(entry=>entry.o===(o||h))
    if(pot){
      const k=pot.key,n=state[k]||0
      add(['栽种香草','浇水','施肥开花','采收香草'][n],()=>{
        set({[k]:(n+1)%4})
        toast(['新苗种好了','长出新叶了','开花了','采下了一把香草'][n])
      })
    }
    if(name==='手机'||name==='可视门铃'||h?.name==='手机'){
      if(!state.orderAt)add('模拟点餐 · 番茄鸡蛋饭',()=>{
        move(delivery,delivery.initial,delivery.original)
        set({orderAt:Date.now()});toast('已在游戏中下单，约 5 秒后送到玄关')
      })
      else add(delivery.visible?'查看取餐位置':'查看配送进度',()=>toast(delivery.visible?'餐盒在玄关门口':'正在配送中'))
    }
    if((o===delivery||h===delivery)&&delivery.visible)add('吃番茄鸡蛋饭',()=>{
      if(h===delivery)api.release()
      set({orderAt:0});toast('吃完啦')
    })
    if(sweepTool(o)||sweepTool(h)){
      const tool=sweepTool(h)?h:o
      if(h!==tool)add('拿起打扫',()=>api.take(tool))
      else{
        add(tool.name.includes('扫把')?'扫地':'拖地',()=>{
          if(held()!==tool)return
          const at=api.sim.sweep()
          if(!at)return
          at.y=.006
          set({swept:Date.now(),crumbs:at.toArray()})
        })
      }
    }
    if(/藏书|图册|收藏册|彩色书册/.test(name))add('翻阅',()=>api.readBook(o))
    const bag=/挂包 /.test(h?.name)?h:o
    const rack=by('飘窗 · 高脚衣帽架')
    if(/挂包 /.test(bag?.name)&&bag.position.distanceTo(bag.initial.clone().sub(rack.initial).applyQuaternion(rack.quaternion).add(rack.position))>.04)add('挂回衣帽架',()=>{
      if(h===bag)api.release()
      api.linen.restore(bag)
      move(bag,bag.initial.clone().sub(rack.initial).applyQuaternion(rack.quaternion).add(rack.position),rack.quaternion)
    },o===rack&&h===bag)
    return list
  }
  function family(o){
    const attached={
      '飘窗 · 高脚衣帽架':/挂包 |针织帽/,
      '落地挂衣架 · 胡桃木层板与横杆':/衣架 · 侧晾夹|夹晒的小方巾/,
      '洗漱台角落皂托':/浅绿香皂/,
      '白色四格开放柜':/^圆镜$|色发圈|黄色布袋|护唇膏|绿白纸巾包|小白收纳盒|小格条纹篮|篮中折叠织物|透明拉链袋|米色帆布包|浅粉收纳包|黑框眼镜/,
      '白色置物梯架':/^透明电水壶|纯净水瓶|黄把玻璃壶|木盖玻璃罐|折叠白巾|白色方盒|深棕画框|梯架 · 透明玻璃杯|^画架$/,
      '白色玄关鞋柜':/玄关 · (备用抽纸|收纳袋)|紫色开口纸箱|紫色纸箱盖|黑色手套|顶柜小层架|白色层架|快递牛皮纸盒|天蓝色软包|深色玻璃瓶|纸质购物袋/,
      '三层展示搁架':/搁板玩偶|小摆件|搁架|绿萝盆栽|香薰瓶/,
      '雾蓝升降小边桌':/空调遥控器|粉色喷雾瓶|床边 · /,
      '床头 · 两斗边柜':/床头柜 · (乳霜罐|粉色纸巾包|玻璃水杯)/,
      '白色路由柜':/不锈钢小碗|碗里的勺子|收纳匣|收藏册|旅行图册|黑色小风扇|路由器|^红玫瑰|^玻璃水杯|免洗洗手液/,
      '电视旁四斗柜':/白色泡泡纸巾盒|天蓝色湿巾包|电视旁 · |充电线收纳盘/,
      '窗边 · 象牙白收纳矮柜':/窗边 · (?!球形)|窗边矮柜 · 藏书|垂边小桌巾|黑胶|唱机透明防尘盖/,
      '滚筒洗衣机':/瓶装洗衣液|绿色补充袋|洗衣机边的挂布/,
      '白色小圆茶几':/花形杯垫|电视遥控器|茶几 · /,
      '墨蓝双人沙发':/羊羔绒毯|奶油靠垫|绒方枕|羽绒靠枕|象牙白小靠垫|圆枕|兔耳抱枕|沙发 · 灰黑外套/,
      '沙发边 · 粉色收纳箱':/米色软筐|软筐内 · |沙发小熊/,
      '沙发边 · 米色软筐':/软筐内 · |沙发小熊/,
      '软筐内 · 浅粉织物':/沙发小熊/,
      '筷筒':/^(竹筷 |木饭勺$)/,
      '不锈钢小碗':/碗里的勺子/
    }
    if(/^(衣架 · 弯钩 |晾衣架 )/.test(o.name))return api.linen.family(o)
    const pattern=attached[o.name]
    if(!pattern)return api.baskets.contents(o)
    return api.linen.family(o).concat(objects.filter(k=>k!==o&&pattern.test(k.name)&&k.userData.kg&&
      k.position.distanceTo(k.initial.clone().sub(o.initial).applyQuaternion(o.quaternion).add(o.position))<.06))
  }
  return {actions,family,update,tick}
}
