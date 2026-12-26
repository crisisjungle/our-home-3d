// Exercise the exported GLB and actual avatar skeleton through all viewing angles.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')

;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding']})
  try{
    const page=await browser.newPage({viewport:{width:1040,height:800}})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
    await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
    const stats=await page.evaluate(()=>{
      const {root,sim,api}=home
      const by=n=>api.objects.find(o=>o.name===n)
      const v=(...args)=>root.clone().set(...args)
      const check=(c,why)=>{if(!c)throw Error(why)}
      const act=(o,name)=>{
        home.select(o)
        const a=home.actions.find(a=>a.label===name)
        check(a,o.name+' 找不到 '+name)
        home.run(a)
      }
      const names=['玻璃水杯','白色马克杯','飘窗落地灯','圆顶落地灯','蓝绿长柄扫把','蓝色平板拖把',
        '沙发 · 羊羔绒毯','团起的奶茶色棉被','沙发 · 灰黑外套','薄灰家居衣','飘窗柜 · 藏书 1','收纳匣 1','沙发小熊',
        ...Array.from({length:7},(_,i)=>'挂包 '+(i+1))]
      const stats={}
      function checkWalking(height){
        const o=by('沙发 · 羊羔绒毯')
        act(o,'拿起')
        const key=(name,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:name}))
        const me=home.me,legs=['左腿','右腿'].map(n=>me.getObjectByName(n))
        const sheet=o.children.find(k=>k.visible).children.find(m=>m.geometry.type==='PlaneGeometry')
        const pos=sheet.geometry.attributes.position
        const entry=v(0,0,0).fromBufferAttribute(pos,36*41+20)
        let drift=0,gap=1
        sim.offset(-.055)
        key('KeyW',true)
        for(let i=0;i<84;i++){
          if(i===28)key('ShiftLeft',true)
          if(i===60)key('KeyW',false)
          const t=3+i/35
          const angle=i*.096
          home.look(root.clone().add(v(Math.sin(angle),height*.00912,-Math.cos(angle))))
          home.player(.028,t)
          home.linen.tick(t)
          me.updateMatrixWorld(true)
          o.updateMatrixWorld(true)
          drift=Math.max(drift,entry.distanceTo(v(0,0,0).fromBufferAttribute(pos,36*41+20)))
          for(const [j,k] of [6,34].entries()){
            const anchor=sheet.localToWorld(root.clone().fromBufferAttribute(pos,k))
            const hand=me.getObjectByName(j?'右手':'左手').getWorldPosition(root.clone())
            check(anchor.distanceTo(hand)<.022,height+' 迈步时手离开毯边 '+i)
          }
          // Conservative depth clearance, including the shoes, at 1 cm intervals.
          const hem=new Float32Array(201).fill(-3)
          const local=me.matrixWorld.clone().invert()
          const vertex=root.clone(),cloth=local.clone().multiply(sheet.matrixWorld)
          for(let k=0;k<pos.count;k++){
            vertex.fromBufferAttribute(pos,k).applyMatrix4(cloth)
            const bin=Math.round(vertex.y*100)
            for(let b=bin-2;b<=bin+2;b++)hem[b]=Math.max(hem[b],vertex.z)
          }
          for(const leg of legs)leg.traverseVisible(m=>{
            if(!m.isMesh)return
            const mat=local.clone().multiply(m.matrixWorld)
            const attr=m.geometry.attributes.position
            for(let j=0;j<attr.count;j++){
              vertex.fromBufferAttribute(attr,j).applyMatrix4(mat)
              const bin=Math.round(vertex.y*100)
              if(bin>0)gap=Math.min(gap,vertex.z-hem[bin])
            }
          })
        }
        key('ShiftLeft',false)
        check(drift>.016,height+' 快走时下摆僵直 '+drift)
        check(gap>.008,height+' 腿穿进毯面 '+gap)
        act(o,'归位')
      }
      function cleaning(height,tool){
        const broom=tool.name.includes('扫把')
        home.look(root.clone().add(v(0,1.1,-1)))
        act(tool,broom?'扫地':'拖地')
        const start=performance.now()*.001
        const {low,high}=tool.userData.grip
        let strokeMin=Infinity,strokeMax=-Infinity
        for(let i=0;i<=42;i++){
          home.player(.025,start+.025*i)
          home.me.updateMatrixWorld(true)
          tool.updateMatrixWorld(true)
          const bottom=tool.localToWorld(root.clone().fromArray(low))
          const axis=tool.localToWorld(root.clone().fromArray(high)).sub(bottom)
          const swath=broom?bottom.x:bottom.z
          strokeMin=Math.min(swath,strokeMin)
          strokeMax=Math.max(swath,strokeMax)
          const ground=tool.position.y-tool.extent.y/2
          check(ground>=0&&ground<.006,tool.name+' 离开地面 '+ground)
          for(const name of ['左手','右手']){
            const hand=home.me.getObjectByName(name).getWorldPosition(root.clone()).sub(bottom)
            const part=hand.dot(axis)/axis.lengthSq()
            const gap=hand.addScaledVector(axis,-part).length()
            check(part>=0&&part<=1&&gap<.04,height+' '+name+' 没握住 '+tool.name+' '+gap)
          }
        }
        check(strokeMax-strokeMin>(broom?.1:.05),tool.name+' 没有打扫动作 '+(strokeMax-strokeMin))
      }
      for(const height of [130,165,192]){
        api.wear({height})
        root.set(2.663,0,-1.574)
        checkWalking(height)
        for(const name of names){
          const o=by(name)
          const stat=stats[name]??={poses:0,hand:0,head:1,front:1}
          check(o,'物件缺失 '+name)
          root.set(2.663,0,-1.574)
          act(o,'拿起')
          check(sim.held()===o,'拿取失败 '+name)
          const me=home.me
          const head=me.getObjectByName('头部')
          for(let i=0;i<16;i++){
            const a=i*Math.PI/8
            sim.rotate(Math.PI/8)
            sim.offset(!i?-.055:i===5?.055:i===10?.045:0)
            home.look(root.clone().add(v(Math.sin(a),height*.00912+(i%2?2:-2),-Math.cos(a))))
            home.player(.016,i*.054)
            home.linen.tick(i*.054)
            me.updateMatrixWorld(true)
            o.updateMatrixWorld(true)
            const target=sim.grip()
            const id=[name,height,i].join(' ')
            check(target?.some(Boolean),'没有握姿 '+id)
            for(const [j,pt] of target.entries()){
              if(!pt)continue
              const hand=me.getObjectByName(j?'右手':'左手')
              const actual=hand.getWorldPosition(root.clone())
              const ref=me.localToWorld(root.clone().fromArray(pt))
              stat.hand=Math.max(stat.hand,actual.distanceTo(ref))
              if(o.draped){
                const sheet=o.children.find(k=>k.visible)
                const at=sheet.localToWorld(o.graspPoints[j].clone())
                check(at.distanceTo(ref)<.014,'毯边离开手 '+id)
              }
            }
            const eye=me.worldToLocal(head.getWorldPosition(root.clone()))
            const local=me.matrixWorld.clone().invert()
            // Test the visible mesh itself. The long arm of a lamp makes an AABB
            // an unreliable estimate of head clearance. GLB materials share vertices.
            o.traverseVisible(m=>{
              if(!m.isMesh)return
              const mat=local.clone().multiply(m.matrixWorld)
              const {index,attributes:{position:p}}=m.geometry
              const pt=root.clone()
              const count=index?index.count:p.count
              for(let k=0;k<count;k+=Math.max(1,Math.floor(count/1500))){
                pt.fromBufferAttribute(p,index?index.getX(k):k).applyMatrix4(mat)
                if(pt.y>.63)stat.front=Math.min(stat.front,-pt.z)
                stat.head=Math.min(stat.head,pt.distanceTo(eye))
              }
            })
            stat.poses++
          }
          if(/扫把|拖把/.test(name))cleaning(height,o)
          act(o,'归位')
          check(!sim.held()&&o.position.distanceTo(o.initial)<.001,'物品未归位 '+name)
        }
      }
      api.wear({height:165})
      for(let i=1;i<=7;i++){
        const bag=by('挂包 '+i)
        home.go(0)
        const before=bag.extent.y
        act(bag,'拿起')
        home.release(false,v(2.54,0,-1.598))
        check(!sim.held()&&bag.extent.y<before*.64,'提手没有垂落 '+bag.name)
        check(Math.abs(bag.position.y-bag.extent.y/2)<.015,'手袋悬空 '+bag.name)
        act(bag,'拿起')
        act(by('飘窗 · 高脚衣帽架'),'挂回衣帽架')
        check(!sim.held()&&bag.extent.y===before&&bag.position.distanceTo(bag.initial)<.001,'挂包没有复原 '+bag.name)
      }
      home.resetHome()
      return stats
    })
    if(process.env.HOME_STATS)console.table(stats)
    for(const [name,s] of Object.entries(stats)){
      assert.ok(s.hand<.026,name+' 手距 '+s.hand)
      assert.ok(s.head>.24,name+' 碰头 '+s.head)
      assert.ok(s.front>.18,name+' 物体穿过身体 '+s.front)
    }
    assert.deepEqual(errors,[])
    console.log('三种身高，'+Object.keys(stats).length+' 件物品，共 '+Object.values(stats).reduce((n,s)=>n+s.poses,0)+' 个持物姿势。步行和快走时的毯边及腿部间距、手距、头部及躯干间距、七个挂包落地和挂回、扫把和拖把贴地与握柄动作通过')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
