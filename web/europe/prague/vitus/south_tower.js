// South tower. U6 and U20 show the stonework without the scaffold
// enclosure in the municipal survey. The lower IPR wall gives the plan.
// Heights are world metres, x and z are in the cathedral frame.
import {excavation} from './excavation.js'
import {frame,mix} from './mesh.js'
const marble='southAshlar',returns='southReturns'
const sat=v=>Math.min(1,Math.max(0,v))
const uv=(x,y)=>[(x-2200)/960,(Math.min(2605,y)-1840)/770]
const elevation=y=>88.14+(1979-y)/39.55
const end=2646
const pierU=1979
const terrace=1916

// The four sides and the blind bay share the same stone courses but the
// projections of the buttresses are different. Parameters on the plate
// always refer to the full-resolution photograph U6.
function strip(b,f,left,right,top,bottom,nu,nv,relief,shade=1){
  const coords=(u,v)=>{
    const y=mix(bottom,top,v)
    const x=mix(typeof left==='function'?left(y):left,
                typeof right==='function'?right(y):right,u)
    return [x,y]
  }
  b.grid(marble,nu,nv,(u,v)=>{
    const [x,y]=coords(u,v)
    return f(f.w*u,elevation(y),relief(x,y,u,v))
  },(u,v)=>uv(...coords(u,v)),shade)
}

function reveal(b,f,i){
  const h=88.14
  // On U20 the inner returns end at the projecting stringcourse.
  // A lower uninterrupted course is used only under that projection.
  const lo=i===0?71.38:78.75
  b.grid(returns,18,21,(u,v)=>{
    const y=mix(lo,h,v)
    const d=.097+.061*Math.exp(-Math.pow((y-78.92)*9,2))+
      (y>80.1?.052:0)*Math.pow(Math.abs(Math.cos(u*Math.PI*5)),16)
    return f(u*f.w,y,d)
  },(u,v)=>[(i+(u*.956+.022))/3,.998-.995*v])
  if(i!==0)strip(b,f,2524,2593,2350,end,4,3,()=>.11,.8)
}

// A shallow hood over the full wall, then the pointed window inside it.
// The photographed mullions and the recessed glass are at separate depths.
function southWindow(b){
  const f=frame([35.035,27.958],[43.575,27.906])
  const depth=(x,y)=>{
    const sill=2402-y
    if(sill<0){
      const dx=Math.abs(x-2788)
      const r=Math.hypot(dx,Math.min(0,y-2484))
      return .158+.078*sat((y-2497)/5)-.10*sat((27-r)/4)
        +.049*Math.exp(-Math.pow((r-34)*.23,2))
    }
    const outer=Math.hypot((x-2775)/197,Math.min(0,y-2152)/156)
    const dx=Math.abs(x-2774)
    const lancet=Math.hypot(dx+55,Math.min(0,y-2197))-115
    const outerCut=.215*sat((outer-.951)*18)
    let d=.185+outerCut+.058*Math.exp(-Math.pow((outer-1.013)*71,2))
    d-=.71*sat((52-lancet)/53)
    if(lancet>0&&lancet<53)d+=.037*Math.cos(lancet*.52)
    if(y>2183&&dx<58){
      for(const m of [2743,2775,2805])d+=.122*Math.exp(-Math.pow((x-m)*.2,2))
    }
    if(y>2330)d=mix(d,.18,sat((y-2330)/66))
    return d
  }
  strip(b,f,y=>2602+(y-1980)*.015,y=>2961+(y-1980)*.04,1976,2402,73,63,depth)
  strip(b,f,y=>2602+(y-1980)*.015,y=>2961+(y-1980)*.04,2402,end,56,25,depth)
  // Recessed stone slope in front of the four lights.
  for(let i=0;i<4;i++){
    const y0=2330+i*17.2
    const w=1.54+i*.272,y=elevation(y0)
    const d=-.29+i*.17
    const a=4.23-w,c=4.23+w
    const right=2833+i*9, left=2718-i*10
    for(const [ya,yb,da,db,ta,tb]of [[y-.412,y-.12,d,d,14,5],[y-.12,y,d,d-.18,5,0]]){
      const va=i*17.2+ta+2330, vb=i*17.2+tb+2330
      b.face(marble,f(a,ya,da),f(c,ya,da),f(c,yb,db),f(a,yb,db),.94,
        [uv(left,va),uv(right,va),uv(right,vb),uv(left,vb)])
    }
  }
  // Stringcourse, including the return above the doorway.
  for(const [y,h,d,v]of [[77.12,.075,.27,.63],[77.225,.125,.37,.42],[77.365,.055,.33,.68]])
    b.prism('southTrim',f,-.06,f.w+.06,y,y+h,.016,d,v)
}

function blindBay(b){
  const f=frame([25.034,28.564],[31.37,28.636])
  const depth=(x,y)=>{
    const dx=Math.abs(x-2397)
    const arch=Math.hypot(dx+42,Math.min(0,y-2100))-92
    const niche=Math.hypot(dx+11,Math.min(0,y-2244))-28
    const support=(y<2300?.085:0)*Math.pow(Math.abs(Math.cos((x-2250)*Math.PI/23)),14)
    if(y>2400)return .161
    if(y>2375)return .105+sat((y-2375)*.061)*.082
    return .207-.214*sat(-arch*.074)-.142*sat(-niche*.17)
      +.066*Math.exp(-Math.pow(arch*.187,2))+support
  }
  strip(b,f,y=>2251-(y-1980)*.039,2498,1977,end,52,67,depth)
  // The low excavation cover sits immediately in front of this wall.
}

function buttress(b,f,x0,x1,mask){
  const depth=(x,y,u)=>{
    const edge=Math.abs(2*u-1)
    const chamfer=.31*sat((edge-.68)/.32)
    const arris=.082*Math.exp(-Math.pow((edge-.575)*23,2))
    if(y>2307)return .196+.092*sat((y-2494)*.28)
    return .11-chamfer+arris
  }
  strip(b,f,x0,x1,pierU,end,28,39,depth)
  // Small corner shafts on either side of the buttress. Their lower
  // crocket-free corbels are recorded by the two oblique returns.
  for(const s of [-1,1]){
    const [x,z]=f.plan(f.w*(.5+s*.373),.02)
    b.lathe('southTrim',x,79.88,z,[[0,.19],[.13,.20],[.26,.177],[.36,.118],
      [4.16,.106],[4.25,.133],[4.31,.127],[7.73,.115],[8,.152],[8.2,.211]],8,mask?.88:.99)
  }
  for(const [y,h,d,s]of [[72.15,.29,.39,.62],[74.84,.12,.347,.72],
    [77.18,.12,.35,.69],[79.77,.113,.29,.55],[79.89,.087,.317,.71]])
    b.prism('southTrim',f,-.067,f.w+.067,y,y+h,-.25,d,s)
}

// Cap the exposed facets at the junction with the retained municipal
// stone parapet. The top extends under the survey, never over the aisle.
function cornice(b,f,x0,x1,top,shade){
  const lo=elevation(pierU),hi=elevation(top)
  strip(b,f,x0,x1,top,pierU,5,11,(x,y)=>.365+.032*Math.cos(y*.259),shade)
  b.prism('southTrim',f,-.12,f.w+.12,lo-.021,lo+.046,-1.84,.403,.55)
  b.prism('southTrim',f,-.29,f.w+.29,lo+.063,lo+.159,-1.72,.462,.72)
  b.prism('southTrim',f,-.31,f.w+.31,hi-.112,hi-.027,-2.82,.405,.48)
  b.prism('southTrim',f,-.35,f.w+.35,hi-.036,hi+.041,-2.5,.447,.67)
  for(const x of [-.04,f.w+.04])b.prism('southTrim',f,x-.055,x+.055,lo,hi,-.62,.39,.57)
}

export function southTower(b){
  excavation(b)
  const path=[[23.41,20.89],[25.034,20.9],[25.034,28.564],[31.26,28.636],
    [31.26,32.384],[35.12,32.414],[35.12,27.958],[43.46,27.906],[43.51,32.416],[46.32,32.41]]
  const wall=path.slice(1).map((p,i)=>frame(path[i],p))
  const [joint,west,niche,shadow,first,side,center,east,last]=wall
  strip(b,joint,2257,2287,pierU,end,3,5,()=>.123)
  reveal(b,west,0)
  blindBay(b)
  reveal(b,shadow,1)
  buttress(b,first,2497,2603,false)
  reveal(b,side,1)
  southWindow(b)
  reveal(b,east,2)
  buttress(b,last,3004,3108,true)
  for(const [f,a,c,y,v] of [
    [west,2250,2464,terrace,1],[niche,2250,2464,terrace,1],
    [shadow,2464,2490,terrace,.78],[first,2498,2591,1906,1.03],
    [side,2610,2744,terrace,.88],[center,2607,2954,terrace,.96],
    [east,2951,2985,terrace,1],[last,2990,3095,1906,.97]])
    cornice(b,f,a,c,y,v)
  // Dark parapet behind the two projecting shafts. Its upper course
  // meets the old shield wall about 1.55 m beyond the window reveal.
  const parapet=frame([34.927,29.793],[43.65,29.753])
  strip(b,parapet,2608,2953,1900,1984,7,7,()=>.24,1.11)
  strip(b,center,2608,2953,1842,1984,7,7,()=>.193,.85)
  for(const d of [0,1])b.prism('southTrim',parapet,-.021,parapet.w+.04,
    88.21+d*1.81,88.329+d*1.81,-2.46,.296,d?.28:.32)
  for(const x of [0,parapet.w])b.prism('southTrim',parapet,x-.106,x+.106,88.01,90.158,-2.41,.36,.31)
  // Narrow joints between the tower bays. They are buried under the
  // mouldings except in a near-tangential view from the Golden Gate.
  for(const p of path.slice(1,-1))
    b.box('southTrim',p[0],71.67,p[1],.33,16.62,.36,.67)
}
