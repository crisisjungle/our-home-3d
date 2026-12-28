// Only the visible front receives the Zairon photograph. Each cut
// through the leaves has a solid gilt return, including small holes.
// Coordinates sampled in metal.py in 0.1 mm units to limit rounding.
import bronze from './bronze.bin'
import {p,P} from './stone.js'

const nx=14,ny=12,stride=197,gilt=0xbc8735
const size=2+(nx+1)*(ny+1)*4

function relief(k){
  const buffer=new Int16Array(bronze.buffer,bronze.byteOffset,bronze.byteLength/2)
  const edges=new Map()
  const add=(a,b)=>{
    const key=Math.min(a.id,b.id)*65536+Math.max(a.id,b.id)
    if(edges.has(key))edges.delete(key)
    else edges.set(key,[a,b])
  }
  const tri=(a,b,c)=>{
    if(a.on&&b.on&&c.on){add(a,b);add(b,c);add(c,a)}
  }
  for(let start=0;start<buffer.length;start+=size){
    const left=buffer[start],bottom=buffer[start+1]
    const list=[]
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const l=list.length,n=start+2+l*4
      const u=(i+left)/(stride-1),v=(j+bottom)/252
      const x=p.centre+buffer[n]*.0001,y=p.axis+buffer[n+1]*.0001
      const on=buffer[n+2]>buffer[n+3]
      const front=P(x,y,p.stem+buffer[n+2]*.0001)
      const rear=P(x,y,p.stem+buffer[n+3]*.0001)
      list.push({id:(bottom+j)*stride+left+i,u,v,on,front,rear})
      // Keep the exact same diagonal and cuts as workshop.grid.
      if(i&&j){
        tri(list[l-nx-2],list[l-nx-1],list[l])
        tri(list[l],list[l-1],list[l-nx-2])
      }
    }
    for(const back of [false,true])k.grid(back?'gold':'mediciCross',nx,ny,(u,v)=>{
      const pt=list[Math.round(v*ny)*(nx+1)+Math.round(u*nx)]
      return [...(back?pt.rear:pt.front),pt.u,pt.v,pt.on?back?1.371:2.86:0]
    },back?gilt:0xffffff,true)
  }
  for(const [a,b]of edges.values()){
    k.quad('gold',a.front,a.rear,b.rear,b.front,gilt)
  }
}

export function crucifix({k,rod}){
  const d=p.stem
  // The pole is slightly raked, visible underneath the medallion in
  // both 2018 and 2025 views. Its foot was hidden by the gate.
  rod([[-2.208,.003,d-.022],[-2.189,.964,d-.005],[-2.146,1.816,d+.023]], [.038,.035,.029],gilt,'gold',10)
  relief(k)
}
