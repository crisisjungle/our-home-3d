import {frame,TAU,mix} from './mesh.js'
import {half} from './plan.js'

const courses=[4.04,6.74]
const line=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

// A two-centred pointed arch. Interpolate angle, not height, at the
// springing to preserve the tangent where the roll meets the column.
function profile(radius,rise,t) {
  const r=(radius*radius+rise*rise)/(2*radius)
  const a=Math.atan2(rise,r-radius)
  const distance=Math.abs(t*2-1)
  const theta=a*(1-distance)
  return [(t<.5?-1:1)*(r*Math.cos(theta)-r+radius),r*Math.sin(theta)]
}
export function archivolt(b,f,r,lo,spring,top,offset=.03,trim=.08,mat='trim',steps=24,shade=1) {
  const c=f.w*.5
  const points=line(steps,t=>{
    const [x,y]=profile(r,top-spring,t)
    return f(c+x,spring+y,offset)
  })
  if(lo<spring){
    points.unshift(f(c-r,lo,offset))
    points.push(f(c+r,lo,offset))
  }
  b.rail(mat,points,trim,7,shade)
}

export function opening(b,f,settings={}) {
  const w=f.w,c=.5*w
  const {r=c-.52,lo=0,spring=9.35,apex=12.67,top=14.32,
    face=.30,back=-.30,key='ashlar',n=20,shade=.88,steps=2,base=lo,roll=.085}=settings
  const point=(u,v,d)=>{
    const [x,y]=profile(r,apex-spring,u)
    return f(c+x,mix(spring+y,top,v),d)
  }
  for(const d of [face,back]) {
    b.grid(key,n,2,(u,v)=>point(u,v,d),(u,v,p)=>{
      const [x]=profile(r,apex-spring,u)
      return [(c+x)/courses[0],p[1]/courses[1]]
    },shade)
  }
  b.grid('rib',n,2,(u,v)=>{
    const [x,y]=profile(r,apex-spring,u)
    return f(c+x,spring+y,mix(back,face,v))
  },(u,v)=>[u*2,v],.71)
  for(let s of [-1,1]){
    const a=s<0?0:c+r,d=s<0?c-r:w
    b.prism(key,f,a,d,base,top,back,face,shade,courses)
  }
  if(base<lo)b.prism(key,f,c-r,c+r,base,lo,back,face,shade,courses)
  for(let i=0;i<steps;i++){
    const dr=(i+.22)*roll*1.54
    const off=face+(i===1?-.03:.01)
    archivolt(b,f,r+dr,lo,spring,apex+dr,off,roll*(i%2?.49:1),i%2?'shaft':'trim',n)
  }
  if(steps>1){
    archivolt(b,f,r+.058,lo,spring,apex+.06,back,.082,'rib',n,.91)
    archivolt(b,f,r+.006,spring,spring,apex,(face+back)*.5,.077,'trim',n,.88)
  }
}

export function windowBay(b,f,name,options={}) {
  const {lo=2.96,spring=9.5,apex=12.17,r=f.w*.41,top=13.4,base=0,
    depth=.27,face=.21,leaves=0,metal=false,roll=.078,steps=2,threshold=.087}=options
  opening(b,f,{lo,spring,apex,r,base,top,face,back:-depth-.08,roll,steps,shade:.97})
  const c=f.w*.5,ratio=apex-spring
  b.grid(name,30,5,(u,v)=>{
    const [x,y]=profile(r+.02,ratio+.04,u)
    return f(c+x,mix(lo-.012,spring+y,v),-depth)
  },(u,v)=>{
    const [x,y]=profile(r,ratio,u)
    return [.5+x/(2*r),v*(spring+y-lo)/(apex-lo)]
  })
  b.prism('trim',f,c-r-.08,c+r+.08,lo-.12,lo,-depth-.05,face+.2,1)
  b.line('trim',f(c-r-.13,lo-.11,face+.19),f(c+r+.13,lo-.11,face+.19),threshold)
  // Slim mullions stand in front of the registered cames. Use the number
  // of lancets of the photographed window rather than one generic grille.
  for(let i=1;i<leaves;i++){
    const x=c-r+2*r*i/leaves
    const y=leaves===4&&i===2?spring+.55:spring
    const d=-depth+.066
    const a=f(x,lo,d),z=f(x,y,d)
    const thickness=leaves===6&&i%2===0?.075:.042
    b.line(metal?'iron':'rib',a,z,thickness,7,.84)
    if(!metal)b.line('trim',f(x,lo,d+.057),f(x,y,d+.057),thickness*.44,5,.95)
  }
}

export function cornice(b,f,y,project=.62,front=.23) {
  for(const [dh,radius,off] of [[-.08,.099,0],[.035,.07,.04],[.14,.042,.08]]) {
    b.line('trim',f(0,y+dh,project+off),f(f.w,y+dh,project+off),radius,6,.95)
  }
  b.prism('block',f,0,f.w,y-.12,y+.14,front-.23,project)
}

export function balustrade(b,f,y,off=.4,small=false) {
  const w=f.w
  const n=Math.max(2,Math.round(w/(small?.765:1.01)))
  const base=y+.12,top=y+(small?.86:1.15),r=w/n*.5
  b.prism('trim',f,0,w,y,y+.145,off-.17,off+.17)
  b.prism('trim',f,0,w,top-.08,top+.072,off-.17,off+.17)
  b.line('trim',f(0,top+.06,off+.12),f(w,top+.06,off+.12),.055,6)
  for(let i=0;i<=n;i++){
    const x=i*w/n
    b.line('rib',f(x,base,off),f(x,top,off),.070,6)
    if(i===n)break
    const m=x+r
    for(let s of [-1,1]){
      const pts=line(7,t=>f(m+s*r*(.13+.69*Math.sin(Math.PI*t)),mix(base,top,t),off))
      b.rail('trim',pts,.054,5,.86)
    }
    b.ring('trim',f,m,(base+top)*.5,off,r*.41,.034,9,.8)
  }
}

// The gallery is set back from the projecting arcade. The rail is a real
// perforated screen so the glazed sub-windows remain visible behind it.
export function clerestory(b,f,options={}) {
  const {pane='naveGlass',subpane=null,heraldry=null,centre=false,choir=false,dark=false}=options
  const w=f.w,r=w*.416
  const start=14.28
  cornice(b,f,start,.71,.3)
  balustrade(b,f,start+.10,.52)
  const nd=w<5?4:w>9?6:4
  const inner=f.sub(0,w,-.67)
  const back=f.sub(0,w,-1.12)
  b.prism('trim',f,0,w,start-.06,start+.08,-1.22,.41,.73)
  if(heraldry){
    const h=heraldry.startsWith('text')?1.97:1.13
    b.panel(heraldry,f,.4,w-.4,start-h-.17,start-.17,.317,.89)
  }
  b.panel(subpane||'galleryNorth',back,.16,w-.16,start+.1,18.77,0,subpane?1:.72)
  b.prism('block',inner,0,w,18.53,18.91,-.55,.87,.86)
  b.line('trim',inner(0,18.65,.88),inner(w,18.65,.88),.115,7)
  const openingWidth=(w-.60)/nd
  for(let i=0;i<nd;i++){
    const g=inner.sub(.30+i*openingWidth,.3+(i+1)*openingWidth)
    const h=17.44
    opening(b,g,{r:openingWidth*.44,lo:start+.08,spring:h,apex:18.29,top:18.57,
      face:.06,back:-.15,n:10,steps:1,roll:.053,shade:.77})
    if(choir||centre)b.ring('trim',g,g.w*.5,h+.19,.099,openingWidth*.22,.034,8,.84)
    const [x,z]=g.plan(.05,.13)
    b.post('trim',x,z,.107,start+.14,h,8)
    b.lathe('trim',x,h,z,[[-.13,.117],[-.028,.184],[.043,.176],[.089,.126]],8)
  }
  windowBay(b,f,pane,{lo:18.97,spring:25.48,apex:29.68,r,top:33.45,base:18.77,
    depth:dark?.88:.53,face:.18,leaves:nd,roll:.078})
  for(const s of [-1,1]) {
    const x=s<0?.35:w-.35
    b.line('trim',f(x,14.31,.396),f(x,22.65,.396),.128,8)
  }
}

export function clusteredPier(b,x,z,kind){
  const tower=kind==='tower',large=tower||kind==='cross',lateral=kind==='side'
  const radial=kind==='choir'
  const r=tower?1.38:large?1.06:lateral?.635:radial?.602:.77
  const cap=lateral?8.58:9.33,H=lateral?12.72:22.59
  const n=large?12:lateral?7:8
  const phase=Math.PI/8
  b.lathe('block',x,0,z,[[0,r*1.48],[.20,r*1.48],[.34,r*1.32],[.46,r*1.32],[.54,r*1.24],
    [1.34,r*1.23],[1.43,r*1.28],[1.54,r*1.27],[1.60,r*1.17],[1.71,r],[1.71,0]],8,.91,phase)
  b.lathe('shaft',x,0,z,[[1.59,r],[cap-.25,r],[cap-.18,r*1.08],[cap-.09,r*1.125],
    [cap,r*1.16],[cap+.07,r*1.11],[cap+.16,r*.92],[H,r*.855],[H,.01]],12,.96)
  for(let i=0;i<n;i++){
    const theta=TAU*i/n
    const s=Math.sin(theta),c=Math.cos(theta)
    const px=x+r*c*.946,pz=z+r*s*.946
    const rad=r*(i%2?.237:.342)
    const engaged=!lateral&&(Math.sign(z)*s<-.48||radial||large)
    const joints=[[1.52,rad*1.37],[1.61,rad*1.22],[1.67,rad],[cap-.28,rad],[cap-.2,rad*1.12],[cap-.18,rad*1.24],
      [cap-.115,rad*1.42],[cap,rad*1.48],[cap+.059,rad*1.46],[cap+.125,rad*1.18]]
    if(engaged)joints.push([cap+.2,rad],[H-.13,rad],[H,rad*1.22],[H+.13,rad*1.29],[H+.25,rad],[H+2.41,rad*.81],[H+5.45,rad*.1])
    else joints.push([cap+.16,rad],[cap+.18,0])
    b.lathe('column',px,0,pz,joints,8,(i%2?.93:1.03))
    if(!lateral){
      const h=cap-.112
      b.grid('capital',10,2,(u,v)=>{
        const t=theta+(u-.5)*Math.PI*1.2,r=rad*(1.47+.083*v)
        return [px+Math.cos(t)*r,cap-.266+.393*v,pz+Math.sin(t)*r]
      },null,1.14)
      for(let k=-1;k<=1;k++){
        const a=theta+k*.77
        const u=px+Math.cos(a)*rad*1.29,v=pz+Math.sin(a)*rad*1.29
        b.lathe('trim',u,h,v,[[-.136,0],[-.03,.077],[.086,.092],[.12,.059],[.149,0]],5,.9)
      }
    }
    if(!lateral&&i%2===0){
      b.lathe('block',px,0,pz,[[.35,rad*1.29],[.49,rad*1.24],[.54,rad],[1.4,rad],[1.5,rad*1.3],[1.57,rad*1.39]],6,.94)
    }
  }
  if(!lateral&&Math.abs(z)<=half+.25){
    for(const d of [-.27,0,.27]){
      b.post('trim',x+d,z-Math.sign(z)*r*1.061,d===0?.155:.095,cap+.077,H+2.38,8,.92)
    }
  }
}

export function arcade(b,f,options={}) {
  const {spring=9.3,apex=12.72,top=14.36,secondary=false}=options
  const r=options.r??(f.w*.5-(f.w<5?.45:.62))
  opening(b,f,{r,spring,apex,top,face:.298,back:-.30,steps:secondary?2:3,roll:secondary?.078:.108})
  if(!secondary){
    for(const sign of [-1,1]) {
      const x=f.w*.5+sign*(r+.24)
      b.line('trim',f(x,1.49,.339),f(x,spring,.339),.12)
    }
  }
}
