// Verify the low western solar shadow against parallel rays intersecting
// the actual assembled triangles. No scene-specific textures are read.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=process.argv[2]||path.resolve(__dirname,'../../../..')
const {buildSync}=require('node:module').createRequire(root+'/package.json')('esbuild')
const folder=root+'/web/iceland'
const code=fs.readFileSync(folder+'/settlement.js','utf8').replace('return {height,update:camera=>','return {height,field,update:camera=>')
const bundle=buildSync({stdin:{contents:code+`
 export {createGround} from './ground.js'
 export {cottageSites} from './site-cottages.js'
 export {Scene,Vector3} from 'three'`,resolveDir:folder},format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,settlement,Scene,Vector3,cottageSites}=js.exports
const uniforms={},scene=new Scene(),terrain=createGround()
const start=performance.now()
const town=settlement(scene,uniforms,terrain)
const built=performance.now()-start
const sun=new Vector3(...require(folder+'/summer.json').sun).normalize()
const day=new Vector3(...require(folder+'/sun.json').day).normalize()
const geo=scene.getObjectByName('Hálsaból · 两座木屋与白色农舍').geometry
const positions=geo.attributes.position.array,ix=geo.index.array
const bits=uniforms.porchDepth.value.image,view=uniforms.porchView.value
const mask=uniforms.houseShade.value.image
assert.equal(view.length,23)
assert.equal(mask.width,2048)
assert.equal(bits.height,3840)
const result={angle:Math.acos(day.dot(sun))*180/Math.PI,triangles:ix.length/3,
  masks:[mask.width,mask.height],depth:[bits.width,bits.height],slots:view.length,build:Math.round(built)}
// A parallel projection onto y=0 bins every triangle into square-metre
// cells. The ray test uses the highest surface whose footprint contains
// the sample. This calculation does not use the game's shadow matrices.
const dx=sun.x/sun.y,dz=sun.z/sun.y,cells=new Map()
function mark(i){
  const x=positions[3*i],y=positions[3*i+1],z=positions[3*i+2]
  return [x-y*dx,z-y*dz,y]
}
const key=(x,z)=>Math.floor(x)+1024*Math.floor(z)
for(let j=0;j<ix.length;j+=3){
  const [a,b,h]=mark(ix[j]),[c,d,q]=mark(ix[j+1]),[e,f,r]=mark(ix[j+2])
  const det=(c-a)*(f-b)-(d-b)*(e-a)
  if(Math.abs(det)<1e-9)continue
  const test=[a,b,h,(f-b)/det,(a-e)/det,(b-d)/det,(c-a)/det,q-h,r-h]
  for(let x=Math.floor(Math.min(a,c,e));x<=Math.max(a,c,e);x++)
    for(let z=Math.floor(Math.min(b,d,f));z<=Math.max(b,d,f);z++){
      const k=key(x,z)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(test)
    }
}
function occluded(e,n,y,lift){
  const x=-e-y*dx,z=n-y*dz
  for(const [a,b,h,a1,b1,a2,b2,m,p] of cells.get(key(x,z))||[]){
    const u=(x-a)*a1+(z-b)*b1,v=(x-a)*a2+(z-b)*b2
    if(u>=0&&v>=0&&u+v<=1&&h+m*u+p*v>y+lift)return true
  }
  return false
}
function cast(slot,e,n,y){
  const q=new Vector3(-e,y,n).applyMatrix4(view[slot])
  const x=Math.floor(q.x*bits.width),v=Math.floor(q.y*bits.height)
  return bits.data[v*bits.width+x]>q.z+.1
}
// Replay the two depth comparisons for a horizontal receiver with no
// normal map. Classify half-visible samples as lit for both methods.
function shadow(slot,e,n,y,summer){
  const q=new Vector3(-e,y,n).applyMatrix4(view[slot])
  const m=view[slot].elements
  const w=1/Math.hypot(m[0],m[4],m[8])/bits.width,h=1/Math.hypot(m[1],m[5],m[9])/bits.height
  const ix=-m[4]*bits.width*w*w/m[6],iy=-m[5]*bits.height*h*h/m[6]
  const bias=.032+.099*(1-sun.y)
  function weight(du,dv){
    const x=q.x*bits.width-.5+du,v=q.y*bits.height-.5+dv
    const X=Math.floor(x),Y=Math.floor(v)
    let dark=0
    for(let j=Y;j<=Y+1;j++)for(let i=X;i<=X+1;i++){
      const delta=q.z-bits.data[j*bits.width+i]
      const u=summer?(delta+ix*(i-x)+iy*(j-v)+.019)/.016:(delta+bias+.022)/.048
      const k=Math.min(1,Math.max(0,u))
      dark+=(1-k*k*(3-2*k))*(1-Math.abs(i-x))*(1-Math.abs(j-v))
    }
    return dark
  }
  return summer?weight(0,0)>.5:(weight(.82,0)+weight(-.82,0)+weight(0,.82)+weight(0,-.82))>2
}
function count(){
  const d={queries:0,cast:0,correct:0,missed:0,extra:0}
  return (hit,test)=>{
    if(hit==null)return {...d,rate:d.correct/d.queries,overlap:(d.cast-d.missed)/(d.cast+d.extra)}
    d.queries++
    if(hit)d.cast++
    if(hit===test)d.correct++
    else if(hit)d.missed++
    else d.extra++
  }
}
for(const [i,{e,n,w,half,deck,angle}] of cottageSites.entries()){
  const c=Math.cos(angle),s=Math.sin(angle),july=count(),old=count(),fixed=count()
  for(let v=0;v<120;v++)for(let u=0;u<48;u++){
    const x=-w*.5+.065+1.728*(u+.5)/48,z=2*half*((v+.5)/120-.5)
    const E=e-c*x-s*z,N=n-s*x+c*z
    const actual=occluded(E,N,deck,.011*sun.y)
    july(actual,shadow(20+i,E,N,deck,true));old(actual,shadow(2*i,E,N,deck,false));fixed(actual,shadow(20+i,E,N,deck,false))
  }
  result['deck'+i]={low:july(),fixed:fixed(),day:old()}
  assert(july().rate>.954&&july().overlap>.91,'Low sun does not match porch triangles')
}
const fields=[...cottageSites,{e:-70.3,n:645.6}]
for(const [j,{e,n}] of fields.entries()){
  const hit=count(),close=count(),wrong=count()
  const edge=[0,0,0,0]
  for(let y=0;y<384;y+=2)for(let x=0;x<128;x+=2){
    const E=e+8+36*((y+.5)/384-.5),N=n-1.2+19.2*((x+.5)/128-.5)
    const h=Math.max(terrain.elevation(E,N),town.field.elevation(E,N))
    const k=((384*j+y)*mask.width+1920+x)*4
    const expected=occluded(E,N,h,.024*sun.y)
    const observed=mask.data[k]>127
    if(observed){
      if(x<5)edge[0]++
      if(y<9)edge[1]++
      if(x>122)edge[2]++
      if(y>374)edge[3]++
    }
    hit(expected,observed)
    if(Math.abs(E-e)<6.5&&Math.abs(N-n)<6.2){
      close(expected,observed)
      wrong(expected,cast(j===2?8:2*j,E,N,h))
    }
  }
  result['field'+j]={all:hit(),near:close(),day:wrong(),edge}
  assert(close().rate>.982&&close().overlap>.855,'Low sun does not match ground samples')
}
for(let j=0;j<3;j++){
 const {e,n}=fields[j],slot=20+j,scale=j===2?7.25/256:9.75/512
 let lo=1e10,hi=-1e10,left=1e10,right=-1e10
 for(let i=0;i<positions.length;i+=3){
   const P=new Vector3().fromArray(positions,i)
   if((P.x+e)**2+(P.z-n)**2>=66)continue
   const q=P.applyMatrix4(view[slot])
   const y=(q.y*bits.height-(j===2?3200:3584))*scale
   const x=(q.x*bits.width-[256,768,640][j])*13.5/(j===2?256:512)
   lo=Math.min(lo,y);hi=Math.max(hi,y);left=Math.min(left,x);right=Math.max(right,x)
 }
 result['range'+j]=[lo,hi,left,right]
 assert(Math.max(-lo,hi)<(j===2?3.5:4.8)&&Math.max(-left,right)<6.59,'Light tile cuts geometry')
}
console.log(JSON.stringify(result,null,2))
