// Dimensions in metres. Survey references are in vitus_west_match.py.
// The organ stands on the east edge of the west gallery. The rose is
// nearly in the plane of the doors, behind a second parapet.
import {frame,TAU,mix} from './mesh.js'
import {half,westRose} from './plan.js'
import {archivolt,balustrade,cornice,opening} from './stone.js'
import {quadripartite,rectPlan} from './vaults.js'
import {grenzing} from './grenzing.js'

const stone=[4.04,6.74]
const across=(x,w=half)=>frame([x,w],[x,-w])
const line=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n))

function doors(b){
  const f=across(0,14.61)
  b.panel('ashlar',f,0,f.w,0,10.32,0,.79,stone,19,10)
  for(const [s,m,h] of [[0,2.44,5.57],[-10.76,1.45,5.15],[10.76,1.45,5.15]]){
    const c=f.w/2+s
    for(const k of [-1,1]){
      const a=k<0?c-m:c+.155,d=k<0?c-.155:c+m
      b.prism('shadow',f,a,d,0,h,.02,.14,.64)
      b.panel('oakDark',f,a+.045,d-.045,.02,h-.096,.142,.27)
      b.rail('shaft',line(15,t=>f(mix(a,d,t),h+.143*Math.sin(t*Math.PI),.137)),.052,6,.73)
      b.prism('iron',f,a,d,h-.076,h+.024,.12,.20,.8)
      for(const u of [a+.06,d-.06])b.line('iron',f(u,.01,.167),f(u,h,.167),.043,5,.83)
    }
  }
  for(const sign of [-1,1]){
    const c=f.w*.5+sign*4.36
    b.prism('oakDark',f,c-.48,c+.48,2.31,4.34,.014,.098,.77)
    for(const h of [2.35,4.31])b.line('brass',f(c-.46,h,.11),f(c+.46,h,.11),.017,5)
    const z=sign*3.26
    b.post('iron',2.24,z,.012,5.38,9.72,6)
    b.post('iron',2.24,z,.094,4.63,5.78,8,.76)
    for(const y of [4.69,5.01,5.33])b.post('brass',2.24,z,.096,y,y+.042,8)
    b.post('candle',2.24,z,.057,4.60,4.66,8)
    const side=frame([0,sign*half],[7.96,sign*half])
    b.prism('block',side,0,side.w,0,33.43,-.63,.63,.94,stone)
    b.prism('block',frame([0,sign*14.62],[7.9,sign*14.62]),0,7.89,0,14.3,-.3,.3,.91,stone)
    quadripartite(b,rectPlan(0,sign*6.98,7.84,sign*14.62),7.2,11.3,11.9)
  }
  quadripartite(b,rectPlan(0,-6.54,6.82,6.54),5.01,9.36,9.72,{n:16,r:.081})
}

function trefoil(b,f,u,h,d,r){
  for(let i=0;i<3;i++){
    const a=Math.PI/2+TAU*i/3
    const arc=line(11,t=>{
      const th=a+(t-.5)*Math.PI*1.39
      return f(u+r*(Math.cos(a)*.53+Math.cos(th)*.47),h+r*(Math.sin(a)*.53+Math.sin(th)*.47),d)
    })
    b.rail('trim',arc,.033,5,.97)
  }
}

function balcony(b){
  const f=across(7.17),c=half
  // Recessed intrados and a splayed front edge. Concentric rolls meet a
  // pointed crown. Only the two outer profiles carry the small crockets.
  const span=5.79,rise=7.54,spring=.56
  opening(b,f,{r:span,spring,apex:8.10,top:9.92,n:44,face:.26,back:-.68,steps:0,shade:1.04})
  for(const [dr,d,r] of [[0,-.63,.082],[0,-.15,.095],[.078,.055,.052],[.21,.115,.115],
    [.35,.202,.058],[.46,.26,.086],[.625,.33,.069],[.78,.38,.064]]){
    archivolt(b,f,span+dr,0,spring,8.10+dr,d,r,'rib',44,.94)
  }
  // Solid deck and thin projecting cornice above the fan tracery.
  b.prism('block',f,0,f.w,9.87,10.03,-7.23,.26,.94,stone)
  cornice(b,f,9.91,.50,.23)
  const radius=(span*span+rise*rise)/(2*span)
  function archY(u){return spring+Math.sqrt(Math.max(0,(radius+.775)**2-(Math.abs(u)+radius-span)**2))}
  for(let k=-10;k<=10;k++){
    const u=.603*k,a=c+u
    const foot=archY(u)
    b.line('trim',f(a,foot,.292),f(a,9.85,.292),.032,5)
    if(k<10){
      const g=f.sub(a,a+.603,.29)
      archivolt(b,g,.294,9.49,9.49,9.823,0,.027,'trim',10,.9)
    }
    if(Math.abs(k)>=7){
      const y=8.49-(Math.abs(k)%2)*.49
      const g=f.sub(a-.29,a+.29,.32)
      archivolt(b,g,.285,y-.39,y-.39,y,0,.036,'trim',12,.94)
      const [x,z]=f.plan(a,.35)
      b.lathe('trim',x,y,z,[[-.08,.08],[.035,.07],[.083,.122],[.146,.045],[.206,.093],[.35,0]],6)
    }
  }
  for(let s of [-1,1])for(let k=1;k<15;k++){
    const t=k*.089
    const u=s*((radius+.775)*Math.sin(t)-radius+span)
    if(Math.sign(u)!==s||Math.abs(u)>6.02)continue
    const [x,z]=f.plan(c+u,.359)
    b.lathe('trim',x,archY(u),z,[[0,.058],[.09,.063],[.14,.113],[.22,.031],[.27,0]],6,.97)
  }
  for(const y of [10.09,10.98]){
    b.prism('trim',f,.77,f.w-.77,y-.071,y+.07,.12,.519)
    b.line('rib',f(.77,y-.05,.519),f(f.w-.77,y-.05,.519),.053,6,.93)
  }
  for(let k=-5;k<=5;k++){
    const x=c+1.202*k
    b.ring('trim',f,x,10.49,.35,.401,.054,22,.97)
    trefoil(b,f,x,10.48,.37,.354)
    if(k<5)archivolt(b,f.sub(x,x+1.202,.41),.6,10.16,10.16,10.885,0,.044,'rib',16)
  }
  // The centred head is a relief mounted on the front of the stone bracket.
  b.prism('trim',f,c-.327,c+.327,9.71,11.25,.13,.63,.95)
  b.prism('trim',f,c-.423,c+.423,11.21,11.35,.105,.686)
  b.lathe('rib',7.74,8.87,0,[[0,.052],[.113,.19],[.25,.217],[.385,.124],
    [.56,.122],[.64,.269],[.75,.287],[.91,.371],[1,.316]],8)
  b.grid('loftBust',14,20,(u,v)=>{
    const a=2*u-1,t=2*v-1
    const head=Math.exp(-10*a*a-8*(t-.31)**2)
    const shoulders=Math.exp(-1.8*a*a-12*(t+.18)**2)
    return f(c+a*.338,9.906+v*1.09,.645+.216*head+.16*shoulders)
  },null,1.23)
}

function rose(b){
  const [x,y,,r]=westRose
  const f=across(x)
  opening(b,f,{r:r+.069,lo:18.62,base:10.03,spring:24.35,apex:31.69,
    n:40,face:.715,back:-.105,top:33.6,steps:3,roll:.109})
  b.panel('roseSpandrel',f,half-r,half+r,y-r,31.62,.003,.77,null,8,9)
  // Three small trefoils in the spandrel above eight large rosettes.
  for(const [rad,depth,thick] of [[r+.07,.22,.123],[r-.017,.122,.062],
    [1.928,.125,.074],[1.814,.083,.043]]){
    b.ring('shadow',f,half,y,depth,rad,thick,72,1.07)
  }
  for(let i=0;i<8;i++){
    const a=TAU*i/8,c=Math.cos(a),s=Math.sin(a)
    const u=half+3.502*c,h=y+3.502*s
    b.ring('shadow',f,u,h,.107,1.36,.073,32,1.24)
    b.ring('shadow',f,u,h,.079,1.245,.038,28,1.16)
    const aa=a+TAU/16
    const at=t=>f(half+t*Math.cos(aa),y+t*Math.sin(aa),.089)
    b.line('shadow',at(1.88),at(3.06),.047,6)
  }
  for(let s of [-1,1])b.ring('shadow',f,half+2.43*s,29.51,.104,.849,.069,24,1.03)
  // Upper gallery behind the organ. Its front is chamfered at both sides.
  b.prism('ashlar',f,0,f.w,10.02,15.03,.44,3.79,.84,stone)
  const front=across(3.91,5.20)
  for(const g of [front,frame([2.76,6.46],[3.91,5.20]),frame([3.91,-5.20],[2.76,-6.46])]){
    cornice(b,g,15.01,.14,0)
    balustrade(b,g,15.16,.041,true)
  }
  b.prism('shadow',f,half-.48,half+.48,15.17,17.83,.76,.823,.84)
  for(let k=-5;k<=5;k++){
    const u=half+k*.847
    const g=f.sub(u-.414,u+.414,.79)
    archivolt(b,g,.405,16.75,17.74,18.39,0,.053,'rib',16,.92)
  }
  for(let s of [-1,1]){
    // The return walls between the towers are blind lancets. The first
    // transparent clerestory bay begins at the next transverse rib.
    const g=frame([.89,s*6.489],[7.73,s*6.489])
    for(let j=0;j<6;j++){
      const a=.145+j*1.084,top=23.92+1.02*Math.sin((j+.5)*Math.PI/6)
      const t=g.sub(a,a+1.034,s*-.055)
      archivolt(b,t,.517,15.42,top-1.48,top,0,.071,'rib',16,.94)
      for(let sign of [-1,1])b.ring('rib',t,.517+sign*.216,top-.889,0,.234,.04,14,.9)
    }
    for(let k=-1;k<=1;k++){
      const h=k?25.34:26.17,u=3.37+k*1.969
      b.ring('rib',g,u,h,-s*.045,.918,.066,24,.97)
      trefoil(b,g,u,h,-s*.06,.81)
    }
    b.ring('rib',g,3.37,28.13,-s*.055,.897,.064,24,.92)
    trefoil(b,g,3.37,28.13,-s*.05,.812)
  }
  quadripartite(b,rectPlan(.072,-half,7.84,half),22.57,32.08,33.0,{n:22,r:.112})
  b.grid('lime',40,3,(u,v)=>{
    const q=Math.abs(u*2-1)
    const a=22.57+9.51*Math.sqrt(Math.max(0,1-q*q))
    const d=33-.43*q-2.34*q*q-.79*q**4-6.87*q**5
    return [7.84,mix(Math.min(a,d)-.06,Math.max(a,d)+.06,v),(u*2-1)*half]
  },(u,v)=>[u*4,v],.79)
}

export function west(b){
  doors(b)
  balcony(b)
  rose(b)
  grenzing(b)
}
