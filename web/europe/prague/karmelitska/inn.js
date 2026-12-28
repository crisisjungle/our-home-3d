// U Zlatého lva, 261/10. The 2019 street frontage and the 2010
// return share the same tangent plane through the IPR 2023 sections.
// Depth is positive towards the street, distance uphill to the right.
import {mix,lerp} from '../vitus/mesh.js'
import {M,block,rgb,tint,recess,line,band,profile,shell,iron,metal,oak,clay} from './stone.js'
import crop from './inn.json'
import {tileWidth,tileHeight} from '../roofline/slopes.js'
const {cos,sin,PI,max,min,abs}=Math
const paint=rgb(0xb9b9b8),cornice=rgb(0xc7c7c5),side=rgb(0xb7b6b4),grey=rgb(0xaeaba8)
const tiles=rgb(0x874a37),post=rgb(0x2f2725),lamp=rgb(0xffdb84)
const n=8.809
const plane=u=>-.10060532-.04351051*u
const edge=-plane(n)
const front=c=>(u,y,d=0)=>c(u,y,plane(u)+d)
const flank=c=>(u,y,d=0)=>c(n+d,y,-u)
export function innMeasure(h){
  return {...h,rows:crop.rows,arches:[crop.arch],f:front(h.baseLine),height:29.734}
}
function image(b,f,l,r,lo,hi,d=0,tone=1){
  if(r-l<.0001||hi-lo<.0001)return
  const p=(u,v)=>[mix(l,r,u),mix(lo,hi,v)]
  b.grid('inn',1,1,(u,v)=>f(...p(u,v),d),(u,v)=>uv(...p(u,v)),tone)
}
function uv(u,y){
  const {scale,w,h}=crop
  return [(7.5+(max(0,min(n,u))+.025)*scale)/w,(7.5+(33.01-min(32.96,max(16.44,y)))*scale)/h]
}
function patch(b,name,g,l=1){
  const [a,c,w,h]=crop.patches[name]
  b.grid('inn',1,1,g,(u,v)=>[(a+w*u)/crop.w,(c+h*(1-v))/crop.h],l)
}
function bed(b,f,l,r,y,size=1,c=cornice){
  const steps=[[-.225,-.028],[-.196,.081],[-.117,.116],[-.111,.154],
    [-.069,.19],[-.031,.195],[-.009,.226],[.019,.214],[.031,-.039]]
  band(b,f,l,r,steps.map(([h,d])=>[y+size*h,d*size]),c)
}
function rail(b,f,x,w,lo){
  for(let i=0;i<13;i++){
    const u=x-w+2*w*i/12
    const [a,,c]=f(u,lo,.088)
    b.lathe(M,a,lo,c,[[0,.011],[.142,.011],[.162,.022],[.201,.003]],3,iron)
  }
  for(const y of [lo+.044,lo+.108])line(b,f,x-w,y,x+w,y,.088,.011,iron,5)
}
function light(b,f,x,lo,hi,a,j,ret=false){
  recess(b,f,x,a,lo,hi,.003,-.121,tint(side,.627))
  if(ret)patch(b,'side'+j,(u,v)=>f(x+(2*u-1)*a,mix(lo,hi,v),-.119),1.081)
  else image(b,f,x-a,x+a,lo,hi,-.119,.949)
  const c=j===1&&!ret?post:paint
  block(b,f,x,.037,lo,hi,-.114,-.081,c)
  if(j<2)block(b,f,x,a*2,hi-.492,hi-.465,-.112,-.079,c)
  for(const k of [-1,1])block(b,f,x+(a+.035)*k,.071,lo-.025,hi+.086,-.009,.037,side)
  block(b,f,x,a*2+.172,hi-.015,hi+.085,-.008,.04,side)
  block(b,f,x,a*2+.194,lo-.078,lo+.005,-.013,.123,grey)
  if(!j||ret&&j===1)rail(b,f,x,a,lo)
}
function upper(b,h){
  const {f,rows}=h
  for(const [j,[lo,hi,a,xs]] of rows.entries()){
    const l=j===2?.329:.047,r=j===2?n-.31:n
    const low=[18.707,23.295,27.191][j],top=[23.295,27.191,29.734][j]
    let start=l
    for(const x of xs){
      image(b,f,start,x-a,low,top)
      image(b,f,x-a,x+a,low,lo)
      image(b,f,x-a,x+a,hi,top)
      light(b,f,x,lo,hi,a,j)
      start=x+a
    }
    image(b,f,start,r,low,top)
  }
  const ax=rows[0][3]
  for(const [l,r]of [[ax[0]-.734,ax[0]+.734],[ax[1]-.77,ax[3]+.83]]){
    bed(b,f,l,r,22.811,1.064,grey)
    block(b,f,(l+r)*.5,r-l-.239,22.285,22.651,-.006,.076,side)
    b.face(M,f(l,22.816,.222),f(r,22.816,.222),f(r-.159,23.07,.011),f(l+.159,23.07,.011),metal)
  }
  for(const y of [19.523,20.519,24.489,26.947,27.137])bed(b,f,.018,n,y,y<26?.565:1.)
  bed(b,f,.266,n-.269,28.247,.813)
  bed(b,f,.262,n-.248,29.725,1.342)
  for(const a of [1,-1]){
    for(let j=0;j<6;j++){
      const w=j%2?.494:.314
      block(b,f,a>0?n-w*.5:w*.5,w,24.52+j*.379,24.889+j*.379,-.009,.064,paint)
    }
    for(const y of [27.344,27.84,28.896]){
      block(b,f,a>0?n-.421:.461,.321,y,y+.301,-.012,.069,paint)
    }
  }
  // The horizontal tile drip shows a reversed trough at each lap.
  for(let i=0;i<35;i++){
    const x=.04+(n-.06)*(i+.5)/35
    const p=(u,v)=>f(x+.127*cos(u*PI),27.236+.079*sin(u*PI)-v*.093,-.018+v*.337)
    b.grid(M,4,1,p,null,tint(tiles,.92+.081*cos(4*i)))
    b.grid(M,4,1,(u,v)=>f(x+.127*cos(u*PI),27.144+.079*sin(u*PI)-.026*v,.32),null,clay)
  }
  // Cast joint collars and angled branch at the gutter seen in both
  // 2019 views. Keep the vertical riser ahead of the climbing plant.
  const riser=[[.184,15.09,.213],[.187,16.183,.209],[.198,17.103,.154],[.192,19.3,.106],
    [.233,20.212,.114],[.264,21.864,.129],[.313,23.663,.181],[.313,24.04,.171],[.329,25.987,.152],
    [.355,26.357,.574],[.358,26.776,.737],[.358,27.092,.738]]
  b.rail(M,riser.map(v=>f(...v)),.062,9,metal)
  for(const [u,h,d]of riser.slice(1))line(b,f,u,h-.027,u,h+.027,d,.076,iron,9)
  const branch=[[.256,25.957,.168],[.115,26.022,.239],[.028,26.467,.67],
    [.016,26.745,.743],[.012,26.872,.744]]
  b.rail(M,branch.map(v=>f(...v)),.069,8,metal)
  for(const [u,h,d]of [branch[2],branch.at(-1),riser.at(-1)]){
    line(b,f,u,h-.02,u,h+.07,d,.097,iron,9)
  }
  for(const [u,h,d]of [branch.at(-1),riser.at(-1)]){
    const [x,,z]=f(u,h,d)
    b.lathe(M,x,h,z,[[-.274,.057],[-.214,.081],[-.168,.124],[.012,.139],[.032,.158],
      [.057,.135],[.078,.112],[.131,.023]],10,tint(metal,.573))
  }

}

function buttress(b,c,left){
  const f=front(c)
  // The eastern buttress is about 33 cm in from the party wall. Its
  // taper follows the two May views, including the little upper drip.
  const xs=left?[.354,1.049]:[7.678,n]
  const surfaces=left?[
    [14.69,.303,1.473,.798],[16.153,.328,1.413,.669],
    [17.022,.332,1.377,.574],[19.442,.345,1.209,.263],
    [20.212,.349,1.175,.187],[23.576,...xs,.036]]:[
    [14.69,xs[0]-.089,n+.284,.951],
    [16.153,xs[0]-.073,n+.223,.823],
    [19.442,xs[0]-.035,n+.147,.492],
    [24.021,...xs,.25]]
  for(let i=1;i<surfaces.length;i++){
    const point=(u,v,w)=>{
      const [lo,l,r,a]=surfaces[i-1],[hi,x,z,e]=surfaces[i]
      return f(mix(mix(l,r,u),mix(x,z,u),v),mix(lo,hi,v),mix(-.781,mix(a,e,v),w))
    }
    b.grid(M,1,1,(u,v)=>point(u,v,1),null,tint(paint,left?.897:.961))
    for(const j of [0,1])b.grid(M,1,1,(u,v)=>point(j,v,u),null,tint(paint,j===0?.879:.919))
  }
  const [x,z]=xs
  if(left){
    block(b,f,(x+z)/2,z-x+.059,23.546,23.617,-.058,.078,grey)
    block(b,f,(x+z)/2,z-x+.123,23.617,23.68,-.075,.121,side)
    b.face(M,f(x-.061,23.681,.121),f(z+.061,23.681,.121),
      f(z+.061,23.705,-.018),f(x-.061,23.705,-.018),metal)
    return
  }
  block(b,f,(x+z)/2,z-x+.095,23.93,24.087,-.181,.341,grey)
  block(b,f,(x+z)/2,z-x+.161,24.07,24.13,-.111,.401,side)
  for(const s of [x,z])b.face(M,f(s,24.128,.387),f(s,24.256,.005),f(s,24.108,.005),null,grey)
  b.face(M,f(x,24.128,.387),f(z,24.128,.387),f(z,24.256,.005),f(x,24.256,.005),metal)
}
function sideEntry(b,c){
  const f=flank(c)
  const x=2.868,r=1.392,s=17.683,t=19.054
  shell(b,f,edge,4.384,14.684,19.75,[[x,r,14.634,t]],side)
  const g=u=>[x+r*cos(u*PI),s+(t-s)*sin(u*PI)]
  b.grid(M,24,1,(u,v)=>{const [a,y]=g(u);return f(a,mix(y,t+.002,v))},null,side)
  b.grid(M,24,1,(u,v)=>f(...g(u),mix(-.73,.016,v)),null,tint(grey,.53))
  for(const m of [x-r,x+r])b.face(M,f(m,14.622),f(m,s),f(m,s,-.742),f(m,14.622,-.742),tint(grey,.517))
  b.grid(M,24,1,(u,v)=>f(x+(r+.069*v)*cos(u*PI),s+(t-s+.069*v)*sin(u*PI),.027),null,grey)
  block(b,f,x,.334,t-.016,t+.291,.002,.094,side)
  const windows=[[2.507,.435,20.569,22.187],[2.541,.419,24.503,26.108]]
  for(const [j,[u,a,lo,hi]]of windows.entries()){
    shell(b,f,edge,4.382,j?23.421:19.75,j?27.25:23.421,[[u,a,lo,hi]],side)
    light(b,f,u,lo,hi,a,j,true)
    if(!j){
      bed(b,f,u-.724,u+.725,22.901,1.227,grey)
      block(b,f,u,1.168,22.363,22.832,-.073,.088,grey)
    }
  }
  for(const y of [23.237,26.853,27.145])bed(b,f,edge,4.351,y,.901)
  for(let j=0;j<6;j++){
    const w=j%2?.494:.314
    block(b,f,edge+w/2,w,24.52+j*.379,24.889+j*.379,-.025,.066,paint)
  }
  b.rail(M,[[2.888,20.561],[3.109,20.437],[3.369,20.417],[3.517,20.524],[3.768,21.056],
    [3.981,23.894],[4.014,27.532]].map(([u,y])=>f(u,y,.079)),.012,5,iron)
  const sign=(a,r,d)=>f(2.559+r*cos(a*2*PI),18.587+r*sin(a*2*PI),d)
  b.grid(M,23,1,(u,v)=>sign(u,.002+.243*v,-.419),null,post)
  b.ring(M,f,2.559,18.587,-.399,.249,.037,24,lamp)
  line(b,f,2.559,18.469,2.559,18.75,-.389,.027,lamp)
  for(const j of [-1,1])b.rail(M,[[0,.099],[.071,.106],[.124,.021],[.129,-.029],[.08,-.055],[.03,.012]].map(([a,y])=>
    f(2.559+a*j,18.587+y,-.39)),.017,5,lamp)
}
export function innFront(b,h,query,plate){
  const {f,baseLine:c}=h
  upper(b,h)
  for(const l of [false,true])buttress(b,c,l)
  const [x,r,s,t]=crop.arch
  const y=u=>s+(t-s)*max(0,1-((u-x)/r)**2)**.639
  for(const [a,e]of [[.031,x-r],[x+r,n]]){
    image(b,f,a,e,16.442,18.714)
    block(b,f,(a+e)/2,e-a,14.841,16.447,-.802,.002,grey)
    block(b,f,(a+e)/2,e-a,16.393,18.703,-.803,-.13,tint(grey,.66))
    const u=a>.052?a:e
    b.face(M,f(u,15.039),f(u,s),f(u,s,-.87),f(u,15.039,-.87),grey)
    block(b,f,u+(u>x?.173:-.173),.355,s-.152,s+.054,-.144,.039,side)
  }
  const arc=u=>[x-r*cos(u*PI),s+(t-s)*sin(u*PI)**1.278]
  const cut=(u,v)=>{const [a,z]=arc(u);return [a,mix(z,18.707,v)]}
  b.grid('inn',34,1,(u,v)=>f(...cut(u,v)),(u,v)=>uv(...cut(u,v)),1.08)
  b.grid(M,34,1,(u,v)=>f(...arc(u),mix(-.886,.016,v)),null,tint(grey,.59))
  b.rail(M,Array.from({length:35},(_,k)=>f(...arc(k/34),.019)),.024,4,paint)
  block(b,f,x,.344,t-.018,19.037,-.033,.031,side)
  const grade=query.walk(...c.plan(x,-2.338))
  // The two outer corners of the menu board and adjacent opening are
  // behind the 2009 floor edge in both views. Return the west run to
  // this deeper wall. Keep the east join with the arcade of 262/9.
  const back=d=>-3.419-.932*max(0,min(1,(d-1.02)/1.391))
  const ceiling=(u,v)=>{
    const floor=mix(plane(u)-.854,back(u),v)
    const cross=17.683+1.371*Math.sqrt(max(0,1-((floor+2.868)/1.392)**2))
    const aisle=mix(y(u),max(y(u),grade+2.03+1.164*sin(v*PI)),min(1,6*v))
    return c(u,mix(aisle,cross,max(0,min(1,(u-6.932)/1.235))),floor)
  }
  b.grid(M,29,10,(u,v)=>ceiling(u*(n-.163),v),null,(u,v)=>tint(grey,.312-.138*v))
  for(const u of [0,n-.163]){
    b.grid(M,10,1,(v,t)=>{
      const [x,y,z]=ceiling(u,v)
      return [x,mix(y,20.287,t),z]
    },null,tint(grey,.226))
  }
  // Short spur into the return. The 2009 arcade pavement stops
  // about one metre before the back of the opening.
  b.grid('innFloor',4,4,(u,v)=>{
    const a=mix(1.02,n+.033,u),d=mix(-3.201,back(a)-.041,v)
    const [x,z]=c.plan(a,d)
    return [x,query.walk(x,z)+.022,z]
  },(u,v,[x,,z])=>[(x+566)/1.237,(z+131)/2.446],.321)
  for(const [a,e]of [[0,1.02],[1.02,2.411],[2.411,n]])b.face(M,
    c(a,14.711,back(a)),c(e,14.711,back(e)),c(e,20.213,back(e)),c(a,20.213,back(a)),tint(side,.28))
  const jamb=(u,y,d=0)=>c(u,y,-4.345+d)
  block(b,jamb,x,3.797,grade-.387,grade+2.841,-.061,.063,post)
  plate(b,jamb,'tenDoor',x,3.41,grade-.011,2.621,.072,.918)
  for(const u of [x-1.677,x+1.677]){
    block(b,jamb,u,.191,grade-.194,grade+2.667,.036,.241,oak)
    block(b,jamb,u,.258,grade+2.243,grade+2.366,.081,.276,post)
  }
  block(b,jamb,x,3.701,grade+2.534,grade+2.792,.047,.182,oak)
  const [a,,z]=c(x-.805,0,-3.993)
  b.post(M,a,z,.009,grade+2.454,grade+2.911,5,post)
  b.lathe(M,a,grade+2.379,z,[[.0,.028],[.015,.051],[.06,.069],[.098,.043],[.112,.005]],9,lamp)
  sideEntry(b,c)
}

function finial(b,f,x,y,r,h,d){
  const [a,,c]=f(x,y,d)
  b.lathe(M,a,y,c,[[-.06,0],[-.06,r],[.01,r],[.092,.74*r],[.921*h,.338*r],[h,.232*r],[h,.002]],
    6,cornice,PI/6)
}
// The two scrolls and the break in the pediment are visible from
// either end of the street. Close the masonry behind their outline.
function edgeSection(b,f,path,base,d,shade){
  for(let j=1;j<path.length;j++){
    const [a,ya]=path[j-1],[c,yc]=path[j]
    b.face(M,f(a,ya),f(c,yc),f(c,yc,d),f(a,ya,d),tint(grey,.73))
    if(abs(c-a)<.0001)continue
    for(const [depth,color]of [[0,shade],[d,grey]])
      b.face(M,f(a,base,depth),f(c,base,depth),f(c,yc,depth),f(a,ya,depth),color)
  }
  for(const [a,h]of [path[0],path.at(-1)])b.face(M,f(a,base),f(a,h),f(a,h,d),f(a,base,d),grey)
}
function spiral(b,f,x,y,s){
  const curve=Array.from({length:24},(_,i)=>{
    const t=i/23,r=.262-.224*t,ang=PI*(1.879+3.61*t)
    return f(x+s*r*cos(ang),y+.69*r*sin(ang),.013)
  })
  b.rail(M,curve,.019,4,grey)
}
function innGable(b,h){
  const {f}=h
  const l=.376,r=n-.379,m=4.404
  const path=[[l,30.48],[.699,30.48],[.749,30.255],[.945,30.15],[1.29,30.143],[1.41,30.079],
    [1.507,29.798],[1.578,30.047],[1.79,30.158],[1.89,30.297],[1.946,30.195]]
  for(let j=0;j<=13;j++){
    const a=mix(-1.918,-.016,j/13)
    path.push([2.276+.576*cos(a),30.605+.565*sin(a)])
  }
  path.push([2.87,30.935],[2.942,31.13],[4.391,31.219])
  const outline=[...path,...path.slice(0,-1).reverse().map(([x,y])=>[2*m-x,y+.01])]
  edgeSection(b,f,outline,29.715,-.577,paint)
  b.rail(M,outline.map(p=>f(...p,.026)),.049,4,side)
  for(const s of [-1,1]){
    const x=m+s*3.854
    bed(b,f,x-.221,x+.221,30.498,.634)
    finial(b,f,x,30.529,.142,.457,-.028)
    for(const [u,k]of [[1.102,1],[1.917,-1]])spiral(b,f,s<0?u:2*m-u,29.881,-s*k)
  }
  const split=[[2.568,31.406],[4.078,32.251],[4.086,31.872],[4.181,31.765],[4.297,31.76],
    [4.36,31.834],[4.464,31.834],[4.532,31.765],[4.651,31.777],[4.743,31.874],[4.744,32.292],[6.296,31.443]]
  edgeSection(b,f,split,31.084,-.695,cornice)
  bed(b,f,2.587,6.235,31.189,1.352)
  for(const [i,j]of [[0,1],[10,11]]){
    const p=[split[i],split[j]]
    profile(b,f,p,[[-.327,-.004],[-.269,.042],[-.181,.089],[-.152,.162],[-.047,.23],[.023,.238],[.046,-.095]],side)
    b.line(M,f(...p[0],.238),f(...p[1],.238),.034,6,metal)
  }
  finial(b,f,m,31.716,.158,crop.peak-31.716,.075)
  // Shallow blind roundel on the street side, open dark oculus on
  // the neighbouring side in V134. The winter image predates coating.
  const x=4.409,y=30.343
  b.grid(M,24,1,(u,v)=>f(x+cos(u*2*PI)*(.002+.133*v),y+sin(u*2*PI)*(.002+.133*v),.012),null,grey)
  b.ring(M,f,x,y,.013,.14,.026,23,side)
  b.grid(M,1,1,(u,v)=>f(mix(l,r,u),mix(27.15,29.733,v),-.597),null,grey)
  for(const s of [-1,1]){
    const x=s===1?n-.31:.329,y=s===1?n:.047
    block(b,f,x,.058,27.135,29.72,-.596,.009,side)
    b.face(M,f(x,27.11),f(y,27.11),f(y,27.341,-.636),f(x,27.341,-.636),side)
  }
}
function sideGable(b,c){
  const g=flank(c),f=(u,y,d=0)=>g(u,y,d-.312)
  const a=edge,border=4.91
  b.panel(M,f,a,border,27.029,29.751,-.568,grey)
  for(const x of [a,border])b.face(M,f(x,27.03),f(x,29.731),f(x,29.731,-.568),f(x,27.03,-.568),grey)
  shell(b,f,a,border,27.103,29.73,[[2.524,.359,28.296,29.145]],side)
  light(b,f,2.524,28.296,29.145,.359,2,true)
  for(let i=0;i<12;i++)block(b,f,2.524,.687,28.311+.067*i,28.332+.067*i,-.1,-.04,iron)
  bed(b,f,a-.133,border,28.252)
  bed(b,f,a-.122,border+.027,29.736,1.151)
  edgeSection(b,f,[[a,30.518],[.761,30.518],[.786,30.319],[.87,30.233],[1.092,30.131],
    [1.382,30.113],[1.561,30.012],[1.683,29.749]],29.711,-.561,paint)
  spiral(b,f,1.231,29.884,1)
  const x=3.373
  block(b,f,x,3.029,29.711,30.55,-.634,.009,paint)
  bed(b,f,x-1.536,x+1.499,30.528,.851,side)
  const path=[[2.293,30.614],[2.315,30.703],[2.428,30.807],[2.747,30.843],[2.911,30.929],
    [2.96,31.011],[3.055,31.331],[3.359,31.448]]
  const p=[...path,...path.slice(0,-1).reverse().map(([u,y])=>[2*x-u,y])]
  edgeSection(b,f,p,30.501,-.492,paint)
  b.rail(M,p.map(([u,y])=>f(u,y,.026)),.042,6,side)
  edgeSection(b,f,[[2.673,31.349],[x,31.909],[4.081,31.349]],31.245,-.55,side)
  bed(b,f,2.69,4.073,31.393,.841)
  profile(b,f,[[2.64,31.361],[x,31.909],[4.097,31.358]],[[-.187,.005],[-.112,.088],[-.078,.123],[.016,.174],[.052,-.019]],paint)
  finial(b,f,x,31.92,.094,.365,-.041)
  const y=30.732
  b.grid(M,21,1,(u,v)=>f(x+cos(u*PI*2)*(.002+.202*v),y+sin(u*PI*2)*(.002+.168*v),.032),null,post)
  b.ring(M,f,x,y,.048,.201,.053,26,cornice)
  b.line(M,f(4.672,29.782,-.318),f(4.701,31.428,-.318),.012,4,iron)
  b.line(M,f(4.529,31.382,-.314),f(5.336,31.25,-.314),.011,4,iron)
}

// The original 2009 TIN joined the eaves to the face of the gable.
// Slip the roof behind both parapets. Keep the exact six vertices
// shared with the next lot. Pitches are fitted on IPR L16, 2023.
const tilt=(k,u,d)=>{
  const [x,z,b]=crop.pitches[k]
  return x*u+z*d+b
}
const crest=d=>(tilt(1,0,d)-tilt(0,0,d))/(crop.pitches[0][0]-crop.pitches[1][0])
const crossCrest=x=>(tilt(3,x,0)-tilt(2,x,0))/(crop.pitches[2][1]-crop.pitches[3][1])
function purlin(b,c,p,q,y=.04){
  const l=Math.hypot(...p.map((v,k)=>q[k]-v))
  const n=Math.ceil(l/.367)
  for(let i=0;i<n;i++){
    const lift=t=>{const [u,h,d]=lerp(p,q,t);return c(u,h+y,d)}
    b.line(M,lift(i/n),lift((i+1.056)/n),.081,5,tint(clay,.87+.203*abs(cos(i*2.436))))
  }
}
function panes(b,c){
  // Openings are located on their own facet using the 51 px/m survey.
  const sky=(i,m,d,g)=>{
    const point=(u,v,t=.059)=>{
      const x=m+(v-.5)*.607,z=d+(u-.5)*.682
      return c(x,g(x,z)+t,z)
    }
    patch(b,'sky'+i,point)
    for(const u of [0,1]){
      b.grid(M,1,1,(v,w)=>point(u,v,mix(-.23,.06,w)),null,metal)
      b.grid(M,1,1,(v,w)=>point(v,u,mix(-.23,.06,w)),null,metal)
      b.line(M,point(u,0),point(u,1),.023,4,iron)
      b.line(M,point(0,u),point(1,u),.023,4,metal)
    }
  }
  const ramp=(x,d)=>30.621-.087*(x-1.605)-.846*(d+10.013)
  const point=(u,v)=>c(u,ramp(u,v),v)
  for(const x of [.238,2.99])
    b.grid(M,1,1,(u,v)=>{const z=mix(-11.462,-9.216,u);return c(x,mix(27.676,ramp(x,z),v),z)},null,side)
  for(const z of [-11.462,-9.216])
    b.grid(M,1,1,(u,v)=>{const x=mix(.238,2.99,u);return c(x,mix(27.975,ramp(x,z),v),z)},null,grey)
  b.grid('clay',1,1,(u,v)=>point(mix(.201,3.013,u),mix(-11.462,-9.204,v)),
    (u,v)=>[u*2.812/tileWidth,v*2.959/tileHeight])
  sky(0,1.608,-9.902,ramp)
  for(const [i,x,d,k]of [[1,2.883,-7.692,0],[2,2.338,-4.987,0],[3,5.318,-5.099,1],[4,5.039,-9.725,1]])
    sky(i,x,d,(a,e)=>tilt(k,a,e))
}
export function innRoof(b,h){
  const c=h.baseLine
  innGable(b,h)
  sideGable(b,c)
  const roof=(points,flipped=false,scale=1.586)=>{
    const uv=points.map(([x,y,d])=>flipped?[x/tileWidth,d*scale/tileHeight]:
      [-d/tileWidth,0])
    if(!flipped){
      const e=points.reduce((a,[x,,z])=>a+x-crest(z),0)<0
      for(let i=0;i<points.length;i++)uv[i][1]=points[i][0]*(e?-1:1)*scale/tileHeight
    }
    const [A,B,C,D]=points.map(p=>c(...p))
    b.face('clay',A,B,C,D,.994,uv)
  }
  const ridge=d=>[crest(d),tilt(0,crest(d),d),d]
  const p=[8.811,27.92,-4.355],q=[5.122,30.74,-11.745],r=[4.573,31.14,-12.821]
  const s=[3.873,31.71,-12.789],t=[3.873,31.71,-11.688],u=[-.032,27.92,-8.407]
  const m=[4.364,31.719,-.875],a=ridge(-1.864),g=ridge(-8.351),v=ridge(-11.349)
  const east=[.064,27.211,-.653],west=[8.297,27.26,-.943]
  const start=[.086,27.172,-1.864],end=[8.194,27.308,-1.864]
  const low=[.274,27.493,-8.351],high=[7.26,28.987,-8.351]
  roof([east,start,a,m])
  roof([start,low,g,a])
  roof([low,u,t,v])
  roof([low,v,g])
  roof([g,v,q,high])
  roof([v,t,s,r])
  roof([v,r,q])
  roof([a,end,west,m])
  roof([a,g,high,end])
  roof([high,q,p])
  roof([end,high,p])
  for(const [i,j]of [[m,a],[a,g],[g,v],[v,t]])purlin(b,c,i,j)
  for(const [i,j]of [[start,low],[low,u],[start,east],[west,end],[end,p]]){
    b.face(M,c(...i),c(...j),c(j[0],25.739,j[2]),c(i[0],25.739,i[2]),side)
  }
  for(const [i,j]of [[east,m],[m,west]]){
    b.face(M,c(...i),c(...j),c(j[0],26.539,j[2]),c(i[0],26.539,i[2]),grey)
  }
  // Cross roof above the west return, between two unequal valleys.
  const point=(i,x,d)=>[x,tilt(i,x,d),d]
  const y=x=>[x,min(tilt(2,x,crossCrest(x)),31.751),crossCrest(x)]
  const l=5.016,w=8.115
  const A=y(l),B=y(w),C=point(2,w,-5.03),D=point(3,w,-1.496)
  const E=point(2,l,-3.437),F=point(3,l,-3.072)
  roof([A,E,C,B],true,1.809)
  roof([F,A,B,D],true,1.693)
  purlin(b,c,A,B,-.011)
  for(const [i,j]of [[E,C],[B,C],[D,B],[F,D]]){
    b.face(M,c(...i),c(...j),c(j[0],26.635,j[2]),c(i[0],26.635,i[2]),grey)
  }
  panes(b,c)
}
