const {buildSync}=require('esbuild'), {gzipSync}=require('node:zlib'),fs=require('node:fs');
process.chdir(__dirname)
function script(entry){
 const result=buildSync({entryPoints:[entry],target:'es2022',define:{__CITY_LOCAL__:String(fs.existsSync('教堂之城·飞屋旅行.html'))},loader:{'.webp':'dataurl','.mp3':'dataurl'},format:'iife',bundle:true,legalComments:'inline',minify:true,write:false,nodePaths:(process.env.NODE_PATH||'').split(':').filter(Boolean)})
 return result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
}
const model=gzipSync(fs.readFileSync('我们的家.glb'),{level:8}).toString('base64');
const notices=fs.readFileSync('THIRD-PARTY.txt','utf8').replaceAll('--','–');
const css=['hud','residence','world','goods','airship/flight','iceland/flight'].map(name=>fs.readFileSync('web/'+name+'.css','utf8')).join('\n')
const html=fs.readFileSync('web/home.html','utf8').replace('</style>',()=>css+'\n</style>').replace('</body>',()=>'<!--\n'+notices+'\n--></body>').replace('__MODEL__',()=>model)
 .replace('__OCEAN__',()=>script('web/ocean/entry.js')).replace('__APP__',()=>script('web/main.js'))
// The LAN server and release always use the public, location-free build.
fs.writeFileSync('我们的家.html',html.replace('__PRIVATE_VIEW__','null'));console.log('HTML',html.length)
if(fs.existsSync('view.private.json')){
 const home=JSON.parse(fs.readFileSync('view.private.json','utf8'))
 const local=html.replace('__PRIVATE_VIEW__',()=>JSON.stringify(home).replaceAll('<','\\u003c'))
   .replace('<title>我们的家</title>','<title>我们的家 · 私享版</title>')
 fs.writeFileSync('我们的家·私享版.html',local,{mode:0o600})
 fs.chmodSync('我们的家·私享版.html',0o600)
 console.log('已生成本机私享版，请勿上传。')
}
