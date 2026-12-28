import {point,line,mix,edge,span,wall,uv} from './parts.js'

// IT25 15 shows the two open outer passageways. The later film shows
// the paired glazed leaves closed and the upper lights clearly. The
// crowds conceal much of the lower rails. Leave the lower kick plates plain.
const timber=0x372523,litEdge=0x69483b,brass=0x836b4d,ink=0x241919,chrome=0xa89b88
const pitch=1.704,face=.917
const doorTop=3.114,lintel=3.466,signHeight=3.25
function upright({k,slab},x,wide,reach){
  const r=wide*.5
  slab('oak',x-r,x+r,.002,doorTop+.085,.693,reach,timber)
  for(const [w,d,c] of [[1,.009,0x47302c],[.81,.023,0x654c42],[.7,.029,0x342224],[.46,.041,0x4f3830]]){
    const z=reach+d
    slab('oak',x-r*w,x+r*w,.005,doorTop+.048,z-.018,z,c)
  }
  for(const s of [-1,1]){
    const a=x+s*r*.647
    slab('oak',a-.011,a+.011,.03,doorTop+.004,reach+.021,reach+.037,litEdge)
  }
  for(let i=0;i<5;i++)k.grid('exitPortal',1,1,(u,v)=>[
    ...point(x+(.5-u)*r*.809,.013+(v+i)*.616,reach+.042),...uv('post',u,i%2?v:1-v),.647],0xaa7260)
}
function closing({slab},x,l,r,y,h,d,n,c){
  for(const a of [l,r])slab('oak',x+a-n,x+a+n,y-n,h+n,d,d+.018,c)
  for(const a of [y,h])slab('oak',x+l,x+r,a-n,a+n,d,d+.019,c)
}
function pane(f,x,y,h,r,tint){
  const {k,relief,slab}=f
  // The two luminous narrow strips are separated by a metal bar.
  // A short cusp and a row of drilled openings finish either end.
  k.grid('exitCatherine',8,6,(u,v)=>{
    const gain=(.54+.39*Math.sin(u*Math.PI)+.06*Math.sin((v*2+u)*Math.PI))*
      (.774+.221*Math.sin(v*Math.PI))
    return [...point(x+(2*u-1)*r,mix(y,h,v),face+.004),.014,.997,gain]
  },tint)
  closing(f,x,-r,r,y,h,face+.025,.022,timber)
  closing(f,x,-r-.031,r+.031,y-.031,h+.031,face+.018,.012,litEdge)
  slab('iron',x-.013,x+.013,y,h,face+.008,face+.044,ink)
  for(const end of [1,-1]){
    const a=end>0?y:h
    const b=a+.073*end
    for(const q of [-1,1]){
      const u=x+q*r*.5
      const path=line(10,t=>[u+r*(t-.5),a+end*(.027+.068*(1-Math.sqrt(1-(2*t-1)**2)))])
      relief('oak',path,face+.041,.021,ink,5)
      slab('oak',u-.014,u+.014,Math.min(a,b),Math.max(a,b),face+.025,face+.051,timber)
    }
    slab('oak',x-.027,x+.027,Math.min(a,b),Math.max(a,b),face+.03,face+.046,ink)
  }
}
function crossbar({slab,k},x,top,carved){
  const y=top-.292
  slab('oak',x-.337,x+.337,y,top,face-.05,face+.027,0x362328)
  if(!carved)return
  // Three lozenge openings below each transom are visible at 33:38.
  for(const [h,col] of [[.031,litEdge],[.056,ink],[.24,litEdge],[.265,ink]])
    slab('oak',x-.309,x+.309,y+h-.012,y+h+.012,face+.027,face+.046,col)
  for(let j=-1;j<2;j++){
    const u=x+.174*j
    const corners=[[-.086,0],[0,-.068],[.086,0],[0,.068],[-.086,0]]
    const section=[[1.218,0,.68],[1.19,.016,1.14],[1,.027,1.28],[.789,.016,.86],[.774,0,.48]]
    k.grid('oak',4,4,(s,t)=>{
      const [a,b]=corners[Math.round(4*s)],[width,d,g]=section[Math.round(4*t)]
      return [...point(u+a*width,y+.147+b*width,face+.023+d),s,t,g]
    },0x62433d)
  }
}
function leaves(f){
  const {slab}=f
  slab('oak',-2.594,2.594,.004,doorTop,.671,.912,ink)
  for(const k of [-1.5,-.5,.5,1.5])upright(f,pitch*k,.204,face+.031)
  for(let j=-1;j<=1;j++){
    const cx=pitch*j
    for(let s of [-1,1]){
      const x=cx+.354*s
      slab('oak',x-.352,x+.352,.006,3.061,.911,face,timber)
      pane(f,x,2.166,2.936,.238,j===0?0xc2cce8:0xe2e4fa)
      pane(f,x,.626,1.616,.23,0x828297)
      closing(f,x,-.267,.267,.141,.434,face+.013,.018,litEdge)
      crossbar(f,x,2.01,true)
      for(let i=0;i<3;i++){
        const y=2.032+i*.027
        slab('oak',x-.353,x+.353,y,y+.031,face+.005,face+.032+i*.004,i===1?litEdge:ink)
      }
    }
    slab('oak',cx-.026,cx+.026,.004,doorTop,.91,.968,ink)
    for(const side of [-1,1])slab('oak',cx+side*.022-.008,cx+side*.022+.008,.012,doorTop,.963,.972,litEdge)
  }
  for(const [y,d,h,c]of [[2.997,.953,.036,ink],[3.029,.972,.044,litEdge],[3.067,.997,.062,timber]])
    slab('oak',-2.657,2.657,y,y+h,.88,d,c)
}
function exit({k,slab,panel,relief},x){
  slab('iron',x-.206,x+.206,signHeight-.105,signHeight+.099,1.069,1.171,0x302b2b)
  panel('lit',x-.179,x+.178,signHeight-.082,signHeight+.084,1.175,0xc2d5c8)
  panel('lit',x-.165,x+.162,signHeight-.072,signHeight+.073,1.177,0x386654)
  // White descending arrow and the emergency way-out pictogram, no text.
  const mark=p=>relief('lit',p.map(([u,v])=>[x+u,signHeight+v]),1.183,.009,0xcdd6ca,5)
  const y=signHeight
  mark([[-.139,.001],[-.102,-.042],[-.066,.001]])
  mark([[-.102,-.042],[-.102,.05]])
  mark([[.029,-.055],[.029,.058],[.122,.058],[.122,-.055]])
  mark([[.052,.017],[.078,-.006],[.093,-.006]])
  mark([[.01,.002],[.04,.024],[.074,.016]])
  mark([[.021,-.04],[.056,-.008],[.076,-.048],[.105,-.048]])
  k.lathe('lit',112-x-.034,38.322,[[y+.021,.001],[y+.031,.014],[y+.045,.012],[y+.051,.001]],7,0xcadacc)
}
function hood(f){
  const {slab,relief,k}=f
  slab('iron',-2.654,2.656,3.133,3.435,.875,1.041,0x312e2a)
  for(const [y,d,m,c]of [[3.149,1.046,.029,0x665c4e],[3.206,1.035,.018,chrome],[3.265,1.043,.015,0x473c35],
    [3.331,1.08,.039,0x847667],[3.433,1.094,.031,0xb3aa94]])
    slab('alloy',-2.687,2.687,y,y+m,.941,d,c)
  k.quad('alloy',point(-2.7,3.334,1.129),point(2.7,3.334,1.129),point(2.7,lintel,1.001),point(-2.7,lintel,1.001),0xd4ccb9)
  relief('iron',[[-2.55,3.371],[-2.635,3.341],[-2.61,3.188],[-2.576,3.155],[1.317,3.155],[1.716,3.179],[2.533,3.175]],1.107,.011,chrome,5)
  for(const s of [-1,1])exit(f,s*1.7096)
  // A little bell-shaped lamp hangs just below the rail in both views.
  k.lathe('alloy',112,38.276,[[3.029,.146],[3.052,.132],[3.104,.061],[3.134,.023],[3.195,.022]],14,chrome)
  k.lathe('lit',112,38.276,[[3.004,.006],[3.012,.098],[3.029,.128]],14,0xfffcee)
}
function lintelStone({k,slab}){
  slab('ashlar',span[0],-2.567,0,edge,-.03,wall,0x988976)
  slab('ashlar',2.562,span[1],0,3.445,-.03,wall,0xae9b86)
  slab('ashlar',3.244,span[1],3.445,edge,-.03,wall,0xae9b86)
  slab('ashlar',-2.566,3.244,3.262,edge,.011,.896,0x8b7662)
  k.grid('exitPortal',13,3,(u,v)=>[...point(mix(-2.566,3.244,u),mix(3.423,4.363,v),
    .952+.172*Math.max(0,(u-.88)/.12)),...uv('joints',u,v),1.165])
  // The stone cap continues west past the outside edge of the timber.
  for(const [y,h,d,c] of [[4.278,.062,1.102,0x59483e],[4.34,.064,1.145,0x7b6455],
    [4.404,.047,1.183,0x614d45],[4.451,.056,1.209,0xb59e89]]){
    slab('stone',-2.676,3.794,y,y+h,.808,d,c)
  }
  slab('ashlar',-2.564,2.564,4.501,4.515,.182,.883,0xb4a393)
  slab('stone',-2.679,-2.598,.006,3.416,.805,1.118,0x917d69)
  slab('stone',2.598,2.729,.006,3.416,.812,1.128,0x9a816f)
}
function wallLight({k,slab}){
  const x=4.076,z=37.026
  slab('iron',x-.046,x+.051,6.417,6.924,2.116,2.385,ink)
  for(const [y,s]of [[6.858,1],[6.643,-1]]){
    k.lathe('iron',112-x,z,[[y-.038,.038],[y,.101],[y+.057,.081]],10,brass)
    k.lathe('lit',112-x,z,[[y+.056*s,.061],[y+.101*s,.06],[y+.139*s,.003]],11,0xfffcec)
  }
}
export function screen(f){
  lintelStone(f)
  leaves(f)
  hood(f)
  wallLight(f)
}
