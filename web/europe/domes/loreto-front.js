// Santa Maria di Loreto. smdl37 establishes the frontal planes and the
// opening heights. smdl41 and d2_6 distinguish the two types of tympanum.
// The side entrance carries an angel and a chalice. Only the front carries
// the inscribed dedication, lions, Virgin, Child and Holy House.
import { PI, tex, ivory, cream, coal } from './stonework.js'
import { relief } from './carved-relief.js'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'
import { fingerprint } from '../milan/fingerprint.js'
import loretoSky from './loreto-sky.bin'
import { loretoBay } from './loreto-openings.js'

const sides=[-1,1], pale=0xefe9dc, brick=0xb77852, shade=0xb0a795
const green=0x394234, soot=0x514e46
const stone=tex('fornariShaft'), edge=tex('fornariMould')
const shaft=tex('fornariDrum',0xf7f3ec), clay=tex('fornariStone',0xe0e2dc)


// Courses of small warm Roman bricks. Keep the printed mortar parallel
// across an actual reveal instead of projecting a single photo of a wall.
function brickwork(b,x,y,h,a,c,gain=1){
  const rows=Math.max(1,Math.round(h/2.77)),columns=Math.max(1,Math.round((c-a)/1.823))
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    const w=(c-a)/columns,z=a+(i+.5)*w
    b.wall(x,y+j*h/rows,z,w,h/rows,clay,gain*(.98+.021*((i+3*j)%3)))
  }
}
function column(b,z){
  b.box(-.138,6.029,z,.345,6.882,.822,ivory)
  b.wall(-.315,2.943,z,.826,5.649,stone)
  for(const [h,w,d,t] of [[2.678,1.064,.444,.18],[2.793,.974,.395,.059],
    [2.879,.923,.377,.099],[8.614,.934,.357,.069],[9.298,.999,.424,.165],[9.413,1.085,.474,.073]]){
    b.box(-d*.5,h,z,d,t,w,cream)
  }
  b.box(-.178,8.911,z,.389,.574,.905,shade)
  b.wall(-.381,8.559,z,.951,.817,tex('fornariVolute'),1.146)
  b.close(()=>{
    for(const s of sides){
      b.disc(-.391,9.158,z+s*.325,.099,.095,shade,10)
      b.ring(-.395,9.158,z+s*.325,.121,.108,.028,.049,pale,10)
      b.bead(-.433,9.16,z+s*.325,.045,cream,6)
    }
  })
}
function recess(b,z){
  // A recessed cylinder, its sill and quarter sphere. The dark edge is
  // provided by the returns rather than the silhouette of a painted hole.
  const low=2.964,spring=5.18,r=.719,top=6.123
  const clayInside=tex('fornariNiche',0xfff0e0,null,1.382)
  const n=14,point=(a,h)=>[.576*Math.sin(a)*Math.cos(h),spring+r*Math.sin(h),z+r*Math.cos(a)*Math.cos(h)]
  for(let i=0;i<n;i++){
    const a=i*PI/n,c=(i+1)*PI/n,u=.5+.5*Math.cos(a),v=.5+.5*Math.cos(c)
    const p=point(a,0),q=point(c,0)
    const foot=[p[0],low,p[2]],base=[q[0],low,q[2]]
    b.surface([foot,base,q,p],clayInside,[[u,0],[v,0],[v,1],[u,1]],.85+.25*Math.cos(a))
    b.surface([[0,low,z],foot,base],shade)
    for(let j=0;j<5;j++){
      const h=PI*j/10,k=PI*(j+1)/10
      b.surface([point(a,h),point(c,h),point(c,k),point(a,k)],brick,null,.42-j*.053)
    }
    const e=[-.003,spring+r*Math.sin(a),p[2]],f=[-.003,spring+r*Math.sin(c),q[2]]
    b.surface([e,f,[-.003,top,q[2]],[-.003,top,p[2]]],clay,
      [[u,.48+.31*Math.sin(a)],[v,.48+.31*Math.sin(c)],[v,.99],[u,.99]])
  }
  b.box(-.043,low-.035,z,.147,.075,2*r+.026,ivory)
  b.ring(.001,spring,z,r+.036,r+.037,.039,.03,0xc89472,16,0,PI)
  for(const s of sides)b.box(-.016,(spring+low)/2,z+s*(r+.017),.035,spring-low,.041,0xb07a58)
}
function flank(b,sign){
  const z=sign*6.399
  b.frame(0,z,0,()=>{
    for(const s of sides)brickwork(b,0,2.217,3.906,...(s<0?[-3.61,-.719]:[.719,3.61]))
    brickwork(b,0,2.217,.747,-.719,.719)
    brickwork(b,0,6.123,3.366,-3.61,3.61)
    recess(b,0)
    const outer=sign*.192
    b.box(-.064,1.426,outer,.385,2.481,6.833,ivory)
    b.wall(-.265,.745,outer,6.87,1.539,tex('fornariSkirt'),1.132)
    for(const v of sides)b.box(-.169,1.494,outer+3.242*v,.268,1.505,.39,cream)
    for(const [h,t,d,w,m] of [[.254,.473,.751,6.912,ivory],[.552,.227,.65,6.819,pale],
      [.708,.143,.542,6.822,cream],[2.229,.123,.648,6.998,shade],[2.392,.228,.837,7.071,cream],
      [2.528,.104,.934,7.175,pale],[6.585,.11,.126,7.33,shade],[6.686,.112,.234,7.33,cream],
      [6.762,.059,.303,7.33,pale]])b.box(-d/2+.03,h,outer,d,t,w,m)
  })
  for(const d of [3.001,4.198,8.487,9.561])column(b,d*sign)
}
function frontStatuary(b,main){
  if(main){
    const outline=[[8,78,88,.58],[17,68,93],[22,65,122],[32,60,125],[40,51,137],[55,36,142],
      [68,25,147],[82,25,156],[95,25,165],[100,18,177],[109,13,177],[122,13,178]]
    relief(b,tex('fornariStatue'),[192,129],outline,[-.513,6.859,0],[94,122],.00573,.104,ivory,1.562)
  }else{
    const rows=[[6,64,76],[12,60,80],[16,15,118],[22,28,113],[26,34,104],[35,48,88],[41,62,79]]
    relief(b,tex('fornariPutto'),[148,47],rows,[-.486,6.823,0],[70,42],.01295,.133,cream,1.611)
    b.lathe(-.393,0,[[7.665,.358],[7.746,.346],[7.819,.216],[7.872,.12],[7.971,.13],
      [8.12,.254],[8.286,.298],[8.389,.288],[8.42,.327],[8.478,.336]],ivory,12)
    const vessel=[[4,8,49],[12,5,52],[20,9,49],[30,14,45],[42,24,35],[47,22,36],[58,15,43],[62,9,49]]
    relief(b,tex('fornariTurris'),[57,67],vessel,[-.683,7.764,0],[28,62],.01135,.055,ivory)
  }
}
function portal(b,main){
  const width=main?2.1:1.51,lintel=main?5.366:4.219,half=width/2
  b.wall(-.051,.511,0,width+.2,lintel-.441,main?0x172321:green)
  const gate=tex(main?'fornariTop':'fornariGate')
  for(let i=0;i<3;i++){
    const h=(lintel-.632)/3,y=.623+i*h
    b.wall(-.067,y,0,width,h,gate,main?1.561:1.114)
  }
  for(const s of sides){
    b.box(-.131,(lintel+.526)/2,s*(half+.283),.326,lintel-.565,.568,shade)
    b.wall(-.298,.628,s*(half+.285),.567,lintel-.606,stone)
    for(const u of [.073,.185,.409,.552]){
      b.box(-.294,(lintel+.609)/2,s*(half+u),u*.125+.056,lintel-.554,.039,cream)
    }
  }
  b.box(-.131,(lintel+6.606)/2,0,.382,6.606-lintel,width+1.09,ivory)
  b.wall(-.329,main?5.759:4.54,0,main?3.016:1.853,main?.463:.748,tex(main?'fornariLatin':'fornariSide'),main?1.54:1.098)
  for(const y of [lintel+.057,lintel+.145,lintel+.252,6.322,6.448,6.539]){
    b.box(-.343,y,0,.069,.073,width+1.06,cream)
    b.wall(-.384,y-.031,0,width+1.076,.069,edge,1.17)
  }
  for(const s of sides){
    const z=s*(main?1.697:1.327)
    b.box(-.252,main?5.769:5.34,z,.462,main?1.68:2.458,.208,shade)
    if(!main)b.box(-.354,6.057,z,.442,.82,.439,cream)
    b.wall(-.5,main?5.046:4.127,z,main?.251:.514,main?1.539:1.542,
      tex(main?'fornariLion':'fornariModillion'),1.179)
  }
  b.box(-.301,6.679,0,.743,.166,main?4.121:3.91,cream)
  b.box(-.348,6.774,0,.791,.078,main?4.184:4.03,pale)
  if(main){
    b.surface([[-.233,6.769,-2.019],[-.233,6.769,2.019],[-.233,7.819,0]],soot)
    for(const s of sides){
      for(const [y,x,d,t,m] of [[6.761,-.349,.668,.276,shade],[6.861,-.447,.627,.139,cream],
        [6.927,-.537,.52,.059,pale]]){
        b.beam([x,y,s*2.097],[x,y+1.006,0],t,m,d,[1,0,0])
      }
    }
  }else{
    // A low segmental hood and a sculpted head under its keystone.
    b.disc(-.149,6.761,0,1.964,.845,soot,19,0,PI)
    for(const [x,y,t,d,m] of [[-.031,.977,.217,.55,shade],[-.461,.876,.089,.23,pale],[-.481,1.041,.083,.22,cream]]){
      b.ring(x,6.728,0,2.065,y,t,d,m,24,0,PI)
    }
  }
  frontStatuary(b,main)
  // Four broad steps. The top landing is 4.76 m across. The side returns
  // reach the wall as on the September 2024 frontal view.
  for(let j=3;j>=0;j--){
    const width=4.758+.628*j,run=.428+j*.32,h=.15*(4-j)
    b.box(-.164-run/2,h/2-.124,0,run,h+.248,width,cream)
    b.box(-.18-run/2,h-.027,0,run+.029,.054,width+.031,pale)
    b.wall(-.19-run,h-.146,0,width,.094,tex('fornariRiser'),.937)
  }
}

export function loretoFront(b){
  b.box(10,5.26,0,18.755,11.097,18.755,brick)
  b.around(10,0,10,4,i=>{
    if(i===0){
      b.wall(0,-.563,0,20.012,11.446,brick)
      return
    }
    brickwork(b,.012,-.531,9.999,-2.821,2.821)
    for(const s of sides)flank(b,s)
    b.ring(-.047,6.692,0,2.637,2.536,.27,.141,cream,32,0,PI)
    b.ring(-.094,6.692,0,2.651,2.552,.071,.163,pale,32,0,PI)
    b.ring(-.112,6.692,0,2.442,2.331,.055,.106,shade,32,0,PI)
    portal(b,i===2)
    for(const [y,h,d,w,m]of [[9.527,.136,.553,20.037,cream],[9.839,.542,.318,20.041,ivory],
      [10.12,.11,.445,20.194,cream],[10.198,.068,.522,20.249,pale],[10.476,.489,.289,20.059,shade],
      [10.72,.081,.493,20.185,cream],[10.765,.08,.703,20.397,ivory],[10.883,.147,.903,20.786,cream],[10.976,.049,.964,20.875,pale]]){
      b.box(.181-d/2,y,0,d,h,w,m)
    }
    for(const s of sides)for(const z of [3.59,9.026]){
      b.box(-.137,10.093,z*s,.412,1.076,2.331,cream)
      b.box(-.232,10.106,z*s,.351,.142,2.434,pale)
      b.box(-.267,10.699,z*s,.477,.133,2.507,ivory)
    }
  })
}

// Between the square base and the octagon the paving forms four small
// terraces. smdl72 shows a tile deck, the raised coping on each diagonal
// and a split pediment flanking each of the cardinal windows.
function terraces(b){
  const roof=tex('fornariRoof',0xf6ebdb)
  const n=8,step=20.604/n
  for(let j=0;j<n;j++)for(let k=0;k<n;k++){
    const x=-.302+j*step,z=(k-n/2)*step
    for(let j=0;j<6;j++){
      const a=x+step*j/6,c=a+step/6
      b.surface([[a,11.013,z],[a,11.013,z+step],[c,11.013,z+step],[c,11.013,z]],roof)
    }
  }
  b.around(10,0,10.315,4,()=>{
    b.box(-.008,11.02,0,.215,.108,20.704,soot)
    b.box(-.012,11.081,0,.237,.036,20.726,shade)
    b.beam([0,11.075,-10.334],[4.425,11.075,-5.909],.129,shade,.111)
    b.close(()=>b.beam([0,11.143,-10.334],[4.425,11.143,-5.909],.144,edge,.046))
    for(const s of sides){
      const a=[.27,11.126,4.162*s],c=[.27,12.55,1.238*s]
      b.surface([a,[.27,11.126,1.238*s],c],tex('fornariBrick'))
      b.surface([c,[1.97,12.55,1.238*s],[1.97,11.11,1.238*s],[.27,11.11,1.238*s]],shade)
      b.surface([a,c,[1.97,12.55,1.238*s],[1.97,11.126,4.162*s]],tex('fornariMantel'))
      for(const [x,t,d,h,m]of [[.197,.235,.488,0,cream],[.22,.089,.372,-.147,shade],
        [.243,.071,.294,-.21,pale],[.2,.057,.656,.123,ivory],[.197,.032,.693,.152,soot]]){
        b.beam([x,a[1]+h,a[2]],[x,c[1]+h,c[2]],t,m,d,[1,0,0])
      }
    }
  })
}
function cornice(b){
  for(const [h,t,r,m] of [[17.959,.115,9.564,cream],[18.157,.337,9.501,ivory],
    [18.379,.115,9.637,pale],[18.499,.149,9.735,cream],[18.771,.43,9.684,shade],
    [19.064,.138,9.933,cream],[19.224,.161,10.113,ivory],[19.364,.112,10.219,pale],
    [19.445,.081,10.319,shade]]){
    b.lathe(10,0,[[h-t*.5,r],[h+t*.5,r]],m,8)
  }
  b.around(10,0,9.017,8,()=>{
    for(let i=0;i<12;i++){
      const z=(i-5.5)*.607
      b.box(-.082,18.781,z,.428,.423,.31,shade)
      b.wall(-.303,18.613,z,.323,.369,tex('fornariRosette'),1.801)
      b.close(()=>b.box(-.107,18.947,z,.481,.089,.393,ivory))
    }
  })
}
function parapet(b){
  // The narrow walk and its clay roof tiles lie outside the upper brick
  // wall. Small arched passages cut through the radial abutments.
  const wall=tex('fornariBrick',0xf6e1cd),tile=tex('fornariRoofTile')
  b.lathe(10,0,[[19.458,8.271],[21.943,8.213]],wall,48)
  b.lathe(10,0,[[21.814,8.256],[21.971,8.467],[22.053,8.545],[22.185,8.577],
    [22.233,8.647,tile],[22.308,8.62,shade]],ivory,48)
  b.around(10,0,8.25,8,()=>{
    for(let i=-3;i<=3;i++){
      const a=i*PI/28
      b.frame(8.25*(1-Math.cos(a)),-8.25*Math.sin(a),a,()=>{
        b.wall(-.012,19.537,0,.953,2.341,clay,.934)
        b.wall(-.416,22.138,0,1.012,.151,tile)
        b.box(-.183,19.821,0,.46,.742,.997,pale)
        b.wall(-.425,19.529,0,.954,.607,tex('fornariRail'))
        b.box(-.226,20.197,0,.531,.121,1.039,shade)
        b.wall(-.516,20.104,0,1.044,.182,tile)
      })
    }
    b.wall(-.048,20.524,0,2.394,.581,tex('fornariLouvre'))
    b.box(-.021,21.137,0,.167,.044,2.431,soot)
  })
  b.around(10,0,8.342,8,()=>{
    for(const s of sides)b.box(-.449+s*.588,20.303,0,.494,1.647,.838,cream)
    b.box(-.425,21.638,0,1.687,.677,.858,ivory)
    b.box(-.437,21.972,0,1.804,.162,1.009,pale)
    b.box(-.428,22.159,0,1.899,.162,1.077,cream)
    b.box(-.428,22.249,0,1.944,.061,1.148,shade)
    b.frame(-.443,0,PI/2,()=>{
      b.ring(.425,20.792,0,.598,.668,.227,.851,cream,12,0,PI)
    })
    b.wall(-1.299,20.041,0,.744,1.718,shaft)
    for(const [d,h,t,w,m]of [[1.291,19.637,.299,1.116,shade],
      [1.314,19.817,.093,1.142,ivory],[1.277,20.007,.30,.924,cream]]){
      b.box(-d+.149,h,0,.388,t,w,m)
    }
  },PI/8)
}
export function loretoOctagon(b,wash=addDaylight){
  terraces(b)
  const start=new Map([...b.batches].map(([key,m])=>[key,m.vertices.length/3]))
  b.around(10,0,8.566,8,i=>loretoBay(b,i))
  const applied=wash(b,start)
  cornice(b)
  parapet(b)
  return applied
}
// Bind only matching position signatures, offsets and lengths. The
// sky field depends on the geometry, never the selected view or date.
function addDaylight(b,start){
  const bytes=unzlibSync(loretoSky)
  const length=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true)
  const meta=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+length)))
  const field=bytes.subarray(4+length)
  let applied=0
  for(const [key,m]of b.batches){
    const first=start.get(key)||0
    if(first===m.vertices.length/3)continue
    const [signature,offset,count]=meta[key]||[]
    const array=new Float32Array(m.vertices.slice(3*first))
    if(count!==array.length/3||offset<0||offset+count>field.length)continue
    if(signature!==fingerprint({attributes:{position:{array}}}))continue
    for(let i=0;i<count;i++){
      const a=field[offset+i]/255
      // Existing photographs retain part of the original self-shadow.
      const gain=m.map==='stone'?.598+1.726*Math.min(.369,a):.907+.954*Math.min(.431,a)
      const j=3*(first+i)
      m.colors[j]*=gain;m.colors[j+1]*=gain;m.colors[j+2]*=gain
    }
    applied+=count
  }
  return applied
}
