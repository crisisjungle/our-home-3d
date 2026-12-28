// The stepped screen at the end of the nave is set back from the
// perforated tracery. Local +Z here points east, +X points north.
// DC110 and Z44 see the same tablet from the central walk.
import * as T from 'three'
import {TAU,marble,trim,lintel,shade,METAL,CARVE,CAND} from './stone.js'
import {screenAxis} from './west-ridge.js'
import {panel} from './finials.js'
import {photographed} from './nave-roof.js'
import {pitchedHeight} from './nave-frame.js'

const front=1.914,shoulder=48.741,crown=49.864,head=50.639,hip=49.756
const signs=[-1,1],frame=0x777068,frameLit=0xc4bdb0,pipe=0x434042
const black=0x282729,cover=0xe4dfd2
const near=1.948,outer=2.07,width=2.107,wing=3.106

function wall(b){
  const solid=(l,r,y,t,d,f,col=marble)=>b.box((l+r)/2,(t+y)/2,(d+f)/2,r-l,t-y,f-d,col,CAND)
  const rim=(l,r,y,t,z)=>[[l,t,z],[r,t,z],[r,y,z],[l,y,z]]
  const east=(l,r,y,t,z,tag)=>panel(b,tag,rim(l,r,y,t,z))
  const bevel=(a,c,col)=>{
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      b.face(a[j],c[j],c[k],a[k],col,CARVE)
    }
  }
  // Heel and ledges. The east-facing courses have three recesses.
  solid(-1.964,1.964,45.68,47.786,.897,front)
  solid(-1.988,1.988,47.653,47.764,1.08,front+.043,lintel)
  solid(-1.971,1.971,47.731,47.796,1.08,front+.068)
  solid(-.777,.777,47.78,crown,1.157,1.79,lintel)
  solid(-.777,.777,49.723,crown,1.787,front)
  solid(-.777,.777,47.763,47.83,1.787,front)
  for(const s of signs){
    const span=(a,c,y,t,f=front,col=marble)=>solid(s>0?a:-c,s>0?c:-a,y,t,1.789,f,col)
    span(.629,.777,47.824,49.725)
    solid(s>0?.777:-1.964,s>0?1.964:-.777,47.761,shoulder,1.085,1.789,lintel)
    span(.777,1.964,48.598,shoulder)
    span(.777,1.964,47.765,47.834)
    span(1.803,1.964,47.83,48.598)
    span(.777,.914,47.83,48.598)
    for(const y of [47.992,48.205,48.461]){
      const mid=1.358*s
      b.box(mid,y-.02,1.793,.75,.014,.017,shade,CARVE)
    }
    const x=1.358*s
    bevel(rim(x-.445,x+.445,47.834,48.598,front),rim(x-.355,x+.355,47.874,48.494,1.799),lintel)
    if(b.level){
      east(x-.359,x+.359,47.872,48.498,1.802,s<0?'left':'right')
      east(s*.703-.069,s*.703+.069,47.831,49.724,front+.001,'curb')
      east(s*1.881-.077,s*1.881+.077,47.833,48.593,front+.001,'edge')
      east(x-.583,x+.583,48.601,shoulder-.004,front+.001,'rim')
      for(const y of [48.458,49.168,49.59]){
        b.box(.706*s,y,front,.136,.006,.006,shade,CAND)
      }
    }
  }
  bevel(rim(-.629,.629,47.83,49.724,front),rim(-.475,.475,47.846,49.598,1.792),lintel)
  if(!b.level)return
  east(-.775,.775,49.729,crown-.002,front+.001,'rim')
  // The inner stone sits proud of the deep bevel, with a narrow second
  // step and an independent black plate. Its fixing studs catch the sun.
  solid(-.426,.426,47.855,49.551,1.785,1.814)
  bevel(rim(-.426,.426,47.855,49.551,1.814),rim(-.395,.395,47.877,49.53,1.855),trim)
  if(b.level===1){
    photographed(b,'west',rim(-.409,.409,49.014,49.791,1.856).reverse(),0xffffff,0,1,0,1)
    east(-.395,.395,47.876,49.011,1.857,'panel')
  }else{
    east(-.396,.396,47.876,49.53,1.856,'panel')
    b.box(-.004,49.279,1.864,.42,.322,.019,pipe,METAL)
    east(-.211,.203,49.118,49.44,1.875,'tablet')
    for(const sign of signs)for(const y of [49.133,49.429]){
      b.rod([.158*sign,y,1.875],[.158*sign,y,1.884],.0076,frameLit,6,.005,METAL)
    }
  }
  for(const [h,t,w] of [[46.79,.202,1.989],[47.094,.075,1.921],[47.182,.084,1.89],
    [47.344,.089,1.916],[47.623,.036,1.956]]){
    solid(-w,w,h,h+t,1.157,front+.039,t<.1?trim:lintel)
  }
}

function bars(b){
  const post=(x,y,t,d,r=.026)=>b.box(x,(y+t)*.5,d,r,t-y,r,frame,METAL)
  const cross=(a,c,w=.024,d=.024,tint=frame)=>b.band([a.slice(0,2),c.slice(0,2)],a[2],w/2,d,tint,METAL)
  post(0,crown,head,near,.032)
  cross([-width,head,near],[width,head,near],.025,.042)
  cross([-.778,crown+.008,near],[.778,crown+.008,near],.019,.034)
  for(const s of signs){
    const a=s*.776,u=s*width,v=s*wing
    post(a,shoulder,head,near)
    post(s*1.947,shoulder,head,near,.041)
    post(u,pitchedHeight(u),head,near,.041)
    post(v,pitchedHeight(v),hip,outer,.038)
    cross([a,shoulder+.012,near],[u,shoulder+.012,near],.027,.036)
    b.rod([u,head,near],[v,hip,outer],.021,frame,4,.021,METAL)
    b.rod([u,hip,near],[v,hip,outer],.023,frameLit,4,.023,METAL)
    b.rod([v,hip,outer],[v,hip,.458],.022,frame,4,.023,METAL)
    b.rod([v,hip,.458],[v,46.213,.458],.019,frame,4,.019,METAL)
    b.rod([u,shoulder,near],[u,shoulder,.481],.017,frame,4,.017,METAL)
    if(b.level===2){
      for(const y of [shoulder+.019,head-.016])for(const x of [a,u]){
        b.rod([x,y,near+.015],[x,y,near+.032],.007,frameLit,6,.008,METAL)
      }
      for(let j=0;j<32;j++){
        const x=s*(.044+j*.064)
        b.pin(x,head+.01,near,.035,.0014,.001,pipe,3,METAL)
      }
    }
  }
}

function instruments(b){
  // Two adjustable circular floodlights tilt towards the crest. The
  // white housing is in front of the tie bar, clear of the stone.
  b.pin(0,crown,2.073,1.006,.024,.018,pipe,8,METAL)
  b.box(0,crown+.022,2.06,.202,.037,.169,pipe,METAL)
  b.rod([0,head,1.894],[0,head,2.307],.021,pipe,6,.022,METAL)
  b.shaft(0,head,2.298,[[-.113,.006],[-.102,.047],[-.062,.078],[-.006,.089],
    [.032,.094],[.052,.093],[.068,.081]],12,black,0,METAL)
  b.shaft(0,head,2.298,[[.051,.125],[.066,.123],[.134,.111],[.188,.098],[.203,.081],
    [.219,.061],[.223,.041],[.277,.037],[.277,0]],14,cover,0,METAL)
  b.rod([0,head-.044,2.343],[0,head-.044,2.395],.034,pipe,10,.029,METAL)
  b.rod([0,head-.044,2.392],[0,head-.044,2.41],.016,black,8,.015,METAL)
  for(const s of signs){
    const x=.187*s,y=50.15
    b.rod([.015*s,crown,2.042],[x,y,2.108],.014,frame,5,.012,METAL)
    b.rod([x,crown,2.11],[x,y-.068,2.109],.009,pipe,4,.011,METAL)
    const end=[x,y,2.229]
    b.rod([x,y+.103,2.105],end,.062,frame,12,.106,METAL)
    b.rod(end,[x,y-.012,2.245],.108,cover,16,.106,METAL)
    b.rod([x,y-.014,2.247],[x,y-.017,2.251],.092,0x736c52,16,0,METAL)
  }
  if(b.level!==2)return
  // Coils hang from the southern corner in Z44. Northerly struts are bare.
  for(let j=0;j<3;j++){
    const row=[]
    for(let i=0;i<=21;i++){
      const a=TAU*i/21
      row.push([-2.04+(.071+.006*j)*Math.cos(a),head-.048+.067*Math.sin(a),2.004+.007*j+.035*Math.cos(a)])
    }
    b.sweep(row,row.map(()=>.0048),j===1?0x42735a:pipe,METAL,5,1)
  }
}

export function ridgeEnd(b){
  b.repeat('西端露台石屏',0,0,screenAxis,Math.PI/2,t=>{
    wall(t)
    if(!t.level)return
    bars(t)
    instruments(t)
  })
}

// A single semi-transparent, mipmapped screen for all seven wire panels.
// A solid stone mesh here would seal the openings and cast a solid shadow.
export function wireScreen(){
  const size=64,pixels=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const n=(y*size+x)*4
    pixels[n]=pixels[n+1]=pixels[n+2]=255
    pixels[n+3]=x<5||y<5?225:0
  }
  const texture=new T.DataTexture(pixels,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.minFilter=T.LinearMipMapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.anisotropy=4
  texture.needsUpdate=true
  const points=[],uv=[],indices=[]
  function cell(a,c,lo,topA,topB,zA,zB){
    const i=points.length/3
    for(const [x,y,z,u] of [[a,lo,zA,0],[c,lo,zB,1],[c,topB,zB,1],[a,topA,zA,0]]){
      points.push(z,y,screenAxis-x)
      uv.push(u*Math.hypot(c-a,zB-zA)/.014,(y-lo)/.014)
    }
    indices.push(i,i+1,i+2,i+2,i+3,i)
  }
  cell(-.772,.772,crown,head,head,near,near)
  for(const s of signs){
    const x=s*width,v=s*wing
    cell(s*.778,x,shoulder,head,head,near,near)
    cell(x,v,46.235,head,hip,near,outer)
    cell(v,v,46.193,hip,hip,outer,.457)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const mat=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,depthWrite:false,color:0x292723})
  mat.forceSinglePass=true
  const screen=new T.Mesh(geometry,mat)
  screen.name='西端露台细铁网'
  return screen
}
