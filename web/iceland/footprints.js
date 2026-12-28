// A short-lived record of this outing. Only successful ground steps enter
// it. A line on the map never drives the avatar or overrides collisions.
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function sideways(a,b,c){
  const x=c[0]-a[0],z=c[1]-a[1],len=Math.hypot(x,z)
  if(!len)return gap(a,b)
  const u=b[0]-a[0],v=b[1]-a[1],t=u*x+v*z
  if(t<0||t>len*len)return Infinity
  return Math.abs(u*z-v*x)/len
}
export function traceStep(p,next){
  const log=p.prints
  if(!log)return
  if(next.deck){log.length=0;return}
  const q=[next.e,next.n,next.h],a=log.at(-2),b=log.at(-1)
  // Keep the last step as a live tip. Straight stretches need no more
  // than one sample per metre. Curves and reversals keep their bends.
  if(a&&(gap(a,b)<.13||gap(a,q)<1&&sideways(a,b,q)<.00002)){
    log[log.length-1]=q
  }else{
    if(log.length===32768){
      // A long expedition can go round the island several times.
      // Coarsen its earlier half in memory, retaining the start and end.
      let j=1
      for(let i=2;i<log.length/2;i+=2)log[j++]=log[i]
      log.copyWithin(j,log.length/2);log.length=j+log.length/2
    }
    log.push(q)
  }
}
export function retrace(p){
  if(!p||p.deck||!p.prints?.length)return null
  const [e,n]=p.prints[0]
  if(Math.hypot(e-p.e,n-p.n)<1.6)return null
  // Erase a loop only at a repeated footprint. Include height so a deck
  // and the ground beneath it can never become a spurious connection.
  const seen=new Map(),line=[]
  const key=([x,z,h])=>Math.round(6*x)+','+Math.round(6*z)+','+Math.round(5*h)
  for(const q of p.prints){
    const k=key(q),i=seen.get(k)
    if(i!==undefined){
      while(line.length>i+1)seen.delete(key(line.pop()))
    }else{
      seen.set(k,line.length)
      line.push(q)
    }
  }
  // Reduce arrow changes on a straight road. Reject a shortcut as soon
  // as it misses a recorded step by 4 cm, including on switchbacks.
  const path=[],legs=[]
  for(let i=line.length-1;i>0;){
    let j=i-1
    while(j>0&&i-j<48){
      let pass=true
      for(let k=j;k<i;k++)if(sideways(line[i],line[k],line[j-1])>.04){pass=false;break}
      if(!pass)break
      j--
    }
    path.push(line[j].slice(0,2))
    // Guidance shortens the front of path as we walk. Index the original
    // heights from home outwards so previews and the live route can share
    // them without shifting a second, mutable array in lockstep.
    legs.push(line.slice(j,i+1))
    i=j
  }
  return path.length?{e,n,name:'回家',returning:true,path,legs:legs.reverse()}:null
}
