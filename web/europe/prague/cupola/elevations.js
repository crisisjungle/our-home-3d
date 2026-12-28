// Elevations at either end of the upper Malostranské náměstí.
// Local u,d are the 2023 IPR tangent frames shared with the two tunnels.
// Aperture axes and attached reliefs are registered in precinct_panels.py.
import {wingRoof} from './wingRoof.js'
import {N,S} from './courts.js'
import {neighbors} from './precinct.json'
import {lerp,mix} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'
const {abs,min,max,cos,sin,sqrt,PI}=Math
const plaster=shade(0xc3bfbb),block=shade(0xd2cbc1),mist=shade(0xc3beba)
const high=shade(0xe6dfd1),sill=shade(0xa59c94),low=shade(0x837b73)
const iron=shade(0x3d3935),slate=shade(0x62635e),paint=shade(0x492f24)
const cellar=shade(0x332524),silver=shade(0xbcb8ad),pitch=shade(0x242320)
const ivory=shade(0xeee1ce),light=shade(0xf9f0df),sand=shade(0xbf9f7a),limestone=shade(0xd3b996)
const ochre=shade(0xd6be8e),warm=shade(0xf0deb2),umber=shade(0x655548)
const tint=(c,d)=>c.map(v=>v*d)
const line=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const offset=(f,fn)=>(u,y,d=0)=>f(u,y,fn(u)+d)
const hartig=offset(S,x=>-.723-.0118*(x-29.643))
const crowns=offset(S,x=>-.338-.0197*(x-6.395))
const college=offset(N,x=>-.273-.00249*(x-14.51))
const tile=shade(0xa85035)
function run(K,f,l,r,h,size,col,light,base=.02){
  const {B}=K
  const path=[[-.131,.008],[-.092,.093],[-.077,.182],[-.041,.172],[-.022,.226],
              [.032,.227],[.049,.319],[.092,.321],[.105,.304],[.122,-.019]]
  for(let j=1;j<path.length;j++){
    B.grid('stone',max(1,Math.ceil((r-l)*.592)),1,(u,v,i,k)=>{
      const [y,d]=path[j-1+k]
      return f(mix(l,r,u),h+y*size,base+d*size)
    },null,[col,tint(col,.647),col,light,col,col,light,light,light,col][j])
  }
}

function bed(K,f,x,w,y,h,a,c,d=.0){
  // Return faces around the opening; the exterior does not occlude
  // the recessed glass when the camera turns past a jamb.
  const {beam,B}=K
  const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5
  for(const q of [l,r]){
    const z=q===l?-1:1
    B.face('stone',f(q,b,d-.134),f(q,t,d-.134),f(q,t,d+.053),f(q,b,d+.053),tint(c,.671))
    beam(f,q+z*a*.5,a+.012,b-a,t+a,d-.008,d+.064,c)
    beam(f,q+z*.034,.073,b-.045,t+.023,d+.038,d+.122,tint(c,1.086))
  }
  B.face('stone',f(l,b,d-.134),f(r,b,d-.134),f(r,b,d+.082),f(l,b,d+.082),c)
  B.face('stone',f(l,t,d-.134),f(r,t,d-.134),f(r,t,d+.082),f(l,t,d+.082),tint(c,.611))
  beam(f,x,w+a*2,t,t+a,d-.014,d+.075,c)
  beam(f,x,w+2*a+.104,b-.094,b+.006,d-.015,d+.184,tint(c,1.128))
}
function casement(K,f,x,y,w,h,key,style,open=false){
  const {beam,panel,B}=K
  const c=style===0?block:style===1?warm:limestone
  const muntin=style===0?paint:light
  bed(K,f,x,w,y,h,style===2?.157:.143,c)
  if(!key){
    beam(f,x,w-.018,y-h*.5,y+h*.5,-.174,-.103,pitch)
    return
  }
  panel(key,f,x-w*.5,x+w*.5,y-h*.5,y+h*.5,-.119,1.023)
  const k=style===2?.042:style===1?.045:.057
  const bar=y+h*(style===2?.17:style===1?.212:.014)
  const z=-.064
  if(!open)beam(f,x,k,y-h*.5,y+h*.5,-.112,z,muntin)
  beam(f,x,w,bar-k*.47,bar+k*.48,-.114,z,muntin)
  if(style===1)for(const a of [-.249,-.015])beam(f,x,w,y+a*h-.012,y+a*h+.013,-.111,-.077,silver)
  if(open){
    // V149, fifth top casement from the left.
    for(const s of [-1,1]){
      const x0=x+s*w*.413
      B.rail('stone',[f(x0,y-h*.477,z),f(x0,bar-.043,.152)],.022,light,6)
    }
    B.rail('stone',[f(x-.419*w,bar-.03,.152),f(x+.419*w,bar-.03,.152)],.025,light)
  }
}
function masonryBay(K,f,l,r,start,top,c,list){
  // Omit the pane rectangles from the front skin. A list may begin with
  // a gate opening at its bottom. In that case the reveal has no backing.
  const {B}=K
  const panel=(a,b,y,t)=>{
    if(t-y<.001||b-a<.001)return
    B.panel('stone',f,a,b,y,t,0,c,null,max(1,Math.ceil((b-a)*1.197)),max(1,Math.ceil(t-y)))
  }
  let y=start
  for(const [x,Y,w,h] of list){
    const b=Y-h/2,t=Y+h/2
    panel(l,r,y,b)
    panel(l,x-w/2,max(y,b),t)
    panel(x+w/2,r,max(y,b),t)
    y=t
  }
  panel(l,r,y,top)
}
function gate(x,w,b,t){return [x,(b+t)*.5,w,t-b]}

// Exterior of the former Hartig and Senftenberg palace: three
// differentiated window heights, two pilasters and a projecting loggia.
function pediment(K,f,x,n,j){
  const {B,beam,img,panel,rod}=K
  const h=n===0?26.451:32.406
  if(j===0){
    run(K,f,x-1.283,x+1.283,h+.887,1.031,block,high)
    beam(f,x,2.21,h+.625,h+.825,.029,.172,sill)
    return
  }
  const center=j===3&&n===0
  const w=1.201
  const left=x-w
  const key=center?'hartig':(n?'fanH':'browH')+min(4,j)
  const rise=b=>{
    if(!n)return 1.014+.461*Math.sqrt(max(0,1-(b/.589)**2))
    return j===3?1.067+.168*cos(PI*min(1,abs(b)*1.35)):
      .951+.364*(1-min(1,abs(b)*1.27))**1.41
  }
  const pos=(t,a,d)=>f(x+(2*t-1)*w,h+rise(2*t-1)+a,d)
  img(key,25,12,(u,v)=>{
    const b=2*u-1
    if(center){
      const X=x+1.429*b
      const Y=h-.035+v*2.738
      // The cartouche stands proud of its scrolls.
      const bulge=.21*Math.exp(-(b*b*8+(v-.554)**2*9))
      return f(X,Y,.087+bulge+.026*sin(v*PI*4)*cos(PI*b))
    }
    const a=(u-.5)*PI*6
    return f(x+b*w,h-.116+v*1.651,.044+.023*cos(a)*sin(v*PI*4))
  },1.132)
  const profile=[[-.164,.018],[-.124,.182],[-.023,.193],[-.019,.266],[.058,.294],[.088,.292],[.107,-.039]]
  for(let i=1;i<profile.length;i++){
    for(const [l,r]of (center?[[0,.288],[.709,1]]:[[0,1]])){
      B.grid('stone',29,1,(u,v,k,m)=>pos(mix(l,r,u),...profile[i-1+m]),null,i>4?high:i%2?block:sill)
    }
  }
  for(const s of [-1,1]){
    const base=x+s*(center?1.027:.828)
    const y=h+(center?.131:.441)
    const l=center?.304:.154
    rod(line(18,t=>{
      const a=PI*(1.967*t-.284)
      const r=l*(1-.721*t)
      return f(base+s*r*cos(a),y+r*sin(a),.125+.012*sin(a))
    }),center?.059:.028,block,7)
    if(!center){
      const q=t=>f(x+s*(.721-.542*t),h+.466-.164*sin(t*PI)+.112*t,.103)
      rod(line(13,q),.033,sill,6)
      for(let k=0;k<6;k++){
        const [X,Y,Z]=q(k/5)
        B.lathe('stone',X,Y-.026,Z,[[-.086,.021],[-.047,.055],[.037,.049],[.069,.012]],7,block)
      }
    }
  }
  if(center){
    // Bottom of the coat of arms and ribbon tied under the crest.
    const corners=[[-.38,.978],[-.359,1.476],[0,1.572],[.36,1.488],[.398,1.049],
      [.258,.805],[0,.644],[-.265,.798],[-.38,.978]]
    rod(corners.map(([u,y])=>f(x+u,h+y+.22,.305)),.042,block,8)
    for(const s of [-1,1]){
      rod(line(17,t=>f(x+s*(.235+.067*sin(PI*t)),h+2.136+.352*t,.21+.046*cos(t*2*PI))),.043,block)
    }
  }
  beam(f,x,1.624,h-.097,h-.043,.031,.143,block)
}

function consoleRow(K,f,a,b,n){
  const {B,beam,panel,rod}=K
  panel('hartigCornice',f,a,b,34.95,36.404,.019,1.039)
  beam(f,(a+b)/2,b-a,36.349,36.449,.025,.143,block)
  for(let j=0;j<n;j++){
    const x=mix(a,b,(j+.5)/n)
    beam(f,x,.179,35.111,36.349,.021,.114,plaster)
    const at=t=>f(x,36.251-.062*t-.087*sin(PI*t),.092+.231*(1-t)**3)
    rod(line(11,at),.099,block,8)
    for(const s of [-1,1])rod(line(18,t=>{
      const a=t*PI*1.75
      return f(x+s*.103,36.077+.113*cos(a)*(1-.65*t),.218+.105*sin(a)*(1-.64*t))
    }),.027,sill,6)
    beam(f,x,.219,35.342,35.521,.059,.138,sill)
  }
}
function flankingDoors(K,f,x,j){
  const {B,beam,img,rod,panel}=K
  const spring=20.164,w=1.139
  const arc=(u,r,d)=>f(x+(w+r)*cos(PI*u),spring+(w+r)*sin(PI*u),d)
  // Fanlight ironwork in the registered V132 arch.
  img('hartigTransom',21,6,(u,v)=>f(x+(u*2-1)*w,spring+v*w*sqrt(max(.00001,1-(u*2-1)**2)),-.117),
    .876,(u,v)=>[.057+.888*u,.977-.957*v*sqrt(max(0,1-(u*2-1)**2))])
  B.grid('stone',23,1,(u,v)=>lerp(arc(u,0,.016),f(x+w*cos(PI*u),21.556,.016),v),null,plaster)
  panel('hartigDoor',f,x-w,x+w,16.631,spring,-.137,.987)
  for(const s of [-1,1]){
    const X=x+s*.538
    beam(f,x+s*w,.116,16.676,spring,-.166,.132,block)
    beam(f,X,1.074,16.716,spring,-.147,-.118,j===2?cellar:paint)
    for(const h of [18.539,19.524]){
      beam(f,X,.969,h-.441,h+.424,-.128,-.092,tint(paint,.762))
      beam(f,X,.882,h-.393,h+.376,-.106,-.071,tint(paint,.916))
    }
  }
  B.grid('stone',29,1,(u,v)=>arc(u,.138*v,.117),null,block)
  B.grid('stone',29,1,(u,v)=>arc(u,0,mix(-.132,.119,v)),null,sill)
  for(const r of [.046,.186])rod(line(28,u=>arc(u,r,.129)),.036,block)
  beam(f,x,.22,21.242,21.622,.051,.204,high)
  if(j===4)panel('hartigID',f,x+1.389,x+1.964,21.001,21.206,.048,1.197)
}

function balcony(K,f,x){
  const {B,rod,beam}=K
  // Arc and corners of the stone terrace project independently of
  // the architrave. The centre is solid between the two baluster runs.
  const surface=u=>1.239-.586*(u/1.821)**2
  const foot=21.182
  for(const side of [-1,1]){
    const u=x+side*2.241
    beam(f,u,.731,16.373,24.242,.058,.359,block)
    beam(f,u,.857,16.683,18.433,.066,.461,sill)
    beam(f,u,.969,18.402,18.564,.077,.497,high)
    run(K,f,u-.478,u+.479,23.324,1.162,block,high,.197)
    beam(f,u,.823,23.221,23.731,.064,.541,block)
    run(K,f,u-.765,u+.757,24.575,1.432,block,high,.306)
    beam(f,u,.887,18.592,23.251,.275,.512,plaster)
    for(const v of [-.262,.262]){
      const c=u+v
      rod(line(14,t=>f(c,23.231+.121*sin(t*2*PI),.535+.128*cos(t*2*PI))),.044,sill)
    }
  }
  for(const [y,z,d,c] of [[-.096,-.02,.13,sill],[-.02,.073,.139,block],
    [.073,.168,.217,high],[.168,.263,.053,plaster],[.97,1.076,.051,block],[1.068,1.173,.141,high]]){
    const a=(s,t,h)=>f(x+s,foot+h,mix(.018,surface(s)+d,t))
    const q=(s,h)=>a(3.581*(s-.5),1,h)
    B.grid('stone',28,1,(s,t)=>q(s,mix(y,z,t)),null,c)
    for(const [h,depth]of [[y,0],[z,1]]){
      if(y>.79)B.grid('stone',28,1,(s,t)=>{
        const l=3.581*(s-.5)
        return f(x+l,foot+h,surface(l)+d-.249*t)
      },null,c)
      else B.grid('stone',28,1,(s,t)=>a(3.581*(s-.5),t,h),null,c)
    }
  }
  beam(f,x,1.137,foot+.136,foot+1.12,.75,1.299,block)
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const t=side*(.673+.274*j)
      const [X,,Z]=f(x+t,0,surface(t))
      B.lathe('stone',X,foot,Z,[[.188,.133],[.291,.125],[.331,.078],[.389,.076],[.492,.114],
        [.579,.101],[.772,.056],[.842,.071],[.887,.101],[1.061,.089]],14,high)
    }
    const u=x+side*1.655
    beam(f,u,.243,foot+.082,foot+1.136,.15,surface(1.655)+.104,block)
  }
}

function greyPalace(K){
  const {B,beam,img,panel,rod}=K
  const f=hartig,l=20.547,r=42.06,xs=neighbors.hartig
  const lowDoor=[17.16,17.347,17.508,17.641,17.84,17.873]
  for(const [j,x] of xs.entries()){
    const a=j?(x+xs[j-1])*.5:l,b=j===5?r:(x+xs[j+1])*.5
    const midY=30.741-.026*j
    const ground=j===2||j===4?gate(x,2.262,14.162,21.424):
      j===3?gate(33.678,2.83,14.162,21.305):[x,19.912,1.397,2.098]
    masonryBay(K,f,a,b,14.164,38.086,j?plaster:block,[ground,[x,24.798,1.479,2.95],
      [x,midY,1.447,2.947],[x,35.638,1.128,1.353]])
    casement(K,f,x,24.798,1.479,2.95,'hb'+j,0)
    casement(K,f,x,midY,1.447,2.947,'hm'+j,0)
    casement(K,f,x,35.638,1.128,1.353,'ht'+j,0)
    for(const m of [0,1]){
      pediment(K,f,x,m,j)
      const y=m?midY:24.798
      beam(f,x,1.627,y-2.206,y-1.63,.006,.053,block)
      beam(f,x,1.479,y-2.149,y-1.666,.038,.082,plaster)
    }
    if(j===2||j===4)flankingDoors(K,f,x,j)
    else if(j!==3){
      casement(K,f,x,19.912,1.397,2.098,'hartigShutter',0)
      for(let n=0;n<7;n++){
        const u=x-.563+n*.188
        beam(f,u,.022,18.841,20.968,-.084,.028,iron)
      }
      for(const y of [19.262,19.948,20.527])beam(f,x,1.423,y-.012,y+.01,-.071,.046,iron)
    }
    if(j!==0){
      panel('hartigCrown',f,x-.808,x+.809,36.381,37.242,.038,1.167)
      const vine=t=>f(x+.687*(2*t-1),36.871-.24*sin(t*PI),.094)
      rod(line(14,vine),.044,sill,7)
    }
    if(j>1)consoleRow(K,f,xs[j-1]+.649,x-.656,j===5?3:4)
  }
  for(const u of [20.749,24.344])for(let y=17.8;y<37.56;y+=.496){
    beam(f,u, .65,y,y+.478,-.041,.058,block)
  }
  for(const u of [27.808,39.599]){
    beam(f,u,.938,22.236,34.681,.009,.153,block)
    beam(f,u,.857,22.844,34.298,.101,.174,plaster)
    beam(f,u,1.301,21.868,22.627,.051,.211,block)
    beam(f,u,1.422,34.262,34.713,.019,.242,sill)
    run(K,f,u-.748,u+.747,22.677,1.178,block,high,.072)
    panel('hartigVolute',f,u-.759,u+.76,33.688,34.756,.257,1.105)
    const scroll=t=>f(u+.696*(2*t-1),34.326-.379*sin(t*PI),.313)
    rod(line(13,scroll),.061,block,8)
    const pole=(y,d)=>f(u+.103,y,d)
    rod([pole(22.758,.217),pole(29.424,1.351)],.034,iron,7)
    rod([pole(29.234,.16),pole(29.424,1.351)],.029,iron)
    if(u<29)img('hartigFlag',6,18,(t,v)=>f(u+.114+.071*sin(t*PI+v*3.78),23.448+v*3.18,
      .418+v*.547+t*.69),1.123)
  }
  for(const y of [23.101,28.151,29.092,34.772,37.851]){
    const amp=y>36?1.714:y>34?1.081:.486
    run(K,f,l,r,y,amp,block,high,.024)
  }
  for(const [a,b]of [[l,30.861],[36.428,r]])run(K,f,a,b,21.953,1.032,block,high)
  beam(f,(l+r)/2,r-l,37.813,38.046,-.354,.962,sill)
  rod([f(l,38.06,.892),f(r,38.06,.877)],.108,slate,8)
  balcony(K,f,33.713)
  for(const u of [l,r]){
    B.face('stone',f(u,14.243),S(u,14.243,-.038),S(u,38.091,-.038),f(u,38.091),plaster)
  }
  return 21
}

export function elevations(K){
  const grey=greyPalace(K)
  const curved=wingRoof(K,S,'77121')
  K.endLot('77121')
  const yellowBays=yellow(K)
  const gables=wingRoof(K,S,'77194')
  K.endLot('77194')
  const north=northWing(K)
  const dormers=wingRoof(K,N,'74524')
  K.endLot('74524')
  return {grey,yellow:yellowBays,north,curved,gables,dormers}
}

function yellow(K){
  const {B,img,panel,rod,beam}=K
  const f=crowns,L=4.245,R=20.546
  const [u0,x,u2,u3,u4]=neighbors.crowns
  for(const [j,u]of neighbors.crowns.entries()){
    const l=j?(neighbors.crowns[j-1]+u)/2:L,r=j<4?(u+neighbors.crowns[j+1])/2:R
    const w=j===1?2.383:j===3?1.979:1.236
    const y=j===1?20.292:j===3?19.968:19.681
    const name=['yg','yd','yg','yshop','yg'][j]
    masonryBay(K,f,l,r,13.167,27.908,ochre,[
      gate(u,w,j===1||j===3?15.734:17.684,y),[u,22.364,1.22,2.167],[u,26.303,1.207,1.824]])
    casement(K,f,u,26.303,1.207,1.824,'yt'+[0,0,2,3,2][j],1)
    casement(K,f,u,22.364,1.22,2.167,'ym'+[2,3,2,3,2][j],1)
    run(K,f,u-1.064,u+1.064,24.237,.724,warm,light)
    if(j===1||j===3){
      const top=j===1?20.266:19.837,H=top-.625
      const c=(s,t,d)=>f(u+w*(s-.5),mix(15.473,H+.625*sqrt(max(0,1-(2*s-1)**2)),t),d)
      img(name,19,6,(s,t)=>c(s,t,-.148),.925)
      B.grid('stone',17,1,(s,t)=>lerp(c(s,1,-.151),c(s,1,.06),t),null,umber)
      const arc=(t,a,d)=>f(u+cos(t*PI)*(w/2+a),H+(.632+a)*sin(t*PI),d)
      B.grid('stone',23,1,(s,t)=>lerp(arc(s,0,0),f(u+cos(s*PI)*w/2,y+.081,.0),t),null,ochre)
      B.grid('stone',25,1,(s,t)=>arc(s,.127*t,.047),null,sand)
      for(const side of [-1,1]){
        const X=u+side*(w/2+.063)
        beam(f,X,.144,15.453,H,-.163,.071,sand)
        beam(f,X,.238,H-.161,H+.003,.001,.132,limestone)
      }
      if(j===3)img('yarc',16,3,(s,t)=>arc(s*.82+.09,.114+.454*t,.063),1.123)
    }else{
      casement(K,f,u,18.682,1.236,1.996,'yg',1)
      if(j===2)panel('ysign',f,u-.475,u+.475,19.916,20.264,.037,1.009)
    }
  }
  for(const [y,r] of [[20.838,1.114],[25.234,.357],[27.791,1.061]])
    run(K,f,L,R,y,r,warm,light)
  beam(f,(L+R)*.5,R-L,27.671,27.932,-.297,.352,umber)
  rod([f(20.34,16.593,.092),f(20.34,24.021,.129),f(20.23,27.854,.294)],.058,iron)
  for(const u of [L,R])B.face('stone',f(u,13.551),S(u,13.551,-.097),S(u,27.91,-.097),f(u,27.91),ochre)
  return 15
}

function northWing(K){
  const {B,beam,img,panel,rod}=K
  const f=college,l=11.86,r=49.487
  const xs=neighbors.college
  const gateX=23.111
  const levels=[26.997,32.067,36.954]
  const openings=[]
  const slit=(x,w)=>[x,22.659,w,2.103]
  const ground=new Map([[0,slit(14.805,1.397)],[1,slit(17.139,1.435)],
    [4,slit(29.275,1.816)],[6,slit(34.029,1.739)]])
  for(const [j,x] of xs.entries()){
    const a=j?(x+xs[j-1])/2:l,b=j+1<xs.length?(x+xs[j+1])/2:r
    const lights=[]
    if(j===2||j===3){
      const aa=j===2?gateX-1.264:a,bb=j===2?b:gateX+1.264
      lights.push(gate((aa+bb)*.5,bb-aa,17.7,24.312))
    }else if(ground.has(j)){
      // The wider ground shutters of bays three and four are single,
      // centred under the paired openings above.
      const [u,h,w,v]=ground.get(j)
      casement(K,f,u,h,w,v,'ng',2)
      openings.push(1)
      if(j<2)lights.push(ground.get(j))
    }
    if(j>=4&&j<=7){
      const [u,y,w,h]=ground.get(j-j%2)
      const a1=max(a,u-w*.5),b1=min(b,u+w*.5)
      lights.push([(a1+b1)/2,y,b1-a1,h])
    }
    for(const [m,y]of levels.entries()){
      const top=m===2,width=top?.961:.992,height=top?1.857:1.98
      const src='n'+(2-m)+'_'+(j<8?j:[6,2,3][j-8])
      casement(K,f,x,y,width,height,src,2,m===2&&j===4)
      lights.push([x,y,width,height]);openings.push(1)
    }
    masonryBay(K,f,a,b,17.594,39.484,ivory,lights)
    if(j>=8){
      // Three windows in the short return are occluded below the
      // upper courses in the aerial mesh. Keep the plain signed wall.
      beam(f,x,1.594,18.62,20.093,.006,.045,limestone)
    }
  }
  // The lowest string course follows the top of the portal canopy.
  for(const [y,h] of [[24.443,.974],[29.673,1.064],[33.926,1.593],[39.196,1.327]]){
    run(K,f,l,r,y,h,sand,limestone)
  }
  beam(f,30.673,r-l,39.283,39.501,-.44,.342,umber)
  for(const [a,b]of [[l,20.791],[25.412,r]]){
    beam(f,(a+b)*.5,b-a,17.622,20.494,-.013,.036,tint(limestone,.798))
    run(K,f,a,b,20.483,.443,limestone,light)
  }
  // Profile of the street arch, rectangular entablature and two long
  // diagonal flag supports. Only the lip of this gateway is in V149.
  for(const s of [-1,1]){
    const x=gateX+s*1.768
    beam(f,x,.748,19.593,24.324,-.059,.201,limestone)
    beam(f,x,.42,19.719,24.14,.097,.287,sand)
    beam(f,x,.24,19.795,24.128,.277,.326,ivory)
    beam(f,x,.547,19.719,20.292,.109,.412,sand)
    beam(f,x,.476,23.975,24.142,.121,.391,light)
    panel('nCap',f,x-.178,x+.178,23.392,23.925,.338,1.142)
    const U=gateX+2.69*s
    rod([f(U,25.069,.161),f(U,26.944,2.071)],.031,iron)
    rod([f(U,26.963,.088),f(U,26.944,2.071)],.021,iron)
    beam(f,U,.175,26.819,27.065,.029,.179,umber)
  }
  beam(f,gateX,4.417,23.868,24.612,-.045,.28,sand)
  panel('nSeal',f,gateX-.499,gateX+.499,23.943,24.343,.291,1.074)
  run(K,f,gateX-2.389,gateX+2.388,24.496,1.461,limestone,light,.123)
  for(const x of [12.154,37.024]){
    rod([f(x,19.157,.138),f(x,38.671,.138),f(x-.101,39.348,.226)],.074,umber,9)
    for(let j=0;j<7;j++)rod([f(x-.11,j*2.723+21.346,.131),f(x+.11,j*2.723+21.346,.131)],.03,iron)
  }
  // Fold the recessed planes into the retained municipal wall.
  for(const x of [l,r])B.face('stone',f(x,17.751),N(x,17.751,0),N(x,39.427,0),f(x,39.427),ivory)
  return openings.length
}
