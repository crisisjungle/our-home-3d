import {mix,lerp} from '../vitus/mesh.js'
import {axes,local,face,tiles,clay,sill,lead,iron,ash,shadow,glass} from './skin.js'
import {streetLamp} from './swan.js'
import roof from './eagle.json'

const f=axes.Y1
const ink=[.038,.026,.019],paint=[.714,.617,.498],mortar=[.472,.361,.264]
const edge=(k,p)=>Math.hypot(p[0]-k[0],p[1]-k[1],p[2]-k[2])<.013
const left=f(0,9.4),right=f(f.w,9.4)
export const eagleLight=f(5.948,8.237,-.028)
export function eagle(meshes,header){
  const id='76309',owner=header.features.findIndex(v=>v[0]===id)
  const result={id,owner,slopes:[],faces:[],wing:[],ridge:0,attic:0}
  for(const [k,m]of Object.entries(meshes)){
    if(!m.owners||!(/^(roofs|wall\d|clayRidge|surveyRelief)$/.test(k)))continue
    const {owners,position,indices}=m
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner||m.superseded?.[i])continue
      const tri=[0,1,2].map(j=>{
        const start=3*indices[3*i+j]
        return Array.from(position.subarray(start,start+3))
      })
      const depth=tri.map(p=>-local(f,p)[1])
      const top=tri.every(p=>p[1]>9)
      const rim=tri.some(p=>edge(left,p)||edge(right,p))
      if(k==='roofs'||k.startsWith('wall')){
        if(top&&rim&&Math.max(...depth)<4.66&&k!=='wall7')result.slopes.push(tri)
        else if(k==='wall5'&&depth.every(x=>Math.abs(x)<.007))result.faces.push(tri)
        else continue
      }else{
        if(!depth.every(x=>x<4.526)||!tri.every(p=>local(f,p)[0]>-.39))continue
        if(k==='surveyRelief')result.attic++
        else result.ridge++
      }
      m.superseded??=new Uint8Array(owners.length)
      m.retired??=new Uint8Array(owners.length)
      m.superseded[i]=m.retired[i]=1
    }
  }
  if(result.slopes.length!==5||result.faces.length!==2)
    throw Error('Cihelná 110/5 street elevation '+[result.slopes.length,result.faces.length])
  return [result]
}

const field=k=>roof[k].map(row=>row.map(([u,y,d])=>f(u*.001,y*.001,-d*.001)))
const low=(p,y)=>[p[0],y,p[2]]
const down=(p,h)=>low(p,p[1]-h)
function cover(b,m){
  for(let i=1;i<m.length;i++){
    const a=m[i-1],c=m[i]
    for(let j=1;j<a.length;j++){
      tiles(b,'eagle',[a[j-1],c[j-1],c[j]])
      tiles(b,'eagle',[a[j-1],c[j],a[j]])
    }
  }
}
function close(b,line,level){
  for(let j=1;j<line.length;j++){
    const a=line[j-1],c=line[j]
    b.face('render',a,c,low(c,level),low(a,level),paint)
  }
}
function cornice(b,p,q,head=false){
  const u=local(f,p),v=local(f,q)
  const mod=(t,h,d)=>f(mix(u[0],v[0],t),mix(p[1],q[1],t)-h,mix(u[1],v[1],t)+d)
  for(const [h,z,r,y,col] of [[.014,.061,-.11,.022,clay],[.061,.116,-.094,-.008,mortar],
      [.116,.181,-.164,-.037,paint],[.181,.227,-.193,-.089,sill],[.227,.336,-.29,-.17,paint],
      [.333,.367,-.365,-.205,mortar]]){
    const g=(t,l,d)=>mod(t,-l,d)
    b.prism('render',g,0,1,-z,-h,r,y,col)
  }
  if(!head){
    b.grid('solid',8,1,(s,t)=>mod(t,.117+.078*Math.sin(s*Math.PI),.092-.079*Math.cos(s*Math.PI)),null,lead)
    b.line('solid',mod(0,.119,.169),mod(1,.119,.169),.012,6,ash)
  }
}
function parapet(b,deck,high){
  const rim=deck.map(a=>a[0]),p=rim[0],q=rim.at(-1)
  const wall=pt=>{
    const [u,d]=local(f,pt)
    return f(u,pt[1],d-(high?.401:.379))
  }
  const foot=pt=>low(wall(pt),3.803)
  for(let j=1;j<rim.length;j++){
    const a=rim[j-1],c=rim[j]
    face(b,'Y1',[foot(a),foot(c),wall(c),wall(a)])
    b.face('render',a,c,wall(c),wall(a),mortar)
    b.face('render',down(a,.134),down(c,.134),down(wall(c),.134),down(wall(a),.134),mortar)
  }
  cornice(b,p,q)
  for(const a of [p,q]){
    const [x]=local(f,a)
    const end=f(x,a[1],-1.23)
    b.face('render',a,end,low(end,3.774),low(a,3.774),paint)
  }
  if(!high){
    b.face('render',right,wall(q),foot(q),low(right,3.89),paint)
    return
  }
  // Join the pitched return at the neighbouring higher gable.
  close(b,deck[0],9.164)
  close(b,deck.at(-1),9.027)
}
function ornate(b,m){
  const edge=m.map(a=>a[0])
  close(b,m[0],9.688)
  close(b,m.at(-1),9.688)
  close(b,m.map(a=>a.at(-1)),11.47)
  for(let j=1;j<edge.length;j++){
    const p=edge[j-1],q=edge[j]
    const inset=v=>{
      const [u,d]=local(f,v)
      return f(u,v[1],d-.231)
    }
    const a=inset(p),c=inset(q)
    b.face('render',a,c,low(c,9.796),low(a,9.796),paint)
    b.face('render',p,q,c,a,sill)
    cornice(b,p,q,true)
    b.line('solid',p,q,.033,6,clay)
  }
  const center=3.383
  for(const s of [-1,1]){
    const x=center+s*1.062
    const d=s>0?-.571:-.682
    b.prism('render',f,x-.137,x+.137,10.103,12.067,d-.477,d,paint)
    for(const [h,z,w]of [[10.177,.104,.208],[10.291,.053,.175],[11.937,.063,.168],[12.019,.114,.22]]){
      b.prism('render',f,x-w,x+w,h,h+.081,d-.208,d+z,mortar)
    }
  }
  // The flight resolves the dark recess beneath the pediment. It does
  // not resolve a muntin pattern or decoration on the two returns.
  const x=center
  b.prism('render',f,x-.609,x+.608,10.268,11.793,-1.008,-.569,sill)
  b.panel('solid',f,x-.489,x+.49,10.405,11.639,-.553,shadow)
  b.panel('solid',f,x-.458,x+.455,10.469,11.603,-.547,glass)
  b.prism('solid',f,x-.674,x+.671,10.224,10.335,-.807,-.452,lead)
  b.prism('render',f,x-.672,x+.669,11.776,11.854,-.781,-.501,mortar)
  for(const s of [-1,1]){
    const front=f(center+.781*s,11.835,-.473)
    const peak=f(center,12.107,-.468)
    b.face('render',front,peak,f(center,11.835,-.47),null,paint)
    b.line('render',front,peak,.037,5,mortar)
  }
}
function skylight(b,u,d,w,len,level){
  const g=(x,y,v)=>f(u+x,level+y*.482+v,-d-y)
  b.prism('solid',g,-w,w,0,len,-.146,.048,lead)
  b.prism('solid',g,.044-w,w-.044,.048,len-.048,.045,.057,ink)
}
export function eagleRoof(b){
  const main=field('high'),low=field('long'),attic=field('attic')
  for(const grid of [main,low,attic])cover(b,grid)
  parapet(b,main,true)
  parapet(b,low,false)
  ornate(b,attic)
  skylight(b,8.597,1.452,.324,.454,9.864)
  skylight(b,15.391,1.383,.311,.445,9.896)
  streetLamp(b,f,5.948,7.737,-.625)
}
