// Choir of Santa Maria del Fiore. OPA 11099 records the 23.34 m diameter,
// 1.50 m high marble enclosure and the three entrances. The shape inside
// the rail follows Pufui PcPifpef's two photographs from December 2017.
// Coordinates below are metres relative to the axis below the lantern.
import * as T from 'three'
import { PI, tex } from './stonework.js'
import { pair, slab, candle } from './sanctuary.js'

const ri=11.34,half=ri*Math.tan(PI/8),d=half*2/3
const pale=0xe4d6c3,stone=0xb3a18e,ledge=0xd0bea5,brass=0x987345
const dark=0x32231b,oak=0x422b20,seat=0x69422c
const woven=tex('choirRust',0xfff6f3,([x,,z])=>[.5+z/23.142,.5+x/23.142])

// A concave plan with vertical risers, as opposed to a stack of full
// rectangular slabs. Keep the lower choir stalls clear of the top step.
function platform(b,outline,low,y,top=pale,front=stone){
  for(const tri of T.ShapeUtils.triangulateShape(outline.map(p=>new T.Vector2(...p)),[])){
    b.surface(tri.map(j=>[outline[j][0],y,outline[j][1]]),top)
  }
  for(let j=0;j<outline.length;j++){
    const [x,z]=outline[j],[u,v]=outline[(j+1)%outline.length]
    b.surface([[x,low,z],[u,low,v],[u,y,v],[x,y,z]],front)
  }
}
function sixSides(west,east,side,cut){
  return [[west,-side+cut],[west+cut,-side],[east,-side],[east,side],[west+cut,side],[west,side-cut]]
}
function stairs(b){
  // Three connected treads turn west around the altar, then turn back
  // again at each transept. The step continues out to both choir screens.
  const edge=t=>{
    const west=-4.79-t,side=4.8+t,knee=1.938+t*.4142,end=2.696-t
    return [[end,-11.17],[4.58,-11.17],[11.165,-4.584],[11.165,4.584],[4.58,11.17],
      [end,11.17],[end,side],[-knee,side],[west,knee],[west,-knee],[-knee,-side],[end,-side]]
  }
  for(let i=0;i<3;i++){
    const t=(3-i)*.394
    platform(b,edge(t),.154*i,.154*(i+1),i%2?ledge:pale,stone)
    const run=edge(t)
    for(let j=5;j<run.length;j++){
      const [x,z]=run[j],[u,v]=run[(j+1)%run.length]
      const y=.154*(i+1)-.021
      b.beam([x,y,z],[u,y,v],.049,0x9a8572,.027)
    }
  }
  platform(b,edge(0),.459,.468,woven)
  // West corners of both predellas are cut at 45 degrees.
  const centre=[[-2.42,2.72,3.832,.904],[-2.098,2.38,3.492,.742]]
  const eastern=[[5.78,10.218,2.898,.459],[6.142,10.218,2.537,.339],[6.508,10.218,2.178,.218]]
  for(const plan of [centre,eastern])for(const [i,args]of plan.entries()){
    platform(b,sixSides(...args),.468+i*.155,.623+i*.155,i%2?pale:ledge)
  }
  // Boards oriented along the longer span of the wooden inserts.
  for(const [a,c,z,r,y] of [[-1.549,1.893,2.926,.534,.788],[6.941,9.29,1.67,.05,.947]]){
    const oakPanel=tex('choirTable',0xffeace,([x,,v])=>[(x-a)/(c-a),.5-v/(2*z)],1.17)
    platform(b,sixSides(a,c,z,r),y-.017,y,oakPanel,oak)
    for(let x=a+.292;x<c;x+=.292){
      const length=z-Math.max(0,r-(x-a))
      slab(b,x,0,y+.002,.009,length*2,oak)
    }
  }
}

function socket(b,x,z){
  b.lathe(x,z,[[1.5,.208],[1.569,.206],[1.607,.174],[1.722,.109],[1.788,.109],[1.826,.147],
    [1.89,.151],[1.943,.102],[2.031,.127],[2.084,.113],[2.161,.072],[2.17,.18],[2.224,.179]],
    brass,8,PI/8)
  b.cylinder(x,z,2.215,2.693,.045,0xffefd1,8)
}
function gate(b){
  b.box(.084,.226,0,.633,.451,d-.27,ledge)
  for(const y of [.565,1.233,1.317])b.box(.015,y,0,.142,.086,d-.176,oak)
  for(const s of pair){
    for(const v of [.051,1.341])b.box(.02,.918,s*v,.123,.841,.089,oak)
    for(let j=0;j<5;j++){
      const z=s*(.214+j*.231)
      b.lathe(.015,z,[[.593,.079],[.694,.046],[.789,.075],[.896,.037],[1.008,.073],[1.213,.054]],oak,6)
    }
  }
}
function screen(b){
  for(let k=0;k<8;k++){
    const a=k*PI/4
    b.frame(ri*Math.cos(a),ri*Math.sin(a),a,()=>{
      if(k===4)return
      const hasGate=k===1||k===7
      if(hasGate)gate(b)
      const sections=hasGate?[-1,1]:[-1,0,1]
      for(const j of sections){
        const z=j*d,mid=(j+1)%3
        b.box(0,.744,z,.461,1.448,d+.008,ledge)
        for(const [h,dep,thick,c]of [[.092,.649,.184,stone],[.206,.579,.052,pale],
          [1.288,.518,.072,stone],[1.353,.582,.056,ledge],[1.438,.66,.124,pale]]){
          b.box(0,h,z,dep,thick,d+.025,c)
        }
        // Three distinct Seravezza breccia panels, each below the fascia.
        b.box(.234,.746,z,.037,.963,1.993,stone)
        b.box(.26,.746,z,.029,.934,1.943,pale)
        b.wall(.277,.308,z,1.869,.878,tex('choirStone'+mid,0xaabefb,null,2.19))
        for(const s of pair){
          const u=z+s*1.179
          b.box(.237,.757,u,.094,1.025,.352,ledge)
          b.box(.284,.76,u,.035,.955,.293,pale)
          b.box(.311,.736,u,.022,.886,.253,0xcebc9f)
        }
      }
      for(const j of [-1,1]){
        const z=j*d*.5
        b.box(.226,.765,z,.158,1.316,.316,pale)
        for(const y of [.247,1.247])b.box(.24,y,z,.169,.097,.383,ledge)
        socket(b,0,z)
      }
      for(const j of [-1,1]){
        const z=j*half
        b.box(0,.741,z,.58,1.463,.513,pale)
        b.box(.052,.126,z,.558,.252,.581,stone)
        b.box(.015,1.405,z,.619,.174,.567,pale)
        if(j>0||k===5)socket(b,0,z)
      }
    })
  }
  // The western bay is open. The low rope in front of the stalls marks
  // the limit of the public route. It does not obstruct the view inside.
  for(let j=-2;j<=2;j++){
    b.cylinder(-11.67,j*2.229,.013,.896,.028,dark,8)
    b.cylinder(-11.67,j*2.229,.015,.053,.156,dark,12)
    if(j<2)for(let k=0;k<6;k++){
      const p=i=>[-11.67,.89-.09*Math.sin(i*PI/6),(j+i/6)*2.229]
      b.beam(p(k),p(k+1),.022,dark,.021)
    }
  }
}

// Seats turn the corners of the two western portions of the choir.
// The higher continuous backs are behind the shorter freestanding rows.
function bench(b,a,c,ground,back){
  const [x,z]=a,[u,v]=c,l=Math.hypot(x-u,z-v)
  b.frame((x+u)*.5,(z+v)*.5,Math.atan2(x-u,v-z),()=>{
    const cap=ground+back
    b.box(0,ground+.453,0,.593,.093,l,seat)
    b.box(.252,(cap+ground+.464)*.5,0,.105,back-.464,l,oak)
    b.box(.235,cap,0,.159,.065,l+.026,seat)
    b.box(-.253,ground+.309,0,.052,.143,l,dark)
    const div=Math.ceil(l/1.2)
    for(let j=0;j<=div;j++){
      const p=(j/div-.5)*(l-.086)
      b.box(.062,ground+.253,p,.502,.507,.083,dark)
      b.box(.217,ground+back*.729,p,.092,.479,.081,dark)
      if(!j||j===div){
        b.box(.026,ground+.624,p,.496,.316,.084,oak)
        b.box(.018,ground+.782,p,.523,.051,.097,seat)
      }
    }
  })
}
function stalls(b){
  for(const s of pair){
    for(let j=0;j<3;j++){
      const r=10.704-j*1.127,h=r*Math.tan(PI/8)
      const points=[[-r,2.53],[-r,h],[-h,r],[j===0?1.13:-1.323,r]]
      for(let k=0;k<points.length-1;k++){
        const [p,q]=points.slice(k,k+2).map(([x,z])=>[x,z*s])
        bench(b,s>0?q:p,s>0?p:q,0,j===0?1.28:.902)
      }
    }
    if(s<0)for(let j=0;j<3;j++){
      const z=-(9.896-j*1.126)
      bench(b,[-.721,z],[1.236,z],.006,1.076)
    }
    // The short east-side pews on the raised floor face the main altar.
    b.frame(6.034,8.516*s,s*PI/4,()=>{
      for(let j=0;j<2;j++)bench(b,[.22-j*.683,-1.744],[.22-j*.683,1.744],.47,.995)
    })
  }
  // Organ console at the end of the south bank. Keys sit on three manuals.
  b.box(.069,.416,8.89,2.18,.811,1.045,oak)
  b.box(.069,1.127,9.294,2.17,.712,.23,oak)
  for(let j=0;j<3;j++){
    b.box(.069,.887+j*.131,8.643+j*.18,1.546,.054,.179,pale)
    for(let i=0;i<23;i++)b.box(.069+(i-11)*.065,.922+j*.131,8.683+j*.18,.032,.021,.112,dark)
  }
  b.box(.069,.444,7.934,1.458,.106,.418,seat)
  for(const s of pair)b.box(.069+.636*s,.224,7.934,.088,.448,.35,oak)
}

export function choir(b,cx,crucifix){
  b.frame(cx,0,0,()=>{
    stairs(b)
    screen(b)
    stalls(b)
    // Central table, linen top and the two small candlesticks.
    for(const s of pair){
      for(const t of pair)b.lathe(.221+s*.489,1.57*t,
        [[.792,.193],[.872,.198],[1.084,.124],[1.448,.212],[1.607,.146],[1.674,.203]],stone,10)
      candle(b,-.269,1.825,s*1.795,.483)
    }
    b.box(.234,1.749,-.04,1.637,.148,4.023,0xf4eadd)
    for(const s of pair)b.box(.234,1.258,-.04+s*1.985,1.624,.889,.046,0xe3ded4)
    // Open-sided ambo on the west steps. Omit the face toward the mensa.
    for(let i=2;i<7;i++){
      const a=i*PI/4
      b.frame(-4.957+.517*Math.cos(a),.517*Math.sin(a),a,()=>{
        b.box(0,1.149,0,.144,1.317,.446,ledge)
        b.box(.079,1.179,0,.062,1.009,.318,pale)
        b.box(0,1.848,0,.242,.128,.526,pale)
      })
    }
    // East dossal. Keep the historical crucifix projected on its relief.
    b.box(9.906,1.708,0,.804,1.772,5.161,stone)
    b.box(9.745,2.588,0,1.158,.186,5.376,pale)
    for(const [y,w,h,c]of [[.696,5.492,.128,pale],[1.482,5.511,.115,pale],[1.576,5.526,.059,brass],
      [2.156,5.592,.16,pale],[2.303,5.347,.081,ledge],[2.399,5.461,.044,brass]]){
      b.box(9.723,y,0,1.054,h,w,c)
    }
    for(let j=-3;j<=3;j++){
      const z=j*.708
      b.box(9.446,1.841,z,.186,.389,.501,0x8c6954)
      b.lathe(9.384,z,[[.898,.135],[1.105,.071],[1.253,.155],[1.393,.074],[1.452,.112]],pale,10)
      b.bead(9.153,1.846,z,.095,brass,9,.139)
    }
    b.box(9.757,3.113,0,.221,.885,.217,oak)
    crucifix(b,9.681,3.53)
    for(const s of pair){
      for(const j of [.85,1.624,2.32])candle(b,9.688,2.688,j*s,1.587)
      b.box(9.582,1.819,s*2.676,1.297,2.043,.508,ledge)
      b.box(9.554,2.87,s*2.676,1.527,.106,.663,pale)
      candle(b,9.544,2.93,s*2.676,1.321)
    }
    b.box(8.167,1.246,0,.779,.621,.942,oak)
    b.box(8.481,1.937,0,.111,1.221,.942,oak)
    b.box(8.416,2.47,0,.117,.106,1.05,brass)
  })
}
