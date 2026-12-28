// Keep scans apart at the observed instant and during the entire loop.
// Only the shirt colours and stations are historical. No identities are
// inferred. Run with --write after changing the paths or the cast.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const root=path.resolve(__dirname,'../../../../web/europe/prague/roofline')
const {outputFiles:[src]}=buildSync({entryPoints:[root+'/walk19.js'],platform:'node',target:'es2022',
  format:'cjs',bundle:true,write:false})
const mod={exports:{}}
Function('module','exports',src.text)(mod,mod.exports)
const roster=mod.exports.mosteckaVisitors(),total=roster.length
const lookup=new Map([...require('../../visitors.json'),...require('../../summer.json')].map(a=>[a.id,a]))
const walkers=[102,112,123,137,148,175,83,23]
const waiting=[115,118,127,136,167,168,174,178,188,199,0,11,21,30,31,75,85,95]
const palette=walkers.concat(waiting)
const family=id=>lookup.get(id).name.split('-')[0]
const rows=roster.map((a,i)=>{
  const space=(a.stopped?waiting:walkers)
  const choices=space.filter(k=>a.stopped||lookup.get(k).walk)
  const intensity=((a.coat>>16)+(a.coat>>8&255)+(a.coat&255))/765
  const energy=Object.fromEntries(choices.map(k=>{
    // Long sleeves and bulky clothes rank last in this August view.
    const weather=({0:4.1,11:1.4,23:1,199:4.3,21:.85,75:.64,95:.73,123:.42,102:.49,167:2})[k]||0
    const light=({148:.14,199:.28,175:.31,102:.36,137:.52,112:.65,83:.44,168:.63,
      167:.64,188:.72,30:.68,31:.68,115:.68,136:.51,178:.56})[k]??.32
    return [k,3.27*Math.abs(light-intensity)+weather*(a.read[1]>2400?1.67:.87)]
  }))
  return {a,i,choices,energy,kind:-1}
})
const grid=(n,v)=>Array.from({length:n},()=>new Float64Array(n).fill(v))
function calculate(count){
 const gap=grid(total,1e3),start=grid(total,1e3)
 const {line}=roster[0]
 for(let s=0;s<count;s++){
   const p=roster.map(a=>a.stopped?a:a.line.sample(s/count*line.total))
   for(let i=1;i<total;i++)for(let j=0;j<i;j++){
     if(s&&roster[i].stopped&&roster[j].stopped)continue
     const dx=p[i].x-p[j].x,dz=p[i].z-p[j].z,d=Math.sqrt(dx*dx+dz*dz)
     if(s===0)start[i][j]=start[j][i]=d
     if(d<gap[i][j])gap[i][j]=gap[j][i]=d
   }
 }
 return {gap,start}
}
const {gap,start}=calculate(1201)
const costs=rows.map(({i})=>rows.flatMap(({i:j})=>{
 if(i===j)return []
 const d=start[i][j],all=gap[i][j]
 if(all>23)return []
 const repeat=30*(Math.max(0,10-all)/10)**2+15*(Math.max(0,14-d)/14)**2+
   1.9*Math.max(0,1-all/22)+5*Math.max(0,1.25-all)+86*Math.max(0,5-d)+7*Math.max(0,8-d)
 const sameFace=6.3*Math.max(0,1-d/6)+24*Math.max(0,3.55-d)+
   (roster[i].stopped===roster[j].stopped?2.6:1.)*Math.max(0,1-all/4)
 return [{j,repeat,sameFace}]
}))
const count=Array(200).fill(0)
function cost({i,kind,energy},k){
 const n=count[k]-(k===kind?1:0)
 let price=energy[k]+.172*n+.014*n*n
 for(const {j,repeat,sameFace} of costs[i]){
   const other=rows[j].kind
   if(other===-1)continue
   if(k===other)price+=repeat
   if(faces[k]===faces[other])price+=sameFace
 }
 return price
}
const faces=Object.fromEntries(palette.map(id=>[id,family(id)]))
let seed=983917
function random(){
 seed=(Math.imul(1664525,seed)+1013904223)>>>0
 return seed/4294967296
}
let optimal=Infinity,kinds
function choose(row,k){
 if(row.kind>=0)count[row.kind]--
 row.kind=k
 count[k]++
}
for(let pass=0;pass<26;pass++){
 for(const row of rows)choose(row,row.choices[Math.floor(random()*row.choices.length)])
 for(let m=0;m<78;m++){
   const temp=6*Math.max(0,1-m/69)**3
   for(let j=0;j<total;j++){
     const row=rows[Math.floor(random()*total)]
     let best=Infinity,pick
     for(const k of row.choices){
       const score=cost(row,k)-temp*random()
       if(score<best){best=score;pick=k}
     }
     choose(row,pick)
   }
 }
 const score=rows.reduce((a,r)=>a+cost(r,r.kind),0)
 if(score<optimal){optimal=score;kinds=rows.map(r=>r.kind)}
}
function report(ids){
 let pose=Infinity,travel=Infinity,models=Infinity
 for(let i=0;i<total;i++)for(let j=0;j<i;j++){
   if(ids[i]===ids[j]){
     pose=Math.min(pose,start[i][j])
     travel=Math.min(travel,gap[i][j])
   }
   if(family(ids[i])===family(ids[j]))models=Math.min(models,start[i][j])
 }
 return {pose,travel,models,unique:new Set(ids).size}
}
const old=roster.map((a,j)=>{
 const kinds=a.stopped?[51,31,30,95,85,61,0,83,11,23,15,65,41,75,55,21]:[11,21,61,23,65,15,83,41,0,75,55]
 const i=a.stopped?j-33:j
 return kinds[(i*7+Math.floor(i/9)*2)%kinds.length]
})
console.log('prior',report(old),'now',report(kinds))
console.log('uses',Object.fromEntries(palette.map(id=>[id,kinds.filter(k=>k===id).length])))
const check=report(kinds)
assert.ok(check.pose>8.5&&check.models>3.5&&check.unique===26)
const file=path.join(root,'cast19.json')
if(process.argv.includes('--write'))fs.writeFileSync(file,JSON.stringify(kinds)+'\n')
else assert.deepEqual(kinds,roster.map(a=>a.kind))
