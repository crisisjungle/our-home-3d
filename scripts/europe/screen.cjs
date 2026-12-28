// node scripts/europe/screen.cjs <directory with MP4 and credits> [city.html] [destination.html]
const {cuts,duration,segments}=require('./itinerary.cjs')
const photos=require('./pairs.cjs')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const target=path.resolve(process.argv[2]||'.')
const scene=path.resolve(process.argv[3]||'教堂之城·飞屋旅行.html')
const html=path.resolve(process.argv[4]||path.join(target,'教堂之城·从红瓦到花窗.html'))
const movie=path.join(target,'教堂之城·从红瓦到花窗.mp4')
for(const f of [movie,scene,path.join(target,'教堂之城·影像来源.txt')])fs.accessSync(f)
function link(file){
  return path.dirname(file)===path.dirname(html)?encodeURIComponent(path.basename(file)):pathToFileURL(file).href
}
function thumb(t,w){
  const data=execFileSync('ffmpeg',['-loglevel','error','-ss',String(t),'-i',movie,
    '-frames:v','1','-vf','scale='+w+':-2:flags=area','-q:v','3','-f','mjpeg','-'],{maxBuffer:2<<20})
  if(data.length<1500)throw Error('Missing frame '+t)
  return 'data:image/jpeg;base64,'+data.toString('base64')
}
const shots=cuts.map(c=>{
  const q=photos.find(a=>a.id===c.id&&a.index===c.view&&!!a.indoor===!!c.inside)
  return {startFrame:Math.round(c.start*24),id:c.id,view:c.view,inside:c.inside,sky:c.sky,
          photo:q&&q.key,subject:q&&q.title}
})
const data={movie:link(movie),credits:link(path.join(target,'教堂之城·影像来源.txt')),
   city:link(scene),shots,frames:duration*24,
   chapters:segments.map(([seconds,name],i)=>({
     seconds,name,picture:thumb([18,25.36,58,94,108,134,165,201,222,239,261,286,312,329,347,378][i],176)
   }))}
const src=fs.readFileSync(path.join(__dirname,'screen.html'),'utf8')
fs.writeFileSync(html,src.replace('@@POSTER@@',thumb(18.5,1536))
    .replace('@@DATA@@',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
console.log(path.basename(html),data.shots.length,'takes,',data.shots.filter(c=>c.photo).length,'same-stop references')
