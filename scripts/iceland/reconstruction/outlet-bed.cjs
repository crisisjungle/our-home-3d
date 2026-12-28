// Basalt, supporting wing walls, and the half-metre ground grid behind
// the ledge. Use the same ground diagonal as the rendered terrain.
module.exports=function outletBed({ground,object},low,high,north,cols,rows){
  const triangles=[]
  function add(a,b,c){
    // All coordinates below are east, north, height in metres.
    for(let k=0;k<3;k++){
      if(Math.max(a[k],b[k],c[k])<low[k]||Math.min(a[k],b[k],c[k])>high[k])return
    }
    triangles.push(...a,...b,...c)
  }
  for(const name of ['河床','翼墙']){
    const g=object(name).geometry,t=g.index.array,{position:q,soil}=g.attributes
    const vertex=i=>[-q.getX(i),q.getZ(i),q.getY(i)]
    for(let i=0;i<t.length;i+=3){
      if(soil&&soil.getW(t[i])>2.5)continue
      add(vertex(t[i]),vertex(t[i+1]),vertex(t[i+2]))
    }
  }
  const point=(e,n)=>[e,n,ground.elevation(e,n)]
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const e=i*.5,n=north-j*.5
    const a=point(e,n),b=point(e+.5,n),c=point(e,n-.5),d=point(e+.5,n-.5)
    add(a,c,b);add(c,d,b)
  }
  return triangles
}
