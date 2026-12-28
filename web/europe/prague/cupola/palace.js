// Lichtenštejnský palác, Malostranské náměstí 258/13, IPR 75514.
// Positive u runs north along the façade, d projects into the square.
// The masonry line bows behind the two eave edges of the 2009 shell.
// Use separate wing offsets, not a single 87.5 m straight wall.
import {palaceRoof} from './palaceRoof.js'
import {frame,lerp,mix} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'
import {groups,fields,series,slots,crests} from './precinct.json'
const {sin,cos,sqrt,hypot,min,max,PI,abs}=Math
const half=PI/2
const blue=shade(0xa9b2bf),grey=shade(0x9ca5b2),cream=shade(0xe3d8be),lime=shade(0xefe6d2)
const light=shade(0xfff4df),stone=shade(0xcfbfa6),shadow=shade(0x927f6a),dark=shade(0x645849)
const metal=shade(0x444944),graphite=shade(0x353633),zinc=shade(0x585654)
const wood=shade(0x355158),rail=shade(0x454844),seal=shade(0xb6925f)
const glass=shade(0x414348)
const terracotta=shade(0xb56041),cap=shade(0xc9734b)
const tint=(c,l)=>c.map(v=>v*l)
const list=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const face=frame([-665.85,-139.7],[-672.4,-226.95])
const crosswall=41.91
function coordinates(x,z){
  x-=face.a[0];z-=face.a[1]
  return [x*face.dx+z*face.dz,z*face.dx-x*face.dz]
}
function plane(i){
  const [l,r,a,b]=fields[i]
  return (u,y,d=0)=>face(u,y,mix(a,b,(u-l)/(r-l))+d)
}
const depth=(i,u)=>mix(fields[i][2],fields[i][3],(u-fields[i][0])/(fields[i][1]-fields[i][0]))
const project=(u,y,d=0)=>face(u,y,.301-.0241*(u-42)+d)
const centres=[37.791,42.013,46.175]
const porticos=centres.map((x,i)=>[x,[1.508,1.474,1.482][i]])
export function palaceBlocked(x,z){
  if(x< -675||x> -663||z< -228.7||z> -137.9)return false
  const [u,d]=coordinates(x,z)
  if(u<.186||u>87.318||d< -1.964)return false
  if(u>34.595&&u<49.33){
    if(d<depth(2,u)+.274)return true
    if(d<.657-.0241*(u-42)&&!porticos.some(([c,r])=>abs(u-c)<r-.288))return true
  }
  const i=fields.findIndex(([l,r])=>u>=l&&u<r)
  return i!==-1&&d<depth(i,u)+.236
}
export function inPortico(x,z){
  if(x< -674||x> -664||z< -190||z> -172)return false
  const [u,d]=coordinates(x,z)
  // Include the overhang above the paving, but only up to the recessed
  // doors, never into the building behind them.
  return u>34.6&&u<49.33&&d>depth(2,u)+.274&&d<1.488&&!palaceBlocked(x,z)
}
export function palaceFront(u,y,d=0){return project(u,y,d)}

function opening(K,f,x,y,w,h,photo,arch=0,large=false,lower=false){
  const {B,img,beam,rod}=K
  const l=x-w/2,r=x+w/2,lo=y-h/2,hi=y+h/2
  const jamb=large?.115:.083
  // A narrow change of plane across the glass reflects the difference
  // between the setback of the timber and the stone frame.
  const crown=t=>hi-arch*(2*t-1)**2
  const pos=(u,v,d=-.158)=>f(mix(l,r,u),mix(lo,crown(u),v),d)
  img(photo,8,6,(a,b)=>pos(a,b),.874)
  const bottom=lower?-.127:-.118
  for(const u of [0,1]){
    const j=u?1:-1,p=u?r:l
    B.face('stone',pos(u,0,-.179),pos(u,0,0),pos(u,1,0),pos(u,1,-.179),u?stone:tint(stone,.682))
    beam(f,p+.035*j,.097,lo,hi-arch,-.033,.077,cream)
    beam(f,p+.09*j,.035,lo-.013,hi-arch+.026,-.016,.102,lime)
    beam(f,p-.022*j,.043,lo,hi-arch,-.17,-.106,lime)
  }
  beam(f,x,w+.172,lo-.059,lo,-.178,.022,tint(stone,.713))
  const along=(a,b,d1,d2,c)=>{
    const n=arch?12:1
    for(let i=0;i<n;i++){
      const p=(j,t,d)=>f(mix(l-.062,r+.062,j/n),crown(j/n)+t,d)
      B.face('stone',p(i,a,d2),p(i+1,a,d2),p(i+1,b,d2),p(i,b,d2),c)
      B.face('stone',p(i,a,d2),p(i,a,d1),p(i+1,a,d1),p(i+1,a,d2),tint(c,.643))
      B.face('stone',p(i,b,d1),p(i,b,d2),p(i+1,b,d2),p(i+1,b,d1),c)
    }
  }
  along(-.019,jamb,-.173,.079,lime)
  along(jamb,jamb+.027,.042,.092,cream)
  const trans=hi-arch-.377*(h-arch)
  for(const s of [0,1]){
    const first=s===0?lo:trans,last=s===0?trans:hi-arch
    const pieces=s?2:h>3.2?5:3
    for(let i=1;i<pieces;i++){
      const p=mix(first,last,i/pieces)
      beam(f,x,w,.0+p-.009,p+.009,-.162,-.133,cream)
    }
    for(const k of [-1,1])beam(f,x+k*w*.248,.019,first,last+.026,-.16,-.132,cream)
  }
  beam(f,x,.071,lo,hi,-.157,bottom,lime)
  beam(f,x,w,trans-.033,trans+.033,-.153,-.104,lime)
  beam(f,x,w+.309,lo-.092,lo+.004,-.117,.144,cream)
  beam(f,x,w+.396,lo-.038,lo+.012,.099,.192,lime)
  const ty=lo-.117
  beam(f,x,w+.27,ty-.031,ty+.044,-.036,.126,tint(cream,.85))
  return {lo,hi}
}

function hood(K,f,x,y,w,round,small=false){
  const {B,beam,rod}=K
  const arm=w*.561
  const rise=small?.29:round?.543:.461
  // The three rounded types are shallow circular segments.
  const R=(arm*arm+rise*rise)/(2*rise)
  function pos(u,z,d){
    const t=(2*u-1)*arm
    return f(x+t,y+z+(round?sqrt(R*R-t*t)-R+rise:(1-abs(t)/arm)*rise),d)
  }
  const n=round?18:2
  B.grid('stone',n,1,(u,v)=>lerp(f(x+(2*u-1)*arm,y,.104),pos(u,.119,.104),v),null,tint(stone,.793))
  const courses=[[.0,.119],[.069,.204],[.099,.218],[.164,.268],[.179,.288],[.212,.293],[.213,.023]]
  for(let j=1;j<courses.length;j++){
    const [a,d]=courses[j-1],[b,t]=courses[j]
    B.grid('stone',n,1,(u,v)=>pos(u,mix(a,b,v),mix(d,t,v)),null,[light,stone,lime,cream,stone,lime,lime][j])
  }
  beam(f,x,w+.287,y-.104,y-.052,-.002,.208,tint(stone,.876))
  beam(f,x,w+.321,y-.051,y+.044,-.01,.261,lime)
  for(const s of [-1,1]){
    const p=x+s*w*.399
    beam(f,p,.163,y-.277,y-.074,.031,.135,cream)
    beam(f,p,.214,y-.197,y-.102,.036,.186,stone)
    rod([[p-.048,y-.233,.153],[p,y-.293,.158],[p+.048,y-.233,.153]].map(p=>f(...p)),.026,cream,7)
  }
}

function ribbon(K,f,a,b,y,amount=1,project=.0){
  const {B}=K
  const path=[[-.173,.029],[-.154,.147],[-.106,.151],[-.088,.192],
    [-.049,.214],[-.022,.295],[.041,.299],[.064,.246],[.087,.252],
    [.134,.278],[.142,.322],[.194,.327],[.216,.017]]
  const colours=[shadow,stone,cream,stone,stone,lime,stone,lime,stone,lime,cream,lime]
  const n=max(1,Math.ceil((b-a)/3.17))
  for(let j=1;j<path.length;j++){
    B.grid('stone',n,1,(u,v,i,k)=>{
      const [h,d]=path[j-1+k]
      return f(mix(a,b,u),y+h*amount,project+d*amount)
    },null,colours[j-1])
  }
}


function facade(K,i){
  const {B,beam,img,panel,rod}=K
  const [l,r]=fields[i],f=plane(i),middle=i===2,end=i===0||i===4
  const axes=groups[i]
  const stop=end?35.089:middle?34.11:34.377
  const band=end?25.563:24.296
  const fill=end||middle?cream:blue
  // Backing reaches below the measured high side of the sloping street.
  // The risalits have joints cut across the stone. Mask them at the
  // actual windows instead of carrying continuous stripes over the glass.
  B.panel('stone',f,l,r,16.17,stop,-.267,tint(fill,.617),null,14,9)
  function infill(a,b,y,t){
    if(t-y<.001||b-a<.001)return
    const lo=max(y,16.17),hi=min(stop,t)
    if(hi-lo<.001)return
    if(!end&&!middle){
      B.panel('stone',f,a,b,lo,hi,0,fill,null,max(1,Math.ceil((b-a)*.8)),max(1,Math.ceil(hi-lo)))
      return
    }
    const section=(base,step,top,edge)=>{
      for(let h=base;h<top-.001;h+=step){
        const y=max(h,lo),v=min(top,h+step,hi)
        if(v-y<.002)continue
        const c=end&&h<band-.21?(Math.round((h-base)/step)%2===0?grey:cream):fill
        const k=.012*(1+sin(h*5.271))
        const m=edge?.015:.004
        B.panel('stone',f,a,b,y,v,-.013,edge?shadow:c)
        if(v-y<m+.003)continue
        B.prism('stone',f,a,b,y+m,v-.002,-.009,.032+k,tint(c,.961+.034*sin(h*32.8)))
      }
    }
    section(16.17,.398,band-.077,false)
    section(band-.077,.3945,stop,true)
  }
  let count=0
  for(let j=0;j<axes.length;j++){
    const x=axes[j],a=j?(x+axes[j-1])*.5:l,b=j+1<axes.length?(x+axes[j+1])*.5:r
    let y=16.17
    for(let n=0;n<=2;n++){
      const photo=slots[i][n][j]
      if(!photo){
        if(middle){
          y=band
          continue
        }
        const radius=1.249,ht=22.497
        infill(a,x-radius,y,band);infill(x+radius,b,y,band)
        infill(x-radius,x+radius,ht+radius,band)
        drawNorthDoor(K,f,x,ht,radius)
        y=band
        continue
      }
      const [mid,h,w]=series[i][n]
      const lo=mid-h*.5,hi=mid+h*.5
      infill(a,b,y,lo)
      infill(a,x-w/2,lo,hi)
      infill(x+w/2,b,lo,hi)
      const arch=(end&&n===0)?.111:middle&&n===1?.149:0
      opening(K,f,x,mid,w,h,photo,arch,middle,n===0)
      if(arch){
        B.grid('stone',8,1,(u,v)=>f(x+w*(u-.5),hi+.051-v*(.056+arch*(u*2-1)**2),.003),null,cream)
      }
      if(n===1&&(middle||end)){
        hood(K,f,x,middle?29.157:29.752,middle?1.932:1.807,end||j===2)
        if(end){
          beam(f,x,1.402,lo-.659,lo-.106,.034,.085,stone)
          beam(f,x,1.202,lo-.597,lo-.128,.071,.122,cream)
        }
      }
      if(n===1&&!middle&&!end){
        const h0=28.862
        panel('wingTop',f,x-.862,x+.862,h0-.496,h0+.152,.019,1.061)
        beam(f,x,1.537,hi+.086,hi+.249,.005,.076,cream)
        B.ring('stone',f,x,h0-.259,.087,.156,.024,18,stone)
        B.ring('stone',f,x,h0-.259,.102,.116,.016,14,lime)
        ribbon(K,f,x-.979,x+.979,h0+.06,.639)
        beam(f,x,1.447,lo-.802,lo-.082,.002,.083,stone)
        panel('wingPad',f,x-.659,x+.659,lo-.733,lo-.114,.087,1.067)
        for(const k of [-1,1]){
          beam(f,x+k*.622,.083,lo-.795,lo-.096,.062,.142,cream)
          beam(f,x+k*.622,.172,lo-.824,lo-.772,.031,.171,lime)
        }
      }
      if(n===2&&!middle){
        beam(f,x,1.514,hi-.031,hi+.602,.007,.054,cream)
        beam(f,x,1.352,hi+.115,hi+.579,.047,.078,tint(cream,.966))
        if(!end){
          beam(f,x,1.519,lo-.84,lo-.079,.004,.071,cream)
          beam(f,x,1.311,lo-.773,lo-.119,.052,.082,stone)
          beam(f,x,1.238,lo-.742,lo-.162,.077,.094,cream)
          for(const s of [-1,1])beam(f,x+s*.654,.156,lo-.887,lo-.746,.013,.101,cream)
        }
      }
      if(n===0&&!end){
        beam(f,x,1.521,hi+.063,band-.211,.009,.044,cream)
        // The side jambs are narrow independent strips.
        for(const k of [-1,1])beam(f,x+k*(w*.5+.121),.196,hi-h-.136,hi+.163,.011,.057,cream)
        beam(f,x,1.398,band-1.165,band-.351,.043,.078,stone)
        beam(f,x,1.279,band-1.112,band-.414,.069,.091,cream)
      }
      y=hi;count++
    }
    infill(a,b,y,stop)
  }
  ribbon(K,f,l,r,band-.058,.899,middle||end?.031:0)
  if(!end&&!middle){
    ribbon(K,f,l,r,29.088,.37)
    beam(f,(l+r)*.5,r-l,33.739,34.292,.002,.068,cream)
  }
  if(end){
    ribbon(K,f,l,r,30.821,.443,.015)
    ribbon(K,f,l,r,34.522,.684,.035)
  }
  ribbon(K,f,l,r,stop-.122,middle?.932:1.187,.062)
  const d0=end?-.012:middle?.01:-.017
  beam(f,(l+r)*.5,r-l,16.194,19.109,-.121,d0,tint(blue,.647))
  // Fold the end plaster back into the municipal corner.
  for(const u of [l,r]){
    const side=u===l?-1:1
    const z=u===l?(i?depth(i-1,u):0):(i<4?depth(i+1,u):0)
    const p=(u===l&&!i)?0:(u===r&&i===4)?face.w:u
    if(abs(depth(i,u)-z)>.0002&&side===1||p!==u){
      B.face('stone',f(u,16.211),face(p,16.211,z),face(p,stop,z),f(u,stop),stone)
    }
  }
  return count
}
function drawNorthDoor(K,f,x,ht,r){
  const {B,beam,rod}=K
  const at=(u,h,d)=>f(x+u,h,d)
  beam(f,x,r*2,19.491,ht,-.273,-.219,graphite)
  for(const s of [-1,1]){
    beam(f,x+r*s,.155,19.491,ht,-.25,.137,stone)
    beam(f,x+s*r*.503,r*.95,19.68,ht-.16,-.197,-.16,tint(wood,.694))
    for(const v of [.48,1.54]){
      beam(f,x+s*r*.503,r*.765,ht-v-.377,ht-v+.319,-.158,-.109,tint(wood,.668))
    }
  }
  B.grid('stone',24,1,(u,v)=>at(r*(2*u-1),ht+v*(r*sqrt(max(0,1-(2*u-1)**2))+.005),-.184),null,glass)
  for(let j=0;j<18;j++){
    const a=PI*j/18,b=a+PI*.0551
    const pos=(t,w,d)=>at(w*cos(t),ht+w*sin(t),d)
    const high=(t,d)=>at(r*cos(t),ht+r+.043,d)
    B.face('stone',pos(a,r,0),pos(b,r,0),high(b,0),high(a,0),cream)
    B.face('stone',pos(a,r,.111),pos(a,r+.202,.121),pos(b,r+.202,.121),pos(b,r,.111),j%2?lime:cream)
    B.face('stone',pos(a,r,.111),pos(a,r,-.19),pos(b,r,-.19),pos(b,r,.112),stone)
  }
  for(const v of [.15,.234])rod(list(27,t=>at((r+v)*cos(PI*t),ht+(r+v)*sin(PI*t),.142)),.024,cream)
}


function portico(K){
  const {B,beam,rod,img,panel}=K
  const f=project,g=plane(2)
  const left=34.887,right=49.043,base=17.321,top=24.314,spring=22.544,rise=.954
  // Back wall of the openings. Only the southern door can be seen
  // clearly in V149; keep uncertain recessed parts in shade.
  beam(g,41.885,14.613,16.197,top,-.26,-.108,tint(cream,.668))
  for(const [j,[x,r]] of porticos.entries()){
    const colour=j===0?wood:tint(wood,.668)
    const wide=j===2?1.646:2.035
    const end=j===2?21.74:22.032
    beam(g,x,wide,base,end,-.116,-.012,colour)
    for(const s of [-1,1]){
      const az=x+s*(wide*.5+.061)
      beam(g,az,.177,base,end,-.129,.047,stone)
      beam(g,az,.044,base,end,-.031,.101,cream)
      if(j!==2){
        const side=x+s*wide*.244
        beam(g,side,.884,base,end-.403,-.013,.018,colour)
        for(const h of [19.21,20.623]){
          beam(g,side,.763,h-.561,h+.554,.016,.046,tint(colour,.787))
          beam(g,side,.683,h-.504,h+.493,.044,.055,colour)
        }
      }
    }
    if(j===0)panel('coal',g,x-.851,x+.851,end-.632,end-.017,.036,.627)
    if(j===2){
      opening(K,g,x,20.896,1.302,1.871,'endG1',0,false,true)
      panel('endG1',g,x-.633,x+.633,19.962,21.821,.021,.586)
    }
    const arc=(t,b)=>g(x+wide*(t-.5),end+.248*sin(PI*t),b)
    B.grid('stone',19,1,(u,v)=>lerp(g(x+wide*(u-.5),end-.007,-.01),arc(u,-.01),v),null,graphite)
    for(const d of [.0,.069])rod(list(18,t=>arc(t,d)),.057,stone)
  }
  const strips=[[left,porticos[0][0]-porticos[0][1]]]
  for(let i=0;i<3;i++)strips.push([porticos[i][0]+porticos[i][1],
    i===2?right:porticos[i+1][0]-porticos[i+1][1]])
  function pier(l,r){
    const width=r-l
    const center=(l+r)*.5
    beam(f,center,width,base,spring,-1.699,-.019,grey)
    for(let i=0;i<7;i++){
      const h=spring-.074-i*.707
      beam(f,center,width+.041,h-.342,h-.005,-1.66,.065,cream)
      beam(f,center,width+.036,h-.331,h-.04,-1.69,.072,tint(cream,1.01))
      beam(f,center,width+.027,h-.369,h-.338,-1.656,.038,tint(shadow,.949))
    }
    beam(f,center,width+.113,spring-.128,spring-.026,-1.656,.129,lime)
    beam(f,center,width+.01,spring-.05,spring+.157,-1.65,.021,cream)
    beam(f,center,width+.078,base,19.101,-1.689,.094,tint(stone,.754))
    beam(f,center,width+.046,19.076,19.174,-1.688,.108,stone)
  }
  for(const [a,b]of strips)pier(a,b)
  for(const [x,r]of porticos){
    const crown=(t,k,d)=>f(x-cos(t)*(r+k),spring+(rise+k)*sin(t),d)
    // Intrados through the full projection. Each archivolt follows the
    // same elliptic springing rather than a decal beneath the balcony.
    for(let i=0;i<15;i++){
      const a=i*PI/15,b=a+PI/15,t=(i+.5)*PI/15
      const depth=.059+(i===7?.08:i%2?.013:.002)
      const c=i%2?cream:grey
      const cut=.455+.024*cos(7*t)
      B.face('stone',crown(a,0,depth),crown(b,0,depth),crown(b,0,-1.69),crown(a,0,-1.69),tint(c,.717))
      B.face('stone',crown(a,0,depth),crown(b,0,depth),crown(b,cut,depth),crown(a,cut,depth),c)
      B.face('stone',crown(a,0,depth),crown(a,cut,depth),crown(a,cut,-.049),crown(a,0,-.049),stone)
      B.face('stone',crown(b,0,depth),crown(b,cut,depth),crown(b,cut,-.049),crown(b,0,-.049),stone)
      const above=t=>f(x-cos(t)*r,top,-.021)
      B.face('stone',crown(a,0,-.021),crown(b,0,-.021),above(b),above(a),cream)
    }
    B.grid('stone',21,1,(u,v)=>lerp(crown(u*PI,0,-1.612),f(x-r*cos(u*PI),top,-1.612),v),null,tint(stone,.816))
  }
  for(const [l,r]of strips)beam(f,(l+r)/2,r-l,spring+.04,top,-1.673,-.026,cream)
  beam(f,41.965,14.522,23.927,24.231,-1.748,.088,cream)
  // V149 shows a small red number plate and two dark plaques. The
  // lettering is unresolved, so only their boundaries and colours remain.
  for(const [x,y,w,h,d] of [[35.756,21.546,.311,.171,0x884637],
    [40.14,21.578,.268,.19,0x393936],[40.139,20.375,.566,.584,0xbfc3bd],
    [44.27,20.775,1.07,.376,0x625347]]){
    beam(f,x,w,y-h/2,y+h/2,.049,.108,shade(d))
  }
  beam(f,41.975,14.632,24.145,24.344,-1.739,.237,stone)
  ribbon(K,f,left-.212,right+.139,24.236,1.088,.049)
  beam(f,41.932,14.721,24.342,24.427,-1.779,.326,lime)
  balustrade(K,f)
}

function balustrade(K,f){
  const {B,beam,rod}=K
  const uprights=[35.46,39.891,44.109,48.675]
  for(const x of uprights){
    const block=(w,y,h,c)=>beam(f,x,w,y,y+h,-w*.5,w*.5,c)
    block(.781,24.411,.099,cream)
    block(.697,24.508,.119,stone)
    block(.666,24.626,.633,cream)
    beam(f,x,.537,24.66,25.199,.332,.342,tint(stone,.945))
    beam(f,x,.459,24.698,25.165,.338,.362,cream)
    block(.724,25.229,.113,stone)
    block(.829,25.339,.078,lime)
  }
  const span=(k,l,r)=>{
    const dx=r-l,n=Math.round(dx/.232)
    const railAt=(u,y,z=0)=>k(u,y,z)
    for(const y of [24.452,24.607,25.011,25.261]){
      rod([railAt(l,y),railAt(r,y)],y>25.2?.031:.014,rail,7)
    }
    for(let j=0;j<n;j++){
      const u=l+(j+.5)*dx/n
      rod([k(u,24.46),k(u,25.25)],.011,graphite,5)
      for(const s of [-1,1]){
        const curve=(x,y)=>k(u+x*s,y)
        rod([curve(0,24.618),curve(.051,24.679),curve(.089,24.811),curve(.077,24.919),
          curve(.019,25.023),curve(.048,25.139),curve(.087,25.162),curve(.104,25.107),curve(.066,25.086)],.011,rail,5)
      }
      B.ring('stone',k,u,25.139,.001,.086,.011,10,rail)
    }
  }
  for(let j=1;j<uprights.length;j++)span(f,uprights[j-1]+.303,uprights[j]-.303)
  for(const x of [uprights[0],uprights[3]])span((u,y,d=0)=>f(x+d,y,u),-1.601,-.307)
  // Two real flag holders, unoccupied in both registered views.
  for(const [x,y,z,t] of [[37.439,31.803,.834,37.691],[45.226,31.888,.537,45.168]]){
    const a=face(x,25.923,-1.063),b=face(t,y,z)
    rod([a,b],.027,zinc,8)
    rod([lerp(a,b,.985),b],.049,seal,9)
    const [u,,v]=lerp(a,b,.354)
    rod([face(x-.187,28.012,depth(2,x)),[u,28.014,v],face(x+.194,28.012,depth(2,x))],.024,graphite)
    rod([face(x-.149,25.89,-1.037),a,face(x+.159,25.899,-1.037)],.043,graphite)
  }
}


function urn(K,f,u,y,d,r=1){
  const {B,rod}=K
  const [x,,z]=f(u,y,d)
  const layers=[[0,.272],[.043,.277],[.071,.214],[.152,.166],[.216,.204],
    [.264,.319],[.427,.404],[.559,.398],[.688,.334],[.734,.258],[.763,.218],
    [.793,.286],[.866,.304],[.903,.229],[.956,.132],[1.037,.111],[1.08,.064],[1.113,0]]
  B.lathe('stone',x,y,z,layers.map(v=>v.map(p=>p*r)),16,cream)
  for(const s of [-1,1]){
    rod(list(14,t=>{
      const a=PI*1.4*(t-.251)
      return f(u+s*(.279+.143*cos(a))*r,y+(.558+.207*sin(a))*r,d)
    }),.038*r,stone,6)
  }
}
function relief(K,f,i){
  const {B,img,rod,beam}=K
  const shape=crests[i],sign=i===0?-1:1
  const x=i?46.038:37.575
  const h=i?39.224:39.315,w=i?1.686:1.981
  const height=i?2.239:2.341
  img('carving'+i,24,shape.length-1,(u,v,k,j)=>{
    const a=2*PI*u
    const [t,l,r]=shape[j]
    const s=mix(l,r,.5-.5*cos(a))
    return f(x+w*s,h-t*height,.139+.346*sin(a)*(.462+.53*(r-l))+.037*sin(3*a+v))
  },.958,(u,v,i,j)=>[.5-.5*cos(2*PI*u),shape[j][0]])
  // Head and pleats follow the measured width of the profile on each
  // scan line. The face turns toward the centre on both sides.
  const sample=(t,v,z)=>{
    const j=shape.findIndex(a=>a[0]>=t)
    const [lo,l,r]=shape[max(j-1,0)],[hi,L,R]=shape[max(j,0)]
    const q=hi===lo?1:(t-lo)/(hi-lo)
    return f(x+w*mix(mix(l,L,q),mix(r,R,q),v),h-height*t,.139+z)
  }
  const [X,Y,Z]=sample(.088,.5,.013)
  B.lathe('stone',X,Y,Z,[[-.183,.124],[-.052,.173],[.091,.171],[.164,.09],[.182,.012]],16,stone)
  // V133 shows the wing tips and folds continuing around to the rear.
  for(let j=0;j<6;j++){
    const r=.335+.064*j
    rod(list(13,t=>sample(r+.186*t+.039*sin(t*PI*2),.17+.708*(i?t:1-t),
      .233+.072*sin(PI*t))),.033+.004*j,j%2?stone:cream,7)
  }
  const seat=x+sign*(i?.441:.204)
  beam(f,seat,1.135,36.878,37.025,-.412,.214,cream)
  beam(f,seat,.933,37.019,37.114,-.303,.103,stone)
}
function segment(K,f){
  const {B,rod,beam,panel}=K
  const a=crosswall,r=4.921,h=35.998,high=3.076
  const R=(high*high+r*r)/(2*high)
  const rise=x=>sqrt(max(0,R*R-(x-a)**2))-R+high
  const at=(u,t,d)=>f(a+2*r*(u-.5),h+rise(a+2*r*(u-.5))+t,d)
  const n=58
  B.grid('stone',n,1,(u,v)=>lerp(f(a+r*(u*2-1),h-.023,.074),at(u,.004,.074),v),null,cream)
  B.grid('stone',n,1,(u,v)=>lerp(f(a+r*(u*2-1),h-.124,-1.387),at(u,.018,-1.387),v),null,stone)
  for(const u of [a-1.29,a+1.282]){
    beam(f,u,.28,h+.131,h+rise(u)-.226,.071,.151,stone)
    beam(f,u,.388,h+.209,h+rise(u)-.301,.069,.186,lime)
    beam(f,u,.47,h+rise(u)-.438,h+rise(u)-.289,.132,.203,cream)
  }
  const layers=[[-.405,.072],[-.333,.117],[-.317,.172],[-.251,.218],[-.226,.186],
    [-.186,.227],[-.152,.34],[-.129,.357],[-.044,.411],[-.024,.387],[.022,.462],[.074,.47],[.091,-1.409]]
  for(let i=1;i<layers.length;i++){
    const [t,d]=layers[i-1],[h,z]=layers[i]
    B.grid('stone',n,1,(u,v)=>at(u,mix(t,h,v),mix(d,z,v)),null,
      i>9?terracotta:[stone,shadow,cream,stone,lime,cream,shadow,cream,light][i-1])
  }
  // The segmented red cap has a visible rib at every tiled return.
  for(let i=0;i<=n;i++)rod([at(i/n,.082,.467),at(i/n,.094,-1.408)],.031,cap,6)
  for(let i=0;i<=5;i++){
    const u=a-6.805+i*2.722
    beam(f,u,.283,35.22,35.852,.016,.161,cream)
    beam(f,u,.372,35.471,35.838,.157,.312,lime)
    beam(f,u,.438,35.792,35.932,.172,.371,cream)
    if(i===5)continue
    const c=u+1.361
    panel('lintel',f,c-1.08,c+1.08,34.247,35.547,.037,1.021)
    beam(f,c,2.044,34.327,35.402,.035,.067,stone)
    beam(f,c,1.948,34.386,35.348,.062,.081,lime)
  }
  ribbon(K,f,34.529,49.179,35.925,1.026,.103)
  for(const s of [-1,1]){
    const u=s<0?35.087:48.69
    const x=s<0?36.14:47.634
    beam(f,x,3.144,36.109,36.841,-1.441,.037,cream)
    beam(f,x,3.101,36.784,36.891,-1.424,.143,lime)
    beam(f,x,3.142,36.876,36.927,-1.441,.155,terracotta)
    urn(K,f,u,36.922,-.046,1.493)
    relief(K,f,s===1?1:0)
  }
}

function roundDormer(K,u,i){
  const {B,panel,rod}=K
  const f=plane(i)
  const z=.076,m=35.941
  const W=.635,H=.689
  const ellipse=(a,r,d)=>f(u+W*cos(a)*r,m+H*sin(a)*r,d+z)
  B.grid('photo',24,5,(t,v)=>ellipse(2*PI*t,.001+.998*v,.036),
    (t,v)=>K.uv('dormer',.5+.486*v*cos(t*2*PI),.5-.487*v*sin(t*2*PI)),.864)
  const layers=[[.788,.035],[.788,.131],[.843,.178],[.919,.146],[1.071,.15],
    [1.092,.197],[1.132,.205],[1.154,.142],[1.319,.056],[1.338,-.13]]
  for(let j=1;j<layers.length;j++){
    B.grid('stone',28,1,(t,v,k,l)=>ellipse(2*PI*t,...layers[j-1+l]),null,
      [stone,shadow,lime,cream,cream,light,stone,cream,grey,stone][j])
  }
  for(const dy of [-.171,.171])rod([f(u-.466,m+dy,.167),f(u+.466,m+dy,.167)],.016,metal,5)
  rod([f(u,m-.55,.167),f(u,m+.55,.167)],.023,cream,6)
  // A curved eyebrow and lead-cheeked return slope into the red tiles.
  const ridge=(u0,t,d)=>{
    const x=(u0*2-1)*1.346
    return f(u+x,m+.225+.806*(1.-x*x/1.82)+t,d)
  }
  B.grid('stone',22,1,(t,v)=>lerp(f(u+(t*2-1)*1.344,m-.292,.031),
    ridge(t,-.093,.077),v),null,cream)
  const eaves=[[-.111,.147],[-.048,.253],[-.018,.297],[.082,.307],[.112,.336],
    [.121,.336],[.135,-2.441]]
  for(let j=1;j<eaves.length;j++){
    B.grid('stone',22,1,(t,v,k,l)=>ridge(t,...eaves[j-1+l]),null,j>4?terracotta:j%2?stone:lime)
  }
  for(const s of [-1,1])B.face('stone',f(u+s*1.32,35.441,-.163),
   ridge(s>0?1:0,.038,.137),ridge(s>0?1:0,.131,-2.414),
   f(u+s*1.32,35.317,-2.487),stone)
  for(let k=0;k<=14;k++)rod([ridge(k/14,.138,.329),ridge(k/14,.141,-2.44)],.029,cap,6)
}

function attic(K){
  const {B,beam,rod}=K
  for(let i=0;i<5;i++){
    const [l,r]=fields[i],x=(l+r)/2,f=plane(i),end=i===0||i===4
    const h=end?35.063:i===2?34.102:34.355
    const m=end?(i?37.47:37.298):i===2?36.008:35.754
    beam(f,x,r-l,h-.054,m,-1.349,.011,i===2?cream:stone)
    if(i===2){
      segment(K,f)
      continue
    }
    const slots=end?groups[i]:groups[i].filter((v,k)=>k!==1&&k!==6)
    const k=end?(i?36.302:36.033):35.026
    beam(f,x,r-l-.09,h+.063,k-.136,-.147,.042,cream)
    let prev=l
    for(const s of slots){
      const w=end?.493:.541
      beam(f,(s-w+prev)*.5,s-w-prev,k-.146,k+.083,.016,.107,lime)
      beam(f,s,w*2,k-.101,k+.083,.012,.04,graphite)
      prev=s+w
    }
    beam(f,(r+prev)/2,r-prev,k-.146,k+.083,.016,.111,lime)
    beam(f,x,r-l-.019,k+.056,m-.118,-.269,.137,cream)
    beam(f,x,r-l+.057,m-.124,m+.014,-1.331,.188,lime)
    if(!end){
      for(const u of i===1?[16.835,30.813]:[52.927,67.424])roundDormer(K,u,i)
    }else{
      for(const u of (i?[71.381,85.897]:[1.073,12.566]))urn(K,f,u,m,-.439,1.074)
    }
  }
  // Continuous returns between the raised centre and lower wings.
  for(const s of [-1,1]){
    const f=plane(s<0?1:3),start=s<0?34.734:49.043
    const q=(t,h,d)=>f(start+s*1.524*t,34.322+1.587*(1-t)**3.2+h,d)
    for(const [h,d] of [[0,.447],[.053,.409],[.131,.342]]){
      rod(list(17,t=>q(t,h,d)),.069,cream,8)
    }
    B.grid('stone',19,1,(u,v)=>lerp(q(u,.146,.302),q(u,.151,-1.433),v),null,terracotta)
  }
  for(const [x,i,s] of [[13.184,1,1],[32.172,1,1],[51.662,3,1],[70.889,3,-1]]){
    const f=plane(i)
    const gutter=(u,y,d=.227)=>f(x+s*u,y,d)
    const route=[[0,18.6,.254],[0,32.583,.254],[-.056,32.997,.258],
      [-.759,33.669,.273],[-.843,34.069,.322],[-.839,34.311,.393]]
    rod(route.map(v=>gutter(...v)),.073,zinc,10)
    for(let j=0;j<6;j++){
      const y=20.617+2.377*j
      const [X,,Z]=gutter(0,y,.254)
      B.lathe('stone',X,y,Z,[[-.042,.081],[.02,.091],[.042,.079]],10,metal)
    }
  }
}

export function liechtenstein(K){
  const openings=groups.map((w,i)=>facade(K,i))
  portico(K)
  attic(K)
  const roof=palaceRoof(K,face)
  return {openings,roof,axes:groups.map(q=>q.length),arcades:porticos.length}
}
