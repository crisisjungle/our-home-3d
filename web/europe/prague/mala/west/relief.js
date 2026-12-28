import {mix} from '../../vitus/mesh.js'
import rects from './rects.json'

const unit=u=>Math.min(1,Math.max(0,u))
export const mint=[.443,.569,.446]
export const pine=[.267,.377,.338]
export const slot=(name,s,t)=>{
  const [x,y,w,h]=rects[name]
  return [(x+.5+(w-1)*unit(s))/1536,(y+.5+(h-1)*unit(t))/1280]
}

export function patch(b,name,F,l,r,lo,hi,d,shade){
  b.grid('westParts',1,1,(s,t)=>F(mix(l,r,s),mix(lo,hi,t),d),
    (s,t)=>slot(name,s,1-t),shade)
}

// Project each reveal and its mouldings in the same rectified image as
// the masonry. A window sits behind the wall opening on all four sides.
export function relief(b,key,F,uv,d=0){
  function panel(a,c,lo,hi,depth=0,shade=1){
    if(c-a<1e-5||hi-lo<1e-5)return
    b.grid(key,Math.ceil((c-a)/1.25),Math.ceil((hi-lo)/1.5),
      (s,t)=>F(mix(a,c,s),mix(lo,hi,t),d+depth),
      (s,t)=>uv(mix(a,c,s),mix(lo,hi,t)),shade)
  }
  function border(a,c,lo,hi,u,v,light=.659){
    for(const x of [a,c]){
      b.grid(key,1,1,(s,t)=>F(x,mix(lo,hi,t),mix(u,v,s)+d),
        (s,t)=>uv(x,mix(lo,hi,t)),light)
    }
    for(const y of [lo,hi]){
      b.grid(key,Math.ceil((c-a)/1.25),1,(s,t)=>F(mix(a,c,s),y,mix(u,v,t)+d),
        s=>uv(mix(a,c,s),y),y===hi?.907:light)
    }
  }
  function plate(a,c,lo,hi,depth,shade=1){
    panel(a,c,lo,hi,depth,shade)
    border(a,c,lo,hi,0,depth)
  }
  function windows(a,c,lo,hi,pairs,depth=.162,bars=3){
    let cursor=a
    for(const [l,r,n=bars] of pairs){
      panel(cursor,l,lo,hi)
      plate(l,r,lo,hi,-depth,.894)
      const width=n>1?.038:.023
      for(let j=0;j<=n;j++){
        const x=mix(l,r,j/n)
        b.prism('sash',F,x-width,x+width,lo,hi,d-depth-.011,d-depth+.083,.956)
      }
      const y=mix(hi,lo,.329)
      b.prism('sash',F,l,r,y-.029,y+.029,d-depth-.013,d-depth+.057,.927)
      b.prism('opal',F,l-.087,r+.092,lo-.073,lo+.011,d-depth,d+.128,.832)
      cursor=r
    }
    panel(cursor,c,lo,hi)
  }
  return {panel,border,plate,windows}
}
