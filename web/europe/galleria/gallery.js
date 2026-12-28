// Dimensions from the Regione Lombardia catalogue LMD80-00142. The north
// arm continues through the tilted portal on Piazza della Scala.
import {
  BRIGHT,GLASS,INSIDE,SHOP,LAMP,LACE,GILT,FLOOR,STONE,IVORY,PLASTER,SHADOW,IRON,TAU,
  cornice,tone
} from './stone.js'
export const hub=[-50.69,-158.13]
const R=18.3,span=7.25,base=34.93,top=47.08,spring=32-span
const tau=TAU/4
const steel=0x33393b,brass=0xb99451
const C=0xf1e0bb

function axis(batch,angle){
  const t=angle-.0052
  return batch.frame(hub,[hub[0]+Math.cos(t),hub[1]+Math.sin(t)])
}

function bays(f,n,corner=false){
  const h=corner?25.28:24.81
  const width=f.w/n
  const light=0xfff2cf
  for(let j=0;j<n;j++){
    const a=width*j,c=a+width/2,u=a+width
    f.panel(a,0,u,h,.482,'inside'+(1+(j%3)),0xfff7ef,INSIDE)
    const w=width*.415
    if(f.detail){
      // Set the windows back from the carved piers and add the distinctive
      // spherical lamps at each shop front.
      f.block(a-.28,a+.28,.07,5.13,.46,.89,STONE)
      f.block(a-.23,a+.23,5.12,15.46,.46,.75,IVORY)
      f.block(a-.28,a+.28,12.99,15.25,.4,.72,0xf8e9cf)
      f.block(a-.31,a+.31,19.05,24.65,.47,.78,IVORY)
      for(const y of [.17,1.94,4.89,5.71,13.38,14.47,24.1]){
        f.block(a-.39,a+.39,y-.14,y+.08,.482,.996,tone(PLASTER,.93))
      }
      f.arch(c,6.16,w,w+.13,.49,.71,0xc3a483,14)
      for(const y of [8.84,12.91,21.51]){
        f.block(c-w*.71,c+w*.71,y-.106,y+.083,.48,.78,IVORY)
      }
      f.block(a-.042,a+.042,4.1,4.19,.77,1.283,IRON,true)
      f.pillar(a,1.24,[[4.11,.10],[4.19,.14],[4.41,.042]],IRON,6)
      // The bulbs use their own emissive surface, including from above.
      const lamp=[[4.28,.072],[4.36,.174],[4.51,.221],[4.67,.161],[4.75,.045]]
      for(let k=1;k<lamp.length;k++){
        const [y,r]=lamp[k-1],[Y,t]=lamp[k]
        const p=(j,y,r)=>[a+Math.sin(j*TAU/7)*r,y,1.24+Math.cos(j*TAU/7)*r]
        for(let j=0;j<7;j++)f.q([p(j,y,r),p(j+1,y,r),p(j+1,Y,t),p(j,Y,t)],null,light,LAMP)
      }
      for(let k=0;k<8;k++){
        const x=a+k*width/8
        f.panel(x-.028,15.77,x+.028,16.84,1.13,null,IRON)
      }
      if(j===2||j===n-4){
        f.q([[a,3.09,2.65],[u,3.09,2.65],[u,3.83,.66],[a,3.83,.66]],null,0xb49d7c,INSIDE)
        f.panel(a,2.87,u,3.1,2.65,null,0xaa906c)
      }
    }
  }
  f.band(.1,.23,.59,.36,SHADOW)
  f.band(15.43,.26,1.19,.78,IVORY)
  f.band(16.69,.1,1.15,.105,IRON)
  f.band(23.74,.22,.82,.45,PLASTER)
  f.band(h-.34,.46,1.03,1.52,STONE)
  f.panel(0,h,f.w,29.26,.405,null,0x968d83)
}

function rectangle(f,left,right,near,far,m=.08,center=false){
  const y=m
  f.floor(left,right,near,far,y,'mosaic',0xf5e2ca)
  if(center)return
  for(const x of [left+1.28,right-1.28]){
    f.floor(x-.64,x+.64,near,far,y+.009,'terracotta',0xce9e7f)
    for(const z of [near+.04]){
      const c=x<-2?x+.27:x-.27
      f.floor(c-.72,c+.72,z-.72,z+.72,y+.019,'rosette')
    }
  }
}

function hall(b,angle,len,n,ground,glass){
  const f=axis(b,angle),g=axis(glass,angle)
  if(n>0){
    bays(f.child(span+.5,R,span+.5,len),n)
    bays(f.child(-span-.5,len,-span-.5,R),n)
  }
  const N=Math.max(n,1),L=(len-R)/N
  if(ground){
    const u=axis(ground,angle)
    for(let j=0;j<N;j++)rectangle(u,-span-.14,span+.14,R+j*L,R+(j+1)*L)
  }
  const segs=b.detail?27:14
  function point(t,z,r=span){return [r*Math.cos(t),spring+r*Math.sin(t),z]}
  function pane(j,z0,z1){
    const a=j*Math.PI/segs,h=(j+1)*Math.PI/segs
    const p=j*34/segs,q=(j+1)*34/segs
    g.q([point(a,z0),point(h,z0),point(h,z1),point(a,z1)],null,0xffffff,GLASS,
      [[p,0],[q,0],[q,(z1-z0)*1.41],[p,(z1-z0)*1.41]])
  }
  for(let j=0;j<segs;j++)pane(j,R,len)
  for(let j=0;j<=N;j++){
    const z=R+j*L
    f.arch(0,spring,span-.27,span+.1,z-.042,z+.042,steel,segs,b.detail)
    if(!b.detail)continue
    f.arch(0,spring,span-.42,span-.365,z-.027,z+.027,steel,18)
    f.arch(0,spring,span+.39,span+.453,z-.023,z+.023,steel,18)
    for(let j=0;j<segs;j++){
      const a=j*Math.PI/segs,t=a+.0065
      f.q([point(a,z,span-.4),point(t,z,span-.4),point(t+.051,z,span+.42),point(a+.051,z,span+.42)],null,steel)
    }
  }
  for(const t of [Math.PI/5,Math.PI*.5,Math.PI*.8]){
    f.q([point(t-.009,R,span+.025),point(t+.009,R,span+.025),point(t+.009,len,span+.025),point(t-.009,len,span+.025)],null,steel)
  }
  // Filigree spandrels between the shoulders of the four barrels and dome.
  const neck=f.child(span,R,-span,R)
  const start=b.code.length
  neck.opening(0,span*2,spring,base,span,spring,span,0,0,0x989990,null,(x,y)=>[x,y])
  b.code.fill(LACE,start)
  neck.arch(span,spring,span,span+.36,-.24,.23,brass,22)
  if(angle===tau||angle===3*tau){
    // East/west end pavilions at the end of the transverse arcade.
    const end=f.child(span,len,-span,len)
    end.opening(0,span*2,0,28.1,span,5.84,2.48,.32,-.43,0xc7b69c)
    end.arch(span,5.84,2.48,2.83,.2,.55,IVORY)
    end.panel(1.1,10.28,span*2-1.1,27.05,.34,'loggia',0xfbe6c9,INSIDE)
    cornice(end,10.34,.68,.39)
  }
}
function lunettes(b,angle,j){
  const f=axis(b,angle+tau/2),w=R-span
  const edge=(R+span)/Math.SQRT2
  const a=w/Math.SQRT2
  const front=f.child(a,edge,-a,edge)
  bays(front,3,true)
  const key=['africa','europa','asia','america'][j]
  if(j===1||j===2){
    for(let i=0;i<3;i++){
      const v=front.w/3
      front.panel((i+.13)*v,.22,(i+.87)*v,6.21,.491,j===2?'galleryLV':'galleryPrada',0xfff7ea,SHOP)
    }
  }
  const Y=25.17,r=7.3
  const p=t=>[a+r*Math.cos(t),Y+r*Math.sin(t),.68]
  const tex=t=>[.5+.5*Math.cos(t),.03+.959*Math.sin(t)]
  front.panel(0,Y,front.w,base,.375,null,0xcbbca5,LACE,[0,0,front.w,base-Y])
  for(let i=0;i<24;i++){
    const a0=Math.PI*i/24,a1=Math.PI*(i+1)/24
    front.q([[a,Y,.68],p(a0),p(a1)],key,0xfffef1,INSIDE,[[.5,.03],tex(a0),tex(a1)])
  }
  front.arch(a,Y,r,r+.21,.49,.83,IVORY,22)
  front.arch(a,Y,r+.66,r+.79,.51,.75,steel,25)
  front.band(Y,.38,1.05,.71,IVORY)
}

function medallion(f,x,z,r,y,key,alpha){
  const n=48
  const v=j=>[x+r*Math.cos(j*TAU/n),y,z-r*Math.sin(j*TAU/n)]
  const uv=j=>[.5+.498*Math.cos(j*TAU/n+alpha),.5+.498*Math.sin(j*TAU/n+alpha)]
  for(let j=0;j<n;j++)f.q([[x,y,z],v(j),v(j+1)],key,0xffffff,FLOOR,[[.5,.5],uv(j),uv(j+1)])
}
function dome(b,glass,ground){
  const f=axis(b,0),g=axis(glass,0)
  const rise=top-base,rad=(R*R+rise*rise)/(2*rise),center=top-rad
  const limit=Math.asin(R/rad),st=Math.asin(1.89/rad)
  const p=(a,t,dr=0)=>[(rad+dr)*Math.sin(t)*Math.cos(a),center+(rad+dr)*Math.cos(t),(rad+dr)*Math.sin(t)*Math.sin(a)]
  const count=b.detail?96:48,bands=b.detail?15:8
  for(let i=0;i<count;i++){
    const a=i*TAU/count,z=(i+1)*TAU/count
    for(let j=0;j<bands;j++){
      const t=st+(limit-st)*j/bands,u=t+(limit-st)/bands
      const S=112*i/count,T=112*(i+1)/count,U=28*j/bands,V=28*(j+1)/bands
      g.q([p(a,t),p(a,u),p(z,u),p(z,t)],null,0xfffaff,GLASS,[[S,U],[S,V],[T,V],[T,U]])
    }
    for(const m of [st,(limit+st)*.5,limit]){
      f.q([p(a,m-.005,.018),p(z,m-.005,.018),p(z,m+.005,.018),p(a,m+.005,.018)],null,steel)
    }
  }
  for(let k=0;k<16;k++){
    const a=k*TAU/16
    for(let j=0;j<bands;j++){
      const t=st+(limit-st)*j/bands,u=t+(limit-st)/bands
      f.q([p(a,t,-.4),p(a,u,-.4),p(a,u,.084),p(a,t,.084)],null,steel)
      f.q([p(a-.009,t,.08),p(a-.009,u,.08),p(a+.009,u,.08),p(a+.009,t,.08)],null,steel)
      if(b.detail){
        f.q([p(a-.012,t,-.48),p(a-.012,u,-.48),p(a+.012,u,-.48),p(a+.012,t,-.48)],null,steel)
        f.q([p(a-.006,t,-.55),p(a-.006,u,.16),p(a+.006,u,.16),p(a+.006,t,-.55)],null,brass)
      }
    }
  }
  f.pillar(0,0,[[base-.46,R+.03],[base-.32,R+.27],[base,R+.23],[base+.12,R+.08]],steel,48)
  f.pillar(0,0,[[top-.15,1.9],[top+.11,2.38],[top+.94,2.18],[top+1.96,.04]],steel,24)
  if(ground){
    const u=axis(ground,0)
    const sides=[]
    for(let j=0;j<8;j++){
      const t=TAU*(j+.5)/8
      sides.push([19.77*Math.cos(t),.074,19.77*Math.sin(t)])
    }
    for(let j=0;j<8;j++){
      u.q([[0,.074,0],sides[j],sides[(j+1)%8]],'mosaic',0xf8dfbc,FLOOR)
    }
    const map=(r,j)=>[r*Math.cos(j*TAU/64),.092,r*Math.sin(j*TAU/64)]
    for(const [r,w,col] of [[5.15,.28,0x4b4540],[5.48,.52,0xe5d7bf],[6.02,.22,0x7c493b],[15.8,.31,0x655544],[16.14,.61,0xf9dfb9]]){
      for(let j=0;j<64;j++)u.q([map(r,j),map(r,j+1),map(r+w,j+1),map(r+w,j)],null,col,FLOOR)
    }
    for(let j=0;j<4;j++){
      const t=tau*j
      const x=11.13*Math.cos(t),z=11.13*Math.sin(t)
      const photo=['roma','firenze','torino','milano'][j]
      medallion(u,x,z,2.46,.107,photo,t)
    }
    medallion(u,0,0,5.18,.114,'savoy',0)
  }
}
export function gallery(b,ground,glass){
  hall(b,0,83.87,13,ground,glass)
  hall(b,tau,52.55,7,ground,glass)
  hall(b,2*tau,85.86,14,ground,glass)
  hall(b,3*tau,52.55,7,ground,glass)
  for(let j=0;j<4;j++)lunettes(b,j*tau,j)
  dome(b,glass,ground)
}

// The outer wall of the Scala entrance follows the diagonal line of the
// square. Inside, the large passage meets the narrow end of the main axis.
// The two arches are intentionally offset by the angle in UN_VOL_60537.
export function scala(b,ground){
  const left=[-40.34,-252.66],right=[-61.08,-269.86]
  const front=b.frame(left,right)
  const w=front.w,h=30.48,c=w*.5
  const r=6.74,sp=17.67
  const map=(x,y)=>[(x-c)/16.81+.5,(y-17.04)/11.65]
  front.opening(c-8.42,c+8.42,0,28.69,c,sp,r,0,-3.34,0xffffff,'scala',(x,y)=>{
    const [a,v]=map(x,y)
    return [a,Math.max(.039,v)]
  })
  front.arch(c,sp,r,r+.238,-.25,.198,IVORY,27)
  front.arch(c,sp,r+.51,r+.593,-.24,.135,STONE,27)
  front.panel(0,28.63,w,h,0,null,IVORY)
  for(const sign of [-1,1]){
    const a=sign>0?c+8.42:0,k=sign>0?w:c-8.42
    front.panel(a,0,k,17.07,-.05,'palacePort',0xebe3d4,INSIDE)
    front.panel(a,17.07,k,28.68,0,'scalaWin',0xfeefdd,BRIGHT)
    const x=c+sign*7.624
    front.pillar(x,.11,[[0,.77],[1.88,.77],[2.08,.67],[2.26,.63],[14.63,.516],[15.11,.76],[15.62,.81]],STONE)
    front.block(x-.96,x+.96,15.5,16.56,-.22,1.12,IVORY,true)
    front.block(x-.765,x+.765,16.55,17.32,-.22,.81,IVORY,true)
    cornice(front,17.39,.83,.47,PLASTER,a-.1,k+.13)
  }
  cornice(front,28.89,.63,.53,IVORY)
  cornice(front,30.36,.37,.42,STONE)
  const room=axis(b,2*tau)
  const neck=room.child(4.245,90.54,-4.245,90.54)
  neck.opening(0,8.49,0,26.59,4.245,8.61,3.54,0,-4.5,0xd5b48e)
  neck.arch(4.245,8.61,3.54,3.83,-.27,.12,IVORY,23)
  neck.panel(.18,15.51,8.31,25.62,.035,'scalaWin',0xf4ead3,INSIDE)
  cornice(neck,14.53,.49,.37)
  for(const e of [-1,1]){
    const f=e<0?room.child(-4.245,90.54,-7.6,85.8):room.child(7.6,85.8,4.245,90.54)
    bays(f,1)
    const u=e<0?front.base(0,-.17):front.base(w,-.17)
    const first=room.base(e*4.24,90.54)
    const q=e<0?b.frame(first,u):b.frame(u,first)
    q.panel(0,0,q.w,h,0,'inside3',0xeee0cf,INSIDE)
    q.band(14.2,.29,.36,.45,IVORY)
    const side=e<0?b.frame(u,room.base(-7.14,85.84)):b.frame(room.base(7.14,85.84),u)
    side.panel(0,0,side.w,27.53,0,'east2',0xf3e6d7,BRIGHT)
  }
  const A=room.base(-7.18,85.75),B=room.base(7.17,85.75)
  const flat=[left,right,B,A]
  b.face(flat.map(([x,z])=>[x,h,z]),null,0x868178,8,flat)
  b.face(flat.map(([x,z])=>[x,h-.16,z]).reverse(),null,0x887463)
  room.panel(-7.16,26.48,7.16,h,86.09,null,0xa39481)
  if(ground){
    ground.face(flat.map(([x,z])=>[x,.079,z]),'ivory',0xd4bda8,FLOOR)
    ground.frame(left,right).floor(c-r,c+r,-.23,1.82,.082,'ivory')
  }
}
