/* Continuous keyboard walks in the offline build. Read the actual position
 * and heading from #qa only to time the next key release and mouse move.
 * Never set the eye, position, speed, flight phase, clock or terrain.
 */
const assert=require('node:assert/strict')
const toggle=require('./hud-key.cjs')
const lines=require('../../web/iceland/itineraries.json')
const upper=[[.85,-27.29],[3.8,-28.72],[4.3,-26.36],[5.44,-25.38]]
const north=[[.19,-27.5],[-3.55,-20.7],[-6.2,-15.4],[-8.1,-10.1],[-9.2,-5.97],[-11.56,2.1],[-14.8,9.7],[-5.67,13.77],[-2.16,16.1],[1.18,19.4]]
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Resolve the survey once on the Node side. No route is injected
// into the player, and every turn is made through the pointer.
function survey(contents){
 const js=require('esbuild').buildSync({stdin:{
   contents,
   resolveDir:require('node:path').resolve(__dirname,'../../web/iceland')
 },platform:'node',format:'cjs',loader:{'.webp':'empty'},write:false,bundle:true})
 const mod={exports:{}}
 new Function('module','exports','require',js.outputFiles[0].text)(mod,mod.exports,require)
 return mod.exports
}
function coastLine(){
 const {through}=survey("export {through} from './guide.js'")
 const [coast,across]=through.map(t=>t[2])
 const bank=lines.find(t=>t[0]==='north')[2]
 const rise=lines.find(t=>t[0]==='high')[2]
 return [...coast,...bank.slice(26,-1).reverse(),...across,...bank.slice(0,16).reverse(),...rise.slice(1,7)]
}
async function ramble({p,width,height,track,mark,waypoints,windows,press,click:activate,delay,out,sky}){
 // Fail the recording if a human would have to guess where a button
 // is. Locator clicks would silently scroll a clipped action into view.
 const click=async selector=>{
   if(selector==='#chart-go'){
     const ready=await p.locator(selector).evaluate(node=>{
       const modal=node.closest('dialog'),box=modal.getBoundingClientRect()
       const r=node.getBoundingClientRect()
       return modal.scrollTop===0&&r.top>=box.top&&r.bottom<=box.bottom&&
         node.contains(document.elementFromPoint(r.left+.5*r.width,r.bottom-5))
     })
     assert(ready,'Map action clipped at '+width+' x '+height)
   }
   await activate(selector)
 }
 const state=()=>p.evaluate(()=>{
   const {hike:h,yaw,berth}=home.voyage.f
   if(!h)return null
   const {x,z,e,n,h:asl,kind,travel,pitch,lens}=h
   return {x,z,e,n,asl,kind,travel,pitch,lens,sky:home.atlas.outside.landscape.sky,
     angle:Math.PI-h.yaw-yaw,door:Math.PI-yaw,end:berth.site.end}
 })
 const point=async name=>{
   const q=await state()
   waypoints.push({name,...q})
   if(process.env.WALK_LOG)console.log(name,q&&[q.e,q.n,q.asl,q.angle,q.pitch,q.travel].map(t=>t.toFixed(2)).join(' '),q?.kind)
   return q
 }
 let mx=width/2,my=height/2
 async function look(angle,pitch,duration){
   const q=await state()
   const turn=wrap(angle-q.angle)
   const dx=Math.round(turn/.00315),dy=Math.round((q.pitch-pitch)/.00315)
   const span=duration??Math.max(148,160+Math.abs(turn)*503+Math.abs(dy)*1.33)
   // Continue an interrupted mouse sweep at the same pace, instead of
   // delivering the entire missed turn in the next input event.
   let lastMove=performance.now(),k=0
   while(k<1){
     const now=performance.now()
     k=Math.min(1,k+Math.min(34,now-lastMove)/span)
     lastMove=now
     const u=k*k*(3-2*k)
     await p.mouse.move(mx+Math.round(dx*u),my+Math.round(dy*u))
     if(k<1)await delay(9)
   }
   mx+=dx;my+=dy
   const after=await state()
   assert(Math.abs(wrap(angle-after.angle))<.02,'Pointer lock was interrupted.')
 }
 async function gaze(e,n,pitch,duration){
   const q=await state()
   await look(Math.atan2(e-q.e,n-q.n),pitch,duration)
 }
 // Each destination is on the checked walking surface. Key-up is timed
 // along the intended heading, with a finite timeout for a blocking rail.
 async function go([e,n],pitch=-.167,fast=false,key='w'){
   const q=await state()
   let de=e-q.e,dn=n-q.n
   const distance=Math.hypot(de,dn)
   if(distance<.115)return q
   de/=distance;dn/=distance
   const turn={w:0,s:Math.PI,a:Math.PI*.5,d:-Math.PI*.5}[key]
   await look(Math.atan2(de,dn)+turn,pitch)
   // Ease off the run key before a bend. A late key-up at 4.96 m/s
   // could carry the walker more than half a metre past the marker.
   // Keep the same arrival tolerance and use real inputs for both speeds.
   const running=fast&&distance>2.2
   const approach=limit=>p.waitForFunction(({e,n,de,dn,limit})=>{
       const q=home.voyage.f.hike
       return !q||(e-q.e)*de+(n-q.n)*dn<=limit
     },{e,n,de,dn,limit},{timeout:Math.ceil(2500+distance*930)})
   let shift=running
   if(shift)await p.keyboard.down('Shift')
   await p.keyboard.down(key)
   try{
     if(shift){
       await approach(1.15)
       await p.keyboard.up('Shift')
       shift=false
     }
     await approach(.053)
   }catch(error){
     await point('blocked')
     throw error
   }finally{
     await p.keyboard.up(key)
     if(shift)await p.keyboard.up('Shift')
   }
   const hit=await point(e+','+n)
   assert(hit&&Math.hypot(hit.e-e,hit.n-n)<.47,'Missed waypoint '+JSON.stringify([e,n,hit]))
   return hit
 }
 const zoom=v=>p.mouse.wheel(0,v)
 async function deck(){
   const {through}=survey("export {through} from './guide.js'")
   const ramp=through.find(q=>q[0]==='gravel')[2]
   const path=[...lines.find(t=>t[0]==='high')[2].slice(1,8),...ramp]
   mark('地图上选择上瀑石滩')
   await toggle(p);await press('m')
   await p.getByRole('button',{name:'上瀑石滩',exact:true}).click()
   assert.match(await p.locator('#chart-text').innerText(),/沿绿线.*上瀑石滩.*按 C/)
   await delay(2050);await click('#chart-go')
   await p.waitForSelector('#ice-target')
   mx=width/2;my=height/2
   await p.mouse.click(mx,my);await p.waitForSelector('body.locked')
   mark('三层步道')
   for(const [i,q] of path.entries()){
     if(i===4){await gaze(4.9,1,-.15,950);await delay(2170)}
     if(i===8)mark('绕过扶栏走下踏步')
     await go(q,i<7?-.19:i<10?-.31:-.17)
   }
   await p.waitForSelector('#ice-vista',{timeout:2300})
   assert.match(await p.locator('#ice-vista').innerText(),/上瀑石滩/)
   const spot=await point('下层临水面')
   assert.equal(spot.kind,'steel')
   assert(Math.abs(spot.asl-17.61)<.01)
   mark('上瀑石滩取景');await press('c');await delay(1350)
   await press('j');await delay(1200);await sky('晴昼');await delay(2080)
   async function fixed(stage,title){
     await p.waitForFunction(level=>home.atlas.outside.landscape.falls.stage===level&&
       home.voyage.f.hike?.photo?.instant&&!home.voyage.f.hike.face,stage,{timeout:2600})
     const view=await point(title)
     assert.equal(view.sky,5)
     assert(Math.hypot(view.e-spot.e,view.n-spot.n)<.001)
     assert(Math.abs(wrap(view.angle-Math.atan2(4.48-view.e,5.22-view.n)))<.006)
     assert(Math.abs(view.lens*67-48.4)<.05)
     await toggle(p);mark(title);await delay(4900)
     if(out){
       const [photo]=await Promise.all([p.waitForEvent('download',{timeout:7000}),press('o')])
       await photo.saveAs(out+'-'+stage+'.png');await photo.delete()
     }
     await delay(880);await toggle(p);await delay(760)
   }
   await fixed(1,'上瀑石滩 · 常水')
   mark('上潭涨水');await press('l');await delay(1760)
   await fixed(2,'上瀑石滩 · 丰水')
   mark('上潭退水');await press('l');await delay(1620)
   await fixed(0,'上瀑石滩 · 枯水')
   await press('l');await delay(960);await press('c');await delay(1440)
   const reset=await point('上瀑恢复视角')
   assert(Math.hypot(reset.e-spot.e,reset.n-spot.n)<.001&&Math.abs(reset.lens-spot.lens)<.005)
   assert(Math.abs(wrap(reset.angle-spot.angle))<.005&&Math.abs(reset.pitch-spot.pitch)<.005)
   mark('返回上层')
   await toggle(p)
   const back=path.slice(0,-1).reverse()
   await go(back[0],-.235)
   await go(back[1],-.394)
   mark('从钢台踏上三级台阶')
   // Look at the treads, step up, and sidestep around the end post.
   // Turning to face every short edge here swung the view into the turf.
   // At the foot the closest tread is just 18 cm ahead. Keep it in
   // the lower part of the frame before looking up for the ascent.
   await gaze(...back[2],-.97,1160);await delay(685)
   await go(back[2],-.564)
   await go(back[3],-.302,false,'a')
   for(const q of back.slice(4))await go(q,-.155)
 }
 async function cascade(){
   const walk=lines.find(t=>t[0]==='high')[2]
   mark('地图上选择下瀑步道')
   await toggle(p);await press('m')
   await p.getByRole('button',{name:'下瀑步道',exact:true}).click()
   assert.match(await p.locator('#chart-text').innerText(),/双瀑近景/)
   await delay(2100);await click('#chart-go')
   await p.waitForSelector('#ice-target')
   mx=width/2;my=height/2
   await p.mouse.click(mx,my);await p.waitForSelector('body.locked')
   mark('沿南岸走向下瀑')
   for(let i=1;i<walk.length;i++){
     if(i===4)await toggle(p)
     if(i===7){
       mark('中层回望上瀑')
       await gaze(5,-1,-.124,1670);await delay(2270)
     }
     if(i===10)mark('沿石阶下山')
     if(i===20)mark('从坡上看水潭')
     if(i===25)await toggle(p)
     await go(walk[i],i<7?-.174:i<19?-.269:i<25?-.154:-.114,false,i>=19&&i<25?'d':'w')
   }
   await p.waitForSelector('#ice-vista',{timeout:2300})
   assert.match(await p.locator('#ice-vista').innerText(),/双瀑近景/)
   const spot=await point('下瀑步道尽头')
   mark('按 C 对准两级瀑布');await delay(840);await press('c');await delay(1620)
   const fixed=async(stage,title,instant,slot=stage)=>{
     await p.waitForFunction(s=>home.atlas.outside.landscape.falls.stage===s&&
       home.voyage.f.hike?.photo&&!home.voyage.f.hike?.face,stage,{timeout:3400})
     const view=await point(title)
     assert(Math.hypot(view.e-spot.e,view.n-spot.n)<.001)
     assert(Math.abs(wrap(view.angle-Math.atan2(61-view.e,7.04-view.n)))<.006)
     assert(Math.abs(view.lens*67-35.3)<.05)
     assert.equal(await p.evaluate(()=>home.voyage.f.hike.photo.instant),instant)
     assert.match(await p.locator('#ice-shutter').innerText(),instant?/即时/:/慢门/)
     await toggle(p);mark(title);await delay(4900)
     if(out){
       const [photo]=await Promise.all([p.waitForEvent('download',{timeout:7000}),press('o')])
       await photo.saveAs(out+'-'+slot+'.png');await photo.delete()
     }
     await delay(880);await toggle(p);await delay(660)
   }
   await fixed(1,'双瀑近景 · 常水',false)
   mark('按 L 切到丰水');await press('l');await delay(2500)
   mark('按 J 定格水花');await press('j');await delay(2250)
   await fixed(2,'双瀑近景 · 丰水',true)
   mark('按 Y 切到春雾');await sky('春雾');await delay(2200)
   await fixed(2,'双瀑近景 · 春雾',true,'spring')
   await sky('白昼');await delay(2100)
   mark('按 L 切到枯水');await press('l');await delay(1420)
   await fixed(0,'双瀑近景 · 枯水',true)
   await press('l');await delay(960);await press('c');await delay(1440)
   const reset=await point('下瀑恢复视角')
   assert(await p.locator('#ice-shutter').isHidden())
   assert(Math.hypot(reset.e-spot.e,reset.n-spot.n)<.001&&Math.abs(reset.lens-spot.lens)<.005)
   assert(Math.abs(wrap(reset.angle-spot.angle))<.005&&Math.abs(reset.pitch-spot.pitch)<.005)
   mark('从下瀑沿步道回家')
   await toggle(p)
   for(let i=walk.length-2;i>=1;i--)await go(walk[i],i<10?-.14:i>21?-.084:.018,i>11&&i<24)
 }
 async function overland(){
   const line=id=>lines.find(t=>t[0]===id)[2]
   const hike=line('overland')
   for(const [i,dest] of hike.entries()){
     if(!i)continue
     if(i===2)mark('过旧桥')
     if(i===4)mark('穿过河岸草地')
     if(i===7)mark('停车场东侧')
     if(i===12)mark('沿公路旁的草地前行')
     if(i===14){mark('横穿 54 号公路');await gaze(8.6,283,-.092,1190)}
     if(i===19)mark('沿湖接近红屋')
     await go(dest,i===4?-.053:i===19?.026:-.137,i!==3&&i!==21)
     if(i===14)mark('牧场的弯路')
     if(i===19)mark('红屋前的上坡')
     if(i===3){
       await gaze(9,2,-.216,1400);await delay(1130)
       await gaze(62,0,-.121,880);await delay(960)
     }
     if(i===8){await gaze(-34,177,-.12,1250);await delay(1450)}
     if(i===8||i===16){await gaze(206,1440,.083,1220);await delay(1190)}
     if(i===13){
       await gaze(5,0,-.072,1350)
       await zoom(-490);await delay(2360);await zoom(490)
     }
   }
   mark('两座红屋的岔路')
   await gaze(-66,630,.015,1800);await delay(1670)
   await gaze(-90,649,.063,1290);await delay(1680)
   mark('走到红屋前')
   const porch=line('west')
   for(const dest of porch.slice(3,7))await go(dest,-.114)
   await gaze(-89.7,648.7,.115,1410);await delay(2840)
   await go(porch[7],.052)
   mark('两座木屋')
   await gaze(-66.97,653.88,.18,1370);await delay(2440)
   for(const dest of porch.slice(8,12))await go(dest,-.104)
   await gaze(-89.7,650.84,.058,1380);await delay(2060)
   await gaze(-76,632,-.095,1940);await delay(1840)
   await toggle(p);await press('m');await delay(1200)
   await click('[data-berth="0"]');await delay(1930);await press('m')
   mark('B 回到双瀑的家门口')
   await press('b');await delay(1030)
   await toggle(p);await delay(1540)
 }
 const village=track==='village'
 const ring=track==='ring'
 let ringLanding
 async function trainingGround(){
   const {stableTrack,paddockEN}=survey("export {stableTrack,paddockEN} from './saebol-track.js'")
   const route=stableTrack.coords,[east,north]=paddockEN(-82,58.5)
   mark('驾驶飞屋');await click('#launch');await p.waitForSelector('body.airborne')
   await delay(1800);await press('m')
   // A click over the bay must reveal the nearest land before committing.
   // Show the two markers, then choose our own site instead.
   await click('[data-berth="3"]');await delay(720)
   await click('#chart-out');await delay(580)
   const chart=p.locator('#hiking-chart')
   const [u,v,unit]=await chart.evaluate(canvas=>{
     const r=canvas.getBoundingClientRect()
     return [r.x+r.width/2,r.y+r.height/2,canvas.clientWidth/1040]
   })
   await p.mouse.move(u,v);await p.mouse.down()
   await p.mouse.move(u-141*unit,v+164*unit,{steps:21});await p.mouse.up()
   for(let i=0;i<4;i++){await click('#chart-in');await delay(285)}
   mark('点海面查看附近的落点')
   await p.mouse.click(u,v);await delay(4750)
   assert.match(await p.locator('#chart-text').innerText(),/橙色落点距所选处/)
   // Pan and zoom using the displayed scale. This site has no preset.
   mark('在地图上自己选草地')
   await click('[data-berth="3"]')
   for(let i=0;i<2;i++){await click('#chart-out');await delay(370)}
   const [x,y,k]=await p.locator('#hiking-chart').evaluate(canvas=>{
     const r=canvas.getBoundingClientRect()
     return [r.x+r.width*.5,r.y+r.height*.5,canvas.clientWidth/2080]
   })
   await p.mouse.move(x,y)
   await p.mouse.down()
   await p.mouse.move(x+(2099-east)*k,y+(north+44)*k,{steps:21})
   await p.mouse.up()
   for(let i=0;i<4;i++){await click('#chart-in');await delay(335)}
   await p.mouse.click(x,y);await delay(2290)
   await click('#chart-go');await delay(590);await toggle(p)
   await p.waitForSelector('body.ashore',{timeout:96000})
   mark('落在跑道中间的草坪')
   ringLanding=await p.evaluate(()=>{
     const {e,n,yaw}=home.voyage.f.berth.site
     return {e,n,yaw}
   })
   assert(Math.hypot(ringLanding.e-east,ringLanding.n-north)<6,JSON.stringify(ringLanding))
   await delay(1650);await press('e')
   await p.waitForFunction(()=>home.voyage.f.hike?.z< -6.89)
   mark('从玄关走下台阶');await delay(1030)
   await p.keyboard.down('w')
   try{await p.waitForFunction(()=>{const h=home.voyage.f.hike;return h.z< -home.voyage.f.berth.site.end-1.96})}
   finally{await p.keyboard.up('w')}
   const door=await point('马场楼梯口')
   await p.mouse.click(mx,my);await p.waitForSelector('body.locked')
   const mid=route[68].map((v,j)=>(v+route[69][j])*.5)
   const start=await go(mid,-.122)
   mark('顺着跑道出发')
   await gaze(...route[69],-.068,930);await delay(1020)
   for(const i of [69,74,79,85,91,0,5,11,17,22,23,28,34,40,45,46,51,57,63,68]){
     await go(route[i],-.044,true)
     if(i===74){
       mark('从东弯看马厩');await gaze(...paddockEN(2,7),.079,1240);await delay(2850)
     }
     if(i===22){
       mark('回看跑道里的飞屋');await press('f');await delay(2300)
       await gaze(236,1440,.03,1740);await delay(2380)
     }
     if(i===40){
       mark('西弯看海');await gaze(820,-185,.014,1210);await delay(1650)
     }
   }
   const end=await go(mid,-.041,true)
   assert(end.travel-start.travel>260&&end.travel-start.travel<269)
   await point('绕场一周')
   await press('f');await delay(2300);await toggle(p);await delay(560)
   mark('在地图上看一圈脚印');await press('m');await delay(762)
   await click('#chart-trace');await delay(2460)
   assert.match(await p.locator('#chart-text').innerText(),/本次已走 2[78]\d m/)
   await click('#chart-home');await delay(1030);await click('#chart-trace');await delay(2060)
   assert.match(await p.locator('#chart-text').innerText(),/绿线是回家的路/)
   await click('#chart-done')
   mx=width/2;my=height/2
   await p.mouse.click(mx,my);await p.waitForSelector('body.locked')
   await toggle(p);await go([door.e,door.n],.15)
   await look(door.door+Math.PI,.11)
 }
 async function coast(){
   const steps=village?lines.find(t=>t[0]==='village')[2]:coastLine()
   mark('飞往峡湾小镇');await click('#launch')
   await p.waitForSelector('body.airborne');await delay(1800)
   await press('m');await click('[data-berth="3"]');await delay(2040);await click('#chart-go')
   await delay(620);await toggle(p)
   await p.waitForSelector('body.ashore',{timeout:96000})
   mark('落在小镇');await delay(1270);await press('e')
   await p.waitForFunction(()=>home.voyage.f.hike?.z< -6.89)
   mark('从家门望向小镇')
   await delay(1530);await toggle(p);await press('m')
   await click(village?'[data-berth="1"]':'[data-berth="4"]')
   const message=await p.locator('#chart-text').innerText()
   if(village)assert.match(message,/南街转角.*沿绿线/)
   else assert.match(message,/沿绿线.*2\.(81|82|83) km.*山瀑同框/)
   await delay(3170);await click('#chart-go')
   await p.keyboard.down('w')
   try{await p.waitForFunction(()=>{const f=home.voyage.f;return f.hike.z< -f.berth.site.end-.17})}
   finally{await p.keyboard.up('w')}
   await point('小镇楼梯口')
   await p.mouse.click(mx,my);await p.waitForSelector('body.locked')
   let hidden=false
   const view=async(e,n,pitch=0)=>{
     await gaze(e,n,pitch,1930);await delay(2450)
   }
   if(village){
     const pause=async(u,v,tilt=.018)=>view(2146+Math.cos(.34)*u-Math.sin(.34)*v,
       -78+Math.sin(.34)*u+Math.cos(.34)*v,tilt)
     const shots=new Map([[0,'海边六角屋'],[2,'转进住宅街'],[4,'南街转角'],
       [7,'红屋和车库'],[10,'石堤小径'],[13,'在海边看教会山'],[16,'西岸草坡'],[18,'从岸边回家']])
     for(const [i,dest] of steps.entries()){
       if(shots.has(i))mark(shots.get(i))
       await go(dest,-.074,i>6&&i<16)
       if(i===0){await toggle(p);await pause(-14.2,63)}
       if(i===2)await pause(15.7,62.7)
       if(i===4)await pause(32,-16.6,.088)
       if(i===7)await pause(-44.2,27)
       if(i===10)await pause(-93.2,48,-.071)
       if(i===13)await view(237,1440,.063)
       if(i===16)await pause(-18.4,68.69)
     }
     const q=await point('走完西岸一圈')
     assert(q.travel>239&&q.travel<262)
     await press('f');await delay(1760)
     const ux=q.e+Math.sin(q.door)*(q.z+q.end+1.18)-Math.cos(q.door)*(q.x+1.484)
     const uz=q.n+Math.cos(q.door)*(q.z+q.end+1.18)+Math.sin(q.door)*(q.x+1.484)
     await go([ux,uz],.106)
     await look(q.door+Math.PI,.06)
     return
   }
   // Street coordinates are projected, so identify the two ends of the
   // pedestrian island by proximity rather than by an exact longitude.
   for(const [e,n] of steps){
     const near=(x,z)=>Math.hypot(e-x,n-z)<.28
     if(e===2111.25)mark('村西草坪')
     if(e===2131.5)mark('进入海湾住宅街')
     if(near(2137.78,-78.71))mark('沿人行道出镇')
     if(near(1948.73,-267.61))mark('穿过安全岛')
     if(e===1761.4)mark('沿碎石小径横过海湾')
     if(near(408.74,-.02))mark('转向双瀑')
     if(e===215.2)mark('北岸入口')
     if(e===57.5)mark('北岸岔口')
     if(e===-11.56)mark('旧桥')
     if(e===3.8)mark('上瀑步道')
     if(near(2109.47,-196.95)||e===215.2||e===57.5||e===-11.56){hidden=await toggle(p);await delay(520)}
     const bridge=e<40&&n<34
     await go([e,n],bridge?-.152:e<215?-.107:-.067,!bridge)
     if(near(2170.62,-171.55)||near(1401.53,-479.57)||near(421.86,-15.15)||e===94.2)await view(236,1440,.076)
     if(e===1688.3)await view(2166,12,-.078)
     if(near(1348.07,-485.92)){
       mark('回望马场和镇口')
       await view(1620,-539,.04)
     }
     if(near(878.53,-401.32)){
       mark('在石堤上看海')
       await view(854,-374,-.085)
     }
     if(near(806.87,-364.76)){
       mark('回望堤后的浅水')
       await view(766,-365,-.12)
       await gaze(794,-383,-.158,2610);await delay(1950)
     }
     if(e===-10.39)await view(17,2,-.23)
   }
   const arrived=await point('从小镇走到观景台')
   assert(arrived.travel>2800&&arrived.travel<2840)
   if(hidden)await toggle(p)
   await p.waitForSelector('#ice-vista')
   mark('徒步后按 C 取景');await press('c');await delay(1420)
   await toggle(p);await delay(4810);await press('c');await delay(1110);await toggle(p)
   mark('查看全程脚印');await press('m');await click('#chart-trace');await delay(2120)
   await click('#chart-home');await delay(2960);await press('m')
   mark('B 回到小镇的楼梯口');await press('b');await delay(1340)
   await toggle(p);await delay(1120)
 }
 mark('从家里出发');await delay(1220);await press('t')
 await click(village||ring?'[data-sky="5"]':'[data-sky="2"]');await delay(1000)
 if(ring)await trainingGround()
 else if(track==='coast'||village)await coast()
 else{
 mark('飞往双瀑步道');await click('#launch-land')
 await delay(1020);await toggle(p)
 await p.waitForSelector('body.ashore')
 mark('支脚贴地')
 await p.waitForSelector('body.hiking')
 mark('打开家门')
 await p.waitForFunction(()=>home.voyage.f.hike?.z< -6.89)
 await delay(780)
 mark('走下门廊')
 if(track==='overland'){
   await toggle(p);await press('m');await delay(980)
   await click('[data-berth="3"]');await delay(2260);await click('#chart-go');await delay(820)
   await toggle(p)
 }
 await p.keyboard.down('w')
 try{
   await p.waitForFunction(()=>home.voyage.f.hike?.z< -14)
   await toggle(p);await delay(1850);await toggle(p)
   await p.waitForFunction(()=>home.voyage.f.hike?.n> -27.38)
 }finally{await p.keyboard.up('w')}
 const start=await point('步道口')
 assert(Math.hypot(start.e-upper[0][0],start.n-upper[0][1])<.24)
 await p.mouse.click(mx,my);await p.waitForSelector('body.locked')
 await delay(340)
 if(track==='overland'){
   await overland()
 }else{
 if(track==='cascade')await cascade()
 else if(track==='deck')await deck()
 else{
 await go(upper[1],-.18,false,track==='trek'?'d':'w')
   assert.equal(track,'trek')
   await go(upper[2],-.19)
   await go(upper[3],-.132)
   mark('上瀑观景台')
   await look(.03,-.088,940);await zoom(-109);await delay(3040)
   await gaze(9,1,-.322,930);await zoom(-329);await delay(1820)
   await gaze(33,5,-.258,2220);await delay(1380)
   await zoom(438)
   // Step backwards from the rail without turning the viewer into it.
   await go(upper[2],-.224,false,'s')
   await go(upper[1],-.175,false,'s')
   const walk=lines.find(t=>t[0]==='high')[2].slice(2,7)
   mark('寻找山瀑同框的机位')
   await toggle(p);await press('m')
   await p.getByRole('button',{name:'山瀑同框',exact:true}).click()
   await delay(1850);await click('#chart-go')
   await p.waitForSelector('#ice-target')
   assert.match(await p.locator('#target-dist').innerText(),/山瀑同框/)
   mx=width/2;my=height/2
   await p.mouse.click(mx,my);await p.waitForSelector('body.locked')
   for(const q of walk)await go(q,-.205)
   await p.waitForSelector('#ice-vista',{timeout:2500})
   await delay(840);mark('按 C 对准山和瀑布');await press('c')
   await delay(1360);await toggle(p)
   const view=await point('山瀑同框')
   assert(Math.abs(wrap(view.angle+.114))<.005&&Math.abs(view.pitch+.025)<.005)
   assert(Math.abs(view.lens-.781)<.005)
   mark('山瀑同框');await delay(5090)
   if(out){
     mark('按 O 拍摄教会山')
     const [photo]=await Promise.all([p.waitForEvent('download',{timeout:6000}),press('o')])
     assert.match(photo.suggestedFilename(),/^飞屋旅行-.*\.png$/)
     await photo.saveAs(out+'-vista.png')
     await photo.delete()
   }
   await delay(870)
   await press('c');await delay(1360)
   const reset=await point('恢复步行视角')
   assert(Math.hypot(reset.e-view.e,reset.n-view.n)<.001&&Math.abs(reset.lens-1)<.008)
   for(const q of walk.slice(0,-1).reverse())await go(q,-.138)
   await go(upper[1],-.19)
 }
 await go(upper[0],-.136)
 if(track==='trek'){
   mark('沿着旧桥步道前行')
   for(const q of north.slice(1,4))await go(q,-.12)
   await go(north[4],-.114)
   await go([-10.39,-1.94],-.188)
   mark('桥上看向下游')
   await gaze(4,2,-.292);await delay(1780)
   await go(north[5]);await go(north[6])
   mark('走到北岸')
   for(const q of north.slice(7))await go(q,-.19)
   await gaze(7,-3,-.189,1660);await delay(1870)
   mark('北岸回望家')
   await press('f');await delay(1970)
   await toggle(p);await delay(1030)
   mark('地图上沿脚印回家')
   await press('m');await p.waitForSelector('#chart-home')
   assert.equal(await p.locator('#chart-home').innerText(),'原路回家')
   await delay(1100);await click('#chart-home');await delay(2140)
   await click('#chart-go');await p.waitForSelector('#ice-target')
   assert.match(await p.locator('#target-dist').innerText(),/回家/)
   mx=width/2;my=height/2
   await p.mouse.click(mx,my);await p.waitForSelector('body.locked')
   await delay(780)
   mark('原路走回旧桥')
   for(const i of [8,7,6,5,4,3,2,1])await go(north[i],i>=5?-.04:.092,true,i>=6?'d':'w')
   await go(upper[0],-.144,true)
 }
 mark('回到阶梯前')
 const q=await point('望家')
 await press('f');await delay(1890)
 // From the first waypoint a straight path leads directly to the centre
 // of the stairs. There is no door shortcut or relocation on the way home.
 const ux=q.e+Math.sin(q.door)*(q.z+q.end+1.18)-Math.cos(q.door)*(q.x+1.484)
 const uz=q.n+Math.cos(q.door)*(q.z+q.end+1.18)+Math.sin(q.door)*(q.x+1.484)
 await go([ux,uz],.122,true)
 if(track==='trek'){
   await p.waitForSelector('#ice-target',{state:'hidden',timeout:1500})
   await delay(690)
   await toggle(p)
 }
 await look(q.door+Math.PI,.063)
 }
 }
 mark('沿原梯回屋')
 await p.keyboard.down('w')
 try{await p.waitForSelector('body.cabin.ashore', {timeout:11500})}
 finally{await p.keyboard.up('w')}
 await p.mouse.click(mx,my,{button:'right'})
 await delay(1780)
 // K selects a window on the current flight. T would return to the
 // starting view, losing both the altitude and the position of the house.
 const windowAt=async(seat,moored)=>{
   for(let i=0;i<3;i++){
     await press('k');await delay(165)
     if(await p.locator('body').getAttribute('data-ice-seat')===seat)break
   }
   await delay(690)
   const frame=await p.evaluate(()=>{
     const {active,berth,external,hike,x,z,alt,yaw}=home.voyage.f
     return {active,moored:!!berth,inCabin:!external&&!hike,e:18-x,n:-44+z,alt:25+alt,yaw,
       seat:document.body.dataset.iceSeat,sky:document.querySelector('#change-sky [data-sky-name]').textContent}
   })
   assert(frame.active&&frame.inCabin&&frame.moored===moored&&frame.seat===seat)
   if(village||track==='coast')assert(Math.hypot(frame.e-2099,frame.n+44)<(moored?.01:250))
   if(ring)assert(Math.hypot(frame.e-ringLanding.e,frame.n-ringLanding.n)<(moored?.01:250))
   windows.push(frame)
   return frame
 }
 if(village||ring){
   mark(ring?'马场落地后的飘窗':'小镇落地后的飘窗')
   await windowAt('bay',true);await delay(2220)
   mark('从灯下望向极光')
   await sky('极光');await delay(1420)
   const window=await windowAt('lamp',true)
   assert.equal(window.sky,'极光')
   await delay(4110)
 }
 mark('原地起飞')
 await press('v');await delay(950);await press('h')
 await p.waitForFunction(()=>!document.body.classList.contains('mooring'))
 await p.keyboard.down('w');await p.keyboard.down('a')
 // Aim the cabin's reading lamp window across the bay from the infield.
 if(ring)await p.keyboard.down('Space')
 await delay(ring?650:1250)
 if(ring)await p.keyboard.up('Space')
 await p.keyboard.up('a');await delay(2180);await p.keyboard.up('w')
 await toggle(p);await delay(690)
 mark('回到窗边');await press('v');await delay(615)
 if(!village&&!ring)await sky('极光')
 const frame=await windowAt(village?'bay':'lamp',false)
 if(ring){
   const summit=Math.atan2(frame.e-238,1452-frame.n)
   assert(Math.abs(summit-frame.yaw+Math.atan(1.03/6.17))<.255)
   assert(frame.alt>windows[0].alt+14)
 }
 assert.equal(frame.sky,'极光')
 await toggle(p);await delay(6400);await toggle(p)
}
module.exports=ramble
