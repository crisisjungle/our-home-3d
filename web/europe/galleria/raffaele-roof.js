// Outer shell. Perimeter in the same DBT projection as the surrounding
// ground. The dual pitch is documented by the CEI. Slopes and eaves are
// inferred from the internal vaults and the photographed west gable.
import {TILE,RIDGE,LEAD,STONE,PLASTER,IRON,PANE,tone} from './stone.js'
import {churchFrame} from './raffaele.js'
import {start,axis,bay} from './hall-stone.js'
import parcel from './via.json' with {type:'json'}

function tiles(f,p,scale){
  f.q(p,null,0xefd4c8,TILE,p.map(([x,y,z])=>[-z,x*scale]))
}
function hip(f,x,y,z0,z1,r,col,kind){
  for(let j=0;j<5;j++){
    const p=(i,z)=>[x+r*Math.cos(i*Math.PI/5),y+r*Math.sin(i*Math.PI/5),z]
    f.q([p(j,z0),p(j,z1),p(j+1,z1),p(j+1,z0)],null,col,kind,
      [[0,0],[z1-z0,0],[z1-z0,1],[0,1]])
  }
}
export function churchCover(b){
  const f=churchFrame(b)
  const ring=parcel.church.map(([x,z])=>[(x-f.x)*f.ax+(z-f.z)*f.az,-(x-f.x)*f.az+(z-f.z)*f.ax])
  // The cadastre has a notch along the north service wall. Clip the
  // service roofs to the raised chancel, leaving the full interior clear.
  for(const k of [0,1,2,3,5,6,7]){
    let [x,z]=ring[k],[u,v]=ring[k+1]
    if(k===3)u=-3.514
    if(k===5)x=-3.514
    const s=k<=3?-1:1
    const a=v=>7.803-(Math.abs(v)-3.557)*.259
    const y=a(x),h=a(u)
    f.q([[x,.001,z],[u,.001,v],[u,h,v],[x,y,z]],null,0xd0bba0)
    if(k!==3&&k!==5){
      const xx=3.51*s
      tiles(f,[[x,y,z],[u,h,v],[xx,7.812,v],[xx,7.812,z]],1.033)
    }else if(k===5){
      tiles(f,[[3.476,7.821,-27.21],[3.476,7.821,v],[u,h,v]],1.033)
    }
    if(k===1||k===3||k===5)continue
    const a0=[x,y-.164,z],a1=[u,h-.164,v]
    f.q([a0,a1,[u,h,v],[x,y,z]],null,0x978371)
  }
  for(const s of [-1,1]){
    const x=3.524*s,p=s*3.749
    // Exterior reveals and leaded frames back the ten clerestory lights.
    const a=f.child(x,s>0?-.439:-27.226,x,s>0?-27.226:-.439)
    a.panel(s<0?0:a.w-6.781,0,s<0?6.781:a.w,7.573,0,null,PLASTER)
    for(const [v,w]of [[7.567,8.095],[9.678,10.514]])a.panel(0,v,a.w,w,0,null,PLASTER)
    const bays=Array.from({length:5},(_,j)=>axis(j)+bay*.5)
    if(s<0)bays.reverse()
    for(let j=0;j<bays.length;j++){
      const c=s>0?bays[j]-.439:27.226-bays[j]
      const u=j===0?0:c-bay/2,v=j===4?a.w:c+bay/2
      a.opening(u,v,8.066,9.697,c,8.226,1.255,0,-.066,PLASTER,null,null,16)
      a.arch(c,8.225,1.244,1.348,-.025,.061,STONE,16)
      for(let n=0;n<16;n++){
        const p=i=>[c+1.26*Math.cos(i*Math.PI/16),8.226+1.26*Math.sin(i*Math.PI/16),-.018]
        a.q([[c,8.226,-.018],p(n),p(n+1)],null,0x988669,PANE)
      }
      for(const m of [-.414,.414])a.block(c+m-.043,c+m+.043,8.201,9.426,-.041,.014,IRON)
      a.block(c-1.325,c+1.325,8.089,8.259,-.059,.104,STONE)
    }
    a.band(10.322,.116,.118,.171,STONE)
    a.band(10.406,.113,.213,.312,PLASTER)
    tiles(f,[[0,12.724,-.391],[0,12.724,-27.416],[p,10.529,-27.416],[p,10.529,-.391]],1.16)
    f.q([[0,12.724,-27.225],[x,10.506,-27.225],[0,10.506,-27.225]],null,PLASTER)
    const edge=ring[s<0?0:ring.length-1][0]
    f.q([[x,6.534,-.446],[edge,6.534,-.446],[edge,7.114,-.446],[x,7.81,-.446]],null,0xd3bfa7)
    f.q([[x,6.765,-.423],[s*3.241,6.747,-.414],[s*3.241,10.691,-.414],[x,10.604,-.423]],null,PLASTER)
    f.q([[0,12.724,-.433],[s*3.513,10.631,-.433],[0,10.631,-.433]],null,PLASTER)
    hip(f,p,10.491,-27.407,-.436,.087,0x645c52,LEAD)
    if(s<0)f.panel(-3.529,-.001,-2.798,7.828,-20.793,null,PLASTER)
  }
  f.panel(-3.533,0,3.533,10.509,-27.225,null,PLASTER)
  hip(f,0,12.694,-27.447,-.399,.137,0xb77451,RIDGE)
}
