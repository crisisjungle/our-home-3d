import {mix,TAU} from '../../vitus/mesh.js'
import {M,W,plane,axes,local,bays,stone,lime,wall,base,frameGrey,shale,iron,clay,oak,
  block,span,taper,patch,line,band,profile,panel,shell,mirror,tint,rgb} from './stone.js'
import {sash} from './windows.js'

const bronze=rgb(0x474641),lead=rgb(0x524942)
const dormer=[3.149,7.409,11.629]
const cornice=[1.53,5.064,9.886,13.239]
const plaster=rgb(0xe5d4bc)
const gable=u=>24.277+.805*Math.max(0,1-((u-7.48)/2.18)**2)
const crowns=[[5.571,25.676,-.207],[7.603,26.64,-.302],[9.517,25.694,-.032]]

// Register the silhouette in both walking and flying clearance. The
// earlier scan has an empty wedge in each side wing and a solid mass
// beneath the three busts. None of these estimates affect the sidewalk.
export function tomasskaNorthCrown(x,z){
  if(x< -474||x> -465||z< -269||z> -247.2)return null
  const [u,d]=local(x,z)
  if(u<0||u>W.w||d>-.004||d< -4.74)return null
  let h=0
  if(u>1.53&&u<13.239&&d> -2.306)h=23.723
  if(u>4.993&&u<9.962&&d> -3.24)h=Math.max(h,gable(u)+.131)
  if(u>16.94&&u<19.095&&d> -2.05)h=Math.max(h,23.081)
  for(const [a,y,b] of crowns)if(Math.abs(a-u)<.34&&Math.abs(b-d)<.32)h=Math.max(h,y)
  return h||null
}

function bust(b,x,y,d){
  // The three silhouettes survive at only a few dozen pixels in the
  // reference photographs. Do not assign names or invented insignia.
  const f=(u,h,q)=>W(x+u,y+h,d+q)
  const xx=W(x,y,d)
  block(b,f,0,.544,-1.81,-1.041,-.218,.236,stone)
  block(b,f,0,.593,-1.09,-1.015,-.245,.253,lime)
  const shape=[[-1.015,.176,.141],[-.955,.164,.134],[-.837,.261,.206],[-.667,.443,.246],
    [-.573,.472,.231],[-.49,.409,.209],[-.411,.226,.173],[-.339,.14,.106],
    [-.318,.169,.149],[-.242,.18,.175],[-.138,.172,.159],[-.044,.121,.135],[0,.039,.056]]
  b.grid(M,10,shape.length-1,(s,t,i,j)=>{
    const [h,w,q]=shape[j],a=s*TAU
    return f(w*Math.sin(a),h+(j===5?.042*Math.sin(a):0),q*Math.cos(a))
  },null,bronze)
  b.rail(M,[f(-.38,-.55,.108),f(.098,-.683,.225),f(.368,-.526,.166)],.044,6,bronze)
}

function attic(b){
  for(let i=0;i<3;i++){
    const x=dormer[i],l=cornice[i],r=cornice[i+1]
    const f=(u,y,d)=>W(u,y,(i===1?-.062-.179*Math.max(0,1-((u-7.41)/2.45)**2):-.097)+d)
    const gaps=[x-.525,x+.525].map(u=>[u,.475,21.666,22.965])
    shell(b,f,l,r,20.601,i===1?24.266:23.449,gaps,plaster)
    for(const [u,w,y,h] of gaps)sash(b,f,u,w,y,h,'attic','attic',2)
    block(b,f,x,2.319,21.43,21.588,-.016,.034,lime)
    block(b,f,x,2.36,23.036,23.129,-.009,.047,lime)
    for(const u of [l+.114,r-.114]){
      for(let k=0;k<8;k++){
        const h=20.735+k*.352
        block(b,f,u,.293,h,h+.34,-.014,.089,lime)
      }
    }
    const top=span(i===1?28:3,t=>{
      const u=mix(l,r,t)
      return [u,i===1?gable(u):23.42]
    })
    if(i===1){
      b.grid(M,28,1,(s,t,k)=>f(top[k][0],mix(24.255,top[k][1],t),0),null,wall)
      const pediment=mirror(x,[[0,23.688],[.153,23.614],[.321,23.56],[.637,23.474],
        [.942,23.452],[1.238,23.441],[1.356,23.478],[1.494,23.561],[1.623,23.666]])
      profile(b,f,pediment,[[-.128,0],[-.101,.097],[-.066,.108],[-.04,.189],[.013,.212],[.075,.248],[.105,-.006]],lime)
      patch(b,f,'curl',x-.354,x+.354,23.137,23.509,.062,1.04)
      for(const k of [-1,1]){
        const u=x+k*1.831
        block(b,f,u,.294,20.967,24.009,-.005,.132,stone)
        block(b,f,u,.392,23.94,24.124,-.002,.221,lime)
      }
    }
    profile(b,f,top,[[-.161,-.016],[-.169,.138],[-.098,.172],[-.038,.257],[.018,.282],
      [.046,.345],[.124,.355],[.131,-.03]],lime)
    b.grid('pantiles',top.length-1,4,(s,t,k)=>{
      const [u,h]=top[k]
      return f(u,h+.164+(i===1?.284:.59)*t,.388-t*2.68)
    },(s,t)=>[s*(r-l)/1.98,t*1.44],.462)
    for(let j=0;j<Math.round((r-l)/.23);j++){
      const u=l+.119+j*.23
      const h=i===1?gable(u):23.42
      b.line(M,f(u,h+.177,.425),f(u,h+.237,-.042),.056,5,clay)
    }
    for(const u of [l,r]){
      const y=i===1?gable(u):23.42
      b.face(M,f(u,20.508,.004),f(u,y+.153,.004),f(u,y+(i===1?.46:.76),-2.37),f(u,20.508,-2.37),wall)
    }
    // Close the rear seam into the older municipal mansard.
    b.grid(M,top.length-1,1,(s,t,j)=>{
      const [u,h]=top[j]
      return f(u,mix(22.811,h+(i===1?.457:.779),t),-2.281)
    },null,plaster)
  }
  for(const p of crowns)bust(b,...p)
}

function vent(b){
  const x=18.053
  const f=(u,y,d)=>W(x+u,y,-.123+d)
  panel(b,f,-.418,.418,20.512,22.386,-.273,iron)
  block(b,f,0,1.79,22.372,22.778,-2.18,.057,wall)
  for(const k of [-1,1]){
    const path=span(12,t=>[k*(.382+.158*(2*t-1)**2),20.675+t*1.692])
    b.grid(M,12,1,(s,t,j)=>f(path[j][0]+t*k*.27,path[j][1],.015),null,lime)
    b.grid(M,12,1,(s,t,j)=>f(path[j][0],path[j][1],.016-t*.33),null,stone)
    b.grid(M,12,1,(s,t,j)=>f(path[j][0]+k*.269,path[j][1],.016-t*1.65),null,wall)
    b.rail(M,path.map(([u,y])=>f(u+k*.053,y,.041)),.031,5,stone)
    b.ring(M,f,k*.57,22.213,.022,.081,.03,10,lime)
  }
  band(b,f,-1.019,1.019,[[22.513,0],[22.619,.096],[22.733,.219],[22.837,.259],[22.904,.317],[22.942,-.052]],stone)
  b.grid('pantiles',6,4,(s,t)=>f((s*2-1)*1.066,22.993+t*.238,.327-t*2.685),(s,t)=>[s,t*1.423],.851)
  taper(b,f,0,[[22.243,.067,.109],[22.892,.194,.363]],.005,lime)
}

export function crown(b){
  // The front trough follows the ZPS breaks. The respective roof tiles
  // continue under the attic wall, leaving a visible sloping apron.
  for(let k=0;k<4;k++){
    const f=plane(k),l=bays[k],r=bays[k+1]
    band(b,f,l,r,[[19.94,-.012],[19.964,.106],[20.038,.15],[20.154,.179],
      [20.239,.352],[20.269,.452],[20.356,.515],[20.395,.592],[20.46,.622],[20.462,-.152]],lime)
    b.grid('pantiles',4,3,(s,t)=>f(mix(l,r,s),20.484+t*.718,.645-t*1.107),
      (s,t)=>[s*(r-l)/1.922,t*.667],.412)
    b.line(M,f(l,20.452,.696),f(r,20.452,.696),.069,7,lead)
    if(k===3){
      b.grid('pantiles',4,7,(s,t)=>f(mix(l,r,s),20.689+t*1.885,.116-t*3.259),
        (s,t)=>[s*(r-l)/2.126,t*1.92],.469)
      for(const u of [l,r])b.face(M,f(u,19.762,.042),f(u,20.694,.112),f(u,22.58,-3.15),f(u,20.003,-3.15),wall)
    }
    for(let j=0;j<(k===3?7:5);j++){
      const u=mix(l,r,(.5+j)/(k===3?7:5))
      b.rail(M,[f(u,19.812,.071),f(u,19.999,.148),f(u,20.266,.624),f(u,20.444,.705)],.016,5,lead)
      b.rail(M,span(8,t=>f(u,20.212+.089*Math.sin(t*5.91),.531+.116*Math.cos(t*5.91))),.011,4,lead)
    }
  }
  attic(b)
  vent(b)
  // The shared southern pipe is already part of the hotel model.
  for(const [u,q] of [[.069,0],[10.131,2]]){
    const f=plane(q)
    b.rail(M,[f(u,8.775,.135),f(u,12.008,.135),f(u,12.206,.338),f(u,12.419,.346),
      f(u,12.654,.139),f(u,19.831,.139),f(u,20.293,.668),f(u,20.465,.697)],.073,7,lead)
    for(let j=0;j<5;j++)block(b,f,u,.166,10.123+2.003*j,10.173+2.003*j,.018,.211,lead)
  }
}
