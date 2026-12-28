// The two white interpretation boards appear at 33:17 / 33:38 and
// 35:28 / 35:38 of the Virtual Tours TV walk. Only the headings are
// legible. Keep them separate from the inscriptions on the two works.
import {frame,rectangle,stone} from './frame.js'
import {statue} from './apostle.js'

const boards=[
  [frame(113.378,27.995,-1.5982),.482,1.91,1300,180],
  [frame(136.535,16.096,statue.angle),.461,1.827,1485,175]
]
export function noticeBlocks(x,z){
  return boards.some(([b,w])=>Math.abs(b.x-x)<.91&&Math.abs(b.z-z)<.91&&rectangle(b,x,z,w*.5,.103,.319))
}
export function notices(k){
  for(const [b,w,h,x,W] of boards){
    const {block,p}=stone(k,b),r=w*.5
    block(-r,r,.004,h,-.019,.019,0xe9eef7)
    for(const s of [-1,1]){
      const a=s*(r-.045)
      block(a-.022,a+.022,.002,.018,-.135,.107,0xc9d1d8)
      k.grid('dusk',1,1,(u,v)=>p(a+(u-.5)*.02,.012+.152*v,.106-.087*v),0xc9d1d8)
    }
    k.grid('solariCut',1,1,(u,v)=>[...p((u-.5)*w,h-(1-v)*150*w/W,.0195),
      (x+.5+u*(W-1))/1664,1-(720.5-149*v)/1280,1.22],0xe9eeff)
  }
}
