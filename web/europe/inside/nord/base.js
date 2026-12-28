import {line,tau} from '../stone.js'
import {px,py,mix,world,ivory,pale,salt,grey,shadow} from './yard.js'

// Table, separate wall tabernacle and the dark panelled doors. Distances
// increase toward the visitor from the face of the ashlar wall.
function predella(f){
  const {beam,k,board,plaque,block}=f
  beam(26,951,1108,1269,-.004,.475,salt)
  for(const [a,b,d] of [[26,76,.614],[76,262,.563],[262,336,.627],[336,634,.583],
      [634,700,.636],[700,889,.561],[889,951,.614]]){
    beam(a,b,1121,1251,.341,d,pale)
    if(a>=76&&b<=889){
      board('six',px(a),px(b),py(1243),py(1128),d+.003,1.131,1,[(a-69)/826,0,(b-69)/826,1])
    }else plaque(a,b,1128,1243,d+.004,3,5,1.28)
    for(const [top,bottom,off,gain] of [[1105,1115,.041,1.215],[1115,1128,.015,1.12],
      [1243,1258,.016,1.11],[1258,1265,.057,1.209]]){
      beam(a,b,top,bottom,.335,d+off,salt)
      plaque(a,b,top,bottom,d+off+.002,3,1,gain)
    }
  }
  for(const [x,d] of [[46,.61],[315,.691],[687,.689],[941,.622]]){
    k.lathe('stone',83.2+px(x),-38.4+d,[[py(1268),.064],[py(1253),.058],[py(1245),.042],
      [py(1132),.042],[py(1121),.054],[py(1116),.076],[py(1108),.071],[py(1106),.007]],10,ivory)
  }
  block(-1.696,1.696,1.49,1.668,-.004,.868,pale)
  board('predella',-1.696,1.696,1.49,1.668,.87,1.033,1.11,[.036,.262,.956,.727])
  for(const [r,y,h,d,c] of [[1.736,1.446,1.483,.929,ivory],[1.723,1.399,1.446,.904,salt],
      [1.69,1.367,1.398,.846,ivory],[1.658,1.323,1.367,.828,grey]]){
    block(-r,r,y,h,-.01,d,c)
  }
  board('predella',-1.725,1.725,1.39,1.469,.93,1.115,.621,[.062,.012,.973,.218])
}

function table(f){
  const {k,block,board}=f
  // Two steps with the projecting dark lower platform. The two front
  // corners are cut back; the white step is about 20 cm higher.
  const base=[[-1.683,.03],[-1.683,2.51],[-1.548,2.826],[1.519,2.826],[1.66,2.572],[1.66,.03]]
  for(const [y,h,col] of [[0,.092,grey],[.092,.124,salt]]){
    for(let j=0;j<base.length;j++){
      const [x,d]=base[j],[X,D]=base[(j+1)%base.length]
      k.quad('baseCourse',world(x,y,d),world(X,y,D),world(X,h,D),world(x,h,d),col,Math.hypot(x-X,d-D)/2.3,.06)
    }
  }
  k.grid('baseCourse',1,2,(u,v)=>{
    const [x,z]=base[Math.round(2*v)],[X,Z]=base[5-Math.round(2*v)]
    return [...world(mix(x,X,u),.124,mix(z,Z,u)),u,v,.723]
  },salt)
  // The ledge is much paler than the dark plinth. Keep the upper slab
  // unpolished, with a graduated shadow just below the table.
  for(const [l,r,b,h,D,light] of [[-1.429,1.383,.124,.285,2.611,4.42],
      [-1.448,1.41,.285,.3228,2.6466,5.27]]){
    const corner=[[l,.027],[l,D],[r,D],[r,.027]]
    for(let j=0;j<4;j++){
      const [x,d]=corner[j],[X,t]=corner[(j+1)%4]
      k.grid('stone',4,1,(u,v)=>[...world(mix(x,X,u),mix(b,h,v),mix(d,t,u)),
        Math.hypot(x-X,d-t)*u/2.35,(b+(h-b)*v)/3.36,light*(.731+.244*v)],ivory)
    }
    if(h>.3)k.grid('stone',9,7,(u,v)=>{
      const X=mix(l,r,u),D1=mix(D,.027,v)
      const ao=Math.max(0,1.176-Math.abs(X))*Math.max(0,2.58-D1)
      return [...world(X,h,D1),u,v,light*(1.02-.612*Math.min(1,ao))]
    },ivory)
  }
  block(-1.517,1.517,.118,1.336,.017,.616,grey)
  for(const s of [-1,1]){
    const x=1.34*s
    for(const [r,y,h,d,c] of [[.224,.118,.387,.815,salt],[.212,.387,.427,.832,ivory],
      [.184,.427,.486,.793,grey],[.17,.486,1.152,.732,pale],[.193,1.152,1.197,.769,salt],
      [.211,1.197,1.237,.808,pale],[.233,1.237,1.281,.851,ivory],[.25,1.281,1.333,.864,salt]]){
      block(x-r,x+r,y,h,.031,d,c)
    }
    if(s<0)board('pier',x-.158,x+.158,.488,1.134,.736,1.142)
  }
  block(-1.121,1.121,.323,1.266,.46,1.815,0x5c3626,'dusk')
  board('apron',-1.119,1.119,.329,1.256,1.8176,1.182)
  for(const sign of [-1,1]){
    const x=sign*1.108
    block(x-.021,x+.021,.321,1.253,.432,1.83,0x6f4527,'iron')
    block(x-.039,x+.039,.321,.362,.394,1.848,0x594434,'iron')
    block(x-.042,x+.042,1.197,1.249,.399,1.842,0x624a32,'iron')
    const cx=sign*.633,cy=.813
    for(const [r,d,w] of [[.124,1.831,.006],[.101,1.837,.005]]){
      k.rib('gold',line(24,t=>world(cx+r*Math.cos(t*tau),cy+r*Math.sin(t*tau),d)),w,0x816038,5)
    }
  }
  block(-1.142,1.142,1.259,1.296,.456,1.84,0xe6ddce)
  // The white scalloped cloth is visible in the December views.
  k.grid('stone',70,1,(u,v)=>{
    const x=2.267*(u-.5),y=v?1.292:1.232+.034*(Math.round(u*70)%2)
    return [...world(x,y,1.855),u,.05*v,1.317]
  },ivory)
}
function cupboard(f){
  const {k,block,board}=f
  const x=-2.517,r=.495
  block(x-r,x+r,.008,2.34,.004,.179,shadow,'dusk')
  board('leaves',x-r,x+r,.008,2.339,.184,1.06,0,[.058,.013,.952,.974])
  block(x-r-.013,x+r+.013,2.315,2.352,.041,.225,0x594030,'dusk')
  block(x-r-.026,x+r+.026,.004,.188,.054,.212,0x45372e,'dusk')
  for(const o of [-1,0,1]){
    const c=x+(r-.017)*o
    block(c-.011,c+.011,.156,2.322,.174,.207,o?0x49382f:0x36271f,'dusk')
  }
}
function tabernacle(f){
  const {block,board,k}=f
  const x=1.966
  block(x-.291,x+.297,1.861,2.523,.007,.218,pale)
  for(const [r,y,h,d,c] of [[.37,1.814,1.861,.283,salt],[.354,1.861,1.885,.312,ivory],
    [.336,2.473,2.501,.24,salt],[.372,2.504,2.533,.312,pale]]){
    block(x-r,x+r,y,h,.012,d,c)
  }
  board('wall',x-.295,x+.295,1.885,2.476,.224,1.351,.645,[.157,.161,.769,.439])
  block(x-.171,x+.171,1.978,2.433,.223,.265,shadow,'iron')
  board('wall',x-.158,x+.158,1.991,2.417,.268,1.312,.135,[.312,.217,.606,.411])
  // The square nail heads sit on a brass Latin cross with a wider foot.
  block(x-.015,x+.015,2.054,2.372,.272,.279,0xbb9049,'gold')
  block(x-.092,x+.091,2.268,2.289,.272,.279,0xbc934d,'gold')
  for(const [u,y] of [[-.079,2.278],[.075,2.278],[0,2.077],[0,2.35]]){
    k.lathe('gold',83.2+x+u,-38.119,[[y-.009,.008],[y+.009,.008]],8,0x68481f)
  }
  for(const s of [-1,1]){
    const a=x+s*.277
    k.lathe('stone',83.2+a,-38.222,[[1.633,.012],[1.658,.036],[1.697,.043],[1.785,.055],[1.813,.068],[1.822,.064]],9,salt)
    block(a-.014,a+.014,1.891,2.469,.214,.264,pale)
    const b=x+s*.241
    block(b-.043,b+.043,2.529,3.329,.013,.181,salt)
    k.lathe('stone',83.2+b,-38.212,[[2.531,.033],[2.843,.029],[2.932,.047],
      [3.051,.017],[3.265,.025],[3.293,.051],[3.322,.054],[3.365,.004]],7,pale)
    k.rib('stone',[world(x+s*.203,2.527,.252),world(x,3.201,.255)],.014,ivory,7)
    k.rib('stone',[world(x+s*.189,2.527,.254),world(x,3.164,.257)],.006,salt,6)
  }
  block(x-.222,x+.222,2.528,3.35,.014,.174,salt)
  board('wall',x-.28,x+.28,2.529,3.365,.204,1.289,.97,[.169,.468,.759,.852])
  k.lathe('stone',83.2+x,-38.099,[[3.184,.016],[3.223,.018],[3.299,.026],
    [3.332,.042],[3.359,.025],[3.384,.006]],8,pale)
}
export function altarpiece(f){
  predella(f)
  table(f)
  cupboard(f)
  tabernacle(f)
}
