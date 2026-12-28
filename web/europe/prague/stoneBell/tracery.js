// Six glazed openings on the square. GHMP's sketch on p. 9 records
// the two lancets, two small rosettes, a trefoil and one larger quatrefoil.
// The upper register uses triangles in place of the lower pair of circles.
import {webbing} from './head.js'
import {tex,PI,TAU} from '../../domes/stonework.js'
import {archPoint,mix} from '../../tyn/masonry.js'
import fit from './survey.json'

export const wallPhoto=tex('bellFront',0xffffff,([,y,z])=>[(86+z*100)/1350,1-(29.5-y)/22.7])
export const chip=(x,y,w,h,uplift=1)=>tex('bellDetail',0xffffff,(_,j)=>
  [(x+(j===1||j===2?w:0))/1024,1-(y+(j<2?h:0))/1024],uplift)
export function panel(B,x,z0,z1,y0,y1,m=wallPhoto){
  if(z1>z0+.001&&y1>y0+.001)B.wall(x,y0,(z0+z1)*.5,z1-z0,y1-y0,m)
}
export const cut=0xdbcaac,pale=0xe6d7b7,old=0xa38c6e,returnStone=0xb9a284
const lead=0x383632,base=0xb8a383
export const framePoint=(u,y,z,r,h,k=.982)=>{
  const [dx,dy]=archPoint(u,r,h,k)
  return [y+dy,z+dx]
}
// Keep moulding steps and their shadows even when viewed from the side.
export function mould(B,y,z,r,h,bands,k=1.04,steps=28){
  for(let i=1;i<bands.length;i++){
    const [a,d]=bands[i-1],[b,e,m]=bands[i]
    B.grid(steps,1,(s,t)=>[mix(d,e,t),...framePoint(s,y,z,r+mix(a,b,t),h+mix(a,b,t),k)],m)
  }
}
export function above(B,y,z,r,h,cap,m=wallPhoto,k=1.04,depth=0){
  B.grid(28,1,(s,t)=>{
    const [a,u]=framePoint(s,y,z,r,h,k)
    return [depth,mix(a,cap,t),u]
  },m)
}
function tracery(B,y,z,r,upper,h){
  const key=y+1.827
  webbing(B,key,z,r,h,upper,returnStone,0xd5c4a6)
  // A leaded frame is visible through each lancet all the way up
  // to the carved leaves, recessed behind the jamb by 16 to 25 cm.
  for(const side of [-1,1]){
    const m=z+r*.5*side
    const keystone=(u,inc=0)=>framePoint(u,key,m,.485*r+inc,.386*h/1.239+inc,1.15)
    B.rail(24,t=>[.069,...keystone(t)],.043,cut,.109,[1,0,0])
    for(const s of [-1,1]){
      const small=t=>{
        const a=s*t*1.25
        return [.082,key+.036+.189*Math.sin(Math.abs(a)),m+s*r*.478-s*.22*(1-Math.cos(a))]
      }
      B.rail(10,small,.033,cut,.097,[1,0,0])
      const point=small(1)
      // Cusp that climbs to the tip of the little lancet.
      B.rail(10,t=>[.083,mix(point[1],key+.365*h/1.239,t),mix(point[2],m,t*t)],
        .028,cut,.094,[1,0,0])
    }
    B.close(()=>{
      B.rail(18,t=>[.024,...keystone(t,.007)],.022,pale,.027,[1,0,0])
      B.beam([.183,key+.012,m-.255],[.183,key+.012,m+.255],.047,lead,.04)
      B.beam([.186,y+.89,m-.255],[.186,y+.89,m+.255],.056,lead,.046)
      B.beam([.187,y+.04,m],[.187,key+.26,m],.013,0x48463c,.017)
      for(let j=1;j<=10;j++)B.beam([.188,y+.184*j,m-.257],[.188,y+.184*j,m+.257],.009,0x70675c,.016)
    },2)
  }
}
function window(B,i,z,sill,top,r,cap){
  const spring=sill+1.827,span=top-spring
  const R=r+.274
  above(B,spring,z,R,span+.274,cap)
  // Casting in the split head follows the depth steps on plate 117.
  const bands=[[0,.275],[0,.128,0x8c765b],[.031,.032,old],
    [.088,.076,cut],[.134,.153,base],[.166,.051,cut],[.213,.008,returnStone],
    [.226,-.054,cut],[.251,-.065,pale],[.274,0,returnStone]]
  mould(B,spring,z,r,span,bands)
  // The colour of the reflected glass depends on the window; the northern
  // light is darker than the two facing the open part of the square.
  const col=i===3?0:i===0?2:i%3===1?1:3
  const m=chip([8,114,220,326][col],280,90,249,col===0?1.115:.827)
  for(const s of [-1,1]){
    for(let j=1;j<bands.length;j++){
      const [v,d]=bands[j-1],[u,e,c]=bands[j]
      B.grid(1,1,(t,b)=>[mix(d,e,t),mix(sill,spring,b),z+s*(r+mix(v,u,t))],c)
    }
    for(const k of [0,.151]){
      const x=k?.035:.103
      pier(B,x,z+s*(r+k),sill,spring,k?.048:.043)
    }
    B.wall(.285,sill,z+.5*r*s,r+.006,spring-sill,m)
  }
  const glass=tex('bellDetail',col===0?0x968d81:0xd2ccc4,
    p=>[([8,114,220,326][col]+9+72*(p[2]-z+r)/(2*r))/1024,
        1-(351-24*(p[1]-spring)/span)/1024],.901)
  B.grid(28,1,(s,t)=>{
    const [a,z0]=framePoint(s,spring,z,r,span,1.04)
    return [.285,mix(spring,a,t),z0]
  },glass)
  B.box(.107,sill-.036,z,.48,.082,R*2+.067,returnStone)
  pier(B,.088,z,sill,spring,.06)
  tracery(B,sill,z,r,i>=3,span)
  // Thin triangular hood with its lobed recess high above each point.
  B.close(()=>{
    for(const side of [-1,1]){
      const a=[-.007,top-.23,z+side*.735],e=[-.014,top+1.63,z]
      B.beam(a,e,.038,old,.024,[1,0,0])
      B.beam([-.008,top+1.42,z+side*.073],e,.062,base,.057)
    }
    const q=top+.426
    B.rail(48,t=>{
      const v=t*TAU,u=2*PI/3,a=v-PI/2-u*Math.round((v-PI/2)/u)
      const d=.16*Math.cos(a)+Math.sqrt(Math.max(.00083,.0245-.0256*Math.sin(a)**2))
      return [-.024,q+d*Math.sin(v)*1.15,z+d*Math.cos(v)]
    },.036,returnStone,.046,[1,0,0])
  },1)
}
function pier(B,x,z,low,high,r){
  B.lathe(x,z,[[low,r*1.55],[low+.126,r*1.55],[low+.16,r],[high-.087,r],
    [high-.045,1.4*r],[high-.026,1.64*r],[high+.012,1.64*r]],cut,9)
  B.close(()=>{
    for(const [y,R]of [[low+.169,r*1.174],[high-.078,r*1.219],[high+.024,r*1.741]])
      B.cylinder(x,z,y-.016,y+.017,R,base,10)
  },2)
}
function tabernacle(B,z,lo,hi,upper){
  const y=lo+2.733,depth=.207,r=.387,h=.572
  const m=tex('bellFront',0xcac7bd,wallPhoto.uv)
  B.grid(8,4,(s,t)=>[depth,mix(lo,y,t),z+(2*s-1)*r],m)
  for(const s of [-1,1]){
    B.grid(1,1,(u,v)=>[depth*u,mix(lo,y,v),z+s*(r+.043-.043*u)],old)
    B.box(-.017,(lo+y)/2,z+s*.433,.087,y-lo,.045,old)
  }
  B.grid(16,1,(s,t)=>{
    const [v,u]=framePoint(s,y,z,r,h)
    return [depth,mix(y,v,t),u]
  },m)
  mould(B,y,z,r,h,[[0,depth],[.025,.029,0x877057],[.043,-.034,old],
    [.074,-.042,0xab9577],[.089,0,0x907963]],.982,16)
  above(B,y,z,r+.089,h+.089,hi,wallPhoto,.982)
  for(const s of [-1,1])panel(B,0,z+Math.min(s*.43,s*.476),z+Math.max(s*.43,s*.476),lo,y)
  // The sculptures are absent. Only the surviving bosses are modelled;
  // weathered edges and the original profiles remain visible in the photos.
  const v=lo+(upper?1.64:1.28)
  B.close(()=>{
    B.lathe(.019,z,[[v-.255,.033],[v-.173,.137],[v-.087,.162],[v-.066,.214],[v+.046,.236],[v+.094,.253]],0x927452,8)
    for(let j=-2;j<=2;j++){
      const a=j*.528
      B.bead(.021-.179*Math.cos(a),v+.014+.03*Math.sin(j),z+.181*Math.sin(a),.078,0xa08a6a,7,.096)
    }
  },1)
}
export function tiers(B){
  const [low,high,,lip]=fit.bands
  for(let k=0;k<2;k++){
    const [level,cap]=k?[high,lip-.266]:[low,high]
    const [sill,top]=fit.levels.slice(k*2,k*2+2)
    const r=fit.radius[k]
    const bays=fit.windows[k]
    const niches=k?[.976,4.328,7.581,10.815]:[1.009,4.319,7.532,10.829]
    let last=0
    for(let j=0;j<4;j++){
      const u=niches[j],end=u-.476
      panel(B,0,last,end,level,cap)
      tabernacle(B,u,level,cap,!!k)
      last=u+.476
      if(j===3)break
      const z=bays[j],start=z-r-.274
      panel(B,0,last,start,level,cap)
      last=z+r+.274
      panel(B,0,start,last,level,sill)
      window(B,j+3*k,z,sill,top,r,cap)
    }
    panel(B,0,last,11.989,level,cap)
  }
}
