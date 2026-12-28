import {TAU,mix} from '../vitus/mesh.js'
import {front,local,tex} from './frame.js'

// The real survey has a slight batter, uneven ashlar and projecting
// quoins. Register the stone directly on its triangles, avoiding a
// second floor-to-ceiling flat wall. South and west belong to the
// original hallTower / Orloj and municipal scan.
function drape(b,meshes,owner){
  for(const key of ['survey1','survey2','survey3']){
    const {owners,indices,position:p}=meshes[key]
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const t=[]
      for(let j=3*i;j<3*i+3;j++){
        const n=3*indices[j]
        t.push(local(p[n],p[n+1],p[n+2]))
      }
      const u=(t[0][0]+t[1][0]+t[2][0])/3
      const y=(t[0][1]+t[1][1]+t[2][1])/3
      const d=(t[0][2]+t[1][2]+t[2][2])/3
      if(y>47.839||y<27.4||meshes[key].superseded?.[i])continue
      const face=d>4.12&&d<5.064&&Math.abs(u)<5.16?0:
        u>4.314&&u<5.33&&Math.abs(d)<5.09&&y>29.093?1:-1
      if(face<0)continue
      const tri=face?t.map(([u,h,d])=>[-d,h,u]):t
      const pts=tri.map(([x,h,z])=>front[face](x,h,z+.039))
      const uv=tri.map(([x,h])=>tex(face?'north':'east',face?(x+4.516)/9.247:(x+4.857)/9.527,(h-28)/20.65))
      b.face('photo',...pts,null,face?1.022:1.08,uv)
    }
  }
}

// Separate vernacular dials photographed after the restoration. The
// oval opening below the east disk is not present on the north side.
function board(b,k){
  const f=front[k],x=k?.072:-.099,y=k?45.647:45.723,d=k?4.937:4.856
  // Complete the irregular top edge of the scan behind the 1807
  // gallery cornice. The textured returns cover the old overhanging
  // triangles but stop short of the dial frame and its gold ring.
  const min=k?-4.854:-4.903,max=k?4.837:4.926
  const edge=k?4.921:4.849
  const left=x-2.178,right=x+2.139,bottom=42.048,top=47.902
  const map=(u,v)=>tex(k?'north':'east',k?(u+4.516)/9.247:(u+4.857)/9.527,(v-28)/20.65)
  for(const [a,c]of [[min,left+.087],[right-.087,max]]){
    b.grid('photo',5,6,(s,t)=>f(mix(a,c,s),mix(45.833,47.901,t),edge-.258*(1-t)**4),
      (s,t)=>map(mix(a,c,s),mix(45.833,47.901,t)),1.005)
  }
  for(const a of [left,right])b.face('limestone',f(a,bottom,d-.375),f(a,bottom,d),f(a,top,d),f(a,top,d-.375),.729)
  for(const h of [bottom,top])b.face('limestone',f(left,h,d-.375),f(right,h,d-.375),f(right,h,d),f(left,h,d),.837)
  b.grid('photo',3,6,(s,t)=>f(left+s*(right-left),bottom+t*(top-bottom),d),
    (s,t)=>map(left+s*(right-left),bottom+t*(top-bottom)),1.065)
  const panel=(x,y,rx,ry,n,key,z)=>{
    const edge=(s,t)=>[rx*t*Math.cos(s*TAU),ry*t*Math.sin(s*TAU)]
    b.grid('photo',n,1,(s,t)=>{
      const [u,v]=edge(s,t)
      return f(x+u,y+v,z)
    },(s,t)=>{
      const [u,v]=edge(s,t)
      return key==='oval'?tex(key,.5+u/1.876,.503+v/1.501):tex(key,.498+u/3.641,.501+v/3.641)
    },1.139)
    b.grid('limestone',n,1,(s,t)=>{
      const [u,v]=edge(s,1)
      return f(x+u,y+v,d+t*(z-d))
    },null,.741)
    const ring=Array.from({length:n+1},(_,i)=>{
      const [u,v]=edge(i/n,1)
      return f(x+u,y+v,z)
    })
    b.rail('sand',ring,key==='oval'?.034:.041,6,1.096)
  }
  panel(x,y,1.663,1.663,56,'dial',d+.079)
  if(!k)panel(-.112,43.256,.799,.571,32,'oval',d+.015)
  for(const [lo,hi,j]of [[41.607,41.70,.219],[41.698,41.741,.272]]){
    const end=k?4.729:4.835
    b.prism('limestone',f,-end,end,lo,hi,d-.34,d+j-.087,.91)
  }
}

export function tower(b,meshes,owner){
  drape(b,meshes,owner)
  board(b,0)
  board(b,1)
}
