import {bay,seq,lerp,tau,revolve,profile,medallion,white,shade,stone,trim,dark,deep,gilt,seam} from './moulding.js'
const {abs,cos,sin,sqrt,PI}=Math
const clip=x=>Math.max(0,Math.min(1,x))
// Cut a round-headed recess out of a measured panel. Only the jambs,
// sill and reveal bridge the difference between wall and glass depth.
export function arched(m,f,spec){
  const {photo,width:w,bottom:h0,top:h1,radius:r,sill:y,spring:h,rise,wall:z,back:b}=spec
  const nx=spec.nx??18
  const uv=(x,t)=>[.5+x/(2*w),(h1-t)/(h1-h0)]
  const cone=(x,t)=>f(x,t,z+(spec.relief?.(x,t)??0))
  const tile=(dx,dy,evalXYZ,evalUV,colour=white,key=photo)=>{
    m.photo.grid(dx,dy,(u,v,i,j)=>evalXYZ(u,v,i,j),colour,key,
      (u,v,i,j)=>uv(...evalUV(u,v,i,j)))
  }
  for(const d of [-1,1]){
    const xs=spec.sides||[r,w],ys=spec.rows||[h1,h0]
    const at=(u,v,i,j)=>[d*xs[i],ys[j]]
    tile(xs.length-1,ys.length-1,(...a)=>cone(...at(...a)),at)
    m.stone.quad(f(d*r,y,b),f(d*r,h,b),cone(d*r,h),cone(d*r,y),shade)
  }
  const crown=u=>[r*cos(PI*u),h+rise*sin(PI*u)]
  const arch=(u,v)=>{
    const [x,t]=crown(u)
    return [x,lerp(t,h1,v)]
  }
  tile(nx,8,(u,v)=>cone(...arch(u,v)),arch)
  m.stone.grid(nx,1,(u,v)=>{
    const [x,t]=crown(u)
    return v?f(x,t,b):cone(x,t)
  },shade)
  const foot=(u,v)=>[(2*u-1)*r,lerp(h0,y,v)]
  tile(nx,1,(u,v)=>cone(...foot(u,v)),foot)
  m.stone.quad(f(-r,y,b),f(r,y,b),cone(r,y),cone(-r,y),trim)
  const inset=(u,v)=>{
    const [x,t]=crown(u)
    return [x,lerp(y,t,v)]
  }
  if(spec.lead){
    m.photo.grid(nx,6,(u,v)=>f(...inset(u,v),b),0xc7c4c4,'lead',(u,v,i,j)=>[abs(((i+3)%6)-3)/3,j%2])
    return
  }
  tile(nx,5,(u,v)=>f(...inset(u,v),b),(u,v)=>{
    const [x,t]=inset(u,v)
    return [x*(spec.squeeze??.964)+(spec.shift||0),y+(t-y)*(spec.shrink??.973)]
  },spec.tint??0xdad5d3)
}
function drumWindow(m,f){
  const sill=48.82,h=54.356,r=1.351,base=10.058
  const ys=[58.79,58.41,57.45,56.645,56.436,55.63,54.79,54.512,h,54.226,53.92,53.51,51.4,49.37,sill,48.51]
  const sides=[r,1.416,1.505,1.612,1.825,1.888,1.955,2.122,2.315]
  function relief(x,y){
    const a=abs(x)
    const jamb=clip((a-1.351)*13)*clip((1.99-a)*12)
    const crown=clip((y-54.133)*4)*clip((54.77-y)*4)
    const ped=clip(1-abs(57.75-.471*a-y)*2.86)*clip((2.07-a)*6)
    return .184*jamb+.115*crown+.245*ped+.094*clip((y-55.197)*3)*clip((56.43-y)*2)
      +.071*clip(1-abs(y-55.96))*clip(1-abs(x)*2)
  }
  arched(m,f,{photo:'opening',width:2.315,bottom:48.51,top:58.79,radius:r,
    sill,spring:h,rise:1.318,wall:base,back:9.565,sides,rows:ys,relief,
    lead:true})
  for(const x of [-.432,.432]){
    const top=h+sqrt(1.318**2-x*x)
    m.stone.pinch(f(x,sill,9.72),f(x,top,9.72),.021,.022,shade,5)
  }
  for(const y of [50.08,51.353,52.626,53.9]){
    m.stone.pinch(f(-r,y,9.709),f(r,y,9.709),.023,.021,0x675d50,4)
  }
  // Moulded archivolt and the broken pediment with two returns.
  m.stone.pipe(seq(22,t=>f(1.381*cos(PI*t),h+1.34*sin(PI*t),10.182)),.048,stone)
  for(const d of [-1,1]){
    const cap=[[-.31,.013],[-.157,.036],[-.091,.173],[-.079,.1],[.017,.118],[.078,.17],[.115,.133]]
    m.stone.cornice((x,y,z)=>f(1.69*d+x,y,z),.387,54.469,10.337,cap,stone)
    const run=(x,y,b)=>f(x*d,y,b)
    const apex=[[0,57.84],[.126,57.78],[1.894,56.89],[2.012,56.77]]
    for(const [delta,thick,col] of [[0,.067,trim],[-.085,.047,stone],[-.16,.038,shade]]){
      m.stone.pipe(apex.map(([x,y])=>run(x,y+delta,10.405+delta*.41)),thick,col)
    }
    m.stone.pipe([run(1.989,56.627,10.327),run(1.141,56.619,10.342),run(1.031,56.665,10.314)],.059,trim)
    const flower=seq(14,t=>run(.154+t*1.562,56.518-.781*Math.sin(1.59*t),10.31+.019*cos(7*PI*t)))
    m.stone.pipe(flower,(t,j)=>.074*(.65+.16*(j%3)),0xbfb2a3,6)
    for(let j=1;j<7;j++){
      m.stone.pinch(flower[j*2-1],flower[j*2],.056,.092,stone,5)
    }
  }
  medallion(m.stone,f,0,56.131,10.285,.131,.215,[[1,0],[.872,.084],[.45,.092],[.152,.064]],stone,10)
}
function vase(m,f){
  // Left and right silhouettes on the 208 x 880 rectified urn, including
  // the carved lower bracket. Numbers are in the rectification plane.
  const path=[[5,5],[18,14],[31,18],[42,26],[56,20],[75,10],[85,12],[99,19],
    [133,26],[151,34],[177,39],[188,47],[207,60],[227,59],[245,55],[255,61],
    [278,54],[297,52],[323,49],[346,34],[357,34],[365,27],[377,28],[386,26],
    [408,30],[415,39],[450,43],[464,44],[483,44],[496,59],[511,55],[521,53],
    [535,65],[568,55],[594,55],[612,49],[623,50],[648,55],[661,64],[678,57],
    [691,67],[706,54],[716,53],[731,68],[767,68],[809,55],[828,37],[847,27],[856,6]]
  const pos=v=>55.03-8.33*v/880
  const shape=(x,y,r)=>f(x,pos(y),10.86+r)
  m.photo.grid(20,path.length-1,(u,v,i,j)=>{
    const a=(u-.5)*tau,[y,w]=path[j],r=w*.00719
    const block=y>414&&y<716
    return shape(sin(a)*r,y,(block?.325:r*.82)*cos(a))
  },white,'urn',(u,v,i,j)=>[clip((113+.921*path[j][1]*sin((u-.5)*tau))/208),path[j][0]/880])
  for(const d of [-1,1]){
    m.photo.grid(5,7,(u,v)=>{
      const y=184+145*v
      return shape(d*(.178+.466*u-.156*v),y,.118+.11*sin(PI*u))
    },white,'urn',(u,v)=>[clip((109+d*(26+64*u-21*v))/208),(184+145*v)/880])
    m.stone.pipe(seq(14,t=>{
      const a=t*1.54*PI,r=.145-.124*t
      return f(d*(.323+r*cos(a)),50.085+r*sin(a),11.182)
    }),.025,0x796f61,5)
    m.stone.pipe(seq(14,t=>{
      const a=t*1.62*PI,r=.106-.084*t
      return f(d*(.44+r*cos(a)),48.04+r*sin(a),11.042)
    }),.033,0x786955,5)
  }
  for(let i=0;i<5;i++){
    const x=.066*(i-2)
    m.gold.pinch(f(x*.61,54.431,10.977),f(x,54.865-abs(x)*1.15,11.002),.056,.009,gilt,5)
  }
}
function pilasters(m,f,index){
  const blank=index===3||index===4
  m.photo.grid(16,12,(u,v,i,j)=>{
    const x=1.708*(u*2-1)
    const col=abs(x)>.566&&abs(x)<1.437
    return f(x,58.79-v*10.43,col?10.791:10.571)
  },white,'pilasters')
  if(blank){
    for(const y of [51.105,56.624]){
      m.stone.panel(f,0,y-.464,y+.464,10.76,.785,trim)
      m.stone.panel(f,0,y-.356,y+.356,10.781,.624,0x302c27)
      for(const x of [-.173,0,.173])m.stone.panel(f,x,y-.34,y+.34,10.803,.017,shade)
    }
  }else vase(m,f)
  for(const d of [-1,1]){
    const p=(x,y,z)=>f((1+x)*d,y,z)
    m.stone.cornice(p,.454,48.784,10.794,[[-.307,0,.066],[-.22,.124,.07],[-.067,.109,.014],[-.01,.138,.053],[.083,.108],[.16,.0]],stone)
    m.stone.cornice(p,.496,57.461,10.81,[[-.335,.001],[-.114,.055],[-.061,.165],[.017,.147],[.184,.083],[.255,.118],[.306,.038]],stone)
    for(const offset of [-.314,.314]){
      const q=seq(17,t=>{
        const a=2.36*PI*t,r=.151-.132*t
        return p(offset+Math.sign(offset)*r*cos(a),56.928+r*sin(a),10.939)
      })
      m.stone.pipe(q,.032,trim)
    }
  }
}
// Each interval has its own flat window pier and a stepped corner pier.
// Tangent coordinates give a sharp, rather than conical, return at the corner.
const turn=[[-22.5,.63],[-14.2,.63],[-13.81,.595],[-13.8,.289],[-13.03,.257],
  [-12.97,.033],[-11,.016],[-6,0],[0,0],[6,0],[11,.016],[12.97,.033],[13.03,.257],[13.8,.289],[13.81,.595],[14.2,.63],[22.5,.63]]
function band(m,f,yz,col,low=0){
  m.stone.grid(turn.length-1,yz.length-1,(u,v,i,j)=>{
    const [a,p]=turn[i],[y,z,flaring=1]=yz[j]
    const t=a*PI/180,r=z+p*flaring
    return f(sin(t)*r,y,r*cos(t))
  },col)
}
function fascia(m,f,p,i){
  const lower=[[58.075,10.111],[58.32,10.166],[58.443,10.259],[58.514,10.253],
    [58.582,10.365],[58.684,10.405],[58.719,10.382],[58.915,10.489],
    [59.015,10.514],[59.082,10.416],[59.135,10.603],[59.217,10.588],[59.221,10.077]]
  band(m,f,lower,(u,v,i,j)=>[2,4,8,11].includes(j)?trim:[3,6,10].includes(j)?shade:stone)
  band(m,f,[[59.217,10.061],[61.335,10.061]],stone)
  m.photo.grid(12,1,(u,v)=>f((2*u-1)*2.34,61.426-v*2.26,10.173-.027*((2*u-1)*2.34)**2),white,'attic',(u,v)=>[.046+u*.92,.047+.936*v])
  m.photo.panel(p,0,59.213,61.423,10.819,3.324,white,'panel')
  medallion(m.stone,f,0,60.364,10.18,.289,.226,[[1,-.075],[1,.043],[.966,.051],[.854,.019]],stone)
  if(i===3||i===4){
    medallion(m.stone,p,0,60.264,10.844,.36,.132,[[1,0],[.76,.06],[.013,.06]],dark,22)
  }
  band(m,f,[[61.209,10.094],[61.287,10.282],[61.349,10.318],[61.38,10.421],[61.471,10.491],[61.51,10.426],[61.514,9.665]],(u,v,x,j)=>[shade,stone,shade,stone,seam,deep,seam][j])
}
export function drum(m){
  for(let i=0;i<8;i++){
    const f=bay(i),p=bay(i+.5)
    // Close the return behind the reliefs. Leave the eight glazed
    // openings inset. The lower part intersects the existing tiled roof.
    band(m,f,[[45.54,10.023],[48.281,10.07],[48.477,10.291],[48.54,10.381],[48.66,10.274],[48.72,9.49]],stone)
    band(m,f,[[48.53,9.404],[58.86,9.404]],shade)
    for(const d of [-1,1]){
      const x=2.313*d
      const pf=bay(i-.5*d)
      m.stone.quad(f(x,48.49,10.056),f(x,58.812,10.056),
        pf(-1.713*d,58.812,10.75),pf(-1.713*d,48.49,10.75),shade)
      m.stone.quad(pf(-1.715*d,48.43,10.75),pf(-1.715*d,58.85,10.75),
        pf(-1.715*d,58.85,10.134),pf(-1.715*d,48.43,10.134),stone)
    }
    // Paired returns beneath each window and the lower coved sill.
    m.photo.grid(12,1,(u,v)=>{
      const x=(u-.5)*4.86
      return f(x,48.49-v*1.947,10.133-.047*x*x)
    },white,'plinth',(u,v)=>[u<.5?2*u:2-2*u,v])
    m.photo.panel(p,0,46.314,48.517,10.817,3.24,0xe4ddd1,'stone')
    for(const d of [-1,1]){
      const x=.93*d
      m.stone.cornice((a,y,z)=>p(x+a,y,z),.539,48.76,10.887,
        [[-.485,-.294],[-.327,.052],[-.112,.059],[-.065,.097],[.007,.083],[.037,-.033]],0xb5aa99)
    }
    m.stone.cornice(f,2.291,48.649,10.129,[[-.191,-.17],[-.166,.126],[-.039,.157],[.124,.057],[.16,-.276]],stone)
    drumWindow(m,f)
    pilasters(m,p,i)
    fascia(m,f,p,i)
  }

}
