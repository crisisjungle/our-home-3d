import {point,tint,turn} from './reef-geometry.js'

const {PI,sin,cos,sqrt,min,max}=Math
const golden=2.3999632297

// The anemone is an animal with an attached column, a wavy oral disc and
// independent flexible tentacles. Concentric rows terminate short of the mouth.
export function anemone(mesh,random,base){
  const flesh=tint(0xb99a61),fold=tint(0x8f7d50),column=tint(0x635840)
  const N=89
  const rows=[[0,-.09],[.091,-.057],[.118,.022],[.192,.061],[.226,.093],
    [.218,.112],[.166,.126],[.119,.114],[.058,.111],[.034,.12],[.028,.124],[0,.108]]
  for(let j=0;j<rows.length;j++){
    const [r,h]=rows[j],w=r/.226
    for(let i=0;i<N;i++){
      const a=i*turn/N,d=r*(1+w*.071*cos(5*a)+.09*w*sin(3*a))
      const P=point(d*cos(a),h+.019*w*sin(4*a)+.014*w*cos(7*a),-d*sin(a)*.86).add(base)
      const c=j<2?column:j<5||j===11?fold:flesh
      mesh.vertex(P,c,(.85+.13*sin(27*a)+.09*sin(17*a))*(j===11?.29:1),w*.095)
    }
    if(j)mesh.join(N)
  }
  const lips=base.clone().add(point(0,.122,0))
  mesh.oval(lips,.027,.0062,.014,tint(0xd28663),24,8,.06)
  mesh.oval(lips.clone().add(point(0,.004,0)),.021,.0045,.0038,tint(0x54222a),18,6)
  const count=386
  const cream=tint(0xe5e9ca),tips=tint(0xcbd69c)
  const sides=8
  mesh.bulbs=mesh.positions.slice()
  for(let i=0;i<count;i++){
    const a=i*golden+(random()-.5)*.09,s=sqrt(.026+.958*(i+.5)/count)
    const r=s*.197*(1+.069*cos(5*a)+.067*sin(3*a))
    const phase=random()*turn,tilt=.042*s+.015*random()
    const length=(.099+.068*random())*(1-.28*s**3)
    const bulge=.73+random()*.255
    const start=base.clone().add(point(r*cos(a),.094+s*(.019*sin(4*a)+.014*cos(7*a)),-r*sin(a)*.86))
    const reach=base.y+.215+.008*sin(phase)-start.y
    const len=length>reach?reach+.017*Math.tanh((length-reach)/.017):length
    const hue=tint(random()<.38?0xbace95:0xcacf9c,.79+random()*.18)
    const foot=hue.clone().lerp(fold,.6)
    const bulb=hue.clone().lerp(cream,.18+.22*random())
    const tip=tips.clone().lerp(cream,.34+.54*random())
    const path=[]
    // A supple, tapered stalk carries a small rounded bulb. The outer
    // tentacles bow outwards and receive slightly more flow.
    for(const [w,size,c] of [[0,.0059,foot],[.18,.0057,foot],[.34,.0052,hue],[.51,.0049,hue],
      [.65,.0047,hue],[.76,.0044,hue],[.825,.0043,hue],[.87,.0049,bulb],
      [.91,.0059,bulb],[.947,.0061,bulb],[.975,.0051,tip],[.993,.0029,tip],[1,0,tip]]){
      const arc=.007*sin(w*PI)*sin(phase+4.8*w)
      const P=start.clone().add(point(w*tilt*cos(a)+w*.018*sin(phase+3*w)+arc*cos(a+1.2),
        w*len,-w*tilt*sin(a)+w*.022*cos(phase+w*2.7)+arc*sin(a+1.2)))
      path.push([P,size*bulge,c,.048*w+w*w*(.72+.24*s),phase])
    }
    const first=mesh.count,contact=path.at(-4)[0]
    mesh.stem(path,sides)
    for(let v=first;v<mesh.count;v++)mesh.bulbs.push(contact.x,contact.y,contact.z)
  }
}

// Net-like sea fans have both large radiating veins and fine lateral bridges.
// The lattice is made of tubes, leaving real openings through the colony.
export function fan(mesh,random,p,r,angle,lod=1){
  const w=cos(angle),d=sin(angle),k=turn*random(),first=mesh.count
  const rust=p.x<0
  const main=tint(rust?0xf9b35e:0xe2a385),side=tint(rust?0xb36239:0x864875)
  const edge=tint(rust?0xebb072:0xbc81a5)
  const scale=lod===2?1:lod?1.65:2.1
  const hi=lod===2?64:lod?23:10
  function position(t,u){
    const a=u*1.12
    const margin=.95+.044*sin(6*u+k)+.039*cos(12*u+k)+.012*cos(23*u+k)
    const reach=t*margin
    const x=.66*sin(a)*reach+.049*sin(k+2.2*t)*t
    const y=.087+reach*(.97-.41*u*u)
    const z=(.048*sin(4*u+2.76*t+k)+.047*cos(6*u-2*t+k))*t
    return point(p.x+r*(w*x-d*z),p.y+r*y,p.z+r*(d*x+w*z))
  }
  function link(a,b,width,col){
    mesh.stem([[a,width,col],[b,width*.92,col]],3)
  }
  const base=position(0,0)
  mesh.stem([[p.clone().add(point(0,-.052,0)),.047*r,main],[base,.022*r,main],[position(.26,0),.012*r,side]],9)
  let last=[base]
  // New rows fork as they widen. Every segment has a predecessor, but
  // only some neighbours fuse, so the apertures vary at the free margin.
  for(let j=1;j<=hi;j++){
    const next=[],s=j/hi,segments=Math.ceil(j*1.76)
    for(let i=0;i<=segments;i++){
      const a=i/segments,t=max(0,s+(random()-.5)*.76/hi)
      const u=2*a-1+(random()-.5)*.93/segments+.38*sin(j*.65+i*.85)/segments
      const col=side.clone().lerp(edge,.23*t+.32*random())
      const S=position(t,u),V=last[Math.round(a*(last.length-1))]
      const width=(.0024+.002*random())*r*scale
      link(V,S,width,col)
      if(i&&random()>.22)link(next[i-1],S,width*.85,col)
      next.push(S)
    }
    last=next
  }
  const rays=lod===2?14:lod?9:6,res=lod===2?31:lod?21:9
  for(let i=0;i<=rays;i++){
    const path=[],arc=i*2/rays-1
    for(let j=0;j<=res;j++){
      const t=.95*j/res
      const split=Math.max(0,1-t*2.89)
      const u=arc+split*(Math.round(arc*2)*.5-arc)+.037*sin(13*t+k+i)
      const P=position(t,u)
      path.push([P,r*(.013-.010*t),main.clone().lerp(side,t*.66)])
    }
    mesh.stem(path,5)
  }
  // Compute displacement from the same local height for every branch.
  // Two tubes that meet at a joint cannot drift apart as the fan bends.
  for(let i=first;i<mesh.count;i++){
    const h=max(0,mesh.positions[3*i+1]-p.y)
    mesh.detail[3*i]=h*h/r
  }
}

export function whip(mesh,random,p,r,hex){
  const c=tint(hex),tip=c.clone().lerp(tint(0xffdda3),.46)
  for(let i=0;i<9;i++){
    const a=i*golden,l=r*(.54+random()*.44)
    const path=[]
    for(let j=0;j<=13;j++){
      const t=j/13
      const P=p.clone().add(point((.21*cos(a)*t+.09*sin(t*3.3)*t)*r,t*l,t*.12*sin(a)*r))
      path.push([P,r*.019*(1-.45*t)*(j===13?0:1),c.clone().lerp(tip,t**3),t*t*r])
    }
    mesh.stem(path,5)
  }
}

// A kelp blade grows from one pneumatocyst, not from the rock or from
// its neighbour. Its central rib, curled blade edges and tip move together.
function blade(mesh,P,a,k,l,width,c,lod){
  const nx=lod===2?5:lod?3:2,ny=lod===2?17:lod?10:5
  const front=cos(a),side=sin(a)
  const bow=sin(k)*.37
  // In the right foreground the end of each long blade droops back toward
  // the bottom after a short, nearly horizontal sweep out of its bladder.
  const down=lod===2&&P.x>0
  const rise=down?-(.38+.19*cos(k*.93))*min(1,max(0,(P.y+1.02)*1.94)):.17+.44*cos(k*.93)
  for(let j=0;j<=ny;j++){
    const u=j/ny
    const reach=l*u*(.53+.4*u)
    const arch=l*(rise*(down?u*u:u)+.145*sin(PI*u)+.06*u*sin(k+9*u))
    const curve=l*(bow*u*u+.054*sin(k*.45+u*7.)*u)
    const roll=.91*sin(k+u*5)+.24*sin(7*u)
    const diam=width*(sin(PI*u)**.59)*(.52+.68*u)
    for(let i=0;i<=nx;i++){
      const v=2*i/nx-1
      const frill=sin(23*u+k+3*v)+.39*sin(47*u-2*v)
      const across=diam*v*(1+.21*frill)
      const up=diam*(.13*(1-Math.abs(v))-.18*v*v+.29*frill*v*v)
      const y=arch+up*cos(roll)+across*sin(roll)
      const z=curve+up*sin(roll)-across*cos(roll)
      const Q=point(P.x+reach*front-z*side,P.y+y,P.z+reach*side+z*front)
      if(Q.y>5.65)Q.y=5.65+.26*Math.tanh((Q.y-5.65)/.26)
      mesh.vertex(Q,c,.79+.19*u+.15*Math.abs(v),u,k,v)
    }
    if(j)mesh.join(nx+1,false)
  }
}

export function kelp(mesh,random,p,height,lod,number=3){
  const first=mesh.positions.length
  const far=!lod&&p.z< -7.5
  const c=tint(far?0x234234:0x82621a),pale=tint(far?0x355139:0xb0903c),root=tint(0x514120)
  const leaves=lod===2?34:lod?22:15
  const bladder=lod===2?8:5
  const fronds=far?[0x283a23,0x244035,0x334c2f]:
    lod===2&&p.x>0?[0x6d3918,0x86501f,0x643419,0x70431a,0x623414]:
    [0x87591d,0xad8d27,0x8c5d27,0x7d831f,0x87501d]
  if(lod)for(let i=0;i<23;i++){
    const a=golden*i,w=.069+.14*random()
    const path=[]
    for(let j=0;j<6;j++){
      const t=j/5,theta=a+t*.29*sin(a+8*t)
      path.push([p.clone().add(point(cos(theta)*w*t,.13*(1-t*t)-.067*t,sin(theta)*w*t)),
        .013*(1-.85*t),root])
    }
    mesh.stem(path,4)
  }
  for(let n=0;n<number;n++){
    const phase=random()*turn
    const leanX=.35*sin(phase)+.21*random()
    const leanZ=.4*cos(phase+.72)
    function rope(t){
      return p.clone().add(point(
        leanX*t+.40*sin(4.9*t+phase)*t+.19*t+.12*sin(6.6*t),
        t*height,
        leanZ*t+.29*sin(6.8*t+phase)*t))
    }
    const path=[]
    for(let j=0;j<=leaves*2;j++)path.push([rope(j/(leaves*2)),(.013-.0064*j/(leaves*2))*(far?1.8:1),c])
    mesh.stem(path,lod?6:4)
    for(let j=1;j<=leaves;j++){
      const t=(j-.5+.85*random())/leaves
      const P=rope(t)
      const a=phase+golden*j+random()*.91
      const C=tint(fronds[Math.floor(random()*fronds.length)],.76+.58*random())
      const w=.016+random()*.011
      const bulb=P.clone().add(point(w*cos(a),w,w*sin(a)))
      mesh.oval(bulb,w,w*1.75,w,pale,bladder,lod===2?6:3)
      const Q=bulb.clone().add(point(0,w*1.41,0))
      const length=.52+.56*random()
      blade(mesh,Q,a,random()*turn,length,.054+.051*random(),C,lod)
    }
  }
  // Long blades curl down-current at the two sides of the swim-through.
  // Bend the whole plant together so the blade never tears off its bladder.
  if(lod===2){
    const side=Math.sign(p.x),v=mesh.positions
    for(let i=first;i<v.length;i+=3){
      const reach=1.29-v[i]*side
      if(reach<=0)continue
      const curl=reach-.436*Math.tanh(reach/.436)
      v[i]+=side*curl
      v[i+2]-=.84*curl
    }
  }
}
