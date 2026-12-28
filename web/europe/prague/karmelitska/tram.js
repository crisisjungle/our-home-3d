// ČKD Tatra T3SUCS 7156. A single, static October 2007 exposure.
// t increases towards the cab, d to the driver's right. Every dimension
// here is in metres. The body rides the chord between the two pivots.
import {TAU,mix,lerp} from '../vitus/mesh.js'
import {rgb,tint,uv} from './stone.js'
import alignment from './tram.json'

const M='tram',P='tramArt'
const {forward:[vx,vz],origin:[x0,h0,z0],grade,wheels,shoe}=alignment
const red=rgb(0x842023),cream=rgb(0xddd2b8),roof=rgb(0x887f74),rail=rgb(0x726e64)
const skirt=rgb(0xb7a88f),soot=rgb(0x1a1818),tyre=rgb(0x453f3b),black=rgb(0x262324)
const chrome=rgb(0xa2a19d),steel=rgb(0x393636),gold=rgb(0xc19243),glass=rgb(0x45474a)
const pair=[-1,1]
export const body=(t,h,d=0)=>[x0+t*vx-d*vz,h0+h+t*grade,z0+t*vz+d*vx]

// The actual end tapers within an outer rectangle. Keep a pedestrian
// setback along the flanks and around the two coupling heads and mirror.
export function tramBlocked(x,z){
  if(x< -549||x> -536.4||z< -134.8||z> -121.1)return false
  const dx=x-x0,dz=z-z0,t=dx*vx+dz*vz,d=dz*vx-dx*vz,a=Math.abs(t),w=Math.abs(d)
  return (a<=7.346&&w<=1.59) || (a<7.95&&w<.53) ||
    (t>5.95&&t<7.23&&d>1.23&&d<1.952)
}
const width=t=>1.25-.225*Math.max(0,Math.abs(t)-4.46)/1.718
const flank=sign=>(t,h,d=0)=>body(t,h,sign*(width(t)+d))
// The moulded ends return around a small radius ahead of the doors.
// V28 shows a single windscreen with a sloping, curved upper edge.
const curve=[[0,7],[.32,6.982],[.574,6.929],[.783,6.858],[.882,6.794],
  [.949,6.693],[.994,6.526],[1.016,6.386],[1.025,6.178]]
function nose(x){
  const w=Math.abs(x)
  for(let i=1;i<curve.length;i++)if(w<=curve[i][0]){
    const [a,l]=curve[i-1],[c,r]=curve[i]
    return mix(l,r,(w-a)/(c-a))
  }
  return 6.178
}
const cab=s=>(x,y,d=0)=>{
  const fade=Math.max(0,1-Math.pow(Math.abs(x)/1.025,4))
  const rake=Math.max(0,Math.min(1,(y-1.65)/1.06))*(s>0?.138:.066)*fade
  const side=Math.pow(Math.abs(x)/1.025,5)
  return body(s*(nose(x)+d*(1-side*.64)-rake),y,-s*(x+Math.sign(x)*d*side))
}
function photo(b,f,key,l,r,a,h,d=0,value=1,k=P,n=1){
  b.grid(k,n,1,(u,v)=>f(mix(l,r,u),mix(a,h,v),d),(u,v)=>uv(key,u,1-v),value)
}
function softPane(b,f,l,r,a,h,d,radius,color,key,n=3){
  const row=[[a,radius],[a+.29*radius,.29*radius],[a+radius,0],
    [h-radius,0],[h-.29*radius,.29*radius],[h,radius]]
  b.grid(key?P:M,n,5,(u,v,i,j)=>f(mix(l+row[j][1],r-row[j][1],u),row[j][0],d),
    key?(u,v,p,i,j)=>uv(key,u,1-(row[j][0]-a)/(h-a)):null,color)
}
function disc(b,f,x,y,d,r,c,k=M,key,n=14){
  const ring=i=>[Math.cos(TAU*i/n),Math.sin(TAU*i/n)]
  for(let i=0;i<n;i++){
    const q=[[0,0],ring(i),ring(i+1)]
    b.face(k,...q.map(([u,v])=>f(x+r*u,y+r*v,d)),null,c,
      key?q.map(([u,v])=>uv(key,.5+.5*u,.5-.5*v)):null)
  }
}
function bodywork(b){
  const stops=[-6.178,-4.46,4.46,6.178]
  const upper=[[2.656,1],[2.717,.994],[2.812,.971],[2.901,.916],
    [2.963,.826],[3.017,.695],[3.067,.491],[3.098,.224],[3.1,0]]
  for(const s of pair){
    const f=flank(s)
    for(const [lo,hi,c]of [[.657,1.59,red],[1.59,2.656,cream]]){
      b.grid(M,3,1,(u,v,i)=>f(stops[i],mix(lo,hi,v)),null,c)
    }
    for(const [l,r]of [[-6.178,-4.46],[-2.037,2.037],[4.46,6.178]]){
      b.grid(M,1,2,(u,v,i,j)=>f(mix(l,r,u),[.278,.342,.657][j],[-.059,-.023,0][j]),
        null,(u,v)=>tint(skirt,.68+.32*v))
      for(const t of [l,r])b.face(M,f(t,.657),f(t,.278,-.059),f(t,.278,-.197),f(t,.657,-.197),tyre)
    }
    if(s===1)b.prism(M,body,-6.184,6.184,.418,.659,-1.002,1.002,soot)
    if(s===1)b.prism(M,body,-1.969,1.969,.294,.419,-1.066,1.066,steel)
    for(const [l,r]of [[-6.178,-4.46],[-4.46,4.46],[4.46,6.178]]){
      b.grid(M,1,upper.length-1,(u,v,i,j)=>{
        const [h,w]=upper[j],t=mix(l,r,u)
        return body(t,h,s*width(t)*w)
      },null,(u,v,p,i,j)=>tint(Math.abs(l+r)<.001&&j>1?roof:cream,.89+.13*v))
    }
    const front=cab(s)
    // Return the roof section around the full width of each end.
    const sections=[...curve.slice(1).reverse().map(a=>-a[0]),...curve.map(a=>a[0])]
    const sheet=(lo,hi,d,c)=>b.grid(M,sections.length-1,1,(u,v,i)=>front(sections[i],mix(lo,hi,v),d),null,c)
    sheet(.79,1.55,0,red)
    sheet(1.55,1.65,0,cream)
    sheet(1.65,2.656,0,cream)
    sheet(.676,.799,.033,black)
    sheet(.271,.676,-.042,soot)
    // The skirt clears the coupler in a broad, open central notch.
    for(const k of pair){
      b.grid(M,7,2,(u,v,i,j)=>front(k*(i?curve[i+1][0]:.515),[.278,.342,.676][j],[-.032,-.014,0][j]),
        null,(u,v)=>tint(skirt,.71+.29*v))
    }
    for(const k of pair){
      b.grid(M,8,8,(u,v,i,j)=>{
        const [h,w]=upper[j]
        const x=k*curve[i][0]
        const q=front(x,2.656)
        const t=(q[0]-x0)*vx+(q[2]-z0)*vz
        const corner=Math.pow(Math.abs(x)/1.025,3)
        const rise=mix(.444*Math.sin(.5*Math.PI*Math.min(1,v*1.296)),h-2.656,corner)
        return body(mix(t,s*6.178,v*v*v*v),2.656+rise,-s*x*w)
      },null,cream)
    }
    if(s===1)windscreen(b,front)
    else rear(b,front)
    lights(b,front,s)
  }
}
function windscreen(b,f){
  softPane(b,f,-.993,.993,1.719,2.716,.016,.115,black,null,36)
  softPane(b,f,-.972,.972,1.749,2.684,.026,.107,tint(glass,.751),null,34)
  softPane(b,f,-.908,.883,1.753,2.649,.039,.079,.931,'frontGlass',26)
  photo(b,f,'sarka',-.246,.246,1.769,1.915,.055,1.03,P,6)
  for(const k of pair){
    const x=.352*k
    const at=(u,y)=>f(k*u,y,.056)
    for(const width of [-.018,.018]){
      b.line(M,f(x+width,1.722,.061),f(.629*k+width,2.111,.062),.007,4,steel)
    }
    b.line(M,at(.674,1.917),at(.576,2.378),.009,4,black)
    b.line(M,at(.597,2.189),at(.659,2.074),.01,4,black)
    disc(b,f,x,1.735,.065,.026,soot)
  }
  b.prism(M,(x,h,d)=>body(d,h,-x),-.269,.269,2.745,3.012,6.476,6.915,cream)
  softPane(b,f,-.291,.291,2.736,3.034,.109,.047,black,null,9)
  photo(b,f,'route20',-.262,.262,2.759,3.018,.113,1.03,'dial',8)
  b.panel(M,f,-.246,.246,1.549,1.658,.009,tint(cream,.774),null,4)
  b.panel(M,f,-.233,.233,1.553,1.647,.011,cream,null,4)
  photo(b,f,'motor7156',-.231,.231,1.042,1.219,.012,1,P,6)
  // Raised, outward-facing right rear-view mirror and blue route panel.
  b.rail(M,[body(6.436,2.966,.371),body(6.623,3.063,.467),body(6.665,3.095,1.048),body(6.587,2.729,1.514),
    body(6.603,2.54,1.519)],.018,5,steel)
  const mirror=(x,h,d=0)=>body(6.656+x*.25+d,h,1.519-x)
  b.prism(M,mirror,-.077,.077,2.173,2.604,-.065,.004,black)
  photo(b,mirror,'mirror20',-.068,.068,2.363,2.595,.009,1.04)
  b.panel(M,mirror,-.067,.067,2.196,2.585,-.067,glass)
  b.prism(M,f,.791,.893,1.863,2.082,.021,.127,soot)
  b.line(M,f(.854,1.66,.019),f(.854,1.994,.128),.011,5,steel)
}
function rear(b,f){
  // Same-series 7188 has one unbroken curved rear window, the single
  // overhead wiper and two high red markers. The photographic glass,
  // number and line panel here still come from 7156.
  softPane(b,f,-.981,.981,1.732,2.702,.019,.083,black,null,32)
  softPane(b,f,-.966,.966,1.75,2.684,.028,.073,.53,'rearGlass',32)
  b.panel(M,f,-.966,.966,2.116,2.131,.039,tint(skirt,.64),null,24)
  b.line(M,f(.075,2.781,.019),f(-.293,2.464,.046),.009,4,steel)
  b.line(M,f(-.296,2.275,.052),f(-.296,2.637,.051),.009,4,black)
  photo(b,f,'route20',-.213,.213,1.767,2.084,.043,.936,'dial',4)
  b.panel(M,f,-.279,.279,.808,1.539,.017,tint(red,.58),null,6)
  b.panel(M,f,-.267,.267,.827,1.529,.024,red,null,6)
  photo(b,f,'motor7156',-.211,.211,1.316,1.47,.032,1,P,5)
  for(const x of [-.534,.534]){
    disc(b,f,x,2.881,.019,.09,black)
    b.ring(M,f,x,2.881,.029,.08,.011,14,chrome)
    disc(b,f,x,2.881,.037,.071,rgb(0xa32926))
    b.panel(M,f,x-.081,x+.081,.889,.956,.019,soot,null,3)
  }
}
function lights(b,f,s){
  for(const k of pair){
    const x=k*.574,y=1.132
    if(s===1){
      disc(b,f,x,y,.027,.124,tint(red,.75))
      disc(b,f,x,y,.036,.111,black)
      b.ring(M,f,x,y,.043,.103,.01,14,chrome)
      disc(b,f,x,y,.052,.09,1.27,'dial','lamp')
    }
    const u=.899*k
    b.panel(M,f,u-.037,u+.037,.99,1.308,.018,tyre,null,4)
    for(const [h,c]of [[1.054,s===1?chrome:red],[1.227,s===1&&k===-1?rgb(0xff9d24):rgb(0x9b592a)]]){
      b.panel(M,f,u-.031,u+.031,h-.042,h+.041,.037,c,null,4)
    }
  }
  b.prism(M,body,Math.min(6.228*s,7.49*s),Math.max(6.228*s,7.49*s),.422,.509,-.053,.053,steel)
  const g=(x,h,d)=>body(s*d,h,-s*x)
  b.prism(M,g,-.117,.117,.408,.539,7.324,7.595,tyre)
  b.panel(M,g,-.086,.082,.433,.511,7.60,black)
  b.prism(M,g,-.106,.06,.543,.581,7.437,7.571,steel)
  b.prism(M,g,-.024,.008,.537,.612,7.488,7.537,tyre)
  for(const x of [-.087,.087])disc(b,g,x,.463,7.599,.015,chrome,M,null,6)
  b.prism(M,g,-.041,.041,.625,.799,6.964,7.043,black)
  b.line(M,g(0,.633,6.921),g(0,.539,7.101),.025,6,soot)
}

function sidePane(b,f,l,r){
  softPane(b,f,l,r,1.635,2.616,.008,.077,tyre,null,1)
  const key=l< -1.51?'sixthGlass':l<4.46?'secondGlass':'smokeGlass'
  softPane(b,f,l+.021,r-.021,1.656,2.598,.015,.056,key==='smokeGlass'?.91:.768,key,2)
  photo(b,f,'skylight',l+.024,r-.024,2.252,2.567,.024,.965)
  b.panel(M,f,l+.013,r-.013,2.231,2.259,.035,rail)
  b.panel(M,f,(l+r)/2-.012,(l+r)/2+.012,2.255,2.584,.036,steel)
}
function saloon(b){
  const left=flank(-1),right=flank(1)
  for(const g of [left,right]){
    b.panel(M,g,-4.457,4.457,2.644,2.681,.019,rail)
    b.panel(M,g,-4.457,4.457,2.682,2.709,.017,chrome)
    photo(b,g,'motor7156',g===left?3.851:3.402,g===left?3.402:3.851,1.327,1.491,.012)
    for(const x of [-4.45,4.45])b.panel(M,g,x-.011,x+.011,.67,2.654,.007,tint(rail,.77))
  }
  const runs=[-6.156,-4.46,-2.971,-1.484,0,1.484,2.971,4.46,6.145]
  for(let i=0;i<8;i++)sidePane(b,left,runs[i]+.048,runs[i+1]-.048)
  photo(b,left,'wrap7156',3.157,-.688,.753,1.545,.019,1.05)
  // Engine intake is below the middle of the continuous offside panes.
  b.panel(M,left,-2.193,-1.236,.934,1.274,.016,tint(red,.32))
  for(let j=0;j<9;j++)b.prism(M,left,-2.194,-1.235,.941+j*.037,.958+j*.037,.016,.039,tint(red,.83))
  for(const x of [-1.869,-1.558])b.prism(M,left,x-.018,x+.018,.936,1.268,.011,.042,red)
  for(const [l,r]of [[-4.384,-3.059],[-2.941,-1.582],[.033,1.362],[1.475,2.841],[2.946,4.282]]){
    sidePane(b,right,l,r)
  }
  // Three folding doors with four leaves each, including the narrower
  // centre door between bogies. All are closed at the observed instant.
  for(const [l,r]of [[-6.08,-4.522],[-1.404,-.121],[4.479,6.019]]){
    b.panel(M,right,l-.026,r+.026,.302,2.665,.021,black)
    for(let j=0;j<4;j++){
      const a=mix(l,r,j/4)+.009,h=mix(l,r,(j+1)/4)-.009
      b.prism(M,right,a,h,.321,2.628,.023,j%2?.037:.041,tint(cream,.884))
      for(const [lo,hi]of [[.609,1.465],[1.591,2.535]]){
        softPane(b,right,a+.032,h-.032,lo,hi,.047,.056,soot,null,1)
        softPane(b,right,a+.051,h-.051,lo+.026,hi-.026,.052,.041,.59,'smokeGlass',1)
      }
    }
    b.prism(M,right,l-.011,r+.011,.284,.329,.021,.086,rail)
    b.panel(M,right,l-.013,r+.013,2.636,2.67,.06,chrome)
  }
}
function runningGear(b){
  for(const [l,r]of wheels){
    const a=l.slice(),c=r.slice()
    a[1]+=.35
    c[1]+=.35
    b.line(M,a,c,.082,8,steel)
    for(const s of pair){
      const p=s<0?a:c
      const dx=s*(c[0]-a[0])/1.4905,dz=s*(c[2]-a[2])/1.4905
      const axis=(u,y,d)=>[p[0]+d*dx-u*dz,p[1]+y,p[2]+d*dz+u*dx]
      const path=[[-.071,.346],[-.036,.35],[.036,.35],[.062,.334],[.063,.287],
        [.039,.255],[.039,.138],[.081,.119],[.081,0]]
      b.grid(M,20,path.length-1,(u,v,i,j)=>{
        const [d,radius]=path[j]
        return axis(Math.cos(TAU*u)*radius,Math.sin(TAU*u)*radius,d)
      },null,(u,v,p,i,j)=>[rail,chrome,chrome,tyre,tyre,soot,tyre,steel,tyre][j])
    }
  }
  for(let j=0;j<4;j+=2){
    for(const k of [0,1]){
      const a=wheels[j][k],c=wheels[j+1][k]
      const p=(u,h)=>{const t=lerp(a,c,u);t[1]+=h;return t}
      b.line(M,p(.052,.377),p(.948,.377),.127,6,soot)
    }
  }
}
function pantograph(b){
  const [t,h]=shoe
  const insulator=rgb(0x654536)
  b.prism(M,body,t-1.02,t+1.02,3.155,3.231,-.679,.679,steel)
  b.prism(M,body,5.17,5.754,3.039,3.312,-.492,.492,tint(rail,.77))
  for(const s of pair){
    for(const d of pair){
      const u=t+d*.873
      b.line(M,body(u,3.036,s*.493),body(u,3.281,s*.493),.062,7,insulator)
    }
    b.line(M,body(t-1.07,3.254,s*.562),body(t+1.07,3.254,s*.562),.051,5,black)
  }
  for(const s of pair){
    const upper=mix(3.254,h,.524)
    const end=t+s*1.772
    const base=t+s*.887
    for(const a of pair){
      const p=body(end,upper,a*.527)
      b.line(M,body(base,3.254,a*.603),p,.025,6,gold)
      b.line(M,p,body(t+s*.084,h-.132,a*.398),.019,6,rail)
      b.line(M,body(base,3.254,a*.603),body(end,upper,-a*.527),.009,5,gold)
    }
    b.line(M,body(end,upper,-.561),body(end,upper,.561),.034,6,black)
    b.line(M,body(base,3.254,-.614),body(base,3.254,.614),.039,5,steel)
    const points=[[-.991,.216],[-.885,.112],[-.692,.027],[-.556,.011],[.556,.011],[.692,.027],[.885,.112],[.991,.216]]
    b.rail(M,points.map(([d,e])=>body(t+s*.066,h-e,d)),.015,5,steel)
    b.line(M,body(t+s*.072,h-.131,-.562),body(t+s*.072,h-.131,.562),.021,5,black)
    for(const d of pair)b.line(M,body(t+s*.066,h-.026,d*.552),body(t+s*.072,h-.131,d*.534),.019,5,chrome)
  }
  b.prism(M,body,t-.084,t+.084,h-.052,h-.006,-.546,.546,soot)
  // Roof vents follow the positions on the Tatra general arrangement.
  for(const t of [-5.053,-.832,4.935]){
    b.prism(M,body,t-.432,t+.432,3.032,3.143,-.423,.423,roof)
    for(let j=0;j<6;j++)b.prism(M,body,t-.378+j*.13,t-.33+j*.13,3.142,3.157,-.357,.357,rail)
  }
}
export function tram(b,query){
  bodywork(b)
  saloon(b)
  runningGear(b)
  pantograph(b)
  // Local, graded contact shadow. Road paint and the two grooves remain
  // visible through this layer, which never writes to the depth buffer.
  b.grid('tramShadow',38,12,(u,v)=>{
    const [x,,z]=body(mix(-7.936,7.936,u),0,mix(-1.521,1.521,v))
    return [x,query.walk(x,z)+.009,z]
  },null,0)
}
