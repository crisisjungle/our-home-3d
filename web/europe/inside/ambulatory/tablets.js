import tex from './apseTablets.json'
// Coordinates are measured along a bay, from the glazing axis, looking
// out from the choir. A positive depth comes towards the spectator.
const lerp=(a,b,t)=>a+(b-a)*t
export const ivory=0xe2d6c6, earth=0x978778, pale=0xd5c5b3, bronze=0x74543c, brass=0xcba66a, iron=0x423a33
export function tablets(k,a,point,tiles=tex,key='apseTablets'){
  const g=(x,y,d=0)=>point(x,y,1.28+d)
  const box=(x,y,d,w,h,t,c=ivory,m='stone')=>k.box(m,...g(x,y,d),w,h,t,c,Math.PI-a)
  const bar=(m,path,r,col,n=8)=>k.rib(m,path.map(v=>g(...v)),r,col,n)
  function paint(id,x,y,d,w,h,c=0xffffff,m=key){
    k.panel(m,...g(x,y,d),w,h,Math.PI-a,c,id?tiles[id]:undefined)
  }
  const uv=(id,u,v)=>{
    const [w,h,x,y]=tiles[id]
    return [x+w*u,y+h*v]
  }
  // Reproject a photo ONLY onto corresponding visible stone. Each layer's
  // hidden return uses its actual edge, stepped away from the front.
  function drape(id,N,M,shape){
    k.grid(key,N,M,(u,v)=>{
      const [x,y,d,s,t,f=1]=shape(u,v)
      return [...g(x,y,d),...uv(id,s,t),f]
    })
  }
  function carve(id,map){
    const sample=(x,y,z,gain=1,px=x,py=y)=>map(x,y,z,gain,px,py)
    const mesh=(w,h,p)=>drape(id,w,h,(u,v)=>sample(...p(u,v)))
    const trace=(points,r,col,m,n)=>bar(m,points.map(q=>sample(...q).slice(0,3)),r,col,n)
    function surface(p0,p1,q0,q1,depth,face=1){
      mesh(1,1,(u,v)=>[lerp(p0,p1,u),lerp(q1,q0,v),depth,face])
    }
    // A profile in guide pixels. The depth is in metres.
    function pierced(rows,d,bord,bulge=0,N=16,gain=1,sideShade=.755){
      const R=rows.length-1
      const at=(u,v)=>{
        const [y,l,r,offset=0,curve=bulge]=rows[Math.round(R*(1-v))]
        const s=Math.sin(u*Math.PI),x=lerp(l,r,u),c=Math.cos(u*Math.PI)
        const [dz,g]=typeof curve==='function'?curve(u,y):[curve*s,1]
        return [x,y,d+offset+dz,g*gain*(.836+.164*s-.066*c)]
      }
      mesh(N,R,at)
      // Close the contours, but do not cap them by a floating full plate.
      if(bord!==null){
        for(const u of [0,1])mesh(2,R,(t,v)=>{
          const [x,y,z]=at(u,v)
          const q=u?t:1-t
          return [x,y,lerp(z,bord,q),gain*sideShade*(1-.3*q)]
        })
        for(const v of [0,1])mesh(N,2,(u,t)=>{
          const [x,y,z]=at(u,v)
          const q=v?t:1-t
          return [x,y,lerp(z,bord,q),gain*sideShade*(1-.3*q)]
        })
      }
    }
    return {mesh,pierced,surface,sample,trace}
  }
  function lamp(u,y,d,angle=.5){
    const plate=iron,barrel=0x453e36
    box(u,y,d-.132,.088,.162,.059,plate,'iron')
    bar('iron',[[u,y,d-.131],[u+.056,y,d-.042],[u+.064,y,d+.027]],.021,barrel)
    const dx=Math.sin(angle),dz=Math.cos(angle)
    const basis=(x,dy,dist)=>[u+x*dz+dist*dx,y+dy,d-x*dx+dist*dz]
    for(const [w,r,m,c] of [[-.048,.076,'iron',plate],[.045,.083,'iron',barrel],[.055,.068,'lit',0xffedc8]]){
      k.grid(m,16,1,(t,v)=>{
        const z=w+(m==='lit'?.003:(w<0?.093:.01))*v
        const p=t*Math.PI*2,R=r*(m==='lit'?1-v:1)
        return g(...basis(Math.cos(p)*R,Math.sin(p)*R,z))
      },c)
    }
    bar('iron',[basis(0,0,-.093),basis(0,0,-.047)],.066,plate,12)
  }
  return {g,box,bar,paint,uv,drape,carve,lamp}
}
