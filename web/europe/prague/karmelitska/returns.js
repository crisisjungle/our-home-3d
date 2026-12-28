// The short returns at Tržiště and at the south edge of the square.
// Archive exposures w17 and north show two axes and two paired axes.
import {frame} from '../vitus/mesh.js'
import {M,Z,W,shell,band,casing,crown,panel,patch,block,rgb,tint,plaque,windowPane,
  line,quoin,mirror,profile,oak,sand,sand2,stone,white,metal} from './stone.js'

const north=frame(Z.plan(35.23,.578),Z.plan(34.241,-7.14))
const south=frame(W.plan(-1.07,-7.05),W.plan(0,.22))
const blue=rgb(0xb0bbcc),carve=rgb(0xdbd1be),limestone=rgb(0xcdc4b3)
function grapes(b){
  const f=north,mid=f.w*.5
  const gate=[mid,2.041,11.731,16.062,.988]
  shell(b,f,0,f.w,10.905,16.58,[gate],carve)
  crown(b,f,...gate,rgb(0x242126),.182,.091,-2.178,limestone)
  for(const s of [-1,1]){
    const x=mid+s*2.181
    block(b,f,x,.428,11.411,13.335,-.246,.143,sand2)
    block(b,f,x,.517,13.322,13.454,-.228,.182,stone)
    block(b,f,x,.431,15.042,15.154,-.227,.196,stone)
  }
  for(const [y,lo,hi,h,key] of [[18.6366,16.58,20.78,.998,'ashlar'],
    [22.5409,20.78,24.481,.804,'upper33'],[25.839,24.481,27.759,.626,'dormer']]){
    const cuts=[]
    for(const x of [2.222,5.591]){
      for(const s of [-1,1])cuts.push([x+s*.609,.479,y-h,y+h])
      band(b,f,x-1.242,x+1.242,[[y-h-.234,.021],[y-h-.165,.087],
        [y-h-.136,.113],[y-h-.097,.136],[y-h-.076,.111],[y-h-.053,.065]],limestone)
      if(y<20){
        patch(b,f,'lion33',x-1.199,x+1.199,19.711,20.957,.071)
        const crest=mirror(x,[[0,21.062],[.331,20.902],[.701,20.804],[.831,20.707],[1.307,20.69]])
        profile(b,f,crest,[[-.117,.072],[-.067,.119],[.013,.198],[.095,.036]],limestone)
        patch(b,f,'scroll33',x-1.127,x+1.127,23.486,24.084,.096)
      }
    }
    shell(b,f,0,f.w,lo,hi,cuts,carve)
    for(const c of cuts)windowPane(b,f,...c,key,{edge:.076,bar:oak,trim:sand,ledge:0})
  }
  for(const [a,e]of [[0,.978],[f.w-.965,f.w]])quoin(b,f,a,e,11.761,27.686,limestone,.345)
  for(const y of [16.434,24.374,27.537])band(b,f,0,f.w,[[y-.171,0],[y-.103,.101],
    [y-.08,.159],[y+.062,.227],[y+.149,.291],[y+.183,.31],[y+.226,.008]],carve)
  line(b,f,f.w-.169,11.682,f.w-.169,24.711,.116,.087,metal,7)
  const x=mid-.029
  b.face(M,f(x-2.463,27.73),f(x+2.463,27.73),f(x,29.895),null,carve)
  b.ring(M,f,x,28.571,.025,.381,.087,18,sand2)
  profile(b,f,[[x-2.61,27.717],[x,29.897],[x+2.61,27.717]],
    [[-.174,.031],[-.055,.146],[.041,.175],[.101,.076]],stone)
  for(const side of [-1,1]){
    const u=x+side*2.676
    b.face('clay',f(x,29.959,.208),f(u,27.838,.208),f(u,27.801,-2.583),f(x,29.93,-2.583),
      .94,[[0,0],[0,1.369],[.524,1.369],[.524,0]])
  }
  b.line(M,f(x,30.014,.209),f(x,29.99,-2.602),.08,6,rgb(0x9a543c))
}
function walnut(b){
  const f=south,w=f.w
  const door=[3.668,1.043,10.017,13.308,.381]
  shell(b,f,0,w,9.962,13.737,[door],blue)
  crown(b,f,...door,'boardL',.107,.069,-.143,stone)
  block(b,f,door[0],.067,10.019,13.161,-.141,-.091,metal)
  for(const [i,[lo,hi,h,hh]]of [[13.737,17.138,15.477,1.034],
    [17.138,20.841,19.181,1.008],[20.841,24.123,22.708,.898],
    [24.123,26.659,25.634,.472]].entries()){
    const openings=[1.704,4.896].map(x=>[x,.494,h-hh,h+hh])
    shell(b,f,0,w,lo,hi,openings,blue)
    for(const p of openings){
      if(i===0){
        casing(b,f,...p,.102,.073,white)
        panel(b,f,p[0]-.501,p[0]+.501,h-hh,h+hh,-.012,tint(blue,.763))
      }else windowPane(b,f,...p,'bluePane',{trim:white,bar:white,post:.054,edge:.106,transom:.712})
    }
    band(b,f,0,w,[[lo-.096,0],[lo-.057,.134],[lo+.014,.139],[lo+.052,.019]],white)
  }
  plaque(b,f,'memorial',3.332,15.459,.884,1.289,.091)
  band(b,f,0,w,[[26.109,0],[26.176,.106],[26.347,.357],[26.523,.667],[26.613,.781],[26.664,.747]],white)
  b.face(M,f(0,26.629),f(w,26.629),W(-.716,26.64,1.112),null,sand2)
}
export function streetReturns(b){
  grapes(b)
  walnut(b)
}
