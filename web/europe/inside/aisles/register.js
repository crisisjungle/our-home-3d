import {northLight,northTracery,courses} from './north-lights.js'
import ottone from './ottone.json' with {type:'json'}
// Veneranda Fabbrica window numbers, facing out from the nave.
// Width here includes the stone dividers. The vetrata catalogue also gives
// the total width of glass without the dividers (e.g. V07 2.17 m).
import plates from './windows.json' with {type:'json'}
import {trace15,trace16} from '../agnese/trace.js'
import {trace25} from '../tecla/trace.js'
const standard = [2.8,5.372,15.644,3]
const measured = [2.8,5.372,15.70,3]
const bertini = [2.8,5.477,15.49,3]
// Width, sill level, total height, lights. The eastern pair over
// the sacristies face rooms in the building and have no outdoor elevation.
const dimensions = {
  1:measured,5:measured,6:measured,7:bertini,
  9:[3.10,5.476,20.86,3], 10:[3.93,5.265,22.54,4],
  14:[3.93,5.265,22.54,4], 15:[3.20,5.476,21.50,3],
  16:[3.20,15.742,11.234,3],24:[3.20,15.742,11.234,3],
  25:[3.04,5.476,20.98,3],26:[3.93,5.29,22.49,4],
  30:[3.86,5.44,22.19,4],31:[3.10,5.476,20.86,3],
  32:bertini,34:bertini,35:[2.8,5.372,15.65,3],36:[2.8,5.372,15.78,3],
  37:bertini,38:bertini
}
// Distances down from the peak as fractions of the corrected photograph.
// The middle lights in most trifore have a higher lower opening. In the
// quadrifore the two middle lights share the same small quatrefoil.
const details = {
  // top of leaded field, outer and inner transoms, rose centre, rose radius / width
  1:[.165,.627,.548,.076,.217], 2:[.173,.654,.566,.082,.214],
  3:[.154,.584,.525,.065,.224], 4:[.138,.615,.528,.064,.227],
  5:[.209,.674,.596,.102,.234], 6:[.137,.671,.557,.062,.234],
  7:[.122,.627,.552,.055,.238], 8:[.139,.586,.486,.059,.217],
  9:[.181,.729,.652,.078,.254], 10:[.138,.703,.635,.069,.254],
  14:[.187,.738,.67,.086,.262], 15:[.1635,.77247,.71558,.07685,.357],
  16:[.242,0,0,.1154,.354],24:[.26,0,0,.13,.302],
  25:[.185,.7283,.6739,.0577,.302],26:[.155,.722,.677,.0645,.308],
  30:[.133,.689,.621,.066,.274],31:[.148,.738,.666,.061,.254],
  32:[.144,.634,.543,.061,.253],33:[.176,.676,.584,.072,.226],
  34:[.156,.684,.594,.081,.229],35:[.139,.594,.528,.054,.217],
  36:[.135,.624,.557,.054,.227],37:[.177,.564,.495,.081,.246],
  38:[.134,.611,.534,.057,.235],39:[.149,.614,.534,.0595,.235]
}
export const windows = Object.fromEntries(Object.entries(details).map(([key,detail])=>{
  const n=Number(key),[width,bottom,height,lights]=dimensions[n]||standard
  const [head,outer,inner,centre,radius]=detail
  const apex=bottom+height,step=width/lights,sacristy=n===16||n===24
  const rise=width*(sacristy?.845:lights===4?.805:.826)
  return [key,{n,width,bottom,height,lights,step,apex,rise,sacristy,
    plate:plates[key],head,outer,inner,centre,radius}]
}))

// X east, Z south. dx,dz is the horizontal direction to the viewer's right
// observed from the nave. ox,oz is the inward normal. Start the inside
// curve 0.06 m off the masonry. The outer grooves face the other way.
export const sites=[]
function put(n,x,z,dx,dz,externalX,externalZ){
  sites.push({n,x,z,dx,dz,ox:-dz,oz:dx,externalX,externalZ})
}
for(const s of [-1,1]){
  const south=s>0
  for(let i=0;i<8;i++){
    const x=6.4+9.6*i
    put(south?1+i:39-i,x,28.8*s,-s,0,x,29.76*s)
  }
  put(south?9:31,78.4,34.303*s,0,-1,78.391,34.303*s)
  put(south?10:30,83.2,38.4*s,-s,0,83.2,39.996*s)
  put(south?14:26,112,38.4*s,-s,0,112,39.996*s)
  put(south?15:25,116.8,34.303*s,0,1,116.809,34.303*s)
  put(south?16:24,116.8,24*s,0,1)
}

export function peak(s,w,rise){
  const half=w/2,r=(half*half+rise*rise)/w
  return Math.sqrt(Math.max(0,r*r-(Math.abs(s)*half+r-half)**2))
}
export function arch(x,base,w,rise,n=8){
  const half=w/2,r=(half*half+rise*rise)/w
  const a=Math.atan2(rise,r-half)
  return Array.from({length:n*2+1},(_,i)=>{
    const t=Math.min(i,2*n-i)*a/n
    return [x+(i<=n?-1:1)*(half+r*(Math.cos(t)-1)),base+r*Math.sin(t)]
  })
}
export function loop(x,y,r,n=24){
  return Array.from({length:n+1},(_,i)=>{
    const a=i*Math.PI*2/n
    return [x+r*Math.cos(a),y+r*Math.sin(a)]
  })
}

// The catalogue states V07's glass is 2.17 m wide. Keep that estimate
// where no other registration exists. V02 and V33–39 have distinct surveys.
export function naveLight(n){
  const measured=northLight(windows[n])
  if(measured)return {...measured,alignment:courses(measured)}
  const width=n===2?ottone.width:2.17
  return {...windows[n],width,step:width/3}
}

// Common centre lines for the exterior and interior. stone(path, depth,
// radius, shade) is implemented as raised mouldings on the outside and
// round shafts inside. Only the fine saddle bars disappear with distance.
export function tracery(b,stone,iron,level=2){
  if(b.north)return northTracery(b,stone,iron,level,arch,loop)
  const {width:w,height:h,bottom,lights:m,step,head,outer,inner,centre,radius,apex,rise}=b
  const nav=h<18,quad=m===4
  const down=f=>apex-h*f
  const r=w/2
  const ring=(d=0)=>[[-r-d,bottom],...arch(0,apex-rise,w+2*d,rise+d*1.08,level===2?12:6),[r+d,bottom]]
  stone(ring(.055),.119,.119,0)
  if(level)stone(ring(.127),.237,.061,2)
  const leg=Math.min(.101,step*.106)
  for(let j=1;j<m;j++){
    const x=step*j-r
    const hi=down(head)-.041
    stone([[x,bottom],[x,hi]],.109,leg,1)
    if(level>1)stone([[x,bottom],[x,hi]],.198,leg*.436,2)
  }
  if(!level)return
  if(b.n===25)return trace25(b,stone,iron,level)
  if(b.n===15)return trace15(b,stone,iron,level)
  if(b.n===16)return trace16(b,stone,iron,level)
  const ry=down(centre),rr=w*radius
  stone(loop(0,ry,rr,level===2?32:18),.12,step*.056,1)
  if(level===2){
    stone(loop(0,ry,rr+.076,36),.17,.032,2)
    if(b.n===26){
      // V26 (Borromeo). Five radial cusps, each enclosing a
      // quatrefoil, surrounding a small red oculus.
      stone(loop(0,ry,rr*.173,20),.148,.035,1)
      for(let j=0;j<5;j++){
        const a=(j+.5)*Math.PI*2/5
        const polar=(r,t)=>[r*rr*Math.sin(t),ry+r*rr*Math.cos(t)]
        const [cx,cy]=polar(.556,a)
        stone(loop(cx,cy,rr*.322,20),.152,.041,1)
        stone([polar(.9,a-.452),polar(.95,a),polar(.9,a+.452)],.138,.028,2)
        for(let i=0;i<4;i++){
          const d=a+i*Math.PI/2
          iron(loop(cx+.117*rr*Math.sin(d),cy+.117*rr*Math.cos(d),rr*.126,10),.073,.014)
        }
      }
    }
    if(b.n===39){
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2
        const nodes=Array.from({length:11},(_,i)=>{
          const t=i/10,r=rr*(.335+.55*Math.pow(Math.abs(t*2-1),1.4))
          return [r*Math.sin(a+t*Math.PI/2),ry+r*Math.cos(a+t*Math.PI/2)]
        })
        stone(nodes,.154,.021,1)
      }
    }
    // Three grouped circles on the projecting eastern and end windows.
    if([10,14,15,30].includes(b.n))for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3
      stone(loop(.535*rr*Math.sin(a),ry-.535*rr*Math.cos(a),.448*rr,15),.124,.029,1)
    }
    if(b.sacristy)for(let j=0;j<3;j++){
      const t=j*Math.PI*2/3
      const points=Array.from({length:15},(_,i)=>{
        const a=t+i*.176,rad=rr*(.925-.051*i)
        return [Math.sin(a)*rad,ry+Math.cos(a)*rad]
      })
      stone(points,.128,.049,1)
    }
  }
  for(let j=0;j<m;j++){
    const x=(j+.5)*step-r
    const mid=j>0&&j<m-1
    const dy=(mid?(b.n===24?.184:.076):0)*step
    const y=down(head)-dy+(!mid&&[26,39].includes(b.n)?step*.532:0)
    const yy=down(mid?inner:outer),thick=step*.049
    stone(arch(x,y,step*.83,step*.45,5),.118,thick,1)
    if(level>1)iron([[x-step*.411,y],[x+step*.411,y]],.083,.023)
    if(!outer)continue
    const ht=quad?.295:.362
    stone(arch(x,yy-step*.054,step*.855,step*ht,5),.119,thick,1)
    if(level===2){
      if(b.n===26){
        // Tall spirelets rise into the upper lights from the second
        // order. The glass continues behind them, including the
        // small pieces visible between the side shafts.
        const H=down(mid?.524:.566),ym=yy+step*.401
        stone([[x-step*.4,yy],[x-step*.125,H-step*1.35],[x,H-.34],
          [x+step*.125,H-step*1.35],[x+step*.4,yy]],.132,.045,1)
        stone([[x,ym+.313],[x,H+.084]],.208,.048,1)
        for(const d of [-1,1]){
          const xx=x+.301*step*d
          stone([[xx,yy],[xx,H-.708]],.178,.036,1)
          stone([[xx,H-.713],[xx-.058,H-.817],[xx+.058,H-.817],[xx,H-.713]],.194,.025,2)
        }
        for(let i=0;i<6;i++){
          const l=H-.092-i*.301
          stone([[x-.076,l],[x,l+.056],[x+.076,l]],.209,.024,2)
        }
      }else if([38,39].includes(b.n)){
        stone(loop(x,yy+step*.405,step*.089,16),.125,.021,1)
        const Y=yy+step*(mid?.792:.863)
        stone([[x-step*.42,Y],[x,Y-.281],[x+step*.42,Y]],.128,.046,1)
        stone([[x,Y-.28],[x,Y+.124]],.128,.04,1)
      }
      const leaf=step*.114
      for(const d of [-1,1]){
        const cx=x+d*step*.229,cy=yy-.071
        stone(Array.from({length:7},(_,i)=>{
          const a=.38+2.347*i/6
          return [cx+d*leaf*1.32*Math.cos(a),cy+leaf*Math.sin(a)]
        }),.106,.026,1)
      }
      stone(arch(x,yy-.055,step*.44,step*.237,4),.083,.024,0)
      if(quad||h>20){
        const cx=x,cy=yy+step*.612
        for(let i=0;i<4;i++){
          const a=Math.PI*i/2
          stone(loop(cx+step*.128*Math.cos(a),cy+step*.128*Math.sin(a),step*.121,9),.119,.025,1)
        }
      }
    }
  }
  if(level>1){
    // Iron tie bars measure about 1.14 to 1.20 m apart. The photographic
    // plate carries the much finer leading. Do not add a regular faux grid.
    const course=nav?1.171:1.178
    const end=down(head)-.091
    for(let i=1;bottom+course*i<end;i++){
      const y=b.n===2&&i===1?6.897:bottom+course*i
      if(y<down(outer)-.096 || y>down(inner)+.129)
        iron([[-r,y],[r,y]],.062,.019)
    }
  }
}
