// V20. The four outer lights remain vertical. The eight others swing
// into the ambulatory, about the photographed lower horizontal axis.
// Interior coordinates: u right from the axis, h above the sill, d inward.
import * as T from 'three'
import opening from './opening.json'
import {workshop} from '../stone.js'
const pitch=opening.width/12
const angle=Math.atan(.4575311),offset=.021996
const sill=opening.sill
const panelH=1.142
const dark=0x332d29,steel=0x4b433b
const leafWidth=.611
const middle=j=>(j-5.5)*pitch
const moving=j=>j>=2&&j<=9
const uv=(x,h)=>[.5+x/opening.width,h/23.7]
export function lowerLights(k,point,glass){
  // Each opening has a real frame and daylight in its reveal. The old
  // plate on the wall does not continue behind a moving pane.
  for(let j=0;j<12;j++){
    const x=middle(j),l=x-.5*pitch,r=x+.5*pitch
    const panel=(key,a,b,h,d,c=0xffffff)=>k.grid(key,1,1,(u,v)=>{
      const s=a+(b-a)*u
      return [...point(s,sill+h*v,glass+d),...uv(s,h*v)]
    },c)
    if(!moving(j)){
      panel('apocalypse',l,r,1.2,0)
      continue
    }
    const a=x-leafWidth*.5,b=x+leafWidth*.5
    k.grid('lightV20',2,3,(u,v)=>[
      ...point(a+(b-a)*u,sill+panelH*v,glass-.068),(j-2+.031+u*.938)/8,.01+v*.98,.72+.26*v
    ])
    panel('iron',l,a,1.2,-.016,dark)
    panel('iron',b,r,1.2,-.016,dark)
    for(const u of [a,b])k.grid('iron',1,1,(t,v)=>[
      ...point(u,sill+panelH*v,glass-.068+t*.1),t*.13,v
    ],steel)
    k.box('iron',...point(x,sill+panelH,glass+.007),.079,1.2-panelH,pitch,steel)
  }
}
export function installVents(room,mats){
  const group=new T.Group()
  group.name='后殿中央窗 · 八扇内倾窗'
  group.position.set(150.964-opening.z-offset,sill,0)
  room.add(group)
  const k=workshop(mats,'《启示录》 · 底排')
  for(let j=2;j<10;j++){
    const x=middle(j),l=x-leafWidth*.5,r=x+leafWidth*.5
    k.grid('apocalypse',1,1,(u,v)=>{
      const s=l+leafWidth*u,h=panelH*v
      return [0,h,s,...uv(s,h)]
    })
    for(const u of [l,r]){
      k.box('iron',-.007,0,u,.045,panelH,.018,dark)
      k.rib('iron',[[-.028,.02,u],[-.028,panelH-.011,u]],.0066,steel,6)
    }
    for(const h of [.001,panelH-.015])k.box('iron',-.008,h,x,.043,.016,leafWidth+.011,steel)
    k.rib('iron',[[0,.017,l],[0,.017,r]],.018,steel,9)
  }
  k.finish(group)
  let open=false,t0=0,start=0,last=0
  return {
    get open(){return open},
    set(next,animate=false){
      open=!!next
      start=group.rotation.z
      t0=last
      if(!animate||matchMedia('(prefers-reduced-motion:reduce)').matches){
        group.rotation.z=open?angle:0
        start=group.rotation.z
      }
    },
    update(t,night){
      last=t
      const f=T.MathUtils.clamp((t-t0)/.81,0,1)
      group.rotation.z=T.MathUtils.lerp(start,open?angle:0,f*f*(3-2*f))
      mats.lightV20.color.setScalar(1.21-1.164*night)
    }
  }
}
