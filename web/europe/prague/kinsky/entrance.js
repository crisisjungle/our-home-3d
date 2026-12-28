import {inscription} from './letters.js'
import {mix,TAU} from '../vitus/mesh.js'
import {frontWall as along,portals,tone,uv,patch,interp} from './mapping.js'

// K28 shows both entrance archivolts and the two outward-facing plaques.
// The fanlight rises over a curved wooden transom, not a straight lintel.
function gateway(b,u,floor,name){
  const left=name==='gateNorth'
  const f=(x,y,d)=>along(u+x,y,d)
  const spring=9.866,r=1.215,rise=1.422
  const outer=1.503,top=spring+rise
  const arch=(s,lift,d)=>{
    const a=Math.PI*(1-s)
    return f(Math.cos(a)*(r+lift),spring+Math.sin(a)*(rise+lift),d)
  }
  const profile=[[0,.35],[.044,.441],[.086,.464],[.108,.431],[.193,.411],[.21,.455],[.238,.483],[.27,.461],[.295,.344]]
  const portal=(s,t)=>{
    const x=r*(s*2-1)
    const y=mix(floor,spring+rise*Math.sqrt(Math.max(0,1-(x/r)**2)),t)
    return [x,y]
  }
  b.grid('ornament',42,11,(s,t)=>f(...portal(s,t),.061),(s,t)=>{
    const [x,y]=portal(s,t)
    return uv(name,.5+x*(left?.384:.427),.039+.939*(top-y)/(top-floor))
  },(s,t)=>tone(1.12,left?.104:.015,.342))
  b.grid('sandstone',36,profile.length-1,(s,t,i,j)=>arch(s,...profile[j]),null,.884)
  b.grid('sandstone',36,1,(s,t)=>arch(s,0,mix(.047,.356,t)),null,.574)
  for(const dir of [-1,1]){
    b.grid('sandstone',profile.length-1,2,(s,t,i)=>f(dir*(r+profile[i][0]),mix(floor,spring,t),profile[i][1]),null,.88)
    b.grid('sandstone',1,2,(s,t)=>f(r*dir,mix(floor,spring,t),mix(.048,.36,s)),null,.62)
    const a=dir>0?r-.072:-outer-.042
    const z=dir>0?outer+.042:-r+.072
    for(const [y,h,d] of [[floor,.23,.49],[floor+.23,.081,.449],[spring-.1,.093,.499],[spring+.002,.048,.523]]){
      b.prism('sandstone',f,a,z,y,y+h,.057,d,.97)
    }
    b.prism('wood',f,r*dir-.033,r*dir+.033,floor,spring,.069,.163,.88)
  }
  // The short sloping ribs meet the curved lower rail of the fanlight.
  const cross=t=>spring+.295*(1-Math.cos(TAU*t))*.5
  const crossPts=Array.from({length:25},(_,i)=>f(mix(-r,r,i/24),cross(i/24),.14))
  b.rail('wood',crossPts,.049,6,.965)
  b.rail('wood',crossPts.map(([x,y,z])=>[x,y+.114,z]),.03,5,.94)
  for(let i=1;i<14;i++){
    const s=i/14
    const x=r*Math.cos(Math.PI*(1-s))*.638
    b.line('wood',f(x,cross((x/r+1)*.5)+.112,.109),arch(s,-.061,.109),.016,5,.91)
  }
  if(left)for(const sign of [-1,1]){
    const s=sign===-1?.01:.848
    b.grid('ornament',1,1,(t,v)=>f(sign*.91+mix(-.156,.156,t),mix(11.129,11.382,v),.491),
      (t,v)=>uv('number',s+t*.142,.98-v*.921),tone(.99,0,.59))
  }
  b.prism('sandstone',f,-.222,.222,11.33,11.733,.254,.62,.78)
  b.prism('sandstone',f,-.251,.251,11.427,11.482,.252,.667,.86)
  b.prism('sandstone',f,-.31,.31,11.613,11.71,.256,.716,.84)
  b.prism('granite',f,-outer,outer,floor-.159,floor+.025,.01,.497,.68)
}

function shaft(b,u,depth,floor,inner){
  const f=(x,y,d)=>along(u+x,y,depth+d)
  const [x,,z]=f(0,0,0)
  const width=.449,ankle=floor+.451,cap=10.793
  b.prism('sandstone',f,-width,width,floor-.232,floor+.212,-width,width,.926)
  b.prism('sandstone',f,-.431,.431,floor+.213,floor+.277,-.432,.432,1.045)
  b.lathe('sandstone',x,floor,z,[[.265,.389],[.308,.407],[.344,.4],[.369,.356],[.418,.345],[.443,.381],[.477,.343]],14,.993)
  b.prism('stoneShade',f,-.351,.351,floor,11.565,-depth+.166,-depth+.42,.82)
  const r=[.353,.359,.352,.335,.316,.311]
  b.grid('ornament',16,r.length-1,(s,t,i,j)=>{
    const a=TAU*(s-.25)
    return f(r[j]*Math.cos(a),mix(ankle,cap,t),-r[j]*Math.sin(a))
  },(s,t)=>uv(inner?'shaft':'column',.5+.478*Math.cos(TAU*(s-.25)),1-t),
    s=>tone(.817+.19*(.5-.5*Math.cos(TAU*s)),0,.478))
  b.lathe('sandstone',x,cap,z,[[0,.311],[.038,.344],[.064,.349],[.088,.318],[.138,.326],[.227,.402],[.305,.42],[.369,.383],[.41,.389]],14,.79)
  // Paired Ionic volutes at the outer corners. The front face retains
  // the irregular stone colour sampled on the actual north portal.
  b.grid('ornament',3,2,(s,t)=>f(mix(-.376,.376,s),cap+mix(.076,.477,t),.352),patch('scroll'),tone(1.14,0,.477))
  for(const sign of [-1,1]){
    const points=Array.from({length:24},(_,i)=>{
      const a=TAU*1.62*i/23+.12
      const radius=.148*(1-.84*i/23)
      return f(sign*(.268+Math.cos(a)*radius),cap+.288+Math.sin(a)*radius,.403)
    })
    b.rail('stoneShade',points,.033,6,.89)
    b.line('stoneShade',f(sign*.27,cap+.288,.33),f(sign*.27,cap+.288,-.282),.137,9,.83)
  }
  for(const [h,w,H,color] of [[.425,.45,.074,.91],[.499,.484,.076,.94],[.575,.443,.186,.91],[.761,.503,.084,.96]]){
    b.prism('sandstone',f,-w,w,cap+h,cap+h+H,-w,w,color)
  }
}

const edges=[
  [6.78,.734],[6.91,.993],[7.55,1.24],[7.93,1.581],[8.055,1.842],[9.027,1.842],[9.192,1.677],
  [10.078,1.705],[10.468,1.846],[11.107,1.971],[11.7,2.01],[12.289,1.971],[12.93,1.846],[13.322,1.705],
  [14.212,1.677],[14.373,1.842],[15.341,1.842],[15.47,1.581],[15.79,1.163],[16.19,.961],
  [16.38,.784],[24.37,.784],[24.54,.961],
]
const railPlan=[...edges,...edges.slice(0,-3).reverse().map(([u,d])=>[40.72-u,d])]
const edge=u=>interp(railPlan,u)
function balcony(b){
  const bottom=11.59,deck=12.214,skirt=12.376,cap=13.097
  function strip(key,a,z,d1,d2,lo,hi,shade){
    const start=along(a,lo,d1),end=along(z,lo,d2)
    const up=([x,y,z])=>[x,y+hi-lo,z]
    b.face(key,start,end,up(end),up(start),shade)
  }
  // The edge recedes between the two column pairs and crosses a
  // shallower centre span. Its underside and stone returns are closed.
  for(let i=1;i<railPlan.length;i++){
    const [a,d1]=railPlan[i-1],[z,d2]=railPlan[i]
    for(const [k,lo,hi,r,shade] of [['sandstone',bottom,bottom+.088,-.094,.76],
      ['stoneShade',bottom+.089,deck-.127,-.049,.93],['cream',deck-.127,deck-.053,.031,.79],
      ['metal',deck-.053,deck,.088,.87],['sandstone',deck,skirt,-.036,.86],
      ['stoneShade',cap-.076,cap,.003,.92],['metal',cap,cap+.052,.068,.92]]){
      strip(k,a,z,d1+r,d2+r,lo,hi,shade)
    }
    for(const [y,k,r,s] of [[bottom,'stoneShade',-.083,.72],[deck,'granite',.087,.842]]){
      b.face(k,along(a,y,.127),along(z,y,.127),along(z,y,d2+r),along(a,y,d1+r),s)
    }
    for(const [y,k,r] of [[cap+.052,'metal',.068],[skirt,'sandstone',-.035]]){
      b.face(k,along(a,y,d1-.289),along(z,y,d2-.289),along(z,y,d2+r),along(a,y,d1+r),.91)
    }
    strip('stoneShade',a,z,d1-.288,d2-.288,cap-.076,cap+.05,.94)
    strip('sandstone',a,z,d1-.288,d2-.288,deck,skirt,.94)
  }
  const nodes=[6.926,8.183,9.911,11.70,13.489,15.217,16.45,18.437,20.36,22.283,24.27,25.503,27.231,29.02,30.809,32.537,33.794]
  let turned=0
  for(let i=0;i<nodes.length;i++){
    const u=nodes[i],d=edge(u)-.122
    const w=i===0||i===nodes.length-1?.165:.172
    b.prism('sandstone',along,u-w,u+w,deck,cap,d-.155,d+.151,.917)
    b.prism('stoneShade',along,u-w+.047,u+w-.047,skirt+.094,cap-.143,d+.135,d+.166,.97)
    b.prism('sandstone',along,u-w-.027,u+w+.027,cap-.139,cap-.053,d-.166,d+.167,.89)
    if(!i)continue
    const a=nodes[i-1]
    const n=i===1||i===16?4:i===7||i===8||i===9||i===10?7:6
    for(let j=0;j<n;j++){
      const x=mix(a+.213,u-.213,(j+.5)/n)
      const [X,,Z]=along(x,0,edge(x)-.153)
      b.lathe('sandstone',X,skirt-.011,Z,[[0,.073],[.041,.076],[.066,.054],[.179,.047],[.217,.071],[.324,.076],
        [.408,.044],[.521,.039],[.562,.054],[.586,.082],[.663,.082]],7,.79)
      turned++
    }
  }
  for(const u of [nodes[0],nodes.at(-1)]){
    b.prism('sandstone',along,u-.128,u+.128,bottom,cap,.12,edge(u),.83)
    b.prism('metal',along,u-.184,u+.184,cap,cap+.06,.119,edge(u)+.081,.92)
  }
  for(const u of [16.25,18.776,21.924,24.461]){
    const d=edge(u)
    b.prism('stoneShade',along,u-.216,u+.216,11.216,bottom,.128,d-.116,.81)
    b.prism('sandstone',along,u-.27,u+.27,11.478,bottom+.027,.128,d-.042,.84)
  }
  // Trace of the original free-standing serif letters from K36.
  inscription(b,cap)
  return turned
}

export function entrances(b,ground){
  const elevations=[]
  for(const center of portals){
    const floor=ground(...along(center,0,.627).filter((_,i)=>i!==1))
    elevations.push(floor)
    gateway(b,center,floor,center===portals[0]?'gateNorth':'gateSouth')
    for(const sign of [-1,1]){
      const a=center+sign*2.536
      b.prism('sandstone',along,a-.916,a+.916,11.527,11.76,.142,1.754,.91)
      shaft(b,center+sign*2.085,1.187,floor,true)
      shaft(b,center+sign*2.983,1.23,floor,false)
    }
  }
  return {gates:elevations,balusters:balcony(b)}
}
