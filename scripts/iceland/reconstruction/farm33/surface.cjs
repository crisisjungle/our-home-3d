// Sample actual land, path and housing masks on a common plane.
const path=require('node:path'),fs=require('node:fs')
const root=process.env.R||process.cwd()
const load=require('node:module').createRequire(root+'/bundle.cjs')
const {build}=load('esbuild'),mod={exports:{}}
async function main(){
  const src=await build({plugins:[{
    name:'omit-previous-survey',
    setup(build){
      build.onResolve({filter:/halsabol\.json$/},()=>({path:'packet',namespace:'halsabol'}))
      build.onLoad({filter:/.*/,namespace:'halsabol'},()=>({loader:'json',contents:'{}'}))
    }
  }],stdin:{contents:[
   "export {createGround} from './ground.js'",
   "export {settlement} from './settlement.js'",
   "export {Scene} from 'three'",
   "export {bands} from './pasture-bands.js'"
  ].join('\n'),resolveDir:path.join(root,'web/iceland')},bundle:true,platform:'node',target:'node20',format:'cjs',write:false})
  new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,load)
  const {createGround,settlement,Scene,bands}=mod.exports
  const terrain=createGround(),scene=new Scene(),uniforms={}
  settlement(scene,uniforms,terrain)
  const drives=uniforms.yardPaths.value.image,tint=uniforms.houseShade.value.image
  const W=640,H=640,x0=-156,y0=748,p=.4
  const f=new Float32Array(W*H*8)
  for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++){
   const e=x0+p*(i+.5),n=y0-p*(j+.5),z=terrain.elevation(e,n)
   const drive=Math.floor(4*(n-367)),row=Math.floor(4*(e+196)),d=2*(drive*drives.width+row)
   const mask=row<drives.width&&e>=-170&&(n>=557||e>=-109)
   const shadow=Math.floor((n-557)*2.4),col=Math.floor((e+196)*2),s=4*(shadow*tint.width+col)
   const lit=n>557&&e<92
   f[k++]=z
   f[k++]=mask?drives.data[d]:0
   f[k++]=mask?drives.data[d+1]:0
   f[k++]=lit?tint.data[s]:0
   f[k++]=lit?tint.data[s+1]:0
   f[k++]=lit?tint.data[s+2]:0
   f[k++]=lit?tint.data[s+3]:0
   f[k++]=terrain.stoneLayout(e,n)
  }
  const dir=path.resolve(process.argv[2]||'.')
  fs.writeFileSync(path.join(dir,'ground.bin'),new Uint8Array(f.buffer))
  const m=load('./web/iceland/map.json')
  const selection=m.roads.filter(([id,width,a])=>a.some(([x,n])=>x>=-230&&x<140&&n>440&&n<812))
  fs.writeFileSync(path.join(dir,'surface.json'),JSON.stringify({W,H,x0,y0,p,selection,bands}))
}
main().catch(err=>{console.error(err);process.exitCode=1})
