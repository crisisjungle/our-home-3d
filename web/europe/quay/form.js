// Measurements refer to IPR 79794. The 2009 shell places the junction
// of the wall and eaves on one line. The 2023 oblique mesh has a recess
// of around 0.4 m on the south side, larger towards the Vltava.
import registry from '../../../scripts/europe/prague/monastery.json'
import regions from './regions.json'
export const [setback,start,step,pair,radius,b0,t0,b1,t1,b2,t2,belt,sole,c0,c1,roof,d0,d1,north,south,w0,ws]=registry.architecture
const A=[150.1,10.5],B=[158.15,12.7],C=[160.,5.9],D=[184.,12.4],E=[157.2,-15.6]
export const faces=[[A,B],[B,C],[C,D],[E,A]].map(([[x,z],[u,v]],i)=>{
  const length=Math.hypot(u-x,v-z)
  const cs=(u-x)/length,sn=(v-z)/length
  const depth=q=>[d0,d1,setback,-north+(north-south)*q/length][i]
  const at=(q,y,d=0)=>[x+q*cs-(d+depth(q))*sn,y,z+q*sn+(d+depth(q))*cs]
  const back=(u,v)=>{
    const a=(u-x)*cs+(v-z)*sn
    return [a,(v-z)*cs-(u-x)*sn-depth(a)]
  }
  const axes=i===0?[c0]:i===1?[c1]:Array.from({length:4},(_,j)=>i===2?start+j*step:w0+j*ws)
  const l=[south,-d0,d1,0][i],r=length+[d1,-setback,0,d0][i]
  return {i,l,r,length,cs,sn,axes,at,back}
})
export function uv(n,u,v,shade=1){
  const [x,y,w,h]=regions[n]
  return [(x+.55+(w-1.1)*u)/1536,1-(y+.55+(h-1.1)*(1-v))/1536,shade]
}
export function panel(k,n,p,a,b,c,d,shade=1,mat='plaster'){
  k.grid(mat,1,1,(u,v)=>[...p(a+(b-a)*u,c+(d-c)*v),...uv(n,u,v,shade)])
}
// Six explicitly shaded faces. Different depths of the cornice and
// reveals remain visible from both the bridge and the small garden.
export function workshopAt(k,at){
  function plate(n,x1,x2,y1,y2,z,shade=1,mat='plaster'){
    panel(k,n,(x,y)=>at(x,y,z),x1,x2,y1,y2,shade,mat)
  }
  function block(a,b,c,d,e,f,n='lime',s=1,mat='plaster',back=false){
    const pt=(x,y,z)=>at(a+(b-a)*x,c+(d-c)*y,e+(f-e)*z)
    const side=(p,v=1)=>k.grid(mat,1,1,(x,y)=>[...p(x,y),...uv(n,x,y,v*s)])
    if(n){
      side((x,y)=>pt(x,y,1))
      side((z,y)=>pt(0,y,z),.81)
      side((z,y)=>pt(1,y,1-z),.89)
      side((x,z)=>pt(x,0,z),.63)
      side((x,z)=>pt(x,1,1-z),1.067)
      if(back)side((x,y)=>pt(1-x,y,0),.89)
    }
  }
  // A linearly swept cornice profile, including a return at both ends.
  function run(x0,x1,heights,base=0,key='lime',m0=0,m1=0,s=1){
    const v=(x,q)=>{
      const [y,z]=q,d=z+base
      return at(x?x1+m1*z:x0+m0*z,y,d)
    }
    for(let i=1;i<heights.length;i++){
      const a=heights[i-1],b=heights[i]
      k.grid('plaster',1,1,(u,w)=>[...v(u,w?b:a),...uv(key,u,w,s*(b[2]??1))])
      for(const side of [0,1]){
        k.grid('plaster',1,1,(u,w)=>{
          const t=w?b:a
          return [...v(side,[t[0],u?t[1]:-.012]),...uv(key,u,w,s*.86)]
        })
      }
    }
  }
  function rod(path,r,c=0x39342f,mat='iron',n=6){
    k.rib(mat,path.map(t=>at(...t)),r,c,n)
  }
  return {plate,block,run,rod}
}
export const plates=[]
export function maskQuay(meshes,header){
  const id=header.features.findIndex(f=>f[0]==='79794')
  if(id<0)throw Error('Missing monastery No. 191')
  let count=0
  plates.length=0
  const west=faces[3],northWing=faces[2]
  // The IPR level-2 model includes a free-standing, 5 cm wide
  // vertical return classified as a roof. It would cut the entrance.
  // Its neighbour and the main wall are replaced in francis/wall.js.
  const church=header.features.findIndex(f=>f[0]==='80666')
  const shell=meshes.roofs
  for(let j=0;j<shell.owners.length;j++){
    if(shell.owners[j]!==church)continue
    const face=[0,1,2].map(i=>3*shell.indices[3*j+i])
    if(face.every(i=>Math.abs(shell.position[i]-185.15)<.005&&Math.abs(shell.position[i+2]-14.525)<.027)){
      const drop=shell.superseded??=new Uint8Array(shell.owners.length)
      drop[j]=1
    }
  }
  const moved={
    '150.10,10.50':west.at(west.r+.126,0,.216),
    '150.85,10.10':west.at(west.r-.363,0,-.218),
    '153.60,-0.10':west.at(16.106,0,-.218),
    '154.35,-2.90':west.at(13.222,0,-.218),
    '156.20,-9.60':west.at(6.043,0,-.218)
  }
  for(const name of ['wall0','wall6','wall7','roofs']){
    const m=meshes[name]
    if(!m?.owners)continue
    const {owners,position:p,indices:a}=m
    // Only the five eave / attic junctions on the west have a metre
    // discrepancy against the 2023 scan. Leave the below-grade polygon.
    if(name!=='wall0')for(let i=0;i<p.length;i+=3){
      if(p[i]<149||p[i]>157||p[i+2]<-10||p[i+2]>11||p[i+1]<23.9)continue
      const q=moved[p[i].toFixed(2)+','+p[i+2].toFixed(2)]
      if(q){p[i]=q[0];p[i+2]=q[2]}
    }
    const remove=m.superseded??=new Uint8Array(owners.length)
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==id)continue
      let x=0,y=0,z=0
      for(let j=i*3;j<i*3+3;j++){
        const k=3*a[j]
        x+=p[k];y+=p[k+1];z+=p[k+2]
      }
      x/=3;y/=3;z/=3
      if(name!=='wall0'){
        if(y>23.8&&y<25.9&&(
            x>=162.73&&x<=164.38&&z>4.16&&z<5.6||
            x>=175.71&&x<=177.39&&z>7.37&&z<8.75)){
          remove[i]=1
          continue
        }
        const [u,d]=west.back(x,z)
        if(name==='wall6'&&u>0&&u<west.length&&Math.abs(d)<.38&&y>23.9)remove[i]=1
        if(name==='roofs'&&y>=23.92){
          const [q,w]=northWing.back(x,z)
          // Three broad triangles form the south roof and one hip joins
          // their eastern edge. Use the original plane, including its fall.
          if(q>1&&q<24&&w<.35&&Math.abs(y-23.93-(-setback-w)*.433)<.212){
            const points=[0,1,2].map(j=>Array.from(p.subarray(a[3*i+j]*3,a[3*i+j]*3+3)))
            if(points.every(([x,y,z])=>Math.abs(y-23.93-(-setback-northWing.back(x,z)[1])*.433)<.237)){
              plates.push(points)
              remove[i]=1
            }
          }
        }
        continue
      }
      for(const f of faces){
        const [u,d]=f.back(x,z)
        const level=d+([d0,d1,setback,-north+(north-south)*u/f.length][f.i])
        if(name==='wall0'&&Math.abs(level)<.05&&u>=0&&u<=f.length){
          remove[i]=1
          count++
          break
        }
      }
    }
  }
  if(count!==8)throw Error('Quay triangles '+count)
}
