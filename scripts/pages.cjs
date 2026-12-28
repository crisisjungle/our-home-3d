// 将同一版离线网页用于 GitHub Pages。网页分享按钮只复制公开的单人入口。
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const dir = process.argv[2]
const url = new URL(process.argv[3])
if (!dir || url.protocol !== 'https:') throw new Error('需要站点目录和 HTTPS 地址')
const file = path.join(dir, 'index.html')
let source = fs.readFileSync(file, 'utf8')
if (!source.includes('id="model"') || !source.includes('id="invite"')) throw new Error('请使用打包好的网页')
if (source.includes('id="localView"') && !source.includes('id="localView" type="application/json">null</script>')) throw new Error('请改用不含私人街区的公开版网页')
// 只拆主场景的贴图。飞屋入水时会将 ocean-app 原样复制到 blob 页面，
// 相对路径在该页面中无法解析。旧版没有分开的主场景，保留原打包方式。
const start = source.indexOf('<script>if(!oceanEntry)')
if (start !== -1) {
  fs.mkdirSync(path.join(dir,'textures'), {recursive:true})
  source = source.slice(0,start) + source.slice(start).replace(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g, (src, encoded) => {
    const data = Buffer.from(encoded,'base64')
    if (data.toString('ascii',0,4) !== 'RIFF' || data.toString('ascii',8,12) !== 'WEBP') throw new Error('场景贴图损坏')
    const name = createHash('sha256').update(data).digest('hex').slice(0,20) + '.webp'
    fs.writeFileSync(path.join(dir,'textures',name),data)
    return './textures/' + name
  })
}
const meta = `<meta name="description" content="走进我们的 3D 小家，去卧室找小黄鸭，或在窗边听一张黑胶。">
<meta property="og:title" content="我们的家">
<meta property="og:description" content="进来坐坐，听一张黑胶，看看窗外。">
<meta property="og:image" content="${new URL('living-room.png',url).href}">
<meta property="og:url" content="${url.href}">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer">
`
const share = `<script>
(() => {
  const video = document.createElement('button')
  video.title = '观看实拍视频'
  video.setAttribute('aria-label', video.title)
  video.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="M16 10 22 6V18L16 14Z"/></svg><span class="caption">实拍</span>'
  video.addEventListener('click', () => window.open('./video/', '_blank', 'noopener,noreferrer'))
  document.getElementById('dock').prepend(video)
  const btn = document.getElementById('invite')
  const setCaption = () => {
    const t = btn.querySelector('.caption')
    if (t && t.textContent !== '分享') t.textContent = '分享'
    btn.title = '分享单人试玩链接'
    btn.setAttribute('aria-label', '分享单人试玩链接')
    btn.setAttribute('aria-label',btn.title)
  }
  new MutationObserver(setCaption).observe(btn,{childList:true,subtree:true})
  setCaption()
  btn.addEventListener('click',async e=>{
    e.stopImmediatePropagation()
    btn.closest('dialog')?.close()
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
// The flight bundle contains its own HTML string for the underwater view.
// Only insert the menu script at the end of the outer document.
const head=source.indexOf('</head>'),body=source.lastIndexOf('</body>')
if(head<0||body<=head)throw new Error('未找到完整的主页结构')
fs.writeFileSync(file,source.slice(0,head)+meta+source.slice(head,body)+share+source.slice(body))
