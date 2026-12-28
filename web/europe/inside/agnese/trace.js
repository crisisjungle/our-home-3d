// East arm of the south transept. All coordinates in these two windows
// are measured on the separately rectified views in agnese/glazing.py.
const tau=Math.PI*2
const line=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const circle=(x,y,r,n=20)=>line(n,t=>[x+r*Math.cos(tau*t),y+r*Math.sin(tau*t)])
function arch(x,y,w,h){
  return line(16,t=>{
    const a=2*t-1
    return [x+w*a,y+h*Math.sqrt(Math.max(0,1-.88*Math.abs(a)-.12*a*a))]
  })
}
function raised(b,stone,iron,level){
  const ring=(points,r=.026,d=.051,c=1)=>stone(points,d,r,c)
  const bar=(points,r=.016)=>iron(points,.064,r)
  const centre=b.apex-b.height*b.centre,rose=b.width*b.radius
  ring(circle(0,centre,rose,level>1?36:20),.049,.089)
  if(level>1)ring(circle(0,centre,rose+.073,40),.033,.171,2)
  return {ring,bar,centre,rose}
}

export function trace15(b,stone,iron,level){
  const {width,step}=b
  const y=k=>b.bottom+b.height*k/17.58
  const {ring,bar,centre,rose}=raised(b,stone,iron,level)
  if(level>1){
    // Three groups of little red/pink panes in the upper opening.
    for(let i=0;i<3;i++){
      const t=i*tau/3
      const x=rose*.55*Math.sin(t),cy=centre+rose*.55*Math.cos(t)
      ring(circle(x,cy,rose*.447,24),.031,.063)
    }
    // The former S. Giulitta prophets occupy the middle transom,
    // with the middle pair one saddle bar higher than the sides.
    for(let i=1;i<=14;i++){
      if(i>=5&&i<=7)continue
      bar([[-width*.488,y(i)],[width*.488,y(i)]],.018)
    }
    bar([[-.403*step,y(5)],[.403*step,y(5)]])
  }
  for(let j=-1;j<=1;j++){
    const x=j*step,pair=j?4:5
    // The original upper heads are stepped in the opposite direction.
    ring(arch(x,y(j?14.676:14.484),step*.421,step*.378),.044,.123)
    if(level<2)continue
    if(j)bar([[x-.397*step,y(7)],[x+.397*step,y(7)]])
    for(const s of [-1,1]){
      ring(arch(x+s*.209*step,y(pair+.193),.189*step,.237*step),.017,.017)
      const at=(u,v)=>[x+s*step*u,y(pair+v)]
      ring([at(.406,.522),at(.351,.827),at(.237,1.088),at(.135,1.402),
        at(.143,1.663),at(.264,1.868),at(.382,1.979)],.022,.031)
    }
    ring([[x,y(pair)],[x,y(pair+.364)]],.019,.023)
    const cy=y(pair+.807),r=.165*step
    ring(circle(x,cy,r*.51,14),.013,.013)
    for(let i=0;i<3;i++){
      const a=i*tau/3,si=Math.sin(a),co=Math.cos(a)
      ring(line(18,t=>{
        const d=(.214+.143*Math.cos(tau*t))*step
        const e=.142*step*Math.sin(tau*t)
        return [x+d*si+e*co,cy+d*co-e*si]
      }),.011,.014)
    }
  }
}

export function trace16(b,stone,iron,level){
  const {width,step,bottom}=b
  // The three little pierced wheels under the sill have their own
  // stone frame in aisles/index.js. No photograph behind duplicates it.
  const y=k=>bottom+.977+(b.height-.977)*k/9.546
  const {ring,bar,centre,rose}=raised(b,stone,iron,level)
  for(let j=-1;j<=1;j++){
    const x=j*step
    ring(arch(x,y(j?6.675:6.305),step*.431,step*.563),.048,.129)
    if(level>1)bar([[x,y(.03)],[x,y(j?6.816:6.461)]],.0095)
  }
  if(level<2)return
  for(let i=1;i<=6;i++)bar([[-width*.487,y(i)],[width*.487,y(i)]],i===5?.021:.015)
  // Four crooked spokes traced from the white rosette of the upper
  // window on the Chabe01 photo. The flanking wheels have a different
  // structure from San Martino and from those below the sill.
  ring(circle(0,centre,rose*.299,24),.026,.063)
  bar(circle(0,centre,rose*.124,16),.0095)
  for(let i=0;i<4;i++){
    const a=i*tau/4
    const rotate=points=>points.map(([u,v])=>[
      (u*Math.cos(a)-v*Math.sin(a))*rose/138,
      centre+(v*Math.cos(a)+u*Math.sin(a))*rose/138
    ])
    ring(rotate([[45,-4],[50,21],[49,50],[38,76],[17,91],[-9,100],
      [-36,104],[-54,101],[-72,112]]),.027,.081)
    ring(rotate([[42,73],[31,99],[14,119],[-9,137]]),.027,.077)
    ring(rotate([[-44,8],[-27,34],[-8,49],[4,55],[22,44],[44,15]]),.021,.073)
  }
}
