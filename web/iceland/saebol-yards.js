import {townEN,streetCos as C,streetSin as S,streetAngle} from './saebol-plan.js'
import {random} from '../outside-art.js'
import {cord} from './gardens.js'

const white=0xe0e1d7,stone=0x918c81,pine=0xa58969,brown=0x7c4f38,stain=0x774336
const V=(u,h,v)=>[-u,h,v]
const paint=[0x5c672c,0x415328,0x586833,0x474f27,0x696d30,0x525b25]
const walk=(line,cb)=>{for(let i=1;i<line.length;i++)cb(...line[i-1],...line[i],i)}
const rect=(l,r,s,n)=>[[l,s],[r,s],[r,n],[l,n]]
const loop=points=>[...points,points[0]]
const center=(a,b)=>.5*(a+b)

// Outdoor features seen from the municipal mosaic and the street-facing
// views. Rail sections are estimated. Keep the apertures to paths clear.
export function saebolYards(b,green,ground,shades,obstacle,levels){
  const rnd=random(69529)
  const level=(u,v)=>ground.elevation(...townEN(u,v))
  function cast(u,v,w,d,top,angle=0,ao=.46){
    const [e,n]=townEN(u,v),t=streetAngle+angle
    obstacle(e,n,w,d,top,Math.cos(t),Math.sin(t))
    shades.ambient(e,n,w,d,t,ao,.39)
  }
  // Horizontal boards follow a string between posts. Concrete plinths
  // terminate just below grade on each side to avoid a hanging curb.
  function edge(l,r,t,A,B,w,bottom,high,tint,kind=0){
    const x=B[0]-A[0],z=B[1]-A[1],m=Math.hypot(x,z)
    const p=(a,k,y)=>V(a[0]+z/m*k,(a===A?l:r)+y,a[1]-x/m*k)
    const q=w*.5
    for(const k of [-q,q])b.quad(p(A,k,bottom),p(B,k,bottom),p(B,k,high),p(A,k,high),
      tint,t,m,high-bottom,kind)
    b.quad(p(A,-q,high),p(B,-q,high),p(B,q,high),p(A,q,high),tint,1.06,m,w,kind)
    for(const a of [A,B])b.quad(p(a,-q,bottom),p(a,q,bottom),p(a,q,high),p(a,-q,high),tint,.74)
  }
  function fence(line,mode,tint,high=1,base=null){
    const screen=mode==='screen',solid=mode==='low',slats=mode==='slats'
    const boards=mode==='plank'||slats||screen
    const plinth=mode==='pier'||slats||solid
    walk(line,(a,d,x,z)=>{
      const len=Math.hypot(x-a,z-d),count=Math.ceil(len/(solid?2.43:1.91))
      let prev
      for(let i=0;i<=count;i++){
        const u=a+(x-a)*i/count,v=d+(z-d)*i/count,h=base??level(u,v)
        const now=[u,v]
        if(!solid)b.slab(-u,h-.113,v,.093,high+.148,.093,tint)
        if(i){
          const y=base??level(...prev)
          if(plinth)edge(y,h,.93,prev,now,.209,-.269,solid?high:.375,solid?tint:stone,-806)
          if(!solid){
            const n=screen?12:slats?6:boards?5:2
            for(let j=0;j<n;j++){
              const t=high-j*(screen?.128:slats?.115:boards?.162:.357)
              edge(y,h,1-.081*rnd(),prev,now,.061,t-(screen?.122:boards?.096:.125),t,tint)
            }
          }
          cast(center(u,prev[0]),center(v,prev[1]),len/count,.172,Math.max(y,h)+high,
            Math.atan2(z-d,x-a),.36)
        }
        prev=now
      }
    })
  }
  function deck(site,p,tint=pine,lift=.039){
    const top=levels.get(site)+lift
    b.facet(p.map(([u,v])=>[-u,top,v,u,v]),tint,1,-807)
    walk(loop(p),(u,v,x,z)=>{
      const A=(h)=>V(u,h,v),B=(h)=>V(x,h,z)
      const span=Math.hypot(x-u,z-v)
      b.quad(A(top-.26),B(top-.26),B(top),A(top),tint,.83,span,.26,-802)
      let skirt=false
      for(let i=0,m=Math.ceil(span/.42);i<=m&&!skirt;i++){
        skirt=top-level(u+(x-u)*i/m,v+(z-v)*i/m)>.242
      }
      if(skirt){
        b.quad(A(top-2.36),B(top-2.36),B(top-.26),A(top-.26),0x534132,.76,span,2.1,-802)
      }
      cast(center(u,x),center(v,z),span,.26,top,Math.atan2(z-v,x-u),.39)
    })
    return top
  }
  function bench(u,v,y){
    for(const k of [-1,1]){
      b.slab(-u+.69*k,y,v,.092,.715,.624,brown)
      b.slab(-u+.69*k,y,v-.553,.089,.43,.25,brown)
      b.slab(-u+.69*k,y,v+.553,.089,.43,.25,brown)
    }
    for(let i=-2;i<=2;i++)b.slab(-u,y+.71,v+.143*i,1.884,.057,.137,pine)
    for(const k of [-1,1])b.slab(-u,y+.43,v+.553*k,1.799,.061,.248,pine)
    cast(u,v,1.89,1.25,y+.792)
  }
  function porches(){
    // #36 has an angled terrace facing the bay. The west return has
    // close transverse planks. There is no opening in the north rail.
    const pier=deck('36',[[-17.36,55.95],[-15.51,57.45],[-20.24,64.64],
      [-25.08,61.61],[-23.78,58.76]],0xbba17e)
    deck('36',[[-25.08,61.61],[-20.24,64.64],[-16.7,69.81],[-20.29,70.62],[-22.9,67.32]])
    for(let i=0;i<20;i++){
      const u=-24.895+.101*i,v=61.935+.265*i
      edge(pier,pier,.93,[u+.086,v+.59],[u+1.234,v+.158],.267,-.012,.013,
        i%3?0x92745c:0x856c54,-807)
    }
    deck('36',[[-20.29,70.62],[-16.7,69.81],[-10.49,69.49],[-10.49,74.94],[-20.29,74.94]])
    fence([[-17.36,55.95],[-23.78,58.76],[-25.08,61.61],[-22.9,67.32],
      [-20.29,70.62],[-20.29,74.94],[-10.49,74.94],[-10.49,70.01]],'rails',0xaa9277,.932,pier)
    // The two pale covers are resolved only from above. Their height
    // and the trim below them are estimated.
    for(const [u,v,w,d,h,c] of [[-15.62,73.02,2.14,2.12,.75,0x8b8f90],[-12.36,72.78,2.31,2.71,.883,0x626b76]]){
      b.slab(-u,pier-.011,v,w-.14,h,d-.14,brown,-802)
      b.slab(-u,pier+h-.04,v,w,.09,d,c)
      b.slab(-u,pier+h+.051,v,.037,.009,d-.011,0x515455)
      cast(u,v,w,d,pier+h+.06)
    }
    bench(-19.12,72.89,pier)
    // Timber screens around the sunroom. The bright garage apron on
    // its left is part of the cut paving, not elevated wood.
    deck('34',[[11.13,52.38],[15.61,50.61],[23.31,52.21],[23.31,55.1],[12.3,55.1]],0xb5815d)
    const north=deck('34',rect(13.31,23.28,70.18,76.52),0x885e44)
    deck('34',rect(5.05,13.31,75.14,78.11),0x9a654d)
    fence([[5.1,75.23],[5.1,78.11],[13.33,78.11],[13.33,76.52],[23.28,76.52],[23.28,70.33]],
      'rails',brown,.92,north)
    bench(20.43,73.26,north)
    const west=deck('28',rect(40.21,44.6,66.39,72.25),0x966450)
    fence([[44.22,72.25],[40.21,72.25],[40.21,66.39]],'plank',brown,1.064,west)
    const terrace=deck('32',rect(9.63,12.96,26.46,34.86))
    fence([[9.63,26.81],[9.63,34.86],[15.91,34.86]],'screen',brown,1.553,terrace)
    deck('38',rect(-19.66,-16.8,23.28,31.19),0xb58e6b)
    deck('38',[[-19.66,31.19],[-16.88,31.19],[-16.88,39.89],[-21.08,37.79]],0xa9865e)
    fence([[-19.72,23.7],[-19.72,31.08],[-21.08,37.79],[-18.87,39.01]],'plank',pine,1.19,levels.get('38'))
    deck('30',rect(33.58,37.81,22.02,31.84),0xa69f89)
    const yellow=deck('46',[[-33.65,-85.89],[-26.06,-89.48],[-25.32,-80.55],[-33.62,-80.53]],0x915539)
    fence([[-33.65,-81.01],[-33.65,-85.89],[-26.06,-89.48]],'screen',stain,1.59,yellow)
    bench(-29.86,-83.3,yellow)
    // Low porch, end cheeks, the warm double rail and its pedestrian gap.
    const trim=0xe4b347
    for(const v of [-89.51,-74.88,-70.62,-63.67]){
      const u=-16.71,y=level(u,v)
      b.slab(-u,y+.019,v,1.57,2.463,.122,trim,-802)
      b.slab(-u,y+2.465,v,1.65,.082,.142,white)
      cast(u,v,1.61,.16,y+2.55)
    }
    fence([[-16.61,-90.57],[-8.69,-90.57],[-8.69,-83.42]],'pier',stain,.903)
    fence([[-8.69,-81.98],[-8.69,-75.46]],'pier',stain,.903)
    fence([[-8.87,-63.31],[-8.87,-50.32]],'low',stone,.351)
    fence([[5.6,-98.5],[10.22,-98.5],[22.59,-98.5],[25.16,-96.42]],'pier',white,1.11)
    fence([[5.6,-98.5],[5.26,-94.14],[5.26,-89.12]],'pier',white,1.11)
    fence([[5.26,-89.12],[5.26,-82.59],[10.87,-82.59]],'slats',white,1.17)
    fence([[4.48,-75.04],[10.96,-75.04]],'pier',white,1.08)
    fence([[4.49,-59.13],[11.86,-59.13]],'slats',white,1.168)
    fence([[4.49,-52.49],[4.49,-45.18],[12.81,-45.18]],'slats',white,1.192)
    fence([[7.59,-41.42],[14.15,-41.42],[14.15,-44.76]],'screen',brown,1.725)
    fence([[4.58,-38.48],[4.58,-21.66]],'low',white,.497)
    fence([[-8.76,-30.79],[-8.76,-23.46]],'pier',0x8b7052,.939)
    fence([[-8.76,-22.29],[-8.76,-9.31]],'pier',0x776449,.947)
    fence([[-15.86,9.85],[-4.81,9.85],[-4.81,13.71]],'pier',0x715237,1.09)
    fence([[-3.87,24.64],[-3.87,38.57],[-8.83,38.57]],'rails',0x695542,.89)
    fence([[5.67,8.37],[5.67,9.77],[12.21,9.77]],'low',0x737467,.424)
    fence([[21.68,8.42],[45.57,8.42]],'low',0x9a9286,.249)
    fence([[27.76,11.35],[27.76,34.23]],'rails',0x836647,.887)
    fence([[53.78,28.53],[53.78,37.48]],'rails',white,.932)
    fence([[61.39,10.56],[61.39,36.03]],'low',0x817d79,.288)
  }
  b.frame([-2146,-78],C,-S,porches)
  const world=(u,y,v)=>{
    const [e,n]=townEN(u,v)
    return [-e,y,n]
  }
  // Leaf clusters never act as steps. Their woody cores and trunks are
  // in the opaque walk mesh. Place the shoots out from these supports
  // so a hiker can look through a broken silhouette, even at eye level.
  const tone=()=>paint[Math.floor(rnd()*paint.length)]
  const seed=random(48228)
  const leaves=()=>5.038+.056*seed()
  function crown(x,y,z,w,h,a,tint,light){
    for(let k=0;k<2;k++){
      const c=Math.cos(a+1.529*k)*w,s=Math.sin(a+1.529*k)*w
      const shift=k?.197:-.113
      green.quad([x-c*.62,y,z-s*.62],[x+c*.62,y,z+s*.62],
        [x+c*.59+s*shift,y+h,z+s*.59-c*shift],[x-c*.59+s*shift,y+h,z-s*.59-c*shift],
        tint,k?light:light*.93,1,1,leaves())
    }
  }
  function shrub(line,width,height){
    const color=tone()
    walk(line,(a,d,x,z)=>{
      const dx=x-a,dz=z-d,L=Math.hypot(dx,dz),count=Math.ceil(L/.48)
      const side=dz/L,fwd=-dx/L
      let last
      for(let i=0;i<=count;i++){
        const u=a+dx*i/count,v=d+dz*i/count,h=level(u,v)
        const H=height*(.924+.093*rnd()+.04*Math.cos(i*.52))
        const end=!i||i===count,W=width*(.20+.083*rnd())*(end?.48:1)
        const pt=(w,y)=>world(u+side*w,h+y,v+fwd*w)
        const mid=H*(end?.58:.748+.067*rnd())
        const row=[pt(-W,.014),pt(-1.06*W,mid*.69),pt(-.61*W,mid),
          pt(.67*W,mid),pt(W,mid*.78),pt(W,.014)]
        if(i){
          for(let k=1;k<row.length;k++){
            b.quad(last[k-1],last[k],row[k],row[k-1],color,[0,.43,.65,.94,.59,.41][k],
              H*.7,L/count,-811)
          }
        }
        if(i===0||i===count)b.facet(row.map(p=>[...p,0,0]),color,.53,-811)
        last=row
        for(let k=0;k<7;k++){
          const t=.44*(rnd()-.5),r=width*(k>=6?.32*(rnd()-.5):(k%2?-1:1)*(.183+.16*rnd()))
          const [xx,,zz]=world(u+r*side+t*fwd,h,v+r*fwd-t*side)
          const rise=k>=6?.502:k>=4?.38:k>=2?.145:-.044
          crown(xx,h+rise*H,zz,.476+.227*rnd(),H*(.589+.197*rnd()),rnd()*6.28,
            k<3?color:tone(),.69+.41*rise+.332*rnd())
        }
        if(end)crown(...pt(0,-.02),width*.91,H*1.071,rnd()*6.28,color,.89)
      }
      cast((x+a)*.5,(z+d)*.5,L,width,Math.max(level(a,d),level(x,z))+1.23*height,
        Math.atan2(dz,dx),.66)
    })
  }
  function grove(u,v,h,r,seed){
    const [e,n]=townEN(u,v),x=-e,z=n,y=level(u,v)
    // A light trunk, sheltering branches and loose clumps of leaves.
    const base=h*.211
    b.tube(x,y-.127,z,.044+.023*h,.015*h,h*.627,0x5b5142,6)
    const wood=seed===2?0x61533d:0x65584c
    const tint=paint[seed%paint.length]
    for(let i=0;i<17;i++){
      const a=i*2.399+.552*rnd(),c=Math.cos(a),s=Math.sin(a)
      const rise=(i+.5)/17,t=.24+.54*rise
      const d=r*(.468+.467*rnd())*Math.sqrt(1-.822*rise*rise)
      const tx=x+d*c-.082*h*rise,tz=z+d*s,ty=y+h*t
      cord(b,[x,y+base+.36*h*rise,z],[tx,ty+.067*h,tz],h*(.0029+.003*rnd()),wood,.046*h)
      for(let k=0;k<5;k++){
        const an=a+2.4*k,q=r*(.06+.329*rnd())
        const X=tx+Math.cos(an)*q,Z=tz+Math.sin(an)*q
        const Y=ty+.078*h*(rnd()*2-1)
        const light=.624+.572*rise+.29*rnd()
        const W=(.472+.439*rnd())*r,H=h*(.172+.213*rnd())
        if(k===1||k===4)cord(b,[tx,ty+.056*h,tz],[X,Y+.129*h,Z],.015,wood)
        crown(X,Y,Z,W,H,an,k%2?tint:tone(),light)
        const dx=Math.cos(an)*W,dz=Math.sin(an)*W
        green.quad([X-dx*.686,Y,Z-dz*.686],[X+dx*.686,Y,Z+dz*.686],
          [X+dx*.61,Y+H,Z+dz*.61],[X-dx*.61,Y+H,Z-dz*.61],tint,light,1,1,leaves())
      }
    }
    obstacle(e,n,r*2.44,r*2.44,y+h*1.24)
    shades.tree(e,n,r,h)
    shades.ambient(e,n,.382,.382,0,.89,.51)
  }
  // The two spruce leaders are particularly clear in frames 122 and
  // 139. Give the whorls space between them and slope the tips upwards.
  const cone=random(81152)
  function spruce(u,v,h,r){
    const [e,n]=townEN(u,v),x=-e,y=level(u,v)
    const needles=[0x37452d,0x374530,0x465338,0x4a5735,0x263c2a]
    b.tube(x,y-.1,n,.023*h,.012*h,h*.49,0x514437,6)
    green.tube(x,y+.48*h,n,.012*h,.009,h*.52,0x554031,5)
    const count=Math.ceil(6+h*1.35)
    for(let i=0;i<count;i++){
      const t=(i+.44)/count,f=.087+.862*t,bh=y+h*f
      const radius=r*(1.11-1.058*t)*(.83+.29*cone())
      const twig=h*(.074-.044*t)
      const whorl=5+Math.floor(3*cone())
      for(let j=0;j<whorl;j++){
        const a=(j+.39*cone())*6.283/whorl+2.398*i,c=Math.cos(a),s=Math.sin(a)
        const length=radius*(.786+.344*cone()),rise=h*(.018+.032*cone()+.016*t)
        const top=bh+rise
        cord(green,[x,bh,n],[x+c*length,top,n+s*length],.0037*h*(1.-.69*t),0x46392d)
        const tint=needles[Math.floor(cone()*needles.length)]
        for(let k=0;k<5;k++){
          const l=k/4,w=twig*(1.28-.44*l)
          const reach=length*(.124+.87*l),wing=twig*(cone()-.5)
          const X=x+c*reach+s*wing,Z=n+s*reach-c*wing
          const Y=bh+rise*l*l-w*(.81-.52*l)+h*(cone()-.5)*.018
          crown(X,Y,Z,w*(1.51-.45*l),w*(1.43+.27*cone()),a+.83+cone(),
            tint,.61+.426*l+.28*t+.236*cone())
        }
      }
    }
    obstacle(e,n,r*2.43,r*2.43,y+1.05*h)
    shades.tree(e,n,r,h)
    shades.ambient(e,n,.38,.38,0,.89,.57)
  }
  for(const p of [[-10.41,13.57,5.59,1.76],[-4.81,13.85,6.56,2.377],[-54.83,-6,4.37,1.57],
    [-17,36.89,3.52,1.12],[-24.08,-33.37,3.79,1.19],[-42.89,-46.47,3.67,1.33],
    [32.59,37.27,3.29,1.43],[5.53,32.37,3.9,1.166],[6.12,35.4,4.07,1.27]])spruce(...p)
  const woodlots=[
    [24.04,11.28,5.72,2.83],[19.77,11.15,6.57,2.929],[23.41,13.57,4.45,1.81],
    [-18.56,11.28,2.86,1.27],
    [-25.73,30.4,2.83,1.71],[-56.54,25.51,3.27,1.76],[-28.61,-28.19,3.63,1.62],
    [-14.27,-17.43,3.49,1.27],[-16.43,-24.61,3.81,1.51],[-15.53,-11.37,2.93,1.37],
    [6.34,-37.74,4.17,1.28],[6.12,-32.71,3.83,1.54],[5.58,-23.79,3.68,1.44],
    [6.65,-86.75,5.11,1.76],[6.73,-83.89,3.77,1.27],[9.98,-49.71,2.58,1.24],
    [-34.78,-74.93,3.09,1.32],[-41.3,-85.21,3.84,2.12],
    [-40.35,-8.33,4.04,1.91],[-41.44,-32.79,3.52,1.87],
    [-65.83,-30.16,3.82,1.49],[-12.44,-57,2.78,1.32],[59.83,-18.66,3.14,1.56]
  ]
  woodlots.forEach(([u,v,h,r],i)=>grove(u,v,h,r,i))
  b.frame([-2146,-78],C,-S,()=>{
    fence([[12.48,9.01],[19.94,9.01],[22.51,9.18]],'rails',0x433025,.811)
  })
  for(const [line,width,height] of [
    [[[-26.12,8.81],[-18.37,9.57],[-15.87,9.75]],1.09,.87],
    [[[-15.97,10.49],[-4.36,10.48],[-4.17,13.82]],1.29,1.32],
    [[[-4.68,25.27],[-4.69,38.3],[-6.78,39.88],[-22.11,39.79]],1.29,1.48],
    [[[-25.07,11.66],[-24.89,29.33]],1.21,.891],
    [[[-23.87,42.5],[-2.68,42.69]],.74,.879],
    [[[-55.92,39.78],[-37.09,39.81],[-37.05,33.86]],1.171,.986],
    [[[5.48,8.12],[5.51,9.65],[11.67,9.61]],.911,.942],
    [[[12.58,10.18],[17.55,10.18],[22.16,10.16]],1.37,.871],
    [[[21.21,9.38],[27.55,9.45],[27.6,34.61]],1.477,1.102],
    [[[5.88,24.76],[5.8,37.62],[7.35,41.16],[16.64,42.12]],1.52,1.71],
    [[[13.43,35.47],[25.19,35.32]],1.31,1.294],
    [[[33.23,10.91],[45.42,10.85]],.911,.993],
    [[[27.61,40.3],[27.67,73.84]],1.41,1.293],
    [[[10.29,46.79],[14.83,45.47],[39.13,45.73]],1.43,1.213],
    [[[5.34,-37.84],[5.48,-21.46]],1.677,1.65],
    [[[5.86,-74.63],[11.3,-74.6]],.71,1.06],
    [[[6.11,-95.81],[6.19,-88.82]],1.192,1.339],
    [[[-10.43,-30.62],[-10.34,-23.59]],1.42,1.063],
    [[[-13.18,-21.4],[-13.24,-11.37]],1.497,1.101],
    [[[-16.57,-9.28],[-9.87,-9.26]],.87,1.04],
    [[[-33.47,-24.31],[-33.43,-6.84]],1.59,1.264],
    [[[-29.77,.47],[-46.21,.51]],.91,.82],
    [[[-51.37,-22.02],[-50.22,-2.41]],1.211,1.64],
    [[[-42.44,-96.88],[-42.31,-67.46]],1.473,1.231],
    [[[-11.32,-61.37],[-11.1,-53.86]],1.381,1.33]
  ])shrub(line,width,height)
}

