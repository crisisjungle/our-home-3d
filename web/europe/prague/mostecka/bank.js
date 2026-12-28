// Malostranská záložna, Mostecká 38/28 and 40/26. IPR records 77325 and
// 77403. The photographed west elevation returns to the square as 38/24.
// Stocky paired brackets, open stone balusters and columns conceal each
// other in the oblique views. Keep them independent of the rectified wall.
import {roundBay} from './roundBay.js'
import {cornerLines,landing} from './square.js'
import {frame,lerp,mix} from '../vitus/mesh.js'

const pale=[.99,0,.33], shade=[.71,0,.3], edge=[1.065,0,.42]
const tower=[
  [-487.912,-131.427],[-487.678,-133.569],[-485.997,-134.918],[-483.855,-134.684],
  [-482.500,-132.996],[-482.740,-130.861],[-484.420,-129.512],[-486.563,-129.746],
]
const cx=-485.248,cz=-132.163
function cupola(b){
  // The upper eight surveyed arrises are present in city.bin. They meet
  // a simple pyramid. Fit a copper skin to the silhouette in P18 without
  // moving the 38.564 m drum rim or the original 42.707 m apex.
  const dome=[[38.517,1.054],[38.67,1.048],[39.071,1.032],[39.672,.976],[40.201,.87],
    [40.579,.728],[40.835,.593],[41.028,.443],[41.102,.379],[41.232,.374],[41.265,.262],
    [41.80,.256],[41.832,.297],[41.889,.283],[42.094,.244],[42.25,.192],[42.355,.079],[42.707,.006]]
  for(let i=0;i<8;i++){
    const a=tower[i],d=tower[(i+1)%8]
    const at=(u,y,scale)=>{
      const [x,z]=lerp(a,d,u)
      return [mix(cx,x,scale),y,mix(cz,z,scale)]
    }
    b.grid('bankCopper',4,dome.length-1,(u,v,h,j)=>at(u,...dome[j]),
      (u,v,p)=>[u,Math.min(1,(p[1]-38.52)/2.48)],[.87,0,.14])
    b.grid('bankLantern',20,25,(u,v)=>{
      const rim=Math.hypot((u-.49)*2.82,(v-.468)*4.15)
      const ring=Math.exp(-Math.pow((rim-1)*7,2))
      return at(u,mix(34.91,38.53,v),1.018+.066*ring+.083*(v>.82||v<.116))
    },null,pale)
    for(const y of [35.102,37.874,38.361]){
      b.grid('bankStone',1,3,(u,v,h,j)=>at(u,y+[-.08,.039,.138,.171][j],
        [1.05,1.129,1.128,1.045][j]),null,pale)
    }
    b.rail('bankCopper',dome.slice(0,10).map(([y,s])=>at(0,y,s+.015)),.043,5,edge)
    b.line('bankCopper',at(0,41.15,.266),at(0,41.86,.266),.044,5,edge)
  }
}

// P18 and E2 show two different depths. Survey profiles at the three
// addresses give the outer faces of the lower slab, upper slab and cap.
// The pale columns are engaged against the building behind the darker
// stone railing. The small bracket rosettes project from its soffit.
function balcony(b,f,middle,w,low,high,top,[first,second,attic]){
  const start=middle-w*.5,end=middle+w*.5
  const iron=[.302,0,.415],shadow=[.494,0,.384],mould=[.731,0,.517]
  function turned(x,y,z,h,r){
    b.lathe('bankStone',x,y,z,[[0,r],[.092*h,r],[.131*h,.711*r],[.175*h,.621*r],
      [.258*h,.879*r],[.339*h,.903*r],[.626*h,.418*r],[.762*h,.39*r],[.814*h,.67*r],
      [.867*h,r],[h,r]],8,[.676,0,.521])
  }
  for(const [level,reach,rise] of [[low,first,high-low],[high,second,top-high]]){
    const lip=reach-.151
    for(const [a,d,k,step,lit] of [[-.196,-.128,.873,.01,shadow],[-.128,-.062,.938,.08,mould],
      [-.062,.026,1,.12,iron],[.026,.128,.96,.066,shadow],[.128,.176,.921,.043,mould],
      [.813,.898,.941,.083,iron],[.898,.935,.959,.094,shadow]]){
      b.prism('bankStone',f,start-step,end+step,level+a,level+d,a>.7?lip-.144:.051,reach*k,lit)
    }
    for(let i=1;i<10;i++)turned(...f(mix(start+.101,end-.101,i/10),level+.152,lip),.672,.091)
    for(const edgeX of [start,end]){
      b.prism('bankStone',f,edgeX-.118,edgeX+.118,level+.806,level+.926,.08,lip+.022,iron)
      for(const d of [.421,.618,.803])turned(...f(edgeX,level+.153,lip*d),.67,.085)
      const left=edgeX-.148,right=edgeX+.148
      b.prism('bankStone',f,left,right,level+.083,level+.89,lip-.143,lip+.106,shadow)
      b.prism('bankStone',f,left+.027,right-.027,level+.216,level+.788,lip+.106,lip+.124,mould)
      const [x,y,z]=f(edgeX,level,.304)
      b.lathe('bankStone',x,y,z,[[.078,.202],[.851,.194],[.92,.165],[.986,.18],[1.062,.134],
        [rise-.562,.109],[rise-.526,.136],[rise-.487,.14],[rise-.322,.197],[rise-.103,.207]],12,[.79,0,.447])
      for(let j=0;j<5;j++)b.prism('bankStone',f,edgeX-.141,edgeX+.141,
        level-.808+j*.131,level-.675+j*.134,.097,lip*(.391+j*.142),j===3?mould:shadow)
      b.ring('bankStone',f,edgeX,level-.436,lip*.825,.077,.017,12,pale)
    }
    for(let j=0;j<8;j++){
      const u=mix(start+.269,end-.269,(j+.5)/8)
      b.prism('bankStone',f,u-.069,u+.069,level-.311,level-.189,.109,.382,shadow)
      b.ring('bankStone',f,u,level-.252,.378,.049,.014,8,edge)
    }
  }
  b.prism('bankStone',f,start-.138,end+.138,top-.181,top+.046,.108,attic-.056,mould)
  b.prism('bankStone',f,start-.184,end+.184,top+.046,top+.141,.107,attic,shadow)
  for(const [d,y,r,c] of [[attic-.046,.162,.078,pale],[attic-.014,.058,.036,mould],
    [attic-.052,-.037,.029,pale]]){
    b.rail('bankStone',Array.from({length:24},(_,i)=>{
      const a=(i/23-.5)*Math.PI
      return f(middle+.502*w*Math.sin(a),top+y+.734*Math.cos(a),d)
    }),r,6,c)
  }
  const arch=(s,t)=>{
    const x=(s-.5)*1.002*w
    const y=top+.083+.754*Math.sqrt(Math.max(0,1-(2*s-1)**2))*t
    return f(middle+x,y,attic-.123)
  }
  b.grid('bank',32,4,arch,(s,t)=>{
    // The shell and flanking roses of the west pediment in P18.
    const x=(s-.5)*.186
    return [.739+x,1-(.306-.041*Math.sqrt(Math.max(0,1-(2*s-1)**2))*t)]
  },[.908,0,.382])
}

function cornerEntrance(b){
  // Keep this diagonal facade separate from both shop windows. F1 looks
  // squarely into the voussoirs below the curved bay. P18 is the only
  // exposure here with an unobstructed view of the upper date panel.
  const chamfer=landing
  const width=chamfer.w
  const edge=(s,extra)=>s*(width+2*extra)-extra
  const smooth=x=>Math.max(0,Math.min(1,x))
  b.prism('bankStone',chamfer,-.094,width+.094,9.415,32.41,-.309,.127,pale)
  const ordinate=(s,t)=>{
    const span=1-((s-.522)/.249)**2
    const crown=.523+.148*Math.sqrt(Math.max(0,span))
    const inner=Math.min((s-.273)*1.88,(.771-s)*1.88,(crown-t)*4.575)
    const depth=.387-.236*smooth(inner/.107)+.047*smooth(1.-Math.abs(inner+.043)/.046)
    return chamfer(edge(s,.073),mix(9.485,14.485,t),depth)
  }
  b.grid('bankPier',42,37,ordinate,null,(u,v)=>[1.,u>.38&&u<.617&&v>.17&&v<.43?.12:0,.885])
  for(const x of [0,1]){
    b.grid('bankPier',4,16,(u,v)=>lerp(ordinate(x,v),chamfer(edge(x,.073),mix(9.485,14.485,v),-.22),u),
      (u,v)=>[x,v],[.82,0,.81])
  }
  b.grid('bankFrieze',6,30,(s,t)=>chamfer(edge(s,.134),mix(27.561,32.504,t),.19+
    .05*(t>.391&&t<.449||t>.72&&t<.785)),null,pale)
  b.prism('bankStone',chamfer,-.187,width+.187,32.305,32.536,-.174,.269,pale)
}

export function bankDetails(b){
  cupola(b)
  roundBay(b)
  cornerEntrance(b)
  const line=key=>frame(cornerLines[key].slice(0,2),cornerLines[key].slice(2))
  const west=line('bank'),first=line('house28'),last=line('house26')
  balcony(b,west,11.46,2.691,18.721,23.112,26.925,[1.371,1.106,.7])
  balcony(b,first,2.271,2.693,18.701,23.063,26.901,[1.317,1.261,.673])
  balcony(b,first,18.937,2.811,18.757,23.126,26.95,[1.521,1.318,.954])
  balcony(b,last,14.772,2.717,18.749,23.128,26.962,[1.658,1.477,1.156])
  // Soffit and fascia between the building survey and the roof edge.
  for(const [side,w] of [[first,1.294],[last,1.049],[landing,1.541]]){
    for(const [a,c,k] of [[31.606,31.691,.312],[31.691,31.837,.439],
      [31.837,31.936,.661],[31.936,32.089,.771],[32.089,32.243,.914],[32.243,32.384,1]])
      b.prism('bankStone',side,-.085,side.w+.083,a,c,.083,w*k,[.847,0,.479])
  }
}
