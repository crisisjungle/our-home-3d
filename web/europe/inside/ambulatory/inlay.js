// The aisle turns twice near the sanctuary. In Gerda Arendt's photo
// the same red shell occurs 3 times, along the lower edge of the
// banner case. The bedding therefore follows the angled masonry.
// scripts/europe/ambulatory/rosario.py fits U,D from the glazing axis.
import deduction from './dedication.json'
const [middleDepth,pitchAcross,pitchAlong]=deduction.floor
const axis=deduction.tablet[0]
const s=Math.sin(.739896981),c=Math.cos(.739896981)
const origin=[144.724-1.28*s,13.6825-1.28*c]
const a=-.02362978,S=Math.sin(a),C=Math.cos(a)
function pointOnFloor(u,d,side,y=0){
  const x=1.81094178+u*C-d*S,z=2.84736226+u*S+d*C
  return [origin[0]-c*x-s*z,y,side*(origin[1]+s*x-c*z)]
}
// Keep the small hatch flush with the sloping field. Clip the marble at
// its edges instead of relying on polygon offset or stacked decals.
function clip(poly,axis,cut,sign){
  const out=[]
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length]
    const a=sign*(p[axis]-cut),b=sign*(q[axis]-cut)
    if(a>=0)out.push(p)
    if((a<0&&b>0)||(a>0&&b<0))out.push(p.map((v,j)=>v+(q[j]-v)*a/(a-b)))
  }
  return out
}
function fill(k,poly,surface,fn,tint){
  for(let i=2;i<poly.length;i++){
    const a=poly[0],b=poly[i-1],c=poly[i]
    k.grid(surface,1,1,(u,v)=>fn(...(v?c:u?b:a)),tint)
  }
}
function hatch(k){
  const x=1.81,z=-1.683
  const point=(u,d,m)=>pointOnFloor(u,d,1,m)
  const beam=(u,d,w,h,m,g,color,mat='stone')=>{
    const p=point(u,d,m)
    k.box(mat,...p,w,g,h,color,Math.PI-.739896981+a)
  }
  k.grid('bottola',1,1,(u,v)=>[...point(x+.712*(u-.5),z+.702*(v-.5),0),u,1-v,1.116])
  for(const b of [-1,1]){
    const u=x+b*.239
    beam(u,z+.015,.081,.037,.0001,.0031,0x443830,'iron')
    beam(u,z+.012,.05,.009,.0032,.0031,0x614d31,'alloy')
    for(const v of [-1,1])beam(u+v*.026,z+.017,.009,.013,.003,.002,0x615943,'alloy')
  }
}
export function eastFloor(k){
  const x0=135.4,x1=151.6
  const slope=(7.421359-4.1)/(149.684-140)
  const line=x=>4.1+(x-140)*slope
  const width=.591*Math.hypot(1,slope)
  for(const side of [-1,1]){
    const shape=[[x0,line(x0)+width],[x0,19.34],[x1,19.34],[x1,line(x1)+width]]
    const field=(u,d)=>[...pointOnFloor(u,d,side),.25+u/3.51488388,.75-d/3.5082367,1]
    const inclined=shape.map(([x,z])=>{
      const dx=x-origin[0],dz=z-origin[1]
      return [-dx*c+dz*s,-dx*s-dz*c]
    })
    const floor=clip(inclined,1,.473,1).map(([u,d])=>[(u-1.81094178)*C+(d-2.84736226)*S,
      (d-2.84736226)*C-(u-1.81094178)*S])
    // Below the glass only half the quatrefoils remain visible. Rectified
    // image corners y=215..246 on the 1800-pixel proof in apsefloor.py.
    fill(k,clip(inclined,1,.473,-1),'runner',(u,d)=>[
      origin[0]-u*c-d*s,0,side*(origin[1]+u*s-d*c),.5+d/1.074,.25+(u-1.716)/1.752,1])
    if(side>0){
      let inside=floor
      for(const [axis,value,sign] of [[0,1.454,1],[0,2.166,-1],[1,-2.034,1],[1,-1.332,-1]]){
        fill(k,clip(inside,axis,value,-sign),'acanthus',field)
        inside=clip(inside,axis,value,sign)
      }
      hatch(k)
    }else{
      fill(k,floor,'acanthus',field)
    }
    // The quatrefoils on the strip follow the line between two piers,
    // not the axis of the nave. North band visible in the film at 38:12.
    k.grid('runner',1,1,(u,v)=>{
      const x=x0+(x1-x0)*v
      return [x,0,(line(x)+(2*u-1)*width)*side,u,.25+(x-140)*Math.hypot(1,slope)/1.768,1]
    })
    // 37:56, the acanthus rosette is directly in front of the lamp.
    // A trapezoid cannot be mapped to a rectangle by linear UVs at
    // its four corners. Both coordinates below are affine in world X/Z.
    k.grid('acanthus',2,3,(u,v)=>{
      const x=x0+(x1-x0)*v,z=side*(line(x)-width)*u
      return [x,0,z,.25+(z-axis)/(2*pitchAcross),.75+(x-149.684+middleDepth)/(2*pitchAlong),1]
    })
  }
}
