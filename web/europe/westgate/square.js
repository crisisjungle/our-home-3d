import {lamps,troughs,section,world,y0} from './grade.js'
import {line,tau} from '../inside/stone.js'

export function square({k,face,prague}){
  let seed=24032009
  function rnd(){
    seed=(1664525*seed+1013904223)>>>0
    return seed/4294967296
  }
  const weathered=0xb2afa8
  for(const [x,z] of troughs){
    const [u,d]=section(x,z)
    const y=prague.ground(x,z)-y0
    k.lathe('rock',u,d,[[y-.173,.759],[y+.09,.807],[y+.122,.895],[y+.387,1.002],[y+.443,1.012],[y+.444,.833],[y+.245,.798]],6,weathered,tau/12,true)
    k.lathe('rock',u,d,[[y+.298,.816],[y+.335,.001]],6,0x42382e,tau/12)
    const radius=.654+rnd()*.087,h=.553+rnd()*.26
    k.grid('rock',16,8,(s,t)=>{
      const a=s*tau,b=t*1.992-.413,r=radius*.882*Math.cos(b)
      return [u+r*Math.cos(a),y+.499+h*Math.sin(b),d+r*Math.sin(a)]
    },0x2d3521)
    for(let j=0;j<1178;j++){
      const a=tau*rnd(),e=Math.asin(rnd()*1.345-.345),t=.86+rnd()*.25,r=(.828+t*.193)*radius*Math.cos(e)
      const X=u+Math.cos(a)*r,D=d+Math.sin(a)*r,Y=y+.51+h*Math.sin(e)*t
      const col=[0x415027,0x455234,0x394529,0x263a20,0x526234,0x465f29,0x574e27][Math.floor(rnd()*7)]
      const off=rnd()*3.14,s=.028+rnd()*.047,tilt=tau*rnd()
      const dx=s*Math.cos(off),dz=s*Math.sin(off)
      const vx=-dz*.719*Math.sin(tilt),vy=s*.719*Math.cos(tilt),vz=dx*.719*Math.sin(tilt)
      k.quad('rock',[X+dx,Y,D+dz],[X+vx,Y+vy,D+vz],[X-dx,Y,D-dz],[X-vx,Y-vy,D-vz],col)
    }
  }
  for(const [u,d] of lamps){
    const y=prague.ground(...world(u,d))-y0,tip=y+3.439
    k.lathe('iron',u,d,[[y-.14,.209],[y+.113,.209],[y+.166,.172],[y+.576,.133],[y+.669,.138],[y+.812,.096],[y+.844,.111],[y+.903,.081],[tip-.59,.045],[tip-.479,.074],[tip-.417,.048],[tip-.124,.042],[tip-.074,.113],[tip,.054],[tip+.146,.057],[tip+.192,.008]],13)
    k.box('iron',u,tip-.217,d,1.622,.06,.084)
    for(const s of [-1,1]){
      const X=u+.786*s
      k.rib('iron',line(13,t=>[u+s*t*.784,tip-.464+.277*t**2,d]),.022,0xffffff,6)
      for(let m=0;m<2;m++)k.rib('iron',line(19,t=>{
        const a=t*tau*1.445,r=(1.-.814*t)*(.124-m*.03)
        return [u+s*(.185+m*.24+Math.sin(a)*r),tip-.303-m*.015+Math.cos(a)*r,d]
      }),.016,0xffffff,6)
      k.lathe('iron',X,d,[[tip-.229,.042],[tip-.178,.078],[tip-.121,.047],[tip-.067,.136],[tip-.014,.126]],8)
      k.lathe('lamp',X,d,[[tip-.011,.117],[tip+.609,.204]],6,0xc4ba9d,.002,true)
      for(let j=0;j<6;j++){
        const a=j*tau/6
        k.rib('iron',[.121,.209].map((r,i)=>[X+r*Math.cos(a),tip-.011+.633*i,d+r*Math.sin(a)]),.015,0xffffff,5)
      }
      k.lathe('iron',X,d,[[tip+.612,.019],[tip+.614,.245],[tip+.647,.259],[tip+.664,.211],[tip+.727,.154],[tip+.781,.134],[tip+.812,.071],[tip+.841,.055],[tip+.884,.063],[tip+.972,.005]],8)
    }
  }
  // Iron rails fastened to the returns of the central doorway.
  for(const s of [-1,1]){
    const rail=[[2.26,.716,.682],[2.86,.642,1.144],[3.42,.352,1.826],[3.732,.223,2.11]]
    k.rib('iron',rail.map(([x,y,d])=>[x*s,y,d]),.02,0xffffff,7)
    for(const [x,y,d] of rail){
      k.rib('iron',[[x*s,y,d],[x*s,y-.092,d],[x*s,y-.128,d-.275]],.014,0xffffff,5)
    }
  }
}
