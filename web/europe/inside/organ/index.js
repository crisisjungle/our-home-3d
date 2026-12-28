// South organ facing the ambulatory. One unit on the reference chart
// is a cm on the plane z = 11.70. Project back along the 2018 rays to
// give every carving and every pipe its own depth. No billboards.
import charts from './reliefs.json'
import chisels from './reliefs.bin'
import {line} from '../stone.js'
import {crest} from './crest.js'

const origin=112,eye=[.127487,1.463732,25.2765],leafMat='antoni'
const brown=0x33211d,gilt=0x926639,ash=0x938477
const tau=Math.PI*2
function point(a,b,z){
  const t=(eye[2]-z)/(eye[2]-11.70)
  const x=a*.01-4.5,h=b*.01,d=1+.000033394*x-.00335319*h
  const u=(.985421*x+.000544475*h-.000319)/d
  const y=(.000006667*x+.971487*h+.036605)/d
  return [origin+eye[0]+(u-eye[0])*t,eye[1]+(y-eye[1])*t,z]
}
function uv(a,b){
  return [(16+1.68*a)/2048,(32+1.68*b)/4096]
}

function bench(k){
  function face(a,b,z,gain=1){
    return [...point(a,b,z),...uv(a,b),gain]
  }
  // Return edges perpendicular to the face. A deep relief is closed
  // down to the material behind it, including behind the scalloped caps.
  function returns(nx,ny,path,depth,mat,col){
    const side=(n,fn)=>{
      k.grid(leafMat,n,2,(u,v)=>{
        const [x,y,d]=fn(u),z=Math.min(d-.002,depth)*(1-v)+v*d
        const t=(eye[2]-11.7)/(eye[2]-z)
        const i=(x-112-eye[0])*t+eye[0],h=(y-eye[1])*t+eye[1]
        const m=.999873659-.000033907*i+.00345119*h
        const a=4.5+(1.014795*i-.0005676*h+.00034445)/m,b=(-.000005686*i+1.02922*h-.0376744)/m
        return [x,y,z,...uv(a*100,b*100),.59+.4*v]
      })
    }
    side(nx,u=>path(u,0));side(nx,u=>path(1-u,1))
    side(ny,v=>path(0,1-v));side(ny,v=>path(1,v))
  }
  function tile(l,r,b,t,d,back=0,mat='stone',col=ash,gain=1){
    const a=(u,v)=>face(l+u*(r-l),b+v*(t-b),d,gain)
    k.grid(leafMat,1,1,a)
    if(back)returns(1,1,a,back,mat,col)
  }
  function layer(l,r,b,t,d,back=10.47,gain=1){
    tile(l,r,b,t,d,back,'oak',brown,gain)
  }
  function band(l,r,b,t,z,dr,gain=1){
    const fn=(u,v)=>face(l+u*(r-l),b+v*(t-b),z+dr*Math.sqrt(Math.max(0,1-(u*2-1)**2)),gain)
    k.grid(leafMat,16,1,fn)
  }
  // The high passages of the plane sweep cross narrow high-contrast
  // shadows. Keep them inside the measured interval for that stone.
  let n=0
  for(const [l,b,r,t,m,M,w,h] of charts){
    const sample=(u,v)=>{
      const j=n+Math.round(v*h)*(w+1)+Math.round(u*w)
      return face(l+(r-l)*u,b+(t-b)*v,m+(M-m)*chisels[j]/255)
    }
    k.grid(leafMat,w,h,sample)
    if(b<1400)returns(w,h,sample,Math.min(m-.06,b<310?11.416:b<685?11.276:11.561),'stone',ash)
    n+=(w+1)*(h+1)
  }
  if(n!==chisels.length)throw Error('Bad relief atlas')
  return {face,tile,layer,band,returns}
}

function screen(k,{tile,band,face}){
  const stone=0xb7a795
  // The lower gate is further back. The two lateral grilles are narrow
  // openings between the order of the three reliefs and the 2018 cords.
  k.box('stone',112,.001,10.891,7.32,6.602,.631,0x746351)
  tile(81,821,0,218,11.322,11.114)
  tile(131,771,218,308,11.517,11.143)
  tile(359,543,0,221,11.36,11.245)
  for(const a of [0,1]){
    const s=a*2-1
    const part=(l,r,...arg)=>a?tile(902-r,902-l,...arg):tile(l,r,...arg)
    part(87,201,0,228,11.524,11.261)
    part(278,369,0,226,11.538,11.278)
    part(196,285,196,218,11.548,11.263)
    part(153,361,302,609,11.271,10.86)
    part(173,304,328,467,11.31,11.206)
    part(153,361,491,673,11.394,11.187)
    part(149,216,502,681,11.426,11.31)
    part(206,292,505,619,11.441,11.385)
    part(216,284,544,611,11.448,11.412,'stone',ash,.63)
    part(73,157,0,591,11.768,11.024)
    part(68,160,298,315,11.874,11.502)
    part(72,160,475,497,11.856,11.454)
    part(69,164,554,608,11.84,11.32)
    part(73,167,605,691,11.658,11.265)
    for(let j=0;j<6;j++){
      const x=(a?742:78)+j*13
      for(const [b,t]of [[3,293],[318,418]])band(x,x+11,b,t,11.792,-.013)
    }
    const u=112.015+s*2.102
    const z=12.24
    for(const i of [-1,1])k.lathe('gold',u+i*.795,z,[[.018,.102],[.046,.123],[.086,.08],[.101,.029],[1.033,.022],[1.072,.038],[1.105,.037],[1.122,.01]],9,gilt)
    k.rib('oak',line(22,v=>[u+1.59*(v-.5),1.068-.218*Math.sin(Math.PI*v),z]),.0191,0x440d17,7)
  }
  tile(152,750,310,483,11.234,11.063)
  tile(301,601,299,312,11.657,11.189)
  tile(296,606,483,492,11.825,11.065)
  tile(72,830,476,484,11.738,11.153)
  tile(164,738,291,296,11.728,11.329)
  for(const u of [174,305,597,728]){
    k.grid(leafMat,24,3,(a,b)=>{
      const t=-a*tau
      return face(u+(7+2.7*b)*Math.cos(t),396+(8+2.6*b)*Math.sin(t),11.649+.042*Math.sin(b*Math.PI))
    })
  }
  // A grille, two round lights and the narrow statuettes that carry
  // the balcony. The central reflection belongs to the measured pane.
  tile(356,546,487,673,11.255,10.994,'oak',brown,.58)
  for(let i=0;i<5;i++){
    const x=366+i*42.5
    tile(x-1.99,x+2,490,660,11.352,11.267,'oak',brown,.76)
  }
  for(const y of [528,568,609,648])tile(364,538,y-1,y+1.15,11.366,11.271,'oak',brown)
  tile(169,733,671,710,11.784,11.065)
  tile(180,721,706,849,11.58,11.029)
  for(const [l,r]of [[19,184],[718,883]]){
    tile(l,r,707,865,12.298,11.42)
    tile(l-14,r+12,720,747,12.463,11.45)
    tile(l-9,r+9,697,721,12.369,11.432)
    tile(l-14,r+13,858,876,12.47,11.28)
    tile(l-2,r+1,751,857,12.339,12.041)
    tile(l+2,r-2,678,699,12.22,11.429)
    tile(l+30,r-21,665,678,12.088,11.489)
  }
  tile(184,719,691,710,11.806,11.275)
  tile(256,647,716,845,11.822,11.46)
  tile(262,638,832,850,11.971,11.528)
  tile(267,635,707,735,11.983,11.416)
  tile(178,725,831,842,11.77,11.226)
  tile(187,719,702,715,11.721,11.332)
}

function pipes(k,{face,layer,band}){
  layer(65,835,828,1778,10.606,10.138,.694)
  layer(161,746,865,1531,10.674,10.484,.941)
  layer(127,773,871,903,11.207)
  layer(176,724,889,921,11.162)
  for(const [a,z] of [[91,11.467],[398,11.311],[700,11.535]])layer(a,a+112,838,913,z)
  // Five large pipes in the centre, five to either side and two
  // groups of nine small ones beneath each of two smaller arches.
  // Keep the conical foot behind the bar and the lip in front.
  function rank(l,r,b,mouth,top,count,pitch,d,cap){
    const w=(r-l)/count
    for(let i=0;i<count;i++){
      const u=l+w*(i+.5),w0=w*.486
      const s=Math.abs(i-(count-1)*.5)
      const lip=mouth+(count===5?1.164:1.406)*(count*.5-s)
      const y=top-s*pitch+((i%2===1)?-.24:1)*.057*pitch
      const arc=(a,v)=>Math.cos(a*Math.PI)
      for(const [lo,hi,k0,k1,g]of [[b,lip-2,.248,.924,.794],[lip-2,lip+1,.91,1,.695],[lip+1,y,1,1,1]]){
        k.grid(leafMat,10,1,(a,v)=>{
          const dx=-arc(a,v)*w0*(k0+(k1-k0)*v)
          return face(u+dx,lo+(hi-lo)*v,d+.01*w0*Math.sin(Math.PI*a)*(k0+(k1-k0)*v),g)
        })
      }
    }
    band(l-1,r+1,mouth-.81,mouth+1.21,d+.01*w+.018,.006,.63)
    if(cap){
      k.grid(leafMat,22,7,(u,v)=>{
        const g=Math.sin(Math.PI*u)
        const h=cap-13+8*g+7*Math.abs(Math.sin(u*3*Math.PI))
        return face(l+(r-l)*u,h+(cap+10+24*g**5-h)*v,d+.203+.027*g,.976)
      })
    }
  }
  rank(401,502,924,984,1434,5,24,11.021)
  for(const s of [0,1]){
    const a=s?646:180,x=s?539:294
    rank(a,a+75,926,985,1315+s*20,5,34,10.968,1160)
    rank(x,x+71,980,1029,1150-s*8,9,17.05,11.04)
    rank(x,x+71,1295,1360,1468-s*15,9,19,10.996,1395)
    const c=s?782:119
    layer(c-49,c+49,877,946,11.564)
    layer(c-41,c+41,939,958,11.583)
    layer(c-30,c+30,956,966,11.521)
    band(c-25,c+25,961,1515,11.126,.346)
    layer(c-31,c+31,1506,1534,11.625)
    const h=s?591:219
    k.grid(leafMat,16,5,(u,v)=>{
      const x=h+(u-.5)*82
      return face(x,(1424+35*Math.sin(Math.PI*u))*(1-v)+1481*v,11.16+.036*Math.sin(Math.PI*u))
    })
  }
  for(const [x,y,m]of [[168,1260,16],[272,1182,26],[383,1181,31],[521,1181,32],[628,1182,26],[735,1260,15]]){
    const l=x-m/2,r=x+m/2
    for(const [b,t]of [[922,y],[y+22,1443]]){
      layer(l,r,b,t,11.168)
      for(let i=0;i<6;i++){
        const w=m/6
        band(l+w*i,l+w*(i+1),b,t,11.171,.0095)
      }
      layer(l-2,r+2,b,b+19,11.319)
      layer(l-3,r+3,t-16,t+5,11.335)
    }
  }
  layer(260,641,1194,1252,11.269)
  for(const l of [245,507]){
    layer(l,l+148,1251,1296,11.242)
    layer(l+3,l+146,1198,1211,11.324)
    layer(l+5,l+143,925,982,11.293)
  }
  layer(397,504,1258,1284,11.35)
  k.grid(leafMat,36,14,(u,v)=>{
    const f=1-Math.abs(u*2-1)
    return face(395+113*u,1253+(25+89*(f**1.154)+28*Math.sin(3*Math.PI*u))*v,11.396+.113*f)
  })
  for(const [u,r,t,b] of [[329,42,1164,1176],[574,42,1164,1176],[329,42,1479,1495],[574,42,1479,1495],[450,55,1484,1501]]){
    k.grid(leafMat,28,4,(a,v)=>{
      const x=Math.sin((a-.5)*Math.PI)
      const y=t-r*(1-Math.sqrt(Math.max(0,1-x*x)))
      return face(u+x*r,y+(b-y)*v,11.235+.057*v)
    })
  }
  layer(148,756,1481,1577,11.4)
  for(const [b,t,z]of [[1527,1599,11.423],[1598,1611,11.624],[1610,1692,11.688],[1690,1708,11.752],[1708,1758,11.824],[1757,1771,11.942]]){
    const d=b>1698?23:68
    layer(d,900-d,b,t,z,10.34)
  }
}

// The segmental pediment divides around three visible faces of the
// octagonal lantern. Its two volutes do not run through the niches.
function pediment(k,{layer,face,returns}){
  const bronze=0x473429
  layer(36,864,1767,1778,11.98,10.03)
  layer(42,852,1777,1830,11.434,10.12)
  for(const side of [-1,1]){
    const end=side<0?303:605
    const outer=side<0?34:864
    const y0=side<0?1985:1980
    const rise=u=>y0-(side<0?142:126)*u*u**.426
    const path=(u,v)=>{
      const a=end+(outer-end)*u
      const h=rise(u)
      const b=1770+(h-1770)*v
      const r=h-b
      const z=r<23?11.865:r<52?11.721:r<92?11.596:r<105?11.764:11.429
      return face(a,b,z)
    }
    k.grid(leafMat,58,29,path)
    returns(58,29,path,10.28,'oak',bronze)
    const y=side<0?1956:1946
    const curl=(u,v)=>{
      const angle=-u*tau
      const rho=v*33
      return face(end+rho*Math.cos(angle),y+rho*Math.sin(angle),11.94+.061*Math.sin(.43*rho))
    }
    k.grid(leafMat,40,14,curl)
    for(const x of [side<0?350:551]){
      k.rib('iron',[[112+side*.64,18.613,11.38],[112+(x-450)*.013,18.98,11.22],[112+side*1.56,18.98,11.12]],.024,0x423a32)
    }
  }
  const x=112,z=9.6
  k.lathe('oak',x,z,[[17.68,1.513],[18.195,1.552],[20.702,1.485],[21.324,1.568],
    [21.471,1.364],[21.945,1.147],[22.849,.453],[22.94,.359]].map(([h,r])=>[h+.177*(h-17.5),r]),8,bronze,Math.PI/8,true)
  // Three faces take their own projected figure, jambs, head and
  // return. The rear semicircle belongs to the presbytery.
  for(const [l,r,D,E,y,Y]of [[309,408,10.391,11.391,2037,2104],
    [408,504,11.391,11.391,2104,2101],[504,601,11.391,10.391,2101,2028]]){
    const strip=(u,v)=>{
      const a=l+(r-l)*u
      const b=1814+((1-u)*y+u*Y-1814)*v
      const q=D+(E-D)*u
      const d=b>2036?.145:b>2015?.092:b<1896?.074:(u<.132||u>.876?.115:.065*Math.sin(Math.PI*u)**2)
      return face(a,b,q+d)
    }
    k.grid(leafMat,32,38,strip)
    returns(32,38,strip,9.601,'oak',bronze)
  }
  k.grid(leafMat,42,13,(u,v)=>{
    const a=u*2-1,w=126-72*Math.pow(v,1.9)
    const b=2057+90*v-49*a*a*(1-.58*v)
    return face(455+a*w,b,11.541-.47*v-.591*a*a)
  })
  crest(k)
}

// A different image on each side of the west leaf. When viewed from
// the nave, its reverse crosses the Resurrection just below the pilaster.
// The far reverse remains bare where no reliable view was found.
function shutters(k){
  const w=2.933,y=9.632,h=6.541
  for(const [j,a,b]of [[-1,.7546,0],[1,1.214,1]]){
    const tilt=j*a,co=Math.cos(tilt),si=Math.sin(tilt)
    const x=112+j*(3.39+co*w*.5),z=11.9699+j*si*w*.5
    const position=(u,d)=>[x+co*u-si*d,z+si*u+co*d]
    function section(u,d,y,w,h,t,col=brown,mat='oak'){
      const [X,Z]=position(u,d)
      k.box(mat,X,y,Z,w,h,t,col,tilt)
    }
    const offset=.058
    section(0,-offset,y,w,h,offset*2,0x171317)
    for(const e of [-1,1]){
      section(e*(w*.5-.046),-offset,y,.093,h,.141,0x241d1c)
      section(e*(w*.5-.109),.006,y+.05,.034,h-.1,.042,0x533c2a)
    }
    for(const t of [y,y+h-.093]){
      section(0,-offset,t,w,.093,.141,0x251a16)
      section(0,.002,t+(t===y?.093:-.032),w-.16,.03,.038,0x372518)
    }
    for(const s of [1,-1]){
      if(j===1&&s<0)continue
      const [X,Z]=position(0,s>0?.004:-.12)
      k.panel(leafMat,X,y+.098,Z,w-.198,h-.196,s>0?tilt:tilt+Math.PI,0xffffff,
        [446/2048,952/4096,1577/2048,1-((s>0?b:2)*1008+1005)/4096])
    }
    for(const t of [y+.202,y+h-.204]){
      const [X,Z]=position(-j*w*.495,-.1)
      k.lathe('iron',X,Z,[[t-.163,.047],[t-.148,.069],[t+.137,.069],[t+.158,.041]],10,0x40372f)
      k.rib('iron',[[X,t,Z],[112+j*3.342,t,11.426]],.043,0x272225)
    }
  }
}
import {modern} from './modern.js'
import {readingLights} from './lights.js'

export function southernOrgan(k){
  const chart=bench(k)
  screen(k,chart)
  pipes(k,chart)
  pediment(k,chart)
  readingLights(k)
  shutters(k)
  modern(k)
}
