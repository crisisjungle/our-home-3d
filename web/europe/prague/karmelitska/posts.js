// Public clock, traffic island and the short stretch of tram contact line.
// The OSM clock node is offset by 107 mm west in the 2018 camera fit.
import {wires as turnWires} from './tram.json'
import {clockKerb,crown} from './island.js'
import {frame,mix,TAU} from '../vitus/mesh.js'
import {M,Z,E,rgb,local,block,patch,uv,plaque,line,tint,iron,dark,sand,metal,span} from './stone.js'
const clock=[-561.522,-68.536],crossing=[-552.041,-66.108]
const graphite=rgb(0x292a29),bronze=rgb(0x2e3937),edge=rgb(0x485049),wire=rgb(0x2c2b28)
const bollards=[-15.84,-13.72,-11.47,-9.24,-6.92,-4.64,-2.337,.058,2.346,4.654,6.977,
  9.367,11.684,14.012,16.351,18.663,21.048,23.412,25.738,28.044].map(u=>Z.plan(u,2.162+.012*u))
const priority=[-538.597,-139.876],far=[-555.065,-126.886]
const solid=[[...priority,.163],[...far,.163],[...clock,.493],[...crossing,.151],...bollards.map(p=>[...p,.153])]
export function karmelitskaBlocked(x,z){
  if(x< -572||x> -537||z< -141||z> -65)return false
  if(solid.some(([u,v,r])=>(u-x)**2+(v-z)**2<r*r))return true
  const [u,d]=local(Z,x,z)
  if(u>=21.089&&u<=22.962&&d>=.53&&d<1.276)return true
  const [e,z0]=local(E,x,z)
  return e>=6.232&&e<=7.869&&z0>=.48&&z0<.88
}
function clockwork(b,query){
  const [x,z]=clock,y=crown(x,z,query.walk(x,z))-.027
  const plinth=rgb(0x665f48)
  const lathe=(profile,sides=16,shade=bronze)=>b.lathe(M,x,y,z,profile,sides,shade)
  lathe([[0,.376],[.211,.376],[.224,.344],[.276,.352],[.303,.329],[.359,.337],[.391,.379],
    [.423,.386],[.449,.346],[.467,.341],[1.094,.246],[1.116,.251],[1.138,.233],[1.204,.239],
    [1.28,.226],[1.329,.297],[1.357,.338],[1.391,.342],[1.416,.322],[1.449,.264],
    [1.511,.176],[1.571,.176],[1.634,.206],[1.71,.197],[1.837,.239],[1.923,.216],
    [2.194,.153],[2.252,.193],[2.284,.188],[2.322,.218],[2.358,.218],
    [2.375,.153],[2.423,.136],[2.455,.184],[2.473,.185],[2.513,.131],[2.556,.081],
    [4.753,.074],[4.781,.099],[4.802,.112],[4.858,.113],[4.882,.081],[4.992,.121],
    [5.157,.219],[5.183,.244],[5.216,.22],[5.246,.24],[5.281,.261]],20,plinth)
  for(const h of [.29,.439,1.132,1.375,2.337,2.485,4.804])
    lathe([[h,h<1?.351:h<1.25?.251:h<2?.342:h<2.41?.218:h<2.6?.18:.118],
      [h+.028,h<1?.358:h<1.25?.253:h<2?.343:h<2.41?.218:h<2.6?.18:.118]],16,edge)
  for(let i=0;i<12;i++){
    const dir=i*TAU/12+.081
    const p=(h,d)=>[x+Math.cos(dir)*d,y+h,z+Math.sin(dir)*d]
    b.rail(M,[p(1.657,.164),p(1.795,.251),p(1.934,.238),p(2.025,.184),p(2.157,.173)],
      u=>.014+.042*Math.sin(Math.PI*u),5,rgb(0x71684e))
  }
  const cy=y+5.91
  b.box(M,x,cy-.447,z,.917,.898,.917,bronze)
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5-.099
    const f=frame([x,z],[x+Math.cos(a),z+Math.sin(a)])
    const tilt=(u,h,d=0)=>f(u,h,d+.359-(h-y)*.086)
    patch(b,tilt,'crest',-.169,.169,y+.471,y+1.117,.015,.807)
    block(b,f,0,.909,cy-.447,cy+.449,.388,.502,bronze)
    b.ring(M,f,0,cy,.504,.393,.039,28,bronze)
    b.ring(M,f,0,cy,.526,.372,.015,28,edge)
    for(let k=0;k<32;k++){
      const q=j=>[Math.cos(TAU*j/32)*.369,Math.sin(TAU*j/32)*.369]
      const pts=[[0,0],q(k),q(k+1)]
      b.face('dial',...pts.map(([u,v])=>f(u,cy+v,.525)),null,1,
        pts.map(([u,v])=>uv('clock',.5+u/.742,.5-v/.742)))
    }
  }
  const hip=(profile,shade)=>b.lathe(M,x,y,z,profile,8,shade,Math.PI/8-.099)
  hip([[5.263,.233],[5.375,.496],[5.394,.546],[5.422,.546],[5.452,.472],[5.485,.516]],bronze)
  hip([[6.343,.523],[6.373,.557],[6.396,.557],[6.436,.465],[6.454,.431],[6.58,.421],
      [6.594,.455],[6.615,.451],[6.673,.284],[6.735,.267],[6.761,.312],[6.786,.306],
      [6.854,.244],[6.873,.204],[6.895,.102],[6.903,.03]],bronze)
  lathe([[6.878,.072],[6.946,.047],[7.022,.031]],10,edge)
  lathe(span(6,u=>[7.036-.087*Math.cos(Math.PI*u),.087*Math.sin(Math.PI*u)]),12,rgb(0xc8a237))
}
function traffic(b,query){
  // V28 P2 to the right. The post is inside the 2008 KR 100021466311
  // band on the pavement side. Two oblique views fix the second shaft.
  const zinc=rgb(0xb9b6ae),back=rgb(0x777678)
  const [x,z]=priority,h=query.walk(x,z),y=h+2.432
  const f=frame(priority,[x-.891,z-.454])
  b.post(M,x,z,.039,h-.051,y+.169,10,zinc)
  for(const q of [y-.196,y+.142])b.post(M,x,z,.047,q,q+.028,9,metal)
  const diamond=[[0,.309],[.309,0],[0,-.309],[-.309,0]]
  const corners=d=>diamond.map(([u,v])=>f(u,y+v,d))
  const a=corners(.047),c=corners(.065)
  b.face(M,...a,back)
  b.face('image',...c,.998,[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>uv('priority28',u,v)))
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face(M,a[i],a[j],c[j],c[i],back)
  }
  const [x2,z2]=far,s=query.walk(x2,z2)
  const g=frame(far,[x2-.976,z2-.218])
  b.post(M,x2,z2,.036,s-.047,s+3.314,9,metal)
  block(b,g,0,.541,s+2.189,s+2.730,.042,.086,back)
  patch(b,g,'crossFar',-.264,.264,s+2.196,s+2.723,.089)
  const r=.349,cy=s+3.154
  // Preserve the narrow gap between the B28 and IP6 panels.
  const disk=span(20,u=>[Math.sin(TAU*u),Math.cos(TAU*u)])
  for(let i=0;i<20;i++){
    const q=[[0,0],disk[i],disk[i+1]]
    const pts=d=>q.map(([u,v])=>g(u*r,cy+v*r,d))
    const l=pts(.087),n=pts(.045)
    b.face('image',...l,null,.98,q.map(([a,c])=>uv('noStopping',.5+.5*a,.5-.5*c)))
    b.face(M,...n,null,back)
    b.face(M,n[1],n[2],l[2],l[1],back)
  }
  for(const q of [cy-.142,cy+.103,s+2.227,s+2.639])b.post(M,x2,z2,.051,q,q+.038,8,back)
}
function signs(b,query){
  traffic(b,query)
  for(const [x,z]of bollards){
    const h=query.walk(x,z)
    b.lathe(M,x,h,z,[[-.041,.057],[.459,.052],[.473,.064],[.493,.064],[.517,.046],
      [.922,.04],[.937,.056],[.962,.052],[.983,.033],[1.016,.006]],7,graphite)
  }
  const [x,z]=crossing,h=query.walk(x,z)
  b.post(M,x,z,.038,h-.056,h+2.563,8,rgb(0x8d8f88))
  const f=frame([x,z],[x+1,z-.074])
  block(b,f,0,.936,h+1.815,h+2.758,.011,.068,metal)
  patch(b,f,'cross',-.459,.459,h+1.823,h+2.741,.073)
  const g=frame(E.plan(10.961,.536),E.plan(10.961,1.707))
  b.line(M,g(-.262,13.718),g(1.095,13.718),.025,5,iron)
  for(const u of [.343,.91])line(b,g,u,13.351,u,13.714,0,.012,iron,4)
  plaque(b,g,'gallery',.634,13.044,.868,.595)
  patch(b,g,'gallery',1.068,.2,12.743,13.345,.006)
}
function wires(b,query){
  // The first and last knots are clipped to the photo coverage.
  const runs=[[-45.5,-552.638,-549.309],[-48.507,-553.524,-550.228],[-52,-554.57,-551.18],[-59.2,-556.63,-553.11],[-64.6,-557.937,-554.459],
    [-70.7,-558.79,-555.657],[-77,-559.143,-555.764],[-84,-558.957,-555.541],
    [-91,-558.131,-554.84],[-99,-556.628,-553.271],[-105,-555.31,-551.94],
    [-114,-553.091,-549.73],[-120.51,-551.072,-547.52],[-124.049,-549.609,-545.953]]
  for(const i of [1,2]){
    const path=runs.map(q=>[q[i],query.walk(q[i],q[0])+5.491,q[0]])
    b.rail(M,[...path,...turnWires[i-1]],.006,4,wire)
  }
  // V157 suspension brackets and pendant lamps. The frame crops
  // the two endpoints of each of the nearest transverse stays.
  const lamps=[[-559.162,16.575,-56.855],[-552.584,16.334,-61.867]]
  b.rail(M,[[-573.4,17.721,-47.33],...lamps,[-544.037,16.989,-68.363]],.0081,4,wire)
  for(const [x,y,z] of lamps){
    b.line(M,[x,y,z],[x,y-.094,z],.027,5,iron)
    b.lathe(M,x,y,z,[[-.256,.175],[-.191,.257],[-.079,.237],[-.059,.181],[-.058,.011]],10,rgb(0x81817c))
    b.lathe(M,x,y,z,[[-.297,.018],[-.281,.164],[-.235,.22]],10,rgb(0x504f4c))
  }
  const crossWire=[[-570.021,16.824,-56.267],[-561.882,15.982,-58.132],[-557.367,15.411,-59.118],
    [-553.897,15.271,-59.87],[-551.102,15.313,-60.832],[-546.045,15.787,-62.524]]
  b.rail(M,crossWire,.0155,5,wire)
  for(let i=0;i<6;i++){
    const a=crossWire[2],c=crossWire[3],t=.126+.168*i
    b.line(M,a.map((v,k)=>mix(v,c[k],t-.007)),a.map((v,k)=>mix(v,c[k],t+.007)),.033,6,graphite)
  }
  b.rail(M,[crossWire[3],[-553.716,15.172,-59.96],[-553.607,15.013,-60.121],
    [-553.586,14.875,-60.214],[-553.659,14.795,-60.244],[-553.407,14.808,-60.45]],.01,4,wire)
  const spans=[[-570.14,16.619,-64.987,-548.154,15.797,-67.974],
    [-569.659,16.752,-76.647,-548.85,16.719,-87.002],
    [-566.775,17.011,-87.106,-548.091,16.748,-86.584],
    [-564.066,18.781,-97.13,-545.735,17.921,-98.448],
    [-562.044,18.803,-106.557,-543.77,18.631,-105.663],
    [-560.119,18.809,-115.274,-541.609,18.71,-115.435]]
  for(const [x,h,z,a,y,e]of spans){
    const path=t=>[mix(x,a,t),mix(h,y,t)-.329*4*t*(1-t),mix(z,e,t)]
    // Extend each anchor through the measured wall skin so the end
    // never hangs loose when the street is seen at a grazing angle.
    const stay=[path(-.088),...span(8,path),path(1.066)]
    b.rail(M,stay,.009,4,wire)
    for(const t of [.042,.958])b.line(M,path(t-.006),path(t+.006),.032,6,graphite)
  }
}
export function furniture(b,query){
  clockKerb(b,query)
  clockwork(b,query)
  signs(b,query)
  wires(b,query)
}
