// 将同一版离线网页用于 GitHub Pages。网页分享按钮只复制公开的单人入口。
const fs = require('node:fs')
const path = require('node:path')
const dir = process.argv[2]
const url = new URL(process.argv[3])
if (!dir || url.protocol !== 'https:') throw new Error('需要站点目录和 HTTPS 地址')
const file = path.join(dir, 'index.html')
const source = fs.readFileSync(file, 'utf8')
if (!source.includes('id="model"') || !source.includes('id="invite"')) throw new Error('请使用打包好的网页')
const meta = `<meta name="description" content="走进我们的 3D 小家，去卧室找小黄鸭，或在窗边听一张黑胶。">
<meta property="og:title" content="我们的家">
<meta property="og:description" content="进来坐坐，听一张黑胶，看看窗外。">
<meta property="og:image" content="${new URL('living-room.png',url).href}">
<meta property="og:url" content="${url.href}">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer"> `
const share = `<script>
(() => {
  const btn = document.getElementById('invite')
  const setCaption = () => {
    const t = btn.querySelector('.caption')
    if (t && t.textContent !== '分享') t.textContent = '分享'
    btn.title = '分享单人试玩链接'
    btn.setAttribute('aria-label',btn.title)
  }
  new MutationObserver(setCaption).observe(btn,{childList:true,subtree:true})
  setCaption()
  btn.addEventListener('click',async e=>{
    e.stopImmediatePropagation()
    const url = new URL('.',location.href).href
    if(navigator.share) {
      try { await navigator.share({title:'我们的家',url}); return }
      catch(err){ if (err.name === 'AbortError') return }
    }
    try {
      await navigator.clipboard.writeText(url)
      const t=btn.querySelector('.caption')
      if(t){
        const n=document.getElementById('note')
        n.textContent='已复制单人试玩链接';n.hidden=false
        setTimeout(()=>n.hidden=true,2800)
      }
    } catch { prompt('复制单人试玩链接',url) }
  },true)
})()
</script>`
fs.writeFileSync(file,source.replace('</head>',()=>meta+'</head>').replace('</body>',()=>share+'</body>'))
