// DC110, looking west. Heights read against the nave axis, not the
// street cornice. The lower octagon, four open hoods and the smooth
// upper neck have very different sections. Concealed faces use symmetry.
import {arch,TAU,CARVE,trim,marble,lintel} from './stone.js'
import {photographed} from './nave-roof.js'

const oct=TAU/8
const pale=0xe1d9d0,deep=0xb9ab9e
const sides=[-1,1]
export const portalHead=61.316
export const fieldAxis=9.244,fieldHead=60.97
export const isNave=id=>id>=87&&id<=90||id>=111&&id<=114
export const isWest=id=>id>=13&&id<=16
export const topFigure=id=>isWest(id)?1.72:1.546

function orb(b,y,z,r){
  const shape=[[-1,0],[-.74,.673],[-.21,.98],[.22,.98],[.76,.65],[1,0]]
  b.shaft(0,y,z,shape.map(([dy,d])=>[dy*r,d*r]),b.level===2?9:6,pale,.121,CARVE)
  if(b.level<2)return
  // Recessed dots on the stone balls capping the four outer pinnacles.
  for(const x of sides)b.rod([x*r*.39,y+r*.07,z+r*.74],
    [x*r*.472,y+.22*r,z+.91*r],r*.136,deep,5,r*.19,CARVE)
}

function crocket(b,x,y,z,size,sign){
  const p=(u,h,w)=>[x+sign*u*size,y+h*size,z+w*size]
  if(b.level===1)return b.rod(p(0,0,0),p(.83,.86,.15),.28*size,lintel,4,.34*size,CARVE)
  b.sweep([p(0,0,0),p(.314,.26,.088),p(.724,.492,.1),p(.883,.74,.167),
    p(.66,.915,.169),p(.556,.788,.177)], [.157,.197,.31,.333,.286,.069].map(q=>q*size),marble,CARVE,5)
}

// The raised strips at the arrises become detached from the inner drum
// above the first moulding and meet again under the pointed cap.
function canopies(v,y,z,wide,niche,pose){
  const h=wide?1.289:1.062,r=wide?.173:.138
  const k=wide?.9:.754
  if(niche)v.at(0,y+.032,z-.101,0,t=>niche(t,0,0,v.level===2,pose),k*.72,k*.715,k*.758)
  for(const s of sides){
    const x=s*r*.867
    v.shaft(x,y,z+.018,[[0,.042],[.071,.046],[.092,.032],[h-.031,.029],
      [h,.039],[h+.06,.034]],5,trim,oct,CARVE)
  }
  const d=r*.873
  const m=[[0,-.06],[.388,-.06],[.442,.115],[.254,.197],[.236,.356],[.418,.518],
    [.3,.708],[0,.826]]
  const span=m.slice().reverse().map(([x,t])=>[-r*x,h+r*t]).concat(
    m.slice(1).map(([x,t])=>[r*x,h+r*t]))
  const path=[[-d,h-.033],...span,[d,h-.033],[d,h+.151],[-d,h+.151]].map(([x,t])=>[x,y+t])
  v.polygon(path,z+.028,.157,lintel,CARVE)
  const rise=wide?.822:.623
  v.shaft(0,y,z,[[h+.093,r*1.18],[h+.158,r*1.109],[h+rise-.037,.038],
    [h+rise,.061],[h+rise+.052,.041]],6,marble,0,CARVE)
  for(const s of sides){
    const start=s*r*.984
    v.band([[start,y+h+.046],[s*.02,y+h+rise]],z+.051,.017,.075,pale,CARVE)
    for(let i=0;i<5;i++){
      const t=.1+.18*i
      crocket(v,start*(1-t),y+h+.089+(rise-.089)*t,z+.063,wide?.061:.047,s)
    }
  }
  if(v.level===2){
    v.band([[0,y+h+.123],[.013,y+h+.19],[0,y+h+rise-.017]],z+.148,.014,.022,trim,CARVE)
    v.band(arch(0,y+h+.074,.182,.167,4),z+.146,.014,.021,trim,CARVE)
  }
  orb(v,y+h+rise+.116,z,wide?.112:.086)
}

function stoneBody(v,side,lower,upper,z,w){
  const r=w/2
  const tag='stone'+side%5
  photographed(v,tag,[[-r,lower,z],[r,lower,z],[r,upper,z],[-r,upper,z]],0xffffff,0,1,0,1)
  for(const s of sides){
    const x=s*r,u=s*(r+.075)
    v.face([x,lower,z],[u,lower,z-.167],[u,upper,z-.167],[x,upper,z],side%2?lintel:marble,CARVE)
  }
}

function trunk(b,west,y,base,niche){
  const outside=west?1.004:.815,r=outside*.894
  const foot=west?base+.603:44.987
  b.shaft(0,0,0,[[base,r+.128],[foot-.078,r+.111],[foot-.044,r+.148],
    [foot+.036,r+.148],[foot+.073,r+.081],[foot+.106,r-.009],
    [y-.176,r-.009],[y-.135,r+.023],[y-.088,r+.041],[y-.07,r+.14],
    [y+.039,r+.14],[y+.082,r+.054],[y+.129,r+.053],[y+.138,r+.007]],8,lintel,oct/2,CARVE)
  for(let i=0;i<8;i++)b.at(0,0,0,i*oct,v=>{
    const z=outside+(i%2?-.036:.014)
    const start=foot+.086,stop=y-.096,top=start+(stop-start)*(i%2?.503:.717)
    if(west&&i%2===0){
      v.at(0,y-1.761,z-.223,0,t=>niche(t,0,0,v.level===2,i%3-1),.927,.752,.893)
      for(const s of sides)v.pin(s*.246,start,z-.107,stop-start,.076,.069,marble,4,CARVE)
      v.box(0,y-.336,z-.133,.51,.468,.219,lintel,CARVE)
    }else{
      const w=west?.445:.316
      stoneBody(v,i,start,top-.005,z,w)
      stoneBody(v,i+3,top,stop,z,w)
      v.box(0,top-.0025,z-.021,w,.005,.039,deep,CARVE)
      v.box(0,start-.019,z-.039,w+.018,.041,.122,lintel,CARVE)
      if(west)v.box(0,top,z,.49,.099,.113,marble,CARVE)
    }
    v.pin(.302,y-.417,r-.044,.307,.091,.094,marble,5,CARVE)
  })
}

function court(b,west,y,seat,niche){
  const r=west?.897:.703
  const spring=seat-.892,high=seat+2.491
  b.shaft(0,0,0,[[y+.089,r-.021],[spring,r-.021],[spring+.06,r-.093],
    [seat-.318,r-.097],[seat-.161,r+.017],[seat-.101,r+.097],[seat-.064,r+.097],
    [seat-.039,r+.063],[seat+.019,r+.054],[seat+.059,r-.265],[high-.093,r-.274],
    [high,r-.314]],8,deep,oct/2,CARVE)
  for(let j=0;j<8;j++)b.at(0,0,0,oct*j,v=>{
    const wide=j%2===0,z=r+(wide?.025:.072)
    const w=west?.243:.199
    // At the west end the little figure is below the moulding. On the
    // paired rows the recessed standing figures are above it.
    if(!west&&wide){
      v.at(0,y+.53,z-.115,0,t=>niche(t,0,0,v.level===2,(j+1)%3-1),.672,.972,.613)
    }
    for(const s of sides){
      const x=s*w
      v.shaft(x,0,z-.064,[[y+.035,.089],[y+.585,.087],[y+.669,.067],[spring-.053,.067],
        [spring-.041,.096],[spring+.049,.092],[spring+.109,.047]],5,marble,oct,CARVE)
    }
    if(!wide){
      v.shaft(0,0,z-.061,[[y+.075,.193],[y+.513,.196],[y+.578,.183],
        [spring-.094,.179],[spring-.032,.207],[spring+.05,.196]],6,marble,oct,CARVE)
      const mid=y+(spring-y)*.625
      v.shaft(0,0,z-.04,[[mid-.026,.177],[mid,.213],[mid+.052,.213],[mid+.088,.187]],6,lintel,oct,CARVE)
    }
    // Scalloped skirt and the little relief gables between the lower
    // orders. Shorter on the front four. A pointed bead returns on both sides.
    const h=spring-.031
    v.shaft(0,0,z-.01,[[h,.17],[h+.128,.178],[h+.339,.182],
      [seat-.074,.222],[seat,.216]],6,lintel,oct/2,CARVE)
    v.band([[-.155,h+.109],[0,h+.472],[.155,h+.109]],z+.148,.032,.102,marble,CARVE)
    if(v.level===2)for(const s of sides){
      v.pin(s*.127,h+.127,z+.126,.514,.041,.037,trim,5,CARVE)
      for(let i=0;i<4;i++)crocket(v,s*(.127-i*.027),h+.19+i*.083,z+.164,.047,s)
    }
    const centre=wide?z-.012:z+.03
    if(wide)canopies(v,seat+.012,centre,true,niche,j%3-1)
    else{
      v.shaft(0,0,centre-.058,[[seat,.111],[seat+.067,.144],[seat+.147,.117],
        [seat+.28,.103],[seat+.336,.179],[seat+.37,.163]],6,lintel,oct/2,CARVE)
      v.at(0,seat+.354,centre-.104,0,t=>niche(t,0,0,v.level===2,j%3-1),.576,.647,.688)
      const leaf=seat+1.598
      v.shaft(0,0,centre-.104,[[leaf-.063,.13],[leaf,.202],[leaf+.073,.178],
        [high-.088,.019]],6,marble,0,CARVE)
      if(v.level===2)for(const s of sides)for(let i=0;i<4;i++)
        crocket(v,s*(.139-i*.025),leaf+.105+i*.139,centre-.041,.064,s)
    }
  })
}

function neck(b,west,seat,foot){
  const r=west?.429:.318
  const mould=seat+2.465
  const lower=foot-2.636,upper=foot-1.384
  b.shaft(0,0,0,[[mould-.433,r+.167],[mould-.098,r+.142],[mould-.067,r+.196],
    [mould-.021,r+.205],[mould+.045,r+.157],[mould+.118,r+.141],[mould+.165,r+.183],
    [mould+.217,r+.174],[mould+.282,r+.044],[mould+.323,r-.029],[lower,r-.029],
    [lower+.084,r-.054],[upper-.05,.158],[upper+.049,.148],[foot-.634,.116],
    [foot-.576,.178],[foot-.48,.161],[foot-.397,.121],[foot-.188,.142]],
    8,lintel,oct/2,CARVE)
  for(let i=0;i<8;i++)b.at(0,0,0,oct*i,v=>{
    const z=r+.006
    const mid=mould+.263+(lower-mould-.264)*.45
    v.shaft(0,0,z-.013,[[mould+.15,.112],[mould+.411,.122],[mould+.463,.085],
      [mid-.026,.086],[mid,.101],[mid+.032,.103],[mid+.062,.08],[lower,.08]],6,marble,0,CARVE)
    if(west&&i%2===0)
      v.at(0,mid+.032,z-.053,0,t=>{
        t.shaft(0,0,0,[[0,.086],[.34,.093],[.413,.046],[.47,.056],[.558,0]],6,trim,0,CARVE)
        t.band(arch(0,.579,.204,.143,3),0,.028,.138,pale,CARVE)
      })
    v.shaft(0,0,z-.032,[[lower-.076,.102],[lower+.074,.108],[lower+.246,.131],
      [upper-.265,.063],[upper-.181,.079],[upper-.145,.077],[upper-.133,.059]],
      6,marble,0,CARVE)
    v.band([[-.071,lower-.025],[0,lower+.221],[.071,lower-.025]],z+.071,.017,.041,trim,CARVE)
    if(i%2===0){
      orb(v,upper-.063,z-.027,.093)
      for(const s of sides)for(let j=0;j<5;j++)
        crocket(v,s*(.111-j*.014),lower+.184+j*.163,z+.017,.061,s)
      for(let j=0;j<5;j++){
        const y=upper+.043+j*.161
        v.at(0,y,.107,Math.PI/2,w=>crocket(w,0,0,0,.106,-1))
      }
    }
    if(v.level===2)orb(v,foot-.363,.124,.064)
  })
  // Bottom of the square stone carried by the free-standing figure.
  const p=foot-.119*topFigure(west?14:89)
  b.shaft(0,0,0,[[foot-.511,.171],[foot-.46,.267],[foot-.421,.258],[foot-.344,.214],
    [p-.057,.217],[p-.038,.311],[p+.006,.313],[p+.006,0]],4,marble,oct,CARVE)
}

export function summitTower(b,site,niche){
  const {x,z,a,id,base,tip}=site
  const west=isWest(id),y=west?51.135:49.083
  const seat=west?52.378:52.648
  const foot=tip-topFigure(id)
  const type=west?'正门双排尖塔':'中殿屋顶尖塔'
  b.repeat(type,x,0,z,a,v=>{
    if(!v.level){
      const r=west?.999:.827
      v.shaft(0,0,0,[[base,r],[y-.1,r],[y,r+.077],[seat,r-.031],[seat+.142,r-.229],
        [seat+2.648,r-.352],[seat+2.774,r-.422],[foot-2.619,r-.466],
        [foot-1.316,.186],[foot-.411,.161],[foot-.165,.242],[foot-.165,0]],
        8,marble,oct/2,CARVE)
      for(let i=0;i<4;i++)v.at(0,0,0,i*oct*2,t=>{
        t.pin(0,seat-.072,r-.104,1.459,.166,.157,marble,5,CARVE)
        t.pin(0,seat+1.369,r-.104,.949,.169,.032,marble,5,CARVE)
      })
      return
    }
    trunk(v,west,y,base,niche)
    court(v,west,y,seat,niche)
    neck(v,west,seat,foot)
  })
}
