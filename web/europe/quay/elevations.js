// Generalát křižovníků. Pilaster rhythm, paired sash positions and
// window heights solved for the three square faces and the river side.
import {faces,workshopAt,uv,pair,radius,b0,t0,b1,t1,b2,t2,belt,sole,roof} from './form.js'

const floors=[[6.58,8.815],[b0,t0],[b1,t1],[b2,t2]]
const trim=[[0,.009,.82],[.066,.062,.86],[.096,.071],[.131,.102,.91],[.162,.103],[.174,.135],[.233,.135],[.262,-.016,1.05]]
const offset=(profile,y,scale=1)=>profile.map(([u,d,c])=>[y+u,d*scale,c])
export function opening(k,face,x,j,bay,side){
  const [b,t]=floors[j],h=t-b
  const {at,i}=face
  const {plate,block,run,rod}=workshopAt(k,at)
  const l=x-radius,r=x+radius
  const basement=j===0
  const d=basement?-.21:-.126
  const name=i===2&&bay===2&&j<3&&j>0?'curtain'+(2*j-2+side):'w'+(Math.max(j-1,0)*2+side)
  // The pictures include the black weather strip, sash bars, real glass,
  // curtains and the thin ventilation bars on the lower lights.
  plate(name,l,r,b,t,d,basement?.44:1,'glass')
  block(l-.06,l,b,t,d-.011,.014,'lime',.77)
  block(r,r+.06,b,t,d-.011,.014,'lime',.85)
  block(l,r,t,t+.055,d-.011,.014,'lime',.71)
  block(l,r,b-.054,b,d-.011,.009,'stone',.91)
  const middle=b+h*.666
  block(x-.034,x+.034,b,t,d,d+.033,'lime',1.11,'sash')
  block(l,r,middle-.024,middle+.02,d,d+.042,'lime',1.09,'sash')
  block(l,r,b+.012,b+.036,d,d+.021,'lime',1.05,'sash')
  if(basement){
    for(let a=0;a<7;a++){
      const u=x+.161*(a-3)
      rod([[u,b,-.075],[u,t,-.075]],.012)
    }
    rod([[l,b+h*.46,-.077],[r,b+h*.46,-.077]],.018)
  }
  for(const edge of [-1,1]){
    const u=x+radius*edge
    block(u-(edge<0?.093:0),u+(edge>0?.093:0),b,t+.105,-.016,.061,'lime',1.026)
  }
  const half=side===0?x+pair*.5:x-pair*.5
  const split=i===0
  const start=split?x:half
  if(side===0){
    const w=(split?.746:1.494)
    block(start-w,start+w,t,t+.114,-.009,.07,'lime',1.015)
    if(j>0){
      for(const sign of [-1,1]){
        const a=start+sign*(w-.022)
        block(a-.052,a+.052,t-.165,t+.12,.008,.063,'lime')
      }
      block(start-w-.044,start+w+.044,t+.107,t+.145,-.007,.086,'lime',1.12)
    }
    // Sill and folded zinc drip, the top row shares a continuous sill.
    if(j!==3){
      const a=start-w-.082,z=start+w+.082
      run(a,z,offset(trim,b-.248),.016,'lime',-.314,.314)
      block(a-.04,z+.04,b-.047,b-.006,.018,.206,'stone',.37)
    }
  }
  if(j===0)return
  // White wooden casement, located 10-13 cm inside the reveal.
  for(const u of [l+.029,r-.029])block(u-.014,u+.014,b,t,d,d+.014,'lime',1.15,'sash')
  if(i===3&&j===2&&((bay===1&&side===0)||(bay===2&&side===1))){
    // Two casements are open on the river photograph by Mister No.
    const hinge=l,outer=l+.695
    for(const [a,z]of [[b+.015,middle-.032]]){
      const frame=(u,y)=>[hinge+(outer-hinge)*u,y,d+.518*u]
      for(const u of [0,1])rod([frame(u,a),frame(u,z)],.018,0xece8df,'iron')
      for(const y of [a,z])rod([frame(.003,y),frame(.997,y)],.021,0xece8df,'iron')
      k.grid('glass',1,1,(u,v)=>[...at(...frame(u,a+(z-a)*v)),...uv(name,.486*u,.653*v,.86)],0xbacff5)
    }
  }
}
function pier(k,f,x,w){
  const {block,run}=workshopAt(k,f.at)
  const left=x-w/2,right=x+w/2
  block(left,right,sole,belt-.237,-.014,.079,'lime',.993)
  block(left,right,belt+.055,roof-.45,-.012,.048,'lime',.997)
  // The paired, banded order is interrupted above the former cornice,
  // where the 1846 addition continues with plain narrow pilasters.
  for(const s of [-1,1]){
    const a=x+s*(w*.333),l=a-w*.155,u=a+w*.155
    block(l,u,sole+.913,belt-.32,.067,.136,'lime',1.03)
    block(l,u,belt+.867,roof-.431,.036,.085,'lime',1.015)
    run(l-.016,u+.016,offset(trim,belt-.696,.54),.129,'lime',-.159,.159,1.045)
    block(l-.022,u+.022,belt-.491,belt-.347,.119,.205,'lime')
  }
  block(left-.013,right+.013,b0+.177,b0+.319,.054,.189,'lime')
  run(left,right,offset(trim,b0+.954,.67),.103,'lime',-.42,.42)
  block(left,right,b0+.283,b0+1.079,.053,.104)
  for(let h=12.946;h<18.97;h+=1.163){
    block(left,right,h,h+.551,.073,.17,'lime',1.01)
    block(left+.003,right-.003,h,h+.027,.162,.18,'lime',1.035)
  }
}
function wall(k,f){
  const {axes,i,at,l,r}=f
  const {plate,block,run,rod}=workshopAt(k,at)
  const panes=axes.flatMap((centre,bay)=>i===0?[[centre,bay,0]]:[[centre-.5*pair,bay,0],[centre+.5*pair,bay,1]])
  const cover=(x1,x2,a,b,key='lime',s=1)=>{
    if(x1<x2)plate(key,x1,x2,a,b,0,s)
  }
  const stoneHeight=(sole-6.12)/7
  function mason(base){
    for(let j=0;j<7;j++){
      const y=sole-(j+1)*stoneHeight,delta=j%2?.576:0
      for(let x=l-delta;x<r;x+=1.152){
        const a=Math.max(l,x),b=Math.min(r,x+1.152)
        if(b-a<.024)continue
        const bands=(lo,hi)=>{
          let t=a
          for(const [u]of panes){
            if(u+radius<lo||u-radius>hi)continue
            const end=Math.min(b,u-radius)
            if(end-t>.024)block(t+.008,end-.008,y+.009,Math.min(y+stoneHeight-.009,sole-.012),-.011,.035,'stone',1.037)
            t=Math.max(t,u+radius)
          }
          if(b-t>.026)block(t+.008,b-.008,y+.009,Math.min(y+stoneHeight-.009,sole-.012),-.012,.035,'stone',1.04)
        }
        if(!base&&y<8.817&&y+stoneHeight>6.582)bands(a,b)
        else block(a+.008,b-.008,y+.009,y+stoneHeight-.009,-.011,.034,'stone',1.025)
      }
    }
  }
  const base=i===0||i===1
  cover(l,r,-.06,6.12,'stone',.67)
  if(base)cover(l,r,6.12,sole,'stone',.845)
  for(let j=0;j<floors.length;j++){
    if(base&&j===0)continue
    const [b,t]=floors[j],key=j?'lime':'stone'
    let from=l
    cover(l,r,j===0?6.12:j===1?sole:floors[j-1][1],b,key)
    for(const [x,bay,side]of panes){
      cover(from,x-radius,b,t,key)
      from=x+radius
      opening(k,f,x,j,bay,side)
    }
    cover(from,r,b,t,key)
    if(j===0)cover(l,r,t,sole,key)
  }
  cover(l,r,t2,roof)
  mason(base)
  const land=l
  for(let n=0;n<=axes.length;n++){
    const edge=n===0||n===axes.length
    const a=n?axes[n-1]+(i===0?1.13:1.896):land
    const b=n===axes.length?r:axes[n]-(i===0?1.13:1.896)
    const w=edge?Math.min(b-a,2.08):Math.min(b-a,2.261)
    if(w>.39)pier(k,f,n===0?a+w*.5:n===axes.length?b-w*.5:.5*(a+b),w)
  }
  const before=i===1||i===2?1:-1,after=i===1||i===2?-1:1
  const cornice=(levels,n='lime',s=1)=>run(l,r,levels,0,n,before,after,s)
  cornice(offset(trim,sole-.243,.989))
  cornice([[sole-.048,.025],[sole-.034,.193],[sole,.193],[sole+.008,.004]],'stone',.506)
  cornice([[belt-.396,0],[belt-.369,.176],[belt-.335,.196],[belt-.294,.198],[belt-.162,.312,.76],
    [belt-.127,.315],[belt-.11,.361,.805],[belt-.065,.361],[belt-.05,.392],[belt,.395],
    [belt+.029,.012,1.075]])
  cornice([[belt-.028,.386],[belt-.017,.423],[belt+.021,.424],[belt+.065,0]],'stone',.37)
  cornice(offset(trim,b2-.175,.967))
  cornice([[b2-.03,.092],[b2,.167],[b2+.028,.176],[b2+.044,0]],'stone',.444)
  cornice([[roof-.472,-.015],[roof-.466,.129],[roof-.415,.148],[roof-.366,.158],[roof-.186,.318,.769],
    [roof-.115,.318],[roof-.096,.379],[roof-.068,.383],[roof,.422],[roof+.012,-.012]])
  rod([[l,roof+.012,.401],[r,roof+.012,.401]],.056)
  if(i===0)plate('tablet',1.937,2.735,10.61,11.505,.104,.889,'glass')
  if(i===2){
    for(const [x,base] of [[.278,6.1],[24.39,6.1]]){
      const s=x>20?-1:1
      rod([[x,base,.204],[x,10.95,.204],[x-s*.21,11.267,.198],[x-s*.21,19.348,.224],
        [x-s*.15,19.641,.475],[x-s*.21,20.26,.152],[x-s*.21,roof,.371]],.088,0x624d40)
    }
  }
}
export function elevations(k){
  for(const f of faces)wall(k,f)
}
