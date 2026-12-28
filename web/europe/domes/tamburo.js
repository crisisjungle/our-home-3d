// Drum below the sails. The rectified terrace photograph has separate
// centres for the wall, concentric reveals and recessed glass. Preserve
// those offsets in the texture, rather than on the circular geometry.
import {tex,ash,ivory,cream,coal} from './stonework.js'
const ring=[
  // depth, real radius, source centre, source radii in 1060 × 470
  [0,4.65,534,235,246,226],[-.074,4.362,534,235,230,211],
  [-.155,4.278,532,235,226,208],[-.127,4.103,529,237,215,198],
  [.098,3.98,526,239,208,193],[.577,3.685,518,246,193,177],
  [1.096,3.312,510,255,170,156],[1.268,3.054,507,259,152,141],
  [1.388,2.949,503,262,147,134],[1.465,2.832,502,264,142,129],
  [1.653,2.755,496,268,131,121],[2.421,2.587,487,289,113,105],
]
const mid=45.75,half=4.77
export function drumEye(b,face,width){
  const sw=face===3
  // Exposure of Jebulon's stone in the SW surround. Most of the dark
  // upper reveal is already shaded in this particular source photograph.
  const m=tex('drum',0xffffff,null,sw?1.59:1)
  const perimeter=[[-width/2,-half],[width/2,-half],[width/2,half],[-width/2,half]]
  // Connect the rectangular field to the annular mouldings. Include
  // each corner explicitly so adjacent sides have no open triangles.
  const angles=[]
  for(let i=0;i<4;i++){
    const [z,y]=perimeter[i],[a,c]=perimeter[(i+1)%4]
    const t=Math.atan2(y,z),end=Math.atan2(c,a)+(i===3?Math.PI*2:0)
    const count=Math.round(9*(end-t))
    for(let k=0;k<count;k++)angles.push(t+(end-t)*k/count)
  }
  let prev
  const closed=face===4
  const center=[2.424,mid,0]
  for(const angle of [...angles,angles[0]]){
    const c=Math.cos(angle),s=Math.sin(angle)
    const r=Math.min(width*.5/Math.abs(c),half/Math.abs(s))
    const plane=v=>[.5+c*v/width,.5+s*v/(2*half)]
    const points=[[[0,mid+s*r,c*r],plane(r)]]
    for(const [x,v,u,y,a,t]of ring){
      // The green and white inlay is a single plane. A second centre on
      // the outermost ring would bow the two innermost vertical borders.
      points.push([[x,mid+v*s,v*c],sw&&x===0?plane(v):[(u+a*c)/1060,1-(y-t*s)/470]])
    }
    if(prev){
      for(let j=1;j<points.length;j++){
        const face=[prev[j-1],prev[j],points[j],points[j-1]]
        b.surface(face.map(p=>p[0]),m,face.map(p=>p[1]),j===1?1.011:1.063)
      }
      const p=prev.at(-1),q=points.at(-1)
      b.surface([p[0],q[0],center],closed?0x161619:m,[p[1],q[1],[487/1060,1-289/470]],sw?.672:.731)
    }
    prev=points
  }
  if(!closed)b.close(()=>{
    // Vertical and horizontal panes in flankF_110. The closed western
    // oculus behind the nave has no photographic reflection of the sky.
    if(sw){
      // The axis of the support grid is off-centre. Position its bars
      // over the same ironwork visible at the back of the splayed ring.
      const span=d=>2*Math.sqrt(2.587**2-d*d)
      for(const u of [407.3,456,500.15,551.95]){
        const d=(u-487)*2.587/113
        b.box(2.404,mid,d,.027,span(d),.041,coal)
      }
      for(const v of [254.5,312.6,372.8]){
        const d=(289-v)*2.587/105
        b.box(2.382,mid+d,0,.027,.039,span(d),coal)
      }
      return
    }
    for(let k=-2;k<=2;k++){
      const d=k*1.053,w=2*Math.sqrt(2.589**2-d*d)
      b.box(2.396,mid,d,.045,w,.039,coal)
      b.box(2.396,mid+d,0,.045,.039,w,coal)
    }
  },2)
}

const lower=50.496,upper=56.596
export function frieze(b,i,w){
  const west=i===4
  // The W course has a projecting masonry end on the left. Only the SW
  // photograph has a square opening on the right between the corbels.
  const key=west?'brickworkWestF':'brickworkF'
  const m=tex(key,0xffffff,([,y,z])=>[.5+z/w,(y-lower)/(upper-lower)],west?1.117:1.086)
  b.wall(-.039,lower,0,w,upper-lower,m)
  if(west){
    // Keep the short returns of the western pier in the brick sample
    // rather than stretching the front's last column of pixels.
    const cap=tex(key,0xffffff,([x,y,z])=>[(z/w+.5)+.038*(x+.588),(y-lower)/(upper-lower)],1.105)
    b.box(-.308,53.64,-w*.46,.558,5.944,w*.071,cap)
  }
  const key2=west?'gutterWestF':'domeCourse'
  const gutter=tex(key2,0xffffff,([,y,z])=>[.5+z/w,(y-56.594)/1.642],west?1.24:1.094)
  b.wall(-.087,56.594,0,w,1.642,gutter)
  b.close(()=>{
    if(west){
      for(let j=0;j<11;j++){
        const z=((80+j*51.45)/740-.5)*w
        b.box(-.273,53.691,z,.483,.35,.501,m)
      }
      for(const sign of [-1,1])for(let j=0;j<7;j++){
        const z=sign*(.927+j*1.316)
        b.beam([-.128,57.026,z],[-.319,58.01,z],.173,gutter,.237,[0,0,1])
      }
    }else{
      for(let j=0;j<12;j++){
        const z=(.5-(j+.5)/12)*w
        b.box(-.298,54.029,z,.546,.416,.542,m)
      }
    }
    b.box(-.115,56.557,0,.362,.077,w,ash)
    b.box(-.114,56.684,0,.413,.098,w,ivory)
    b.box(-.148,58.132,0,.312,.078,w,0x797467)
  })
}

// The ballatoio built on the SE side of the drum. Eleven openings lie
// between two projecting corner bays. There is an additional small arch
// on each return. Zairon, Esterno Coro Est 04, upper edge of the frame.
const alabaster=0xf3efe8
const ballBase=54.116,ballSpring=55.486,ballLintel=56.647,step=1.641
const stations=[739,772,803,834,866,898,930,963,995,1028,1062]
function bay(b,x,z,pitch,returning=false){
  const r=returning?.491:.548,depth=.398
  const wall=pitch/2-r,h=ballSpring-ballBase
  for(const side of [-1,1]){
    b.box(x+depth/2,ballBase+h/2,z+side*(r+wall/2),depth,h,wall,alabaster)
    b.box(x+.157,ballSpring-.029,z+side*(r+wall/2),.484,.067,wall+.044,cream)
  }
  // Cut the arch all the way through to the shaded passage.
  let prev
  for(let k=0;k<=12;k++){
    const a=Math.PI*k/12,y=ballSpring+r*Math.sin(a),u=z+r*Math.cos(a)
    const p=[[x,y,u],[x,ballLintel,u],[x+depth,ballLintel,u],[x+depth,y,u]]
    if(prev){
      b.surface([prev[0],prev[1],p[1],p[0]],alabaster)
      b.surface([prev[2],prev[3],p[3],p[2]],ivory)
      b.surface([prev[3],prev[0],p[0],p[3]],cream,null,.64)
    }
    prev=p
  }
  for(const side of [-1,1])b.box(x+.202,(ballSpring+ballLintel)*.5,
    z+side*(r+.5*wall),.409,ballLintel-ballSpring+.015,wall+.013,alabaster)
  b.close(()=>{
    b.ring(x-.009,ballSpring,z,r+.093,r+.096,.099,.067,cream,12,0,Math.PI)
    b.ring(x-.076,ballSpring,z,r+.081,r+.083,.035,.053,ivory,12,0,Math.PI)
  })
}
function upperRail(b,x,z,w,count){
  b.box(x+.147,56.753,z,.545,.226,w,ivory)
  b.box(x+.16,56.904,z,.443,.114,w,alabaster)
  b.box(x+.154,57.612,z,.511,.097,w,alabaster)
  const gap=w/count
  for(let j=0;j<=count;j++)b.box(x+.163,57.252,z+(j-count/2)*gap,.256,.65,.284,alabaster)
  b.close(()=>{
    for(let j=0;j<count;j++)for(let i=0;i<5;i++){
      const u=z+(j-count/2)*gap+.143+(i+.5)*(gap-.286)/5
      b.lathe(x+.151,u,[[56.952,.094],[57.093,.072],[57.227,.084],
        [57.447,.041],[57.544,.081],[57.567,.083]],cream,6)
    }
  })
}

export function ballatoio(b,w){
  const span=11*step
  b.wall(-.147,50.501,0,w,2.077,tex('baccioSwagF',0xffffff,null,1.193))
  b.box(-.076,50.509,0,.437,.16,w,cream)
  b.box(-.18,52.553,0,.69,.162,w+.274,ivory)
  b.box(-.37,52.704,0,.993,.18,w+.496,cream)
  b.box(-.519,52.893,0,1.444,.216,w+.937,0x988d7f)
  b.box(-.807,53.183,0,2.018,.378,span+.216,ivory)
  b.box(-.893,53.448,0,2.187,.167,span+.152,alabaster)
  b.box(-.858,53.736,0,2.008,.415,span+.138,cream)
  b.box(-.884,54.021,0,2.071,.201,span+.125,ivory)
  b.wall(-1.927,53.592,0,span,.536,tex('baccioSillF',0xffffff,null,1.225))
  // In the museum's cast, heads of lions support the festoons and
  // cherubim appear between them. The original front is photographed.
  b.close(()=>{
    for(const x of [792,860,934,1007]){
      const z=((x-716)/371-.5)*w
      b.box(-.209,51.413,z,.175,.739,.614,ivory)
      b.wall(-.308,51.038,z,.652,.779,tex('baccioLionF',0xfffbf7,null,1.14))
    }
  })
  b.wall(-.067,54.118,0,w,2.526,0x2e2621)
  for(let j=-5;j<=5;j++){
    const mid=stations[j+5]
    const back=tex('baccioStoneF',0x938780,([,y,z])=>[
      (mid-725+(z-j*step)*7.52)/354,.113+.633*(y-54.124)/2.41])
    b.wall(-.092,54.124,j*step,step+.009,2.41,back)
    bay(b,-1.864,j*step,step)
  }
  upperRail(b,-1.884,0,span,11)
  for(const side of [-1,1]){
    const mid=side*(span*.5+1.117)
    b.box(-.562,51.661,mid,.856,2.294,2.17,ivory)
    b.wall(-.996,50.614,mid,2.166,1.918,tex('baccioFaceF'))
    b.ring(-1.003,51.55,mid,.628,.605,.09,.05,cream,24)
    b.ring(-1.005,51.55,mid,.427,.436,.046,.04,ivory,20)
    b.box(-.631,50.592,mid,.99,.159,2.279,cream)
    b.box(-.974,52.813,mid,1.793,.403,2.299,cream)
    b.box(-1.131,53.179,mid,2.331,.339,2.367,ivory)
    b.box(-1.198,53.405,mid,2.622,.147,2.468,cream)
    b.box(-1.209,53.792,mid,2.497,.677,2.311,ivory)
    b.wall(-2.47,53.592,mid,2.292,.52,tex('baccioSillF',0xffffff,([,y,z])=>[.44+(z-mid)/span,(y-53.592)/.52]))
    bay(b,-2.404,mid,2.253)
    upperRail(b,-2.437,mid,2.253,1)
    b.box(-2.02,55.364,side*(span/2-.066),.594,2.545,.224,cream)
    b.frame(-1.277,mid+side*1.052,-side*Math.PI/2,()=>{
      bay(b,-.1,0,1.914,true)
      upperRail(b,-.136,0,2.07,1)
    })
  }
}
