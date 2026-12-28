// From the project root, run node scripts/europe/prague/west/verify.cjs.
// esbuild handles the same binary imports as the city. Nothing is emitted.
const path=require('node:path')
const {buildSync}=require('esbuild')
const root=path.resolve(__dirname,'../../../..')
const {outputFiles}=buildSync({
  absWorkingDir:root,
  entryPoints:[path.resolve(__dirname,'probe.mjs')],
  loader:{'.bin':'binary','.webp':'dataurl'},
  platform:'node',format:'cjs',target:'es2022',bundle:true,write:false
})
new Function('require','projectRoot',outputFiles[0].text)(require,root)
