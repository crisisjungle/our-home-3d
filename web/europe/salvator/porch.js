import {G,W,F,pi,local,blend,palette as C,joints,line} from './frame.js'

const floor=7.096
const sill=floor+.125
const back=F-1.378,face=F-.207
const outer=G.span+.13
const top=G.cornice
const bays=[
  [0,G.centre,G.crown-G.spring],
  ...[-1,1].map(s=>[s*(G.inner+G.outer)/2,(G.outer-G.inner)/2,G.wing-G.spring]),
]
const piers=[]
for(const sign of [-1,1])for(const [a,b] of [[G.centre,G.inner],[G.outer,G.span]]){
  piers.push([sign*(a+b)/2,b-a,a===G.outer,sign])
}
const tread=4.676

export function passage(){
  function ground(x,z){
    if(x<215.76||x>220.71||z<27.45||z>49.4)return null
    const [u,d]=local(x,z)
    if(Math.abs(u)>outer||d<W-.025||d>tread)return null
    if(d<1.195&&Math.abs(u)<G.gate+.08)return sill
    if(d<1.072&&Math.abs(Math.abs(u)-G.doorAxis)<G.sideGate+.073)return floor+.087
    if(d>tread-.19)return floor-.034
    return floor
  }
  function blocks(x,z){
    if(x<215.76||x>220.97||z<27||z>49.8)return false
    const [u,d]=local(x,z)
    if(Math.abs(u)>outer+.15||d>F+.52||d<-.02)return false
    if(d<W+.334)return true
    if(d<1.361&&Math.abs(Math.abs(u)-1.57)<.446)return true
    if(d<1.194&&Math.abs(Math.abs(Math.abs(u)-G.doorAxis)-.977)<.297)return true
    if(d<back-.267)return false
    return piers.some(([x,w])=>Math.abs(x-u)<w/2+.281)
  }
  function height(x,z){
    if(x<215.84||x>221.51||z<26.94||z>49.94)return -Infinity
    const [u,d]=local(x,z)
    const v=Math.abs(u)
    if(d>F+.61||d<-.366||v>G.span+.546)return -Infinity
    if(d<1.16){
      if(v<G.gable)return G.roof-(G.roof-G.pediment)*v/G.gable
      if(v<G.span)return G.slope+(G.pediment-G.slope)*(1-Math.sqrt(1-((v-G.span)/(G.span-G.gable))**2))
    }
    if(d>F-.31&&d<F+.23)return G.railing
    return top+.031
  }
  return {ground,blocks,height}
}

function checkerboard(main,materials){
  const {grid,box,done}=joints(materials,'dlažba portiku')
  const limit=tread-.19,rows=13,cols=70,unit=2*outer/cols,dz=(limit-W)/rows
  box(0,6.656,(W+limit)/2,outer*2,floor-6.659,limit-W,0x615b54)
  box(0,6.656,tread-.095,outer*2,floor-6.69,.19,0x827972)
  box(0,floor-.034,tread-.156,outer*2,.009,.068,0xa49886)
  // 6 × 6 distinct photographed squares. Use the inset pixels of each,
  // keeping the dressed edges crisp where the photo is foreshortened.
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=-outer+i*unit,d=W+j*dz
    const a=((i+2*Math.floor(j/6))%6)/6,b=((j+2*Math.floor(i/6))%6)/6
    const shade=(.79+.161*j/rows)*(1-.077*Math.cos((x+.14)*1.56))
    grid('floor',1,1,(u,v)=>[x+.004+(unit-.008)*u,floor,d+dz-.004-(dz-.008)*v,
      a+(.026+.948*u)/6,1-b-(.974-.948*v)/6,shade])
  }
  box(0,floor,.893,G.gate*2+.22,.112,.604,0xa29480)
  box(0,sill-.019,.905,G.gate*2+.163,.019,.571,0xb9a98f)
  for(const s of [-1,1]){
    box(s*G.doorAxis,floor,.834,G.sideGate*2+.149,.087,.473,0x9d8c78)
  }
  done(main)
}

function pier(k,x,w,end,sign){
  const {box,course,picture,grid,quad}=k
  const z=(back+face)/2
  const foot=G.base
  box(x,floor-.204,z+.075,w+.23,foot-floor+.159,face-back+.43,C.stone)
  // Recessed rectangular panels cut into the sandstone bases.
  const extent=w+.224,border=.125,lower=floor+.19,h=foot-lower-.22
  picture('socle',x,lower,face+.292,extent-2*border,h)
  for(const s of [-1,1]){
    box(x+s*(extent*.5-border*.5),lower,face+.31,border,h,.075,C.stone)
    box(x,s<0?lower-.105:lower+h,face+.31,extent,.105,.075,C.stone)
  }
  course(x,face+.264,1.56,w+.169,[[foot-.21,.099,C.shade],[foot-.108,.103,C.light],
    [foot-.076,.134,C.stone],[foot-.022,.134,C.light],[foot,.078,C.shade],[foot,0]])
  box(x,foot-.046,z,w,7.348,face-back,C.plaster)
  box(x,foot-.226,back-.083,w+.104,.145,.179,C.ash)
  box(x,foot-.084,back-.107,w+.126,.082,.207,C.stone)
  box(x,floor+.123,back-.04,w+.203,.164,.11,C.ash)
  box(x,foot,back-.057,w+.042,.087,.13,C.light)
  picture('socle',x,floor+.29,back-.148,w-.157,foot-floor-.538,0xdbd1c4)
  const axes=end?[x-sign*.047]:[x-.644,x+.644]
  for(const a of axes){
    const width=end?.923:.885
    course(a,F,.64,width,[[foot,.122,C.ash],[foot+.082,.126,C.shade],[foot+.143,.092,C.shade],
      [foot+.201,.113,C.trim],[foot+.274,.114,C.dark],[foot+.354,.063,C.trim],
      [foot+.391,.034,C.ash],[foot+.456,.009]])
    picture('scotia',a,foot+.044,F+.13,width+.181,.348)
    box(a,foot+.421,F-.173,width,15.556-foot-.392,.346,C.plaster)
    picture('pilaster',a,foot+.453,F+.006,width,15.55-foot-.453)
    // Projecting Corinthian capital and returned carving.
    course(a,F-.041,.57,width,[[15.382,.023,C.ash],[15.42,.06,C.light],
      [15.462,.07,C.stone],[15.505,.034,C.shade],[15.99,.117,C.stone],
      [16.21,.137,C.stone],[16.245,.188,C.light],[16.329,.174,C.stone],[16.377,.083]])
    const capWidth=width+.267
    grid('capital',12,7,(u,v)=>[a+(u-.5)*capWidth*(.842+.158*v),15.456+.819*v,
      F+.058+.072*v+.042*Math.sin(u*pi*7)**2+.019*Math.cos(v*15),u,v])
    if(end){
      const u=x+sign*w/2
      box(u+sign*.052,foot+.31,z,.12,15.509-foot-.305,1.083,C.plaster)
      grid('capital',1,1,(a,v)=>[u+sign*.152,15.466+.799*v,z+(a-.5)*1.24])
    }
    for(const s of [-1,1])box(a+s*width*.451,foot+.428,F+.022,.031,6.318,.033,C.light)
  }
  for(const u of [x-w*.5,x+w*.5]){
    box(u,G.spring-.23,z,.146,.203,face-back+.104,C.stone)
    box(u,G.spring-.029,z,.231,.089,face-back+.193,C.light)
  }
  course(x,F,1.52,w-.076,[[16.39,.019,C.stone],[16.452,.082,C.trim],
    [16.48,.097,C.light],[16.571,.097,C.shade],[16.597,.11,C.light],[16.664,.16]])
}

function arch(k,mid,a,b){
  const {box,quad,grid,rib,picture}=k
  const major=mid===0
  const arch=(u,ext=0)=>[mid-(a+ext)*Math.cos(pi*u),G.spring+(b+ext)*Math.sin(pi*u)]
  const aY=G.spring+b
  const limit=major?17.483:16.373
  // No polygon spans the openings. Join the reveal to the underside
  // of each barrel, returning the archivolt into its impost blocks.
  k.k.grid('plain',40,1,(u,v)=>{
    const [x,y]=arch(u)
    return [x,y,blend(face,back,v),u,v,.92-.24*v]
  },C.stone)
  for(const d of [face,back]){
    k.k.grid('plain',40,1,(u,v)=>{
      const [x,y]=arch(u)
      return [x,blend(y,limit,v),d]
    },d===face?C.plaster:C.stone)
  }
  // A curved vault runs up to the rear screen. Subarches over the
  // transverse passage keep its masonry clear of all three walking bays.
  k.k.grid('plain',38,8,(u,v)=>{
    const [x,y]=arch(u)
    return [x,y+.133*Math.sin(pi*v),blend(back,W,v),u,v,.794-.171*v]
  },C.stone)
  const ext=major?.327:.269
  for(const [r0,d0,r1,d1,shade] of [[0,0,.043,.054,C.shade],[.043,.054,.082,.082,C.light],
    [.082,.082,ext-.082,.083,C.stone],[ext-.082,.083,ext-.052,.139,C.light],
    [ext-.052,.139,ext,.131,C.stone],[ext,.131,ext,0,C.shade]]){
    k.k.grid('plain',40,1,(u,v)=>[...arch(u,blend(r0,r1,v)),face+blend(d0,d1,v)],shade)
  }
  const width=major?5.88:3.223,hh=major?1.083:.903
  grid(major?'garland':'swag',40,3,(u,v)=>{
    const x=(u-.5)*width
    const bottom=G.spring+(b+ext-.021)*Math.sqrt(Math.max(0,1-(x/(a+ext))**2))
    const y=blend(Math.max(limit-hh,bottom),limit,v)
    return [mid+x,y,face+.024,u,Math.max(.011,1-(limit-y)/hh)]
  })
  const w=major?.811:.647,h=major?.76:.731
  box(mid,aY-.043,face+.013,w*.88,h,.438,C.stone)
  grid(major?'archKey':'smallKey',6,6,(u,v)=>[mid+(u-.5)*w*(.693+.307*v),
    aY-.056+v*h,face+.249+.052*Math.sin(v*3)+.013*Math.sin(u*10*pi),u,v])
  box(mid,aY+h-.051,face+.094,w+.091,.099,.416,C.light)
  if(!major){
    box(mid,limit,(back+face)/2,a*2,G.frieze-limit,face-back,C.plaster)
    for(const [y,h,d]of [[16.405,.14,.083],[16.537,.044,.098],[16.608,.068,.11]]){
      box(mid,y,face+d*.5,2*a+.07,h,d,C.stone)
    }
  }
  for(const sign of [-1,1]){
    const u=mid+sign*a
    // The lateral opening seen on sv129 underneath the outer bay.
    k.k.grid('plain',18,1,(q,v)=>{
      const y=G.spring+.899*Math.sin(pi*q)
      return [u,blend(y,limit,v),blend(W,back,q),q,v,.78]
    },C.stone)
    rib(line(18,t=>[u-sign*.019,G.spring+.879*Math.sin(pi*t),blend(W,back,t)]),.064,C.ash)
    box(u,G.spring-.172,(W+back)/2,.133,.14,back-W,C.shade)
    if(major&&sign>0)rib(line(32,t=>[...arch(t),back+.024]),.063,C.trim)
  }
}

function entablature(k,details){
  const {box,course,picture,grid}=k
  // Bridge the spandrels without a slab intruding into the side openings.
  box(0,17.47,(back+face)/2,2*G.span,top-17.476,face-back,C.stone)
  box(0,16.909,(W+back)/2,2*G.span,top-16.912,back-W+.014,C.stone)
  for(const sign of [-1,1]){
    const w=G.span-G.centre
    box(sign*(G.centre+w/2),15.901,(back+face)/2,w,1.586,face-back,C.plaster)
    const x=sign*(G.centre+w/2)
    box(x,G.frieze,F-.134,w,.788,.362,C.stone)
    const y=G.frieze+.06,h=.721
    const edge=G.centre+.087
    picture('tritons',sign*(edge+1.212),y,F+.066,2.421,h,0xffffff,sign>0)
    picture('frieze',sign*(edge+4.252),y,F+.068,3.652,h,0xffffff,sign>0)
    picture('leaf',sign*(G.span-.63),y,F+.073,1.227,h,0xffffff,sign>0)
    grid('leaf',1,1,(u,v)=>[sign*(G.span+.013),y+h*v,blend(back,F+.083,u)])
    box(x,y-.069,F-.012,w+.116,.063,.269,C.light)
    const u=sign*(G.span+.012)
    k.k.grid('plain',24,1,(q,v)=>[u,
      blend(G.spring+.924*Math.sin(pi*q),16.812,v),blend(W,back,q),q,v,.88],C.stone)
    for(const [r,offset]of [[.057,.031],[.027,.158]]){
      k.rib(line(24,t=>[u+sign*.034,G.spring+.924*Math.sin(pi*t)+offset,blend(W,back,t)]),r,C.stone)
    }
    box(sign*G.span,16.784,(W+back)/2,.174,1.21,back-W,C.stone)
    grid('frieze',1,1,(u,v)=>[sign*(G.span+.094),y+h*v,blend(W,back,u)])
  }
  course(0,F,3.38,2*G.span,[[17.424,.024,C.trim],[17.482,.128,C.light],[17.534,.137,C.ash],
    [17.586,.163,C.trim],[17.676,.183,C.stone],[17.72,.33,C.light],[17.768,.331,C.shade],
    [17.815,.367,C.stone],[17.917,.403,C.ash],[18.031,.428,C.stone],
    [18.053,.51,C.light],[18.112,.51,C.ash],[18.157,.557,C.stone],[top,.589,C.light],
    [top+.004,.005]])
  for(let i=-67;i<=67;i++)details.box(i*.157,17.484,F+.194,.09,.156,.168,C.light)
  box(0,top-.014,(W+F+.429)/2,2*G.span+.94,.046,F-W+.599,0x807869)
}

export function porch(main,near,materials){
  checkerboard(main,materials)
  const k=joints(materials,'trojité podloubí')
  const details=joints(materials,'zubořez')
  piers.forEach(p=>pier(k,...p))
  bays.forEach(b=>arch(k,...b))
  entablature(k,details)
  k.done(main)
  details.done(near)
}
