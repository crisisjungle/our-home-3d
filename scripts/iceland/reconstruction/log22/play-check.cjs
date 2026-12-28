// Load the regular scene and read the static ground under the play set.
// Keep the diagnostic exports out of the runtime module.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=process.argv[2]||path.resolve(__dirname,'../../../..')
const {buildSync}=require('node:module').createRequire(root+'/package.json')('esbuild')
const folder=root+'/web/iceland'
const code=fs.readFileSync(folder+'/settlement.js','utf8').replace('return {height,update:camera=>','return {height,field,update:camera=>')
const joined=buildSync({stdin:{contents:code+`
 export {createGround} from './ground.js'
 export {Scene} from 'three'`,resolveDir:folder},format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const body=fs.readFileSync(folder+'/gardens.js','utf8')
const sample=buildSync({stdin:{contents:body+`
 export {swale,crossing,sandpit}
 export {batch,random} from '../outside-art.js'`,resolveDir:folder},format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
function load(bundle){
  const js={exports:{}}
  new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
  return js.exports
}
const {Scene,settlement,createGround}=load(joined)
const terrain=createGround(),scene=new Scene(),town=settlement(scene,{},terrain)
const {swale,crossing,sandpit,batch,random}=load(sample)
const result={},bed={elevation:(e,n)=>Math.max(terrain.elevation(e,n),town.field.elevation(e,n))}
for(const [id,emit] of Object.entries({crossing,sandpit,swale})){
  const b=batch(),hits=[],rng=random(47500)
  let calls=0
  emit(b,bed,{ambient(){},contact(){}},id==='swale'?()=>{calls++;return rng()}:(...q)=>hits.push(q))
  const geometry=b.geometry(),p=geometry.attributes.position,t=geometry.attributes.pattern
  const point=i=>[-p.getX(i),p.getZ(i),p.getY(i)]
  const assembled=scene.getObjectByName(id==='swale'?'Hálsaból · 防风林和牧场':'Hálsaból · 两座木屋与白色农舍')
  const v=assembled.geometry.attributes.position
  const match=(i,j)=>p.getX(i)===v.getX(j)&&p.getY(i)===v.getY(j)&&p.getZ(i)===v.getZ(j)
  let start=0
  while(start<v.count&&!(match(0,start)&&match(1,start+1)))start++
  assert(start+p.count<=v.count,id+' missing from rendered mesh')
  let clearance=1e6,buried=1e6,anchors=0,top=-Infinity
  const deck=[]
  for(let i=0;i<p.count;i++){
    assert(match(i,start+i),id+' differs at vertex '+i)
    const [e,n,h]=point(i),y=bed.elevation(e,n)
    assert(Number.isFinite(e+n+h+y))
    clearance=Math.min(clearance,town.height(e,n)-h)
    if(id==='swale'){
      if(Math.hypot(t.getX(i),t.getY(i))>1.11){
        buried=Math.min(buried,y-h);anchors++
      }
    }else{
      const [E,N,w,d,Y,c,s]=hits[0],x=c*(E-e)-s*(n-N),z=s*(E-e)+c*(n-N)
      if(Math.abs(x)>w/2+.0001||Math.abs(z)>d/2+.0001)continue
      top=Math.max(top,h)
      if(Math.abs(t.getZ(i)-3.104)<.0001){
        if(id==='crossing'||Math.abs(Math.abs(x)-.7305)<.0001&&Math.abs(h-25.43)<.102)
          deck.push([x,z,h,e,n,t.getY(i)])
      }
      if(h<y-.035)anchors++
    }
  }
  assert(clearance>=-.0001&&anchors>0,id+' not grounded or above flight floor')
  if(id==='swale'){
    assert(calls===36342&&p.count===623*66&&anchors===623*12)
    assert(buried>.044)
    result[id]={stones:623,clearance,buried,calls}
  }else{
    const margin=hits[0][4]-top
    assert(margin>0)
    if(id==='crossing'){
      assert(deck.length===19*4)
      const gap=Math.min(...deck.filter(q=>Math.abs(q[1])<.28)
        .map(([,z,h,e,n])=>h-.173-bed.elevation(e,n)))
      assert(gap>.204)
      result[id]={clearance,margin,gap,vertices:deck.length,anchors}
    }else{
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
        const near=deck.filter(q=>q[5]<2.19&&Math.sign(q[0])===a)
        const p=near.sort((l,r)=>b*(r[1]-l[1]))[0]
        return p.slice(2,5)
      })
      result[id]={clearance,margin,corners,anchors}
    }
  }
}
console.log(JSON.stringify(result,null,2))
