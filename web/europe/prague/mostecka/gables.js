// Mostecká 272/1, IPR 77638. Metric stations run across the square,
// depth runs up the principal slope. U0 coordinates use the original
// 1920 × 1440 exposure already in the local album. The timber and four
// windows are different cuts of the same building, not a shared decal.
import {mix} from '../vitus/mesh.js'
import {axis} from './passage.js'
export const dormers=[
 // ridge station, front depth, top, width between painted cheeks,
 // cornice in U0 (left, top, right), unpainted glass (four corners)
 [2.865,1.74,31.126,1.097,[[642,260],[670,241],[701,247]],[[665,282],[687,278],[664,315],[687,310]]],
 [7.602,1.86,31.141,1.062,[[869,211],[897,190],[930,196]],[[892,234],[917,229],[892,268],[918,263]]],
 [11.161,1.91,31.164,1.081,[[1045,172],[1076,152],[1108,159]],[[1068,199],[1096,194],[1068,236],[1096,232]]],
 [16.291,1.82,31.181,1.11,[[1327,113],[1361,93],[1402,100]],[[1355,140],[1384,136],[1355,179],[1384,174]]],
]
const at=(u,d,h)=>axis(u,h,-d)
const map=(x,y)=>[(x+.5)/1920,1-(y+.5)/1440]
const tex=(corners,u,v)=>{
  const [a,b,c,d]=corners
  const along=i=>mix(mix(a[i],b[i],u),mix(c[i],d[i],u),v)
  return map(along(0),along(1))
}
const charcoal=[.058,.034,.025],wood=[.114,.064,.041],trim=[.182,.116,.078],copper=[.118,.065,.038]
const sheet=(u,d)=>27.949+.00145*u+(.6626+.000486*u)*d
const hip=d=>Math.max(.008,-.798+(d-1.391)*.598)
const edge=u=>11.199-u*.011
// U0, clear patch E of the fourth dormer. Local autocorrelation maxima
// [12.064,−2.291] and [4.712,−3.484] pixels. Periods from the 2023
// oblique mesh are .221–.228 m across, .308–.315 m in horizontal run.
const tile=(x,y)=>map(1187.5+x*12.064+y*4.712,223.9-x*2.291-y*3.484)

export function courses(b){
  const N=87,M=36
  // Repeat a measured block of six ridges without wrapping through sky
  // or eaves in the reference. Keep the lower ends of each course proud.
  const atTile=(u,d,i,j)=>{
    const v=Math.min(edge(u),d)
    const s=hip(v)
    const x=Math.min(19.637,Math.max(s,u))
    const amount=[.004,.034,.047,.024,.004][i%4]
    return at(x,v,sheet(x,v)+.04+amount+(j%2===0?.009:0))
  }
  for(let a=0;a<N;a+=6)for(let k=0;k<M;k+=6){
    const n=Math.min(6,N-a),m=Math.min(6,M-k)
    const u1=(a+n)*.226,d0=k*.311
    if(u1<hip(d0)||d0>edge(a*.226))continue
    b.grid('squareRoof',4*n,2*m,(s,t,i,j)=>atTile((a+n*s)*.226,(k+m*t)*.311,i,j),
      (s,t)=>tile(n*s,m*t),(s,t,p,i,j)=>{
        const rib=[.657,.897,1.07,.937,.657][i%4]
        return [rib*(j%2===0?.827:1)*(.953+.083*Math.sin(2.414*k+1.832*a)),0,.172]
      })
  }
  // The rolled lower ends and suspended gutter against the eaves.
  for(let i=0;i<N;i++){
    const u=(i+.48)*.226
    b.grid('squareRoof',7,2,(s,t)=>{
      const a=s*Math.PI
      const x=Math.min(19.653,u-.108*Math.cos(a)),d=mix(-.097,.107,t)
      return at(x,d,sheet(x,d)+.045+.054*Math.sin(a))
    },(s,t)=>tile(i%6+s,.056+.57*t),[.803,0,.304])
  }
  b.grid('joinery',38,10,(s,t)=>{
    const a=mix(-.169,3.161,t)
    return at(19.656*s,-.112+.111*Math.cos(a),27.967+.023*s-.123*Math.sin(a))
  },null,copper)
  for(let j=0;j<=19;j++){
    const u=.21+j*.998
    const path=Array.from({length:10},(_,i)=>at(u,-.112+.123*Math.cos(i*.35),27.967+.023*u/19.65-.136*Math.sin(i*.35)))
    b.rail('iron',path,.012,5,.754)
  }
}

function dormer(b,[center,d,ridge,width,triangle,glass],index){
  const reach=width*.5,gable=reach+.164
  const sill=sheet(center,d)+.092,head=ridge-.682,span=width*.486
  const wall=(u,h,out=0)=>at(center+u,d-out,h)
  const box=(l,r,low,high,out,colour)=>b.prism('joinery',wall,l,r,low,high,-.024,out,colour)
  for(const side of [-1,1]){
    const x=center+side*reach
    const eave=ridge-.482,deep=(eave-sheet(x,0))/.669
    b.grid('squareRoof',6,3,(s,t)=>{
      const v=mix(d,deep,s)
      return at(x,v,mix(sheet(x,v)-.053,eave,t))
    },(s,t)=>map(1109+10*s,218-13*t-3*s),[1.148,0,.231])
    const ends=side<0?[-reach,-span]:[span,reach]
    box(...ends,sill-.19,head+.096,.069,wood)
    const x1=side*span
    box(x1-.041,x1+.041,sill-.034,head,.101,trim)
    for(const v of [sill,head-.127])
      box(x1-.063,x1+.063,v,v+.127,.129,wood)
  }
  box(-reach-.054,reach+.054,sill-.124,sill+.003,.173,charcoal)
  box(-reach-.073,reach+.073,head-.011,head+.097,.148,charcoal)
  b.grid('squareRoof',4,4,(s,t)=>wall((s*2-1)*span,mix(head,sill,t),.033),
    (s,t)=>tex(glass,s,t),[1.154,.076,.234])
  const mullion=[.286,.232,.177]
  box(-.015,.015,sill,head,.054,mullion)
  const bar=mix(sill,head,.498)
  box(-span,span,bar-.013,bar+.014,.055,mullion)
  // Independent projecting cornice, flattened triangular tympanum and
  // a flashing under the verge. The four slopes stop at the tile plane.
  for(const [height,extent,depth,c]of [[.094,.061,.123,wood],[.143,.093,.155,trim],[.202,.135,.188,charcoal]])
    box(-reach-extent,reach+extent,head+height-.061,head+height,depth,c)
  const top=[[-gable,head+.198],[0,ridge-.026],[gable,head+.198]]
  b.face('squareRoof',...top.map(p=>wall(...p,.15)),null,[1.305,0,.293],triangle.map(p=>map(...p)))
  b.rail('joinery',top.map(p=>wall(...p,.171)),.039,6,charcoal)
  b.rail('joinery',top.map(([x,y])=>wall(x*.809,mix(head+.219,y,.801),.162)),.022,5,wood)
  for(const side of [-1,1]){
    const plane=(s,t,off=0)=>{
      const u=center+side*gable*s,y=ridge-.458*s
      const back=(y-sheet(u,0))/.664
      return at(u,mix(d-.193,back,t),y+off)
    }
    b.grid('squareRoof',5,10,(s,t)=>plane(s,t), (s,t)=>tile(s*3.8,t*6),[.641,0,.239])
    b.grid('joinery',3,5,(s,t)=>plane(1,t,-.056*s),null,charcoal)
    for(let j=0;j<=10;j++){
      const x=j/10
      b.rail('joinery',Array.from({length:6},(_,k)=>plane(k/5,x,.007)),.013,5,copper)
    }
    b.rail('joinery',Array.from({length:8},(_,k)=>plane(k/7,1,.019)),.051,5,wood)
  }
  if(index===0){
    // Thin aerial seen just beyond the easternmost roof in E2 and U0.
    const a=at(center-.86,d+.26,ridge-.337)
    const z=at(center-1.668,d+.248,ridge-.254)
    b.line('iron',a,z,.012,4)
    b.line('iron',wall(-reach,head,-.243),z,.007,4)
    for(let k=0;k<7;k++){
      const [x,y,z0]=a.map((n,i)=>mix(n,z[i],k/6))
      b.line('iron',[x,y-.058,z0],[x,y+.064,z0],.009,4)
    }
  }
}
// Three low covers higher on the slope. The small dark space below the
// front lip is visible on U0. Depth and the far returns follow the mesh.
const vents=[
  [5.065,6.879,8.798,1.392,.855],
  [9.561,6.735,8.71,1.426,.943],
  [13.284,6.675,8.814,1.476,.972],
]
function vents272(b){
  // The three covers are mono-pitched. In the 2023 integrated mesh the
  // central rise falls by .28 m per metre of run, with a low crown.
  for(const [center,d,end,width,rise] of vents){
    const half=width*.5
    const slope=(s,t,off=0)=>{
      const u=center+(2*s-1)*half,q=mix(d,end,t)
      const y=sheet(u,q)+mix(rise-.123*(2*s-1)**2,.087,t)+.028*Math.sin(6*Math.PI*s)**2
      return at(u,q,y+off)
    }
    b.grid('squareRoof',24,12,(s,t)=>slope(s,t),(s,t)=>tile(6*s,6*t),
      (s,t,p,i)=>[[.945,1.51,1.61,1.43][i%4],0,.251])
    b.grid('squareRoof',24,2,(s,t)=>slope(s,0,-.115*t),(s,t)=>tile(6*s,.2+t*.5),[1.15,0,.251])
    b.grid('joinery',24,1,(s,t)=>slope(s,.123*t,-.111),null,wood)
    b.grid('joinery',12,2,(s,t)=>{
      const u=center+(s-.5)*width
      return at(u,d+.104,mix(sheet(u,d),sheet(u,d)+rise-.123*(2*s-1)**2,t))
    },null,(s,t)=>[.039-.021*t,.028-.016*t,.022-.012*t])
    for(const k of [0,1]){
      b.grid('squareRoof',8,3,(s,t)=>{
        const p=slope(k,s)
        p[1]=mix(sheet(center+(2*k-1)*half,mix(d,end,s)),p[1],t)
        return p
      },(s,t)=>map(1289+6*s,162-15*t),[.847,0,.327])
      b.grid('joinery',1,2,(s,t)=>{
        const u=center+(k?1:-1)*width*(.288+.154*s)
        return at(u,d+.069,mix(sheet(u,d),sheet(u,d)+rise-.109,t))
      },null,wood)
    }
  }
}

// Multi-flue chimney caps straddle the surveyed ridge. Leave the IPR
// shaft tops in place below these short recesses. The individual deep
// ducts are not observable. Sample the exposed plaster on U0.
export const stacks=[
  [5.404,9.652,1.005,3.111,.055,36.61,[.489,.505,.487,.732,.898]],
  [11.879,10.417,.726,1.401,.044,36.87,[.67,.731]],
  [12.568,11.001,.757,2.068,.051,36.87,[.725,.607,.736]],
  [13.277,11.031,.521,.853,.052,36.87,[.853]],
]
function shafts(b){
  const soot=[.029,.024,.022]
  for(const [u,d,w,h,a,y,rows] of stacks){
    const f=(x,z,off)=>at(u+x*Math.cos(a)-z*Math.sin(a),d+x*Math.sin(a)+z*Math.cos(a),y+off)
    const border=(l,r,p,q,height)=>{
      for(const [i,j,k,m]of [[l,p,r,p],[r,p,r,q],[r,q,l,q],[l,q,l,p]]){
        b.grid('squareRoof',2,3,(s,t)=>f(mix(i,k,s),mix(j,m,s),mix(-.014,height,t)),
          (s,t)=>map(976+s*20,182-t*36),[1.092,0,.145])
      }
      b.grid('squareRoof',2,1,(s,t)=>f(mix(l,r,s),mix(p,q,t),height),
        (s,t)=>map(975+21*s,148+t*9),[1.315,0,.118])
    }
    const rim=Math.min(.152,.206*w)
    border(-.018,rim,0,h,.114)
    border(w-rim,w+.018,0,h,.114)
    let distance=0
    const end=.062
    border(rim,w-rim,0,end+.037,.116)
    for(const length of rows){
      const next=distance+length
      border(rim,w-rim,next-end,next+end*.41,.115)
      b.grid('joinery',2,1,(s,t)=>f(mix(rim,w-rim,s),mix(distance+end*.41,next-end,t),.012),null,soot)
      distance=next
    }
    // Broken limewash on the end of the two chimney groups.
    for(const [xa,za,xb,zb] of [[-.04,-.031,w+.031,-.031],[-.04,-.031,-.04,h],[w+.031,-.031,w+.031,h],[-.04,h,w+.031,h]]){
      b.grid('squareRoof',3,5,(s,t)=>f(mix(xa,xb,s),mix(za,zb,s),mix(-2.418,.014,t)),
        (s,t)=>map(974+24*s,190-49*t),[1.127,0,.192])
    }
  }
}

// Three independently photographed directions constrain the rod, the
// flared collar and the copper ball. E2 clips the tip of the pole.
export const spindle=[-1.7908,.7367,30.5452,31.9231,33.3134]
export function vane(b){
  const [u,d,neck,ball,tip]=spindle
  const [x,,z]=at(u,d,neck)
  b.post('iron',x,z,.018,ball-.122,tip,8,.527)
  b.lathe('petRoof',x,neck,z,[[-.241,.081],[-.168,.129],[-.08,.154],[0,.215],[.058,.208],
    [.099,.124],[.146,.091],[ball-neck-.217,.076],[ball-neck-.091,.081]],14,[.884,0,.167])
  b.lathe('petRoof',x,ball,z,[[-.293,.084],[-.206,.157],[-.141,.184],[-.045,.202],
    [.012,.231],[.046,.218],[.082,.185],[.173,.124],[.202,.105],[.257,.046]],14,[.96,0,.148])
  const pennant=(s,t)=>at(u-.174*s+.024*Math.sin(s*7),d-.354*s,
    tip-.068-.031*s+.034*Math.sin(5*s)-t*(.372-.084*s-.067*Math.max(0,s-.69)))
  b.grid('petRoof',12,3,pennant,(s,t)=>[.231+.56*s,.286+.526*t],[1.381,0,.21])
  b.rail('joinery',Array.from({length:13},(_,i)=>pennant(i/12,0)),.011,4,copper)
}

export function roofs272(b){
  courses(b)
  for(const [i,row] of dormers.entries())dormer(b,row,i)
  vents272(b)
  shafts(b)
}
