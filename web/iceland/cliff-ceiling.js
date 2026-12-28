// Use triangle ceilings over plan cells, including the return to terrain.
// Centre sampling alone misses near-vertical faces and hanging lips.
export function cliffCeiling(positions,indices,x0,y0,nx,ny){
  const size=8,roof=new Float32Array(nx*ny)
  const x=i=>Math.floor((-positions[i]-x0)*size)
  const y=i=>Math.floor((positions[i+2]-y0)*size)
  for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
    const ax=x(a),ay=y(a),bx=x(b),by=y(b),cx=x(c),cy=y(c)
    const x1=Math.min(ax,bx,cx),x2=Math.max(ax,bx,cx),y1=Math.min(ay,by,cy),y2=Math.max(ay,by,cy)
    if(x1<0||y1<0||x2>=nx||y2>=ny)throw Error('Cliff outside its survey bounds')
    const z=Math.max(positions[a+1],positions[b+1],positions[c+1])
    for(let j=y1;j<=y2;j++)for(let k=x1;k<=x2;k++){
      const l=j*nx+k
      if(z>roof[l])roof[l]=z
    }
  }
  return (e,n)=>{
    const i=Math.floor((e-x0)*size),j=Math.floor((n-y0)*size)
    return i<0||j<0||i>=nx||j>=ny?0:roof[j*nx+i]
  }
}
