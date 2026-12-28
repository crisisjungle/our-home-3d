// Counterfaçade. Same horizontal datum as milan/west.js and the surveyed
// heights of the exterior openings. The glass continues behind the balustrade.
import {crown,line} from './stone.js'
import {mantle,uv} from './reliefs.js'
import glass from './glassWest.json' with {type:'json'}
import atlas from './porch.json' with {type:'json'}
import {lights,centreDrop} from '../milan/west-apertures.js'
import {westHigh} from './west-high.js'
const half=Math.PI/2,stone=0xe4d6c7,edge=0xcab79f,soot=0x695444
const oak=0x332519,black=0x211f1b
const panes=[
  // south to north, looking west from the nave
  [23.115,'michele'],[13.659,'carlo'],[0,'assunta'],[-13.819,'ambrogio'],[-23.255,'tecla']
]
function panel(k,id,x,y,z,w,h,tint=0xfffaf2){
  const [u,v,W,H]=atlas[id]
  k.panel('porch',x,y,z,w,h,-half,tint,[W,H,u,v])
}
function roundLight(k,name,z,width,foot,peak,rise){
  const r=width/2,h=peak-foot,top=peak-rise
  const isCentral=z===0,X=isCentral?lights.centre[0].pane:1.667
  const point=(a,b,d=0)=>[X+d,b,z-r*a]
  const shape=(t)=>top+crown(t,r,rise)
  k.grid('glassWest',38,5,(u,v)=>{
    const t=Math.sin((u-.5)*Math.PI),y=foot+v*(shape(t)-foot)
    return [...point(t,y),...uv(glass,name,(t+1)*.5,(y-foot)/h)]
  },name==='tecla'?0xe0dcd8:0xffffff)
  const reveal=2.097-X
  k.grid('stone',38,2,(u,v)=>{
    const t=Math.sin((u-.5)*Math.PI)
    return [...point(t,shape(t),v*reveal),u*3,v*.28,.48+v*.36]
  },edge)
  for(const s of [-1,1]){
    k.box('stone',X+reveal*.5,foot,z+s*(r+.27),reveal,top-foot,.54,edge)
    for(const [d,rad,tint] of [[.03,.063,soot],[reveal,.074,stone],[reveal-.09,.044,0xa69482]]){
      const pts=line(30,u=>{const t=Math.sin((u-.5)*Math.PI);return point(t,shape(t),d)})
      if(s<0)k.rib('stone',pts,rad,tint,7)
      k.rib('stone',[point(s,foot,d),point(s,top,d)],rad,tint,7)
    }
  }
  const count=isCentral?3:({michele:3,carlo:4,tecla:3,ambrogio:4}[name])
  for(let i=1;i<count;i++){
    const a=2*i/count-1
    k.rib('iron',[point(a,foot,.014),point(a,shape(a),.014)],.013,black,5)
  }
}

// Two pairs of short volutes and three lengths of egg-and-dart moulding
// on Botev's interior photograph. The breaks are above the inner pair,
// where the central course steps back from the two projecting ends.
function eggs(k,x,y,z,w,n,slope=0){
  const step=w/n
  const at=a=>[x,y+slope*a,z+a]
  k.rib('stone',[at(-w/2),at(w/2)],step*.348,soot,5)
  for(let i=0;i<n;i++){
    const a=step*(i+.5)-w/2
    const [px,h,c]=at(a)
    k.lathe('stone',px+step*.321,c,[
      [h-step*.384,step*.059],[h-step*.177,step*.229],[h+step*.017,step*.246],
      [h+step*.246,step*.208],[h+step*.284,.002]],7,stone)
    const u=c-step*.49
    k.rib('stone',[[px+step*.277,h-step*.296,u],[px+step*.305,h+step*.242,u]],step*.067,edge,4)
  }
}
function consoles(k,base){
  k.box('stone',2.026,base-.466,0,.894,.104,6.095,edge)
  k.box('stone',2.042,base-.548,0,.86,.071,6.021,stone)
  eggs(k,2.401,base-.311,0,3.24,12)
  for(const s of [-1,1]){
    const a=2.35*s
    k.box('stone',2.302,base-.504,a,.581,.483,1.456,edge)
    k.box('stone',2.362,base-.446,a,.538,.114,1.541,stone)
    k.box('stone',2.376,base-.111,a,.524,.127,1.614,stone)
    eggs(k,2.598,base-.226,a,1.498,6)
    for(const c of [1.914,2.586]){
      const z=c*s,y=base-1.56
      k.box('stone',2.022,y,z,.841,1.114,.411,edge)
      k.box('stone',2.039,y-.052,z,.905,.064,.517,stone)
      k.box('stone',2.014,y+.113,z,.892,.051,.489,stone)
      for(let j=-2;j<=2;j++)k.box('stone',2.462,y+.014,z+.084*j,.076,.085,.045,edge)
      const profile=[[0,2.47,.91],[.058,2.455,.888],[.117,2.411,.834],
        [.304,2.403,.797],[.618,2.52,.779],[.798,2.552,.81],
        [.854,2.55,.87],[.912,2.574,1],[1,2.633,1]]
      k.grid('porch',6,profile.length-1,(u,v)=>{
        const [t,x,b]=profile[Math.round(v*(profile.length-1))]
        return [x+.034*Math.sin(u*Math.PI),y+.176+t*.876,z+(.5-u)*.41*b,...uv(atlas,'volute',u,t)]
      })
      for(const f of [-1,1]){
        const line=profile.map(([t,x,b])=>[x,y+.176+t*.876,z+f*.206*b])
        k.rib('stone',line,.031,edge,6)
      }
    }
  }
}

function upperSill(k,{axis:z,width,sill:foot}){
  const X=1.667,r=width/2,isCentral=z===0
  const base=foot-(isCentral?centreDrop:0)
  if(isCentral)consoles(k,base)
  k.box('stone',X+.32,base-.31,z,.91,.32,width+3.1,stone)
  k.box('stone',X+.32,base-.58,z,.83,.24,width+2.81,edge)
  for(const s of [-1,1]){
    const position=z+s*(r+.58),y=foot+(isCentral?2.56:1.09),h=isCentral?2.78:1.9
    if(!isCentral){
      k.box('stone',X+.29,base-1.27,position,.68,.83,.59,edge)
      panel(k,'volute',X+.64,base-1.25,position,.55,.76)
    }
    k.lathe('stone',X+.38,position,[[y-.46,.13],[y-.12,.44],[y, .42],[y,0]],8,edge)
    mantle(k,'porch',atlas,s===1?'upperLeft':'upperRight',[[.028,.45,.59],[.12,.29,.67],[.19,.32,.6],[.24,.17,.86],[.45,.11,.92],[.82,.26,.78],[.98,.28,.75]],
      (a,b,c)=>[X+.35+h*c,y+b*h,position-a*h])
  }
}
function pediment(k,z,y,w,tall){
  const rise=w*.188,x=tall?2.91:2.68
  k.box('stone',(x+1.6)/2,y-.55,z,x-1.6,.55,w-.07,0xb1987b)
  k.box('stone',(x+1.48)/2,y-.38,z,x-1.41,.184,w+.17)
  k.box('stone',(x+1.65)/2,y-.19,z,x-1.54,.2,w-.04,edge)
  panel(k,'dentil',x+.038,y-.435,z,w-.13,.25)
  if(tall){
    for(const s of [-1,1]){
      eggs(k,x-.118,y+rise*.5-.139,z+w*.225*s,w*.45,16,-s*.376)
      eggs(k,x+.038,y-.378,z+w*.379*s,w*.202,7)
    }
    eggs(k,x+.023,y-.474,z,w*.556,18)
  }
  for(const s of [-1,1]){
    k.grid('stone',1,2,(u,v)=>[x-.51,y+v*rise*(1-u),z+s*w*.5*u,u,v,.45+.4*u],edge)
    k.quad('stone',[1.56,y+rise,z],[x,y+rise,z],[x,y,z+s*.5*w],[1.56,y,z+s*.5*w],edge)
    for(const [d,dy,r,tint] of [[-.24,.074,.26,edge],[-.018,.084,.137,stone],[0,-.06,.063,soot]]){
      k.rib('stone',[[x+d,y+rise+dy,z],[x+d,y+dy,z+s*.5*w]],r,tint,6)
    }
    k.grid('porch',1,1,(u,v)=>[x+.046,y+rise*u+.24*v,z+s*w*.5*(1-u),...uv(atlas,'cornice',u,v)])
  }
  if(!tall){
    k.lathe('stone',x-.434,z,[[y,.46],[y+.51,.46],[y+.76,.18]],10,edge)
    panel(k,'angel',x+.078,y-.02,z,1.06,.81)
  }
}
function gallery(k,z,y,w,tall){
  const x=tall?3.23:2.695,h=tall?1.368:.94,d=x-1.63
  const edgeX=x+.12
  for(const [dy,b,H,col] of [[-.39,.15,.3,0x776757],[-.24,.25,.135,edge],[-.107,.32,.157,stone],[.045,.03,.092,edge]]){
    k.box('stone',1.6+(d+b)*.5,y+dy,z,d+b,H,w+b*1.78,col)
  }
  for(const s of [-1,1]){
    k.box('stone',x-.135,y,z+s*(w*.5-.46),.68,h,.97,edge)
    panel(k,'plaque',x+.21,y+.08,z+s*(w*.5-.46),.81,h-.17)
    k.box('stone',x-.095,y+h-.035,z+s*(w*.5-.46),.87,.18,1.124,stone)
  }
  if(tall){
    k.box('stone',x-.123,y,z,.62,h,1.01,edge)
    panel(k,'plaque',x+.19,y+.09,z,.848,h-.12)
    k.box('stone',x-.14,y+h-.04,z,.81,.168,1.17,stone)
  }
  const n=tall?8:11
  for(let i=0;i<n;i++)for(const s of tall?[-1,1]:[1]){
    const r=tall?.18:.125,center=z+s*(tall?.53+(w*.5-1.47)*(i+.5)/n:(w-1.82)*((i+.5)/n-.5))
    const profile=[[0,.99],[.12,1.08],[.16,.72],[.325,.61],[.4,.96],[.49,1.06],[.54,1.04],[.67,.73],[.76,.62],[.89,1],[1,.81]]
    k.lathe('stone',x-.087,center,profile.map(([a,b])=>[y+h*a,b*r]),8,edge)
  }
  k.box('stone',edgeX-.2,y+h-.166,z,.54,.154,w-.18,edge)
  k.box('stone',x-.067,y+h-.052,z,.67,.134,w,stone)
  panel(k,'steps',x+.275,y+h-.082,z,w-.16,.16)
}
function frame(k,z,key){
  const tall=key==='assunta'
  const height=tall?7.69:6.2,width=tall?3.43:2.46,r=width/2
  const peak=tall?26.64:18.137,foot=peak-height
  roundLight(k,key,z,width,foot,peak,r)
  const shelf=tall?18.425:11.887
  const y=tall?28.512:20.35,w=tall?6.64:4.97
  const X=tall?2.352:2.231,jamb=tall?2.616:2.09
  for(const s of [-1,1]){
    const z1=z+jamb*s
    k.box('stone',1.91,foot,z+s*(r+.34),.574,peak-foot+.3,.61,0xc6b09c)
    for(const dz of [.09,.19,.52]){
      k.rib('stone',[[2.17,foot,z+s*(r+dz)],[2.17,peak+.13,z+s*(r+dz)]],dz>.4?.092:.044,edge)
    }
    k.box('stone',(1.61+X)/2,foot,z1,X-1.61,y-foot-.34,tall?.61:.444,stone)
    const head=y-(tall?2.17:1.83)
    panel(k,tall?'frame':'pilaster',X+.009,foot+.1,z1,tall?.578:.408,head-foot-.09)
    k.box('stone',X-.23,head,z1,.65,.225,.64,edge)
    panel(k,'flute',X+.044,head+.17,z1,.49,y-head-.58)
    k.box('stone',X-.169,y-.73,z1,.84,.11,.78,edge)
    if(tall)panel(k,'volute',X+.109,head-.49,z1,.59,.71)
    else panel(k,'rosette',2.16,peak-.29,z+s*1.18,.476,.47)
  }
  k.box('stone',1.903,peak+.114,z,.566,y-peak-.244,w-.94,edge)
  if(tall){
    panel(k,'tablet',2.233,26.966,0,4.32,.961)
    for(const dy of [26.744,26.862,27.932])k.box('stone',2.076,dy,0,.437,.102,4.55,edge)
  }else{
    k.box('stone',2.028,18.033,z,.374,.447,.258,edge)
    panel(k,'volute',2.241,18.022,z,.269,.5)
  }
  pediment(k,z,y,w,tall)
  gallery(k,z,shelf,tall?10.071:4.42,tall)
  if(!tall)for(const s of [1,-1]){
    k.box('stone',1.997,shelf-1.22,z+s*1.57,.81,.932,.69,edge)
    panel(k,'flute',2.41,shelf-1.21,z+s*1.57,.64,.858)
    k.box('stone',2.014,shelf-1.218,z+s*1.57,.878,.126,.814)
  }
}
function archbishops(k){
  // Botev's plate sg23L. The two figures stand on the end posts.
  const left=[[.028,.55,.638],[.076,.519,.72],[.17,.537,.71],[.218,.397,.818],[.283,.319,.867],[.376,.25,.903],[.414,.18,.934],[.488,.321,.944],[.58,.354,.926],[.68,.283,.856],[.896,.229,.807],[.969,.22,.766],[.998,.236,.767]]
  const right=[[.021,.453,.516],[.091,.4,.58],[.161,.42,.57],[.211,.297,.736],[.239,.23,.746],[.326,.153,.82],[.38,.174,.94],[.415,.221,.928],[.57,.21,.84],[.795,.265,.872],[.969,.28,.885],[.995,.28,.91]]
  for(const s of [1,-1]){
    const y=19.962,z=4.57*s,h=3.226
    mantle(k,'porch',atlas,s===1?'bishop':'saint',s===1?left:right,
      (a,b,c)=>[3.095+h*c,y+h*b,z-a*h],{ratio:.529})
    k.lathe('stone',3.079,z,[[19.876,.61],[19.963,.638],[19.971,0]],8,edge)
    if(s===1){
      k.rib('stone',[[3.07,y+2.218,z+.142],[3.193,y+1.747,z+.533],[3.32,y+1.86,z+.8],[3.41,y+1.85,z+.98]],[.174,.167,.086,.042],edge)
    }else{
      k.rib('stone',[[3.11,y+2.157,z+.393],[3.12,y+2.121,z+.731],[3.314,y+2.57,z+.829],[3.317,y+2.906,z+.828]],[.165,.153,.095,.063],stone)
      for(let j=-1;j<3;j++)k.rib('stone',[[3.31,y+2.818,z+.825],[3.33,y+2.999+j*.021,z+.795+j*.055]],.017,stone)
    }
  }
}
function door(k,z){
  const main=!z,w=main?6.91:3.25,h=main?11.334:6.9,x=main?2.29:1.98
  const r=w*.5
  k.box('oak',1.84,0,z,.41,h,w+.39,black)
  k.box('oak',x-.177,0,z,.355,h,w,oak)
  for(const s of [-1,1]){
    const a=z+s*(r+.13)
    const scale=main?1:.59
    k.box('oak',x-.043,0,a,.308,h,.307,black)
    panel(k,'edge',x+.116,.15,a,.263,h-.33)
    k.box('stone',x-.204,0,z+s*(r+.448),.54,h,.328,edge)
    k.rib('stone',[[x+.063,0,z+s*(r+.388)],[x+.063,h,z+s*(r+.388)]],.054,soot)
    const b=z+s*(r/2)
    for(const [y,H,part] of [[.044,.305,'plinth'],[.374,.232,'leaf']]){
      const W=r-.44*scale
      panel(k,part,x+.022,y*h,b,W,H*h)
      for(const t of [-1,1]){
        k.box('oak',x+.041,y*h,b+t*(W*.5+.03),.097,H*h,.104*scale,0x433025)
        k.box('oak',x+.034,(y+.5*H+t*H*.5)*h,b,.097,.105*scale,W,0x3e2c24)
      }
    }
    k.box('oak',x+.048,.345*h,b,.074,.183*scale,r-.05,black)
    k.box('oak',x+.101,.625*h,b,.177,.283*scale,r-.16,0x2d241f)
    if(main)k.box('lit',x+.089,.659*h,b,.05,.016,r*.556,0xdaebef)
    k.rib('gold',[[x+.092,.93,z+.224*s],[x+.218,.95,z+.224*s],[x+.218,1.32,z+.224*s],[x+.093,1.36,z+.224*s]],.032,0x9b7747)
  }
  k.box('oak',x+.034,0,z,.084,.635*h,.085,black)
  panel(k,'fanlight',x+.027,h*.704,z,w-.69,h*.215)
  for(const y of [.667,.698,.931,.957,.979]){
    k.box('oak',x+.043,y*h,z,.271,.019*h,w+(y>.95?.68:.41),y===.698?0x553b27:oak)
  }
  if(main)return
  k.box('stone',1.972,h,z,.763,.33,w+1.33,edge)
  for(const s of [-1,1]){
    k.box('stone',1.944,0,z+s*2.191,.68,7.614,.613,edge)
    k.box('stone',1.969,0,z+2.18*s,.75,1.16,.796,stone)
    k.box('stone',1.94,7.4,z+2.192*s,.97,.31,.83,stone)
  }
  k.box('stone',1.871,h+.329,z,.541,1.13,4.19,edge)
  k.box('stone',1.983,8.34,z,.85,.414,5.736,edge)
  k.rib('stone',line(24,t=>[2.159,8.819+1.091*(1-(2*t-1)**2),z+(t-.5)*5.737]),.243,edge,8)
  k.rib('stone',line(24,t=>[2.389,8.908+1.097*(1-(2*t-1)**2),z+(t-.5)*5.785]),.061,stone,7)
}
function granite(k){
  // Local y measurements from mn77L, constrained by door and balcony
  // heights from westfit.py. Preserve the contours in the source plane.
  const fit=y=>y<11.94?y*11.334/11.94:11.334+(y-11.94)*(18.425-11.334)/(19.82-11.94)
  const mapping=(x,y,z)=>[x-Math.max(0,(y-16.3)*.115),fit(y),z]
  const section={
    grid:(m,u,v,fn,c)=>k.grid(m,u,v,(a,b)=>{
      const [x,y,z,...rest]=fn(a,b)
      return [...mapping(x,y,z),...rest]
    },c),
    box:(m,x,y,z,w,h,d,c)=>k.box(m,...mapping(x,y,z),w,fit(y+h)-fit(y),d,c),
    panel:(m,x,y,z,w,h,...tail)=>k.panel(m,...mapping(x,y,z),w,fit(y+h)-fit(y),...tail),
    lathe:(m,x,z,rows,...tail)=>k.lathe(m,x,z,rows.map(([y,r])=>[fit(y),r]),...tail),
    rib:(m,rows,...tail)=>k.rib(m,rows.map(p=>mapping(...p)),...tail)
  }
  graniteProfile(section)
}
function graniteProfile(k){
  for(const s of [-1,1]){
    const z=s*4.547,x=2.96
    k.box('stone',x,0,z,1.64,1.853,1.759,0xb59b83)
    for(const [y,w,h,c] of [[0,1.82,.25,soot],[1.77,1.81,.25,edge],[1.97,1.76,.11,stone],[2.08,1.638,.19,0x927868],[2.25,1.54,.14,stone],[13.49,1.427,.341,edge],[15.21,1.91,.266,stone]]){
      k.box('stone',x,y,z,w,h,w,c)
    }
    k.lathe('stone',x,z,[[2.35,.727],[2.428,.749],[2.583,.645],[2.603,.58],[13.526,.52],[13.69,.667]],24,0xbf9777)
    for(let i=0;i<6;i++)k.grid('porch',7,8,(u,v)=>{
      const t=(i+u-.5)*Math.PI/3,r=.649-.094*v
      return [x+r*Math.cos(t),2.63+v*10.922,z-r*Math.sin(t),...uv(atlas,'pink',i%2===0?u:1-u,v),.875+.07*Math.sin(u*3)]
    })
    k.lathe('stone',x,z,[[13.68,.631],[13.89,.63],[14.55,.78],[14.99,.844],[15.24,.915]],16,edge)
    for(let i=0;i<4;i++)k.grid('porch',16,5,(u,v)=>{
      const t=(i+u-.5)*half,r=.648+.38*v+.05*Math.sin(v*8+u*6)
      return [x+r*Math.cos(t),13.731+v*1.496,z-r*Math.sin(t),...uv(atlas,'capital',u,v)]
    })
    for(const i of [-1,1])for(const j of [-1,1]){
      const X=x+i*.58,Z=z+j*.61
      k.rib('stone',line(12,u=>[X+i*(.11+.164*u)*Math.sin(5*u),14.84-(.11+.164*u)*Math.cos(5*u),Z+j*.143]),.1,stone)
    }
  }
  k.box('stone',1.964,11.931,0,.81,3.66,7.71,stone)
  panel(k,'dedication',2.391,12.027,0,7.43,1.538)
  k.box('stone',2.18,13.57,0,.801,.188,7.63,edge)
  k.box('stone',2.19,13.757,0,.78,.083,7.55,stone)
  panel(k,'key',2.584,13.254,0,.989,1.262)
  for(const [y,h,d,w,c] of [[14.739,.26,2.056,10.83,edge],[15.06,.413,2.11,10.922,stone],[15.477,.184,2.201,11.36,soot],[15.657,.31,2.379,11.74,edge],[15.962,.41,2.45,11.85,stone]]){
    k.box('stone',1.61+d/2,y,0,d,h,w,c)
  }
  // Three actual consoles beneath the projecting balcony. Follow the soffit
  // with the separate photographic coffer units seen when standing below.
  for(const z of [-4.54,0,4.54]){
    k.box('stone',2.764,16.35,z,2.32,2.25,1.161,edge)
    k.box('stone',2.963,16.351,z,2.571,.481,1.523,stone)
    k.box('stone',2.971,18.294,z,2.646,.47,1.68,stone)
    k.rib('stone',[[3.923,16.668,z],[3.973,17.787,z],[4.36,18.531,z]],[.346,.321,.563],edge,9)
  }
  for(const [y,d,w,h,c] of [[18.63,2.468,11.25,.206,0x917e6d],[18.84,2.77,11.95,.21,edge],[19.06,2.98,12.19,.238,stone],[19.27,2.855,11.86,.214,edge],[19.472,2.916,12.05,.22,stone]]){
    k.box('stone',1.61+d/2,y,0,d,h,w,c)
  }
  for(let j=-8;j<=8;j++){
    const z=.698*j
    k.box('stone',4.115,18.707,z+.336,.68,.353,.164,edge)
    k.grid('porch',1,1,(u,v)=>[4.42-v*.739,18.796,z+.306-u*.612,...uv(atlas,'frieze',u,v)])
  }
}
export function west(k){
  for(const opening of westHigh(k))upperSill(k,opening)
  for(const [z,key] of panes){
    door(k,z)
    frame(k,z,key)
  }
  granite(k)
  archbishops(k)
}
