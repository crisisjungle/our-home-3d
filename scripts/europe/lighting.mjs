// Source: Hlavní město Praha / exportVO.csv, snapshot 2026-06-30.
// Convert CSV using prague/mostecka_lights.py in the study cache first.
// Distinguish poles close to buildings from free-standing poles using
// wall segments in the same municipal projection. The CSV itself does not
// contain lamp height, mounting, colours, model or wattage.
import fs from 'node:fs'
import {decode} from '../../web/europe/prague/survey.js'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const home=fileURLToPath(new URL('../../web/europe/',import.meta.url))
const data=JSON.parse(fs.readFileSync(process.argv[2]))
const {meshes}=decode(fs.readFileSync(join(home,'prague/data/city.bin')))
const cell=(x,z)=>x*2048+z
const buckets=new Map(),roofs=new Map()
function put(grid,key,o){
  if(!grid.has(key))grid.set(key,[])
  grid.get(key).push(o)
}
// The 2-D grid retains visible wall edges and roof polygons for testing
// which side of the wall faces the street.
for(const [key,m] of Object.entries(meshes)){
  const roof=key==='roofs'
  if(!roof&&!key.startsWith('wall'))continue
  const p=m.position,ix=m.indices
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
    let face
    if(roof){
      face=[p[a],p[a+2],p[b],p[b+2],p[c],p[c+2]]
    }else{
      const dist=(a,b)=>(p[a]-p[b])**2+(p[a+2]-p[b+2])**2
      const [u,v]=[[a,b],[a,c],[b,c]].sort((r,t)=>dist(...t)-dist(...r))[0]
      if(dist(u,v)<.01||Math.max(p[a+1],p[b+1],p[c+1])-Math.min(p[a+1],p[b+1],p[c+1])<1.6)continue
      face=[p[u],p[u+2],p[v],p[v+2]]
    }
    const pad=roof?0:3.7
    const left=Math.floor((Math.min(p[a],p[b],p[c])-pad)/8)
    const right=Math.floor((Math.max(p[a],p[b],p[c])+pad)/8)
    const top=Math.floor((Math.min(p[a+2],p[b+2],p[c+2])-pad)/8)
    const bottom=Math.floor((Math.max(p[a+2],p[b+2],p[c+2])+pad)/8)
    for(let x=left;x<=right;x++)for(let z=top;z<=bottom;z++)put(roof?roofs:buckets,cell(x,z),face)
  }
}
const list=(g,x,z)=>g.get(cell(Math.floor(x/8),Math.floor(z/8)))||[]
const indoors=(x,z)=>list(roofs,x,z).some(([a,b,c,d,e,f])=>{
  const k=(x-a)*(d-b)-(z-b)*(c-a),l=(x-c)*(f-d)-(z-d)*(e-c),m=(x-e)*(b-f)-(z-f)*(a-e)
  return k*l>=0&&l*m>=0&&k*m>=0
})
function anchor(x,z){
  let det=indoors(x,z)?3.6:1.84,wall
  for(const [a,b,c,d] of list(buckets,x,z)){
    const dx=c-a,dz=d-b,len=Math.hypot(dx,dz)
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(len*len)))
    const X=a+dx*t,Z=b+dz*t,r=Math.hypot(x-X,z-Z)
    if(r>det)continue
    let nx=-dz/len,nz=dx/len
    const left=indoors(X+.869*nx,Z+.869*nz),right=indoors(X-.869*nx,Z-.869*nz)
    if(left&&!right||left===right&&(x-X)*nx+(z-Z)*nz<0){nx*=-1;nz*=-1}
    const reach=Math.min(1.373,Math.max(.797,(x-X)*nx+(z-Z)*nz))
    if(indoors(X+nx*reach,Z+nz*reach))continue
    wall=[X,Z,nx,nz,reach];det=r
  }
  return wall
}
const electric=[],gas=[],bridge=[],archived=[],omitted=[]
const detail=n=>Math.round(n*100)/100
for(const [id,x,z,kind,street] of data){
  const number=Number(id)
  if(kind==='stožár elektrického osvětlení'){
    electric.push(Math.round(10*x),Math.round(10*z));continue
  }
  if(kind!=='stožár plynového osvětlení')continue
  if(number>=180431&&number<=180464){bridge.push([number,x,z]);continue}
  if(number>=180305&&number<=180317||number>=180320&&number<=180327){
    archived.push([number,x,z]);continue
  }
  if(number===180036){gas.push([number,x,z,8]);continue}
  if(number===180425){gas.push([number,146.793,29.728,1,-.967,-.254,.965]);continue}
  if(number===180467){gas.push([number,x,z,1,-.17,-.985,.9]);continue}
  if([180429,180430].includes(number)){gas.push([number,x,z,2]);continue}
  const wall=anchor(x,z)
  if(wall){
    const [a,b,dx,dz,r]=wall
    gas.push([number,detail(a),detail(b),1,detail(dx),detail(dz),detail(r)])
  }else if(indoors(x,z)){
    omitted.push(number)
  }else gas.push([number,x,z,0])
}
if(bridge.length!==34||archived.length!==21||electric.length!==7036)throw Error('MHMP snapshot changed. Review new coordinates.')
// Eight-arm candelabrum. Visible 5 cm summer orthophoto and Aw58 location.
// No corresponding Hradčanské nám. gas-pole row in the June extract.
gas.push([0,-1027.49,-346.21,8])
const directory=join(home,'lamps')
for(const [name,entries] of Object.entries({bridge,gas,route:archived}))
  fs.writeFileSync(join(directory,name+'.json'),'[\n'+entries.map(s=>' '+JSON.stringify(s)).join(',\n')+'\n]\n')
fs.writeFileSync(join(directory,'electric.bin'),new Uint8Array(new Int16Array(electric).buffer))
console.log({gas:gas.length,bridge:bridge.length,archived:archived.length,omitted,wall:gas.filter(o=>o[3]===1).length})
for(const q of gas.filter(o=>o[0]>=180422||o[0]>=180337&&o[0]<180342))console.log(q.join(' '))
