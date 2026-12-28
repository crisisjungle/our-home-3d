// Paired buttresses on the west façade, in the same metric frame as
// the bronze gate. +Z is out into the piazza. The south stone profiles
// are read from Auriea's scan. On the north we use the same masonry
// mouldings by symmetry. No carving is mirrored from one side to the other.
import data from './pier-survey.json' with {type:'json'}
import {marble,lintel,trim,shade,CAND,CARVE} from './stone.js'
import {returnNiche} from './niches.js'
import {bearer,corbel} from './west-piers.js'

const [edge1,edge2,recess,stone,upper]=data.bed
const middle=(edge1+edge2)/2
const figures=Object.fromEntries(Object.entries(data.faces).map(([k,q])=>
  [k,{...q,samples:Uint8Array.from(atob(q.grid),s=>s.charCodeAt(0))}]))
export function panelSurvey(k){return figures[k]}
export function height(q,u,v){
  const x=u*q.n,y=v*q.m
  const a=Math.min(q.n-1,Math.floor(x)),b=Math.min(q.m-1,Math.floor(y))
  const at=b*(q.n+1)+a,r=x-a,t=y-b
  const pair=j=>q.samples[j]*(1-r)+q.samples[j+1]*r
  return 3.107+.003*(pair(at)*(1-t)+pair(at+q.n+1)*t)
}

// A profiled stone has returns on both sides. Keep the mostly flat
// profile between two offsets as a single plane, including each drip.
function block(b,s,rows,back=1.468){
  let previous
  for(const [y,l,r,z,col=marble] of rows){
    const a=s>0?l:-r,d=s>0?r:-l
    const next=[[a,y,back],[a,y,z],[d,y,z],[d,y,back]]
    if(previous){
      for(let i=0;i<3;i++)b.face(previous[i],previous[i+1],next[i+1],next[i],col,CAND)
    }else b.face(...next.slice().reverse(),shade,CAND)
    previous=next
  }
  b.face(...previous,trim,CAND)
}

function bars(b,c,y,w,h,z,t,d,mat){
  for(const a of [-1,1]){
    b.box(c+a*(w+t)*.5,y,z-d*.5,t,h,d,mat,CAND)
    b.box(c,y+a*(h+t)*.5,z-d*.5,w+2*t,t,d,mat,CAND)
  }
}
function casework(b,c,q,top,s){
  // Dress the panel opening on all four sides. The plane at the back
  // sits behind the lowest visible depth in the scan, including shadow.
  const z=top?upper:stone
  const {y,w,h}=q
  const low=top?4.728:1.592,high=top?12.247:4.389
  const u=top?1.379:1.207
  const r=w/2+.022
  const l=y-h/2-.023,a=y+h/2+.023,back=top&&q.x<7?3.036:2.618
  const slab=(x1,x2,y1,y2,d)=>b.box((x1+x2)*.5,(y1+y2)*.5,(back+d)*.5,x2-x1,y2-y1,d-back,marble,CAND)
  slab(c-u,c+u,low,l,z)
  slab(c-u,c+u,a,high,z)
  slab(c-u,c-r,l,a,z)
  slab(c+r,c+u,l,a,z)
  slab(c-r,c+r,l,a,3.151)
  bars(b,c,y,w,h,z-.014,.047,.295,lintel)
  bars(b,c,y,w+.094,h+.094,z+.009,.036,.093,trim)
  if(b.level){
    bars(b,c,y,w+.166,h+.166,z-.005,.013,.015,shade)
    bars(b,c,y,w+.192,h+.192,z+.017,.03,.074,marble)
    if(top){
      // Lower inscription under the kneeling figures.
      b.box(c,5.094,z+.042,1.18,.247,.122,marble,CARVE)
      bars(b,c,5.094,1.16,.21,z+.126,.039,.074,trim)
      for(const j of [-1,1]){
        b.box(c+j*.697,5.07,z+.051,.073,.292,.158,lintel,CARVE)
        b.pin(c+j*.735,5.012,z+.122,5.695,.058,.05,trim,5)
      }
    }
  }
  if(top){
    const index=s>0?(q.x<7?2:3):(q.x<7?1:0)
    if(b.level)ornaments(b,c,index)
  }
}
function ornaments(b,c,index){
  // The caryatids project less than the evangelist brackets above.
  b.at(0,0,.553,0,v=>corbel(v,index,c))
  for(const k of [-1,1]){
    const u=c+k*1.205
    b.at(0,0,.425,0,v=>bearer(v,index*2+(k>0?1:0),u))
    b.pin(u,7.735,3.525,4.534,.16,.119,trim,6)
    b.pin(u+k*.145,7.751,3.543,4.507,.073,.057,marble,5)
    b.pin(c+k*.782,6.472,3.567,5.825,.061,.058,trim,7)
  }
  b.box(c,6.621,3.566,1.669,.099,.255,trim,CARVE)
  b.box(c,6.75,3.581,1.709,.145,.27,lintel,CARVE)
}

export function pierPair(b,s){
  const {foot,cap}=data
  // The scan has a thin, sloping fringe where the pavement begins.
  // Continue the first intact stone down to the landing.
  block(b,s,[[0,4.529,11.074,4.051],...foot,[1.663,edge1,edge2,stone]])
  block(b,s,[[4.265,4.829,10.721,3.638],...cap,[4.817,4.817,10.735,3.627]])
  b.box(s*middle,2.957,(recess-.54)*.5,edge2-edge1,2.857,recess+.54,shade,CAND)
  b.box(s*7.888,8.458,2.788,5.762,7.591,.776,marble,CAND)
  b.box(s*7.801,8.458,1.812,5.602,7.591,1.23,marble,CAND)
  returnNiche(b,s)
  // The strip behind the gate jamb continues along the sculpted
  // buttress. The side gate itself remains open in the current view.
  b.box(s*4.627,5.764,.719,1.39,11.528,1.718,marble,CAND)
  b.box(s*10.958,5.37,.784,1.059,10.74,1.598,marble,CAND)
  b.box(s*4.212,.691,.904,.577,1.382,1.93,lintel,CAND)
  for(const k of [5,6]){
    const c=s*figures[k].x
    for(const upper of [false,true])casework(b,c,figures[upper?k+10:k],upper,s)
    if(!b.level)continue
    for(const a of [-1,1]){
      b.box(c+a*1.263,4.067,3.603,.184,.612,.234,lintel,CAND)
      b.box(c+a*1.265,3.798,3.576,.16,.074,.237,trim,CAND)
    }
  }
  for(const h of [1.744,2.288,3.017,3.619]){
    b.box(s*middle,h,recess+.003,.724,.012,.004,shade,CAND)
  }
}
