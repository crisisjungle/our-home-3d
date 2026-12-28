// Palazzo dei Canonici. The OFC flight resolves two café parasols and
// the market cart directly west of them. The 2022 and frontal views show
// the changing arrangement of the tables, awnings and souvenir panels.
import {PI,tex,cream} from './stonework.js'

const rim=0xd9c9b0,cloth=0xe6dfcd,pole=0x6a513a,iron=0x3e3933
const pair=[-1,1]

function parasol(b,x,z,w,d){
  b.frame(x,z,.003,()=>{
    b.cylinder(0,0,0,.121,.29,iron,8)
    b.cylinder(0,0,.09,3.112,.039,pole,8)
    b.bead(0,3.124,0,.054,pole,8)
    // The vent cap sits above the sloping canvas. A shallow dip in the
    // middle of each hem is visible from the cathedral terrace.
    const edge=[[-w,-d],[0,-d],[w,-d],[w,0],[w,d],[0,d],[-w,d],[-w,0]]
    for(let i=0;i<8;i++){
      const [u,v]=edge[i],[k,l]=edge[(i+1)%8]
      const far=[u,2.51,v],next=[k,2.51,l]
      const at=(a,c)=>[a*.168,2.953,c*.168]
      b.surface([far,next,at(k,l),at(u,v)],i%2?cloth:0xd7d0bc)
      b.surface([[u*.195,2.993,v*.195],[k*.195,2.993,l*.195],[0,3.083,0]],cloth)
      b.beam([0,2.991,0],[u,2.479,v],.031,rim,.028)
      b.beam([0,1.928,0],[u*.421,2.764,v*.421],.025,pole,.023)
      const m=[(u+k)*.5,2.223,(v+l)*.5]
      const upper=[m[0],2.51,m[2]]
      b.surface([[u,2.313,v],m,upper,far],rim)
      b.surface([m,[k,2.313,l],next,upper],rim)
    }
  })
}

function cart(b){
  b.frame(84.422,57.538,PI/2-.008,()=>{
    b.box(0,.187,0,1.433,.196,2.471,iron)
    for(const x of pair)for(const z of pair)b.bead(x*.561,.093,z*1.099,.094,iron,7)
    b.box(0,1.234,0,1.297,1.998,2.371,0x614235)
    b.wall(-.658,.218,0,2.308,2.013,tex('souvenirs'),1.323)
    b.frame(.658,0,PI,()=>b.wall(-.017,.217,0,2.316,1.964,tex('souvenirs'),.98))
    for(const s of pair){
      b.frame(0,1.195*s,-s*PI/2,()=>{
        b.wall(-.015,.22,0,1.255,1.996,tex('souvenirs',0xf4ebd6,(_,i)=>[i===1||i===2?.95:.319,i>1?.908:.13]))
      })
      b.surface([[-.888,2.381,0],[.888,2.381,0],[.881,2.206,s*1.522],[-.881,2.206,s*1.522]],cloth)
      b.beam([-.888,2.384,0],[-.884,2.209,s*1.537],.048,rim)
      for(const x of pair){
        b.box(.675*x,1.223,s*1.213,.038,2.126,.047,iron)
        b.surface([[x*.88,2.212,s*1.42],[x*.88,2.194,s*2.093],[x*.88,1.781,s*1.805]],rim)
      }
    }
  })
}

function table(b,x,z){
  const leg=0x49372f,chequer=0x802d40
  b.frame(x,z,0,()=>{
    b.box(0,.768,0,.85,.063,.793,chequer)
    for(const i of pair)for(const k of pair)b.box(i*.32,.378,k*.313,.037,.756,.041,leg)
    for(const dir of pair){
      b.box(0,.655,dir*.386,.84,.221,.026,chequer)
      b.box(dir*.413,.655,0,.026,.221,.78,chequer)
      for(let j=-4;j<=4;j++){
        const u=.0913*j
        b.box(u,.655,dir*.403,.021,.213,.007,0xdbc1b0)
      }
      for(const y of [.581,.664,.739])b.box(0,y,dir*.404,.842,.013,.006,0xc99487)
      // Woven chairs, pushed slightly out from under the café tables.
      b.frame(dir*.649,-.043,-dir*PI/2,()=>{
        const timber=dir<0?0x394331:leg
        b.box(0,.443,0,.431,.047,.411,timber)
        for(const s of pair)for(const t of pair)b.box(s*.189,.219,t*.179,.029,.437,.03,leg)
        for(const s of pair)b.beam([s*.176,.441,-.189],[s*.176,.834,-.244],.034,leg)
        for(let j=0;j<4;j++)b.box(0,.613+j*.067,-.214-j*.012,.405,.046,.041,timber)
      })
    }
    b.cylinder(.176,.037,.803,.958,.047,cream,7,.061)
  })
}

export function streetCafe(b){
  parasol(b,87.801,56.62,1.752,1.937)
  parasol(b,91.465,57.257,1.821,2.072)
  cart(b)
  b.close(()=>{
    for(const [x,z] of [[87.786,55.598],[87.768,57.681],[91.372,56.163],[91.331,58.348]])table(b,x,z)
    // The two potted shrubs and inclined menu board separate the two
    // frontages. No people or signs from passing pedestrians are baked in.
    for(const [x,z]of [[93.324,55.77],[86.127,55.396]]){
      b.lathe(x,z,[[0,.257],[.411,.334],[.467,.366],[.526,.359]],0x895338,8)
      b.cylinder(x,z,.466,1.085,.04,pole,6)
      b.bead(x,1.142,z,.361,0x414329,9,.437)
    }
    for(const s of pair){
      b.beam([86.64,1.136,54.609],[86.64+.25*s,.014,54.594],.034,0xcaa576)
    }
    b.box(86.749,.666,54.588,.514,.733,.049,0x50392b)
  },2)
}
