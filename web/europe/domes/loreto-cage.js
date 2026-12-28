// Santa Maria di Loreto, Jacopo del Duca's lanterna. The engraving
// (Millon 48/13/184) gives the section. smdl60, 61, 72 and 73 show where
// light actually passes through the lower octagon and the radial screens.
import { PI, tex, ivory, cream, coal } from './stonework.js'
import { relief } from './carved-relief.js'
import { loretoOculi } from './loreto-oculi.js'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'
import { fingerprint } from '../milan/fingerprint.js'
import cageSky from './loreto-cage-sky.bin'

const pair=[-1,1], E=PI/8
const white=0xf5efe3, buff=0xd7cebb, back=0x99948a, iron=0x595453
const travertine=tex('cageStone',0xfcfaf5)

function landing(b,far){
  b.lathe(10,0,[[30.303,2.691],[30.41,2.893],[30.488,3.441],[30.653,3.516],
    [30.747,2.653],[30.802,2.649],[30.889,2.478],[31.781,2.491],
    [31.946,2.632],[32.124,2.617],[32.399,2.581],[32.498,2.722],[32.63,2.673]],buff,far?12:32)
  if(far)return
  const fabric=tex('cagePlinth',0xfffcf8,null,1.297)
  const p=(i,y,r)=>[10+r*Math.cos(i*PI/16),y,r*Math.sin(i*PI/16)]
  for(let i=0;i<32;i++){
    b.surface([p(i,30.808,2.515),p(i+1,30.808,2.515),p(i+1,31.796,2.515),p(i,31.796,2.515)],
      fabric,[[.094+i%4*.21,0],[.304+i%4*.21,0],[.304+i%4*.21,1],[.094+i%4*.21,1]])
    b.close(()=>{
      b.beam(p(i,31.559,3.409),p(i+1,31.559,3.409),.024,iron)
      if(i%2===0)b.beam(p(i,30.627,3.409),p(i,31.59,3.409),.023,iron)
    })
  }
  b.around(10,0,2.441,8,i=>{
    const frieze=tex('cageSoffit',0xfffaea,null,1.074)
    b.box(-.108,32.231,0,.239,.656,1.984,travertine)
    b.wall(-.231,31.903,0,1.984,.656,frieze)
    if(i===4){
      for(const s of pair)b.box(-.193,31.267,s*.299,.229,1.027,.101,cream)
      b.wall(-.128,30.754,0,.505,1.028,0x171916)
      b.ring(-.243,31.782,0,.351,.284,.106,.077,white,13,0,PI)
      b.disc(-.239,31.782,0,.247,.183,0x342e29,10,0,PI)
      b.box(-.25,31.782,0,.142,.059,.693,ivory)
      b.box(-.167,31.268,0,.025,1.029,.024,iron)
    }
  })
}

function arcade(b,far){
  const sill=32.576,ledge=36.066,r=.291,h=35.408
  const w=1.423*Math.tan(E)
  const inside=0x272524,reveal=0x514b43
  for(const sign of pair){
    // The far arcade is seen from behind through the empty arch.
    // Preserve the opening the full way through, including the intrados.
    const a=sign*r,z=sign*(w+.024)
    b.wall(-.127,sill,(a+z)/2,w-r+.024,ledge-sill,travertine,.622)
    b.wall(.127,sill,(a+z)/2,w-r+.024,ledge-sill,inside)
    b.surface([[-.127,sill,a],[.127,sill,a],[.127,ledge,a],[-.127,ledge,a]],reveal)
    b.surface([[-.127,sill,z],[.127,sill,z],[.127,ledge,z],[-.127,ledge,z]],back)
    if(far)continue
    b.box(-.128,(sill+h)/2,sign*(r+.049),.157,h-sill,.092,cream)
    b.box(-.154,h,sign*(r+.096),.245,.118,.211,white)
  }
  // Leave the opening empty. The sides and the intrados have real depth.
  const n=far?4:12
  const pt=(k,x,upper=false)=>[x,upper?ledge:h+r*Math.sin(PI*k/n),r*Math.cos(PI*k/n)]
  for(let i=0;i<n;i++){
    for(const s of pair)b.surface([pt(i,s*.116),pt(i+1,s*.116),pt(i+1,s*.116,true),pt(i,s*.116,true)],s>0?inside:back)
    b.surface([pt(i,-.116),pt(i+1,-.116),pt(i+1,.116),pt(i,.116)],reveal)
  }
  if(far)return
  b.ring(-.115,h,0,.383,.383,.092,.071,white,14,0,PI)
  b.box(-.181,35.727,0,.159,.133,.119,buff)
}
function screen(b){
  // Narrow doorway and the small aperture above it, cut through from
  // both sides of each radial screen (smdl60).
  b.frame(0,0,PI/2,()=>{
    for(const s of pair){
      b.box(0,34.313,s*.434,.199,3.407,.277,travertine)
      b.box(s*.097,34.541,0,.096,.167,1.051,lightStone)
      b.box(s*.103,34.687,0,.117,.112,1.113,cream)
    }
    b.box(0,34.756,0,.193,.403,.677,buff)
    b.box(0,35.79,0,.193,.551,.741,travertine)
    const r=.196,y=35.214
    for(let j=0;j<16;j++){
      const p=(i,x,f)=>{
        const a=i*PI/8,d=f?.318/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))):r
        return [x,y+d*Math.sin(a),d*Math.cos(a)]
      }
      for(const sign of pair)b.surface([p(j,sign*.093),p(j+1,sign*.093),p(j+1,sign*.093,true),p(j,sign*.093,true)],cream)
      b.surface([p(j,.093),p(j+1,.093),p(j+1,-.093),p(j,-.093)],back)
    }
    for(const s of pair)b.ring(s*.099,y,0,.269,.269,.072,-s*.038,ivory,12)
  })
}
const lightStone=0xf3ebdc
function arm(b,far){
  b.box(.493,32.619,0,1.964,.161,.669,buff)
  b.box(.481,36.061,0,1.986,.207,.727,buff)
  b.box(.482,36.196,0,2.041,.087,.793,cream)
  b.box(.482,36.267,0,2.051,.062,.816,white)
  if(far){
    b.cylinder(0,0,32.54,36.071,.166,cream,6)
    b.cylinder(0,0,36.09,37.942,.082,buff,5)
    return
  }
  b.frame(.752,0,0,()=>screen(b))
  b.box(.348,32.39,0,1.262,.343,.516,travertine)
  b.wall(-.309,32.156,0,.548,.43,tex('cageLedge'))
  // Stepped brackets under the eight projecting ends of the gallery.
  b.box(-.013,32.216,0,.561,.093,.494,ivory)
  b.box(.074,32.066,0,.384,.213,.448,travertine)
  b.box(.136,31.927,0,.241,.081,.417,cream)
  b.box(0,32.741,0,.534,.187,.539,white)
  b.lathe(0,0,[[32.817,.25],[32.937,.219],[33.043,.183],[35.49,.162],
    [35.536,.189],[35.794,.241],[35.927,.282]],travertine,10)
  // Busts and scrolls at the capitals, registered on the detail photograph.
  b.close(()=>{
    relief(b,tex('cageBust'),[146,183],[[25,64,82],[30,55,89],[45,51,94],[59,51,95],
      [68,54,93],[84,58,90],[95,64,83],[102,63,83],[119,27,127],[144,19,133],[151,23,126],[163,34,115]],
      [-.187,35.477,0],[74,162],.00341,.102,buff,1.163,.642)
    for(const s of pair)b.ring(-.182,35.633,s*.161,.062,.074,.022,.062,cream,8)
  })
  b.box(0,36.379,0,.412,.246,.417,cream)
  b.lathe(0,0,[[36.491,.222],[36.579,.213],[36.631,.131],[36.758,.171],
    [36.823,.181],[36.918,.102],[36.991,.071],[37.111,.136],[37.218,.163],
    [37.462,.074],[37.54,.113],[37.612,.098],[37.682,.057]],tex('cageTorch'),8)
  b.bead(0,37.749,0,.082,white,7,.122)
  b.close(()=>{
    for(const sign of pair)b.beam([0,37.739,sign*.061],[-.027,37.959,sign*.102],.047,cream)
  })
  // Arched volute over the arm. Two returns connect the second cornice.
  const scroll=tex('cageVolute',0xe8dbbe,([x,y])=>[(x-.291)/.906,(y-36.291)/1.181])
  const profile=[[.313,36.316],[.361,36.588],[.548,36.643],[.798,36.806],[.91,37.122],[.919,37.41],[1.09,37.488],[1.352,37.536]]
  for(let j=0;j<profile.length-1;j++){
    const [x,y]=profile[j],[u,v]=profile[j+1]
    for(const sign of pair)b.surface([[x,36.267,sign*.109],[u,36.267,sign*.109],[u,v,sign*.109],[x,y,sign*.109]],scroll)
    b.surface([[x,y,.109],[u,v,.109],[u,v,-.109],[x,y,-.109]],cream)
  }
  b.close(()=>{
    for(const [x,y,r]of [[.479,36.623,.107],[.934,37.281,.126]]){
      b.frame(x,0,PI/2,()=>b.cylinder(0,0,y-r,y+r,r,buff,8))
    }
  },2)
}
function top(b,far){
  const n=far?8:16
  b.lathe(10,0,[[35.919,1.786,0x272524],[36.203,2.006],[36.309,1.833],[37.294,1.817],
    [37.365,1.959],[37.457,1.977],[37.512,1.847]],cream,16)
  b.around(10,0,1.812,8,()=>{
    if(far){b.wall(-.068,36.497,0,.376,.421,coal);return}
    // Square windows sit behind the sills, with the lining in shadow.
    for(const sign of pair){
      b.box(-.073,36.839,sign*.329,.286,1.052,.241,travertine)
      b.box(-.102,36.887+sign*.404,0,.341,.273,.422,ivory)
    }
    b.box(-.156,36.619,0,.339,.066,.635,cream)
    b.box(-.116,37.262,0,.376,.082,.929,white)
    b.wall(-.057,36.616,0,.432,.555,tex('cageChamber',0x494740))
  })
  const roof=tex('cageNeck',0xd5e3ed)
  // Map the photographed sheets once over the complete slope so each
  // profile break does not introduce another set of horizontal joints.
  const cap=[[37.45,1.822],[37.699,1.757],[37.851,1.651],[38.559,.644],[38.586,.571]]
  const point=(i,[h,r])=>[10+r*Math.cos((2*i+1)*PI/n),h,r*Math.sin((2*i+1)*PI/n)]
  for(let i=0;i<n;i++)for(let j=1;j<cap.length;j++){
    const a=cap[j-1],q=cap[j],u=(a[0]-37.45)/1.136,v=(q[0]-37.45)/1.136
    b.surface([point(i,a),point(i+1,a),point(i+1,q),point(i,q)],roof,[[0,u],[1,u],[1,v],[0,v]])
  }
  if(!far)b.around(10,0,1.636,8,()=>{
    b.beam([0,37.8,0],[1.036,38.57,0],.047,iron)
    b.close(()=>{
      const half=1.519*Math.tan(E)
      b.box(.117,38.005,half,.024,.955,.024,iron)
      b.box(.117,38.212,0,.024,.024,2*half,iron)
    })
  },E)
  b.lathe(10,0,[[38.499,.601],[38.702,.535],[38.89,.354],[39.48,.283],[39.584,.391],
    [39.686,.409],[39.826,.311],[40.024,.217],[40.197,.148],[40.395,.299],[40.796,.285]],
    tex('cageMask',0xf7efe1),n)
  const globe=tex('cageShell',0xe2f4ed,null,1.462)
  b.bead(10,41.279,0,.463,globe,n,.509)
  b.cylinder(10,0,41.76,42.107,.171,iron,7,.119)
  b.box(10,42.531,0,.059,.938,.061,iron)
  b.box(10,42.717,0,.067,.069,.805,iron)
  if(!far){
    for(const z of pair)b.bead(10,42.717,z*.402,.044,back,5)
    b.bead(10,42.972,0,.028,back,6)
  }
}

// The cage and the roof share an independent field of sky visibility.
// Match only the new part of each mesh, preserving the drum colours.
function daylight(b,start){
  const packed=unzlibSync(cageSky)
  const length=new DataView(packed.buffer,packed.byteOffset,4).getUint32(0,true)
  const meta=JSON.parse(new TextDecoder().decode(packed.subarray(4,length+4)))
  const field=packed.subarray(length+4)
  let total=0
  for(const [key,part]of b.batches){
    const first=start.get(key)||0
    const [signature,offset,count]=meta[key]||[]
    if(!count||first+count!==part.vertices.length/3||offset<0||offset+count>field.length)continue
    const array=new Float32Array(part.vertices.slice(3*first))
    if(signature!==fingerprint({attributes:{position:{array}}}))continue
    for(let j=0;j<count;j++){
      const light=field[offset+j]/255,k=3*(j+first)
      const gain=part.map==='stone'?.398+1.348*light:
        part.vertices[k+1]>29.91?.69+1.089*light:.464+1.029*light
      part.colors[k]*=gain;part.colors[k+1]*=gain;part.colors[k+2]*=gain
    }
    total+=count
  }
  return total
}

export function loretoLantern(builder,far=false,wash=true){
  const start=wash&&!far&&new Map([...builder.batches].map(([key,v])=>[key,v.vertices.length/3]))
  loretoOculi(builder,far)
  // Relative to the unchanged eave and globe, the deck sits lower and
  // the lead cap rises higher in the lateral plate (smdl72).
  const b=builder.elevation([[30.552,29.91],[32.63,32.34],[35.699,35.14],
    [36.309,35.87],[37.512,37.23],[38.559,38.881],[40.396,40.396]])
  landing(b,far)
  b.around(10,0,1.423,8,()=>arcade(b,far))
  b.around(10,0,2.85,8,()=>arm(b,far),E)
  top(b,far)
  return start?daylight(builder,start):0
}
