import {G,W,pi,line,blend,palette as C,joints} from './frame.js'

import {section} from './nave.js'

const lower=18.82
const central=G.gable-.307

function wings(k){
  const {box,picture,grid,quad,course,rib}=k
  const left=central-.126,right=G.jesuitX-.461
  for(const sign of [-1,1]){
    // Quarter-elliptic attic between the high nave and the aisles.
    const curve=u=>[sign*(left+(right-left)*(1-Math.cos(pi*u/2))),
      G.pediment-.246-(G.pediment-G.slope+.295)*Math.sin(pi*u/2)]
    for(const d of [W-.023,-.241]){
      k.k.grid('plain',32,1,(u,v)=>{
        const [x,y]=curve(sign<0?1-u:u)
        return [x,blend(lower,y,v),d]
      },C.plaster)
    }
    k.k.grid('plain',32,1,(u,v)=>[...curve(u),blend(-.241,W,v)],C.shade)
    for(const h of [0,-.48]){
      rib(line(24,t=>{const [x,y]=curve(t);return [x,y+h,W+.058]}),.048,C.light,6)
    }
    box(sign*G.jesuitX,lower,W-.164,1.28,G.slope-lower,.997,C.plaster)
    box(sign*(G.jesuitX-.023),lower,W+.196,.765,G.slope-lower,.315,C.stone)
    for(const j of [-1,1])box(sign*G.jesuitX+j*.398,lower,W+.291,.056,G.slope-lower,.184,C.light)
    course(sign*G.jesuitX,W+.251,1.072,1.268,[[G.slope-.384,.013,C.ash],
      [G.slope-.271,.09,C.stone],[G.slope-.24,.143,C.trim],[G.slope-.183,.153,C.light],
      [G.slope-.131,.211,C.dark],[G.slope-.042,.215,C.stone],[G.slope,.219]])
    box(sign*G.jesuitX,G.slope-.038,W-.019,1.767,.092,1.373,C.ash)
    const center=sign*7.337
    for(const side of [-1,1])grid('blind',8,2,(u,v)=>[
      center+side*(1-u)*1.066,20.322+v*1.795,W+.079+.05*Math.cos(pi*u),u*.688,v])
    for(const j of [-1,1])box(center+j*.62,20.501,W+.152,.046,1.318,.075,C.light)
    const x=sign*4.241
    for(const s of [-1,1]){
      const u=x+s*.623
      box(u,lower,W+.09,1.126,26.308-lower,.233,C.plaster)
      box(u,lower,W+.211,.796,26.288-lower,.055,C.plaster)
      for(const d of [-1,1])box(u+d*.397,lower,W+.264,.034,26.298-lower,.036,C.stone)
    }
    box(x,26.207,W+.076,1.984,.893,.276,C.stone)
    grid('pair',16,8,(u,v)=>[x+(u-.5)*(1.982+.246*v),26.207+.914*v,
      W+.236+.083*v+.041*Math.sin(u*7*pi)**2+.047*Math.sin(pi*v)])
    course(x,W+.182,.49,1.966,[[27.123,.143,C.trim],[27.18,.162,C.light],
      [27.254,.193,C.stone],[27.41,.205,C.ash],[27.449,.249,C.light],[27.516,.275]])
    picture('putto',x,27.547,W+.253,1.937,.598)
    box(x,28.156,W+.172,2.116,.106,.423,C.light)
    const edge=sign*central
    quad([edge,lower,-.243],[edge,lower,W],[edge,G.pediment,W],[edge,G.pediment,-.243],C.stone)
  }
}

function frame(k){
  const {box,quad,course,rib,picture,grid}=k
  const w=G.gable,y=G.pediment,top=G.roof
  box(0,lower,W-.459,2*central,y-lower,.918,C.plaster)
  for(const s of [-1,1])box(s*2.781,lower,W+.028,.044,y-lower-.79,.063,C.stone)
  box(0,y-.776,W+.028,5.584,.047,.064,C.stone)
  // Join the stylobate and west wall to the captured 2009 eaves.
  // The old south eave is 0.9 m wider than the surveyed portico.
  const west=[[ -10.039,25.17,-.109],[-.087,30.34,-.037],[11.566,24.52,.113]]
  for(let i=0;i<2;i++){
    const a=west[i],b=west[i+1]
    k.k.grid('plain',36,1,(u,v)=>{
      const [x,y,d]=a.map((q,j)=>blend(q,b[j],u))
      return [x,blend(6.74,section(x,d,y),v),d]
    },C.plaster)
  }
  const e=west[2]
  quad([10.518,6.713,W],[e[0],6.713,e[2]],e,[10.518,24.506,W],C.stone)
  // The IHS field fills only the triangle. No backing rectangle or
  // photographed skyline projects over the silhouettes of the statues.
  const z=W+.278
  for(const d of [z-.734,z-.097]){
    k.k.grid('plain',2,1,(u,v)=>[(u-.5)*2*w,y+(top-y)*(1-Math.abs(u*2-1))*v,d],C.stone)
  }
  const h=top-y
  grid('ihs',46,8,(u,v)=>{
    const slope=1-Math.abs(2*u-1)
    const rel=slope*v
    return [(u-.5)*2*(w-.526),y+.389+rel*(h-.981),z+.014+.037*Math.sin(v*pi),
      .106+.779*u,.016+.847*rel]
  })
  for(const s of [-1,1]){
    const a=[s*(w-.067),y+.133,z+.186],b=[0,top-.08,z+.186]
    const leg=[[a[0],a[1],-.278],[b[0],b[1],-.278]]
    quad(...leg,b,a,C.dark)
    for(const [dy,dz,r,t]of [[-.191,-.121,.091,C.ash],[-.061,-.029,.139,C.dark],
      [.039,.008,.082,C.trim],[.112,-.022,.041,C.light]]){
      rib([a,b].map(([x,y,z])=>[x,y+dy,z+dz]),r,t,5)
    }
    for(let j=1;j<=14;j++){
      const u=j/15
      box(blend(a[0],0,u),blend(a[1],b[1],u)-.28,z+.041,.161,.142,.182,C.shade)
    }
    const stand=(x,h)=>{
      const base=y+(top-y)*(1-(x+.341)/w)-.173
      box(s*x,base,W-.052,.693,h-base-.122,.767,C.trim)
      box(s*x,h-.166,W-.052,.751,.176,.843,C.ash)
      box(s*x,h-.26,W-.052,.723,.089,.814,C.shade)
    }
    stand(G.evangel,30.064)
    stand(G.second,30.986)
  }
  box(0,31.519,W-.052,.81,1.104,.902,C.trim)
  box(0,32.494,W-.052,.875,.184,.959,C.ash)
  course(0,W+.252,1.149,w*2-.644,[[28.19,.039,C.ash],[28.25,.137,C.stone],
    [28.348,.161,C.shade],[28.421,.192,C.trim],[28.483,.198,C.dark],[28.539,.268,C.stone],
    [28.622,.283,C.trim],[28.683,.319,C.dark],[28.754,.288,C.shade],[28.783,.103]])
  for(let i=-13;i<=13;i++)box(.415*i,28.412,z+.179,.226,.159,.239,C.ash)
}

function niche(k){
  const {box,rib,grid,picture,course}=k
  const ledge=G.ledge
  const z=W+.49
  const width=1.729
  // Leaded pairs above the vestíbule. Their hexagonal glazing and the
  // winged lintel are independently sampled to avoid baking in the urn.
  box(0,lower,W+.123,2.676,ledge-lower,.27,C.trim)
  for(const s of [-1,1]){
    for(let i=0;i<2;i++)picture('leaded',.542*s,19.452+i*1.196,W+.268,.976,1.202)
    box(1.181*s,lower,W+.217,.216,ledge-lower,.24,C.ash)
    box(1.181*s,21.658,W+.251,.394,.118,.32,C.stone)
    box(1.181*s,21.818,W+.251,.406,.059,.36,C.light)
    picture('barHeader',.532*s,21.891,W+.308,1.052,.609,0xffffff,s>0)
  }
  box(0,lower,W+.249,.091,3.27,.09,C.ash)
  course(0,z,.633,3.308,[[ledge-.499,.003,C.ash],[ledge-.386,.122,C.dark],
    [ledge-.277,.154,C.trim],[ledge-.222,.234,C.stone],[ledge-.138,.287,C.trim],[ledge,.313,C.light]])
  box(0,ledge-.028,z-.157,3.821,.038,.93,C.ash)
  box(0,ledge,W+.271,1.025,.331,.734,C.trim)
  const cap=25.28
  const bowl=(a,r)=>[.716*Math.sin(a)*r,cap+.779*Math.cos(a)*r,W+.266+.294*r*r]
  grid('shell',30,6,(u,v)=>{
    const [x,y,d]=bowl((u-.5)*pi,v)
    return [x,y,d,.498+x*.609,.031+(y-cap)*1.162]
  })
  for(let i=-7;i<=7;i++){
    const a=i*pi/15
    rib(line(6,t=>bowl(a,t)),.014,C.light,5)
  }
  for(const s of [-1,1]){
    const x=1.046*s
    box(x,ledge,W+.278,.443,2.978,.532,C.light)
    box(x,ledge+.055,W+.26,.635,.181,.607,C.stone)
    box(x,25.084,W+.312,.549,.212,.589,C.stone)
    picture('scroll',s*1.478,ledge+.23,W+.296,.721,2.093,0xffffff,s>0)
    grid('console',6,5,(u,v)=>[x+(u-.5)*(.634+.241*v),25.209+1.022*v,
      W+.561+.105*v+.038*Math.sin(u*4*pi),s>0?1-u:u,v])
    box(x,26.156,W+.378,1.343,.147,.783,C.trim)
    box(x,26.305,W+.33,1.446,.082,.899,C.ash)
  }
  const ridge=G.baldachin
  grid('niche',24,4,(u,v)=>{
    const x=(u-.5)*3.499
    const y=26.258+(ridge-26.258)*Math.sqrt(Math.max(0,1-(x/1.751)**2))*v
    return [x,y,W+.472+.155*v,u,.041+(y-26.258)*.756]
  })
  for(const [r,z,t] of [[1.758,.621,C.trim],[1.639,.543,C.dark],[1.513,.493,C.light]]){
    rib(line(32,u=>[r*Math.cos(pi*u),26.224+(ridge-26.309)*(r/1.758)*Math.sin(pi*u),W+z]),.067,t)
  }
}

export function facade(main,materials){
  const kit=joints(materials,'štít a nika')
  frame(kit)
  wings(kit)
  niche(kit)
  kit.done(main)
}
