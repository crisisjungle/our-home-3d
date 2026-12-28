// The stair is drawn in plan on G. G. De Rossi's 1684 plate. The ironwork
// follows the built corner on PDF p. 51 of Strenna dei Romanisti (1969) and
// the lower run of Wilfredor's d3_0. The three proposed panels differ from
// the finished work. The central leaves are swung out for visitors.
import { PI, TAU, tex } from './stonework.js'
import { relief } from './carved-relief.js'

const both=[-1,1]
const first=-7.50,landing=-2.54,steps=9,rise=.19,tread=(landing-first)/steps
const rail=-6.775,pitch=.665,half=22*pitch,hinge=2*pitch
const turn=.772,leafX=Math.sin(turn),leafZ=Math.cos(turn),end=rail+4*pitch
const deck=rise*steps,lip=.1575
const iron=0x36383d,bright=0x53555b,dark=0x282831
const top=i=>(i+1)*rise,edge=i=>first+i*tread,width=i=>15.458-i*tread

// The ordinary height field follows cornices and spires. Inside the
// stair footprint resolve the individual treads and the open leaf edges.
function gateDistance(x,z){
  const t=Math.max(0,Math.min(hinge,(rail-x)*leafX+(z-hinge)*leafZ))
  const leaf=Math.hypot(x-rail+t*leafX,z-hinge-t*leafZ)
  const grille=Math.hypot(x-rail,Math.max(hinge-z,z-half,0))
  const side=Math.hypot(z-half,Math.max(rail-x,x+2.64,0))
  return Math.min(grille,leaf,side)
}
export function agoneApproach(x,z){
  z=Math.abs(z)
  if(x<-8||x>-.38||z>15.83||gateDistance(x,z)<.226)return null
  if(x>-3.654&&z>11.892||x>-2.541&&z>10.168)return null
  if(x>-1.122&&z>2.391&&(z<6.401||z>10.183))return null
  if(x>-.708&&z>1.702&&z<2.42)return null
  if(x>-.527&&z>6.401)return null
  if(x>-.94&&z<1.957)return deck+2*lip
  if(x>-1.377&&z<2.133)return deck+lip
  for(let j=steps-1;j>=0;j--)if(x>=edge(j)&&z<=width(j))return top(j)
  return 0
}

// A broad sample from the limestone of the actual front. Change the crop
// at the physical joints, keeping the strata across each block continuous.
function pavement(index,i,j,gain=1,base=0xffffff){
  const a=((index*17+i*43+j*37)%127+127)%127/127
  const b=((index*37+i*11+j*59)%131+131)%131/131
  return tex('agStair',base,(_,k)=>{
    const u=k===1||k===2,v=k>=2
    return [a*.421+(v?.558:0),b*.598+(u?.383:0)]
  },gain*(.924+.126*b))
}
function stoneRun(b,sign,x,span,depth,y,j,height=rise){
  const n=Math.max(1,Math.round(2*span/1.765))
  const point=(z,up,dx)=>[x+dx,y+up,z]
  for(let i=0;i<n;i++){
    const at=k=>-span+2*span*k/n+((!k||k===n)?0:.162*Math.sin(k*19+j*7))
    const s=at(i),t=at(i+1),r=.006
    const top=pavement(sign,i,j,1.671),face=pavement(sign,i,j,1.254)
    // Two different risers visible below the hinge supply the facing.
    const shift=Math.abs(Math.sin((i+1)*18.55+j*5.36))*.368
    const skin=(gain,v)=>tex(j===1?'agNose':'agApron',0xfffcf7,
      (_,k)=>[shift+(k===1||k===2?.631:0),v+(k<2?.424:0)],gain)
    const p=point(s,0,-.006),q=point(t,0,-.006)
    const f=point(s,-.013,-.019),g=point(t,-.013,-.019)
    const trim=sign>0?Math.max(s,-span+depth):s
    const finish=sign<0?Math.min(t,span-depth):t
    if(trim<finish)b.surface([point(trim,0,-.006),point(finish,0,-.006),point(finish,0,depth),point(trim,0,depth)],top)
    b.surface([p,q,g,f],pavement(sign,i,j,2.027))
    b.surface([f,g,point(t,-.072,-.019),point(s,-.072,-.019)],j<2?skin(j===1?1.884:2.03,.537):face)
    b.surface([point(s,-.072,-.019),point(t,-.072,-.019),point(t,-.084,.004),point(s,-.084,.004)],0x978e84)
    b.surface([point(s,-.084,.004),point(t,-.084,.004),point(t,-height-.004,.004),point(s,-height-.004,.004)],skin(j===1?1.473:1.495,.04))
    if(i>0)b.close(()=>{
      b.surface([point(s-r,.001,0),point(s+r,.001,0),point(s+r,.001,depth),point(s-r,.001,depth)],0x827c77)
      b.surface([point(s-r,-.012,-.02),point(s+r,-.012,-.02),point(s+r,-.072,-.02),point(s-r,-.072,-.02)],0x82776b)
    },2)
  }
}
function flight(b){
  // Right-angle returns run back to the large square tower bases.
  for(let j=0;j<steps;j++){
    const x=edge(j),y=top(j),w=width(j)
    stoneRun(b,0,x,w,tread,y,j)
    for(const s of both){
      const d=-2.635-x
      b.frame(x+d/2,s*w,-s*PI/2,()=>{
        // The short side begins at the inside edge of the corner block.
        // Clip the return top, never layer two coplanar surfaces there.
        stoneRun(b,s,0,d*.5,tread,y,j)
      })
    }
  }
  // Exposed landing on the concave front, and two shallow threshold lips.
  for(let i=0;i<4;i++){
    const x=landing+.838*i
    for(let k=-7;k<7;k++){
      const l=k*1.626,r=l+1.626,t=deck
      b.surface([[x,t,l],[x,t,r],[x+.838,t,r],[x+.838,t,l]],pavement(11,k,i,1.631))
      b.surface([[x,t+.001,l],[x,t+.001,l+.011],[x+.838,t+.001,l+.011],[x+.838,t+.001,l]],0x827c77)
    }
    b.surface([[x,deck+.001,-11.314],[x,deck+.001,11.314],[x+.011,deck+.001,11.314],[x+.011,deck+.001,-11.314]],0x898079)
  }
  for(const [x,w,d,y] of [[-1.377,2.133,.437,deck+lip],[-.94,1.957,.985,deck+2*lip]]){
    stoneRun(b,0,x,w,d,y,12,lip)
    for(const s of both){
      const h=y-deck
      b.surface([[x,y,w*s],[x+d,y,w*s],[x+d,y-h,w*s],[x,y-h,w*s]],pavement(9,s,10,1.63))
    }
  }
}

// Small rectangular iron bar. Eight triangles per segment, with a narrow
// light-catching edge on both faces. The holes are open, even from behind.
function strap(b,points,diam,depth,color,offset=0){
  let prev
  for(let i=0;i<points.length;i++){
    const [z,y]=points[i],p=points[i?i-1:0],q=points[Math.min(i+1,points.length-1)]
    const nz=q[1]-p[1],ny=p[0]-q[0],k=.5*diam/(Math.hypot(nz,ny)||1)
    const row=[[offset-depth/2,y+ny*k,z+nz*k],[offset-depth/2,y-ny*k,z-nz*k],
      [offset+depth/2,y-ny*k,z-nz*k],[offset+depth/2,y+ny*k,z+nz*k]]
    if(prev){
      for(let j=0;j<4;j++){
        const n=(j+1)%4
        b.surface([prev[j],row[j],row[n],prev[n]],color,null,(j&1)?1.178:1)
      }
    }
    prev=row
  }
}
// The fine scrolls are narrow rolled strips. Give them a raised crown and
// keep the undercut legible from the side without duplicating every edge.
function ribbon(b,points,w,color){
  let prev
  for(let i=0;i<points.length;i++){
    const t=points[i],p=points[i?i-1:0],q=points[Math.min(i+1,points.length-1)]
    const dz=q[1]-p[1],dy=p[0]-q[0],k=.5*w/(Math.hypot(dz,dy)||1)
    const row=[[-.014,t[1],t[0]],[.005,t[1]-dy*k,t[0]-dz*k],[.005,t[1]+dy*k,t[0]+dz*k]]
    if(prev){
      for(let j=0;j<3;j++){
        const n=(j+1)%3
        b.surface([prev[j],row[j],row[n],prev[n]],color,null,j===2?1.31:1)
      }
    }
    prev=row
  }
}
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const scroll=path(18,u=>{
  const a=1.436+u*TAU*1.354,r=.0913-.068*u
  return [.093+r*Math.cos(a),2.327-r*Math.sin(a)]
})
const footScroll=path(12,u=>{
  const a=1.476+u*TAU*1.141,r=.069-.055*u
  return [.08+r*Math.cos(a),.433-r*Math.sin(a)]
})
function petal(b){
  const h=2.169
  strap(b,path(24,u=>[.319*Math.cos(u*TAU),h+.319*Math.sin(u*TAU)]),.02,.026,iron)
  // Four open crosses with splayed tips, tied back to the corners.
  for(let j=0;j<4;j++){
    const a=j*PI/2,c=Math.cos(a),s=Math.sin(a)
    const pos=([x,y])=>[x*c-y*s,h+y*c+x*s]
    ribbon(b,[[-.074,.074],[-.057,.15],[-.077,.188],[0,.259],[.077,.188],[.057,.15],[.074,.074]].map(pos),.024,iron)
    ribbon(b,[[.074,.074],[.111,.112],[.148,.137],[.167,.168],[.273,.285],[.321,.317]].map(pos),.018,iron)
  }
  for(const s of both){
    ribbon(b,[[.332*s,2.865],[.31*s,2.738],[.27*s,2.631],[.198*s,2.564],[.104*s,2.528],[0,2.519]],.024,iron)
    ribbon(b,scroll.map(([z,y])=>[s*z,2.51+(y-2.224)*1.242]),.022,iron)
    for(const z of [-.165,.165])ribbon(b,footScroll.map(([v,y])=>[z+s*v,y]),.015,iron)
  }
}
function lance(b){
  b.lathe(0,0,[[2.847,.026],[2.874,.035],[2.884,.022],[2.932,.031],[3.027,.003]],iron,5,0,false)
  for(const s of both)ribbon(b,[[0,2.848],[s*.034,2.872],[s*.052,2.862],[s*.055,2.833]],.016,iron)
}
function field(b,count){
  const w=pitch*count
  for(const [y,h,d,v]of [[.339,.035,.05,dark],[.552,.049,.057,iron],[1.824,.035,.05,iron],[2.507,.032,.042,iron]]){
    b.box(0,y,w/2,d,h,w,v)
  }
  for(let i=0;i<count;i++){
    const z=(i+.5)*pitch
    for(let u=0;u<4;u++){
      const off=i*pitch+u*pitch/4
      if(off===0)continue
      const main=u===0
      const h=main?2.858:1.83
      b.box(0,(.349+h)/2,off,.032,h-.349,main?.043:.033,iron)
      b.close(()=>{
        for(const level of [1.186,1.219])b.box(0,level,off,.053,.027,.052,bright)
        if(main)b.frame(0,off,0,()=>lance(b))
      },2)
    }
    b.frame(0,z,0,()=>b.close(()=>petal(b),2))
  }
}
function bird(b){
  // Wings, neck, beak and lifted sprig from the post at x=4703.
  const m=tex('agDove',0xffffff,null,2.34)
  const cast=(cuts,x,z=0)=>relief(b,m,[45,67],cuts,[x,3.064,z],[24,65],.0067,.061,iron)
  cast([[8,23,30],[16,21,26],[24,20,28],[30,16,32],[41,12,33],
    [48,18,29],[54,20,27],[60,14,31],[63,19,29]],0)
  cast([[23,9,14],[26,8,18],[31,7,20],[41,7,19],[50,10,17],[60,13,17],[65,14,15]],-.009)
  cast([[21,31,36],[28,28,39],[35,28,42],[44,31,39],[55,31,37],[64,34,35]],-.009)
  cast([[2,21,23],[7,18,26],[10,12,32],[13,11,32],[15,13,20],[17,11,14]],-.001)
  for(const s of both)ribbon(b,[[s*.078,3.309],[s*.069,3.371],[s*.042,3.406],[0,3.409]],.012,dark)
}
function post(b){
  b.lathe(0,0,[[.306,.101],[.352,.109],[.441,.087],[.508,.081],[.551,.05],
    [1.667,.049],[1.687,.068],[1.779,.069],[1.819,.08],[1.862,.067],[1.957,.059],
    [2.555,.061],[2.592,.077],[2.712,.069],[2.871,.088],[2.919,.115],
    [2.947,.058],[3.002,.048],[3.016,.061],[3.073,.036]],iron,8)
  b.close(()=>bird(b),2)
}
function enclosure(b){
  for(const s of both){
    for(const [a,n] of [[2,8],[10,4],[14,8]]){
      b.frame(rail,s*pitch*a,s<0?PI:0,()=>field(b,n))
      b.frame(rail,s*pitch*a,0,()=>post(b))
    }
    if(s>0){
      b.close(()=>{
        // The gilded frame occupies one field just north of the middle.
        const z=6.5*pitch
        b.box(rail-.036,2.166,z,.066,.537,.584,dark)
        b.wall(rail-.071,1.906,z,.513,.522,tex('agNotice',0xfff2be,null,1.664))
      })
    }
    b.frame(rail,half*s,0,()=>post(b))
    b.frame(rail,half*s,-PI/2,()=>field(b,4))
    b.frame(end,half*s,0,()=>post(b))
    for(const h of [1.273,1.443])b.beam([end,h,s*half],[-2.952,h+.381,s*half],.049,iron)
    for(let i=1;i<=6;i++){
      const t=i/7
      b.box(end+(-2.952-end)*t,.884+.19*t,s*half,.042,1.123+.38*t,.042,iron)
    }
    b.frame(rail,s*hinge,s>0?turn:PI-turn,()=>{
      field(b,2)
      b.frame(0,hinge,0,()=>{
        b.box(0,1.576,0,.051,2.5,.063,iron)
        lance(b)
      })
    })
  }
}
export function agoneSteps(b){
  flight(b)
  enclosure(b.elevation([[.32,2*rise],[3.49,3.49+2*rise-.32]]))
}
