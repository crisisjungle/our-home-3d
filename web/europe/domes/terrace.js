// Santa Maria del Fiore, south terrace. The walkway and pitch of the
// aisle roofs are read together from the 61451p, 61408p and 61407 views.
import { PI, tex, cream, ivory } from './stonework.js'
import { barrelPitch,lap,edgeTiles } from './tiling.js'
const tile=tex('tileF',0xf1e4da,([x,,z])=>[x/(7*barrelPitch),(17.688-Math.abs(z))*Math.hypot(1,.324)/(4*lap)])
const deck=tex('terraceDeck',0xffffff,([x,,z])=>[(Math.abs(z)-17.642)/1.073,x/2.644],1.967)
const pot=tex('gratePot',0xe3d1bf,(_,j)=>[j===0||j===3?.381:.614,j<2?.092:.827])
const rail=0x524b45,felt=0xa18f72
const left=1.262,right=81.163,h=30.102
export function lowerRoof(b,s){
  b.surface([[left,30.114,s*17.688],[82.72,30.114,s*17.688],[82.72,32.478,s*10.387],[left,32.478,s*10.387]],tile)
  b.box(42,30.028,s*17.646,81.33,.229,.092,0x977b62)
  b.box(42,32.449,s*10.677,81.42,.398,.732,0xb69c85)
  b.box(42,32.701,s*10.699,81.42,.171,.767,0x8e7c6b)
  b.box(41.633,h-.074,s*18.912,80.642,.147,2.617,deck)
  b.box(41.633,h+.506,s*20.323,80.642,1.014,1.039,cream)
  b.box(41.633,h+1.056,s*20.323,80.642,.139,1.152,ivory)
  // The four raised, reverse-pitch openings break the lower eave, as
  // seen from the lantern. Slopes and centres from the 2023 DSM. Keep
  // the full visitor route between the two handrails.
  const raised=tex('tileF',0xe3cfbe,([x,,z])=>[x/(barrelPitch*7),(Math.abs(z)-14.953)*1.03/(lap*4)])
  for(const x of [12.83,32.68,52.21,71.84]){
    const l=x-1.122,r=x+1.122
    const tip=17.653*s,foot=14.936*s
    b.surface([[l,31.006,foot],[r,31.006,foot],[r,31.586,tip],[l,31.586,tip]],raised)
    for(const p of [l,r]){
      b.surface([[p,31.003,foot],[p,31.558,tip],[p,30.115,tip]],cream)
      b.beam([p,31.005,foot],[p,31.587,tip],.094,0x7d5942)
    }
    b.box(x,30.815,tip,2.24,1.391,.051,rail)
    b.box(x,31.529,tip,2.312,.104,.09,0x714b33)
  }
  for(let i=0;i<26;i++){
    const x=left+(right-left)*(i+.5)/26
    b.frame(x,s*19.994,s*PI/2,()=>{
      b.wall(-.21,h+.083,0,3.088,.849,tex('terraceRail',0xffffff,(_,j)=>[j===1||j===2?.985:.249,j<2?.053:.971]),1.77)
      b.wall(.919,h+.074,0,3.088,.951,tex('parapetF',0xece5d5),.819)
    })
  }
  b.close(()=>{
    edgeTiles(b,[left,30.124,s*17.688],[82.72,30.124,s*17.688],[0,-s],tile,7.285,2.364/7.301)
    const z=17.676*s
    for(const y of [h+.831,h+1.04])b.box(41.442,y,z,80.14,.049,.067,rail)
    for(let i=0;i<312;i++){
      const x=left+(right-left)*i/312
      b.box(x,h+.509,z,.034,1.017,.041,rail)
    }
    // Slender posts and sagging visitor cord on the outer side of the path.
    const p=(right-left)/38
    for(let i=0;i<38;i++){
      const x=left+i*p,at=s*19.136
      b.box(x,h+.011,at,.228,.018,.242,rail)
      b.box(x,h+.471,at,.061,.944,.059,felt)
      b.cylinder(x,at,h+.828,h+.866,.062,rail,8)
      const q=t=>[x+t*p,h+.858-.788*t*(1-t),at]
      for(let j=0;j<4;j++)b.beam(q(j/4),q((j+1)/4),.032,ivory)
    }
    // Terracotta pots, carried on the narrow ledge against the upper wall.
    for(let i=0;i<18;i++){
      const x=3.37+i*4.39,z=s*10.923
      b.lathe(x,z,[[32.769,.15],[32.862,.19],[33.223,.281],[33.291,.299],[33.306,.253],[33.244,.222,0x35221b]],pot,8)
    }
    for(const x of [10.722,30.713,50.666,70.546]){
      b.surface([[x-.942,32.225,12.027*s],[x+.942,32.225,12.027*s],[x+.942,32.678,10.766*s],[x-.942,32.678,10.766*s]],
        tex('tileF',0xffe7d5,null,1.27),[[.081,.047],[.681,.047],[.681,.725],[.081,.725]])
    }
  },2)
}
export function domeParapet(b){
  b.around(0,0,11.052,8,(i)=>{
    if(i>2&&i<6)return
    for(const z of [-3.448,-1.149,1.149,3.448]){
      b.wall(-.017,33.537,z,2.314,1.162,tex('balusterF',0xf3ebdf),.782)
    }
  })
}
