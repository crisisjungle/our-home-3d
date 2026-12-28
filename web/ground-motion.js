// 浅层走滑、全球平均路径。BSSA14 水平 RotD50 与 SBSA16 竖向。
// 系数及单位见 docs/modules/earthquake.md。Rjb ≤ 100 km，225 ≤ Vs30 ≤ 760 m/s，
// 因此无需远距方差修正，也未触及线性场地项的速度上限。
export const hz=90, gravity=9.81
const horizontal=[
  // e1, e4, e5, e6, Mh, c1, c2, c3, h, c, f4, f5, τ1, τ2, φ1, φ2, ΔφV
  [.4856,1.431,.05053,-.1662,5.5,-1.134,.1917,-.008088,4.5,-.6,-.15,-.00701,.398,.348,.695,.495,.07],
  [5.078,1.073,-.1536,.2252,6.2,-1.243,.1489,-.00344,5.3,-.84,-.1,-.00844,.401,.346,.644,.552,.08]
]
const vertical=[
  [.2337,1.247,0,.02257,5.5,-1.175,.1577,-.009222,5.1,-.329,-.05,-.00701,.47631,.37634,.71175,.53387],
  [4.292,.9925,-.1114,.247,6.2,-1.254,.1715,-.0034,6.9,-.518,-.03,-.00844,.38571,.34879,.58241,.59672]
]
const {exp,log,min,max,sin,cos,PI}=Math
const clamp=(n,a,b)=>max(a,min(b,n))

function estimate(rows,m,distance,vs30,residual){
  let rockPga
  return rows.map(([e1,e4,e5,e6,mh,c1,c2,c3,h,c,f4,f5,t1,t2,p1,p2,dfv=0],i)=>{
    const dm=m-mh,r=Math.hypot(distance,h)
    const source=e1+dm*(dm<=0?e4+e5*dm:e6)
    const path=(c1+c2*(m-4.5))*log(r)+c3*(r-1)
    if(!i)rockPga=exp(source+path)
    const site=c*log(vs30/760)+f4*(exp(f5*(vs30-360))-exp(f5*400))*Math.log1p(rockPga/.1)
    const w=clamp(m-4.5,0,1)
    const phi=p1+w*(p2-p1)-dfv*max(0,log(300/vs30)/log(300/225))
    const sigma=Math.hypot(t1+w*(t2-t1),phi)
    return exp(source+path+site+residual*sigma) // PGA (g), PGV (cm/s)
  })
}

// Afshari & Stewart (2016) 走滑 D5–95，用于推荐演练长度。假设破裂到地表、盆地取平均。
function suggestedSeconds(m,r,vs){
  const stress=exp(3.467+.9443*(min(m,7.4)-6)-3.911*max(0,m-7.4))
  const source=m<=5.2?2.302:Math.cbrt(10**(1.5*m+16.05)/stress)/(4.9e6*3.2)
  const path=.3165*min(r,10)+.2539*clamp(r-10,0,40)+.0932*max(0,r-50)
  const significant=(source+path)*(min(vs,600)/369.9)**(-.3183)
  return clamp(Math.round(significant*1.65),5,45)
}

export function scenario(options={}){
  const {magnitude=6.5,distance=5,vs30=360,residual=0,duration=0}=options
  if(![magnitude,distance,vs30].every(Number.isFinite)||magnitude<3||magnitude>8||
      distance<0||distance>100||vs30<225||vs30>760||![-1,0,1].includes(residual)||
      ![0,5,10,15,30].includes(duration))throw RangeError('地震参数超出模拟范围')
  const [pga,pgv]=estimate(horizontal,magnitude,distance,vs30,residual)
  const [verticalPga,verticalPgv]=estimate(vertical,magnitude,distance,vs30,residual)
  // Worden et al. (2012) 仅 PGV 的简式，MMI 只作震感参考，不参与驱动物理。
  const v=Math.log10(pgv)
  const mmi=clamp(Math.round(v<=.53?3.78+1.47*v:2.89+3.16*v),1,10)
  return {magnitude,distance,vs30,residual,duration:duration||suggestedSeconds(magnitude,distance,vs30),
    pga,pgv,verticalPga,verticalPgv,mmi}
}

// 构造速度波包，前段较弱，中间多次增减，尾段衰减。去掉速度积分的偏置，
// 再作离散差分得到加速度，使地面速度和位移在末尾回零。
function packet(length,f,axis,high){
  const v=new Float64Array(length+1),env=new Float64Array(length+1)
  const phase=axis*2.13+(high?1.2:0)
  let sum=0,weight=0
  for(let i=1;i<length;i++){
    const t=i/hz,u=i/length
    const ramp=sin(.5*PI*min(1,u/.17,(1-u)/.32))**2
    const e=env[i]=ramp*(.68+.22*sin(17*u-2)+.1*cos(4.2*t+phase))
    const a=2*PI*f*t
    v[i]=e*(sin(.92*a+phase+.64*sin(2.3*t))+.52*cos(1.23*a-1.7*phase)+
      .38*sin(.67*a+2.1*phase+.9*cos(1.8*t))+.22*cos(1.68*a+.6*phase))
    sum+=v[i];weight+=e
  }
  for(let i=1;i<length;i++)v[i]-=env[i]*sum/weight
  return v
}

// 以 5° 间隔旋转水平轴，取各方向绝对峰值的中位数，近似 RotD50。
const angles=Array.from({length:36},(_,i)=>[cos(i*PI/36),sin(i*PI/36)])
function peak(x,z){
  if(!z){
    let p=0
    for(let i=0;i<x.length;i++)p=max(p,Math.abs(x[i]))
    return p
  }
  const peaks=angles.map(([c,s])=>{
    let p=0
    for(let i=0;i<x.length;i++)p=max(p,Math.abs(x[i]*c+z[i]*s))
    return p
  }).sort((a,b)=>a-b)
  return (peaks[17]+peaks[18])/2
}

function calibrated(length,pga,pgv,axes){
  const ratio=pga*gravity/(pgv/100)
  const f=ratio/(2*PI)
  const bands=axes.map(axis=>[packet(length,.39*f,axis,false),packet(length,min(18,2.35*f),axis,true)])
  const velocities=axes.map(()=>new Float64Array(length))
  const accelerations=axes.map(()=>new Float64Array(length))
  // 同时匹配峰值加速度和峰值速度。二者的比值决定快振与慢摆的配比。
  let lo=0,hi=1,scale
  for(let pass=0;pass<16;pass++){
    const k=(lo+hi)/2
    for(let j=0;j<axes.length;j++){
      const [slow,fast]=bands[j],v=velocities[j],a=accelerations[j]
      let last=0
      for(let i=0;i<length;i++){
        v[i]=(1-k)*slow[i+1]+k*fast[i+1]
        a[i]=(v[i]-last)*hz
        last=v[i]
      }
    }
    const pa=peak(...accelerations),pv=peak(...velocities)
    scale=pga*gravity/pa
    if(pa/pv>ratio)hi=k
    else lo=k
    if(Math.abs(pa/pv/ratio-1)<.0001)break
  }
  return accelerations.map(values=>values.map(v=>v*scale))
}

export function synthesize(s){
  const n=hz*s.duration
  const [x,z]=calibrated(n,s.pga,s.pgv,[0,1])
  const [y]=calibrated(n,s.verticalPga,s.verticalPgv,[2])
  return {x,y,z}
}
