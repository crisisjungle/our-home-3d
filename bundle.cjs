const {buildSync}=require('esbuild'), {gzipSync}=require('node:zlib'),fs=require('node:fs');
process.chdir(__dirname)
const code=buildSync({entryPoints:['web/main.js'],target:'es2022',format:'iife',bundle:true,legalComments:'inline',minify:true,write:false,nodePaths:(process.env.NODE_PATH||'').split(':').filter(Boolean)}).outputFiles[0].text;
const model=gzipSync(fs.readFileSync('我们的家.glb'),{level:8}).toString('base64');
const notices=fs.readFileSync('THIRD-PARTY.txt','utf8').replaceAll('--','–');
const html=fs.readFileSync('web/home.html','utf8').replace('</body>',()=>'<!--\n'+notices+'\n--></body>').replace('__MODEL__',()=>model).replace('__APP__',()=>code.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync('我们的家.html',html);console.log('HTML',html.length)
