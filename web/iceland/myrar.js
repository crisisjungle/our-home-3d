import * as T from 'three'
import {random} from '../outside-art.js'
import survey from './map.json'
import {farmFacade,mill} from './farmstead.js'
import {flower,cord} from './gardens.js'
import {padSurface,hummock} from './sward.js'

// Mýrar, Eyrarsveit. Anchor the two farm complexes and the old west store
// to OSM. The older aerial and OSM precede the third guesthouse. The small
// field shed and the eastern guesthouse are estimated from recent views.
const plans=new Map(survey.houses.filter(([id])=>
  [223927502,223927503,223927371,1085993640,1085993641].includes(id)
).map(([id,...site])=>[id,site]))
export const atMyrar=id=>plans.has(id)
const green=0x2d7041,leaf=0x527d2f,olive=0x49752e,coal=0x22292b,iron=0x474c50
const birch=0xb49871,wood=0x927954,ash=0xc5aa82,reed=0x77674e
const snow=0xedece5,cream=0xd5d3c4,ice=0x21668e,sea=0x297ca5,navy=0x2b5978
// Dedicated material tags for the Mýrar batch. 3.10 belongs to the
// horizontal decking of the red cottages across the bay.
const boards=3.06,plank=3.07,rail=3.08,upright=3.083,grid=3.09,rubber=3.096,paver=3.11,basalt=3.12
const felt=3.14,steel=3.31,block=3.32,sheet=3.4
const smooth=T.MathUtils.smoothstep
const half=2.525,edge=4.943

// The outward normal of a window, gate or fascia is its local +Z. Its
// right-hand jamb is at +X as seen from outdoors. Nested turns also carry
// the survey glazing and the ground query through farmFacade.
function side(b,x,z,nx,nz,build){
  b.frame([x,z],nz,-nx,build)
}
function panel(b,x,y,z,w,h,tint,style=0,tone=1){
  const a=x-w/2,c=x+w/2
  b.quad([a,y,z],[c,y,z],[c,y+h,z],[a,y+h,z],tint,tone,w,h,style)
}
function boardsAt(b,x,y,z,w,h,tint,tone=1){
  panel(b,x,y,z,w,h,tint,boards,tone)
}
// The signs use metre-scaled strokes drawn directly on each board.
function line(b,points,x,y,z,scale,radius,col){
  for(let i=1;i<points.length;i++){
    const [u,v]=points[i-1],[s,t]=points[i]
    const k=radius/Math.hypot(t-v,s-u),dx=(t-v)*k,dy=(u-s)*k
    const p=(a,c,f)=>[x+a*scale+dx*f,y+c*scale+dy*f,z]
    b.quad(p(u,v,-1),p(s,t,-1),p(s,t,1),p(u,v,1),col)
  }
}
function plaque(b,x,y,narrow){
  b.slab(x,y,.04,.764,.158,.044,0xb39b79)
  const ink=0x37271c
  for(const k of [-1,1])b.slab(x+k*.356,y+.074,.064,.012,.012,.008,iron)
  const alphabet={
    G:[[7,9],[5,10],[2,10],[0,8],[0,2],[2,0],[6,0],[7,1],[7,5],[4,5]],
    N:[[0,0],[0,10],[6,0],[6,10]],
    o:[[2,0],[0,2],[0,5],[2,7],[4,7],[6,5],[6,2],[4,0],[2,0]],
    a:[[0,6],[2,7],[4,7],[5,6],[5,0],[5,4],[1,3],[0,2],[1,0],[3,0],[5,1]],
    e:[[5,1],[4,0],[2,0],[0,2],[0,5],[2,7],[4,7],[5,5],[5,4],[0,4]],
    r:[[0,0],[0,7],[0,4],[2,7],[4,7]],i:[[0,0],[0,7]],
    s:[[5,6],[4,7],[1,7],[0,5],[4,3],[5,2],[4,0],[1,0],[0,1]],
    t:[[1,10],[1,1],[2,0],[4,0],[1,0],[1,7],[0,7],[4,7]],
    n:[[0,0],[0,7],[0,5],[2,7],[4,7],[5,5],[5,0]]
  }
  const name=narrow?'Nonsteinn':'Grasteinn'
  let u=x-.327
  for(const g of name){
    const draw=path=>line(b,path,u,y+.026,.069,.0105,.0064,ink)
    draw(alphabet[g])
    if(g==='i')draw([[0,9],[0,10]])
    if(g==='a'||g==='o')draw([[2,8.5],[4,11]])
    u+=.0105*(2.16+Math.max(...alphabet[g].map(p=>p[0])))
  }
}
// A wall can change height under the butterfly roof or at a low shed end.
// Texture distances remain in metres along the wall, including the gables.
function wall(b,x1,x2,Y,z,H1,H2,col,style=steel,base=.17){
  const w=Math.abs(x2-x1)
  b.facet([[x1,Y,z,0,0],[x2,Y,z,w,0],[x2,H2,z,w,H2-Y],[x1,H1,z,0,H1-Y]],col,1,style)
  if(base){
    // Join the plinth at the corner, including the two angled bay faces.
    panel(b,(x1+x2)/2,Y-base,z-.008,w+.017,base+.014,0x96918a,3.27)
    b.slab((x1+x2)/2,Y-.012,z,w,.056,.06,0x605e58)
  }
}
function trim(b,x,y,z,w,h,c,t=.062,d=.064){
  for(const k of [-1,1]){
    b.slab(x+k*(w+t)*.5,y-t,z,t,h+2*t,d,c)
    b.slab(x,y+(k>0?h:-t),z,w,t,d,c)
  }
}
function pane(b,x,y,w,h,cols=1,rows=1,heat=.17,light=false,at=0){
  // Leave space between the shadow on the reveal and the live glazing.
  // Even at a glancing angle the dark gasket stays behind the frame.
  const c=light?cream:b.blue?0x264459:coal,t=light?.073:b.blue?.047:.056
  b.slab(x,y-t-.033,at-.021,w+2*t+.066,h+2*t+.066,.058,0x1a1d1b)
  if(b.glaze)b.glaze(x,y,at+.019,w,h,heat)
  else b.quad([x-w/2,y,at+.019],[x+w/2,y,at+.019],
    [x+w/2,y+h,at+.019],[x-w/2,y+h,at+.019],0x232724,1,1,1,3.2+heat*.021)
  trim(b,x,y,at+.047,w,h,c,t,.085)
  for(let i=1;i<cols;i++)b.slab(x+w*(i/cols-.5),y,at+.047,light?.042:.054,h,.055,c)
  for(let i=1;i<rows;i++)b.slab(x-w*.001,y+h*i/rows-.019,at+.056,w,.039,.054,c)
  b.slab(x,y+h+t-.001,at+.049,w+.224,.018,.111,light?0xb1b2a8:iron)
  b.slab(x,y-t-.029,at+.063,w+.221,.025,.147,light?0x9b9b8d:0x5e6059)
  const a=x-w*.5-t-.027,d=x+w*.5+t+.027
  b.quad([a,y-t,at+.008],[d,y-t,at+.008],[d,y-t-.019,at+.14],[a,y-t-.019,at+.14],c)
}
function latch(b,x,y,z,k){
  b.slab(x,y-.10,z,.052,.202,.044,iron)
  b.slab(x,y+.031,z+.026,.029,.034,.063,0xbbbbb1)
  b.slab(x+.055*k,y+.031,z+.066,.143,.022,.022,0xd9d8cc)
  b.slab(x,y-.057,z+.023,.011,.026,.007,0x242626)
}
function entry(b,x,Y,z,tint,window=true,lower=false){
  b.slab(x,Y,z+.003,1.121,2.209,.021,0x191c1b)
  panel(b,x,Y+.028,z+.021,.971,2.081,tint,3.33)
  trim(b,x,Y+.036,z+.079,.966,2.063,cream,.068,.138)
  b.slab(x,Y-.015,z+.117,1.138,.064,.249,iron)
  if(window)pane(b,x,Y+.789,.69,1.163,1,1,.346,true,z+.024)
  if(lower)pane(b,x,Y+.163,.69,.477,1,1,.196,true,z+.024)
  for(let j=0;j<3;j++)b.slab(x+.478,Y+.265+j*.786,z+.147,.031,.096,.039,iron)
  latch(b,x-.407,Y+.987,z+.053,1)
}
function sconce(b,x,y,z){
  b.slab(x,y-.128,z+.025,.141,.251,.15,iron)
  panel(b,x,y-.092,z+.102,.091,.177,0xece9d7,3.094)
  b.slab(x,y+.086,z+.082,.133,.023,.104,coal)
}
function downpipe(b,x,top,z,color=iron){
  const y=b.soil(x,z)+.093,h=top-y
  if(h<.13)return
  b.tube(x,y,z,.046,.046,h,color,7)
  for(const k of [.22,.82])b.tube(x,y+h*k,z,.053,.053,.047,0x414846,7)
  b.slab(x,y,z+.056,.093,.069,.138,color)
}

// A metal or bituminous sheet, with both verges and a return beneath the
// eaves. Across the valley the next sheet starts at the same elevation.
function pitch(b,x1,x2,z1,z2,H1,H2,tint,rim,style=sheet,t=.167){
  const w=x2-x1,d=Math.hypot(z2-z1,H2-H1)
  b.quad([x1,H1,z1],[x2,H1,z1],[x2,H2,z2],[x1,H2,z2],tint,1,w,d,style)
  b.quad([x1,H1-t,z1],[x2,H1-t,z1],[x2,H2-t,z2],[x1,H2-t,z2],0x797970,.49)
  for(const x of [x1,x2]){
    b.quad([x,H1-t,z1],[x,H2-t,z2],[x,H2,z2],[x,H1,z1],rim)
    const offset=x===x1?-.009:.009
    b.quad([x+offset,H1-.038,z1],[x+offset,H2-.038,z2],
      [x+offset,H2+.009,z2],[x+offset,H1+.009,z1],rim,1.34)
  }
  for(const [z,h] of [[z1,H1],[z2,H2]]){
    b.slab((x1+x2)/2,h-t,z,w,t,.046,rim)
  }
}

// A recent aerial shows a short spur off the older lane. Do not put the
// new house on that lane or reuse the long-standing blue roof at its end.
// The OSM outlines of the older units include some of the north decks.
const guests=[
  [-802.7,501.7,.119,green],
  [-818.8,497.8,.112,leaf],
  [-837,495.4,.121,olive]
]
function deck(b,x1,x2,z1,z2,Y,c=birch){
  // Leave four millimetres of air between the boards. A short
  // chamfer reveals the cut ends above the rim beam on both steps.
  const rows=Math.round((z2-z1)/.137),pitch=(z2-z1)/rows
  b.slab((x1+x2)/2,Y-.126,(z1+z2)/2,x2-x1,.087,z2-z1,0x554531,rail)
  for(let i=0;i<rows;i++){
    const start=z1+i*pitch
    const a=start+.002,d=start+pitch-.002
    const at=(x,y,z)=>[x,Y+y,z,.137*(i+(z-start)/pitch),x-x1]
    const X=x2-.004
    b.facet([at(x1,0,a),at(x1,0,d),at(X,0,d),at(X,0,a)],c,1,plank)
    b.facet([at(X,0,a),at(X,0,d),at(x2,-.004,d),at(x2,-.004,a)],c,1.09,plank)
    b.facet([at(x2,-.004,a),at(x2,-.004,d),at(x2,-.039,d),at(x2,-.039,a)],c,.67,plank)
    for(const z of [a,d]){
      b.facet([at(x1,0,z),at(X,0,z),at(x2,-.039,z),at(x1,-.039,z)],c,.43,plank)
    }
  }
}
function seat(b,x,y,z,angle){
  b.frame([x,z],Math.cos(angle),Math.sin(angle),()=>{
    for(const k of [-1,1]){
      const u=k*.198
      // Crossed legs and a slightly raked slatted back.
      for(const s of [-1,1]){
        const r=.208*s
        b.quad([u,y,-r-.025],[u,y,-r+.025],[u,y+.429,r+.025],[u,y+.429,r-.025],wood)
        b.quad([u-.014,y,-r-.025],[u+.014,y,-r-.025],
          [u+.014,y+.429,r-.025],[u-.014,y+.429,r-.025],wood)
      }
      b.quad([u-.019,y+.382,-.168],[u+.019,y+.382,-.168],
        [u+.019,y+.88,-.279],[u-.019,y+.88,-.279],reed)
    }
    for(let i=0;i<5;i++)b.slab(0,y+.419,(i-2)*.078,.448,.027,.067,birch,rail)
    for(let i=0;i<5;i++)b.slab(0,y+.531+i*.066,-.199-.015*i,.417,.054,.022,ash,rail)
    b.slab(0,y+.145,-.062,.424,.041,.031,reed,rail)
    for(const k of [-1,1]){
      b.slab(k*.229,y+.393,.158,.033,.229,.044,wood,rail)
      b.slab(k*.229,y+.601,-.029,.069,.034,.491,birch,rail)
    }
  })
}
function terrace(b,Y,tint,fresh){
  // Northern deck. The slatted screen shelters the east side. Older
  // photographs predate some of the screens and replacement green rails.
  const east=-half-.093,west=half+1.14
  const top=Y-.051
  deck(b,east,west,half-.01,edge,top)
  for(let i=0;i<=4;i++){
    const x=T.MathUtils.lerp(east+.051,west-.051,i/4)
    const y=b.soil(x,edge-.074)
    b.slab(x,y-.117,edge-.074,.094,top+.871-y+.117,.094,tint,upright)
    // Weathered shoes sit just above the turf. The shoe has a bevel
    // on top where it laps over the lower edge of the skirt boards.
    const shoe=(j,r,h)=>[x+r*Math.cos(Math.PI*.2*j),y+h,edge-.071+r*Math.sin(Math.PI*.2*j)]
    for(let j=0;j<10;j++){
      const a=shoe(j,.122,.074),d=shoe(j+1,.122,.074)
      b.quad(shoe(j,.135,-.124),shoe(j+1,.135,-.124),d,a,0x92897a,.736,1,1,3.27)
      const X=shoe(j,.107,.09),Z=shoe(j+1,.107,.09)
      b.quad(a,d,Z,X,0xaba08d,.874,1,1,3.27)
      b.tri(X,Z,[x,y+.09,edge-.071],0x716959)
    }
  }
  // The ledge is skirted, with daylight between the narrow uprights.
  const span=west-east
  boardsAt(b,(east+west)*.5,top-1.61,edge-.034,span,1.624,tint,.79)
  for(const y of [-.021,.379,.766]){
    b.slab((east+west)/2,top+y,edge-.014,span+.032,.105,.05,tint,rail)
    b.slab((east+west)/2,top+y-.013,edge-.041,span,.014,.058,0x283e20,rail)
  }
  b.slab((east+west)/2,top+.868,edge-.044,span+.044,.043,.124,fresh?birch:olive,rail)
  for(const k of [-1,1]){
    const x=k<0?east:west
    b.frame([x,(edge+half)/2],0,-k,()=>{
      const len=edge-half
      boardsAt(b,0,top-1.61,-.013,len,1.623,tint,.65)
      for(const i of [0,k])b.slab(i*(len*.5-.051),top,0,.092,.898,.094,tint,upright)
      for(const h of [0,.379,.766])b.slab(0,top+h,0,len,.091,.057,tint,rail)
      b.slab(0,top+.869,0,len,.038,.126,fresh?birch:olive,rail)
    })
  }
  const count=18,step=(edge-half)/count
  for(let i=0;i<count;i++){
    const z=half+(i+.5)*step
    const y=Math.max(top-1.037,b.soil(east-.033,z)+.031)
    b.slab(east-.033,y,z,.037,top+1.976-y,.099,tint,upright)
  }
  for(const y of [.273,1.131,1.907])b.slab(east+.011,top+y,(half+edge)/2,.055,.061,edge-half,green,rail)
  seat(b,-.905,top,3.251,fresh?.174:.489)
  seat(b,.461,top,fresh?3.238:3.409,fresh?-.175:-.404)
  b.tube(-.21,top,3.779,.204,.043,.56,reed,5)
  b.tube(-.21,top+.557,3.779,.317,.325,.042,birch,11)
}
function flagstones(b,x,y,z,w,d){
  const cols=Math.max(1,Math.round(w/.354)),rows=Math.max(1,Math.round(d/.354))
  const dx=w/cols,dz=d/rows
  // Recess the bed by only the joint depth. Its rim turns down below
  // the sloping gravel so the pavers have a continuous bearing.
  b.slab(x,y-.362,z,w+.027,.359,d+.026,0x625a4a,3.27)
  b.slab(x+w*.5,y-.143,z,.065,.133,d+.056,birch,rail)
  b.slab(x,y-.145,z-d*.5,w+.064,.138,.053,wood,rail)
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const X=x+(i-(cols-1)/2)*dx,Z=z+(j-(rows-1)/2)*dz
    b.quad([X-dx*.488,y,Z-dz*.488],[X+dx*.488,y,Z-dz*.488],
      [X+dx*.488,y,Z+dz*.488],[X-dx*.488,y,Z+dz*.488],0x938b7c,
      .934+.136*hummock(.82*X+12*y,1.53*Z),1,1,paver)
  }
}
function doors(b,Y,index,tint){
  const fresh=index===0
  side(b,half,0,1,0,()=>{
    if(fresh){
      // The newer unit has a separate projecting vestibule with a
      // glazed leaf. The other two open through the large window group.
      pane(b,-1.403,Y+.19,1.657,1.941,2,1,.677)
      const x=.37,d=1.635,w=1.832,h=2.554
      pane(b,1.69,Y+1.444,.406,.426)
      for(const k of [-1,1])side(b,x+k*w/2,d/2,k,0,()=>{
        boardsAt(b,0,Y-.33,0,d,h+.33,tint)
      })
      boardsAt(b,x,Y-.319,d,w,h+.319,tint)
      entry(b,x-.12,Y-.018,d,0xa6aaa1,true,true)
      // Short cheeks continue down from the canopy on the 2024 entrance.
      for(const k of [-1,1]){
        const X=x+k*(w*.5-.036)
        b.slab(X,Y-.095,d+.192,.078,h+.115,.398,tint,upright)
        b.slab(X,Y-.092,d+.396,.091,h+.128,.039,tint,upright)
      }
      b.slab(x,Y+h,d*.5+.206,w+.107,.086,d+.518,coal)
      b.slab(x,Y+h-.117,d+.404,w+.081,.198,.078,tint)
      sconce(b,x-.787,Y+1.612,d+.031)
      downpipe(b,x+.708,Y+h-.094,d+.087,coal)
    }else{
      pane(b,-1.586,Y+.162,1.367,1.92,2,1,.718)
      const x=-.297
      b.slab(x,Y+.036,.007,1.021,2.143,.034,coal)
      pane(b,x,Y+.213,.817,1.836,1,1,.681,false,.042)
      latch(b,x+.406,Y+1.014,.152,-1)
      for(const y of [.397,1.056,1.783])b.slab(x-.492,Y+y,.104,.031,.134,.068,0xa9ada7)
      b.slab(x,Y+.063,.114,.931,.021,.108,0xb8985e)
      b.slab(x,Y-.052,.052,.957,.127,.096,0x393733)
      b.slab(x,Y-.051,.354,.991,.018,.503,0x282827)
      b.quad([x-.495,Y-.032,.103],[x+.495,Y-.032,.103],[x+.495,Y-.032,.605],
        [x-.495,Y-.032,.605],0x434139,1,.99,.502,rubber)
      sconce(b,.319,Y+2.478,.019)
      // Grásteinn has a high square vent window, Nónsteinn a tall sash.
      const narrow=index===2
      pane(b,1.386,Y+(narrow?1.03:1.475),.499,narrow?.943:.484,1,1,.164)
      if(narrow){
        // Five boards form a short draught screen beside the older door.
        for(let i=0;i<5;i++)b.slab(.384,Y-.09,.063+i*.126,.051,2.318,.117,tint,upright)
        for(const h of [.111,2.164])b.slab(.424,Y+h,.318,.039,.067,.639,olive,rail)
        b.slab(.393,Y+2.225,.321,.091,.032,.677,iron)
      }
    }
  })
  const west=fresh?4.891:half+1.14
  const split=fresh?-1.286:-.308
  deck(b,half,west,split,half,Y-.051)
  flagstones(b,(half+west)/2,Y-.052,(-half+split)/2,west-half,half+split)
  // Rim beam and short joists bear on the pad, including the high
  // corner where the floor steps down onto the return of the paving.
  b.slab(west-.026,Y-.235,(half+split)/2,.082,.145,half-split,birch,rail)
  for(const z of [split+.13,.754,2.364]){
    const y=b.soil(west-.137,z)
    b.slab(west-.137,y-.172,z,.109,Y-.086-y+.172,.125,reed)
    b.slab((half+west)/2,Y-.252,z,west-half-.083,.122,.096,wood)
  }
  // A level paving strip leads around the corner to the gravel.
  const len=3.57
  flagstones(b,west-len/2,Y-.108,-half-.538,len,1.073)
  if(!fresh){
    deck(b,west-.026,west+.411,-.061,2.409,Y-.214,ash)
    b.slab(west+.388,Y-.304,1.174,.052,.052,2.493,ash,rail)
    for(const z of [.042,1.216,2.329]){
      const x=west+.33,y=b.soil(x,z)
      b.slab(x,y-.167,z,.153,Y-.259-y+.167,.142,birch,rail)
    }
  }
}
// Loose aggregate at the tread, beyond the retained line of paving.
// Most of the stone is shaded by the overhang or set into short turf.
function gravel(b,index){
  const rnd=random(6869+index)
  const west=index===0?4.891:3.665
  const stone=[0x84786b,0x756d65,0x615850,0x98938b,0x77706b,0x9d947e]
  for(let i=0;i<298;i++){
    // Sample the slope at all four corners of each chip. The facets
    // share one crown and each base turns just below the surface.
    const side=i<169,other=i>252
    const x=other?-half-.051-.47*rnd():side?west+.04+.582*rnd()**1.5:west-3.68*rnd()
    const z=other?-2.551+4.382*rnd():side?-3.64+6.28*rnd():-3.613-.55*rnd()**2
    const a=.014+.036*rnd()**2,d=a*(.549+.579*rnd()),h=a*(.196+.223*rnd())
    const spin=rnd()*Math.PI
    const cap=[x-.117*a,b.soil(x,z)+h,z+.131*d,0,0],ring=[]
    for(let j=0;j<4;j++){
      const angle=spin+(j+.354*rnd())*Math.PI/2
      const u=Math.cos(angle),v=Math.sin(angle),X=x+u*a,Z=z+v*d
      ring.push([X,b.soil(X,Z)-.004,Z,u,v])
    }
    b.facet([cap,...ring,ring[0]],stone[i%stone.length],.474+.477*rnd(),basalt)
  }
}
function guest(house,Y,i,tint){
  const b=mill(house,(_,kind)=>kind===rail||kind===upright)
  const tall=Y+3.153,low=Y+2.743
  for(const k of [-1,1]){
    side(b,0,k*half,0,k,()=>{
      boardsAt(b,0,Y-.66,0,2*half,tall-Y+.66,tint)
      panel(b,0,tall-.248,-.067,2*half,.246,coal)
      b.slab(0,tall-.003,-.016,5.144,.066,.114,coal)
    })
    const top=k>0?tall:low
    side(b,k*half,0,k,0,()=>{
      boardsAt(b,0,Y-.656,0,2*half,top-Y+.656,tint)
      b.slab(0,top-.007,-.012,5.139,.064,.108,coal)
    })
  }
  // Sheet drains east. Three thin parapets rise above the weathering.
  b.frame([0,0],0,1,()=>pitch(b,-half+.025,half-.025,-half+.055,half-.029,
    tall-.119,low+.031,0x292d32,coal,felt,.082))
  b.slab(-half-.067,low-.081,0,.153,.106,5.19,coal)
  b.slab(-half-.141,low-.036,0,.028,.043,5.186,0x727371)
  downpipe(b,-half-.095,low-.038,2.117,coal)
  side(b,0,half,0,1,()=>{
    pane(b,1.054,Y+.183,2.281,1.943,3,1,.553)
    pane(b,-1.418,Y+1.012,.486,1.102,1,1,.146)
    if(i===0)sconce(b,-.672,Y+2.396,.033)
  })
  side(b,-half,0,-1,0,()=>pane(b,-.721,Y+1.521,.487,.451))
  side(b,0,-half,0,-1,()=>{
    if(i!==0){
      plaque(b,-1.612,Y+1.921,i===2)
      b.slab(.737,Y-.295,.105,.206,1.03,.192,green)
      b.slab(.737,Y+.723,.105,.25,.048,.235,iron)
    }
  })
  terrace(b,Y,tint,i===0)
  doors(b,Y,i,tint)
  gravel(b,i)
}

// The 2001 municipal elevation and 1989 garage section set the dimensions.
// Local X is roughly north, Z east. The high edge is on the east wall.
// A low valley separates the house from the return over the sunroom.
function shutter(b,x,y,w,h,tint){
  panel(b,x,y,.013,w+.281,h+.183,0x242b2e)
  panel(b,x,y+.037,.032,w,h-.056,tint,3.33)
  trim(b,x,y+.034,.093,w,h-.039,0x9a9d97,.093,.123)
  b.slab(x,y-.461,.114,w+.167,.535,.537,0x807c71,3.27)
  b.slab(x,y+h+.086,.175,w+.409,.058,.357,iron)
  // A short concrete apron runs down to the crossfall at either jamb.
  // The back and both side edges of the wedge extend into the fill.
  const foot=(k,near)=>{
    const X=x+k*(w*.5+(near?.079:.16)),Z=near?.372:1.514
    return [X,near?y+.075:b.soil(X,Z)-.043,Z]
  }
  b.quad(foot(-1,true),foot(1,true),foot(1,false),foot(-1,false),0x9b968d,.92,1,1,paver)
  for(const k of [-1,1]){
    const [X,v,z]=foot(k,true)
    b.tri([X,v,z],foot(k,false),[X,v-.491,z],0x867c70)
  }
  if(w<2.62){
    for(let j=1;j<=5;j++)b.slab(x,y+h*j/6,.04,w,.014,.028,0x6e777d)
    b.slab(x,y+.626,.077,.242,.036,.072,coal)
  }else{
    b.slab(x,y,.067,.061,h,.076,0x434e58)
    for(const k of [-1,1]){
      b.slab(x+k*.126,y+1.058,.097,.036,.222,.061,coal)
      for(let i=0;i<3;i++)b.slab(x+k*(w*.5-.046),y+.457+(h-.91)*i/2,.097,.211,.063,.044,iron)
    }
  }
}
function residence(b,Y){
  b.blue=true
  const roof=z=>Y+3+(z+1)/9.2
  const valley=-4.55
  const low=z=>roof(Math.max(valley,z))+.33*Math.max(0,valley-z)
  const garage=x=>Y+1.83+.14*(x+8.64)
  const base=Y-.608
  const end=(x,k,a,d,top=roof)=>{
    side(b,x,0,k,0,()=>{
      wall(b,-k*a,-k*d,Y-.018,0,top(a)-.048,top(d)-.048,snow,steel,1.436)
    })
  }
  const flank=(z,k,a,d,h,y=Y)=>{
    side(b,0,z,0,k,()=>wall(b,k*a,k*d,y-.009,0,h-.036,h-.036,snow,steel,1.58))
  }
  // The 1.06 m bay projects north through the return of the long eave.
  end(8.59,1,8.2,4.66)
  end(8.59,1,2.54,-1)
  end(-3.11,-1,-1,8.2)
  flank(8.2,1,-3.11,8.59,roof(8.2))
  flank(-1,-1,1.84,8.59,roof(-1))
  for(const k of [-1,1]){
    const m=Math.SQRT1_2
    side(b,9.12,3.6+.53*k,m,m*k,()=>{
      const a=.53*k
      wall(b,-.753,.753,Y-.013,0,roof(3.6+a+.532)-.043,roof(3.6+a-.532)-.043,snow,steel,1.49)
      pane(b,0,Y+.446,1.137,1.899,1,1,.62)
      b.slab(0,Y+.913,.059,1.134,.049,.068,0x2a4a5b)
      b.slab(0,Y+.446,.058,.045,.478,.074,0x2a4a5b)
    })
  }
  b.slab(9.65,Y-.087,3.6,.103,3.462,.109,snow)
  side(b,8.59,0,1,0,()=>{
    wall(b,-8.2,-4.667,Y+3.338,.018,roof(8.2)-.047,roof(4.667)-.046,navy,steel,0)
    for(const z of [6.41,.81])pane(b,-z,Y+1.321,1.272,.967,2,2,.41)
  })
  side(b,0,8.2,0,1,()=>{
    panel(b,2.74,Y+3.384,.019,11.708,.552,navy,steel)
    for(const x of [-1.217,2.29,5.79])pane(b,x,Y+1.371,1.266,.954,2,2,.237)
  })
  side(b,-3.11,0,-1,0,()=>pane(b,3.36,Y+1.36,1.208,.939,2,2,.278))
  side(b,0,-1,0,-1,()=>{
    pane(b,-6.331,Y+1.357,1.28,.941,2,2,.279)
    pane(b,-2.889,Y+1.357,1.051,.941,2,2,.208)
  })
  // The lower return steps in at the west entrance. Expose just the
  // windowed end of the sunroom, not the walls inside the junction.
  end(1.84,1,-1,valley,low)
  end(1.84,1,valley,-6.25,low)
  end(-2.02,-1,-6.25,-4.99,low)
  flank(-6.25,-1,-2.02,1.84,low(-6.25))
  flank(-4.99,-1,-4.64,-2.02,low(-4.99))
  flank(-1,1,-4.64,-3.11,roof(-1))
  end(-4.64,-1,-4.99,valley,low)
  end(-4.64,-1,valley,-1,low)
  side(b,0,-6.25,0,-1,()=>{
    for(const x of [-.934,.854])pane(b,x,Y+.826,1.421,1.399,3,3,.52)
  })
  side(b,1.84,0,1,0,()=>pane(b,4.288,Y+.826,1.414,1.399,3,3,.413))
  side(b,0,-4.99,0,-1,()=>{
    pane(b,3.277,Y+.134,1.855,1.976,2,1,.187,true)
    latch(b,3.518,Y+1.024,.102,-1)
    b.slab(3.329,Y-.504,.213,2.196,.468,.49,0x96928a,3.27)
    b.slab(3.329,Y-.496,.643,2.196,.294,.371,0x89877d,3.27)
  })
  // Entrance between the main block and the attached lower garage.
  side(b,0,-1,0,1,()=>{
    entry(b,-3.863,Y,0,ice)
    b.slab(-3.879,Y-.88,.217,1.544,.898,.72,0x999389)
    b.slab(-3.879,Y-.879,.743,1.53,.698,.342,0x8c877f)
    b.slab(-3.879,Y-.877,1.066,1.53,.491,.327,0x90887d)
    sconce(b,-3.876,Y+2.408,.018)
  })
  for(const k of [-1,1]){
    side(b,0,k>0?-1:-7.76,0,k,()=>{
      wall(b,-8.64*k,-4.64*k,base,0,garage(-8.64)-.079,garage(-4.64)-.079,snow,steel,1.211)
      if(k>0)shutter(b,-6.586,base,2.424,2.217,0xc4cacb)
      else pane(b,6.363,base+1.356,1.449,.563,1,1,.113)
    })
  }
  // The east and west walls above are pitched. The two short ends run
  // parallel to the garage eaves, level at different elevations.
  for(const k of [-1,1])side(b,k<0?-8.64:-4.64,-4.38,k,0,()=>{
    if(k<0){
      wall(b,-3.38,3.38,base,0,garage(-8.64)-.079,garage(-8.64)-.079,snow,steel,1.327)
      for(const z of [-1.62,1.082])pane(b,z,base+1.515,1.334,.242,1,1,.086)
    }else wall(b,1.562,3.38,base,0,garage(-4.64)-.079,garage(-4.64)-.079,snow,steel,1.327)
  })
  // Small exterior equipment visible high on the west wall.
  for(const x of [-1.871,-1.426])b.slab(x,Y+2.083,-6.299,.058,.399,.127,iron)
  b.slab(-1.642,Y+2.062,-6.497,.707,.489,.336,cream)
  b.slab(-1.591,Y+2.119,-6.674,.356,.356,.038,iron)
  for(let i=0;i<6;i++)b.slab(-1.59,Y+2.151+i*.055,-6.696,.361,.013,.037,0xabaea6)
  pitch(b,-3.444,8.915,-1.281,8.557,roof(-1.281),roof(8.557),sea,ice)
  const cap=[[8.915,2.378],[10.137,3.6],[8.915,4.822]]
  for(const [d,c] of [[0,sea],[-.177,cream]]){
    b.facet(cap.map(([x,z])=>[x,roof(z)+d,z,x+3.444,z+1.281]),c,1,d?0:sheet)
  }
  for(let j=0;j<2;j++){
    const p=(i,d)=>[cap[i][0],roof(cap[i][1])+d,cap[i][1]]
    b.quad(p(j,0),p(j+1,0),p(j+1,-.182),p(j,-.182),ice)
  }
  pitch(b,-4.942,2.146,valley,-1.281,low(valley),low(-1.281),sea,ice)
  pitch(b,-4.942,-3.444,-1.281,-.716,low(-1.281),low(-.716),sea,ice)
  pitch(b,-4.942,2.146,-6.594,valley,low(-6.594),low(valley),sea,ice)
  b.slab(-1.393,low(valley)-.026,valley,7.124,.041,.156,navy)
  b.frame([0,0],0,1,()=>{
    pitch(b,-8.046,-.731,4.584,8.901,garage(-4.584),garage(-8.901),sea,ice)
  })
  const pipe=0x32566c
  for(const [x,z,h] of [[1.988,valley,low(valley)],[-8.792,-7.683,garage(-8.792)],
    [8.494,-1.112,roof(-1.112)],[-3.257,8.163,roof(8.163)]]){
    downpipe(b,x,h-.117,z,pipe)
  }
}

// The corrugated barrel and the two perpendicular roof ridges are already
// visible in 1993. Use the newer, longer southern footprint from OSM. The
// course of the troughs and farm doors facing away from the drive is inferred.
function barrel(b,Y){
  const X=-12.52,end=2.42,mid=-3.05,R=4.95,base=Y+.817
  const lip=X-.184,back=end-.039
  const count=32
  const at=(x,u,r=R)=>[x,base+r*Math.cos(u),mid+r*Math.sin(u)]
  for(let i=0;i<count;i++){
    const a=Math.PI*(i/count-.5),d=a+Math.PI/count
    const v=i*R*Math.PI/count,t=(i+1)*R*Math.PI/count
    b.facet([[...at(lip,a),0,v],[...at(back,a),back-lip,v],
      [...at(back,d),back-lip,t],[...at(lip,d),0,t]],0xbabfc1,1,sheet)
    for(const x of [X,end-.086]){
      b.tri([x,base,mid],at(x,a),at(x,d),0xd2d0c5,.96)
    }
    b.quad(at(lip-.016,a,R+.019),at(lip-.016,d,R+.019),
      at(lip-.016,d,R-.124),at(lip-.016,a,R-.124),0x9a9e9c)
    b.quad(at(lip,a,R-.114),at(lip,d,R-.114),at(X,d,R-.114),at(X,a,R-.114),0x464848)
  }
  for(const k of [-1,1]){
    b.slab((end+X)/2,base-2.374,mid+k*(R-.078),end-X,2.39,.178,0x928f82,3.27)
    b.slab((end+X)/2,base+.012,mid+k*R,end-X+.362,.124,.117,0x575957)
    b.slab((end+X)/2,base+.182,mid+k*R,end-X+.367,.097,.11,0x7e8180)
  }
  side(b,X,mid,-1,0,()=>{
    panel(b,0,Y-1.627,0,2*R,base-Y+1.633,0xaaa596,3.27)
    shutter(b,0,Y,3.192,4.061,0x416653)
    b.slab(0,Y+4.327,.12,.597,.129,.166,iron)
    b.slab(0,Y+4.308,.179,.506,.046,.096,snow)
    for(const k of [-1,1])b.tube(1.897*k,Y-.388,.402,.064,.064,1.151,0x704c31,6)
  })
}
function gable(b,w,d,Y,h,rise,paint,roof,style=steel,overhang=.229){
  const a=w*.5,r=d*.5,H=Y+h,top=H+rise,pitchAt=H-rise*overhang/r
  for(const k of [-1,1]){
    side(b,0,k*r,0,k,()=>{
      wall(b,-a,a,Y-.037,0,H,H,paint,style,2.235)
      b.slab(0,H-.111,.068,w+.394,.127,.183,0x4b5659)
      downpipe(b,k*(a-.119),H-.081,.122,iron)
    })
    side(b,k*a,0,k,0,()=>{
      wall(b,-r,0,Y-.041,0,H-.052,top-.048,paint,style,2.239)
      wall(b,0,r,Y-.041,0,top-.048,H-.052,paint,style,2.239)
    })
    pitch(b,-a-overhang,a+overhang,0,k*(r+overhang),top,pitchAt,roof,navy)
  }
  b.slab(0,top-.011,0,w+2*overhang+.043,.067,.228,roof)
}
function outbuildings(b,Y){
  barrel(b,Y)
  // Small sloped link next to the half cylinder. The blue roofs beyond
  // the link meet at right angles. Local X points downhill on the plan.
  const lean=Y+3.329
  side(b,-8.18,1.693,-1,0,()=>{
    wall(b,-1.218,.941,Y-.096,0,lean,lean-.66,cream,block,1.371)
  })
  pitch(b,-8.34,2.331,.488,2.614,lean+.137,lean-.634,0x4c829c,navy)
  b.frame([-2.88,8.31],0,1,()=>{
    const y=Y+.489
    gable(b,12.82,10.6,y,2.602,1.362,0xe1e0d6,sea)
    side(b,0,5.3,0,1,()=>{
      shutter(b,1.228,y,3.249,2.258,0x8c9492)
      for(const a of [-4.512,-2.806,4.62])pane(b,a,y+1.217,1.18,.827,3,2,.12,true)
    })
    side(b,0,-5.3,0,-1,()=>{
      for(const x of [-3.63,0,3.63])pane(b,x,y+1.462,1.789,.643,3,1,.09,true)
    })
    side(b,6.41,0,1,0,()=>{
      entry(b,-3.383,y,0,0x667a81,false)
      pane(b,.894,y+1.176,2.158,.876,3,2,.181,true)
    })
  })
  b.frame([9.045,-4.31],1,0,()=>{
    const y=Y+1.101
    gable(b,13.25,12.44,y,3.091,1.669,snow,0x275e89,block)
    side(b,0,-6.22,0,-1,()=>{
      for(const x of [-2.956,2.542])pane(b,x,y+1.178,1.921,1.003,3,2,.146,true)
      b.slab(0,y-.082,.109,13.26,.246,.073,0xacaba5)
    })
    side(b,6.625,0,1,0,()=>{
      shutter(b,-1.782,y,3.581,2.916,0xabb3b0)
      entry(b,1.646,y,0,0x667980,false)
      pane(b,3.978,y+1.289,1.582,.766,3,2,.091,true)
    })
    side(b,0,6.22,0,1,()=>{
      for(const x of [-2.987,0,3.218])pane(b,x,y+1.522,1.614,.734,3,2,.119,true)
    })
  })
}
function store(b,Y,small){
  const w=small?5.21:12,d=small?4.19:6.49
  gable(b,w,d,Y,small?2.174:2.684,small?.684:1.159,0x486143,sea,boards,.169)
  side(b,w/2,0,1,0,()=>{
    if(small)shutter(b,0,Y,2.148,1.911,0xb1bbb2)
    else shutter(b,.076,Y,3.486,2.487,0x55725a)
  })
  if(!small)side(b,0,-d/2,0,-1,()=>{
    panel(b,0,Y+1.279,.043,3.448,.765,0x79a6a0)
    panel(b,0,Y+1.977,.054,3.404,.119,0xd6ded0)
    entry(b,-4.504,Y,0,green,false)
  })
}

// The municipal map still has the old lane. Its two ends meet the modern
// apron and the west shed, but the middle is farther north in the flight.
const approach=[
  [-863.9,495.9],[-856,494],[-846,491],[-835,487],[-818,487.5],[-811,488],
  [-805,492],[-798,494.3],[-790,494],[-775,492],[-753.1,492.1]
]
function yard(shades){
  for(let i=1;i<approach.length;i++)shades.drive(...approach[i-1],...approach[i],3.15,true,i===1?3:0)
  const pad=(x,z,E,N,w)=>shades.drive(x,z,E,N,w,false)
  pad(-815,485,-807,484.9,5.44)
  shades.drive(-811.6,488,-810.19,483.6,3.37,true,1.5,2.79)
  pad(-758,494,-748.8,494.5,14.01)
  pad(-760,501,-751,499,12.97)
  pad(-747,496,-739.57,495.11,10.48)
  pad(-754.3,494,-754.78,511.6,6.47)
  shades.drive(-752.71,494.58,-751.5,511.74,3.56,true,2,3)
  pad(-763,496.4,-765.5,501.88,6.13)
  pad(-751,490.5,-749.8,486.53,7.6)
  shades.drive(-743.1,495.4,-750.4,486.28,3.166,true,3.5,2.37)
  pad(-734.59,491,-727.331,474.541,4.083)
  pad(-727.53,474.71,-725.54,461.46,5.476)
  pad(-725.54,461.46,-737.29,456.91,5.136)
  pad(-738.88,457.09,-748.02,461.69,5.499)
  pad(-744.97,459.96,-746.29,472.82,4.79)
  shades.drive(-743.3,499.346,-735.81,492.98,3.716,true,3.3,2.28)
}

// Each fill is sampled back from its own triangles for the obstacles,
// landing timbers and grass. Raise the visible shoulder only. The original
// elevation grid remains continuous beyond the apron and under all buildings.
function grade(pads,point,foot,x,z,w,d,target,spacing=.418){
  const start=pads.vertices.length,cols=Math.ceil(w/spacing),rows=Math.ceil(d/spacing)
  const xy=(a,b)=>[x+a,z+b]
  const offsets=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const X=x+(i/cols-.5)*w,Z=z+(j/rows-.5)*d,k=pads.vertices.length/3
    const [e,n]=point(X,Z),soil=foot(X,Z)
    const border=smooth(Math.min(i,j,cols-i,rows-j),.17,2.34)
    const delta=Math.max(0,target(X,Z,soil)-soil+.043)*border-.043
    offsets.push(delta)
    pads.vertices.push(-e,soil+delta,n)
    if(i&&j){
      const a=k-cols-2,at=offsets.length-1
      if(Math.max(offsets[at],offsets[at-1],offsets[at-cols-1],offsets[at-cols-2])>-.029)
        pads.indices.push(a,k-1,k,a,k,a+1)
    }
  }
  return padSurface(pads.vertices,start,cols,rows,point,xy,w/2,d,d/2)
}
function bank(y,level,x,z,w,d,fade){
  const r=Math.hypot(Math.max(0,Math.abs(x)-w/2),Math.max(0,Math.abs(z)-d/2))
  return y+(level-y)*(1-smooth(r,.03,fade))-.052*smooth(r,.05,fade)
}

export function myrar(b,ground,shades,glows,pads,obstacle){
  const contours=[],solid=[],centres=[],lamps=[]
  yard(shades)
  gate(b,ground,shades,obstacle)
  function raised(e,n){
    if(e< -890||e> -708||n<442||n>548)return 0
    let h=0
    for(const f of contours)h=Math.max(h,f(e,n))
    return h
  }
  const floor=(e,n)=>Math.max(ground.elevation(e,n),raised(e,n))
  // Work in model metres. Positive x is west by default, and the master
  // rotation comes from the surveyed bearing, not the review camera.
  function site([e,n,w,d,angle]){
    const c=Math.cos(angle),s=Math.sin(angle)
    const point=(x,z)=>[e-c*x-s*z,n-s*x+c*z]
    const foot=(x,z)=>ground.elevation(...point(x,z))
    const pad=(...args)=>contours.push(grade(pads,point,foot,...args))
    function draw(Y,body,glazing=false,unit=0){
      const houses=farmFacade(b,shades,{elevation:floor},{point,c,s,Y,w,half:d/2,glazing,unit})
      b.frame([-e,n],c,-s,()=>body(houses,Y))
    }
    function reserve(x,z,width,depth,top,shade=true){
      const [east,north]=point(x,z)
      obstacle(east,north,width,depth,top,c,s,true)
      if(shade){
        solid.push([east,north,width/2,depth/2,c,s])
        shades.project(east,north,width-.25,depth-.25,angle,Math.max(.36,top-floor(east,north)-.457))
      }
    }
    function light(x,z,y,power,r){
      const [east,north]=point(x,z)
      glows.push([-east,y,north,power])
      shades.light(east,north,r,.68)
      return new T.Vector3(-east,y,north)
    }
    function drive(x,z,X,Z,width,tracks=false){
      shades.drive(...point(x,z),...point(X,Z),width,tracks,1.69,2.13)
    }
    const centre=(x,y,z)=>{
      const [east,north]=point(x,z)
      centres.push(new T.Vector3(-east,y,north))
    }
    return {point,foot,pad,draw,reserve,light,drive,centre}
  }
  const frames=[]
  for(const [i,[e,n,bearing,tint]] of guests.entries()){
    const {point,foot,pad,draw,reserve,light,drive,centre}=site([e,n,2*half,2*half,-bearing])
    const Y=foot(2,-half)+.357,fresh=i===0,west=fresh?4.891:half+1.14
    frames.push(new T.Vector4(-e,Y,n,bearing))
    pad(.918,.677,15,14,(x,z,y)=>{
      const pad=Y-.199-.081*Math.max(0,z+1.436)
      const shelf=bank(y,pad,x-.432,z,7.15,6.27,3.01)
      const stair=bank(y,Y-(fresh?.214:.385),x-west,z-1.286,1.442,2.89,2.61)
      const path=bank(y,Y-.154,x-west+1.611,z+2.967,4.037,1.496,1.39)
      return Math.max(shelf,stair,path)+.014*hummock(x*1.759,z*2.37)
    },.294)
    draw(Y,(b,y)=>guest(b,y,i,tint),'guest',i)
    reserve(0,0,5.21,5.21,Y+3.249)
    reserve(.562,3.731,6.427,2.483,Y+1.954)
    reserve((half+west)/2,-.459,west-half+.894,6.157,Y+(fresh?2.681:1.494))
    drive(.051,-3.69,west-.278,-3.62,2.47)
    drive(-2.829,-2.913,-2.933,1.472,1.21)
    drive(west-.871,-3.917,west+.53,1.611,2.105)
    drive(1.766,-3.622,3.153,i===1?-8.69:-6.81,3.243,true)
    lamps.push(light(fresh?4.302:2.652,fresh?.417:-.319,Y+(fresh?1.612:2.478),.182,3.19))
    shades.contact(...point(.525,3.748),6.191,2.432,-bearing,.81,.363)
    for(let j=0;j<=4;j++)shades.contact(...point(-2.567+1.545*j,edge-.057),.258,.239,-bearing,.956,.22)
    shades.contact(...point(west-1.727,-3.062),3.592,1.091,-bearing,.74,.165)
    shades.contact(...point(west-.471,1.121),fresh?1.13:1.857,2.761,-bearing,.94,.357)
    shades.contact(...point(west-.422,-1.46),1.168,2.154,-bearing,.86,.294)
    if(!fresh){
      shades.contact(...point(west+.194,1.174),.467,2.476,-bearing,.84,.211)
      for(const z of [.042,1.216,2.329]){
        shades.contact(...point(west+.33,z),.158,.171,-bearing,.967,.169)
      }
    }
    centre(1.451,Y+1.176,.213)
  }
  {
    const {point,foot,pad,draw,reserve,light,drive,centre}=site(plans.get(223927502))
    const Y=foot(-3.11,6.4)+.348
    // The raw grid drops four metres below the north bay. Spread the
    // fill downhill, preserving the lower threshold of the garage and the
    // gentle crossfall visible from the lane. Stop before the open drain.
    pad(8.674,1.61,53,47,(x,z,y)=>{
      const corner=bank(y,Y-.747,x+3.491,z+3.36,11.67,10.19,9.04)
      const u=Math.max(0,(x-9.57)/22.6,(-x-3.06)/5.83)
      const v=Math.max(0,(z-9.737)/13.32,(-z-3.237)/14.97)
      const roll=1-smooth(Math.hypot(u,v),.01,.999)
      const shelf=Y-.204-.019*Math.max(0,x+2.49)-.088*Math.max(0,x-8.79)
      const house=y+(shelf-y)*roll-.046*(1-roll)
      const room=bank(y,Y-.374,x+.72,z+3.625,6.692,6.691,9.379)
      const front=bank(y,Y-.671,x+6.849,z-1.2,4.194,5.176,6.142)
      const patio=bank(y,Y-.438,x-4.298,z+6.498,7.656,7.226,7.914)
      const apron=smooth(-x,2.577,3.102)*smooth(z,-2.61,-1.677)
      const cap=Y-.184-.497*apron
      const h=Math.min(cap,Math.max(corner,house,room,front,patio))
      return h+.026*hummock(.361*x,.578*z)
    },.629)
    draw(Y,(b,y)=>{
      residence(b,y)
      lawn(b,y,reserve,point,shades,plans.get(223927502)[4])
    },'house')
    reserve(3.327,3.624,13.893,9.926,Y+4.159)
    reserve(-1.381,-3.743,7.127,5.783,Y+3.46)
    reserve(-6.708,-4.348,4.437,7.429,Y+2.544)
    drive(-6.611,-1.038,-6.697,6.884,4.593,true)
    drive(-4.332,-.002,-4.568,6.873,3.317)
    light(-3.887,-.747,Y+2.443,.413,4.891)
    const angle=plans.get(223927502)[4]
    shades.contact(...point(-6.586,-.346),2.771,1.322,angle,.673,.23)
    shades.contact(...point(-3.87,-.49),1.546,1.343,angle,.753,.284)
    centre(1.611,Y+1.387,.578)
  }
  {
    const {foot,pad,draw,reserve,light,drive,centre}=site(plans.get(223927503))
    const Y=foot(-12.52,-3.05)+.758
    pad(.272,1.735,44,39,(x,z,y)=>{
      const barrel=bank(y,Y-.191,x+8.61,z+3.05,9.616,10.438,4.473)
      const barn=bank(y,Y+.316,x+3.37,z-8.309,10.662,13.178,4.96)
      const rear=bank(y,Y+.92,x-9.099,z+4.347,13.858,12.897,5.973)
      return Math.max(barrel,barn,rear)+.034*hummock(.769*x,.63*z)
    },.687)
    draw(Y,outbuildings)
    reserve(-5.05,-3.051,15.438,10.113,Y+5.918)
    reserve(-2.86,8.303,11.233,13.384,Y+4.629)
    reserve(9.037,-4.317,13.799,12.939,Y+6.044)
    drive(-12.619,-3.099,-18.006,-5.54,6.952,true)
    drive(-8.249,9.477,-13.954,9.036,7.463,true)
    drive(15.795,-2.492,21.623,-1.742,6.238,true)
    light(-12.926,-3.05,Y+4.369,.288,4.583)
    centre(.559,Y+2.221,1.846)
  }
  for(const small of [false,true]){
    const rec=small?[-809,462,5.21,4.19,1.327]:plans.get(223927371)
    const {foot,pad,draw,reserve,drive}=site(rec)
    const w=rec[2],d=rec[3],Y=foot(0,0)+(small?.424:.467)
    pad(.998,0,w+11,d+9,(x,z,y)=>bank(y,Y-.144,x-.873,z,w+2.291,d+.661,3.414),.673)
    draw(Y,(b,y)=>store(b,y,small))
    reserve(0,0,w+.487,d+.442,Y+(small?2.97:3.99))
    if(!small)drive(w/2,0,w/2+4.91,.196,d*.798)
  }
  saplings(b,floor,shades,obstacle)
  drainage(b,ground,pads,contours,shades,floor,obstacle,solid)
  return {raised,floor,centres,frames,lamps,grow(field,plants,rows){
    grass(plants,field,floor,solid,shades)
    undersown(rows,field,floor,solid,shades)
  }}
}

// At the fork of Route 54, the two metal frames line up with the fence.
// The insert lies on the camber of the spur. Each bar samples that grade.
function gate(b,ground,shades,obstacle){
  const e=-646.49,n=594.812,a=Math.atan2(8.6,-16.2),c=Math.cos(a),s=Math.sin(a),orange=0xc17823
  const at=(x,z)=>[e-c*x-s*z,n-s*x+c*z]
  const h=(x,z)=>ground.elevation(...at(x,z))
  shades.ambient(e,n,4.6,1.937,a,.747,.259)
  b.frame([-e,n],c,-s,()=>{
    const p=(x,z,dy)=>[x,h(x,z)+dy,z]
    // The grate is recessed into the existing grade. Short runs follow
    // the slight camber. Each end tapers from worn steel to loose gravel.
    const beam=2.254
    const bands=[-beam,0,beam]
    for(let i=0;i<14;i++){
      const z=(i-6.5)*.139
      for(const x of bands.slice(0,2)){
        const X=x+beam,top=.049
        const A=p(x,z-.034,top),B=p(X,z-.034,top),C=p(X,z+.034,top),D=p(x,z+.034,top)
        b.quad(A,B,C,D,0x6f483d,.939+.121*Math.sin(i*11),beam,.068,grid)
        b.quad(A,B,p(X,z-.034,-.032),p(x,z-.034,-.032),0x3b2820)
        b.quad(D,C,p(X,z+.034,-.032),p(x,z+.034,-.032),0x36221d)
        if(i<13)b.quad(p(x,z+.034,.013),p(X,z+.034,.013),p(X,z+.105,.013),p(x,z+.105,.013),0x1d1513)
      }
    }
    for(const x of bands){
      const piece=(u,z)=>p(x+u,z,.061)
      b.quad(piece(-.034,-.975),piece(.034,-.975),piece(.034,.975),piece(-.034,.975),0x7f5641,1,.068,1.95,grid)
    }
    for(const k of [-1,1]){
      for(const x of bands.slice(0,2)){
        const r=.934*k,t=1.142*k
        b.quad(p(x,r,.052),p(x+beam,r,.052),p(x+beam,t,-.032),p(x,t,-.032),0x776b5d,.9,1,1,paver)
      }
      const x=k*2.288,y=h(x,0)
      for(const z of [-.916,.916]){
        b.slab(x,y-.217,z,.064,1.437,.064,orange,grid)
        b.slab(x,y+1.203,z,.071,.021,.071,0x9b7142)
        b.slab(x,y-.128,z,.134,.197,.165,0x63412b,grid)
        b.slab(x,y+.056,z,.146,.026,.189,iron)
      }
      for(const r of [.663,1.107])b.slab(x,y+r,0,.047,.056,1.833,orange,grid)
      // Tie both outer rails to the nearby pasture posts. Keep the old
      // wire alignment beyond the gate and the full clear width within it.
      const post=k<0?[-649.03,596.14]:[-644.013,593.49]
      const X=(e-post[0])*c+(n-post[1])*s,Z=(e-post[0])*s-(n-post[1])*c
      // A close timber stake carries the fence. Two short steel straps
      // hold it against the outside of the rusted frame.
      const base=h(X,Z),peg=x+k*.115,z=-.923,foot=h(peg,z)
      b.tube(peg,foot-.162,z,.067,.054,k<0?1.367:1.268,0x948262,7)
      for(const r of [.41,.704,.933]){
        cord(b,[X,base+r,Z],[peg,foot+r,z],.008,0x6c6c61,.022)
        if(r!==.704)b.slab(x+k*.079,y+r,z,.174,.022,.128,iron)
      }
      shades.ambient(...at(x,0),.167,1.959,a,.661,.273)
      obstacle(...at(x+k*.072,0),.274,2.025,Math.max(y+1.246,foot+1.226),c,s,true)
      for(const offset of [11.11,29.43]){
        const x=2.379*k-.048*(offset-6.21),y=h(x,offset)
        b.tube(x,y-.167,offset,.049,.042,.964,0xd19632,5)
        b.tube(x,y+.583,offset,.052,.046,.149,0xf3edcc,5)
        obstacle(...at(x,offset),.116,.116,y+.817,c,s,true)
      }
    }
  })
  // Blue direction board, southwest shoulder. The drawing is in
  // metres. The broken strokes keep the acute over the y separate.
  const E=-636,N=597,Y=ground.elevation(E,N)+1.943
  const cos=Math.cos(1.115),sin=Math.sin(1.115)
  b.frame([-E,N],cos,-sin,()=>{
    for(const k of [-1,1]){
      const x=k*.411,y=ground.elevation(E-x*cos,N-x*sin)
      b.tube(x,y-.147,0,.024,.024,Y+.44-y,0xc4c1b8,6)
      b.slab(k*.394,Y+.122,0,.074,.037,.044,iron)
    }
    b.slab(0,Y,0,.758,.279,.03,0xdbd7be)
    panel(b,0,Y+.018,.016,.725,.243,0x155296)
    const stroke=(a,x,y,w)=>line(b,a,x,y,.019,w,.011,0xf9efd0)
    stroke([[0,0],[0,1],[.318,.382],[.654,1],[.654,0]],-.319,Y+.073,.138)
    stroke([[0,.718],[.285,.06],[.512,.718],[.176,-.272],[.04,-.274]],-.201,Y+.073,.133)
    stroke([[0,0],[.193,.272]],-.17,Y+.188,.122)
    for(const x of [-.103,.079])stroke([[0,0],[0,.7],[0,.44],[.17,.682],[.343,.682]],x,Y+.073,.133)
    stroke([[.467,.047],[.467,.576],[.334,.709],[.027,.651],[.467,.453],[.109,.411],[0,.268],[.066,.063],[.232,.007],[.46,.143]],-.032,Y+.073,.136)
    stroke([[0,0],[.764,.486],[0,.962]],.181,Y+.056,.171)
  })
  obstacle(E,N,.933,.104,Y+.32,cos,sin,true)
}

// The north photograph includes a low basalt wall and two old machines
// below it. The wheel spacing and the hidden linkages are approximations.
function wheel(b,x,y,z,r,color){
  const ring=(t,r,w)=>[x+Math.cos(t)*r,y+Math.sin(t)*r,z+w]
  const count=24
  for(let j=0;j<count;j++){
    const a=2*Math.PI*j/count,d=2*Math.PI*(j+1)/count
    b.quad(ring(a,r,-.028),ring(d,r,-.028),ring(d,r,.028),ring(a,r,.028),color)
    for(const s of [-.028,.028])b.quad(ring(a,r-.036,s),ring(d,r-.036,s),ring(d,r,s),ring(a,r,s),color)
    if(j%3===0)cord(b,[x,y,z],ring(a,r-.018,0),.018,color)
  }
  b.slab(x,y-.069,z,.139,.138,.204,0x714031)
}
function mower(b,old){
  const rust=old?0x7e3425:0xab3720,iron=0x65382b,hubs=[]
  const a=old?1.147:.796,r=old?.529:.487
  for(const k of [-1,1]){
    const z=k*a,y=b.soil(0,z)+r-.031
    wheel(b,0,y,z,r,old?iron:0xe3b22f)
    hubs.push([0,y,z])
  }
  cord(b,...hubs,.058,iron)
  const h=(hubs[0][1]+hubs[1][1])/2
  b.slab(0,h-.092,0,.296,.214,.462,rust)
  b.tube(0,h+.039,0,.156,.091,.221,rust,7)
  const end=[old?1.38:2.44,b.soil(old?1.38:2.44,-.267)+.06,-.267]
  cord(b,[0,h+.089,0],end,.063,old?rust:wood)
  for(const p of hubs)cord(b,p,end,.021,rust)
  if(!old){
    const toe=[.112,h-.223,.995],tip=[-.351,h+1.066,1.062]
    cord(b,toe,tip,.055,rust)
    cord(b,hubs[1],toe,.043,iron)
    for(let j=0;j<16;j++){
      const x=toe[0]-.028*j,y=toe[1]+.08*j,z=toe[2]+.004*j
      b.tri([x,y,z],[x-.031,y+.071,z],[x-.148,y+.006,z+.017],0x7f4c3a)
    }
    b.tube(-.12,h+.106,-.212,.029,.021,.799,rust,5)
    b.tube(-.126,h+.88,-.211,.116,.19,.066,0xb69329,9)
  }else{
    for(const z of [-1.19,0,1.19])cord(b,[0,h,z],[-.441,h+.417,z],.039,rust)
    b.slab(-.417,h+.362,0,.086,.099,2.949,rust)
    for(let i=-8;i<=8;i++){
      const z=.169*i
      cord(b,[-.412,h+.38,z],[-.877,h+.234,z],.013,iron)
      cord(b,[-.877,h+.234,z],[-1.01,b.soil(-1.01,z)+.059,z],.011,iron)
    }
  }
  return h+(old?.618:1.186)
}
// Broken basalt. Rotate the fracture planes independently and lean the
// high end into the slope. The bottom rim stays below the turf.
function boulder(b,rnd,x,y,z,a,h,d,angle=0){
  const count=a>.26?6+Math.floor(4*rnd()):5,spin=rnd()*Math.PI,tip=rnd()*6.28
  const col=[0x695f56,0x635e59,0x565153,0x645449,0x6c625b][Math.floor(5*rnd())]
  const slope=.063+.353*rnd(),ridge=.467+.244*rnd(),crownHeight=.634+.232*rnd()
  const rim=[],heel=[],belt=[],top=[]
  const face=(points,tone)=>b.facet(points,col,tone,basalt)
  for(let j=0;j<count;j++){
    const t=spin+(j+.501*rnd())*6.283/count,tilt=Math.cos(t-tip)
    const u=a*Math.cos(t)*(.791+.288*rnd()),v=d*Math.sin(t)*(.766+.361*rnd())
    const edge=ridge+.222*(rnd()-.5)+.063*tilt
    // The two spare components store a smooth radial normal in world
    // axes. Interpolate it across each chip, retaining the sharp facets.
    const X=Math.cos(t-angle),Z=Math.sin(t-angle)
    const end=.759+.203*rnd()
    rim.push([x+.636*u,y-h*.968,z+.629*v,1.43*X,1.43*Z])
    heel.push([x+end*u,y+h*(.023-.19*rnd()),z+v*end,1.113*X,1.113*Z])
    belt.push([x+u,y+h*(.091+.367*rnd()+.09*tilt),z+v,.871*X,.871*Z])
    top.push([x+u*edge,y+h*(.516+slope*tilt+.163*rnd()),z+v*edge,.467*X,.467*Z])
  }
  const crown=[x+.283*a*Math.cos(tip),y+h*crownHeight,z+.254*d*Math.sin(tip),0,0]
  for(let j=0;j<count;j++){
    const k=(j+1)%count
    face([rim[j],rim[k],heel[k],heel[j]],.395+.184*rnd())
    face([heel[j],heel[k],belt[k],belt[j]],.648+.233*rnd())
    face([belt[j],belt[k],top[k]],.719+.376*rnd())
    face([belt[j],top[k],top[j]],.756+.356*rnd())
    face([top[j],top[k],crown],.893+.176*rnd())
  }
}
function lawn(b,Y,reserve,point,shades,angle){
  const rnd=random(6785)
  const top=Y-.174
  deck(b,1.857,7.053,-9.721,-3.221,top,wood)
  for(const [x,z,nx,nz,w] of [[4.455,-9.72,0,-1,5.22],[7.051,-6.47,1,0,6.544],[1.859,-8.014,-1,0,3.453]]){
    side(b,x,z,nx,nz,()=>{
      boardsAt(b,0,top-.737,0,w,1.811,0x865036)
      for(let i=-2;i<=2;i++){
        const u=i*(w-.117)/4,y=b.soil(u,0)
        b.slab(u,y-.13,.027,.101,top+1.279-y,.091,0x683a27)
      }
      for(const y of [.059,1.032])b.slab(0,top+y,.021,w+.044,.082,.129,0x874d32)
    })
  }
  reserve(4.438,-6.448,5.498,6.814,top+1.192)
  const pole=b.soil(8.428,-7.863)
  b.tube(8.428,pole-.137,-7.863,.066,.034,5.682,snow,8)
  b.tube(8.428,pole+5.534,-7.863,.069,.051,.079,0x97845d,8)
  cord(b,[8.49,pole+5.52,-7.873],[8.513,pole+1.32,-7.92],.004,cream,.106)
  reserve(8.424,-7.861,.191,.19,pole+5.644,false)
  for(let z=-11.482;z<10.226;){
    const size=.337+.532*rnd()
    const x=12.161+.423*Math.cos(z*.417)+.219*rnd(),y=b.soil(x,z)
    boulder(b,rnd,x,y+.036,z,.384+.274*rnd(),.294+.413*rnd(),size,angle)
    const X=x+.484*rnd()+.187,Z=z+.32*size
    if(rnd()>.192){
      boulder(b,rnd,X,b.soil(X,Z)+.021,Z,.234+.195*rnd(),.13+.272*rnd(),size*.827,angle)
      shades.contact(...point(X,Z),.651,size*1.267,angle,.924,.248)
    }
    shades.ambient(...point(x,z),1.142,size*1.774,angle,.663,.441)
    shades.contact(...point(x,z),.874,size*1.451,angle,.92,.298)
    z+=size*(1.179+.345*rnd())
  }
  for(const [x,z,c,s,old] of [[16.437,-3.918,.9492,-.3147,false],[10.786,-13.407,.52,.8542,true]]){
    let max
    b.frame([x,z],c,s,()=>{max=mower(b,old)})
    reserve(x+.431,z,4.182,3.837,max,false)
    shades.ambient(...point(x,z),1.802,2.081,0,.534,.661)
  }
}

function saplings(b,floor,shades,obstacle){
  const rnd=random(33314)
  for(const [i,[e,n]] of [[-830.8,491.0],[-827.8,491.1],[-825,491.1]].entries()){
    const y=floor(e,n),a=.119-.11*i,c=Math.cos(a),s=Math.sin(a)
    const h=1.515+.286*rnd(),size=.394
    b.frame([-e,n],c,s,()=>{
      for(const k of [-1,1]){
        for(const p of [-1,1]){
          b.slab(k*size,y-.184,p*size,.065,k===p?1.346:.927,.066,birch,upright)
        }
        for(let j=0;j<5+(i===0?1:0);j++){
          const tint=i===1?0xb99a67:rnd()>.5?0xd4c7b1:0xb4a58f
          const r=.061+(i===0?.121:.143)*j+.011*rnd()
          b.slab(0,y+r,k*.436,.892,.089,.027,tint,rail)
          b.slab(k*.436,y+r,0,.027,.089,.892,tint,rail)
          for(const q of [-1,1])b.slab(q*size,y+r+.031,k*.451,.014,.017,.01,iron)
        }
        cord(b,[k*size,y+.887,k*size],[.016,y+.798,-.011],.012,0x38978c,.021)
        cord(b,[k*size,y+.887,k*size],[k*size,y+.741,-k*size],.006,0x3da297,.008)
      }
      b.tube(0,y-.159,0,.021,.008,h+.111,0x705032,5)
      for(let j=0;j<14;j++){
        const w=j*2.398,dy=h-.762+j*.049,r=(.108+.127*rnd())*(1-.623*j/14)
        const x=Math.cos(w)*r,z=Math.sin(w)*r,height=.097+.085*rnd()
        cord(b,[0,y+dy,0],[x,y+dy+height,z],.004,0x695132)
        for(let k=0;k<8;k++){
          const q=.29+.101*k,a=w+(k%2?-1:1)*(.596+.835*rnd())
          const X=x*q,Z=z*q,Y=y+dy+q*height
          const dx=.062*Math.cos(a),dz=.062*Math.sin(a),d=.021+.043*rnd()
          b.quad([X,Y,Z],[X+.51*dx-.278*dz,Y+d*.62,Z+.51*dz+.278*dx],
            [X+dx,Y+d,Z+dz],[X+.455*dx+.314*dz,Y+d*.419,Z+.455*dz-.314*dx],
            j%2?0x9d9d4d:0x688431,.86+.471*rnd(),1,1,4)
        }
      }
    })
    shades.project(e,n,.837,.838,-a,.825)
    shades.contact(e,n,.876,.876,-a,.839,.229)
    obstacle(e,n,.978,.973,y+h+.185,c,-s,true)
  }
  for(const [e,n,r] of [[-842.4,489.7,.342],[-838.5,490.7,.46],[-834.9,490.57,.34],
    [-833.7,492.3,.652],[-824,491.7,.5],[-821.87,492.1,.351],[-848.11,495.414,.463]]){
    const y=floor(e,n)
    boulder(b,rnd,-e,y+.044,n,r,1.148*r,.942*r)
    shades.ambient(e,n,r*1.867,r*1.814,0,.738,.361)
    shades.contact(e,n,r*1.546,r*1.546,0,.984,.241,true)
    obstacle(e,n,r*2,r*2,y+.121+r*1.025,1,0,true)
  }
}

// A dark, open drain separates the main yard from the three cottages.
// Only its trace and the crossing are visible in the aerial. Raise two low
// turf lips around that trace, keeping the surveyed ground along the bed.
function drainage(b,ground,pads,contours,shades,floor,obstacle,solid){
  const rnd=random(172592)
  const route=[[-778,525],[-784,519],[-784,512],[-779,504],[-775,499]]
  function centre(n){
    for(let i=1;i<route.length;i++){
      const [e,N]=route[i-1],[x,z]=route[i]
      if(n>=z)return e+(x-e)*((N-n)/(N-z))+.107*Math.sin(n*1.937)+.064*Math.sin(n*3.13)
    }
    return -775
  }
  const point=(x,z)=>[-779.5-x,512+z],foot=(x,z)=>ground.elevation(...point(x,z))
  contours.push(grade(pads,point,foot,0,0,15,30,(x,z,y)=>{
    const [e,n]=point(x,z),bank=Math.abs(e-centre(n))
    const swell=.28+.09*hummock(e,n)
    return y-.056+(.057+swell)*Math.exp(-(((bank-.86)/.442)**2))*smooth(13.651-Math.abs(z),0,2)
  },.261))
  let last
  for(let i=0;i<=89;i++){
    const n=499.76+i*.278,e=centre(n),r=.238+.048*Math.sin(n*.91)
    const section=[e-r,e+r].map(x=>[-x,ground.elevation(x,n)+.032,n])
    if(last)b.quad(last[0],last[1],section[1],section[0],0x342c21,.77)
    last=section
    shades.ambient(e,n,.539,.451,0,.792,.323)
    if(i%2===0){
      const x=e+(i%4?1:-1)*r
      b.pebble(-x,floor(x,n),n,.079+.134*rnd(),.071+.095*rnd(),.157,0x494138)
    }
  }
  // Narrow, unrailed plank crossing. Seat both stringers on the banks.
  const e=-783.96,n=513.06
  const y=Math.max(floor(e+.873,n),floor(e-.872,n),floor(e-2.09,n),floor(e+2.09,n))+.094
  for(const k of [-1,1]){
    b.slab(-e,y-.142,n+k*.316,4.356,.143,.091,reed)
    for(const d of [-1,1]){
      const x=e+1.754*d,l=floor(x,n+k*.316)
      b.slab(-x,l-.16,n+k*.316,.122,y-l+.152,.11,wood)
    }
  }
  for(let i=0;i<21;i++){
    const x=-e+(i-10)*.207,c=i%3?wood:birch
    b.slab(x,y,n,.183,.052,.914,c,rail)
    const a=n-.457,d=n+.457,l=x-.091,r=x+.091,t=y+.053
    b.facet([[l,t,a,0,i*.145],[l,t,d,.914,i*.145],[r,t,d,.914,i*.145+.144],
      [r,t,a,0,i*.145+.144]],c,1.021,3.1)
    for(const k of [-1,1])b.tube(x,t-.004,n+k*.316,.011,.009,.007,iron,5)
  }
  shades.project(e,n,4.313,.889,0,.349)
  obstacle(e,n,4.412,.985,y+.067,1,0,true)
  solid.push([e,n,2.178,.457,1,0])
}

function grass(b,field,floor,solid,shades){
  const rnd=random(1861745),color=new T.Color(),lime=new T.Color(0x748b34),dry=new T.Color(0xc5a769)
  function tuft(e,n,reach){
    const mask=shades.shoulder(e,n)
    if(mask>.448)return
    for(const [x,z,w,d,c,s] of solid){
      const dx=e-x,dz=n-z
      if(Math.abs(c*dx+s*dz)<w+.065&&Math.abs(s*dx-c*dz)<d+.065)return
    }
    const h=floor(e,n)
    const dx=(floor(e-.117,n)-floor(e+.117,n))/.234
    const dz=(floor(e,n+.117)-floor(e,n-.117))/.234
    const lay=hummock(e*.657,n*.398),tuft=hummock(e*1.61+.12*n,n*1.88)
    const angle=2.217*lay+.74*tuft+.379*(rnd()-.5)
    const seed=rnd(),height=(.093+reach*(.121+.136*seed))*(.767+.29*lay+.294*tuft+.19*rnd())*(1-mask)
    const bend=.724+.963*rnd()+.262*reach
    const straw=smooth(.42*lay+.331*reach+.219*tuft+.294*seed,.241,1.06)
    color.copy(lime).lerp(dry,straw).multiplyScalar(.819+.64*rnd()+.414*tuft)
    field.add(-e,h,n,height,dx,dz,6.283*rnd(),angle,bend,color)
    if(seed>.876)shades.ambient(e,n,.298,.221,-angle,.236,.241)
    if(seed>.943&&mask<.09&&reach<.86&&tuft>.01)flower(b,-e,h,n,.084+.931*height,angle)
  }
  function scatter(x,z,rx,rz,count,tall){
    for(let i=0;i<count;i++){
      const theta=6.283*rnd(),r=Math.sqrt(rnd())
      const e=x+Math.cos(theta)*rx*r,n=z+Math.sin(theta)*rz*r
      const h=tall*(.647+.562*rnd())
      for(let j=0;j<3;j++)tuft(e+(rnd()-.5)*.38,n+(rnd()-.5)*.37,h)
    }
  }
  for(const [e,n] of guests){
    scatter(e,n+2.231,8.877,6.935,414,.39)
    scatter(e-5.746,n-1.152,3.678,3.499,164,.471)
    scatter(e-3.047,n-3.063,4.966,1.728,126,.239)
  }
  scatter(-829.7,491.26,6.641,3.853,284,.483)
  scatter(-782,512.82,5.114,12.691,487,.973)
  scatter(-766.92,523.3,13.59,7.561,632,.623)
  scatter(-768.21,508.96,9.137,9.106,291,.429)
  scatter(-748.33,479.313,17.86,15.91,427,.812)
  for(const k of [-1,1])scatter(-646.59+k*4.71,594.813-k*2.59,4.012,6.347,224,1.032)
}

// Long room for hay between the shore and the pastures. The shorter cut
// starts inside the fence. Taller, seed-bearing leaves remain at its foot,
// at the drain and on steep banks beyond the reach of the mower.
function undersown(grass,fieldGrass,floor,solid,shades){
  const rnd=random(647813),leaf=new T.Color(0x849338),gold=new T.Color(0xbfa86f),tint=new T.Color()
  function stand(x,z,margin=0){
    const e=-x
    const near=z-516-.16*(x-796)
    const rim=(1-smooth(Math.abs(near),.24,1.18))*smooth(x,795,799)
    const field=smooth(near,-.88,.2)
    const run=x-796+.16*(z-516)
    const wind=hummock(run*.082,near*.273)
    const clump=hummock(run*.657+.23*wind,near*1.234)
    const strand=(1-smooth(Math.abs(Math.abs(near-3.42)-.825),.057,.281))
      *smooth(x,782,806)*(1-smooth(x,855,878))
    const reach=smooth(x,667,691)*(1-smooth(x,874,891))*
      smooth(z,460,476)*(1-smooth(z,570,593))
    if(!margin&&rnd()>(.473+.412*wind+.309*clump+.078*field+.298*rim-.324*strand)*reach)return
    const lane=shades.shoulder(e,z)
    if(lane>.291)return
    if(z<531)for(const [X,Z,w,d,c,s] of solid){
      const dx=e-X,dz=z-Z
      if(Math.abs(c*dx+s*dz)<w+.253&&Math.abs(s*dx-c*dz)<d+.253)return
    }
    const y=floor(e,z)
    if(y<1.03)return
    const dx=(floor(e-.201,z)-y)/.201
    const dz=(floor(e,z+.201)-y)/.201
    const bank=smooth(dx*dx+dz*dz,.011,.149)
    const seed=rnd(),coarse=Math.max(rim,bank,.217*field,margin)
    const h=(.103+.119*seed+.109*coarse+.043*field)*(.834+.43*clump+.283*wind)*(1-.68*lane)
    const angle=.158+.671*wind+1.16*clump+.711*(seed-.5)
    const dry=.113+.241*wind+.113*clump+.181*coarse+.144*seed
    const tone=.814+.463*clump+.517*rnd()
    grass.add(x,y,z,h,dx,dz,.229+.491*rnd(),seed,angle,.593+1.57*rnd(),dry,tone)
    // Near the fence a few long stems, bent by the same wind as the
    // shorter grass, separate each tuft from its neighbours.
    if(seed>.798||rim>.56){
      tint.copy(leaf).lerp(gold,dry).multiplyScalar(.817*tone)
      fieldGrass.add(x,y,z,h*.867,dx,dz,angle+4.2*seed,angle,.94+1.17*seed,tint)
    }
  }
  for(let i=0;i<324;i++)for(let j=0;j<197;j++){
    stand(666+(i+rnd())*.696,458+(j+rnd())*.691)
  }
  // The turf remains thick around the farm and inside the fence.
  for(let i=0;i<228;i++)for(let j=0;j<119;j++){
    const x=748+(i+rnd())*.47,z=480+(j+rnd())*.467
    const cover=smooth(x,748,763)*(1-smooth(x,841,854))*smooth(z,481,487)*(1-smooth(z,524,535))
    if(rnd()<cover)stand(x,z)
  }
  for(let i=0;i<714;i++){
    const x=796+99*rnd()
    stand(x,516+.16*(x-796)+.98*(rnd()-.5),.76)
  }
}
