// Export the resting water stations without exposing developer entry points
// in the game. Columns are east, north, local height, flight time, strike, rib.
const {buildSync}=require('esbuild')
const fs=require('node:fs'),{resolve}=require('node:path')
const resolveDir=resolve(__dirname,'../../../../web/iceland')
const contents=fs.readFileSync(resolve(resolveDir,'falls.js'),'utf8')+
  '\nexport {southCourse,sideSlot,spillStart,spillEnd}'
const {outputFiles}=buildSync({stdin:{contents,resolveDir},platform:'node',format:'cjs',bundle:true,write:false})
const a={exports:{}}
new Function('module','exports','require',outputFiles[0].text)(a,a.exports,require)
const {southCourse,sideSlot,spillStart,spillEnd}=a.exports
const out={curve:[],step:[],slot:[]}
for(let i=0;i<=80;i++){
  const n=spillStart+(spillEnd-spillStart)*i/80
  const {first,second,duration,at}=southCourse(n)
  out.step.push([0,first/duration,second/duration,1].map(at))
  out.curve.push(Array.from({length:81},(_,j)=>at(j/80)))
}
for(let i=0;i<100;i++){
  let e=53.08+4.63*i/99
  out.slot.push([e,...sideSlot(e)])
}
console.log(JSON.stringify(out))

