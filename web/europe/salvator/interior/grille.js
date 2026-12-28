import {A,E,pi,tau,sides,line,mix} from './kit.js'

// Rectified size on Petr Neubert's 2015 photograph at width 1250.
// The reflection in the centre belongs to the temporary Lenten artwork.
// Only the permanent structure, on the line of the west piers, is used.
const half=4.757
const scale=half/(625-46)
const dim=x=>Math.abs(x-625)*scale,level=y=>(580-y)*scale
const leaf=dim(446),post=dim(317),black=0x2d3435,iron=0x314143,rust=0x52453a
const sill=level(419),middle=level(259),top=level(205)

// Hammered flat bars are swept in the plane of the gate. The rail,
// stanchions and larger scrolls have a full return visible through it.
function smith(k,f){
  const flat=(points,r,d=0,c=iron)=>{
    k.sheet(points.length-1,1,(u,v)=>{
      const i=Math.round(u*(points.length-1))
      const [x,y]=points[i],a=points[Math.max(i-1,0)],b=points[Math.min(i+1,points.length-1)]
      const dx=b[0]-a[0],dy=b[1]-a[1],s=(2*v-1)*r/(Math.hypot(dx,dy)||1)
      return [...f.pt(x-dy*s,y+dx*s,d),u,v,.71+.51*v]
    },c)
  }
  function spiral(x,y,rx,ry,start=0,d=.016,round=false){
    const q=line(round?21:15,t=>{
      const a=start+t*tau*1.209
      const r=(1-.89*t)
      return [x+rx*r*Math.cos(a),y+ry*r*Math.sin(a)]
    })
    if(round)k.rib(q.map(([i,j])=>f.pt(i,j,d)),.0124,iron,4)
    else flat(q,.0097,d)
  }
  function stem(u,y,h,w=.023){
    f.wall(u,y,0,w,h,.039,iron)
    for(const v of [.196,.821]){
      f.wall(u,y+h*v,.003,w*1.6,.036,.061,rust)
    }
  }
  function tracery(u,y,h,w,s){
    flat(line(19,t=>[u+s*w*.41*Math.sin(t*tau),y+h*t]),.01,.018)
    spiral(u+w*s*.106,y+h*.293,w*s*.318,h*.218,1.41,.019)
    spiral(u-w*s*.106,y+h*.709,-w*s*.318,-h*.218,1.41,.021)
  }
  return {flat,spiral,stem,tracery}
}

function border(k,f,s){
  const {flat,spiral,stem,tracery}=smith(k,f)
  const n=14,span=half-post,w=span/n
  for(const y of [.056,sill,middle,top])f.wall(s*(half+post)/2,y-.023,0,span,.048,.064,black)
  for(let j=0;j<n;j++){
    const x=s*(post+(j+.54)*w)
    stem(x,.061,middle-.044,.018)
    for(const t of sides){
      flat(line(8,q=>[x+t*w*.48*Math.sin(pi*q),level(394)+q*.589]),.008,.014)
      flat(line(8,q=>[x+t*w*.431*Math.sin(pi*q),level(389)+q*.239]),.007,.014)
      flat(line(8,q=>[x+t*w*.431*Math.sin(pi*q),level(347)+q*.247]),.007,.014)
    }
  }
  const cross=dim(163)
  f.wall(s*cross,top+.29,.006,.027,.354,.034,black)
  f.wall(s*cross,top+.457,.006,.313,.026,.034,black)
  for(let j=0;j<4;j++){
    const width=span*.25,x=post+(j+.5)*width
    tracery(s*x,middle+.023,top-middle-.044,width,s)
    spiral(s*x,top+.151,width*.44,.161,1.48,.017,true)
  }
  for(const t of sides){
    flat(line(15,r=>[s*(cross+t*.352*r),top+.367*(1-r*r)]),.012,.023)
    spiral(s*(cross+t*.138),top+.097,s*t*.137,.091,pi,.016)
  }
}

function crown(k,f){
  const {flat,spiral,stem,tracery}=smith(k,f)
  f.wall(0,top,.033,.029,1.118,.061,black)
  f.wall(0,1+top,.06,.693,.022,.031,black)
  f.wall(0,top+.398,.037,.079,.261,.116,black)
  for(const s of sides){
    f.curve(17,t=>[s*(.31+.328*t),top+.941+.129*Math.sin(t*pi),.024],.013,iron,4)
    f.curve(12,t=>[s*(.151+.117*Math.cos(t*pi)),top+.069+.519*t,.046],.015,iron,4)
    spiral(.198*s,top+.221,.199*s,.189,0,.027,true)
    for(const a of [0,leaf,post]){
      f.curve(12,t=>[s*(a+.091*Math.sin(t*pi)),top+.417*t,.041],.012,iron,4)
    }
    for(const [x,y]of [[post,level(63)],[leaf,level(7)]]){
      const px=s*x
      stem(px,.031,y-.031,.057)
      f.wall(px,top-.024,.013,.127,.064,.121,iron)
      for(const dir of sides){
        f.curve(10,q=>[px+dir*.068*Math.sin(q*pi),y-.433+.42*q,.026],.013,iron,4)
      }
      const [a,,b]=f.pt(px,0,0)
      k.lathe(a,b,[[y-.289,.039],[y-.146,.066],[y-.09,.031],[y,.003]],iron,6)
    }
    const m=post*.5*s
    f.wall(m,middle-.039,0,post,.074,.084,iron)
    f.wall(m,top-.038,0,post,.091,.117,iron)
    for(let j=0;j<5;j++)tracery(s*post*(j+.5)/5,middle+.021,
      top-middle-.042,post/5,s)
    for(const [start,end,peak]of [[0,leaf,.845],[leaf,post,1.071]]){
      const w=end-start
      flat(line(23,t=>[s*(start+t*w),top+.271+(peak-.271)*Math.sin(pi*t)]),.015,.024)
      for(const t of sides){
        const x=s*(start+(.5+.231*t)*w)
        spiral(x,top+.27,s*t*w*.226,.242,0,.021,true)
        spiral(x,top+.636,s*t*w*.213,-.298,0,.031,true)
        spiral(x,top+.819,-s*t*w*.173,.209,0,.044)
        f.curve(9,c=>[x+t*.065*Math.sin(pi*c),top+.152*c,.024],.013,iron,4)
      }
    }
    f.curve(17,u=>[s*(leaf+(post-leaf)*u),top+.286+.757*Math.sin(pi*u),-.022],.011,black,4)
    // Paired heads and feathered wings beneath the gilded emblem.
    f.curve(8,t=>[s*(.021+.079*t+.076*Math.sin(pi*t)),top+.649+.196*t,.082],.025,black,5)
    for(let j=0;j<6;j++){
      flat([[0,top+.593],[s*.13,top+.618],[s*(.274+.016*j),top+.573+.053*j]],.018,.08,black)
    }
    const gilt=0xcfb068
    f.curve(9,t=>[s*(.03+.308*t),top+1.17+.201*t**2,.096],.029,gilt,5)
    f.curve(9,t=>[s*(.034+.319*t),top+1.211-.083*t+.095*Math.cos(pi*t),.096],.024,gilt,5)
    f.curve(5,t=>[s*(.295-.039*t),top+1.052+.303*t,.093],.037,gilt,5)
  }
  f.wall(0,top+1.028,.093,.033,.433,.051,0xc5a066)
  f.wall(0,top+1.321,.098,.207,.038,.047,0xc5a066)
}

function panel(k,f,width){
  const {flat,spiral,stem}=smith(k,f)
  for(const y of [.072,sill,middle])f.wall(0,y-.029,0,width,.062,.063,iron)
  for(const t of sides)f.wall(t*(width/2-.025),.044,0,.045,middle,.076,iron)
  for(let m=-4;m<=4;m++){
    const x=m*width/10
    stem(x,.059,sill-.059,.019)
    for(const t of sides){
      flat(line(14,u=>[x+t*width*.05*Math.sin(u*2*pi),.091+(sill-.117)*u]),.008,.016)
    }
  }
  for(const s of sides){
    flat([[-width*.46,s>0?sill+.029:middle-.023],[width*.46,s>0?middle-.023:sill+.029]],.016,.022)
    for(const t of sides){
      const x=s*width*.245,y=(sill+middle)*.5+t*.289
      spiral(x,y,s*.258*width,t*.315,0,.019,true)
      spiral(x,y,-s*.231*width,-t*.321,0,.021)
      flat(line(25,u=>[x+width*.164*Math.cos(tau*u),y+.233*Math.sin(tau*u)]),.011,.03)
      flat(line(25,u=>[x+width*.177*Math.cos(tau*u),y+.071*Math.sin(tau*u)]),.009,.032)
      flat(line(25,u=>[x+width*.056*Math.cos(tau*u),y+.269*Math.sin(tau*u)]),.009,.033)
    }
  }
}

export function grille(k){
  const x=A[0]
  const f=k.frame(x,0,-E)
  crown(k,f)
  for(const s of sides){
    border(k,f,s)
    panel(k,k.frame(x,s*(leaf+post)/2,-E),post-leaf)
    // An open passage along the central carpet line.
    panel(k,k.frame(x-leaf*.5,s*leaf,s===1?pi:0),leaf)
  }
}
export function atGrille(x,a){
  return Math.abs(x-A[0])<.262&&a>leaf-.204&&a<half+.122||
    x>A[0]-leaf-.223&&x<A[0]+.211&&Math.abs(a-leaf)<.221
}
