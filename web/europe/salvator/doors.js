import {pi,tau,G,W,F,joints,blend,palette as C,line} from './frame.js'

const threshold=7.221
const heads=G.door+G.gate

function screen(k){
  const {box}=k
  // Leave a continuous 2.51 m west portal. The studded leaves are drawn
  // separately so the nave can be entered when its interior is loaded.
  for(const s of [-1,1]){
    const end=G.span+.088
    box(s*(end+G.gate)/2,6.794,W-.443,end-G.gate,heads-6.794,.886,C.plaster)
    box(s*(G.gate+.339),threshold,W+.082,.676,G.door-threshold,.168,C.rose)
  }
  k.k.grid('plain',36,1,(u,v)=>{
    const a=pi*u
    const x=-G.gate*Math.cos(a),y=G.door+G.gate*Math.sin(a)
    return [x,blend(y,heads+.033,v),W+.166]
  },C.rose)
  k.k.grid('plain',36,1,(u,v)=>[-G.gate*Math.cos(pi*u),G.door+G.gate*Math.sin(pi*u),W-.46+.628*v],C.dark)
  box(0,heads+.008,W-.405,2*G.span+.176,18.954-heads,.81,C.plaster)
  box(0,heads,W+.077,3.634,.695,.158,C.rose)
  for(const s of [-1,1]){
    const x=s*(G.gate+.091)
    box(x,threshold,W+.177,.18,G.door-threshold,.154,C.rose)
    box(x,G.door-.118,W+.213,.254,.179,.188,C.stone)
  }
  for(const [r,d,w,t] of [[.034,.201,.041,C.rose],[.142,.242,.042,0xbc9f88],[.19,.178,.02,C.dark]]){
    k.rib(line(36,u=>[-(G.gate+r)*Math.cos(pi*u),G.door+(G.gate+r)*Math.sin(pi*u),W+d]),w,t)
  }
  for(let i=1;i<8;i++){
    const a=i*pi/8
    k.rib([.188,.47].map(r=>[(G.gate+r)*Math.cos(a),G.door+(G.gate+r)*Math.sin(a),W+.183]),.006,C.dark,4)
  }
}

function glazing(k,x,y,w,h,central){
  const {box,grid,picture,rib}=k
  const d=W+.106
  box(x,y,d-.034,w+.368,h+.29,.178,C.shade)
  box(x,y+.098,d+.051,w+.09,h+.069,.08,0x4e4037)
  const pane=central?(w-.17)*.5:w
  for(const index of central?[-1,1]:[0]){
    const mid=x+index*(w-pane)*.5
    const nx=central?2:3,ny=3
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      picture('lozenge',mid+pane*((i+.5)/nx-.5),y+.132+j*h/ny,d+.095,
        pane/nx,h/ny,0xa7968a,i%2===1)
    }
    for(let i=0;i<4;i++){
      const v=(i+.5)*.25
      rib([[mid-pane/2,y+.128+h*v,d+.101],[mid+pane/2,y+.128+h*v,d+.101]],.013,0x514234,5)
    }
  }
  if(central)box(x,y+.128,d+.085,.184,h,.143,C.ash)
  for(const s of [-1,1]){
    const u=x+s*(w*.5+.107)
    box(u,y,d+.084,.185,h+.276,.184,C.stone)
    if(central)picture('cascade',u+s*.507,y+.053,d+.033,.361,h+.221,0xfbede6,s>0)
    else picture('cap',u-s*.189,y-.194,d+.077,.329,.239)
  }
  if(central){
    const bottom=y+h+.257
    grid('canopy',36,4,(u,v)=>{
      const a=u*2-1
      const amount=.201+.642*(1-a*a)
      return [x+a*1.947,bottom+amount*v,d+.267+.041*Math.sin(v*pi),u,.05+amount*v*1.09]
    })
    rib(line(36,u=>[x+(2*u-1)*1.947,bottom+.223+.637*(1-(2*u-1)**2),d+.28]),.047,C.stone)
    box(x,bottom-.036,d+.168,3.862,.073,.233,C.shade)
  }
  box(x,y+h+.12,d+.107,w+.475,.167,.206,C.stone)
  box(x,y+h+.283,d+.079,w+.578,.071,.224,C.ash)
  box(x,y,d+.104,w+.474,.137,.192,C.stone)
}

function doors(k,details,x,central){
  const {box,picture,grid,course,rib}=k
  const width=central?G.gate:G.sideGate
  const y=central?threshold:7.183
  const d=central?W+.027:W+.047
  const high=central?G.door:10.113
  const span=high-y
  const colour=central?0xc6ad94:0x968575
  if(!central)box(x,y,d-.041,width*2+.119,span+.062,.093,0x413932)
  for(const s of [-1,1]){
    const centre=x+s*width/2
    grid('door',1,1,(u,v)=>[centre+(u-.5)*width,y+v*span,d+.015,u*(central?.674:.516),v,
      .74+.26*v],colour)
    box(centre,y+.019,d+.022,width-.043,.06,.023,0x453a2e)
    for(const side of [-1,1])box(centre+side*(width*.5-.023),y,d+.022,.032,span,.049,0x48382d)
    if(central){
      // Two round boss plates immediately below the spring of the arch.
      const mx=centre-s*.042,my=G.door-.217
      details.rib([[mx,my,d],[mx,my,d+.073],[mx,my,d+.102]],[.138,.158,.116],0x392e24,18)
      details.rib(line(20,t=>[mx+.13*Math.sin(tau*t),my+.13*Math.cos(tau*t),d+.087]),.018,C.dark)
      details.rib([[mx,my,d+.103],[mx,my,d+.167]],[.049,.009],C.bronze,8)
    }
  }
  // The central bronze bosses and the staggered rows of door studs
  // are visible on the closed leaves at night (Dezidor, sv127L).
  for(let j=1;j<(central?22:16);j++){
    const h=y+.179*j
    const max=h>high?Math.sqrt(Math.max(0,width*width-(h-high)**2)):width
    for(let i=-4;i<4;i++){
      const dx=(i+.24+.5*(j%2))*.376
      if(Math.abs(dx)>max-.078||Math.abs(dx)<.057)continue
      if(central&&Math.hypot(Math.abs(dx)-width/2+.042,h-high+.217)<.175)continue
      details.rib([[x+dx,h,d+.018],[x+dx,h,d+.041]],[.021,.011],0x99805d,5)
    }
  }
  if(central){
    grid('door',36,1,(u,v)=>{
      const x=-width*Math.cos(pi*u),y=width*Math.sin(pi*u)*v
      return [x,high+y,d+.016,.5+x*.38,y*.304]
    },colour)
    box(x,high-.053,d+.022,2*width,.068,.042,0x524332)
  }
  const cap=central?11.409:10.175
  const outer=central?1.823:1.095
  const z=W+(central?.416:.337)
  for(const sign of [-1,1]){
    const m=x+sign*outer
    const w=central?.51:.279
    const h=central?.828:.215
    course(m,z-.021,.398,w,[[y-.04,.088,C.rose],[y+.086,.088,C.dark],
      [y+.129,.043,C.rose],[y+h-.13,.043,C.shade],[y+h-.085,.082,C.rose],[y+h,.025]])
    box(m,y+h,z-.166,w-.032,cap-y-h,.318,C.rose)
    picture('rose',m,y+h,z+.001,w-.019,cap-y-h)
    if(central){
      for(let n=-3;n<=3;n++){
        const a=m+n*.058
        details.rib([[a,y+h+.124,z+.013],[a,cap-.08,z+.013]],.017,0xaf8976,5)
      }
    }
    const h1=central?.31:.167
    box(m,cap,z-.127,w+.142,h1,.433,C.dark)
    picture(central?'roseCap':'cap',m,cap,z+.095,w+.149,h1)
    box(m,cap+h1,z-.122,w+.202,.068,.486,C.shade)
  }
  const w=central?4.544:2.787
  const foot=central?12.321:10.639
  const crest=central?G.apex:G.lintel+.102
  box(x,foot-(central?.561:.241),z-.189,w-.264,central?.568:.251,.392,C.rose)
  course(x,z,.492,w-.336,[[foot-.237,.01,C.dark],[foot-.193,.099,C.rose],[foot-.063,.124,C.rose],
    [foot-.036,.176,C.shade],[foot+.03,.16,C.dark],[foot+.038,.014]])
  if(central){
    picture('headrail',0,foot-.555,z+.018,3.429,.323)
    picture('lintelStone',0,heads+.013,W+.178,.867,.193)
  }
  const top=central?'emblem':'lintel'
  grid(top,12,1,(u,v)=>{
    const a=2*u-1
    const dy=(1-Math.abs(a))*v
    return [x+a*w*.5,foot+dy*(crest-foot),z+.047,u,.042+.884*dy]
  })
  for(const sign of [-1,1]){
    const ends=[[x+sign*w*.5,foot,z+.068],[x,crest,z+.068]]
    rib(ends,central?.081:.065,C.rose,5)
    rib(ends.map(([a,b,d])=>[a,b+.054,d+.028]),.032,0xc8a38c,5)
  }
  if(central){
    // Measured top and lower edges in Another Believer's April 2016
    // frame. Each contour sits on one slope of the pink marble pediment.
    const angles=[
      ['northAngel',348,460,297,99,
        [[351,547,551],[359,539,551],[380,538,551],[389,545,549],
         [445,508,542],[459,501,541],[497,499,537],[509,484,529],
         [521,476,528],[546,472,523],[567,474,520],[576,482,521],
         [584,482,522],[593,498,520],[612,494,512],[631,498,509]]],
      ['southAngel',732,472,278,118,
        [[738,507,511],[757,498,516],[771,501,521],[779,489,524],
         [799,481,531],[824,485,537],[842,507,543],[862,518,552],
         [895,521,565],[911,537,564],[929,553,563],[941,556,561],
         [965,551,567],[991,569,578]]],
    ]
    for(const [tag,x0,y0,b,h,trace] of angles){
      grid(tag,trace.length-1,5,(u,v)=>{
        const [px,upper,lower]=trace[Math.round(u*(trace.length-1))]
        const side=(px-688)/(px<688?388:367)
        const lift=(lower-upper)*v
        return [side*w*.5,crest-(crest-foot)*Math.abs(side)+.067+.0112*lift,
          z+.119+.133*Math.sin(v*pi),(px-x0)/b,1-(lower-lift-y0)/h]
      })
    }
  }
}

export function portals(main,near,materials){
  const k=joints(materials,'západní portály')
  const det=joints(materials,'kování dveří')
  screen(k)
  for(const s of [-1,1]){
    glazing(k,s*G.doorAxis,11.65,1.737,2.469,false)
    doors(k,det,s*G.doorAxis,false)
  }
  // Street-level notice cases in sv127L and sv143L. Only the exterior
  // context photographs are used. No freestanding sign or people copied.
  for(const side of [-1,1]){
    const x=side*2.603,y=8.262,w=.838,h=1.205,d=W+.118
    k.box(x,y,d-.059,w+.058,h+.058,.123,0x4f3828)
    k.picture(side<0?'westCase':'eastCase',x,y+.029,d+.005,w,h)
    for(const sign of [-1,1]){
      det.box(x+sign*(w*.5+.011),y,d+.007,.032,h+.061,.042,0x4a3628)
      det.box(x,y+.012+(sign+1)*.5*(h+.021),d+.008,w+.049,.033,.042,0x4b3929)
    }
    det.box(x+side*.374,y+.502,d+.039,.051,.14,.036,0xb29873)
  }
  glazing(k,0,13.572,2.767,1.913,true)
  doors(k,det,0,true)
  k.done(main)
  det.done(near)
}
