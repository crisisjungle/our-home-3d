// Longitudinal altars, in the visitor's coordinates. U runs to the right,
// Y is the chapel floor datum and D is measured out from the masonry.
// UVs come from individual rectified plates. The plates are not backdrops.
import plates from './altars.json' with {type:'json'}
import {sites} from './register.js'
import {footprint,candles} from './access.js'
import {sixthScreen} from './sixth.js'

const mat='aisleAltars',pale=0xcabcaa,white=0xe3d6c4,rust=0x695645,dark=0x2a221c
const brass=0xb59453,black=0x211e1b
const PI=Math.PI
const clamp=v=>Math.max(0,Math.min(1,v))
const mix=(a,b,t)=>a+(b-a)*t
const both=[-1,1]

function builder(k,site){
  const {x,z,dx,dz,ox,oz,n}=site
  const [w,h,s,t,du,dv]=plates[n]
  const point=(u,y,d)=>[x+dx*u+ox*d,y,z+dz*u+oz*d]
  const uv=(u,y)=>[s+du*clamp(.5+u/w),t+dv*clamp(y/h)]
  // The colour plates already include some illumination. Compensate for
  // self-shadow under the cornices and the real lamps aimed at the reliefs.
  const at=(u,y,d,r=u,q=y,gain=1)=>{
    const wash=n===9?1.91:n===19?1.55:n===33?1.21:n===34?1.33:1.64
    return [...point(u,y,d),...uv(r,q),gain*wash]
  }
  const width=(a,b,y,Y,back,front,tone=pale,key='stone')=>{
    const [X,,Z]=point((a+b)/2,y,(back+front)/2)
    k.box(key,X,y,Z,b-a,Y-y,front-back,tone,Math.atan2(dz,dx))
  }
  const base=(r,y,Y,d,c,key)=>width(-r,r,y,Y,.016,d,c,key)
  const face=(a,b,y,Y,d,src=[a,b,y,Y],tint=0xffffff)=>{
    const [l,r,j,m]=src
    k.grid(mat,1,1,(u,v)=>at(mix(a,b,u),mix(y,Y,v),d,mix(l,r,u),mix(j,m,v)),tint)
  }
  const block=(a,b,y,Y,back,d,c=pale,src)=>{
    width(a,b,y,Y,back,d-.012,c)
    face(a,b,y,Y,d,src)
  }
  const bead=(pts,r,c=pale,key='stone',segments=6)=>
    k.rib(key,pts.map(p=>point(...p)),r,c,segments)

  // The front and four returns have independent normals. Keep the broken
  // pediment and the round-headed tympanum open above their silhouettes.
  function shaped(a,b,lo,hi,back,d,segments=12,tone=pale){
    const line=(u,v)=>mix(lo(u),hi(u),v)
    k.grid(mat,segments,1,(u,v)=>at(mix(a,b,u),line(u,v),d))
    for(const v of [0,1])k.grid('stone',segments,1,(u,f)=>
      [...point(mix(a,b,u),line(u,v),mix(back,d,f)),u,f*.31,.51+.47*f],tone)
    for(const u of [0,1])k.grid('stone',1,1,(v,f)=>
      [...point(mix(a,b,u),line(u,v),mix(back,d,f)),v,f*.31,.58+.41*f],tone)
  }
  // A half-profile of the clothed figure follows its own silhouette. The
  // unseen reverse has unpainted stone. No photograph is printed on it.
  function figure(rows,d,depth=.41,tone=pale,back='stone'){
    for(const side of both)k.grid(side>0?mat:back,10,rows.length-1,(u,v)=>{
      const [y,l,r]=rows[Math.round((1-v)*(rows.length-1))]
      const a=(u-.5)*PI
      const xx=mix(l,r,.5+.5*Math.sin(a)*side)
      const thick=depth*(r-l)*Math.cos(a)
      return side>0?at(xx,y,d+thick,xx,y,.75+.39*Math.cos(a)):
        [...point(xx,y,d-thick),u*.24,v*.57,.7]
    },side>0?0xffffff:tone)
  }
  function saint(x,y,Y,r,lean=0,d=.873){
    const marks=[[1,.14],[.985,.267],[.935,.34],[.882,.315],[.857,.286],
      [.823,.61],[.75,.813],[.642,.957],[.553,.945],[.422,.86],[.278,.81],
      [.157,.795],[.075,.818],[.04,.79],[0,.625]]
    figure(marks.map(([f,v])=>[mix(y,Y,f),x+lean*f-v*r,x+lean*f+v*r]),d)
    width(x-r*.89,x+r*.89,y-.121,y+.005,d-.235,d+.161,pale)
  }
  function shaft(x,d,y,Y,r,srcX=x,srcCurve=0){
    // The photographed front of each polished stone cylinder wraps only to
    // the tangents. Sample the adjacent veins for the unseen return.
    const profile=[[y-.178,r*1.34],[y-.096,r*1.31],[y-.062,r*1.12],[y-.044,r*1.23],
      [y,r*1.23],[y+.024,r],[mix(y,Y,.32),r*1.008],[Y,r*.902],[Y+.031,r*1.013],
      [Y+.142,r*1.081],[Y+.236,r*1.255],[Y+.301,r*1.37],[Y+.34,r*1.406]]
    for(let i=1;i<profile.length;i++){
      const [a,l]=profile[i-1],[b,h]=profile[i]
      k.grid(mat,16,1,(u,v)=>{
        const ang=2*PI*u,y0=mix(a,b,v),rad=mix(l,h,v)
        const xx=rad*Math.sin(ang)
        const tx=srcX+xx*.87+srcCurve*(y0-y)/(Y-y)
        return at(x+xx,y0,d+rad*Math.cos(ang),tx,y0,.9+.18*Math.cos(ang))
      })
    }
    // Paired outer acanthus leaves and the four volutes below the abacus.
    for(let j=0;j<7;j++){
      const angle=(j-3)*.48
      const r1=r*(1.15+.091*Math.abs(j-3))
      const pos=(rad,y)=>[x+rad*Math.sin(angle),y,d+rad*Math.cos(angle)]
      bead([pos(r,Y+.04),pos(r1,Y+.155),pos(r1+.03,Y+.133)],.023,rust)
    }
    for(const s of both){
      const q=x+s*r*.948
      bead(Array.from({length:13},(_,j)=>{
        const a=j*.561,rr=(13-j)*.0055
        return [q+s*Math.sin(a)*rr,Y+.257+Math.cos(a)*rr,d+r*1.11]
      }),.019,pale)
    }
    width(x-r*1.52,x+r*1.52,Y+.338,Y+.393,d-r*1.62,d+r*1.58,pale)
  }
  return {k,n,point,uv,at,face,block,width,base,shaped,bead,figure,saint,shaft}
}

function plinth(a,r,low,darkPanels){
  const {base,block,width,face,n}=a
  base(r,0,.157,1.337,rust)
  base(r-.059,.157,.574,1.232,pale)
  base(r,.572,.626,1.311,white)
  base(r-.022,.625,.736,1.263,rust)
  base(r-.081,.735,1.539,1.156,pale)
  if(darkPanels){
    for(const s of both){
      width(s*(r-.657)-.435,s*(r-.657)+.435,.898,1.43,1.15,1.173,dark,'baseCourse')
    }
    width(-.798,.798,.898,1.173,1.155,1.184,dark,'baseCourse')
  }
  if(low<1.54){
    const mask=n===6?1.429:n===7?1.463:r
    const end=n===6?2.149:n===7?2.353:r
    if(n===6){
      // The old frontal plate includes the upper half of the cabinet.
      // Keep the exposed backing only. The case is in front (sixth.js).
      width(-mask+.048,mask-.048,low,1.531,1.151,1.186,pale)
      face(-mask+.048,-.356,low,1.531,1.198)
      face(.314,mask-.048,low,1.531,1.198)
      face(-.356,.314,low,1.531,1.198,[.32,.588,low,1.531])
    }else block(-mask+.048,mask-.048,low,1.531,1.151,1.198,pale)
    if(end<r)for(const side of both){
      const cx=(end+mask)*.5*side
      width(cx-(end-mask)*.5-.049,cx+(end-mask)*.5+.049,low,1.531,1.073,1.186,dark,'baseCourse')
      block(Math.min(side*end,side*r),Math.max(side*end,side*r),low,1.531,1.074,1.198)
    }
  }
  base(r-.015,1.531,1.553,1.23,rust)
  base(r,1.553,1.614,1.261,white)
  base(r-.058,1.614,1.68,1.211,pale)
  if(n===6||n===7){
    // Portrait banners fixed in front of the two plinths, separate from
    // the marble inset. Crop above the visitor in the view of Sant'Agata.
    for(const c of n===6?[-1.764,1.755]:[-1.972,1.803]){
      width(c-.236,c+.236,.23,1.521,1.936,1.957,white,'dusk')
      face(c-.236,c+.236,.568,1.521,1.967,[c-.215,c+.215,n===6?.985:.942,n===6?1.63:1.364])
    }
  }
}

function outerStatue(a,x,y,Y,r,lean=0){
  const {width,saint}=a
  width(x-r*.973,x+r*.973,y-.346,y-.062,.408,1.149,pale)
  width(x-r*1.123,x+r*1.123,y-.12,y,.352,1.185,white)
  saint(x,y,Y,r,lean,.831)
}

// Sixth bays. The two pairs of projecting columns frame the side niches.
// Two inner shafts flank the painting or the illuminated wooden cross.
function sixth(a){
  const {n,base,width,block,face,shaft,bead,shaped,saint}=a
  const south=n===6
  const shift=south?0:-.137,xcent=south?0:-.034
  const low=1.68,high=4.796+shift
  plinth(a,3.215,south?.97:1.486,true)
  base(3.051,low,high+.347,.506,dark,'baseCourse')
  block(-.971,.971,low,high+.344,.505,.593,pale)
  const R=.831,crown=3.947+shift
  const curve=Array.from({length:25},(_,i)=>{
    const a=PI*i/24
    return [xcent-R*Math.cos(a),crown+R*Math.sin(a),.646]
  })
  bead([[xcent-R,low,.646],...curve,[xcent+R,low,.646]],.022,brass,'gold')
  for(const side of both){
    const cx=south?side*2.391:side<0?-2.282:2.264
    width(cx-.395,cx+.395,low,high+.213,.468,.589,pale)
    width(cx-.364,cx+.364,low,4.18,.588,.61,rust)
    block(cx-.341,cx+.341,3.618,high+.242,.61,.638)
    saint(cx,2.034+(south?0:-.09),south?3.659:3.554,.297,side*.013,.835)
    width(cx-.294,cx+.294,1.675,2.04+(south?0:-.09),.474,1.06,white)
    for(const [j,x] of (south?[1.181,1.853,2.875]:[1.154,1.804,2.798]).entries()){
      const d=j?1.055:.872
      const xx=xcent+side*x
      width(xx-.237,xx+.237,low,1.842,.493,d+.247,pale)
      shaft(xx,d,1.916,high-(j?0:.274),.174)
    }
  }
  const top=5.535+shift
  block(-3.074,3.074,high+.334,top,.24,1.101)
  for(const side of both){
    const x=xcent+side*2.317
    block(x-.745,x+.745,high+.29,top+.373,.251,1.429)
  }
  block(-.962,.962,top-.123,top+.359,.845,1.23)
  const ridge=south?7.213:7.088
  const apex=u=>ridge-Math.abs(2*u-1)*.57
  shaped(-1.31,1.31,()=>top+.3,apex,.373,1.324)
  bead([[-1.31,ridge-.57,1.342],[0,ridge,1.342],[1.31,ridge-.57,1.342]],.047,white)
  for(const side of both){
    const x=side*2.445+xcent
    const lo=u=>top+.33,hi=u=>(south?7.00:6.86)-.779*(side<0?1-u:u)
    shaped(x-1.007,x+1.007,lo,hi,.302,1.467)
    bead([[x-1.007,hi(0),1.478],[x+1.007,hi(1),1.478]],.041,white)
  }
  const saints=south?[[-2.76,6.49,7.69,.334,.014],[-1.763,6.906,8.18,.266,.039],[1.702,6.93,8.212,.324,.016],
    [2.771,6.49,7.794,.286,.027]]:[[-2.793,6.445,7.923,.302,.038],[-1.79,6.831,8.257,.322,.003],
    [1.806,6.739,7.976,.317,.009],[2.891,6.24,7.632,.313,.024],[0,7.077,8.139,.325,.042]]
  for(const m of saints)outerStatue(a,...m)
}

// Seventh bays. The angel terms stand against fluted half-pilasters. The
// central tympanum is split, leaving an uninterrupted seat for the statue.
function seventh(a){
  const {n,base,width,block,face,shaft,bead,shaped,saint,figure}=a
  const south=n===7
  const cap=south?4.453:4.492
  plinth(a,2.849,.943,true)
  base(2.73,1.68,cap+.356,.443,0x504438,'baseCourse')
  block(-1.048,1.048,1.679,cap+.782,.454,.637)
  if(south){
    // Rubino's Sacred Heart is in relief, opposite the flat painted panel.
    figure([[4.081,-.161,-.031],[4.032,-.198,.015],[3.922,-.187,.083],
      [3.788,-.146,.081],[3.656,-.29,.248],[3.59,-.392,.362],
      [3.412,-.444,.455],[3.194,-.394,.389],[3.058,-.32,.263],
      [2.693,-.329,.257],[2.419,-.388,.214],[2.205,-.435,.211],
      [2.029,-.408,.212],[1.844,-.411,.178]],.663,.216)
  }
  for(const s of both){
    const column=(south?2.591:2.548)*s
    const cx=(south?1.777:1.69)*s
    const q=1.161*s
    width(column-.267,column+.267,1.639,1.849,.373,1.187,pale)
    shaft(column,.926,1.865,cap,.178,column-.022,s*.018)
    block(cx-.434,cx+.434,1.709,cap+.01,.415,.527)
    width(cx-.332,cx+.332,1.671,1.842,.481,1.054,white)
    saint(cx,1.841,south?3.56:3.483,.333,s*.033,.772)
    block(q-.213,q+.213,1.642,4.139,.521,.974)
    for(let i=-2;i<=2;i++){
      const x=q+i*.056
      bead([[x,2.076,.975],[x,3.386,.975]],.014,0xbda988,'stone',5)
    }
    for(const [lo,hi,r] of [[1.676,1.838,.231],[3.347,3.417,.201],[3.66,3.727,.221]])
      block(q-r,q+r,lo,hi,.84,1.014)
    figure([[5.078,q-.172,q+.185],[4.949,q-.284,q+.296],[4.84,q-.313,q+.32],
      [4.731,q-.277,q+.291],[4.636,q-.234,q+.222],[4.417,q-.239,q+.225],
      [4.268,q-.203,q+.215],[4.121,q-.206,q+.16],[3.928,q-.201,q+.182],
      [3.755,q-.18,q+.173]],.992,.344)
    block(q-.248,q+.248,5.043,5.395,.565,1.244)
    block(column-.27,column+.27,cap+.363,5.349,.373,1.236)
    block(s*1.894-.409,s*1.894+.409,cap+.087,5.292,.347,.747)
    block(column-.407,column+.407,5.296,6.055,.554,1.354)
    block(s*1.901-.464,s*1.901+.464,5.203,5.635,.468,.957)
    const l=s<0?-1.759:.514,r=s<0?-.514:1.759
    const top=u=>(south?6.808:6.615)-.603*(s>0?u:1-u)
    shaped(l,r,()=>5.509,top,.301,1.334)
    bead([[l,top(0),1.345],[r,top(1),1.345]],.043,white)
  }
  block(-1.073,1.073,5.185,5.627,.538,1.06)
  block(-.415,.415,5.604,6.061,.582,1.306)
  block(-.209,.209,6.024,6.514,.567,1.096)
  const saints=south?[[-2.685,6.45,7.689,.318,.02],[-1.217,6.824,8.015,.284,-.03],
    [1.179,6.845,8.125,.263,-.014],[2.625,6.417,7.774,.311,-.026]]:
    [[-2.595,6.439,7.764,.285,.013],[-1.19,6.688,7.902,.281,.037],
      [-.045,6.593,7.967,.322,.055],[1.058,6.688,7.965,.303,.007],[2.594,6.387,7.805,.299,.015]]
  for(const m of saints)outerStatue(a,...m)
}

function eighth(a){
  const {n,base,width,block,bead,shaft,shaped,figure}=a
  const south=n===8
  base(2.567,0,.161,1.229,rust)
  base(2.513,.159,1.479,1.146,pale)
  for(const s of both){
    const x=s*2.025
    width(x-.453,x+.453,.257,1.428,1.133,1.201,white,'baseCourse')
    for(const t of both)width(x+.398*t-.022,x+.398*t+.022,.331,1.191,1.195,1.222,pale)
    for(const y of [.33,1.191])width(x-.409,x+.409,y,y+.04,1.196,1.234,pale)
  }
  base(2.577,1.479,1.577,1.259,white)
  base(2.484,1.577,1.693,1.188,pale)
  base(2.476,1.691,5.011,.547,rust,'baseCourse')
  block(-1.417,1.417,1.708,4.981,.551,.667)
  for(const s of both){
    const xx=s*1.089
    block(xx-.186,xx+.186,1.705,4.493,.654,.916)
    // A flying head at the top of each candoglia pilaster.
    figure([[4.473,xx-.135,xx+.126],[4.388,xx-.191,xx+.164],
      [4.334,xx-.255,xx+.263],[4.198,xx-.208,xx+.225],
      [4.074,xx-.164,xx+.155],[3.928,xx-.16,xx+.151],
      [3.801,xx-.113,xx+.115]],.926,.341)
    block(xx-.143,xx+.143,3.364,3.785,.804,.978)
    block(xx-.174,xx+.174,4.46,4.924,.712,.931)
    // The outer shaft in V08 is cropped at the bottom. Use the intact
    // polishing and veins on that altar's adjacent shaft below its capital.
    const xx0=s*(south?1.756:1.662),xx1=s*(south?2.427:2.332)
    shaft(xx0,1.031,1.748,4.552,.174,xx0-.015,s*.03)
    shaft(xx1,1.031,1.748,4.552,.182,south?xx0:xx1,s*.034)
    for(const x of [xx0,xx1]){
      width(x-.231,x+.231,1.547,1.692,.771,1.298,rust)
      width(x-.208,x+.208,1.692,1.774,.806,1.273,pale)
    }
    const c=s*2.035
    block(c-.624,c+.624,4.899,5.561,.439,1.429)
    block(c-.731,c+.731,5.563,5.907,.389,1.496)
    const l=s<0?-2.949:1.276,r=s<0?-1.276:2.949
    const arch=t=>5.891+1.041*Math.sqrt(Math.max(0,1-(s>0?t:1-t)**2))
    shaped(l,r,()=>5.809,arch,.41,1.533,24)
    bead(Array.from({length:25},(_,i)=>[mix(l,r,i/24),arch(i/24),1.572]),.041,white)
    const spiral=Array.from({length:20},(_,i)=>{
      const r=.124-.0058*i
      return [s*(1.27+Math.cos(i*.456)*r),6.77+Math.sin(i*.456)*r,1.568]
    })
    bead(spiral,.027,pale)
  }
  const top=u=>5.136+.722*(1-(u*2-1)**2)
  shaped(-1.491,1.491,()=>4.907,top,.365,1.052,26)
  bead(Array.from({length:27},(_,i)=>[mix(-1.491,1.491,i/26),top(i/26),1.074]),.043,white)
  const saints=south?[[-2.536,6.631,7.632,.268,.018],[-1.865,6.919,8.032,.261,-.032],
    [1.709,6.969,8.191,.319,.007],[2.363,6.666,7.814,.256,-.011]]:
    [[-2.352,6.73,7.91,.275,.019],[-1.55,6.99,8.19,.255,.007],
      [1.731,7.022,8.143,.283,-.029],[2.463,6.721,7.891,.264,-.026]]
  for(const m of saints)outerStatue(a,...m)
  if(south){
    block(-.258,.201,5.807,6.804,.368,.957)
    outerStatue(a,-.039,6.847,7.896,.249,-.024)
    block(-.417,.533,1.957,2.242,.661,.73)
    const arch=t=>3.164+.476*Math.sqrt(Math.max(0,1-(2*t-1)**2))
    shaped(-.45,.558,()=>2.241,arch,.657,.757,20)
    figure([[3.236,-.014,.095],[3.17,-.07,.115],[3.052,-.126,.219],
      [2.95,-.128,.248],[2.76,-.143,.173],[2.601,-.082,.192],
      [2.416,-.081,.232],[2.263,-.107,.186]],.752,.199)
  }
}

function detail(k,name,corners,tint=0xffffff,gain=1){
  const [x,y,w,h]=plates[name]
  const [A,B,C,D]=corners
  k.grid(mat,1,1,(u,v)=>[...(u?v?C:B:v?D:A),x+w*u,y+h*v,gain],tint)
}

function monument(a){
  const {k,point,block,width,base,shaped,bead,figure,shaft}=a
  // Leone Leoni's monument. Four wall-mounted columns are explicit on
  // Vallardi's section. The two outer black shafts are set further back.
  base(2.813,.012,.091,1.282,pale)
  base(2.622,.091,.157,1.191,white)
  base(2.452,.157,1.003,.62,pale)
  block(-.991,.995,.097,1.027,.336,.882)
  block(-2.274,2.264,1.831,3.36,.084,.421)
  width(-2.274,2.264,1.007,1.83,.084,.42,pale)
  width(-.67,.67,1.007,3.038,.393,.462,pale)
  for(const s of both){
    const left=s===-1,cx=s*1.383
    width(cx-.31,cx+.31,.155,.485,.597,1.099,pale)
    width(cx-.353,cx+.353,.454,.527,.507,1.136,rust)
    // Separate contours from Dall'Orto's frontal plate. The figures lean
    // towards different shoulders; their heads are not mirrored.
    const fit=left?[[1.82,-1.519,-1.455],[1.783,-1.533,-1.435],
      [1.696,-1.576,-1.391],[1.634,-1.554,-1.399],[1.609,-1.554,-1.217],
      [1.522,-1.63,-1.174],[1.435,-1.663,-1.163],[1.348,-1.674,-1.141],
      [1.261,-1.685,-1.141],[1.174,-1.663,-1.12],[1.087,-1.677,-1.109],
      [1,-1.675,-1.087],[.913,-1.674,-1.065],[.826,-1.68,-1.065],
      [.739,-1.665,-1.098],[.652,-1.653,-1.12],[.565,-1.648,-1.141],
      [.478,-1.647,-1.076]]:[[1.837,1.362,1.428],[1.783,1.337,1.467],
      [1.696,1.283,1.478],[1.63,1.347,1.441],[1.609,1.228,1.478],
      [1.522,1.141,1.554],[1.435,1.13,1.565],[1.348,1.109,1.565],
      [1.261,1.087,1.565],[1.174,1.076,1.576],[1.087,1.011,1.631],
      [1,1.011,1.714],[.913,1.054,1.727],[.826,1.098,1.73],
      [.739,1.109,1.701],[.652,1.109,1.694],[.565,1.098,1.683],[.478,1.076,1.657]]
    figure(fit,.99,.449,0x3e3730,'alloy')
    width(s*2.087-.328,s*2.087+.328,.162,1.038,.532,.925,pale)
    width(s*2.087-.373,s*2.087+.373,.973,1.122,.552,.966,white)
    shaft(s*.768,.647,1.149,2.979,.109,s*.773)
    shaft(s*2.072,.662,1.162,2.984,.112,s*2.06)
    shaft(s*2.331,.397,1.157,2.965,.099,s*2.322)
    const x=s*1.337
    block(x-.338,x+.338,2.369,2.919,.372,.447)
  }
  // The central condottiere is from the frontal close-up rather than the
  // oblique view of the chest below him. Only the exposed half is textured.
  const rows=[[1,.382,.512],[.961,.325,.564],[.88,.361,.585],[.842,.402,.538],
    [.801,.214,.613],[.756,.145,.686],[.58,.086,.746],[.54,.079,.84],
    [.464,.066,.941],[.393,.039,.831],[.281,.114,.792],
    [.177,.176,.809],[.093,.177,.876],[.054,.183,.917],[.017,.177,.896]]
  const [u0,v0,du,dv]=plates.medici
  for(const s of both)k.grid(s>0?mat:'alloy',14,rows.length-1,(u,v)=>{
    const [y,l,r]=rows[Math.round((1-v)*(rows.length-1))]
    const theta=(u-.5)*PI,t=mix(l,r,.5+.5*Math.sin(theta)*s)
    const d=.938+.388*(r-l)*Math.cos(theta)*s
    return [...point((t-.467)*1.036,1.013+1.883*y,d),u0+t*du,v0+dv*y,.78+.4*Math.cos(theta)]
  },s>0?0xf2ede3:0x40352e)
  block(-2.369,2.356,3.173,3.513,.067,.788)
  block(-.914,.914,3.153,3.675,.726,1.035)
  for(const s of both){
    const c=s*2.049
    block(c-.293,c+.281,3.198,3.641,.541,.923)
    const [x,,z]=point(c,0,.522)
    k.lathe('alloy',x,z,[[3.63,.149],[3.734,.107],[3.772,.122],[3.869,.079],
      [3.992,.046],[4.171,.084],[4.224,.059],[4.614,.027],[4.697,.066],
      [4.76,.044],[4.811,.068],[4.948,.008]],8,0x453e34)
  }
  block(-1.797,1.798,3.511,5.005,.054,.609)
  block(-.589,.589,3.695,4.893,.603,.674)
  base(1.84,4.956,5.072,.69,white)
  block(-.789,.847,5.018,6.498,.129,.754)
  for(const s of both){
    const l=s<0?-1.89:.765,r=s<0?-.703:1.569
    shaped(l,r,()=>5.121,u=>5.23+.884*Math.pow(s>0?1-u:u,2),.156,.588)
    const x=s*1.846
    const [px,,pz]=point(x,0,.441)
    k.lathe('baseCourse',px,pz,[[5.052,.119],[5.179,.106],[5.297,.169],[5.389,.121],
      [5.491,.104],[5.583,.063],[5.75,.031],[5.761,.004]],8,0x69584a)
  }
  const top=u=>6.929-.463*Math.abs(2*u-1)
  shaped(-1.061,1.086,()=>6.384,top,.093,.869)
  bead([[-1.021,6.472,.892],[.033,6.943,.892],[1.039,6.483,.892]],.031,pale)
  figure([[7.816,-.062,.123],[7.754,-.153,.223],[7.598,-.267,.289],
    [7.328,-.334,.364],[7.241,-.35,.41],[7.054,-.369,.355],
    [6.947,-.316,.325],[6.782,-.18,.214],[6.663,-.031,.024]],.788,.34)
  for(const s of both){
    const x=s*.659
    figure([[7.288,x-.053,x+.035],[7.25,x-.079,x+.082],[7.121,x-.108,x+.115],
      [7.01,x-.128,x+.136],[6.916,x-.256,x+.191],[6.802,x-.248,x+.274],
      [6.711,x-.287,x+.31]],.658,.298)
  }
}

// Profiled rail and votive stands. Each screen has a real opening between
// the iron rods, including its two short returns against the wall.
function grilles(a){
  const {k,n,point,width,base,bead}=a
  if(n===6||n===34)return sixthScreen(a)
  const [span,front]=footprint[n],r=span/2
  const step=n===8||n===32?1.615:1.759
  const high=({7:.948,8:.989,32:.989,33:1.019})[n]
  const back=Math.min(3.224,front-.134)
  for(let i=0;i<3;i++)base(step-i*.139,i*.116+.009,(i+1)*.116+.013,back-i*.28,i%2?pale:white)
  const align=(p,q)=>[point(...p),point(...q)]
  const post=(u,d)=>{
    const [x,,z]=point(u,0,d)
    k.lathe('iron',x,z,[[.092,.062],[.159,.058],[.178,.037],[.236,.051],[.273,.026],
      [high-.193,.026],[high-.121,.046],[high-.091,.034],[high,.032],
      [high+.043,.051],[high+.103,.033],[high+.164,.008]],6,black)
  }
  const turn=(x0,z0,x1,z1,count)=>{
    const d=Math.hypot(x1-x0,z1-z0)
    const pos=(i,y)=>[mix(x0,x1,i/count),y,mix(z0,z1,i/count)]
    for(const y of [.146,.309,high-.274,high-.108])
      k.rib('iron',align(pos(0,y),pos(count,y)),.021,black,5)
    for(let i=0;i<count;i++){
      const [u,,v]=pos(i,0)
      if(i===0||i===count/3||i===count*2/3)post(u,v)
      else {
        const R=.013
        k.rib('iron',align(pos(i,.151),pos(i,high-.027)),R,black,4)
        k.rib('iron',align(pos(i,high-.086),pos(i,high-.036)),.026,black,4)
      }
      const rise=Math.min(.124,d/count*.832)
      bead([pos(i,high-.131),pos(i+.5,high-.131-rise),pos(i+1,high-.131)],.011,black,'iron',4)
      bead([pos(i,.151),pos(i+.5,.281),pos(i+1,.151)],.009,black,'iron',4)
    }
  }
  turn(-r,front,r,front,n===8||n===32?30:36)
  for(const s of both)turn(s*r,front,s*r,.946,18)
  width(-r-.087,r+.087,.012,.111,front-.169,front+.124,rust)
  // The two bodies visible under the marble mensae are separate details
  // from their respective altars. Preserve head direction and case depth.
  const relic=n===7||n===8
  const w=relic?1.195:1.228
  width(-w,w,.356,1.229,.772,2.009,pale)
  width(-w-.082,w+.082,.356,.443,.791,2.052,rust)
  width(-w-.076,w+.076,1.184,1.237,.834,2.062,white)
  width(-w-.103,w+.103,1.232,1.287,.834,2.079,pale)
  if(relic){
    const q=1.092
    const points=d=>[point(-q,.466,d),point(q,.466,d),point(q,1.147,d),point(-q,1.147,d)]
    detail(k,n===8?'schuster':'ferrari',points(2.023))
    k.quad('caseGlass',...points(2.11))
    for(const s of both){
      const x=s*1.138
      width(x-.047,x+.047,.446,1.171,1.936,2.153,white,'baseCourse')
      width(-1.117,1.117,s<0?.434:1.139,s<0?.468:1.189,2.008,2.13,brass,'gold')
    }
  }
  for(const [x,w,D] of candles[n]||[]){
    const xx=x-w/2,X=x+w/2
    for(const t of both){
      const u=x+t*(w/2-.046)
      width(u-.022,u+.022,.017,.832,D-.07,D-.028,brass,'gold')
      width(u-.021,u+.021,.019,1.023,D-.65,D-.612,brass,'gold')
    }
    width(xx,X,.61,.729,D-.666,D,brass,'gold')
    const sloped=(u,f)=>point(u,.739+.328*f,D-.627*f)
    detail(k,'candles',[sloped(xx,0),sloped(X,0),sloped(X,1),sloped(xx,1)])
    for(const u of [xx,X])k.rib('gold',[sloped(u,0),sloped(u,1)],.026,brass,5)
    width(xx,X,.726,1.068,D-.651,D-.606,brass,'gold')
    for(let row=0;row<5;row++)for(let i=0;i<12;i++){
      const f=(row+.5)/5
      const [sx,y,sz]=sloped(mix(xx,X,(i+.5)/12),f)
      if(((i*17+n+row*7)%9)>3)continue
      k.lathe('gold',sx,sz,[[y-.014,.026],[y+.015,.027],[y+.018,.001]],5,0xa65b31)
      k.lathe('lit',sx,sz,[[y+.017,.01],[y+.052,.001]],5,0xffd870)
    }
  }
}

export function altars(k){
  for(const site of sites){
    if(!footprint[site.n])continue
    const a=builder(k,site)
    if(site.n===9){monument(a);continue}
    if(site.n===6||site.n===34)sixth(a)
    else if(site.n===7||site.n===33)seventh(a)
    else eighth(a)
    grilles(a)
  }
}

