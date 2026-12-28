// East transept wall. The local U axis runs right in a front view (south),
// D projects towards a visitor, Y is measured from the cathedral paving.
export const both=[-1,1],pi=Math.PI,tau=2*pi
export const ivory=0xdccdb7,soft=0xb3a390,shadow=0x736353,rust=0x8b5745,black=0x302725
export const mix=(a,b,t)=>a+(b-a)*t
export const clamp=t=>Math.max(0,Math.min(1,t))
export function station(k,z,mat,plates,gain=1.47){
  const point=(u,y,d)=>[116.8-d,y,z+u]
  function block(a,b,y,Y,back,d,col=soft,key='dusk'){
    const [x,,Z]=point((a+b)*.5,y,(back+d)*.5)
    if(key!=='dusk'||(col&255)<0x4c){
      k.box(key,x,y,Z,d-back,Y-y,b-a,col)
      return
    }
    // A small neutral sample from the continuous arris at the left of
    // Dall'Orto 3389. The larger coursed stone material has mortar joints
    // unsuitable for the returns of the projecting entablature.
    const p=(l,t,z)=>point(l,t,z)
    const bottom=[p(a,y,d),p(b,y,d),p(b,y,back),p(a,y,back)]
    const top=[p(a,Y,d),p(b,Y,d),p(b,Y,back),p(a,Y,back)]
    const face=(a,b,c,d,w,h,g)=>{
      const s=Math.min(.987,w/.83),t=Math.min(.987,h/.96)
      const u0=(1-s)*Math.abs(Math.sin(x*1.31+Z)),v0=(1-t)*Math.abs(Math.cos(y*3.3+x))
      k.grid('teclaVein',1,1,(u,v)=>[
        ...a.map((q,i)=>mix(mix(q,b[i],u),mix(d[i],c[i],u),v)),u0+s*u,v0+t*v,g*(.92+.16*v)
      ],col)
    }
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(bottom[i],bottom[j],top[j],top[i],i%2?d-back:b-a,Y-y,i===0?1.47:1.063)
    }
    face(...top,b-a,d-back,1.257)
    face(...bottom.reverse(),b-a,d-back,.77)
  }
  function rib(pts,r,col=soft,key='dusk',n=7){
    k.rib(key,pts.map(p=>point(...p)),r,col,n)
  }
  function ring(x,y,d,w,h,r,col=soft,mat='dusk',count=19,sides=5){
    rib(Array.from({length:count+1},(_,j)=>[x+Math.cos(tau*j/count)*w,y+Math.sin(tau*j/count)*h,d]),r,col,mat,sides)
  }
  function lathe(x,d,profile,col,key='dusk',n=12){
    k.lathe(key,116.8-d,z+x,profile,n,col)
  }
  function at(key,x,y,d,u=x,v=y,l=1){
    const [left,bottom,right,top,U,V,W,H]=plates[key]
    return [...point(x,y,d),U+W*clamp((u-left)/(right-left)),V+H*clamp((v-bottom)/(top-bottom)),l*gain]
  }
  function face(key,a,b,y,Y,d,source=[a,b,y,Y],lum=1){
    const [left,right,lo,hi]=source
    k.grid(mat,1,1,(u,v)=>at(key,mix(a,b,u),mix(y,Y,v),d,mix(left,right,u),mix(lo,hi,v),lum))
  }
  function panel(key,a,b,y,Y,back,d,source,lum){
    block(a,b,y,Y,back,d-.008)
    face(key,a,b,y,Y,d,source,lum)
  }
  // Stack of mouldings, each with a separate return and shadow reveal.
  // [bottom, top, maximum projection, colour, increment to half-width]
  function courses(x,r,back,rows){
    for(const [y,Y,d,c,extra=0] of rows)block(x-r-extra,x+r+extra,y,Y,back,d,c)
  }
  function surround(x,y,d,w,h,r=.024,col=ivory){
    for(const s of both){
      const X=x+s*w*.5
      block(X-r,X+r,y-r,y+h+r,d-r,d+r,col)
      const Y=y+(s+1)*.5*h
      block(x-w*.5,x+w*.5,Y-r,Y+r,d-r,d+r,col)
    }
  }
  // Two profiles describe the underside and the top of a raked piece.
  // Profiles may be straight or curved, with a clean end on a broken arch.
  function rake(a,b,low,high,back,d,col=soft,n=1,key=null,lum=1){
    const P=(u,v,t)=>{
      const x=mix(a,b,u),y=mix(low(u),high(u),v),f=mix(back,d,t)
      return key&&t===1?at(key,x,y,d,x,y,lum):[...point(x,y,f),u,v]
    }
    k.grid(key?mat:'dusk',n,1,(u,v)=>P(u,v,1),key?0xffffff:col)
    for(const s of [0,1]){
      k.grid('dusk',n,1,(u,v)=>[...P(u,s,v).slice(0,3),u,v],col)
      k.grid('dusk',1,1,(u,v)=>[...P(s,v,u).slice(0,3),u,v],col)
    }
  }
  function oval(x,y,d,w,h,t,col=ivory,key='dusk',n=10,m=6){
    k.grid(key,n,m,(u,v)=>{
      const a=(v-.5)*pi,r=Math.cos(a)
      return [...point(x+w*r*Math.sin(tau*u),y+h*Math.sin(a),d+t*r*Math.cos(tau*u)),u,v]
    },col)
  }
  return {k,z,mat,plates,gain,point,block,rib,ring,lathe,at,face,panel,courses,surround,rake,oval}
}
