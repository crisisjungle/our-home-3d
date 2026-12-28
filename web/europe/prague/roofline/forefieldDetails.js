import * as T from 'three'
import {lerp,dist,mix} from '../vitus/mesh.js'
import {court10,court12} from './roofYards.js'
import {lights12} from './lights12.js'
import {lights10} from './lights10.js'
import {flues} from './flues.js'
import {pair10,pair12} from './cornices.js'
import {shade} from './slopes.js'
import {slate,zinc,tarnish,mv,porcelain,july} from './apron.js'

function silhouette(b,pair){
  const {street,horizontal,vertical,profile,edge,w}=pair
  const long=pair===pair10
  const base=long?203:297
  const wall=x=>long?mix(-.612,-.294,Math.min(1,x/371)):-1.093+.122*x/w
  const rear=(x,y,d=0)=>street(horizontal(x),vertical(y),wall(x)+d)
  const poly=[...profile,[w,base],[0,base]]
  const pts=poly.map(([x,y])=>new T.Vector2(x,y))
  // The rear is visible from both tower viewpoints. Triangulate the
  // volutes with their overhanging returns instead of filling a rectangle.
  const index=T.ShapeUtils.triangulateShape(pts,[])
  for(const tri of index){
    const q=tri.map(i=>poly[i])
    const uv=q.map(([x,y])=>long?july(960+(x/w)*77,2668+221*y/base):july(1122+(x/w)*22,2335+37*y/base))
    b.face('fore',...q.map(([x,y])=>rear(x,y)),null,long?[1.36,1.09,.983]:[1.41,1.44,1.51],uv)
  }
  for(let i=1;i<poly.length+1;i++){
    const a=poly[i-1],c=poly[i%poly.length]
    const [x0,y0]=a,[x1,y1]=c,x=(x0+x1)*.5,y=(y0+y1)*.5
    const curve=long&&(x<274||x>397)&&y<129
    const zincTop=long?curve&&y<43:y<69
    const stone=long&&x>286&&x<389&&y<129
    const underside=y>base-1
    const horizontalRun=Math.abs(x1-x0)
    const count=Math.max(1,Math.ceil(horizontalRun/40))
    let first,last
    const at=(s,t,lift=0)=>{
      const x=mix(x0,x1,s),y=mix(y0,y1,s)
      const front=edge(x,y,zincTop?.087:.06)
      return mv(lerp(front,rear(x,y,-.016),t),lift)
    }
    if(curve||zincTop||(!stone&&!underside)){
      // The bright metal on the two bowed cornices and the black strip
      // beside them are taken from their respective positions on V0.
      const uv=long?zincTop?
        (s,t)=>porcelain(1165+48*t,2558+x/692*56+5*s):
        (s,t)=>porcelain(1192+23*t,2483+8*s):
        (s,t)=>porcelain(1211+13*t,2316+x/483*11+2*s)
      b.grid('fore',count,1,(s,t)=>at(s,t),uv,
        zincTop?(long?1.438:1.146):long?1.35:1.05)
      if(y<base-4){
        first=at(0,0,.009);last=at(1,0,.009)
        if(dist(first,last)>.016)b.line('trim',first,last,zincTop?.014:.009,5,zincTop?zinc:tarnish)
        if(zincTop)b.line('trim',at(0,1,.008),at(1,1,.008),.012,5,slate)
      }
    }else if(stone){
      b.grid('fore',1,1,(s,t)=>at(s,t),(s,t)=>porcelain(1212+9*t,2280+5*s),1.05)
    }else b.grid('trim',count,1,(s,t)=>at(s,t),null,tarnish)
  }
  // The cap of the vase lies just outside the rectified elevation.
  // The dark neck, lip and ball remain measurable in V0 and L20.
  if(!long){
    const [x,h,z]=edge(237,2,-.14)
    b.lathe('trim',x,h,z,[[-.017,.127],[.038,.143],[.057,.15],[.067,.18],
      [.096,.173],[.125,.119],[.131,.084],[.18,.078],[.214,.049],[.231,.003]],16,shade(0x94816a))
    for(const [x0,x1] of [[179,208],[268,297]]){
      const crown=s=>mv(edge(mix(x0,x1,s),2,.017),.056*Math.sin(s*Math.PI))
      b.grid('trim',10,1,(s,t)=>lerp(crown(s),rear(mix(x0,x1,s),2),t),null,zinc)
      b.grid('trim',10,1,(s,t)=>lerp(mv(edge(mix(x0,x1,s),2,.017),-.006),crown(s),t),null,shade(0xe0d5c0))
    }
  }
  const trough=[]
  for(let j=0;j<=32;j++){
    const x=w*j/32
    trough.push(edge(x,long?184:269,.073))
  }
  b.rail('trim',trough,long?.049:.034,8,long?tarnish:slate)
  if(long){
    // The centre rain head follows the real kink in the gutter. The
    // small horizontal shift below it is visible in the street picture.
    const chain=[[293,178],[298,187],[303,208]].map(([x,y])=>edge(x,y,.128))
    // The wall surface already shows the pipe. Only model the projecting
    // head and the upper elbow here, above the eaves.
    b.rail('trim',chain,.058,7,tarnish)
    const [x,h,z]=chain[0]
    b.lathe('trim',x,h-.176,z,[[0,.061],[.042,.102],[.144,.136],[.162,.154],
      [.194,.146],[.194,.118],[.138,.1]],10,slate)
  }
  return index.length
}

export function forefieldDetails(b,g){
  const long=g.id===77921
  if(long)court10(b)
  else court12(b)
  return {back:silhouette(b,long?pair10:pair12),...(long?{...flues(b,g),...lights10(b,g)}:lights12(b,g))}
}
