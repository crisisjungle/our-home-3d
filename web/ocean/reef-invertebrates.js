import {point,tint,turn} from './reef-geometry.js'

const {sin,cos,sqrt}=Math
const golden=2.3999632297

// The anchor point comes from the actual mesh, avoiding a second, slightly
// different height approximation under a 2–4 cm animal.
export function worms(mesh,seats,stone){
  const orange=0xff7331,pink=0xf47f96,blue=0x2863f7,cream=0xffefcb
  mesh.mouths=[]
  let centre
  for(const [i,[p,normal]] of seats.entries()){
    const N=normal.clone().lerp(point(0,1,0),.55).normalize()
    const X=point(0,1,0).cross(N).normalize()
    const Z=N.clone().cross(X).normalize()
    const colour=tint([blue,0xffbe16,pink,cream,0xf0a022,blue,orange,cream][i])
    const edge=tint(0xffefd4)
    const s=1-.19*(i%3)
    const mouth=p.clone().addScaledVector(N,.002)
    stone.stem([[p.clone().addScaledVector(N,-.008),.006,tint(0xaf8359)],
      [mouth,.0054,tint(0xe5c38d)],[mouth.clone().addScaledVector(N,.0001),.0041,tint(0x5c4026)],
      [mouth.clone().addScaledVector(N,-.001),0,tint(0x372618)]],12)
    const first=mesh.count
    for(const sign of [-1,1]){
      const shift=X.clone().multiplyScalar(sign)
      const axis=N.clone().addScaledVector(shift,.29).normalize()
      const origin=p.clone().addScaledVector(shift,.006*s)
      const a0=i*2+sign
      const top=origin.clone().addScaledVector(axis,.037*s)
      mesh.stem([[mouth,.003,colour],[origin.clone().addScaledVector(axis,.011*s),.0024,colour],[top,.00018,edge]],6)
      const steps=i<3?122:82
      for(let j=0;j<steps;j++){
        const t=(j+.02)/steps,angle=a0+t*turn*sign*4.55
        const radius=.011*s*(1-t)**.57
        const dim=.63+.33*cos(angle+4*t)
        const C=colour.clone().multiplyScalar(.87+.18*dim).lerp(edge,.12*t)
        const a=origin.clone().lerp(top,t)
        const b=a.clone().addScaledVector(shift,radius*cos(angle)).addScaledVector(Z,radius*sin(angle))
        b.addScaledVector(axis,.0037*(1-t))
        const mid=a.clone().lerp(b,.71)
        mid.addScaledVector(axis,-.0008)
        mesh.stem([[a,.00089*s,C],[mid,.00066*s,C],[b,.00014,edge]],3)
      }
    }
    for(let j=first;j<mesh.count;j++){
      mesh.detail[3*j]=N.x;mesh.detail[3*j+1]=N.y;mesh.detail[3*j+2]=N.z
      mesh.mouths.push(mouth.x,mouth.y,mouth.z)
    }
    if(i===0)centre=p.clone().addScaledVector(N,.017)
  }
  return centre
}

// A fleshy tube wall folded over a pale lip, with an open darker osculum.
export function tubes(mesh,random,p,h,count){
  const first=mesh.count
  const c=tint(0xba6921),lip=tint(0xffd63d),dark=tint(0x452109)
  mesh.oval(p,h*.229,h*.071,h*.21,c,22,8,.131)
  for(let i=0;i<count;i++){
    const a=i*golden,d=h*(i?.24:.03)
    const r=h*(.066+.031*random()),l=h*(.47+.51*random())
    const n=h<.37?29:17
    const at=t=>point(p.x+d*cos(a)*(.43+.7*t)+r*.18*sin(3*t+i),
      p.y+l*t,p.z+d*sin(a)*(.43+.7*t)+r*.16*sin(4*t-i))
    const rows=[[-.24,.83,dark],[.17,.93,c],[.43,1,c],[.62,1.08,c],[.83,1.12,c],[.95,1.04,c],
      [.978,1,lip],[1,.91,lip],[.997,.68,lip],[.93,.62,dark],[.79,.61,dark],[.61,.59,tint(0x291a12)],[.56,0,dark]]
    for(let j=0;j<rows.length;j++){
      const [t,width,tone]=rows[j]
      for(let k=0;k<n;k++){
        const u=k*turn/n
        const D=r*width*(1+.041*sin(3*u+t*6+i)+.024*cos(5*u-2*t)+.012*sin(9*u+4*t+i))
        const P=at(t)
        P.x+=D*cos(u);P.z-=D*sin(u);P.y+=r*.073*sin(3*u+i)
        mesh.vertex(P,tone,.69+.24*t+.11*random())
      }
      if(j)mesh.join(n)
    }
  }
  for(let i=first;i<mesh.count;i++)mesh.detail[3*i+2]=-1
}

export function urchin(mesh,random,p,size,near,macro=false){
  const first=mesh.count,N=macro?349:near?158:67
  const c=tint(0x381643),violet=tint(0x9850a7)
  const x=p.clone().add(point(0,size*.48,0))
  mesh.oval(x,size*.62,size*.46,size*.62,c,macro?28:12,macro?16:8,.041)
  for(let j=0;j<N;j++){
    const a=j*golden+.057*sin(3*j),r=(j+.5)/N
    const y=1-1.42*r,d=sqrt(1-y*y)
    const dir=point(cos(a)*d,y,sin(a)*d)
    const fade=.47+.53*random(),w=size*(.021+.012*random())
    const base=x.clone().addScaledVector(dir,size*.42)
    const tip=x.clone().addScaledVector(dir,size*(.87+.4*random()))
    const hue=violet.clone().multiplyScalar(fade)
    mesh.stem([[base,w,c],[base.clone().lerp(tip,.71),w*.66,hue],[tip,0,hue]],macro?5:3)
    if(macro){
      const short=point(cos(a+.08)*d,y,sin(a+.08)*d)
      const A=x.clone().addScaledVector(short,size*.43)
      const B=x.clone().addScaledVector(short,size*(.7+.13*random()))
      const colour=hue.clone().lerp(tint(0xac79b6),.29)
      mesh.stem([[A,w*.74,c],[B,w*.33,hue],[B.clone().addScaledVector(short,w),0,colour]],3)
    }
  }
  for(let i=first;i<mesh.count;i++)mesh.detail[3*i+2]=-2
}

// One continuous aboral surface. Each stubby spine starts at its own sampled
// surface point, with a paler collar and blunt cap, even on a sloping rock.
export function seaStar(mesh,random,ground,x,z,r){
  const first=mesh.count,base=tint(0x805235),pale=tint(0xeef5ef),collar=tint(0x84bac6)
  const N=170,step=turn/N,centre=ground(x,z)
  function surface(a,t){
    const wave=5*a+.24*sin(2*a)+.13*t*sin(4*a+.5)+.11
    const pulse=.5+.5*cos(wave)
    const lobe=pulse**3.13
    const R=(.306+.684*lobe)*(.955+.062*cos(a*3-.72)+.036*sin(9*a))
    const d=r*t*R,angle=a+.076*t*sin(a*2.89)
    const X=x+d*cos(angle),Z=z-d*sin(angle)
    const floor=ground(X,Z)
    const thick=r*(.11+.171*(1.-t*R))*(1.-.57*t**5)*(.91+.096*cos(wave*2))
    const y=floor+thick+r*(.013*sin(8*a+4*t)+.012*sin(13*a-5*t))*t
    return point(X,y,Z)
  }
  for(let j=0;j<=32;j++){
    for(let i=0;i<N;i++){
      const t=Math.min(1,j/30),p=surface(i*step,t)
      if(j>30)p.y-=r*(j-30)*.116
      const shade=.79+.26*random()+.16*t
      mesh.vertex(p,base,j>30?.53:shade)
    }
    if(j)mesh.join(N)
  }
  // Scatter in surface space, rejecting neighbours to leave gaps for papulae.
  const grown=[],bins=new Map(),cell=r*.046
  for(let k=0;k<6200;k++){
    const a=turn*random(),t=sqrt(random())*.986
    const p=surface(a,t)
    const size=r*(.011+.021*random())*(1.08-.25*t)
    const u=Math.floor(p.x/cell),v=Math.floor(p.z/cell)
    let free=true
    for(let j=-1;j<=1&&free;j++)for(let i=-1;i<=1&&free;i++){
      const near=bins.get((v+j)*1000+u+i)
      if(near?.some(q=>q.p.distanceToSquared(p)<(.991*(size+q.size))**2))free=false
    }
    if(!free)continue
    const key=v*1000+u
    if(!bins.has(key))bins.set(key,[])
    const seed={p,size,a,t}
    bins.get(key).push(seed);grown.push(seed)
  }
  for(const {p,size,a,t} of grown){
    const forward=surface(a,t+.008).sub(p),side=surface(a+.004,t).sub(p)
    const axis=forward.cross(side).normalize()
    if(axis.y<0)axis.negate()
    axis.lerp(point(0,1,0),.31).normalize()
    const at=n=>p.clone().addScaledVector(axis,n*size)
    const tip=pale.clone().lerp(collar,.14+.47*random())
    mesh.stem([[at(-.36),size*1.03,base],[at(.06),size*1.06,collar],
      [at(.27),size*.85,tip],[at(.98),size*.64,tip],[at(1.22),size*.37,pale],[at(1.29),0,pale]],6)
  }
  for(let j=first;j<mesh.count;j++)mesh.detail[3*j+2]=-2
  return point(x,centre+r*.146,z)
}
