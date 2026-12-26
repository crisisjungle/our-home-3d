// 将浏览器实际生成的空手动作写入单独清单，不修改场景数据。
const {chromium}=require('playwright-core')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'..')
async function list(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
   const page=await browser.newPage()
   await page.goto(pathToFileURL(path.join(root,'我们的家.html')).href+'#qa')
   await page.waitForFunction(()=>!!window.home&&document.getElementById('boot').hidden)
   const rows=await page.evaluate(()=>{
     return home.api.objects.map(o=>{
       const d=o.userData
       const special=d.role==='decor'||d.role==='outside'
       if(!special)home.select(o)
       const actions=special?[]:home.actions.map(a=>a.label)
       if(d.kg&&!actions.includes('拿起'))throw Error('缺失抓取 '+o.name)
       return [d.id,d.zone,o.name,d.kg?'是':'否',
        actions.filter(a=>!['细看','拿起','删除'].includes(a)).join('、')||(d.kg?'可独立摆放':special?'随主体或环境显示':'固定场景'),
        d.kg?'拿起、细看、旋转、放下、定点摆放、抛出、归位'+(actions.includes('删除')?'、删除':''):'']
     })
   })
   const first=['编号','区域','物件名称','可以拿起','初始动作或用途','通用操作']
   fs.writeFileSync(path.join(root,'交互清单.csv'),'\uFEFF'+[first,...rows].map(r=>r.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
   console.log('物件数',rows.length,'可拿取',rows.filter(r=>r[3]==='是').length,'专属动作入口',rows.filter(r=>!['可独立摆放','随主体或环境显示','固定场景'].includes(r[4])).length)
 }finally{await browser.close()}
}
list().catch(e=>{console.error(e);process.exitCode=1})
