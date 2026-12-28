/* Check the scripted inspection cameras separately from the player pilot.
 * These views can approach walls and fly below a bridge. The terrain must
 * still be solid beneath every camera, including between the keyframes.
 */
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const {views,pose}=require('../survey.cjs')
const data={...views,...require('./views.json')}
const bundle=buildSync({
  stdin:{contents:`
    export {createGround} from './ground.js'
    export {riverHeight} from './falls.js'
  `,resolveDir:resolve(__dirname,'../../../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,riverHeight}=mod.exports
const ground=createGround()
const targets=process.argv.slice(2)
let failures=0,examined=0,low=1e6,lowest=''
for(const [label,[a,b,sky,track]] of Object.entries(data)){
  if(targets.length&&!targets.includes(label))continue
  let least=1e6,at,count=track?.length?Math.max(340,track.length*41):(a.every((x,i)=>x===b[i])?1:340)
  for(let i=0;i<=count;i++){
    const [e,n,h]=pose(a,b,track,i/count)
    const terrain=ground.elevation(e,n)
    const top=Math.max(0,terrain,riverHeight(e,n))
    const dz=h-top
    if(!Number.isFinite(dz))throw Error(label+' has no height')
    if(dz<least){least=dz;at=[i/count,e,n,h,top]}
    examined++
  }
  if(least<low){low=least;lowest=label}
  if(targets.length||least<.77)console.log(label,least.toFixed(3),at.map(x=>x.toFixed(3)).join(' '))
  if(least<.25)failures++
}
console.log({examined,lowest,low,failures})
if(failures)process.exitCode=1
