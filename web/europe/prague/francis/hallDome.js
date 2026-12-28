// Elliptic tambour and lantern. The shell is tied to the measured
// exterior at all eight bays (sills 29.464 m, crown 33.448 m in Prague).
// The X axis of the plate in I14 is reversed in the church frame.
import {TAU,mix} from '../vitus/mesh.js'
import {axis,crossing} from './hallPlan.js'
import {curve,skin,sheet,image} from './hallParts.js'

const rx=7.315,rz=6.073
const field=x=>1+.028*Math.sin(2*x)**2+.004*Math.cos(6*x)
export function oval(a,y,d=0,scale=1){
  const r=scale*field(a)
  return [crossing+Math.cos(a)*(rx*r+d),y,axis+Math.sin(a)*(rz*r+d)]
}
// Set out the inner face at one angular station. Positive depth is
// towards the audience and positive u to the right of that face.
function at(a,scale=1){
  const c=oval(a,0,0,scale),p=oval(a-.002,0,0,scale),q=oval(a+.002,0,0,scale)
  const t=Math.atan2(q[2]-p[2],q[0]-p[0]),dx=Math.cos(t),dz=Math.sin(t)
  return (u,y,d=0)=>[c[0]+u*dx-d*dz,y,c[2]+u*dz+d*dx]
}
function band(b,key,row,tint=1,n=128){
  b.grid(key,n,row.length-1,(s,t,i,j)=>oval(TAU*s,...row[j]),
    (s,t,p)=>[s*18,p[1]/3.21],tint)
}
function drum(b){
  const levels=[
    [18.146,.091],[18.253,.098],[18.295,.074],[18.342,.079],[18.376,-.059],
    [18.423,-.101],[18.628,-.101],[18.663,-.184],[18.704,-.194],[18.741,-.264],
    [18.772,-.286],[18.866,-.315],[18.916,-.352],[19.05,-.352],[19.109,-.443],
    [19.174,-.591],[19.244,-.59],[19.295,-.635],[19.367,-.63],[19.407,-.592],
    [19.486,-.586],[19.527,-.631],[19.584,-.632],[19.608,-.621],[19.621,.047],
  ]
  // I14 lower nose, dark cavetto and gilt wreath. The strip follows
  // the projected radius, not the irregular spacing of the fillets.
  b.grid('cornice',224,levels.length-1,(s,t,i,j)=>oval(TAU*s,...levels[j]),
    (s,t,p,i,j)=>{
      const [h,d]=levels[j]
      const r=(rx+d)/(h-1.57)*5178
      return [s,1-Math.min(1,Math.max(0,(r-1941)/389))]
    },[1.083,0,.141])
  band(b,'trim',[[19.598,.051],[19.738,.042],[19.78,-.053],[19.854,-.064],[19.887,-.045],
    [19.98,-.037],[20.064,.016],[20.159,.014],[20.218,-.054],[20.292,-.058],[20.394,.021]])
  // The 11 consoles between each pair of cartouches are visible in
  // the lower edge of I14. The dark bevels continue around the spring.
  for(let i=0;i<88;i++){
    const a=TAU*(i+.5)/88
    const f=at(a)
    b.prism('bruno',f,-.084,.084,18.674,18.993,.172,.453,.791)
    image(b,'console',f,-.072,.072,18.671,18.989,.457,.92)
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    const f=at(a)
    image(b,'cartouche',f,-.569,.569,18.03,18.593,.215,1.053)
  }
  // Actual angular spacing of the exterior piers, in the interior frame.
  const piers=[23.2,70.5,110.5,156.5,205,246.2,291.2,335.5,383.2].map(d=>d*Math.PI/180)
  for(let i=0;i<8;i++){
    const a=piers[i],z=piers[i+1]
    const theta=(a+z)/2
    const w=1.127,high=24.345,rise=.237,lo=20.598,top=25.576
    // Cut an opening through the wall. Interior and exterior openings
    // share a tangent plane, with a splayed stone reveal all around.
    const station=at(theta)
    const half=.167
    for(const [start,finish]of[[a,theta-half],[theta+half,z]]){
      b.grid('plaster',8,6,(u,t)=>oval(mix(start,finish,u),mix(20.338,top,t)),null,.794)
    }
    const sill=(u,t,r=0)=>mix(lo-r,high+rise*(1-(2*u-1)**2)+r,t)
    const p=(u,t,r,d)=>station((u*2-1)*(w+r),sill(u,t,r),d)
    for(const sign of [0,1]){
      b.grid('cream',1,7,(s,t)=>s?p(sign,t,.209,.105):oval(theta+(sign?half:-half),mix(20.338,top,t)),null,.876)
      b.grid('plaster',18,1,(s,t)=>t?p(s,sign,.209,.105):
        oval(theta+half*(2*s-1),sign?top:20.338),null,.776)
    }
    const profile=[[.21,.104],[.193,.163],[.126,.162],[.10,.097],[.075,.099],
      [.061,.119],[.01,.115],[0,-.217]]
    for(const end of [0,1]){
      b.grid('slivenec',profile.length-1,4,(s,t,k)=>p(end,t,...profile[k]),(s,t)=>[s*1.8,t*1.6],1.18)
      b.grid('slivenec',18,profile.length-1,(s,t,k,j)=>p(s,end,...profile[j]),(s,t)=>[s*2,t*.9],1.09)
    }
    b.grid('panels',16,5,(s,t)=>p(s,t,0,-.215),skin('glass'),[1.036,1,0])
    for(let j=1;j<=2;j++)b.line('steel',p(j/3,0,0,-.184),p(j/3,1,0,-.184),.028,6,.797)
    for(let j=1;j<5;j++)b.rail('steel',curve(18,s=>p(s,j/5,0,-.174)),.031,6,.855)
    for(const da of [-.086,.086]){
      const f=at(a+da)
      b.prism('slivenec',f,-.28,.28,20.312,25.289,-.089,.126,1.313,[.8,4.7])
      b.prism('gold',f,-.311,.311,25.052,25.268,.1,.192,.948)
      b.prism('gold',f,-.407,.407,25.221,25.489,.106,.259,.784)
      image(b,'cap',f,-.431,.431,25.043,25.491,.268,1.065)
      b.prism('bruno',f,-.326,.326,20.323,20.514,.038,.232,.747)
    }
  }
  band(b,'brown',[[25.516,.015],[25.608,-.096],[25.673,-.119],[25.715,-.078],
    [25.773,-.102],[25.838,-.112],[25.864,-.146],[25.921,-.141],[26.014,-.184],
    [26.107,-.216],[26.193,-.17],[26.226,-.094],[26.272,.017]])
  b.grid('inscription',192,4,(u,v)=>oval(TAU*u,mix(25.553,26.186,v),-.229),
    (u,v)=>[u,1-v],1.1)
}

function judgement(b){
  // The unwrapped plate carries the foreshortening of I14. Project
  // through its measured floor station onto the concave meridian,
  // retaining a real opening for the lantern at the pole.
  const profile=[
    [26.259,1.],[26.72,.998],[27.22,.994],[27.72,.984],[28.22,.969],[28.72,.949],
    [29.22,.924],[29.72,.894],[30.22,.861],[30.72,.821],[31.22,.775],[31.72,.728],
    [32.22,.671],[32.72,.608],[33.22,.534],[33.72,.452],[34.,.397],
    [34.23,.338],[34.435,.275],[34.568,.214],
  ]
  const rho=j=>profile[j][1]*(26.259-1.57)/(profile[j][0]-1.57)
  b.grid('judgement',184,profile.length-1,(s,t,i,j)=>oval(TAU*s,profile[j][0],0,profile[j][1]),
    (s,t,p,i,j)=>[.5-Math.sin(TAU*s)*rho(j)/2.025,.5+Math.cos(TAU*s)*rho(j)/2.025],
    (s,t)=>[1.069+.054*t,0,.221+.436*t])
}
function lantern(b){
  band(b,'gold',[[34.537,.035,.214],[34.58,-.03,.214],[34.701,-.043,.214],[34.732,-.049,.214],
    [34.761,-.09,.214],[34.819,-.091,.214],[34.847,-.045,.214],[34.927,-.046,.214],
    [35.184,-.022,.214],[35.212,-.07,.214],[35.273,-.073,.214],[35.327,.018,.214]],1.429,64)
  band(b,'ochre',[[35.303,0,.214],[36.116,0,.214],[37.93,0,.214],[38.11,-.027,.214],
    [38.19,-.072,.214],[38.29,-.08,.214],[38.39,.009,.214]],1.384,64)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    const f=at(a,.214)
    b.prism('gold',f,-.391,.391,35.667,37.991,.011,.14,1.258)
    b.prism('ochre',f,-.316,.316,35.751,37.908,.137,.153,1.537)
    for(const u of [-.421,.421]){
      b.prism('gilt',f,u-.047,u+.047,35.37,38.118,.047,.159,1.36)
    }
    b.prism('gilt',f,-.465,.465,38.052,38.182,.092,.213,1.267)
  }
  b.grid('panels',72,18,(s,t)=>{
    const a=TAU*s
    const r=.214*Math.cos(t*Math.PI/2)
    return oval(a,38.352+1.741*Math.sin(t*Math.PI/2),0,r)
  },(s,t)=>sheet('oculus',.5-.47*Math.sin(TAU*s)*(1-t),.5-.469*Math.cos(TAU*s)*(1-t)),[1.19,0,.824])
}
export function cupola(b){
  drum(b)
  judgement(b)
  lantern(b)
}
