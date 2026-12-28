// Cross sections traced on photographs of the sculptures. Use the same
// image coordinates for projection and for the perimeter of each section.
// Clamping the depth avoids inflating an arm or a fold to the body's girth.
export function relief(b,photo,size,rows,origin,anchor,scale,depth,back,brightness=1,round=.72){
  const [w,h]=size,[x,y,z]=origin,[u,v]=anchor
  const range=[-1,-.91,-.63,-.32,0,.32,.63,.91,1]
  const section=([py,a,c,k=1])=>{
    const r=(c-a)*.5,base=(a+c)*.5,d=Math.min(depth,r*scale*.92)
    return range.map(t=>{
      const px=base+r*t
      return {
        p:[x-d*Math.sqrt(1-t*t)*k,y+(v-py)*scale,z+(px-u)*scale],
        uv:[px/w,1-py/h],
      }
    })
  }
  const rear=([q,h,z])=>[x+.032+(x-q)*round,h,z]
  let prev
  for(let j=0;j<rows.length;j++){
    const next=section(rows[j])
    if(prev){
      for(let i=1;i<range.length;i++){
        const face=[prev[i-1],prev[i],next[i],next[i-1]]
        b.surface(face.map(a=>a.p),photo,face.map(a=>a.uv),brightness)
        b.surface(face.map(a=>rear(a.p)).reverse(),back)
      }
      const a=prev[0].p,c=prev.at(-1).p,d=next.at(-1).p,e=next[0].p
      for(const [s,t]of [[a,e],[d,c]])b.surface([s,t,rear(t),rear(s)],back)
    }
    if(!j||j===rows.length-1){
      for(let i=1;i<range.length;i++){
        const a=next[i-1].p,c=next[i].p
        b.surface([a,c,rear(c),rear(a)],back)
      }
    }
    prev=next
  }
}
