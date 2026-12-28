import {palette as C,pi,tau,line,blend,joints,local} from './frame.js'

// IPR MultiPatch 81330. The two belfries are skew, with unequal sides.
// The tower caps and finials use the 2023 point ranges.
const towers=[
  {site:[[277.46,29.22],[283.30,29.45],[283.04,35.97],[277.2,35.74]],tip:[280.82,50.092,32.411]},
  {site:[[276.82,45.60],[282.50,45.31],[282.83,51.72],[276.93,52.03]],tip:[280.288,50.103,48.673]},
]
const drum=[[252.79,42.25],[253.1,37.19],[256.91,33.83],[261.97,34.15],
  [265.33,37.95],[265.01,43.01],[261.21,46.37],[256.15,46.06]]
const centre=local(259.336,40.112)
const bronze=0x46635c,dark=0x324740,edge=0x809a85,green=0x6a9c92

function side(k,a,b){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])
  const c=(b[0]-a[0])/length,s=(b[1]-a[1])/length
  const x0=(a[0]+b[0])/2,z0=(a[1]+b[1])/2
  const rot=Math.atan2(s,c)
  const pt=(x,y,d)=>[x0+c*x+s*d,y,z0+s*x-c*d]
  const box=(x,y,d,w,h,l,color)=>k.box(...pt(x,y,d),w,h,l,color,rot)
  const patch=(key,x,y,d,w,h,t)=>k.grid(key,1,1,(u,v)=>pt(x+(u-.5)*w,y+v*h,d),t)
  return {length,pt,box,patch}
}

function faces(loop,fn){
  const corners=loop.map(([x,z])=>local(x,z))
  for(let j=0;j<corners.length;j++)fn(corners[j],corners[(j+1)%corners.length],j)
}

function windowBay(k,face,high){
  const {pt,box,patch}=face
  const r=high?.969:1.21,y=high?28.491:28.332,cap=high?32.17:31.553
  const d=high?.122:.141
  const key=high?'louvre':'drum'
  const rise=high?.91:1.313
  const frame=t=>[-Math.cos(pi*t)*r,cap+rise*Math.sin(pi*t)]
  const surround=s=>line(24,t=>{
    const [x,y]=frame(t)
    return pt(x*(1+s/r),cap+(y-cap)*(1+s/rise),d+.079)
  })
  k.grid(key,1,1,(s,t)=>pt(r*(2*s-1),blend(y,cap,t),d),high?0xffffff:0xd9d4c5)
  k.grid(key,28,1,(s,t)=>{
    const [x,h]=frame(s)
    return [...pt(x,blend(cap,h,t),d),.5+x/(2*r),.59+.389*t]
  },high?0xa79f94:0xd9d4c5)
  for(const [off,rad,t] of [[.015,.067,C.shade],[.103,.053,C.light],[.211,.04,C.stone]]){
    k.rib(surround(off),rad,t,6)
  }
  for(const s of [-1,1]){
    box(s*(r+.157),y,d+.039,.27,cap-y,.182,C.stone)
    box(s*(r+.039),y,d+.101,.071,cap-y,.159,C.light)
    box(s*(r+.131),cap-.037,d+.047,.411,.124,.26,C.light)
  }
  box(0,y-.125,d+.022,2*r+.502,.128,.31,C.shade)
  box(0,y-.047,d+.054,2*r+.668,.073,.343,C.light)
  if(high){
    box(0,y+.013,d+.029,.056,cap-y+.883,.059,C.dark)
    patch('belfry',0,cap+.01,d+.067,2.657,1.413)
    for(let i=0;i<15;i++)box(0,y+.121+i*.235,d+.071,r*2,.039,.085,0x554e43)
  }else{
    for(let i=-3;i<=3;i++){
      const x=i*.312
      const h=(cap-y)+rise*Math.sqrt(1-(x/r)**2)
      box(x,y,d+.03,.037,h,.021,0x60584a)
    }
    for(let j=0;j<9;j++){
      const h=.129+j*.519
      const half=h<=cap-y?r:r*Math.sqrt(Math.max(0,1-((y+h-cap)/rise)**2))
      box(0,y+h,d+.031,half*2,.031,.027,0x5f5546)
    }
    patch('festoon',0,32.725,d-.024,3.278,.927)
  }
}

function belfry(k,site){
  faces(site,(a,b)=>{
    const f=side(k,a,b)
    const {box,length:w,patch}=f
    box(0,26.148,.033,w+.05,9.418,.097,C.plaster)
    for(const s of [-1,1]){
      const u=s*(w/2-.52)
      box(u,26.33,.112,.782,7.354,.153,C.plaster)
      box(u,26.309,.197,.737,.123,.146,C.stone)
      box(u,33.141,.146,.846,.609,.212,C.stone)
      patch('ionic',u,33.133,.264,.927,.666)
      box(u,33.81,.194,.992,.112,.243,C.light)
    }
    for(const [y,h,off,t]of [[26.013,.178,.156,C.stone],[26.189,.176,.241,C.light],
      [33.78,.133,.236,C.shade],[33.91,.256,.253,C.light],[34.17,.367,.136,C.plaster],
      [34.532,.216,.181,C.stone],[34.743,.184,.237,C.light],[34.928,.153,.302,C.ash],
      [35.074,.19,.365,C.stone],[35.263,.207,.451,C.light],[35.47,.117,.505,C.trim]]){
      box(0,y,off/2,w+2*off,h,off+.036,t)
    }
    windowBay(k,f,true)
  })
}

function cap(k,base,site){
  const [x,z]=base
  faces(site,(a,b)=>{
    const pt=(u,v)=>{
      const A=blend(a[0],b[0],u)-x,B=blend(a[1],b[1],u)-z
      const r=blend(1.168,2.16/Math.hypot(A,B),v)
      return [x+r*A,35.573+.717*v,z+r*B]
    }
    k.grid('patina',12,3,pt,0xbdcebf)
    k.rib(line(10,t=>pt(0,t)),.029,edge,5)
  })
}

function onion(k,base,profile,small=false){
  const [x,z]=base
  for(let j=0;j<8;j++){
    const point=(u,t)=>{
      const step=(profile.length-1)*t
      const n=Math.min(profile.length-2,Math.floor(step))
      const [y,r]=profile[n].map((q,i)=>blend(q,profile[n+1][i],step-n))
      const start=pi*(j/4-.125)
      const end=start+pi/4
      const puff=1+.046*Math.sin(u*pi)
      return [x+blend(Math.cos(start),Math.cos(end),u)*r*puff,y,z+blend(Math.sin(start),Math.sin(end),u)*r*puff]
    }
    k.grid(small?'emerald':'patina',4,profile.length-1,(u,v)=>[
      ...point(u,v),j%2?1-u:u,v,.79+.163*Math.sin(u*pi)+.126*Math.cos(j*pi/2)])
    k.rib(line(profile.length-1,t=>point(0,t)),small?.016:.023,edge,5)
  }
}

function lantern(k,base){
  const [x,z]=base
  const tiers=[[39.266,1.283],[39.324,1.432],[39.455,1.478],[39.534,1.275],[39.691,1.279]]
  k.lathe(x,z,tiers,bronze,8,pi/8,true)
  k.lathe(x,z,[[39.665,1.281],[39.668,0]],dark,8,pi/8)
  k.lathe(x,z,[[41.398,0],[41.4,1.317],[41.512,1.34],[41.568,1.517],[41.677,1.608],[41.752,1.663]],bronze,8,pi/8,true)
  for(let i=0;i<8;i++){
    const point=(u,y,t)=>[x+t*Math.cos(pi*(i-.5+u)/4),y,z+t*Math.sin(pi*(i-.5+u)/4)]
    const [X,_,Z]=point(0,0,1.132)
    k.lathe(X,Z,[[39.661,.153],[39.76,.157],[39.861,.109],[41.048,.104],[41.121,.144],[41.31,.139],[41.394,.184]],dark,8)
    const arch=(u,depth)=>point(.5-.397*Math.cos(pi*u),41.032+.319*Math.sin(pi*u),depth)
    k.rib(line(12,t=>arch(t,1.139)),.063,bronze,5)
    for(const d of [1.074,1.194]){
      k.k.grid('plain',14,1,(u,v)=>{
        const [a,b,c]=arch(u,d)
        return [a,blend(b,41.422,v),c]
      },bronze)
    }
  }
}

function finial(k,base,top,drum){
  const [x,z]=base
  const gold=0xd5ac56
  const y=top-(drum?2.237:2.543)
  const r=drum?.362:.291
  k.lathe(x,z,line(10,t=>[y-r*Math.cos(t*pi),r*Math.sin(t*pi)]),gold,16)
  k.rib([[x,y+r,z],[x,top,z]],.026,gold,7)
  k.rib([[x-.49,top-.659,z],[x+.49,top-.659,z]],.026,gold,6)
  if(drum)k.rib([[x-.31,top-.378,z],[x+.31,top-.378,z]],.024,gold)
  for(const [u,h]of [[0,top-.128],[-.426,top-.658],[.426,top-.658]]){
    k.rib(line(12,t=>[x+u+.122*Math.sin(t*tau),h+.116*Math.cos(t*tau),z]),.018,gold,5)
  }
  const c=y+r+.36
  for(let i=0;i<8;i++){
    const a=i*pi/4
    k.rib(line(10,t=>{
      const l=.213+.197*Math.cos(t*tau)
      return [x+Math.sin(a)*l,c+.133*Math.sin(t*tau),z+Math.cos(a)*l]
    }),.012,gold,4)
  }
}

const large=[[36.022,1.973],[36.271,2.291],[36.454,2.508],[36.829,2.699],
  [37.331,2.748],[37.793,2.658],[38.062,2.466],[38.302,2.151],[38.578,1.52],
  [38.754,1.256],[39.079,1.118],[39.279,1.247]]
const small=[[41.731,1.679],[41.886,1.167],[42.057,.957],[42.332,1.076],[42.815,1.141],
  [43.114,.995],[43.286,.826],[43.449,.441],[43.566,.338]]
function campanile(k,site,tip){
  const mid=local(tip[0],tip[2])
  belfry(k,site)
  cap(k,mid,site)
  onion(k,mid,large)
  lantern(k,mid)
  onion(k,mid,small,true)
  k.lathe(...mid,[[43.489,.301],[43.703,.346],[43.762,.412],[43.869,.417],
    [43.983,.522],[44.097,.462],[44.271,.334],[44.841,.238],[46.961,.079],[47.604,.068]],bronze,8,pi/8,true)
  finial(k,mid,tip[1],false)
}

function crossing(k){
  const [x,z]=centre
  faces(drum,(a,b,i)=>{
    const f=side(k,a,b)
    const {box,length:w}=f
    box(0,27.614,-.108,w+.08,6.797,.251,C.plaster)
    for(const s of [-1,1]){
      box(s*(w/2-.341),27.728,.018,.634,5.802,.137,C.light)
      box(s*(w/2-.321),33.481,.039,.779,.132,.202,C.stone)
    }
    box(0,27.642,.077,w+.183,.516,.236,C.stone)
    windowBay(k,f,false)
    for(const [y,d,h,t]of [[33.573,.084,.204,C.stone],[33.777,.126,.104,C.light],
      [33.882,.159,.21,C.stone],[34.092,.238,.122,C.ash],[34.214,.34,.149,C.light],[34.363,.416,.128,bronze]]){
      box(0,y,d/2,w+d*.832,h,d+.009,t)
    }
    const p=(u,t)=>{
      const X=blend(a[0],b[0],u),Z=blend(a[1],b[1],u)
      const r=blend(1.068,.027,t)-.049*Math.sin(Math.min(1,t*2)*pi)
      return [x+(X-x)*r,34.467+5.666*t,z+(Z-z)*r]
    }
    k.grid('verdigris',5,17,(u,t)=>[...p(u,t),.5+(u-.5)*(1-.83*t),t,.87+.079*Math.cos(i*.719)])
    k.rib(line(16,t=>p(0,t)),.042,green,5)
    k.rib(line(8,t=>p(t,0)),.052,bronze,5)
    // Overlapping courses and the dark triangular vent on each face.
    for(let j=1;j<16;j++){
      const t=j/17
      k.rib([p(0,t),p(1,t)],.012,0x65958b,4)
    }
    const vent=(u,t)=>{
      const v=p(u,t)
      v[1]+=.037
      return v
    }
    k.quad(vent(.312,.866),vent(.688,.866),vent(.497,.942),vent(.495,.942),dark)
  })
  k.lathe(x,z,[[40.081,.273],[40.363,.231],[40.669,.103],[40.737,.092]],bronze,8,0,true)
  finial(k,centre,43.075,true)
}

function tierHeight(profile,r){
  for(let i=profile.length-1;i>0;i--){
    const [h,a]=profile[i],[lo,b]=profile[i-1]
    if(r<=a)return h
    if(r<=b&&a<b)return blend(h,lo,(r-a)/(b-a))
  }
  return -Infinity
}

export function spires(main,materials){
  const k=joints(materials,'zvonice a osmiboký tambur')
  for(const {site,tip} of towers)campanile(k,site,tip)
  crossing(k)
  k.done(main)
  return (x,z)=>{
    if(x<251.68||x>284.54||z<28.1||z>53.008)return -Infinity
    for(const {tip} of towers){
      const r=Math.hypot(x-tip[0],z-tip[2])
      if(r<.113)return tip[1]
      if(r<.329)return tip[1]-2.341
      if(r<.529)return 44.01
      if(r<1.688)return Math.max(41.741,tierHeight(small,r))
      if(r<2.764)return tierHeight(large,r)
    }
    const r=Math.hypot(x-259.336,z-40.112)
    if(r<.111)return 43.075
    if(r<.36)return 41.194
    return r<6.673?40.161-.873*r:-Infinity
  }
}
