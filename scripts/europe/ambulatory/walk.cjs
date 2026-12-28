// Probe the actual collision predicate without creating a GPU or a browser.
// The normal tests also walk all the paths in a running scene.
const fs=require('node:fs'),build=require('esbuild').buildSync
const src=fs.readFileSync('web/europe/inside/index.js','utf8')
const begin=src.indexOf('  function canWalk(x,z)')
const end=src.indexOf('  return {group,views:',begin)
if(begin<0||end<begin)throw Error('canWalk() moved')
const angles=Object.values(require('./dedication.json').walk).map(q=>q.eye)
const body=src.slice(0,src.indexOf('export async function interior'))+src.slice(begin,end)+`
import {paths} from '../people/routes.js'
const piers=columnPlan(),lanes=paths([]),cabinets={visible:true}
for(const [route,fr] of [${JSON.stringify(require('./crossFilm.json').stations.map(q=>q.eye))},
   ${JSON.stringify(require('./gospelFilm.json').map(q=>q.eye))},
   ${JSON.stringify(require('./viscontiFilm.json').map(q=>q.eye))},
   ${JSON.stringify(angles.slice(0,7))},${JSON.stringify(angles.slice(7))}].entries()){
let F=0
for(let i=1;i<fr.length;i++)for(let j=0;j<=500;j++){
  const [x,y,z]=fr[i].map((v,k)=>v*j/500+fr[i-1][k]*(1-j/500))
  F++
  if(!canWalk(x,z))throw Error('Film walk blocked at '+[x,z])
}
console.log(['North','South','Axial','Axial fall','Axial approach'][route],'ambulatory camera route',F,'samples OK')
}
for(const [x,z] of [[148.18,-2.52],[148.25,2.46],[148.148,.08]]){
 if(canWalk(x,z))throw Error('Passed through boothed position at '+[x,z])
 cabinets.visible=false
 if(!canWalk(x,z))throw Error('Invisible obstacle at '+[x,z])
 cabinets.visible=true
}
for(const side of [-1,1])for(let i=0;i<=80;i++){
 const z=side*i*.014
 if(canWalk(140.49,z))throw Error('Clearance behind choir stalls is too small '+z)
 for(let x=140.61;x<142.92;x+=.11){
   if(!canWalk(x,z))throw Error('Blocked axial photo position '+[x,z])
 }
}
const points=lanes.filter(x=>x.room==='milan')
let passes=0
for(const {line,width,formation=[]} of points){
 for(const d of [-width*.54,0,width*.54,...formation.map(q=>q[1])]){
   for(let t=0;t<line.total;t+=.04){
      const {x,z}=line.sample(t,d)
      if(!canWalk(x,z))throw Error('Blocked at x='+x+' z='+z+' s='+t+' lateral='+d)
      passes++
   }
 }
}
for(const [x,z] of [[121.628,-17.905],[141.301,9.418]]){
 if(!canWalk(x,z))throw Error('Stopped at '+[x,z])
}
console.log(points.length,'interior paths,',passes,'walker samples and two standing positions OK')
const blocked=naveViews.map(({eye:[x,y,z]},i)=>i>=103&&!canWalk(x,z)?i:null).filter(i=>i!==null)
if(blocked.length)throw Error('Views outside normal walk '+blocked.join(', '))
console.log(naveViews.length-103,'later views accessible from the normal walk')
`
const js=build({stdin:{contents:body,resolveDir:process.cwd()+'/web/europe/inside'},platform:'node',bundle:true,
 loader:{'.bin':'empty','.webp':'empty','.jpg':'empty','.gz':'empty'},write:false,format:'cjs'}).outputFiles[0].text
new Function('require','module',js)(require,{})
