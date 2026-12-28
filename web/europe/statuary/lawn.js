// Northern end of the square's garden. Horizontal points from the summer
// IPR orthophoto. The fence disappears below tree cover to the southeast.
// Rail height, finials and infill spacing follow Old Town Square (1) at 23 s.
import * as T from 'three'
import {workshop,tau} from '../inside/stone.js'

export const lawnEdge=[
  [609.27,-128.74],[609.5,-129.56],[610.11,-130.04],[611.17,-130.35],
  [629.03,-133.95],[633.77,-134.84],[635.51,-134.82],[636.46,-134.05],
  [638.13,-131.49],[645.87,-116.02],[637.16,-112.83],
  [619.3,-118.56],[610.63,-121.12],[609.95,-121.76],[609.59,-122.58]
]
// The obscured margin is only used as a grass mask. The visible runs
// stop at a tree on each side, not along an invented straight boundary.
const visible=[0,1,2,3,4,5,6,7,8,11,12,13,14]
function convexTest(x,z){
  let inside=false
  for(let i=0,j=lawnEdge.length-1;i<lawnEdge.length;j=i++){
    const [x0,z0]=lawnEdge[i],[x1,z1]=lawnEdge[j]
    if((z0>z)!==(z1>z)&&x<(x1-x0)*(z-z0)/(z1-z0)+x0)inside=!inside
  }
  return inside
}
export function gardenPlot(prague,parent){
  const group=new T.Group()
  const base={vertexColors:true,side:T.DoubleSide}
  const materials={rail:new T.MeshPhongMaterial({...base,specular:0x677268,shininess:35}),
    curb:new T.MeshLambertMaterial(base),cap:new T.MeshPhongMaterial({...base,specular:0x9fbbbf,shininess:84})}
  const k=workshop(materials,'布拉格 · 市政厅北花园')
  const iron=0x26312c
  const point=(x,z,offset=0)=>[x,prague.ground(x,z)+offset,z]
  for(const j of visible){
    const [x,z]=lawnEdge[j],[u,v]=lawnEdge[(j+1)%lawnEdge.length]
    const l=Math.hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l
    const place=(t,h,d=0)=>point(x+t*dx-dz*d,z+t*dz+dx*d,h)
    const bays=Math.max(1,Math.round(l/2.13)),run=l/bays
    for(let i=0;i<bays;i++){
      const a=run*i,b=a+run
      const column=(t,r,h)=>{
        const [X,y,Z]=place(t,0)
        k.lathe('rail',X,Z,[[y+.062,r],[y+h-.093,r],[y+h-.084,r*1.47],
          [y+h-.048,r*.79],[y+h-.033,r*1.39],[y+h,.002]],6,iron)
      }
      column(a,.031,.84)
      const n=Math.max(3,Math.round(run/.137))
      for(let q=1;q<n;q++)column(a+run*q/n,.012,.707)
      for(const h of [.165,.493,.57])k.rib('rail',[place(a,h),place(b,h)],.012,iron,5)
      const w=run/2,ang=Math.atan2(dz,dx)
      for(let q=0;q<2;q++){
        const [X,y,Z]=place(a+w*(q+.5),-.124)
        k.box('curb',X,y,Z,w-.006,.217,.212,0x746f66,ang)
      }
    }
  }
  // Circular flush grid, visible through the bars and on the 5 cm sheet.
  // Its purpose is not identified in the imagery.
  const centre=[618.04,-123.13],y=prague.ground(...centre)
  k.lathe('curb',...centre,[[y-.258,1.893],[y+.047,1.893],[y+.078,1.832],[y+.078,1.693],
    [y+.046,1.662],[y+.046,1.634]],56,0xaea594)
  k.grid('cap',64,1,(s,t)=>{
    const q=s*tau
    return [centre[0]+t*1.65*Math.sin(q),y+.043,centre[1]+t*1.65*Math.cos(q)]
  },0x48575a)
  for(let j=-2;j<=2;j++)for(const a of [.123,.123+Math.PI/2]){
    const t=j*.571,half=Math.sqrt(1.66**2-t*t)
    k.box('curb',centre[0]-t*Math.sin(a),y+.043,centre[1]+t*Math.cos(a),half*2,.022,.044,0x92978f,a)
  }
  k.finish(group)
  parent.add(group)
  return {
    blocks(x,z){return x>609&&x<647&&z> -136&&z< -112&&convexTest(x,z)},
    update(n,camera){
      const p=camera.position
      group.visible=Math.abs(p.x-625)<186&&Math.abs(p.z+124)<183
      materials.rail.emissive.setRGB(.009*n,.009*n,.006*n)
      materials.cap.emissive.setRGB(.011*n,.009*n,.005*n)
    }
  }
}
