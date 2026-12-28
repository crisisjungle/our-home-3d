// Browser capture is opt-in. The numerical test reuses the independently
// indexed crown in tests/iceland-water.cjs, including its 46 mm bound.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const section={},times=Array.from({length:19},(_,i)=>4.3+.437*i)
for(const level of [0,1,2]){
  section['wash'+level]={name:'岩槽 · 贴石径流',level,
    box:[7.15,2.75,10.26,9.95,6.98,11.53],range:[7.75,9.66],air:false}
}

function verify(dir,cast){
  const result=[]
  for(const [key,region] of Object.entries(section)){
    const stem=path.join(dir,key)
    const meta=JSON.parse(fs.readFileSync(stem+'.json'))
    const {vertices:n,triangles,...config}=meta
    assert.deepEqual(config,{...region,times},'Unexpected contact survey')
    assert(n>4600&&triangles>9000,'Incomplete clast film')
    function read(ext,Type,count){
      const buf=fs.readFileSync(stem+ext)
      assert.equal(buf.byteLength,count*4,'Truncated readback')
      return new Type(buf.buffer,buf.byteOffset,count)
    }
    const index=read('.tri',Uint32Array,3*triangles)
    const xyz=read('.pos',Float32Array,times.length*3*n)
    assert(index.every(i=>i<n)&&xyz.every(Number.isFinite),'Corrupt contact positions')
    let low=Infinity,high=-Infinity,total=0
    const first=xyz.subarray(0,3*n)
    assert(first.some((v,i)=>Math.abs(v-xyz[i+3*n])>.0001),'Frozen clast film')
    for(let frame=0;frame<times.length;frame++){
      const base=3*n*frame,start=total
      const at=(i,k)=>xyz[base+3*i+k]
      function check(e,n,h){
        if(h<=10.92)return
        const d=cast(-e,h,n)
        low=Math.min(low,d)
        high=Math.max(high,d)
        total++
      }
      for(let i=0;i<n;i++)check(at(i,0),at(i,1),at(i,2))
      for(let i=0;i<index.length;i+=3){
        const a=index[i],b=index[i+1],c=index[i+2]
        if(Math.max(at(a,2),at(b,2),at(c,2))<=10.92)continue
        for(const [u,v,w] of [[.5,.5,0],[.5,0,.5],[0,.5,.5],[1/3,1/3,1/3]]){
          const sample=k=>u*at(a,k)+v*at(b,k)+w*at(c,k)
          check(sample(0),sample(1),sample(2))
        }
      }
      assert(total-start>19000,'Wash receded from the measured crown')
    }
    result.push({stage:region.level,frames:times.length,total,low,high})
  }
  return result
}

if(require.main===module){
  const [html,dir]=process.argv.slice(2)
  if(!html||!dir)throw Error('Usage: node contacts.cjs preview.html output-directory')
  const {capture}=require('../gpu-channel.cjs')
  capture(html,dir,section,times).catch(e=>{console.error(e);process.exitCode=1})
}
module.exports={verify}
