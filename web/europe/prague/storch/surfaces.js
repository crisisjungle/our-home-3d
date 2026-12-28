import {mix,TAU} from '../vitus/mesh.js'
import {texture,mortar,slate,grey,dye,brass,pale} from './frame.js'

// Return actual thickness to the profiles. Every cornice arris uses
// the same wall UV on both sides of the depth change. This is visible
// from the café side of the square where the quoins overlap the glass.
export function surfaces(b,f,tint){
  const point=q=>f(...q)
  const uv=([u,y])=>f.uv(u,y)
  function face(a,c,d,e,t=1){
    const v=[a,c,d,e]
    b.face('front',...v.map(point),t,v.map(uv))
  }
  function panel(l,r,lo,hi,z=0,t=1){
    face([l,lo,z],[r,lo,z],[r,hi,z],[l,hi,z],t)
  }
  function patch(key,l,r,lo,hi,z,t=1,u0=0,u1=1,v0=0,v1=1){
    b.face('front',f(l,lo,z),f(r,lo,z),f(r,hi,z),f(l,hi,z),t,
      [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(a=>texture(key,...a)))
  }
  function line(l,r,profile,t=1){
    for(let i=1;i<profile.length;i++){
      const [lo,a]=profile[i-1],[hi,c,s=1]=profile[i]
      face([l,lo,a],[r,lo,a],[r,hi,c],[l,hi,c],s*t)
      for(const u of [l,r]){
        b.face('work',f(u,lo,-.031),f(u,lo,a),f(u,hi,c),f(u,hi,-.031),dye(tint,s*.92))
      }
    }
  }
  function belt(l,r,y,h,z=.2,t=1){
    line(l,r,[[y,0],[y+h*.189,z*.37,.78],[y+h*.48,z*.46],[y+h*.757,z,.72],[y+h,z],[y+h,.013,1.12]],t)
  }
  // y, left edge, right edge, offset. Repeated levels give an exposed
  // stone return, not an interpolated slope across a horizontal step.
  function shape(q,back=-.335){
    for(let i=1;i<q.length;i++){
      const [lo,a,c,g=0]=q[i-1],[hi,d,e,j=g]=q[i]
      if(hi>lo){
        face([a,lo,g],[c,lo,g],[e,hi,j],[d,hi,j])
        b.face('work',f(c,lo,back),f(a,lo,back),f(d,hi,back),f(e,hi,back),dye(tint,.88))
      }
      b.face('work',f(a,lo,back),f(a,lo,g),f(d,hi,j),f(d,hi,back),dye(tint,.912))
      b.face('work',f(c,lo,g),f(c,lo,back),f(e,hi,back),f(e,hi,j),dye(tint,.962))
    }
    const [h,a,c,z=0]=q.at(-1)
    if(c-a>.003)b.face('work',f(a,h,z),f(c,h,z),f(c,h,back),f(a,h,back),tint)
  }
  function edge(x,lo,hi,w,d=.118){
    face([x,lo,0],[x+w*.18,lo,d],[x+w*.18,hi,d],[x,hi,0],.795)
    panel(x+w*.18,x+w*.82,lo,hi,d)
    face([x+w*.82,lo,d],[x+w,lo,0],[x+w,hi,0],[x+w*.82,hi,d],.822)
  }
  function light(x,lo,hi,w,trim=.105,sill=.135){
    const a=x-w*.5,c=x+w*.5
    // Raised dressed stone reveals around the original photographic
    // glass. Normals change at sills and projecting architraves.
    edge(a-trim,lo,hi+trim,trim,.081)
    edge(c,lo,hi+trim,trim,.081)
    line(a-trim,c+trim,[[hi,.004],[hi,.095,.622],[hi+trim,.095],[hi+trim,0]])
    belt(a-trim-.074,c+trim+.074,lo-sill,sill,.205)
  }
  function oval(x,y,r,h,z=.132,w=.043){
    const path=Array.from({length:41},(_,i)=>{
      const a=i*TAU/40
      return f(x+r*Math.cos(a),y+h*Math.sin(a),z)
    })
    b.rail('work',path,w,7,tint)
    b.line('work',f(x,y-h,z*.46),f(x,y+h,z*.46),.018,5,mortar)
    b.line('work',f(x-r,y,z*.46),f(x+r,y,z*.46),.018,5,mortar)
  }
  function rake(l,lo,x,hi,r,thick=.32,z=.23,gap=0){
    for(const [a,c]of [[l,x-gap],[x+gap,r]]){
      const left=a===l
      const Y=u=>mix(lo,hi,(u-(left?l:r))/(x-(left?l:r)))
      const profile=[[-thick,0],[-thick*.57,z*.53],[-thick*.33,z*.597],[-thick*.15,z],[0,z]]
      for(let j=1;j<profile.length;j++){
        const [h,d]=profile[j-1],[v,t]=profile[j]
        face([a,Y(a)+h,d],[c,Y(c)+h,d],[c,Y(c)+v,t],[a,Y(a)+v,t],j===3?.789:1.)
      }
      b.face('work',f(a,Y(a),z),f(c,Y(c),z),f(c,Y(c),-.366),f(a,Y(a),-.366),dye(grey,1.4))
    }
  }
  function orb(x,y,r,h,d=.025,color=slate){
    const [a,c]=f.plan(x,d)
    b.lathe('work',a,y,c,[[0,0],[0,r*1.07],[h*.126,r*1.07],[h*.185,r*.55],[h*.312,r*.514],
      [h*.374,r*.76],[h*.637,r],[h*.801,r*.95],[h*.916,r*.637],[h,0]],12,color)
  }
  function vase(x,y,h,r){
    const [a,c]=f.plan(x,0)
    const q=[[0,1.22],[.117,1.22],[.175,.719],[.232,.725],[.314,1.04],[.397,.916],[.425,.64],
      [.502,.974],[.641,1.207],[.742,1.057],[.824,.576],[.851,.376],[.942,.288],[1.,0]]
    b.lathe('work',a,y,c,q.map(([z,w])=>[z*h,r*w]),15,dye(slate,.74))
  }
  return{f,tint,face,panel,patch,line,belt,shape,edge,light,oval,rake,orb,vase}
}
