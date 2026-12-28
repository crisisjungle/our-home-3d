import {P,A,M,pi,tau,E,sides,line,mix,clamp,colour as C} from './kit.js'
import {opening,balustrade,window} from './bays.js'
import {lantern} from './lantern.js'

function bay(k,j,x0,x1,r,cap,rise,choir=false){
  const tag=choir?1:Math.max(0,j-1)
  const p=(u,v)=>{
    const a=(v-.5)*pi,t=Math.sin(a)
    const h=rise*Math.cos(a)
    const side=(choir?2.119:3.022)*Math.sin(pi*u)
    const y=cap+Math.max(h,side+.153*Math.cos(a))
    // Stop at the two faces of each massive crossing arch. Keep the
    // centres of the photographed panels on their registration axes.
    const trim=j===3?-1.101*clamp((u-.5)*2):j===5?1.101*clamp((.5-u)*2):0
    return [mix(x0,x1,u)+trim,y,r*t]
  }
  // The repeated 2017 vertical photograph shows three distinct ceiling
  // panels. Keep the foreshortening of the lunette tips out of the centre.
  k.patch('ceiling',22,32,(u,v)=>{
    const [x,y,z]=p(u,v)
    const footprint=(P.vault-1.694)/(y-1.694)
    const t=.5+(u-.5)*Math.min(1.066,footprint)
    return [x,y,z,(tag+.02+.96*t)/3,.5+.451*z/r*footprint]
  })
  const x=(x0+x1)/2
  const crown=cap+rise
  k.lathe(x,0,[[crown-.239,0],[crown-.201,.134],[crown-.137,.166],
    [crown-.095,.143],[crown-.052,.269],[crown,.267]],C.gilt,10)
  k.lathe(x,0,[[crown-.195,.159],[crown-.153,.183],[crown-.11,.168]],C.bronze,10)
  for(let n=0;n<8;n++){
    const a=tau*n/8
    k.sheet(6,4,(u,v)=>{
      const t=a+.366*(2*v-1)*Math.sin(pi*u)
      const d=.129+.192*u+(n%4===0?.078:0)*u
      return [x+d*Math.cos(t),crown-.047-.099*Math.sin(pi*u)*Math.sin(pi*v),
        d*Math.sin(t),u,v,.687+.53*Math.sin(pi*v)]
    },C.gilt)
  }
  for(const s of sides){
    for(const sign of sides){
      k.rib(line(18,t=>{
        const u=sign===1?.16+.306*t:.84-.306*t
        return p(u,s===1?.973-.312*t:.027+.312*t)
      }),.032,C.ivory,5)
    }
  }
  // Transverse ribs follow the elliptical barrel in absolute space.
  if(j===3)return
  const rib=(t,off=0)=>[x1,cap+(rise+off)*Math.sin(t*pi),r*Math.cos(t*pi)]
  k.sheet(2,40,(u,v)=>{
    const [x,y,z]=rib(v,-.048)
    return [x+(u-.5)*.533,y,z,u,v]
  },C.ivory)
  for(const s of sides){
    k.rib(line(36,t=>{const [x,y,z]=rib(t,-.098);return [x+.266*s,y,z]}),.053,C.cream,5)
  }
}

function transverse(k,s){
  const r=P.cross
  const mid=(P.outer+P.pier)/2
  const outer=k.frame(M,s*P.outer,s<0?0:pi)
  outer.wall(0,0,-.153,A[5]-A[4]+.152,18.828,.306,C.lime)
  outer.wall(0,0,.033,11.649,.389,.099,C.cream)
  for(const t of sides){
    const f=k.frame(M+t*2.653,s*P.outer,s<0?0:pi)
    window(k,f,4.558,2.763,3.216)
    window(k,f,10.569,2.73,4.116,true)
  }
  for(const x of A.slice(4,6)){
    const f=k.frame(x,mid*s)
    opening(k,f,(P.outer-P.pier)/2-.378,P.impost+.084,2.283,P.gallery,-.262,.262)
    // Carry the reveal to the return of the transverse vault on both sides.
    opening(k,f,(P.outer-P.pier)/2-.366,P.capital,3.228,17.392,-1.11,1.11)
  }
  const spring=(u,v)=>{
    const a=pi*(u-.5)
    return [M+r*Math.sin(a),P.capital+5.293*Math.cos(a),s*mix(P.pier-.158,P.outer,v)]
  }
  k.sheet(32,8,(u,v)=>spring(u,v),C.ivory)
  for(const t of [.07,.927])k.rib(line(28,v=>spring(v,t)),.153,C.ivory)
  k.patch('rose',20,17,(u,v)=>{
    const a=Math.sqrt(1-(v-.5)**2*3.974)*(.537+.463*v)
    const t=.5+(u-.5)*a
    const [x,y,z]=spring(.5+(t-.5)*.286,.132+.759*v)
    return [x,y-.049,z,t,v]
  })
  for(const sign of sides){
    k.rib(line(23,t=>{
      const a=Math.sin(pi*t)
      const [x,y,z]=spring(.5+sign*.144*a*(.74+.236*Math.cos(pi*t)),.516+.391*Math.cos(pi*t))
      return [x,y-.043,z]
    }),.04,C.ivory)
  }
  for(const t of sides){
    const x=M+5.106*t
    k.box(x,P.gallery-.026,s*(P.outer-.374),1.089,9.519,.928,C.lime)
  }
  // Upper organ gallery at the end of each arm has a projecting arc.
  const curve=(u,y)=>[M+(u*2-1)*r,y,s*(9.295-2.574*Math.sin(pi*u))]
  k.sheet(34,2,(u,v)=>{
    const [x,y,z]=curve(u,P.gallery-.251)
    return [x,y,mix(z,s*P.outer,v)]
  },C.ivory)
  k.sheet(34,1,(u,v)=>curve(u,P.gallery-.251+.269*v),C.lime)
  for(const [h,w] of [[P.gallery-.259,.073],[P.gallery-.173,.086],[P.gallery-.037,.097]]){
    k.rib(line(34,t=>curve(t,h)),w,C.ivory)
  }
  balustrade(k,curve,11.188,27)
  if(s<0){
    // Surviving fictive hanging, above the north transept altar.
    // Project only the painted shape, leaving the adjacent plaster clear.
    const rows=[[644,414,423],[662,411,425],[681,398,438],
      [704,363,481],[730,354,486],[739,369,474],[757,354,484],[805,352,488],[862,353,488]]
    for(let j=0;j<rows.length-1;j++){
      const [y0,l0,r0]=rows[j],[y1,l1,r1]=rows[j+1]
      k.patch('curtain',3,1,(u,v)=>{
        const x=mix(mix(l1,l0,v),mix(r1,r0,v),u),y=mix(y1,y0,v)
        return [...outer.pt((x-419)*.01947,4.059+(862-y)*.01755,.061),(x-349)/141,(862-y)/218]
      })
    }
  }
}

// Trace the pink tablet before projecting it. Its two upper corners,
// the curled side returns and the angel below it occupy different widths.
function pendentive(k,s,t){
  const w=1.991
  const col=M-A[4]-1.106,row=P.pier-1.106
  const surface=(u,v)=>{
    const f=v**1.683
    const e=mix(col,w,f),g=mix(row,w,f)
    const bulge=.808*f*Math.sin(pi*u)*(1-v**7)
    const a=mix(col,e,u)+bulge,b=mix(g,row,u)+bulge
    // The four curved panels have an inset shield in in25L and an
    // angel standing on a pedestal at the lowest point.
    const range=.196+.409*v+.321*v**6
    const z=.5+(u-.5)*range,y=.027+.946*v
    const inside=((z-.5)/.169)**2+((y-.771)/.113)**2
    const figure=((z-.5)/.112)**2+((y-.422)/.227)**2
    const offset=.073*Math.exp(-21*(inside-1)**2)+.176*Math.max(0,1-figure)**2
    return [M+s*(a-offset),mix(P.capital+.045,17.793,v),t*(b-offset),z,y]
  }
  k.patch('angel',40,44,surface)
  for(const edge of [0,1]){
    k.rib(line(34,v=>surface(edge,v).slice(0,3)),.041,C.ivory)
  }
}

function crossing(k){
  const half=P.cross,level=P.capital
  for(const s of sides){
    const xf=k.frame(s<0?A[4]:A[5],0,s<0?-E:E)
    const zf=k.frame(M,s*P.pier,s<0?pi:0)
    for(const f of [xf,zf]){
      // On the nave side the rim that obscures the window is the *back*
      // of the arch. From the same stations the choir presents its front.
      // Keep both surveyed pier centres, the impost and the arch depth.
      const west=f===xf&&s<0
      const crown=f===zf?P.apex:west?17.39:16.56
      const span=crown-level
      const section=(q,d=0)=>{
        const u=-Math.cos(pi*q)
        const v=west?Math.max(0,1-Math.abs(u)**2.07)**(1/2.07):Math.sin(pi*q)
        return [(half+d)*u,level+(span+d)*v]
      }
      opening(k,f,half,level,span,18.676,-1.106,1.106,false,true,section)
      if(f===xf&&s>0){
        // Return to the shallower choir vault at the rear face. Without
        // this short shoulder the two profiles leave a crescent of sky.
        k.sheet(32,3,(u,v)=>f.pt(-half*Math.cos(pi*u),
          level+(mix(P.apex,crown+.034,v)-level)*Math.sin(pi*u),-1.101),C.cream)
      }
      // The floral band and edge mouldings follow both intrados in the
      // 2010 image of the western arch. Match the band on the returns.
      const soffit=(u,d,raise)=>[...section(u,-raise),d]
      for(let j=0;j<8;j++){
        k.patch('leaves',8,3,(u,v)=>[
          ...f.pt(...soffit((j+u)/8,.728*(v-.5),.024+.029*Math.sin(pi*v))),
          j%2?1-u:u,v])
      }
      for(const sign of sides)for(const [d,r]of [[.391,.052],[.516,.029],[.948,.062]]){
        f.curve(48,t=>soffit(t,sign*d,.027),r,C.ivory)
      }
      for(const d of [-1.108,1.108]){
        for(const off of [.133,.274,.516]){
          f.curve(40,t=>[...section(t,off),d],.062,C.ivory)
        }
        // Only the face towards the lantern carries the large shield.
        // None is visible over the western nave entrance on either view.
        if(d*(f===xf?1:-1)<0)continue
        const h=Math.min(1.83,18.328-crown)
        k.patch('arms',24,24,(u,v)=>{
          const a=Math.sin(Math.acos(.992*(2*v-1)))**.81
          const t=.5+(u-.5)*a
          return [...f.pt((t-.5)*Math.min(1.692,h*1.6),crown+(west?.218:-.014)+h*v,
            d+Math.sign(d)*(.157+.171*Math.sin(pi*u))),t,v]
        })
      }
    }
    for(const t of sides)pendentive(k,s,t)
    transverse(k,s)
  }
  lantern(k)
}

export function vaults(k){
  for(let i=-1;i<4;i++)bay(k,i,i<0?0:A[i],A[i+1],P.nave,P.capital,P.vault-P.capital)
  for(let i=5;i<8;i++)bay(k,i,A[i],A[i+1],P.cross,P.capital,P.apex-P.capital,true)
  bay(k,8,A[8],60.533,P.cross,P.capital,P.apex-P.capital,true)
  crossing(k)
}
