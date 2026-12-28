// A roof and an arcade can occupy the same plan position. Keep separate
// samples of the airspace envelope and the walkable floor. Coordinates
// and results are local to this museum, not to the cathedral's threshold.
export function navigation(unit=3,width=439,heightMetres=492,originX=-209,originZ=-274){
  const w=width*unit,h=heightMetres*unit
  const skyline=new Float32Array(w*h),floor=new Float32Array(w*h).fill(-1)
  const obstacles=new Uint8Array(w*h)
  const U=x=>(x-originX)*unit,V=z=>(z-originZ)*unit
  function index(x,z){
    const u=Math.floor(U(x)),v=Math.floor(V(z))
    return u<0||v<0||u>=w||v>=h?-1:v*w+u
  }
  function record(g,walk){
    const xyz=g.attributes.position.array,ix=g.index.array
    function trace(x,z,y,u,v,k){
      const steps=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-z))*1.33)||1
      for(let j=0;j<=steps;j++){
        const t=j/steps,i=Math.floor(x+(u-x)*t)+w*Math.floor(z+(v-z)*t)
        if(y+(k-y)*t>skyline[i])skyline[i]=y+(k-y)*t
      }
    }
    for(let j=0;j<ix.length;j+=3){
      const a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3
      const x=U(xyz[a]),z=V(xyz[a+2]),u=U(xyz[b]),v=V(xyz[b+2]),p=U(xyz[c]),q=V(xyz[c+2])
      const y=xyz[a+1],m=xyz[b+1],n=xyz[c+1]
      const x0=Math.floor(Math.min(x,u,p)),x1=Math.floor(Math.max(x,u,p))
      const z0=Math.floor(Math.min(z,v,q)),z1=Math.floor(Math.max(z,v,q))
      const y0=Math.min(y,m,n),y1=Math.max(y,m,n)
      const dx=u-x,dz=v-z,s=p-x,t=q-z,d=dx*t-dz*s
      const blocks=!walk&&y0<2&&y1>.26
      if(blocks){
        const steps=Math.ceil(Math.max(x1-x0,z1-z0)*1.7)||1
        for(let k=0;k<=steps;k++){
          const l=k/steps
          obstacles[Math.floor(x+l*dx)+w*Math.floor(z+l*dz)]=1
          obstacles[Math.floor(x+l*s)+w*Math.floor(z+l*t)]=1
          obstacles[Math.floor(p+l*(u-p))+w*Math.floor(q+l*(v-q))]=1
        }
      }
      if(Math.abs(d)<.05){
        if(!walk){
          trace(x,z,y,u,v,m);trace(u,v,m,p,q,n);trace(p,q,n,x,z,y)
        }
        continue
      }
      for(let l=z0;l<=z1;l++)for(let k=x0;k<=x1;k++){
        const a=k+.5-x,b=l+.5-z
        const e=(a*t-b*s)/d,f=(b*dx-a*dz)/d
        if(e<-.001||f<-.001||e+f>1.001)continue
        const i=l*w+k,r=y+e*(m-y)+f*(n-y)
        if(r>skyline[i])skyline[i]=r
        if(walk&&r>floor[i])floor[i]=r
        if(blocks&&r>.26&&r<2)obstacles[i]=1
      }
    }
  }
  function height(x,z){return skyline[index(x,z)]??0}
  function blocked(x,z){
    const i=index(x,z)
    return i>=0&&!!(obstacles[i]||obstacles[i+1]||obstacles[i-1]||obstacles[i+w]||obstacles[i-w])
  }
  function approach(x,z){
    const i=index(x,z)
    return i<0||floor[i]<0||blocked(x,z)?null:floor[i]
  }
  // Leaves are modelled around their own hinge, the sanctuary supplies
  // its own detailed walk test. Neither uses the plaza terrain grid.
  function register(g,kind,tier,hinge){
    if(tier<=0&&!hinge&&kind!=='hall')record(g,kind==='floor'||kind==='pavement')
  }
  return {record,register,height,approach,blocked}
}
