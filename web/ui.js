import {glyph as icon,wings} from './hud.js'
export {icon}
export const $=id=>document.getElementById(id)
export function labels(id,ic,label){
 const button=$(id)
 button.innerHTML=icon(ic)+'<span class="caption">'+label+'</span>'
 button.ariaLabel=label
}
$('logo').innerHTML=$('boot').querySelector('span').innerHTML=wings
$('close').innerHTML=icon('close')
$('sound').innerHTML=icon('sound')
$('home-menu').innerHTML=icon('settings')
labels('codes','code','代码世界')
labels('lights','lights','灯光与昼夜')
labels('settings','settings','操作与物件设置')
labels('reset','reset','还原布置')
labels('help','help','操作与画质')
$('things').innerHTML=icon('box')
labels('dress','face','形象与捏脸')
labels('invite','invite','邀请朋友')
for(const [id,ic,txt] of [['worlds','sky','窗外'],['voyage','flight','飞屋'],['drill','pulse','地震演练'],['market','shop','商城'],['recycle','bin','回收站']])labels(id,ic,txt)
const modal=$('modal'),section=modal.querySelector('section')
$('home-menu').onclick=()=>dialog('更多操作','',true)
export function dialog(title,html,menu=false){
 $('dock').hidden=!menu
 if(document.pointerLockElement)document.exitPointerLock()
 modal.querySelector('h2').textContent=title;section.innerHTML=html
 if(!modal.open)modal.showModal();modal.scrollTop=0
 return section
}
export const close=()=>modal.close()
$('close').onclick=close
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}})
let to
export function toast(t){
 $('note').textContent=t;$('note').hidden=false;clearTimeout(to);to=setTimeout(()=>$('note').hidden=true,3100)
}
export const rooms=[
 ['客厅',2.17,.781,4.252,2.41,.999],
 ['工作区',2.191,.618,.511,2.184,1.113],
 ['卧室',2.429,-.367,4.155,-2.08,.982],
 ['休闲阳台',3.422,-3.244,3.623,-4.624,.936],
 ['厨房',1.264,-.826,.39,-2.495,1.05],
 ['生活阳台',1.369,-3.93,.65,-4.8,.977],
 ['玄关',1.538,3.435,1.12,5.635,1.116],
 ['卫生间',2.289,4.537,3.911,4.903,1.19],
 ['冰箱',1.847,.245,.483,.313,1.031],
 ['唱片角',3.554,-3.565,4.477,-3.795,.609],
 ['阳台衣柜',4.02,-3.527,2.42,-4.117,1.321],
 ['洗衣机',1.485,-4.254,.687,-4.46,.535]
]
export function showRooms(go){
 const s=dialog('前往房间','<div class="grid"></div>')
 rooms.forEach(([name],i)=>{
    const btn=document.createElement('button');btn.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b>'+name
    if(name===$('place').textContent.trim())btn.setAttribute('aria-current','location')
    btn.onclick=()=>{close();go(i)};s.firstChild.append(btn)
 })
}
export function showList(objects,find,reset){
 const s=dialog('家里的物件','<input id="search" aria-label="搜索房间或物品" placeholder="搜索房间或物品，比如小黄鸭" autocomplete="off"><div id="found"></div>')
 const input=$('search')
 const aliases={'飘窗 · 星星吊饰':'星星灯 窗帘灯','电视遥控器':'星星灯遥控器 茶几','奶白色小圆坐垫':'白色坐垫 小圆垫'}
 function search(){
   const found=objects.filter(o=>o.visible&&o.position.y>-.15&&(!['decor','outside','wall','floor'].includes(o.userData.role)||/移门|纱门|玻璃门|灯|开关|入户门|晾衣横杆/.test(o.name))&&(o.name+o.userData.zone+(aliases[o.name]||'')).includes(input.value.trim()))
   $('found').replaceChildren()
   for(const o of found){
      const line=document.createElement('div');line.className='line'
      const b=document.createElement('button');b.textContent=o.name;b.title='定位 · '+o.userData.zone
      b.onclick=()=>{close();find(o)};b.style.whiteSpace='normal';b.style.textAlign='left';line.append(b)
      if(o.userData.kg){
        const r=document.createElement('button');r.textContent='归位';r.onclick=()=>{reset(o);close()};line.append(r)
      }
      $('found').append(line)
   }
   if(!found.length)$('found').textContent='没有找到匹配的物件'
 }
 search();input.oninput=search;input.focus()
}
export function invitation(url,count,name,rename,room){
 const title=url||!room?'邀请朋友来家里':room.online?'本机房间':'房间连接'
 dialog(title,'<label>我的昵称<input id="nickname" maxlength="14"></label>'+(url?
 '<p>房间里有 '+count+' 人。把这个临时链接发给同一局域网里的朋友，打开就能一起玩。</p><input id="link" readonly><button class="main" id="copy">复制邀请链接</button><p>链接持有人可以看到家里和角色形象，也能移动物品。仅分享给信任的人。关掉房主的终端窗口即可结束。</p>':
 room?'<p id="room-status"></p>':
 '<h3>当前为单人模式</h3><p>双击同一文件夹里的 <strong>联机启动.command</strong>，在自动打开的新窗口中点「邀请朋友」复制链接。</p><p>朋友需要连在同一个 Wi-Fi。每次开房从初始布置开始，不会带入单人进度。</p>'))
 if(room&&!url)$('room-status').textContent=room.online?'房间里有 '+count+' 人。当前仅限本机连接，暂无局域网邀请链接。':room.message
 $('nickname').value=name;$('nickname').oninput=()=>rename($('nickname').value.trim()||'朋友')
 if(!url)return
 $('link').value=url
 $('copy').onclick=async()=>{
    $('link').select()
    try{await navigator.clipboard.writeText(url);$('copy').textContent='链接已复制'}catch{$('copy').textContent=document.execCommand('copy')?'链接已复制':'长按链接或按 ⌘C 复制'}
 }
}
export function help(quality){
 dialog('在家怎么玩','<h3>走走看看</h3><p>单击画面进入鼠标视角，移动鼠标转头。按 Esc 释放鼠标，再点菜单或更多动作。WASD 移动，Shift 快跑，转椅自动跟随视角。手机拖动转头，左下摇杆行走。</p><p>按 L 锁定或释放鼠标。自由视角下单击选中，双击开关门和抽屉，空格按一次拿起、再按一次放下。更多菜单里可调灯光、鼠标速度和恢复删除的物件。C 蹲下，N 切换昼夜。</p><h3>动手试试</h3><p>锁定鼠标后，准星对准物件，按住空格拿起，松开落下。拿着时按住左键蓄力，松开左键投掷。F 切换拿放，Q 旋转，滚轮调距离，E 执行首项操作。R 单件归位。手机点物品，再点动作。对准纸篓扔进去，X 查回收站，Z 撤回最近一次丢弃。</p><h3>整理与收纳</h3><p>点衣筐翻找衣服，拿着衣物对准洗衣机、晾衣架或原来的筐，按空格放入。绿色圈表示可放置，橙色圈表示需要挪动。</p><h3>窗外与布置</h3><p>G 选街区或风景，T 进入飞屋，J 打开地震演练，P 进入商城和拍照录入。M 换房间，B 找物件，V 换人称。商城、回收和地震为单机体验。普通摆设刷新后恢复，商城物品与回收记录保存在此浏览器。</p><button id="quality" class="main">切换画质</button>')
 $('quality').onclick=()=>{$('quality').textContent=quality()?'精细光影已打开':'已切换到流畅画质'}
}
