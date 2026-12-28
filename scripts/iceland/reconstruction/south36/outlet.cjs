// Read the actual channel vertex program and compare each displaced
// crest with the floor used to steer the house. Run on a public build.
const {capture}=require('../gpu-channel.cjs')
const {readFileSync,writeFileSync}=require('node:fs')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const [html,dir,levels='012',count='96']=process.argv.slice(2)
if(!html||!dir)throw Error('node outlet.cjs HTML OUTDIR [012] [96]')
const name='Kirkjufellsá · 回流和水潭'
const surveys=Object.fromEntries([...levels].flatMap(s=>[
  ['pool'+s,{name,level:+s,box:[58,-6,0,94,42,3.5],clearance:true}],
  ['inlet'+s,{name,level:+s,box:[14,-25,9.5,40,14,11.5],clearance:true}]
]))
const times=Array.from({length:+count},(_,i)=>4.3+i*.07391)
function inspect(key){
  const load=ext=>{
    const file=readFileSync(resolve(dir,key+'.'+ext))
    return new Float32Array(file.buffer,file.byteOffset,file.length/4)
  }
  const floor=load('floor'),p=load('pos'),v=load('vtx'),ground=load('ground')
  const upper=key.startsWith('inlet'),[west,,,east]=surveys[key].box
  const vertices=floor.length
  assert(vertices>(upper?8500:10000)&&times.length>1&&v.length===9*vertices&&
    ground.length===vertices&&p.length===3*vertices*times.length)
  let closest=Infinity,at,under=0,edge=0,probes=0
  let minBurial=Infinity,shoreAt,bankSamples=0
  const lift=[]
  for(let i=0;i<vertices;i++){
    const e=v[9*i],n=v[9*i+1],h=v[9*i+2]
    if(e<west||e>east)continue
    for(let j=0;j<times.length;j++){
      const offset=3*(j*vertices+i)
      assert(p[offset]===e&&p[offset+1]===n,'Probe moved off its flight sample')
      const z=p[offset+2],gap=floor[i]-z
      assert(Number.isFinite(gap))
      if(gap<closest){closest=gap;at=[e,n,z,floor[i],times[j]]}
      if(gap<0)under++
      if(gap<.015)edge++
      if(e>60&&e<66&&n>1&&n<14)lift.push(z-h)
      // Vertex attribute 3 is the signed cross-channel coordinate.
      // The last column on each side must stay underneath dry land.
      if(upper&&Math.abs(v[9*i+3])>=.9999){
        const d=ground[i]-z
        if(d<minBurial){minBurial=d;shoreAt=[e,n,z,ground[i],times[j]]}
        bankSamples++
      }
      probes++
    }
  }
  lift.sort((a,b)=>a-b)
  const report={key,vertices,frames:times.length,probes,closest,at,under,edge}
  if(upper)Object.assign(report,{minBurial,shoreAt,bankSamples})
  else{
    assert(lift.length)
    report.meanLift=lift.reduce((s,x)=>s+x,0)/lift.length
    report.quantiles=[.05,.5,.95].map(f=>lift[Math.floor(lift.length*f)])
  }
  console.log(JSON.stringify(report))
  return report
}
async function main(){
  await capture(html,dir,surveys,times)
  const reports=Object.keys(surveys).map(inspect)
  writeFileSync(resolve(dir,'clearance.json'),JSON.stringify(reports,null,2))
  for(const r of reports){
    if(r.key.startsWith('inlet'))assert(r.bankSamples>times.length*100&&r.minBurial>0&&r.shoreAt,
      'Exposed edge of river mesh in '+r.key)
    assert(r.closest>0,'A moving wave exceeded the flight guard in '+r.key)
    if(r.key==='pool2')assert(r.meanLift>0,'The old low-water cap is holding down the boil')
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})

