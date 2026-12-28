// One tree below S7 is visible from both garden stations. The citywide
// cloud has only nine points here and no trunk. Restore the crown from
// the local 2023 DSM cells, keeping their observed colour and height.
import {DoubleSide,MeshLambertMaterial} from 'three'
import {mix} from '../vitus/mesh.js'
import {frames} from './mask.js'
import garden from './garden.json'

const f=frames.H0
export const root=f.plan(...garden.stem)
const leaves=garden.leaves.map(([a,c,h,r,g,b])=>{
  const x=a*.05-52,d=c*.05+23
  return {point:f(x,h*.01,d),color:[r,g,b],phase:(a*83+c*27)%257}
})
const bark=[.069,.041,.027],fork=[.054,.037,.026]
const point=(a,b,t)=>a.map((x,j)=>mix(x,b[j],t))
export function tree(b,walk){
  const [x,z]=root,y=walk(x,z)
  const direction=[-.423,-.487]
  const trunk=(u,h)=>[x+direction[0]*u,y+h,z+direction[1]*u]
  const bole=[trunk(-.009,-.09),trunk(.03,.268),trunk(.108,1.002),trunk(.312,1.463),
    trunk(.761,2.463),trunk(1.016,3.796),trunk(1.48,5.794),trunk(1.618,8.536)]
  b.rail('work',bole,t=>.025+.179*(1-t),9,bark)
  // The first visible fork is about 1.45 m above the flags in G65.
  // Branching behind the crown is interpolated, not directly visible.
  const sectors=8
  for(let j=0;j<sectors;j++){
    const a=j*Math.PI*2/sectors
    const dx=Math.cos(a),dz=Math.sin(a)
    const distance=p=>(p[0]-x)*dx+(p[2]-z)*dz
    const edge=leaves.reduce((a,c)=>distance(c.point)>distance(a.point)?c:a)
    const p=bole[3+j%3],tip=edge.point
    const q=point(p,tip,.314),r=point(p,tip,.676)
    q[1]-=.117
    r[1]+=.143
    b.rail('work',[p,q,r,tip],t=>.113-.096*t,6,fork)
    for(const sign of [-1,1]){
      const d=[r[0]+dx*.27+dz*sign*.746,r[1]+.424,r[2]+dz*.37-dx*sign*.814]
      b.rail('work',[q,point(q,d,.63),d],t=>.06-.049*t,5,fork)
    }
  }
  for(const {point:[cx,cy,cz],color:[red,green,blue],phase}of leaves){
    const theta=phase*.377,r=.793+.093*Math.cos(phase)
    const pigment=[.029+red*.0016,.053+green*.0026,.021+blue*.0007]
    const low=Math.min(cy-.8,61.367+.334*Math.cos(phase)+.065*Math.hypot(cx-x,cz-z)
      +.423*Math.cos(.869*cx-.302*cz)+.278*Math.sin(.935*cz+.777*cx))
    const tiers=Math.min(4,Math.ceil((cy-low)/1.51)+1)
    for(let j=0;j<tiers;j++){
      const t=j/(tiers-1),scale=r*(1.131-t*.17)
      const tint=pigment.map(c=>c*(.68+.32*t))
      const a=theta+j*2.399
      const h=mix(low,cy-.17,t)
      const qx=cx+(x-cx)*(1-t)*.122,qz=cz+(z-cz)*(1-t)*.128
      for(let k=0;k<2;k++){
        const phi=a+k*1.523,dx=Math.cos(phi),dz=Math.sin(phi)
        const tilt=k===0?.338:1.172
        const p=(u,d)=>[qx+scale*(u*dx+d*dz*Math.cos(tilt)),h+d*scale*Math.sin(tilt),qz+scale*(u*dz-d*dx*Math.cos(tilt))]
        b.face('leaves',p(-1,1),p(1,1),p(1,-1),p(-1,-1),tint)
      }
    }
  }
}
export function crownMaterial(parent,state){
  const map=parent.getObjectByName('Praha · Canopy survey').material.uniforms.canopyImage.value
  const m=new MeshLambertMaterial({map,vertexColors:true,side:DoubleSide,alphaTest:.501})
  m.name='Pražský hrad · crown'
  m.customProgramCacheKey=()=> 'hill/crown/1'
  m.onBeforeCompile=shader=>{
    shader.uniforms.hillDusk=state.night
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float hillDusk;')
      .replace('#include <opaque_fragment>',[
        'outgoingLight=.801*outgoingLight+mix(.433,.042,hillDusk)*diffuseColor.rgb;',
        '#include <opaque_fragment>'].join('\n'))
  }
  return m
}
