// Octagonal lantern. The eight uprights are on the rib axes. The two
// rings of the roof have different plans. The outer cornice breaks forward
// over the capitals, the lead collar behind the torches is round.
import { PI, TAU, tex } from './stonework.js'
import { nomeX as cx, material, uv } from './nome-lead.js'

const pair=[-1,1],cream=0xd6c7b2,shade=0xa39280,metal=0x544c43,iron=0x372e2a
const plaster=tex('nomePlaster',0xfbf8f6,null,1.147)
const detail=(tile,centre,height,width,gain=1)=>material(tile,([,y,z])=>
  [.5+z/width,.5+(y-centre)/height],gain)

function windowBay(b,far,index){
  const foot=40.261,r=.454,spring=43.196,half=2.394*Math.tan(PI/8),top=44.08
  const glass=detail([800,1024,144,512],(foot+spring+r)/2,spring+r-foot,r*2)
  b.wall(.145,foot,0,2*r,spring-foot,glass)
  b.disc(.145,spring,0,r,r,glass,16,0,PI)
  const face=detail([944,1408,160,128],43.562,.89,1.12,1.09)
  const curve=a=>[0,spring+r*Math.sin(a),r*Math.cos(a)]
  for(let j=0;j<16;j++){
    const p=curve(j*PI/16),q=curve((j+1)*PI/16)
    b.surface([p,q,[0,top,q[2]],[0,top,p[2]]],face)
    b.surface([p,q,[.15,q[1],q[2]],[.15,p[1],p[2]]],shade)
  }
  for(const s of pair){
    b.wall(0,foot,s*(half+r)*.5,half-r,top-foot,plaster)
    b.surface([[0,foot,s*r],[0,spring,s*r],[.15,spring,s*r],[.15,foot,s*r]],shade)
    b.box(-.028,41.732,s*(r+.041),.056,spring-foot,.083,cream)
  }
  b.ring(0,spring,0,r+.08,r+.08,.08,.053,face,16,0,PI)
  b.box(.049,foot,0,.319,.068,1.117,shade)
  if(index===5){
    // The canted dark panel appears under this window in the 2006 and
    // 2014 Forum views. The seven others retain their pale stone apron.
    const tile=[1728,1144,160,232],lo=39.168,hi=40.224
    b.wall(-.082,lo,0,.898,hi-lo,0x282526)
    const p=[-.104,lo,-.437],q=[-.124,lo,.201],r=[-.117,hi,.419],s=[-.104,hi,-.437]
    const panel=material(tile,([,y],i)=>[i===1||i===2?1:0,(y-lo)/(hi-lo)])
    b.surface([p,q,r,s],panel)
    if(!far){
      b.surface([q,[-.079,lo,q[2]],[-.079,hi,r[2]],r],metal)
      b.beam(q,r,.018,0x817f7d)
      b.box(-.143,39.746,-.382,.058,.028,.151,iron)
      b.bead(-.172,39.746,-.404,.033,metal,6)
    }
  }else b.wall(-.018,39.305,0,1.079,.882,detail([944,1024,160,160],39.746,.882,1.079))
  if(far)return
  // Six transoms and one middle mullion, registered with the same glazing
  // sample. Keep them behind the actual jambs, including in oblique views.
  for(let i=0;i<6;i++)b.box(.105,foot+.487*(i+1),0,.058,.028,2*r,metal)
  b.box(.094,(foot+spring+r)/2,0,.064,spring+r-foot,.032,metal)
}

function order(b,far){
  const r=2.846
  b.around(cx,0,r,8,()=>{
    const shaft=detail([704,1024,96,512],42.13,2.913,.469,1.12)
    const base=detail([512,1216,192,128],40.509,.361,.701,1.02)
    const cap=detail([512,1024,192,192],43.806,.627,.817,1.13)
    b.box(.163,39.647,0,.885,1.318,.796,detail([944,1024,160,160],39.647,1.318,.796))
    b.box(.11,40.188,0,.862,.129,.872,cream)
    b.box(.082,39.228,0,.908,.25,.849,detail([944,1184,160,128],39.228,.25,.849))
    if(far){
      b.cylinder(0,0,40.221,44.258,.218,shaft,7)
      b.box(0,43.917,0,.62,.45,.62,cap)
      b.box(.023,44.441,0,.975,.663,.87,cream)
      return
    }
    b.box(0,40.367,0,.633,.203,.661,base)
    b.lathe(0,0,[[40.438,.32],[40.529,.337],[40.574,.299],[40.606,.284],
      [40.67,.317],[40.716,.231],[40.94,.232,shaft],[42.01,.225,shaft],
      [43.517,.206,shaft],[43.559,.263],[43.631,.262]],base,12)
    b.lathe(0,0,[[43.565,.232],[43.692,.299],[43.894,.357],[44.034,.35],
      [44.129,.414]],cap,12)
    b.box(.018,44.133,0,.807,.153,.757,cream)
    // Rounded Ionic volutes roll into the shaft on both exposed sides.
    for(const s of pair){
      b.ring(-.164,43.883,s*.286,.119,.116,.049,.094,cap,12)
      b.bead(-.259,43.881,.284*s,.053,shade,6)
      b.bead(-.061,43.799,s*.311,.074,cap,7,.147)
    }
    for(const [y,h,w,d,m] of [[44.246,.081,.758,.795,shade],[44.359,.149,.817,.854,plaster],
      [44.485,.116,.902,.926,cream],[44.594,.106,.957,.98,plaster],[44.725,.163,1.04,1.09,cream],
      [44.822,.079,1.106,1.174,plaster],[44.88,.047,1.119,1.192,cream]]){
      b.box(.076,y,0,d,h,w,m)
    }
  },PI/8)
}

function flames(b,far){
  b.around(cx,0,2.749,8,i=>{
    const relief=detail(i%2?[512,1344,96,192]:[608,1344,96,192],46.127,1.608,.49,1.08)
    b.box(.018,45.088,0,.547,.412,.568,plaster)
    if(far){
      b.cylinder(0,0,45.261,46.993,.148,cream,6,.111)
      return
    }
    b.box(.02,45.323,0,.606,.088,.619,cream)
    b.lathe(0,0,[[45.334,.217],[45.541,.202],[45.612,.105],[45.68,.143],
      [45.773,.173],[45.847,.151],[45.937,.112],[46.304,.081],[46.325,.111],
      [46.355,.108],[46.394,.083],[46.514,.107],[46.569,.147],[46.614,.144]],relief,8)
    b.bead(0,46.713,0,.125,relief,7,.157)
    b.close(()=>{
      b.around(0,0,0,5,j=>{
        const a=[-.047,46.578,0],c=[-.144,46.73,.014],d=[-.11,46.846,.064]
        const tip=[-.045,46.967+.036*Math.cos(2*j),.091]
        const ridge=[-.177,46.789,.033]
        for(const s of pair){
          const u=[c[0],c[1],c[2]+s*.068],v=[d[0],d[1],d[2]+s*.04]
          b.surface([a,u,ridge],relief)
          b.surface([ridge,u,v,tip],s===1?relief:cream)
        }
      })
      // Only slim rods and stays can be resolved next to the flame tips.
      b.beam([0,46.611,0],[.04,46.611,.186],.015,metal)
      b.beam([.04,46.611,.186],[.043,47.053,.232],.012,metal)
    })
  },PI/8)
}

function leadCap(b,far){
  // Bulbous double roll and hollow neck. A straight cone erases both
  // silhouettes in the 2006 and 2024 photographs.
  const bands=[[45.328,2.251],[45.453,2.111],[45.596,2.022],[45.677,2.025],
    [45.73,2.108],[45.854,2.129],[45.934,2.211],[46.057,2.24],[46.166,2.221],
    [46.229,2.171],[46.302,2.086],[46.366,1.961],[46.478,1.625],[46.726,1.271],
    [46.971,1.018],[47.313,.792],[47.672,.672],[47.802,.659]]
  const n=far?16:48
  const cover=tex('nomeMetallo')
  const at=([y,r],j,lift=0)=>[cx+(r+lift)*Math.cos(TAU*j/n),y,(r+lift)*Math.sin(TAU*j/n)]
  for(let j=0;j<n;j++){
    const k=n/8
    const u=j%k/k,v=u+1/k
    for(let i=1;i<bands.length;i++){
      const a=bands[i-1],c=bands[i]
      const tile=i<11?[1360,1024,256,256]:[1104,1024,256,512]
      const t=h=>i<11?(h-bands[0][0])/(bands[10][0]-bands[0][0]):.46+.54*(h-bands[10][0])/(bands.at(-1)[0]-bands[10][0])
      b.surface([at(a,j),at(a,j+1),at(c,j+1),at(c,j)],cover,
        [uv(tile,u,t(a[0])),uv(tile,v,t(a[0])),uv(tile,v,t(c[0])),uv(tile,u,t(c[0]))])
      if(!far&&j%k===0){
        b.beam(at(a,j,.012),at(c,j,.012),.037,0x837059,.042)
      }
    }
  }
  const neck=detail([944,1312,160,96],48.087,.457,1.336,1.079)
  b.lathe(cx,0,[[47.757,.683],[47.811,.713],[47.89,.727],[47.92,.646],
    [48.211,.642],[48.286,.799],[48.355,.796]],neck,8)
  b.lathe(cx,0,[[48.332,.808],[48.398,.804],[48.513,.62],[48.644,.427],
    [48.867,.273],[49.117,.199],[49.348,.18],[49.387,.238],[49.473,.238],[49.607,.141]],
    plaster,far?10:20)
}

function cross(b,far){
  const cap=detail([1360,1280,256,256],50,.921,.925,1.074)
  b.lathe(cx,0,Array.from({length:13},(_,i)=>{
    const t=(i+.047)*PI/12.094
    return [49.991-.463*Math.cos(t),.457*Math.sin(t)]
  }),cap,far?10:20)
  if(far){
    b.cylinder(cx,0,50.33,52,.033,iron,5)
    b.box(cx,51.451,0,.074,.048,1.121,iron)
    return
  }
  b.cylinder(cx,0,49.978,50.004,.466,0x635748,20)
  b.cylinder(cx,0,50.411,50.659,.086,iron,8,.062)
  b.frame(cx,0,0,()=>{
    const mid=51.451
    const rod=(u,v,x,y,d=.022)=>b.beam([0,v,u],[0,y,x],d,iron,d)
    for(const s of pair){
      rod(.046*s,50.606,.043*s,51.928)
      rod(0,mid+.025*s,.535,mid+.025*s)
      rod(0,mid+.025*s,-.535,mid+.025*s)
      rod(s*.524,mid+.025,.614*s,mid)
      rod(s*.524,mid-.025,.614*s,mid)
      rod(s*.043,51.912,0,51.989)
    }
    b.box(0,50.841,0,.059,.034,.16,iron)
    b.box(0,51.972,0,.035,.056,.025,iron)
    b.close(()=>{
      for(const s of pair)for(const t of pair){
        // The photograph resolves four outward curling iron braces.
        const chain=[[.042,.194],[.055,.142],[.089,.081],[.155,.037],[.223,.047],[.258,.09],[.248,.126],[.214,.127]]
        for(let j=1;j<chain.length;j++){
          const [u,v]=chain[j-1],[x,y]=chain[j]
          rod(u*s,mid+v*t,x*s,mid+y*t,.014)
        }
        rod(.461*s,mid+.019*t,.493*s,mid+.078*t,.016)
        rod(.493*s,mid+.078*t,.531*s,mid+.062*t,.014)
        rod(.042*s,50.596,.108*s,50.656+.023*t,.018)
      }
    })
  })
}

export function nomeLantern(b,far){
  b.lathe(cx,0,[[38.787,3.079],[38.908,2.864],[39.102,2.623],[39.244,2.61],
    [39.342,2.601],[40.131,2.599],[40.224,2.668],[40.271,2.62]],plaster,8)
  b.around(cx,0,2.394,8,i=>windowBay(b,far,i))
  b.lathe(cx,0,[[44.072,2.612],[44.16,2.712],[44.268,2.724],[44.338,2.798],
    [44.475,2.746],[44.676,2.957],[44.758,3.068],[44.859,3.102],[44.898,2.617],
    [45.274,2.621],[45.319,2.675],[45.388,2.672]],plaster,8)
  order(b,far)
  flames(b,far)
  leadCap(b,far)
  cross(b,far)
}
