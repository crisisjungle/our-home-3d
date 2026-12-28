// Opera catalogue 4858 / 5290. The earlier elevations split two interior
// bays into six external fields, with no opening in the last half-field.
import { PI, tex, ivory, cream } from './stonework.js'
import { sideDoors } from './basamenti.js'

const pair=[-1,1],grey=0x5f6863,white=0xe8e4d8
const mapped=(name,z,width,start,h,gain=1)=>tex(name,0xffffff,
  ([,y,t])=>[.5+(t-z)/width,(y-start)/h],gain)
const sections=[1.31,9.362,16.31,23.238,30.242,37.46,41.31,61.31,81.31]

function bifora(b,z,blind){
  const [w,low,top,at,v]=blind?[3.68,5.551,23.602,13.532,16.32]:[4.631,6.727,23.135,13.506,17.764]
  const h=top-low
  const m=mapped(blind?'bayBlind':'bayLancet',z,w,low,h,1.21)
  b.wall(-.072,low,z,w,h,m)
  b.box(-.174,low+.389,z,.361,.263,w+.13,m)
  b.box(-.158,at,z,.233,(at-low)*1.805,.188,m)
  b.close(()=>{
    for(const sign of pair){
      for(const [off,dep,t]of [[.282,.282,.12],[.371,.331,.221],[.435,.193,.224]]){
        const height=blind?10.792:12.064
        b.box(-dep*.51-.06,low+.486+height/2,z+sign*w*off,dep,height,t,m)
      }
      const end=blind?.794:.944
      b.beam([-.196,low+h*end-2.19,z+sign*w*.421],[-.196,low+h*end,z],.169,m,.231,[1,0,0])
      b.beam([-.193,v,z+sign*w*.242],[-.193,v+1.301,z],.14,m,.132,[1,0,0])
    }
    if(blind){
      b.ring(-.108,low+h*.68,z,.78,.78,.207,.208,m,14)
      for(const sign of pair)b.cylinder(-.189,z+sign*w*.362,low+.367,low+h*.688,.067,m,7)
    }else b.ring(-.134,low+h*.88,z,.35,.351,.106,.111,m,12)
  })
}
function pilaster(b,z,major){
  const w=major?2.09:1.078,d=major?.934:.563
  const finish=mapped('bayPier',z,w,.474,27.591,1.14)
  b.box(-d/2,14.06,z,d,28.12,w,cream)
  b.wall(-d-.006,.479,z,w,27.59,finish)
  for(const s of pair){
    b.box(-d+.118,11.637,z+s*(w-.094)/2,.334,21.839,.109,finish)
    b.box(-d*.53,4.793,z+s*w*.51,d+.09,.183,.057,grey)
  }
  for(const y of [1.16,5.46,6.493,6.759,22.729,23.133,24.93]){
    b.box(-d*.516,y,z,d+.176,.143,w+.129,finish)
  }
  if(!major)return
  b.box(-.57,29.305,z,1.224,2.969,2.729,cream)
  b.wall(-.991,22.664,z,2.094,2.494,tex('mosaicN'),2.47)
  b.wall(-.976,25.195,z,2.103,2.637,tex('gargoyle'),2.67)
  b.wall(-1.207,27.821,z,2.912,3.064,tex('corbelsN'),2.66)
  b.box(-.63,30.942,z,1.334,.302,2.974,ivory)
}
export function sideElevation(b,side,portal){
  const z=x=>(x-41.31)*side
  const [first,last]=sideDoors(side)
  b.frame(41.31,20.06*side,-side*PI/2,()=>{
    for(let i=0;i<8;i++){
      const lo=sections[i],hi=sections[i+1],w=hi-lo,u=z((lo+hi)/2)
      const foot=tex('bayBase',0xffffff,([,,r],j)=>[.5+(r-u)/19.765,j>1?1:0],1.08)
      b.wall(-.031,.527,u,w+.01,5.182,foot)
      const n=[4,3,3,3,3,2,10,10][i],pitch=(w-(i>5?1.897:.941))/n
      for(let j=0;j<n;j++){
        const pos=u+(j+.5-n/2)*pitch
        b.wall(-.049,.529,pos,pitch+.002,5.162,tex('bayMarble',0xf9f6ec),.982)
      }
      b.wall(-.022,5.633,u,w,1.29,white)
      for(const [y,t,m] of [[5.69,.13,grey],[5.973,.212,0xd5af9f],[6.34,.22,ivory],[6.648,.087,grey]]){
        b.box(-.048,y,u,.134,t,w,m)
      }
      for(const s of pair){
        const center=u+w*s*.25
        const mat=tex('bayScreen',0xffffff,([,,r],j)=>[.5+(r-center)/Math.max(7.9,w*.5),j>1?1:0],1.09)
        b.wall(-.027,6.78,center,w/2+.008,16.21,mat)
      }
      if(i<3||i===4||i>5)bifora(b,u,i<5)
    }
    for(let i=0;i<8;i++)b.wall(-.049,22.781,(i-3.5)*10,10.007,7.969,tex('bayParapet'),1.12)
    for(const [j,x] of sections.entries())pilaster(b,z(x),j===0||j>5)
    for(const p of [first,last])portal(b,z(p),side,p>45)
    for(const [h,t,d,m] of [[24.733,.146,.108,ivory],[27.588,.164,.165,white],[28.117,.167,.324,cream],[29.693,.125,.766,cream],[30.787,.151,.837,white]]){
      b.box(-d*.5,h,0,d,t,80.181,m)
    }
    b.close(()=>{
      for(let j=0;j<20;j++)b.wall(-.796,28.301,(j-9.5)*4,4.013,2.47,tex('corbelsN'),2.92)
      for(let i=0;i<80;i++)b.box(-.434,28.796,-39.5+i,.827,1.198,.161,ivory)
    })
  })
}
export function clerestory(b,side){
  const pale=tex('upperWhiteF',0xfffbf5,null,1.727)
  const dark=tex('upperGessoF',0xedf4f3,(_,i)=>[i===0||i===3?.754:.947,i<2?.05:.961],1.337)
  b.frame(42,side*10.3,-side*PI/2,()=>{
    b.wall(-.034,30.5,0,81.415,11.65,grey)
    for(let i=0;i<4;i++){
      const z=(i-1.5)*20
      b.wall(-.069,32.947,z,8.19,7.781,tex('sideCircle'),.921)
      b.close(()=>{
        b.ring(-.126,36.516,z,3.438,3.449,.176,.158,cream,34)
        b.ring(-.172,36.516,z,3.088,3.114,.118,.134,ivory,34)
      })
      for(const sign of pair){
        b.box(-.057,36.843,z+8.224*sign,.154,7.79,5.163,grey)
        b.wall(-.135,32.949,z+7.181*sign,5.729,7.791,dark)
        for(let j=0;j<4;j++){
          const offset=z+sign*(4.367+j*1.57)
          for(const h of [35.021,38.53])b.box(-.137,h,offset,.115,3.124,1.172,pale)
        }
      }
    }
    for(const [h,m]of [[32.823,white],[33.031,grey],[40.491,grey],[40.77,white],[41.536,grey],[41.938,white]]){
      b.box(-.138,h,0,.31,.259,81.28,m)
    }
  })
}
export function tribunePanel(b,w){
  const y=5.023,h=17.23
  const m=tex('apsF',0xffffff,([,v,z])=>[.5+z/w,.04+.96*(v-y)/h],.978)
  b.wall(-.029,y,0,w+.026,h,m)
  for(let j=-1;j<2;j++){
    const z=j*w/3
    b.wall(-.036,1.058,z,w/3+.069,y-.914,tex('apseBase'),.979)
    const a=-.131
    b.box(-.094,9.368,z+.164+w/6,.309,15.719,.311,m)
    b.box(-.095,1.713,z+w/6,.341,1.179,.347,cream)
    b.close(()=>{
      b.ring(a,18.611,z,w/6.101,3.557,.183,.206,m,16,0,PI)
      b.ring(a,18.611,z,w/7.196,3.044,.123,.239,m,16,0,PI)
    })
  }
  b.box(-.097,2.744,0,.176,3.812,.174,grey)
  b.box(-.159,4.981,0,.394,.199,w*.988,m)
  b.box(-.168,1.249,0,.442,.194,w*.991,grey)
  b.box(-.193,.773,0,.536,.274,w*.99,cream)
  for(const z of [-w/6,w/6])b.wall(-.278,1.317,z,.347,3.647,tex('slotE'),1.256)
  for(const s of pair){
    b.box(-.21,10.185,s*1.319,.42,10.468,.298,m)
    b.beam([-.337,15.752,s*1.265],[-.337,19.728,0],.319,m,.331,[1,0,0])
    b.beam([-.29,14.016,s*.949],[-.29,15.523,0],.191,m,.112,[1,0,0])
    b.box(-.138,16.15,s*1.284,.285,3.117,.128,m)
    b.close(()=>{
      b.cylinder(-.471,s*1.331,5.336,14.613,.109,m,6)
      b.box(-.247,8.881,s*w/6,.257,12.26,.117,m)
    })
  }
  b.box(-.164,9.339,0,.26,8.552,.157,m)
  b.box(-.293,5.444,0,.571,.207,3.339,m)
  b.box(-.193,17.447,0,.391,.156,w+.215,m)
  b.box(-.133,13.375,0,.349,.112,w+.114,m)
  b.box(-.263,22.203,0,.516,.24,w+.241,m)
  b.close(()=>b.ring(-.324,16.535,0,.472,.461,.09,.125,m,16))
}
export function exedraPanel(b){
  const w=6.566
  b.around(0,0,7.747,8,i=>{
    if(i<3||i>5)return
    b.box(.368,16.027,0,1.634,31.97,w,cream)
    const x=-.467
    if(i===4){
      const m=mapped('blindTrib',0,w,.89,20.86,.894)
      b.wall(x,.89,0,w,20.86,m)
      b.box(-.581,9.076,0,.244,8.262,.13,m)
      for(const s of pair){
        b.box(-.542,10.147,s*1.166,.298,10.567,.267,m)
        b.beam([-.658,16.354,s*1.065],[-.658,19.569,0],.251,m,.286,[1,0,0])
      }
      b.box(-.572,5.329,0,.373,.177,2.869,m)
    }else{
      for(const s of pair)b.wall(x,1.13,s*1.64,3.31,4.31,tex('apseBase'))
      b.wall(x,5.423,0,w,16.302,tex('marmoT'))
    }
    b.wall(x,21.69,0,w,9.328,tex('blindTop',0xf9ece2),.956)
    b.wall(-.536,22.32,0,w*.662,2.288,tex('tabernacolo'))
    b.wall(-.627,31.034,0,w,2.712,tex('corbelT'))
    for(const z of [-3.195,3.195])b.box(-.532,15.716,z,.243,30.763,.182,ivory)
  })
  for(const [h,r,t,m]of [[.693,8.63,.254,cream],[.949,8.572,.261,ivory],[31.875,8.659,.218,white],[33.546,8.894,.365,ivory]]){
    b.cylinder(0,0,h,h+t,r,m,8)
  }
}
