// Called with the actual assembled rock from iceland-water.cjs. The
// underside and the moss can overlap in plan. At this wall the direction
// of support is west. Test the indexed triangles in the north/up plane.
const assert=require('node:assert/strict')
module.exports=function checkMoss({attributes:{position:p,weather:w},index:{array:tri}}){
  const parent=new Map(),bin=new Map(),contact=new Set()
  const cell=(n,h)=>4096*Math.floor(10*h)+Math.floor(10*n)
  let bases=0,tips=0
  for(let i=0;i<w.count;i++){
    if(w.getW(i)<288||w.getW(i)>289)continue
    parent.set(i,i)
    if(w.getY(i)>.5){
      bases+=w.getW(i)===288
      tips+=w.getW(i)===289
    }else{
      const k=cell(p.getZ(i),p.getY(i))
      if(!bin.has(k))bin.set(k,[])
      bin.get(k).push(i)
    }
  }
  function find(i){
    while(parent.get(i)!==i){
      parent.set(i,parent.get(parent.get(i)))
      i=parent.get(i)
    }
    return i
  }
  for(let j=0;j<tri.length;j+=3){
    const a=tri[j],b=tri[j+1],c=tri[j+2]
    if(parent.has(a)){
      assert(parent.has(b)&&parent.has(c),'Moss triangle spans materials')
      parent.set(find(b),find(a))
      parent.set(find(c),find(a))
      continue
    }
    if(w.getW(a)<32||w.getW(a)>=64||p.getZ(a)<-15||p.getZ(a)>-10)continue
    const n=p.getZ(a),h=p.getY(a),x=p.getX(a)
    const bn=p.getZ(b)-n,bh=p.getY(b)-h,cn=p.getZ(c)-n,ch=p.getY(c)-h
    const det=bn*ch-bh*cn
    if(Math.abs(det)<1e-11)continue
    const right=Math.floor(10*(n+Math.max(0,bn,cn))),top=Math.floor(10*(h+Math.max(0,bh,ch)))
    for(let k=Math.floor(10*(n+Math.min(0,bn,cn)));k<=right;k++)
      for(let l=Math.floor(10*(h+Math.min(0,bh,ch)));l<=top;l++){
        const list=bin.get(4096*l+k)
        if(!list)continue
        for(const i of list){
          const u=p.getZ(i)-n,v=p.getY(i)-h
          const s=(u*ch-v*cn)/det,t=(v*bn-u*bh)/det
          if(s<0||t<0||s+t>1)continue
          const depth=p.getX(i)-x-(p.getX(b)-x)*s-(p.getX(c)-x)*t
          if(depth>=0&&depth<.18)contact.add(i)
        }
      }
  }
  const roots=new Set(Array.from(parent.keys(),find)),touching=new Set(Array.from(contact,find))
  assert(roots.size>=8&&roots.size<40,'Missing or fragmented patches on the undercut')
  assert.equal(roots.size,touching.size,'Floating moss or unattached strand')
  assert(bases>=4*80&&tips===bases&&tips%4===0,'Truncated strands below the rock lip')
  console.log('Upper bank',roots.size,'rooted patches,',tips/4,'strands,',contact.size,'contacts')
}
