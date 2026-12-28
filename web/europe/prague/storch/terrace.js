// Cafe furniture in A19. The width of each terrace is checked against
// the 2023 and 2026 awning envelopes. A19 determines the summer state.
// Do not mix in the folded umbrellas in A10 or the 2023 replacement
// canopy over the next restaurant.
import {axes,local,texture,mortar,pale,slate,dye} from './frame.js'
import {tables} from './layout.js'
import {TAU} from '../vitus/mesh.js'
const bronze=[.158,.065,.023],cane=[.214,.087,.029],seat=[.013,.054,.024]
const top=[.224,.139,.093],foot=[.032,.024,.019]
const posts=[1.013,5.397,7.904,12.26]
const dFront=5.42
const parasols=[
  [3,2.317,6.022,1.471,3.289],[3,5.289,5.606,1.471,3.279],[3,8.242,5.558,1.471,3.234],
  [3,2.317,2.409,1.471,3.253],[3,5.289,2.329,1.471,3.244],[3,8.242,2.31,1.471,3.251],
  [4,1.387,2.294,1.521,3.427],[4,4.474,2.294,1.521,3.455],
  [4,1.387,6.246,1.521,3.429],[4,4.474,6.249,1.521,3.446]
]
// Each rectangle encloses the table, four reclined cane chairs and
// their splayed legs. Keep both the inter-row aisle and the door side
// accessible. Padding is the radius of the walking camera.
const solids=[[],[],[],[],[]]
function reserve(i,u,d,w,h){solids[i].push([u,d,w,h])}
for(const [i,u,d,pairs]of tables)reserve(i,u,d,.914,pairs?.598:.3)
for(const u of posts)reserve(2,u,dFront,.506,.267)
for(const u of [posts[0],posts[3]])reserve(2,u,.295,.047,.047)
for(const [i,u,d]of parasols){
  // The middle parasols pass through a table. The other cast-iron
  // feet sit in the narrow slot between neighbouring pairs.
  reserve(i,u,d,.146,.146)
}
export function storchObstacle(x,z){
  if(x<702||x>740||z< -84||z> -50)return false
  for(let i=2;i<=4;i++){
    const [u,d]=local(axes[i],x,z)
    if(d<0||d>8.11||u< -1.7||u>axes[i].w+1.72)continue
    for(const [a,c,w,h]of solids[i]){
      const du=Math.max(0,Math.abs(u-a)-w)
      const dd=Math.max(0,Math.abs(d-c)-h)
      if(du*du+dd*dd<.177*.177)return true
    }
  }
  return false
}
function awning(b,walk){
  const f=axes[2],edgeH=u=>10.222-.008*u
  const outer=.273
  // Stone counterweights resolve as four cream steps under the
  // narrow off-white uprights. Each rests on its own ground triangle.
  for(const u of posts){
    const [x,z]=f.plan(u,dFront),g=walk(x,z),h=edgeH(u)
    b.prism('work',f,u-.503,u+.503,g-.053,g+.272,dFront-.262,dFront+.262,dye(mortar,.836))
    b.prism('work',f,u-.506,u+.506,g+.244,g+.321,dFront-.267,dFront+.267,pale)
    b.prism('work',f,u-.128,u+.128,g+.321,g+.364,dFront-.111,dFront+.111,bronze)
    b.post('work',x,z,.046,g+.362,h+.094,8,pale)
    if(u===posts[0]||u===posts[3]){
      const [a,c]=f.plan(u,.295)
      b.post('work',a,c,.047,walk(a,c)-.021,11.989,8,pale)
    }
  }
  const a=posts[0]-.095,c=posts[3]+.095
  const surface=(u,t)=>f(u,edgeH(u)+(1.747+.014*u)*t-.133*Math.sin(Math.PI*t),
                            dFront+.074-(dFront+.074-outer)*t)
  b.grid('front',12,7,(r,t)=>surface(a+(c-a)*r,t),
    (r,t)=>texture('cloth',r,t),.976)
  for(const u of [a,...posts.slice(1,3),c]){
    const points=Array.from({length:8},(_,j)=>surface(u,j/7))
    b.rail('work',points,.023,6,pale)
    b.line('work',surface(u,0),surface(u,1),.035,6,pale)
    b.line('work',f(u,edgeH(u)-.081,dFront),surface(u,.247),.029,5,slate)
  }
  b.line('work',surface(a,1),surface(c,1),.062,8,pale)
  b.line('work',surface(a,0),surface(c,0),.066,7,pale)
  b.grid('front',74,1,(r,t)=>{
    const u=a+(c-a)*r
    return f(u,edgeH(u)+.014-.338*(1-t),dFront+.138+.008*Math.sin(73*r))
  },(r,t)=>texture('valance',r,t),.91)
}
function shade(b,walk,[i,u,d,r,h]){
  const f=axes[i],[x,z]=f.plan(u,d),y=walk(x,z)
  // Brass finial, square linen panels and the four ribs under
  // them. Keep the printed motif inside its actual triangular crop.
  const apex=f(u,y+h,d),rim=2.246
  b.post('work',x,z,.034,y-.021,y+h+.058,7,bronze)
  b.lathe('work',x,y,z,[[-.016,.081],[.058,.081],[.123,.042],[.227,.039]],8,foot)
  b.lathe('work',x,y,z,[[h-.01,.045],[h+.045,.057],[h+.107,.033],[h+.117,.001]],8,bronze)
  const edge=(k,s)=>{
    const a=(k+.5)*TAU/4,mid=Math.sin(Math.PI*s)
    const radius=r*(1.-.037*mid)*Math.SQRT2
    return f(u+radius*((1-s)*Math.cos(a)-s*Math.sin(a)),
      y+rim-.039*mid,d+radius*((1-s)*Math.sin(a)+s*Math.cos(a)))
  }
  for(let j=0;j<4;j++){
    const spoke=edge(j,0)
    b.line('work',apex,spoke,.016,4,dye(pale,.786))
    b.line('work',f(u,y+2.091,d),spoke.map((v,k)=>v*.566+apex[k]*.434),.011,4,cane)
    b.grid('front',4,3,(s,t)=>{
      const v=edge(j,s)
      return v.map((n,k)=>n*(1-t)+apex[k]*t-(k===1?.079*Math.sin(t*Math.PI):0))
    },(s,t)=>texture('parasol',(.055+.757*s)*(1-t)+.744*t,.071+.731*t),.848-.042*(j%2))
    b.rail('work',[edge(j,0),edge(j,.5),edge(j,1)],.012,4,pale)
  }
}
function chair(b,walk,f,centre,d,sign){
  const u=centre+.614*sign,wood=d>4?cane:dye(cane,.619)
  const at=(x,y,z)=>f(u+sign*x,y,d+z)
  const g=(x,z)=>walk(...f.plan(u+sign*x,d+z))
  const y=g(0,0)
  // Continuous bent cane, slight outward rake and crossed stretchers.
  for(const z of [-.205,.205]){
    b.rail('work',[at(-.226,g(-.226,z)-.009,z),at(-.174,y+.441,z*.925),
      at(.178,y+.441,z*.925),at(.25,g(.25,z)-.009,z)],.018,4,wood)
    b.line('work',at(.193,y+.399,z*.918),at(.238,y+.806,z),.018,4,wood)
    b.line('work',at(-.2,y+.229,z),at(.196,y+.341,z),.012,4,bronze)
  }
  const back=(s,t)=>{
    const a=(s-.5)*Math.PI*.813
    return at(.077+(.163+t*.042)*Math.cos(a),y+.554+.251*t+.068*t*Math.cos(a),
      Math.sin(a)*(.188+.057*t))
  }
  b.grid('front',6,1,back,(s,t)=>texture('seat',s,t),d>4?.95:.51)
  b.rail('work',Array.from({length:7},(_,i)=>back(i/6,1)),.021,4,wood)
  b.line('work',at(-.167,y+.264,-.202),at(.203,y+.302,.202),.012,4,bronze)
  b.prism('work',f,u-.19,u+.19,y+.42,y+.466,d-.201,d+.201,seat)
}
function setting(b,walk,[i,u,d,pairs]){
  const f=axes[i],[x,z]=f.plan(u,d),y=walk(x,z)
  const half=pairs?.557:.264
  b.prism('work',f,u-.334,u+.334,y+.714,y+.769,d-half,d+half,top)
  b.prism('work',f,u-.292,u+.292,y+.647,y+.714,d-half+.057,d+half-.057,bronze)
  for(const gap of (pairs?[-.287,.287]:[0])){
    const [a,c]=f.plan(u,d+gap)
    b.lathe('work',a,walk(a,c),c,[[-.023,.198],[.042,.183],[.109,.058],[.682,.036]],6,foot)
    for(const sign of [-1,1])chair(b,walk,f,u,d+gap,sign)
  }
}
export function terrace(b,walk){
  awning(b,walk)
  for(const q of parasols)shade(b,walk,q)
  for(const q of tables)setting(b,walk,q)
  return {tables:tables.length,chairs:tables.reduce((n,t)=>n+(t[3]?4:2),0),
    stoneBases:posts.length,parasols:parasols.length}
}
