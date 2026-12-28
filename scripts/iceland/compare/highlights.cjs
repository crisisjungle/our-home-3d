/* Local review edit. All moving shots come from existing gameplay or
 * synchronized comparisons. The graphics layer adds labels to the captures.
 * Run after aerial.cjs and the recordings listed in reconstruction/README.md. */
const fs=require('node:fs')
const {resolve,join}=require('node:path')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const K=resolve(process.env.CAPTURE_ROOT||'/tmp/ai-runs/home/kirk-real')
const local=s=>resolve(K,s)
const output=local('watch/videos/Kirkjufell.mp4')
const summit='cockpit/smooth/summit.mp4',pasture='cockpit/smooth/pasture.mp4'
const title='冰岛   /   教会山'
const route='实机录屏    /    双瀑越峰'
const panel=(lens,key)=>['refs/native/'+key+'.jpg','base/fullframe/'+lens+'.jpg','release/fullframe/'+lens+'.jpg']
const house=id=>['legacy','release'].map(f=>f+'/porch/facade'+id+'.jpg')
const shots=[
  {d:5,v:summit,s:5,head:title,name:'从家里飞向教会山',sub:'游戏实录   ·   西部峡湾与两级瀑布'},
  {d:8,v:'watch/videos/D.mp4',s:1.5,quad:true},
  {d:4,photos:panel('wc98full',98),name:'从南岸看山脊',head:'KIRKJUFELL',sub:'实拍   Mustang Joe   /   CC0      ·      三张图采用同一中心裁切'},
  {d:6,v:summit,s:65,head:route,name:'沿南坡越过峰顶'},
  {d:6,v:'cockpit/final/flight.mp4',s:7,head:'实机录屏    /    自由驾驶',name:'沿水岸转向牧场'},
  {d:5,v:pasture,s:40,head:'实机录屏    /    牧场低飞',name:'顺着车道靠近红屋'},
  {d:5,v:pasture,s:46,head:'实机录屏    /    屋内视角',name:'从阳台看木屋和草场'},
  {d:4,photos:house('02'),name:'红屋的门廊',head:'HÁLSABÓL',sub:'游戏同机位对照    /    屋檐、木柱与露台按经营方相册和航拍估算'},
  {d:4,photos:house('15'),name:'碎石院里的滑梯',head:'HÁLSABÓL',sub:'游戏同机位对照    /    矮石边、平衡桥和秋千按照片复原，活动物件位置有推断'},
  {d:6,v:summit,s:22,head:route,name:'逆流靠近上下两道瀑布'},
  {d:4,photos:panel('wall84full',84),name:'下潭与分水岩',head:'KIRKJUFELLSFOSS',sub:'实拍   Joe deSousa   /   CC0      ·      实拍水丝受快门速度影响，游戏截取流动中的一帧'},
  {d:9.6,v:'qa/下瀑南支·常水与丰水.mp4',s:0,lower:'qa/南岸·沿水复飞.mp4'},
  {d:6,v:summit,s:143.9,head:'实机录屏    /    极光夜',name:'沿海湾飞回双瀑'},
  {d:7.4,v:'cockpit/final/aurora.mp4',s:166.7,head:'实机录屏    /    沿岸环游',name:'回到家里的阳台',end:true}
]
const ff=args=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y','-xerror',...args],{stdio:'inherit'})
const data=f=>'data:image/jpeg;base64,'+fs.readFileSync(local(f)).toString('base64')
async function graphic(p,shot,path){
 const png=await p.evaluate(async({name,head,sub,images})=>{
   const canvas=document.createElement('canvas')
   canvas.width=1920;canvas.height=1080
   const c=canvas.getContext('2d'),milk='#faf9ef',green='#d1eca4',muted='#bcc9c3'
   c.textBaseline='middle'
   function put(s,x,y,size,color=milk,weight=500){
     c.font=weight+' '+size+'px "PingFang SC","Helvetica Neue",sans-serif'
     c.fillStyle=color
     c.fillText(s,x,y)
   }
   if(images){
     c.fillStyle='#101817';c.fillRect(0,0,1920,1080)
     put(head,52,57,24,green,600)
     put(name,50,118,52,milk,600)
     const labels=images.length===2?['原版','新版']:['实拍','原版','新版']
     const width=images.length===2?900:592, height=710
     for(let k=0;k<images.length;k++){
       const img=new Image()
       img.src=images[k];await img.decode()
       const x=52+k*(width+(images.length===2?16:20)),y=242
       const scale=Math.max(width/img.width,height/img.height)
       const w=width/scale,h=height/scale
       c.drawImage(img,(img.width-w)*.5,(img.height-h)*.5,w,h,x,y,width,height)
       const color=labels[k]==='新版'?green:labels[k]==='实拍'?'#f6d694':'#c6dcea'
       c.fillStyle=color;c.fillRect(x,186,4,30)
       put(labels[k],x+19,203,29,color,600)
     }
     put(sub,52,1013,26,muted)
   }else{
     const g=c.createLinearGradient(0,1080,0,745)
     g.addColorStop(0,'rgba(6,16,17,.68)');g.addColorStop(1,'rgba(6,16,17,0)')
     c.fillStyle=g;c.fillRect(0,745,1920,335)
     const y=sub?884:934
     put(head,62,y,25,green,600)
     put(name,60,y+66,48,milk,600)
     if(sub)put(sub,62,1018,24,muted)
   }
   return canvas.toDataURL('image/png').split(',')[1]
 },{...shot,images:shot.photos?.map(data)})
 fs.writeFileSync(path,Buffer.from(png,'base64'))
}
async function build(dir){
 const browser=await chromium.launch({channel:'chrome'})
 try{
   const p=await browser.newPage()
   await p.context().setOffline(true)
   for(const [i,shot] of shots.entries()){
     if(shot.name)await graphic(p,shot,join(dir,i+'.png'))
   }
 }finally{await browser.close()}
 const parts=[],timeline=[]
 let total=0
 for(const [i,shot] of shots.entries()){
   const {s,d,v,photos,quad,lower,end}=shot,n=Math.round(d*30)
   const frame=join(dir,i+'.png'),part=join(dir,i+'.mp4')
   const source=(file,start)=>['-threads','2','-ss',String(start),'-t',String(d),'-i',local(file)]
   let inputs,filter
   if(photos){
     inputs=['-framerate','30','-i',frame]
     filter='[0:v]loop=loop='+(n-1)+':size=1:start=0,setpts=N/(30*TB)[out]'
   }else if(quad){
     inputs=source(v,s)
     filter='[0:v]scale=-2:1080:flags=lanczos,pad=1920:1080:(ow-iw)/2:0:color=0x101817[out]'
   }else if(lower){
     inputs=[...source(v,0),...source(lower,1.2)]
     filter='[0:v][1:v]vstack=inputs=2:shortest=1,pad=1920:1080:0:8:color=0x101817[out]'
   }else{
     inputs=[...source(v,s),'-framerate','30','-i',frame]
     filter='[0:v]scale=1920:1080:flags=lanczos[scene];[scene][1:v]overlay=repeatlast=1'+
       (end?',fade=t=out:st=6.6:d=0.8':'')+'[out]'
   }
   ff([...inputs,'-filter_complex_threads','2','-filter_complex',filter+';[out]setsar=1,format=yuv420p[v]',
     '-map','[v]','-an','-frames:v',String(n),'-r','30','-c:v','libx264','-preset','fast','-crf','17',
     '-threads','5','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',part])
   const count=Number(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',part]))
   assert.equal(count,n,'Frames for shot '+i)
   parts.push("file '"+i+".mp4'")
   timeline.push({at:total/30,frames:n,...shot})
   total+=n
   console.log(i,total,shot.name||v)
 }
 assert.equal(total,2400)
 fs.writeFileSync(join(dir,'edit.txt'),parts.join('\n')+'\n')
 // Only the in-game wind and water, edited over the silent comparisons.
 ff(['-f','concat','-safe','0','-i',join(dir,'edit.txt'),'-ss','6','-t','48','-i',local(summit),
   '-ss','6','-t','34','-i',local(pasture),'-filter_complex',
   '[1:a][2:a]acrossfade=d=2:c1=qsin:c2=qsin,afade=t=in:st=0:d=1,afade=t=out:st=78:d=2,apad[a]',
   '-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','160k','-t','80','-movflags','+faststart',join(dir,'feature.mp4')])
 fs.renameSync(join(dir,'feature.mp4'),output)
 fs.writeFileSync(output.replace('.mp4','.json'),JSON.stringify({timeline,audio:[summit,pasture]},null,2)+'\n')
}
const dir=fs.mkdtempSync(local('watch/videos/preview-'))
build(dir).catch(error=>{console.error(error);process.exitCode=1})
 .finally(()=>fs.rmSync(dir,{recursive:true,force:true}))

