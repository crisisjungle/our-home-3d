// Fákafell west of Grundarfjörður. 2025 GRU roof edges, measured in
// metres about the same origin as map.json. The steel riding hall and
// the older attached stable share one OSM ID but not an eave or a wall.
// Landstólpi's Reiðhöll, Grundarfirði gives 30 x 16 m, wall height 3.7 m.
// Photos 1642, 1096 and 1097 give the ridge light, posts and openings.
// Municipal plan 2019–2039 p.143 (PDF 147) gives the view from the east.
// Other eaves, pitches and openings on unseen walls are approximations.
import {cord} from './gardens.js'
import {paddockEN} from './saebol-track.js'

// Last three ID digits, E, N, roof length, depth, ridge angle, eave,
// rise, roof colour. Orient each long roof with the ridge on local +u.
const blocks=[
  [224,1512.41,-558.64,11.5,8.72,1.954,2.53,1.22,0x546159],
  [238,1528.68,-628.36,19.42,10.28,1.962,2.56,1.46,0xe1e6e5],
  [246,1527.25,-592.13,19.38,10.06,1.952,2.49,1.42,0x35576b],
  [260,1459.14,-651.61,10.46,10.11,1.964,2.43,1.25,0x425e6d],
  [280,1453.06,-627.43,15.71,10.38,1.955,2.43,1.28,0x355553],
  [315,1625.19,-538.50,30.54,16.48,.412,3.7,2.16,0x79786f],
  [315,1602.69,-550.09,20.93,13.03,.412,2.42,1.38,0x285650],
  [340,1565.55,-579.37,10.58,12.62,.4,2.53,1.29,0x698180],
  [362,1504.55,-633.17,10.18,9.97,1.948,2.46,1.35,0x3e6073],
  [367,1482.07,-610.93,19.45,10.16,1.952,2.52,1.37,0xe7ebe7],
  [413,1481.87,-642.70,10.21,10.16,1.966,2.53,1.24,0x78503d],
  [490,1504.56,-601.39,19.34,10.07,1.953,2.55,1.39,0xe4e9e5]
]
export const stableFootprints=blocks.map(([k,e,n,w,d,a])=>[223927000+k,e,n,w,d,a])
export const stableIds=new Set(stableFootprints.map(p=>p[0]))

const white=0xe6e6dc,trim=0x464747,zinc=0xb3b4ac,plinth=0x8c8980,pine=0x9b886b
const vertex=(u,y,v)=>[-u,y,v]
function roof(b,block,y){
  const [k,,,w,d,,h,rise,colour]=block,L=w/2,D=d/2
  const hall=k===315&&w>25,run=Math.hypot(D,rise)
  const at=(x,t,side,height=0)=>vertex(x,y+rise*(1-t)+height,t*side*D)
  for(const side of [-1,1]){
    function sheet(a,c,p,q,color,up=0){
      const pt=(u,t)=>[...at(u,t,side,up),u,t*run]
      b.facet([pt(a,p),pt(c,p),pt(c,q),pt(a,q)],color,1,-801)
    }
    // A pale replacement strip runs across both slopes of the fifth
    // stable. The southern end is still dark blue-green in the aerial.
    if(k===238){
      sheet(-L,-2.75,0,1,0x385c62)
      sheet(-2.75,L,0,1,colour)
    }else if(k===340){
      sheet(-L,L,0,1,side===1?colour:0x8d533c)
    }else{
      sheet(-L,L,0,1,colour)
    }
    if(k===315&&!hall&&side>0){
      // Short mismatched panels on the north side of the attached barn.
      sheet(.91,4.48,.46,1,0x975739,.014)
      sheet(4.48,L,.46,1,0xa89f94,.014)
    }
    if(k===413&&side>0)sheet(-2.74,2.38,.58,1,0x8f7363,.014)
    const edge=hall?trim:0x696a64
    b.slab(0,y-.143,side*D,w+.04,.14,.104,edge)
    if(hall){
      // Folded zinc gutter above a dark fascia, with a turned bright rim.
      b.slab(0,y-.102,side*(D+.045),w+.066,.101,.134,0xb4bab8)
      b.slab(0,y-.025,side*(D+.115),w+.069,.041,.031,0xeff2e7)
    }else b.slab(0,y-.045,side*(D+.044),w,.064,.077,zinc)
    for(const end of [-L,L]){
      b.quad(at(end,0,side),at(end,1,side),at(end,1,side,-.156),at(end,0,side,-.156),edge)
    }
    if(hall){
      // A continuous shallow barrel light over the middle 20 metres.
      const light=(x,t)=>vertex(x,y+rise+.176-.15*t*t,side*.79*t)
      for(let i=0;i<3;i++){
        const p=i/3,q=(i+1)/3
        b.quad(light(-10,p),light(10,p),light(10,q),light(-10,q),0xe0eded,1.12-.08*i)
        const bar=(x,t)=>light(x,t).map((v,k)=>k===1?v+.024:v)
        for(let j=-10;j<=10;j+=2)
          b.quad(bar(j-.021,p),bar(j-.021,q),bar(j+.021,q),bar(j+.021,p),zinc,.65)
      }
      const sill=x=>vertex(x,y+rise-.223,side*.79)
      b.quad(light(-10,1),light(10,1),sill(10),sill(-10),0xd9e0dd,.97)
      b.slab(0,y+rise-.19,side*.807,20.06,.04,.073,0x787d7d)
      for(const x of [-10,10])b.quad(light(x,0),light(x,1),sill(x),vertex(x,y+rise-.023,0),zinc)
    }
  }
  if(!hall)b.slab(0,y+rise-.041,0,w+.039,.086,.161,colour)
  // Four bright downpipes on the exposed long wall (Landstólpi 1096).
  // Keep the darker folded edges behind each pipe so its profile is
  // visible even in the long grazing view over the embankment.
  for(const side of [-1,1])for(const x of (hall?[-14.94,-5.04,5.02,14.94]:[L-.38])){
    if(k===315&&!hall)continue
    if(hall){
      const z=side*(D-.117)
      b.slab(-x,y-h+.023,side*(D-.214),.165,h-.056,.067,0x767971)
      b.tube(-x,y-h-.021,z,.067,.064,h-.073,0xecf0e9,8)
      b.slab(-x,y-.135,side*(D-.034),.149,.115,.276,0xdaddd7)
      for(const offset of [.24,2.68])b.tube(-x,y-h+offset,z,.073,.073,.033,0x838987,8)
    }else{
      b.tube(-x,y-h+.014,side*(D-.147),.051,.048,h-.073,zinc,6)
      b.slab(-x,y-.103,side*(D-.064),.104,.094,.24,zinc)
    }
  }
}

// Opening centres are measured along the wall, always increasing in the
// corresponding local axis even when viewed from the other end. E/W
// denote the positive and negative ridge ends, N/S the long walls.
function frontage(b,base,w,d,face,openings,doorTint=0x473933){
  const end=face==='E'||face==='W',side=face==='N'||face==='E'?1:-1
  const offset=(end?w:d)*.5
  const pt=(u,h,t)=>end?vertex(side*(offset+t),base+h,u):vertex(u,base+h,side*(offset+t))
  function strip(x,y,W,H,depth,hue){
    const [X,Y,Z]=pt(x,y,depth*.5)
    b.slab(X,Y,Z,end?depth:W,H,end?W:depth,hue)
  }
  function plane(x,y,W,H,z,color,finish=0,lit=1){
    // The rolling shutter spans its entire width without vertical
    // sectional joints. Keep its U coordinates inside one metal sheet.
    const u=s=>finish===-804?s+2*Math.floor(x+11):finish===-805?.081+s*.436:W*s
    const p=(s,t)=>[...pt(x+W*(s-.5),y+t*H,z),u(s),finish===-804?t:H*t]
    b.facet([p(0,0),p(1,0),p(1,1),p(0,1)],color,lit,finish)
  }
  for(const [key,x,W,H] of openings){
    const window=key==='glass'||key==='high',y=window?(key==='high'?1.53:.96):.046
    const rail=window?.055:.078,paint=window?trim:0x383a3b
    plane(x,y-.044,W+.23,H+.16,.023,0x34312f,0,.6)
    strip(x,y+H,W+2*rail,rail,.118,paint)
    for(const s of [-1,1])strip(x+s*(W+rail)*.5,y,rail,H,.079,paint)
    if(window){
      plane(x,y,W,H,.039,0x384149,-804)
      strip(x,y-.061,W+.153,.064,.14,zinc)
      if(W>1.14)strip(x,y,.038,H,.093,trim)
    }else{
      const roll=key==='roll',wide=key==='wide'
      plane(x,y,W,H,.05,roll?0xbfc9c9:doorTint,roll?-805:doorTint===white?0:-802)
      if(roll){
        for(const s of [-1,1])strip(x+s*(W-.026)*.5,y,.028,H,.088,0x676966)
        strip(x+W/2-.195,y+.106,.154,.125,.089,0x454744)
      }
      if(wide){
        strip(x,y,.037,H,.086,trim)
        strip(x,y+H*.47,W,.045,.1,trim)
      }
      if(!roll)strip(x+.139-W/2,1.101,.136,.033,.123,zinc)
      strip(x,.008,W+.09,.042,.168,plinth)
    }
  }
}
function envelope(b,block,base){
  const [key,,,W,D,,height,rise]=block
  const hall=key===315&&W>25,club=key===224
  const w=W-(hall?.54:key===315?.33:.54),d=D-(hall?.48:.51)
  const color=hall?0xb1a897:club?0xd7d4c8:0xd7d7cd,top=base+height
  b.slab(0,base-1.03,0,w+.042,1.041,d+.042,plinth)
  const eave=top+rise*(1-d/D)
  // A steel gable runs continuously from sill to ridge. Preserve its
  // panel alignment and stay within a single 3.06 m weathering repeat.
  const endUV=hall?1.895:height
  for(const s of [-1,1]){
    const x=w*.5*s,z=d*.5*s
    b.quad(vertex(-w/2,base,z),vertex(w/2,base,z),vertex(w/2,eave,z),vertex(-w/2,eave,z),
      color,.97,w,hall?2.89:height,hall?-803:-802)
    b.quad(vertex(x,base,-d/2),vertex(x,base,d/2),vertex(x,eave,d/2),vertex(x,eave,-d/2),
      color,.96,d,endUV,hall?-803:-802)
    const bottom=hall?endUV:0
    b.facet([[...vertex(x,eave,-d/2),0,bottom],[...vertex(x,eave,d/2),d,bottom],[...vertex(x,top+rise,0),d*.5,hall?2.95:rise]],
      key===340?0x5b3c32:color,hall?.96:.89,hall?-803:-802)
    for(const t of [-1,1])b.slab(-x,base,d*t/2,.087,height,.079,hall?zinc:white)
  }
  const wall=(side,args,c)=>frontage(b,base,w,d,side,args,c)
  if(hall){
    // Low sill flashing at the transition to the gravel yard.
    for(const s of [-1,1]){
      b.slab(0,base-.01,s*(d+.043)/2,w,.082,.046,0x919792)
      b.slab(s*(w+.043)/2,base-.01,0,.046,.082,d,0x919792)
    }
    wall('N',[['roll',-2.12,4.07,3.23],['door',-13.21,1.03,2.07]],white)
    wall('E',[['door',5.66,.98,2.03]],white)
  }else if(key===315){
    wall('N',[['wide',7.23,2.26,2.07],['high',4.28,.93,.58],['high',-.79,.93,.58],
      ['door',-2.71,1.07,2.04],['high',-4.65,.91,.58],['door',-6.42,1.07,2.04],['high',-8.76,.98,.58]])
    wall('W',[['wide',-.31,2.26,2.02]])
  }else if(club){
    wall('S',[['high',-3.81,.61,.53],['door',-1.91,1.06,2.11],['high',.49,.89,.58],['glass',3.14,1.86,1.04]],0x762c2a)
    // Pale paved landing wraps the approach to the track.
    b.slab(0,base-.233,-d/2-.946,w+.2,.248,1.91,0xaaa69d,-806)
    b.slab(-w/2-.918,base-.267,-.51,1.879,.271,d+1.07,0xbcb8ac,-806)
  }else if(key===340){
    wall('E',[['high',-2.52,.83,.59],['wide',-.21,1.98,2.04],['door',2.16,.86,2.02]],0x66604e)
    wall('N',[['high',2.22,.69,.53]])
  }else{
    // Short gable entries, sparse high-level windows, no residential
    // second storey or chimney. The pen side faces west on both rows.
    const long=w>13
    wall('E',[['wide',0,2.24,2.032],['high',3.07,.82,.51]])
    if(key===238){
      wall('S',[['high',-7.09,.89,.58],['door',-4.25,1.18,2.06],['high',-1.4,.96,.59],['high',2.1,.89,.58],
        ['door',4.46,1.13,2.02],['high',6.72,.84,.49]])
    }else if(long)wall('S',[['high',-w*.36,.76,.51],['high',w*.046,.86,.51],['high',w*.356,.74,.51]])
    wall('N',[['high',-w*.31,.78,.54],['door',-.37,1.13,2.05],['high',w*.31,.84,.54]])
  }
  roof(b,block,top)
}

// Local survey grid for the paddocks, rotated .367 radians east of the
// EN axes. End the rails at actual entrance gaps; avoid a fence across
// the access road between the two rows of sheds.
function paddocks(b,ground,shades,obstacle){
  function foot([u,v]){
    const [e,n]=paddockEN(u,v)
    return [e,ground.elevation(e,n),n]
  }
  function rail(line,metal=false){
    const H=metal?1.46:1.27
    let prev
    function upright([e,y,n]){
      const p=h=>[-e,y+h,n]
      if(metal)b.tube(-e,y-.133,n,.041,.041,H+.168,zinc,6)
      else b.slab(-e,y-.153,n,.112,H+.199,.112,pine)
      if(prev){
        for(const h of metal?[.24,.6,.99,1.38]:[.34,.71,1.09])
          cord(b,prev(h),p(h),metal?.027:.011,metal?0xbac0ba:0x96958b)
        const [X,Y,Z]=prev(0),dx=e+X,dz=n-Z,L=Math.hypot(dx,dz)
        obstacle((e-X)/2,(n+Z)/2,L,.114,Math.max(y,Y)+H,dx/L,dz/L)
      }
      prev=p
    }
    upright(foot(line[0]))
    for(let i=1;i<line.length;i++){
      const [u,v]=line[i-1],du=line[i][0]-u,dv=line[i][1]-v
      const count=Math.ceil(Math.hypot(du,dv)/(metal?2.54:3.21))
      for(let j=1;j<=count;j++)upright(foot([u+j*du/count,v+j*dv/count]))
    }
  }
  // Leave separate breaks opposite the service door and roller shutter.
  rail([[91.4,23.4],[92.55,23.45]])
  rail([[94.89,23.52],[102.09,23.76]])
  rail([[107.87,23.97],[122.04,24.4]])
  rail([[87.1,19.95],[87.1,30.38],[71.35,30.38],[71.35,22.51]])
  // Small metal exercise pen above Fákafell 9.
  rail(Array.from({length:12},(_,i)=>{
    const a=.13+i*Math.PI/6
    return [35.99+4.14*Math.cos(a),9.89+4.06*Math.sin(a)]
  }),true)
  for(const line of [
    [[-91.5,4.59],[-104.9,4.59],[-104.9,-15.58],[-90.42,-15.58],[-90.42,-11.98]],
    [[-57.44,7.17],[-72.47,7.17],[-72.47,-15.17],[-57.35,-15.17],[-57.35,-12.49]],
    [[-47.08,7.51],[-33.02,7.51]],
    [[-46.98,-13.02],[-46.98,-15.62],[-32.84,-15.62],[-32.84,-11.85]],
    [[-22.48,8.18],[-8.61,8.18]],
    [[-22.26,-11.91],[-22.26,-15.16],[-8.47,-15.16],[-8.47,-11.58]],
    [[-95.25,-21.67],[-108.91,-21.67],[-108.91,-37.05],[-93.72,-37.05]],
    [[-58.47,-28.78],[-45.76,-28.78]],
    [[-66.61,-36.94],[-66.61,-49.16],[-23.61,-49.16],[-20.41,-44.95]],
    [[-34.19,-37.12],[-34.19,-49.03]],
    [[-57.85,-36.94],[-57.85,-49.02]]
  ])rail(line)
  for(const [u,v] of [[71.35,30.38],[87.1,30.38],[102.09,23.76],[107.87,23.97]]){
    const [e,,n]=foot([u,v])
    shades.ambient(e,n,.18,.18,.367,.71,.26)
  }
}

export function stables(b,ground,shades,glows,obstacle){
  for(const block of blocks){
    const [k,e,n,w,d,a,h,rise]=block,c=Math.cos(a),s=Math.sin(a)
    const base=ground.elevation(e,n)+.082
    b.frame([-e,n],c,-s,()=>envelope(b,block,base))
    obstacle(e,n,w,d,base+h+rise+.2,c,s)
    shades.project(e,n,w,d,a,h+.47*rise)
    if(k===224||k===246||k===238){
      const x=e+s*(d*.5+.18),z=n-c*(d*.5+.18)
      glows.push([-x,base+1.81,z,k===224?.58:.31])
      shades.light(x,z,4.1,.54)
    }
  }
  paddocks(b,ground,shades,obstacle)
}
