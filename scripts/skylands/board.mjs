// Produce a separate, printable shot list using frames from the actual cut.
// The image, time range and play link share the same take and edit clock.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {film,fps,frames} from './route.js'

const [source,dest]=process.argv.slice(2)
if(!source||!dest)throw Error('node scripts/skylands/board.mjs MOVIE.mp4 BOARD.html')
const file=path.resolve(source)
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_chapters','-of','json',file]))
const video=info.streams.find(s=>s.codec_type==='video')
if(+video.nb_frames!==frames||info.streams.length!==2||info.chapters.length)throw Error('Select the complete textless cut')
const pad=n=>String(n).padStart(2,'0')
const clock=n=>pad(Math.floor(n/60))+':'+pad(Math.floor(n%60))+(n%1?'.5':'')
const notes=[
 [1.43,'门廊的灯','从门环和暖灯缓缓退开，花箱和窗台进入画面。'],
 [1.77,'放飞','镜头从山墙仰起，气球越过屋脊，绳束在烟囱上方绷直。'],
 [3.65,'飞上云端','退到云外，第一次看清整团气球和下方的小屋。'],
 [1.55,'擦过云沿','跟到屋侧，云絮漫过台阶，在屋后翻卷。'],
 [.52,'窗边的晨光','从躺椅旁向窗前推近。纸灯留在前景，窗外的云由粉转白。'],
 [2.04,'高空','在蓝天和云海之间绕向屋前，让近处的云擦过镜头。'],
 [2.53,'落向倒影','从云中切到海上，屋底和倒影一点点靠近。'],
 [1.56,'轻点海面','贴水慢速环绕。屋子继续往前滑，水珠掠过花窗。'],
 [1.38,'侧面追拍','镜头放低，屋身微倾，泡沫留在更远的海面上。'],
 [.63,'离水','俯看分开的两道白浪，再拉远看气球把屋子提起来。'],
 [2.66,'峡谷入口','瀑布和风塔分列两侧。跟着气球飞进红色岩壁之间。'],
 [1.48,'转弯','跟着屋身倾斜。近处石壁快速掠过，远山缓缓转动。'],
 [1.34,'窗外的风塔','回到窗前。风叶从窗格间划过，远处的瀑布慢慢显露。'],
 [1.86,'风铃响了','从屋外回望风塔，铃声和旋转的风叶一起退向身后。'],
 [4.17,'彩虹','镜头由俯视转为仰视，彩虹从气球后方露出，横跨整个峡谷。'],
 [2.94,'沿瀑爬升','镜头随飞屋向上，水帘迎面落下，飞沫擦过红旗。'],
 [3.21,'越过瀑口','镜头从门廊绕向屋后。飞屋缓缓升高，白浪退到脚下。'],
 [1.66,'回望落差','从气球上方回望，脚下的河流在崖边折成悬瀑。'],
 [2.33,'夕照','沿着岩台继续上升，暖光重新落到屋顶和气球上。'],
 [2.92,'落在花间','四只支脚稳稳落地。气球离开烟囱，门廊的灯亮着。'],
 [3.38,'悬崖上的家','拉远看崖边的小屋和对岸的瀑布。最后一颗红气球还在上升。']
]
if(notes.length!==film.length)throw Error('One card per take')
const divide=film.findIndex(t=>t.canyon)
const panels=film.map((t,i)=>{
  const start=t.first/fps,[sample,name,line]=notes[i]
  if(sample<=0||sample>=t.duration)throw Error(t.id)
  const jpeg=execFileSync('ffmpeg',['-v','error','-ss',String(start+sample),'-i',file,'-frames:v','1',
    '-vf','scale=832:468:flags=lanczos','-q:v','2','-c:v','mjpeg','-f','image2pipe','pipe:1'])
  if(!jpeg.length)throw Error('No preview at '+start)
  return `<article>
    <button data-start="${start}" aria-label="从 ${clock(start)} 播放 · ${name}">
    <img width="832" height="468" alt="${name}" src="data:image/jpeg;base64,${jpeg.toString('base64')}"></button>
    <h3><span>${pad(i+1)}</span>${name}<time>${clock(start)} – ${clock(start+t.duration)}</time></h3>
    <p>${line}</p>
  </article>`
})
const chapters=[
  ['云海群岛','从家门口的一盏灯，到海面上的两道白浪。','00:00 – 00:40'],
  ['风铃峡谷','穿过虹光和瀑布，在崖顶留下一盏灯。','00:40 – 01:30']
]
const sections=chapters.map(([name,hint,duration],i)=>`<section>
  <header><b>栖风号　／　飞行分镜</b><div>${i?'下':'上'}篇　·　${duration}</div></header>
  <div class="line"><h2>${name}</h2><div><p>${hint}</p><small>点画面，从这一镜开始播放</small></div></div>
  <main>${panels.slice(i?divide:0,i?film.length:divide).join('')}</main>
</section>`).join('')
const relative=path.relative(path.dirname(path.resolve(dest)),file).split(path.sep).map(encodeURIComponent).join('/')
const html=`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>栖风号 · 飞行分镜</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#faf6ec;color:#352821;font:16px/1.65 "PingFang SC",system-ui,sans-serif}
section{max-width:1350px;margin:auto;padding:42px 4.5% 24px;--ink:#944938}
section+section{--ink:#216279;padding-bottom:68px}
header,.line,h3{display:flex;align-items:baseline;gap:12px}
header{justify-content:space-between;border-bottom:1px solid var(--ink);font-size:13px;padding-bottom:12px;color:var(--ink);letter-spacing:1px}
h2,h3{font-family:"Songti SC","Noto Serif CJK SC",serif;margin:0}
.line{padding:24px 0 26px;justify-content:space-between;align-items:center}
.line>div{text-align:right;color:#65564f}
h2{font-size:clamp(36px,5vw,64px);line-height:1.2;letter-spacing:.08em}
small{font-size:12px;color:var(--ink)}
main{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:30px 22px}
@media screen and (min-width:1001px){
article{grid-column:span 2}
article:nth-child(-n+2),section:first-child article:nth-last-child(-n+2){grid-column:span 3}}
article{min-width:0;break-inside:avoid}
button{display:block;padding:0;background:none;border:0;cursor:pointer;color:inherit}
article button{width:100%;background:#291e1a;position:relative}
article button::after{content:"▶";display:grid;place-items:center;width:36px;height:36px;padding-left:2px;border-radius:50%;background:#261a13a8;color:#fff;position:absolute;left:12px;bottom:12px;opacity:0;transition:opacity .15s}
article button:is(:hover,:focus-visible)::after{opacity:1}
button:focus-visible{outline:3px solid var(--ink);outline-offset:4px}
article button:hover img{opacity:.89}
img{display:block;width:100%;height:auto;aspect-ratio:16/9}
h3{line-height:1.3;margin:12px 0 4px;font-size:clamp(15px,1.54vw,20px);gap:8px}
h3 span,time,header div{font-variant-numeric:tabular-nums}
h3 span,time{font-family:ui-monospace,monospace;color:var(--ink);font-size:clamp(10px,.95vw,12px)}
time{margin-left:auto;color:#726459;white-space:nowrap;font-weight:400}
p{margin:0;font-size:14px;color:#66564b}
dialog{padding:0;border:0;background:transparent;width:min(94vw,150vh);overflow:visible}
dialog::backdrop{background:#100e0deb}
dialog button{margin:0 0 12px auto;color:white;font-size:16px}
video{display:block;width:100%;aspect-ratio:16/9;background:#000}
dialog a{color:#fff}
@media(max-width:1000px){main{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:650px){section{padding-top:24px}main{grid-template-columns:1fr;gap:24px}.line{display:block;padding:19px 0}.line>div{text-align:left;margin-top:10px}header{font-size:11px;letter-spacing:0}}
@page{size:A4 portrait;margin:13mm}
@media print{
body{background:white}section,section+section{padding:0;break-after:page}section:nth-child(2){break-after:auto}
header{font-size:9pt;padding-bottom:6pt}.line{display:flex;padding:13pt 0 17pt}.line>div{text-align:right}
main{grid-template-columns:repeat(3,minmax(0,1fr));gap:11pt 9pt}small,dialog{display:none!important}
h2{font-size:29pt}h3{font-size:10pt;margin-top:6pt;gap:4px}h3 span,time{font-size:6.6pt}p{font-size:8pt}}
</style>
<body>${sections}
<dialog aria-label="栖风号"><button>关闭　×</button>
<video controls playsinline preload="none" src="${relative}"></video>
<a href="${relative}" hidden>打开本地影片</a></dialog>
<script>
const player=document.querySelector('video'),screening=document.querySelector('dialog')
document.querySelectorAll('[data-start]').forEach(button=>button.onclick=()=>{
  screening.showModal()
  const jump=()=>{player.currentTime=+button.dataset.start}
  if(player.readyState>=1)jump()
  else player.onloadedmetadata=jump
  player.play().catch(()=>{if(player.error)screening.querySelector('a').hidden=false})
})
screening.querySelector('button').onclick=()=>screening.close()
screening.onclose=()=>{player.pause();player.onloadedmetadata=null}
screening.onclick=e=>{if(e.target===screening)screening.close()}
</script></body></html>`
fs.mkdirSync(path.dirname(path.resolve(dest)),{recursive:true})
fs.writeFileSync(dest,html)
console.log(dest,panels.length,'shots')
