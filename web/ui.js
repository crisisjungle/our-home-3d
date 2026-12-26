const path={
 lights:'M9 18H15M10 21H14M9 15C9 13 5 12 5 8.7a7 7 0 0 1 14 0c0 3.3-4 4.3-4 6.3Z',
 settings:'M10 3L10.6 2H13.4L14 4L16 5L18 4L20 6L19 8L20 10L22 11V13L20 14L19 16L20 18L18 20L16 19L14 20L13.4 22H10.6L10 20L8 19L6 20L4 18L5 16L4 14L2 13V11L4 10L5 8L4 6L6 4L8 5L10 4Z M8.5 12A3.5 3.5 0 1 1 15.5 12A3.5 3.5 0 1 1 8.5 12',
 trash:'M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17',
 star:'M12 2 15 8.5 22 9.5 17 14.5 18.2 21.6 12 18.2 5.8 21.6 7 14.5 2 9.5 9 8.5Z',
 home:'M3 10 12 3 21 10V20H15V14H9V20H3Z M7 4V7',
 nav:'M9 20 3 17V4L9 7 15 4 21 7V20L15 17Z M9 7V20 M15 4V17',
 down:'M6 9 12 15 18 9',
 first:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15M9 12a3 3 0 1 1 6 0a3 3 0 1 1-6 0',
 third:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15M9 10a3 3 0 1 1 6 0a3 3 0 0 1-6 0M7 18C7 12 17 12 17 18',
 face:'M19 11V15C19 23 5 23 5 15V9C5 5 8 3 12 3M5 11C8 11 10 9 11 7L14 10M9 13V14M15 13V14M10 17Q12 18 14 17M18 2Q18 6 22 6Q18 6 18 10Q18 6 14 6Q18 6 18 2Z',
 invite:'M3 20C3 12 15 12 15 20M5 8a4 4 0 1 1 8 0a4 4 0 1 1-8 0M19 8V14M16 11H22',
 reset:'M4 5V11H10M4 11A8 8 0 1 1 6 18',
 box:'M12 2 21 7 21 17 12 22 3 17 3 7ZM3 7 12 12 21 7M12 12V22M7 4.8 16 9.8',
 help:'M3 12a9 9 0 1 1 18 0a9 9 0 1 1-18 0M9 9C9 5 16 5 15 9S12 11 12 14M12 17V17.2',
 mute:'M3 9H7L12 4V20L7 15H3ZM16 10 21 15M16 15 21 10',
 sound:'M3 9H7L12 4V20L7 15H3ZM15 9Q18 12 15 15M18 5Q24 12 18 19'
}
export const $=id=>document.getElementById(id)
export const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path[k]+'"/></svg>'
export const labels=(id,ic,label)=>$(id).innerHTML=icon(ic)+'<span class="caption">'+label+'</span>'
$('logo').innerHTML=$('boot').querySelector('span').innerHTML=icon('home')
for(const key of ['help','reset','sound','settings','lights'])$(key).innerHTML=icon(key)
$('things').innerHTML=icon('box')
labels('dress','face','捏脸')
labels('invite','invite','邀请朋友')
const modal=$('modal'),section=modal.querySelector('section')
export function dialog(title,html){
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
 const s=dialog('去哪里？','<div class="grid"></div>')
 rooms.forEach(([name],i)=>{
    const btn=document.createElement('button');btn.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b>'+name
    btn.onclick=()=>{close();go(i)};s.firstChild.append(btn)
 })
}
export function showList(objects,find,reset){
 const s=dialog('家里的物件','<input id="search" placeholder="搜索房间或物品，比如小黄鸭" autocomplete="off"><div id="found"></div>')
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
export function invitation(url,count,name,rename){
 dialog('邀请朋友来家里','<label>我的昵称<input id="nickname" maxlength="14"></label>'+(url?
 '<p>房间里有 '+count+' 人。把这个临时链接发给同一局域网里的朋友，打开就能一起玩。</p><input id="link" readonly><button class="main" id="copy">复制邀请链接</button><p>链接持有人可以看到家里和角色形象，也能移动物品。仅分享给信任的人。关掉房主的终端窗口即可结束。</p>':
 '<h3>当前为单人模式</h3><p>双击同一文件夹里的 <strong>联机启动.command</strong>，在自动打开的新窗口中点「邀请朋友」复制链接。</p><p>朋友需要连在同一个 Wi-Fi。每次开房从初始布置开始，不会带入单人进度。</p>'))
 $('nickname').value=name;$('nickname').oninput=()=>rename($('nickname').value.trim()||'朋友')
 if(!url)return
 $('link').value=url
 $('copy').onclick=async()=>{
    $('link').select()
    try{await navigator.clipboard.writeText(url);$('copy').textContent='链接已复制'}catch{$('copy').textContent=document.execCommand('copy')?'链接已复制':'长按链接或按 ⌘C 复制'}
 }
}
export function help(quality){
 dialog('在家怎么玩','<h3>走走看看</h3><p>移动鼠标转头，点右下角齿轮调灵敏度。L 锁定或释放鼠标，按住 Alt 或单击选中后暂停转头，Esc 取消选择，手机拖动画面，WASD 或方向键行走，按住 Shift 快跑。空手按 C 蹲下看低柜，再按 C 或走动站起。手机用左下摇杆。V 切换人称，M 选房间，B 找物件，选柜内用品时会打开相应的柜门。N 切换昼夜。滚轮调节远近。</p><h3>动手试试</h3><p>双击门板开关门，抽屉也一样。单击物品选中，双击或按 E 使用。点「删除」可移走独立物件，齿轮设置中能连续点选删除，也能逐件恢复。选「细看」可旋转查看模型。准星对准物件按空格拿起，再对准空位按空格放下。绿色圈是落点，橙色圈表示需要靠近或换个位置。洗衣机开门后，空格可放入手中衣物或取出一件。拿着衣服对准阳台晾衣架按空格就能挂好。F 也可以拿放。点击地面或桌面再选「摆在这里」可精准放置。Q 旋转，滚轮调节手臂距离，右键抛出。按 R 让选中物归位，Esc 取消选择或起身。</p><h3>整理和收纳</h3><p>选中床铺叠被，或打开阳台衣柜叠衣、试穿。点衣筐或飘窗提篮选「翻找」，可以拿出单件，对准原来的筐按空格放回。拿着收纳匣选柜门可放进柜子。浴室镜门可以打开，里面能拿洗漱用品。去生活阳台开洗衣机门，拿衣服放入，关门开始洗衣，26 秒后开门取出。单击灯具开关灯，右下角的灯泡可分房间或全屋开关。拿起客厅小圆茶几上的电视遥控器，点「打开星星灯」，看看窗帘上的星星。</p><h3>今天吃什么</h3><p>去冰箱开门，选中食材并拿起。对准开着的冰箱按空格，可以把食材放回原位。鸡蛋可以单拿，也能连托一起搬。到厨房点炒锅或汤锅，选择下锅、点火，熟后装盘。双击冰箱上方的微波炉门开关，空格取放早餐小碟或盛好饭菜的碗盘，关门后选「开始加热」。加热约 10 秒。手机可以模拟点餐，约 5 秒后去玄关取餐。还可以去飘窗种香草、用扫把打扫、去卧室阳台听黑胶。</p><p>场景采用估算尺寸。单机刷新会保留设置和删除记录，其余布置重置。联机期间的变化由房主电脑临时保留。照片捏脸在浏览器内运行。</p><button id="quality" class="main">切换画质</button>')
 $('quality').onclick=()=>{$('quality').textContent=quality()?'精细光影已打开':'已切换到流畅画质'}
}
