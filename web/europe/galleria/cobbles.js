// Via San Raffaele after the 2014–15 pedestrian works. The 2022 view
// from each end of the church fixes the two edges of the rizzata. The
// small drain and the fan of dressed stones stay outside the first riser.
import {GRAVEL,LAMP,FLOOR} from './stone.js'
import {crop,DETAIL,SLABS,GRANITE,SETT} from './street-stone.js'
import survey from './via.json' with {type:'json'}

const iron=0x423c36
function post(f,x,z){
  const a=f.detail?[[.012,.067],[.093,.063],[.143,.038],[.148,.046],[.162,.046],[.17,.037],
    [.664,.029],[.677,.044],[.697,.041],[.708,.032],[.766,.056],[.797,.044],[.819,.022],[.826,0]]:
    [[0,.052],[.694,.035],[.776,.052],[.826,.002]]
  f.pillar(x,z,a,iron,f.detail?8:4)
}

function paving(f,a,b,l,r,kind,tint=0xf8eee7){
  const face=[[a,.025,r],[b,.025,r],[b,.025,l],[a,.025,l]]
  const uv=face.map(([x,,z])=>kind===SLABS?[.86*x+.51*z,.51*x-.86*z]:[z,x])
  f.q(face,null,tint,kind,uv)
}
function stones(f,a,b,l,r){
  // Same river pebble aggregate as the court of the Palazzo Reale.
  const v=[[a,.021,r],[b,.021,r],[b,.021,l],[a,.021,l]]
  f.q(v,null,0xd2ced0,GRAVEL,v.map(([x,,z])=>[x*2.76,z*2.6]))
}
function grill(f,x,z,r,y=.034){
  const [u,v,s,t]=crop('iron')
  const p=i=>[x+r*Math.cos(i*Math.PI/10),y,z+r*Math.sin(i*Math.PI/10)]
  for(let j=0;j<20;j++){
    const ps=[[x,y,z],p(j+1),p(j)]
    f.q(ps,null,0xf2eee2,DETAIL,ps.map(([a,,b])=>[(u+s)/2+(a-x)/r*(s-u)*.481,(t+v)/2+(z-b)/r*(t-v)*.483]))
  }
}
function drain(f,x,z){
  const floor=(x0,x1,z0,z1,h,col)=>f.floor(x0,x1,z0,z1,h,null,col,FLOOR)
  floor(x-.157,x+.157,z-.155,z+.155,.032,0x68605c)
  floor(x-.144,x+.144,z-.143,z+.143,.034,0x211d1c)
  for(let i=0;i<=5;i++){
    const a=(i-2.5)*.048
    floor(x+a-.007,x+a+.007,z-.14,z+.14,.036,0x72675e)
    floor(x-.14,x+.14,z+a-.008,z+a+.008,.037,0x5d554e)
  }
}
export function pavingStones(p,g){
  // Five metal drains on the north side of Piazza del Duomo, in DBT
  // coordinates. OSM 10973891863–10973891867. Cover diameters estimated.
  const flank=p.frame([0,0],[1,0])
  for(const [x,z] of [[80.92,-51.02],[71.41,-50.94],[50.49,-50.86],[20.38,-50.70],[5.12,-50.59]])
    grill(flank,x,z,.268,.009)
  const a=survey.street
  for(let j=1;j<=5;j++){
    const f=p.frame(a[j-1],a[j]),c=g.frame(a[j-1],a[j])
    const w=f.w
    if(j<=4){
      paving(f,0,w,-5.84,-2.38,GRANITE)
      stones(c,0,w,-2.38,.008)
      paving(f,0,w,.008,.243,GRANITE,0xede2d5)
      if(j===3){
        // Two inset pebble beds flank the fan. The approach fills the
        // width between the church corners. The glazing has a clear sill.
        for(const [l,r] of [[0,46.509],[58.946,w]]){
          paving(f,l,r,.243,.667,SLABS)
          stones(c,l,r,.667,3.071)
          paving(f,l,r,3.071,5.776,GRANITE)
        }
        paving(f,46.744,58.711,.243,5.77,SLABS)
        for(const l of [46.626,58.828])paving(f,l-.117,l+.118,.243,5.776,GRANITE,0xf5e1bc)
        drain(f,48.113,.534)
        drain(f,55.438,.568)
        grill(f,49.303,.852,.259)
      }else{
        paving(f,0,w,.243,5.54,GRANITE)
      }
    }else{
      paving(f,0,w,-6.448,-2.48,GRANITE)
      paving(f,0,w,-2.48,1.699,SETT,0xb9b1ad)
      paving(f,0,w,1.699,5.055,GRANITE)
      // Cioccolati Italiani, two circular air grilles in front of the windows.
      for(const x of [16.091,18.136])grill(f,x,2.697,.515)
    }
  }
}

function wire(f,x,y,w,h){
  const dark=0x343332
  const p=(t,d=0)=>[x,y+(h-y)*t-1.17*t*(1-t)+d,(t-.5)*w]
  const n=f.detail?14:4
  for(let j=0;j<n;j++){
    const t=j/n,u=(j+1)/n
    f.q([p(t),p(u),p(u,.019),p(t,.019)],null,dark)
  }
  const level=(y+h)*.5-.293
  f.pillar(x,0,[[level-.441,.249],[level-.387,.263],[level-.259,.142],[level-.246,.063],
    [level-.117,.057],[level-.104,.024],[level+.011,.018]],dark,10)
  for(let j=0;j<10;j++){
    const at=i=>[x+.206*Math.sin(i*Math.PI/5),level-.447,.206*Math.cos(i*Math.PI/5)]
    f.q([[x,level-.448,0],at(j),at(j+1)],null,0xe2d5af,LAMP)
  }
}

export function fittings(b){
  const a=survey.street
  for(let j=2;j<=5;j++){
    const f=b.frame(a[j-1],a[j])
    for(let i=.46;i<f.w-.47;i+=j===5?2.07:1.399){
      const X=f.base(i)[1]
      if(X< -152&&X> -165||X> -74)continue
      post(f,i,j===5?-2.524:-2.412)
      if(j===5||j===3&&(i>59.46||i<45.992))post(f,i,j===5?2.018:3.213)
    }
    if(j===3){
      wire(f,7.642,11.24,11.776,10.66)
      wire(f,33.74,10.26,11.944,10.53)
      wire(f,57.26,9.887,12.083,10.157)
    }
  }
}
