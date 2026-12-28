// W14 and V46 look along the western nave. Snow on the latter exposes
// the horizontal webs, tapered octagons, double lancets and rows of
// projecting leaves that are mostly missing from the municipal mesh.
import {TAU,lerp} from './mesh.js'

const angles=Array.from({length:8},(_,i)=>TAU*(i+.5)/8)
function spire(b,cx,cz) {
  const stone='spire',base=135.35,apex=151.16
  const radius=y=>3.05-(y-base)*.168
  const levels=[base,137.42,139.48,141.54,143.58,145.6,147.61,149.58,apex]
  const ring=(a,y,d=0)=>[cx+(radius(y)+d)*Math.cos(a),y,cz+(radius(y)+d)*Math.sin(a)]
  const beam=(p,r,shade=1,sides=5)=>b.rail(stone,p,r,sides,shade)
  b.lathe(stone,cx,0,cz,[[134.78,3.24],[134.88,3.33],[134.99,3.18],[135.28,3.11],
    [135.36,3.28],[135.46,3.24],[135.52,2.96],[135.52,.01]],8,.80,TAU/16)
  for(const a of angles) {
    // Eight narrow external shafts are independent of the canopy.
    const x=cx+3.32*Math.cos(a),z=cz+3.32*Math.sin(a)
    b.lathe(stone,x,134.39,z,[[0,.234],[.145,.205],[1.125,.179],[1.208,.25],[1.36,.167],
      [2.49,.081],[2.55,.178],[2.63,.096],[2.82,.082],[2.89,.167],[2.97,.067],[3.18,.015]],6,.93)
    for(const h of [136.015,136.33,136.645]){
      b.lathe(stone,x,h,z,[[-.09,.117],[.016,.215],[.076,.13]],6,1.12)
    }
    const pts=levels.map(y=>ring(a,y))
    beam(pts,v=>.208-.082*v,.98,7)
    beam(levels.map(y=>ring(a,y,.14)),.072,1.36)
    for(let i=0;i<14;i++){
      const y=136.36+i*1.019
      beam([ring(a,y-.17,.1),ring(a,y,.22),ring(a,y+.064,.40),
            ring(a,y+.116,.465),ring(a,y+.183,.397)],.089,1.04,5)
      beam([ring(a,y+.049,.2),ring(a,y+.147,.298),ring(a,y+.19,.245)],.057,.84,4)
    }
    for(const y of levels.slice(1,-1)){
      beam([ring(a,y),ring(a+TAU/8,y)],.084,1.18)
    }
    // Each section lies on a different inclined plane. Proportions are
    // fitted to the exposed face of the north spire, not an axial billboard.
    for(let k=0;k<5;k++) {
      const lo=levels[k],hi=levels[k+1]
      const f=(u,v,d=0)=>{
        const y=lo+(hi-lo)*v
        return lerp(ring(a,y,d),ring(a+TAU/8,y,d),.5+.438*u)
      }
      const curve=(pts,r=.066,s=.94)=>beam(pts.map(([u,v,d])=>f(u,v,d)),r,s,4)
      curve([[0,0],[0,k<3?.25:.37]],.083)
      for(const side of [-1,1]){
        const s=x=>side*x
        const h=k<3?.352:.45
        curve([[0,h*.58],[s(.135),h*.85],[s(.47),h],[s(.76),h*.81],[s(.96),h*.52]],.079,1.16)
        curve([[s(.97),h*.57],[s(.87),.62],[s(.49),.857],[0,.99]],.082,.93)
        if(k<3)curve([[s(.14),.21],[s(.31),.17],[s(.49),.31],[s(.67),.18],[s(.80),.21]],.061,1.18)
      }
      if(k<4){
        const petals=k===1?4:3
        const boss=(u,v,r,shade)=>{
          const points=[]
          for(let j=0;j<=18;j++){
            const theta=TAU*j/18
            const rr=r*(1-.176*Math.sin(theta*petals))
            points.push(f(u+rr*Math.cos(theta),v+rr*Math.sin(theta)*(.52-.061*k),.01))
          }
          beam(points,.073,shade,4)
        }
        boss(0,k<2?.59:.624,k===0?.641:.636,1.12)
        for(let j=0;j<petals;j++){
          const t=TAU*(j+.75)/petals
          curve([[.22*Math.cos(t),.61+.126*Math.sin(t)],
            [.39*Math.cos(t+.28),.61+.152*Math.sin(t+.28)],
            [.58*Math.cos(t),.61+.219*Math.sin(t)]],.068,.86)
        }
      }
    }
  }
  b.lathe(stone,cx,0,cz,[[149.52,.403],[150.87,.342],[151.1,.54],[151.32,.614],[151.53,.37],
    [152.12,.256],[152.56,.283],[153.37,.20],[153.55,.23],[153.7,.07],[153.7,.0]],8,1.09,TAU/16)
  for(let k=0;k<4;k++){
    const a=k*TAU/4
    const top=(d,y)=>[cx+d*Math.cos(a),y,cz+d*Math.sin(a)]
    for(const [h,w]of [[152.41,.72],[153.10,.49]]){
      beam([top(.12,h-.24),top(.34*w,h-.06),top(w*.84,h),top(w,h+.18)],.121,1.04,6)
      beam([top(.4*w,h),top(.66*w,h+.145),top(.75*w,h+.06)],.091,.90,5)
    }
  }
  b.post('iron',cx,cz,.019,153.44,154.93,5)
}

function crest(b,x0,x1,y,z,count,across=false) {
  // W14 centre-to-centre stems about .83 m, V19 about .85 m.
  const iron='iron'
  const step=(x1-x0)/count
  const at=(x,w)=>across?[z-.012*(x-x0),y+w,x]:[x,y+w,z]
  b.line(iron,at(x0,0),at(x1,0),.052,6,1.23)
  for(let i=0;i<count;i++){
    const x=x0+step*(i+.5)
    const arc=(v,w)=>at(x+v*step,w)
    b.line(iron,arc(0,-.122),arc(0,.813),.029,4)
    for(const side of [-1,1]){
      b.rail(iron,[arc(0,.037),arc(.27*side,.095),arc(.46*side,.299),arc(.5*side,.499),
        arc(.342*side,.432),arc(.121*side,.491),arc(0,.64)],.025,4)
      b.rail(iron,[arc(.00,.688),arc(.127*side,.717),arc(.075*side,.785)],.033,4,1.35)
    }
  }
}

function eastCross(b) {
  // The two disconnected fragments in the scan are parts of a single
  // cross. V19 places the lower sphere at [695,482] in the source image.
  const x=95.46,z=.14
  b.lathe('iron',x,123.76,z,[[0,.24],[.53,.088],[1.4,.055],[1.6,.071],[3.46,.042],[3.57,.03]],8)
  b.line('iron',[x,127.25,z-.5],[x,127.25,z+.5],.045,6,1.22)
  for(const [h,r,d]of [[125.4,.251,0],[127.27,.09,-.5],[127.27,.09,.5],[127.89,.095,0]]){
    b.lathe('finial',x,h,z+d,[[-r,0],[-.64*r,.71*r],[-.12*r,1.06*r],[.17*r,r],[.68*r,.69*r],[r,.05*r]],12)
  }
  b.post('iron',x,z,.034,127.24,128.13,6)
  b.line('iron',[x+.19,127.25,z],[x-.19,127.25,z],.034,5)
}

export function openwork(b) {
  spire(b,-.17,10.72)
  spire(b,-.15,-10.94)
  crest(b,-2.67,49.49,123.917,-.058,63)
  crest(b,56.03,95.24,124.083,.11,46)
  crest(b,3.23,22.31,124.009,52.52,23,true)
  eastCross(b)
}
