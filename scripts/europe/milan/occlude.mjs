// Deterministic per-vertex diffuse visibility for stone and bronze.
import {GLASS,FRONT,DOOR,APSE} from '../../../web/europe/milan/stone.js'

export function bake(g,large=false,levels=5,samples=Number(process.env.MILAN_SAMPLES)||40){
  const pos=g.attributes.position.array
  const n=pos.length/3
  const idx=g.index.array,normal=g.attributes.normal.array
  const surface=g.attributes.milanUv?.array
  const normalScale=normal.BYTES_PER_ELEMENT===1?125:1
  const width=large?1760:744
  const x=new Float32Array(n),y=new Float32Array(n),z=new Float32Array(n)
  const vis=new Float32Array(n),total=new Float32Array(n)
  const field=new Float32Array(width*width)
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
  for(let m=0;m<samples;m++){
    const a=m*Math.PI*(3-Math.sqrt(5)),cs=Math.cos(a),sn=Math.sin(a)
    const u=1-2*(m+.5)/samples,r=Math.sqrt(1-u*u)
    const dx=cs*r,dy=u,dz=sn*r
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
    for(let j=0;j<n;j++){
      const p=pos[j*3],q=pos[j*3+1],t=pos[j*3+2]
      x[j]=p*sn-t*cs
      y[j]=-p*cs*u+q*r-t*sn*u
      z[j]=dx*p+dy*q+dz*t
      x0=Math.min(x0,x[j]);x1=Math.max(x1,x[j])
      y0=Math.min(y0,y[j]);y1=Math.max(y1,y[j])
    }
    const scale=(width-4)/Math.max(x1-x0,y1-y0)
    for(let j=0;j<n;j++){
      x[j]=2+(x[j]-x0)*scale
      y[j]=2+(y[j]-y0)*scale
    }
    field.fill(-1e8)
    for(let j=0;j<idx.length;j+=3){
      const i=idx[j],k=idx[j+1],l=idx[j+2]
      const px=x[i],py=y[i],pz=z[i]
      const xLow=Math.ceil(Math.min(px,x[k],x[l])),xHigh=Math.floor(Math.max(px,x[k],x[l]))
      const yLow=Math.ceil(Math.min(py,y[k],y[l])),yHigh=Math.floor(Math.max(py,y[k],y[l]))
      if(xLow>xHigh||yLow>yHigh)continue
      const ax=x[k]-px,ay=y[k]-py,az=z[k]-pz
      const bx=x[l]-px,by=y[l]-py,bz=z[l]-pz
      const d=ax*by-bx*ay
      if(Math.abs(d)<.0001)continue
      const du=by/d,dv=-ay/d
      for(let h=yLow;h<=yHigh;h++){
        let t=((xLow-px)*by-(h-py)*bx)/d
        let s=((h-py)*ax-(xLow-px)*ay)/d
        for(let c=xLow;c<=xHigh;c++,t+=du,s+=dv){
          if(t<0||s<0||t+s>1)continue
          const depth=pz+t*az+s*bz,j=h*width+c
          if(depth>field[j])field[j]=depth
        }
      }
    }
    const bias=.94/scale
    for(let j=0;j<n;j++){
      const f=normal[j*3]*dx+normal[j*3+1]*dy+normal[j*3+2]*dz
      if(f<=0)continue
      const weight=(.68+.32*dy)*f
      total[j]+=weight
      const depth=field[Math.round(y[j])*width+Math.round(x[j])]-z[j]
      if(depth>bias*normalScale/f)vis[j]+=weight
    }
  }
  const r=new Uint8Array(n)
  for(let j=0;j<n;j++){
    const s=surface?surface[3*j+2]:-1
    if(!total[j]||s===GLASS||s===FRONT||s===DOOR||s>=APSE&&s<APSE+3)continue
    r[j]=Math.round(levels*clamp(vis[j]/total[j],0,1))
  }
  return r
}

