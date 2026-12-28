// Nave, lunettes and chancel of San Raffaele. +d goes from the west
// door to the high altar. All the measurements here are above the sill.
import {tone} from './stone.js'
import {bay,axis,start,end,rear,drum,cream,chalk,gild,ash,grey,white,coffer,
  surface,panel,side,disk,day,track} from './hall-stone.js'

const PI=Math.PI,R=3.207,light=1.463,plaster=0xf2e3c9
const wash=0xe5cf9f,sepia=0xac8a4e
const rect=(x,z,r,h)=>[[x,z],[r,z],[r,h],[x,h]]
// A strip in the tangent plane of the vault. At its sides the pale plaster
// shows through, so the frame remains legible at a grazing angle.
function strip(f,n,curve,a,b,col){
  let p=curve(0,a),q=curve(0,b)
  for(let i=1;i<=n;i++){
    const r=curve(i/n,a),s=curve(i/n,b)
    f.q([p,q,s,r],null,col)
    p=r;q=s
  }
}
// The glazing and cornice edge are separately observable in Dall'Orto
// 6450 and 6451. The bright glass sits just ahead of the wall datum.
// A deep reveal would hide the last two lunettes from the outer aisle.
function window(f){
  const r=1.018,post=.064,h=8.042,front=.032
  const arc=(i,a,y,z)=>[a*Math.cos(i*PI/24),y+a*Math.sin(i*PI/24),z]
  for(let j=0;j<24;j++){
    f.q([[0,h,front],arc(j,r,h,front),arc(j+1,r,h,front)],null,0xfff5d5,day)
    f.q([arc(j,r+.078,h,.068),arc(j+1,r+.078,h,.068),
      arc(j+1,light+.008,drum,-.005),arc(j,light+.008,drum,-.005)],null,plaster)
  }
  f.arch(0,h,r,r+.082,-.007,.074,ash,24)
  f.arch(0,h,r+.034,r+.069,.073,.097,chalk,24)
  for(const s of [-1,1]){
    const x=s*.361,top=h+Math.sqrt(r*r-x*x)
    f.block(x-post/2,x+post/2,drum,top,front+.003,.067,0x705b49)
    f.block(x-.025,x+.025,drum,top,.064,.081,0xa98d74)
    const a=r*s
    f.block(Math.min(a,s*light),Math.max(a,s*light),drum,h,-.006,.057,cream)
    f.block(a-.022,a+.022,drum,h,.039,.074,ash)
  }
  f.q([[-r,drum,front],[r,drum,front],[r,h,front],[-r,h,front]],null,0xfff5d5,day)
  f.block(-r,r,drum-.02,drum+.048,-.002,.082,ash)
  f.block(-light,light,drum-.09,drum+.021,-.282,.085,chalk)
}
function lunette(f,s,c){
  // Intersection of a small lateral barrel and the main cylinder. Both
  // grids sample the same ellipse, without a box above the spring line.
  const corn=bay/2
  const a=side(f,s,R,c,2).child(1,0,2,0)
  window(a)
  function cut(j){
    const b=j*PI/24,h=light*Math.sin(b)
    return [-light*Math.cos(b),Math.sqrt(R*R-h*h),h]
  }
  const boundary=[[-corn,R,0],...Array.from({length:25},(_,i)=>cut(i)),[corn,R,0]]
  function barrel([t,r,h],u,v=0){
    const a=Math.atan2(h,r),q=a+u*(PI/2-a)
    return [s*(R-v)*Math.cos(q),drum+(R-v)*Math.sin(q),-c-t]
  }
  for(let i=0;i+1<boundary.length;i++){
    const l=boundary[i],r=boundary[i+1],n=18
    if(i>0&&i<=24){
      const pt=([t,x,h])=>[s*x,drum+h,-c-t]
      const p=([t,x,h])=>[s*R,drum+h,-c-t]
      const q=[pt(l),p(l),p(r),pt(r)]
      f.q(i===1?q.slice(1):i===24?[q[0],q[1],q[2]]:q,null,plaster,0,undefined,i===1?[.9,1,1]:i===24?[1,1,.9]:[1,1.08,1.08,1])
    }
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n,scale=v=>.78+.246*Math.sin(PI*(v*.66+.055))
      f.q([barrel(l,a),barrel(r,a),barrel(r,b),barrel(l,b)],null,plaster,0,undefined,
        [scale(a),scale(a),scale(b),scale(b)])
    }
    if(i>0&&i<=24)for(const [u,v,col] of [[0,.021,wash],[.021,.027,sepia],[.036,.044,wash]]){
      f.q([barrel(l,u,.018),barrel(r,u,.018),barrel(r,v,.018),barrel(l,v,.018)],null,col)
    }
  }
  // The diagonal bands and oval reserves are painted on the curved shell.
  // Do not repeat the surviving entrance frescos in the lost compartments.
  function shell(h,t,v=.021){
    return [s*(R-v)*Math.sin(h),drum+(R-v)*Math.cos(h),-c-t]
  }
  const oval=(u,e)=>shell(.811+(.22+e/R)*Math.cos(u*2*PI),(.556+e)*Math.sin(u*2*PI),.024)
  for(const [a,b,col] of [[-.014,.004,sepia],[.004,.067,wash],[.112,.138,wash]])strip(f,44,oval,a,b,col)
  for(const sign of [-1,1]){
    const line=(u,v)=>shell(.023+u*1.51,sign*(.012+v+1.342*Math.pow(u,.85)+.196*Math.sin(u*PI)),.017)
    for(const [a,b,col] of [[0,.021,wash],[.026,.084,wash],[.092,.109,coffer]])strip(f,27,line,a,b,col)
    for(const [a,b]of [[.166,.193],[.225,.251]])strip(f,19,(u,t)=>shell(u*1.56,sign*(corn-t),.014),a,b,wash)
  }
}
function belt(f,d,r,y,w=.184,n=20,boxes=true){
  // Under-surfaces and fasciae of a transverse arch. Local angle a is in
  // radians from the right springing towards the left.
  const pt=(t,z,depth=0)=>[(r-depth)*Math.cos(t*PI),y+(r-depth)*Math.sin(t*PI),-d+z]
  for(const s of [-1,1]){
    const a=Math.min(0,s*w),b=Math.max(0,s*w)
    f.arch(0,y,r-.082,r+.022,-d+a,-d+b,cream,36)
    f.arch(0,y,r-.096,r-.051,-d+w*s-.017,-d+w*s+.018,wash,36)
    f.arch(0,y,r-.076,r-.051,-d+w*s-.024,-d+w*s+.026,chalk,36)
  }
  if(!boxes)return
  for(let j=0;j<n;j++){
    const a=(j+.041)/n,b=(j+.959)/n
    const p=(u,v,z=.106)=>pt(a+(b-a)*u,v*w*.89,z)
    f.q([p(0,-1),p(1,-1),p(1,1),p(0,1)],null,coffer)
    const pts=[p(.06,-.9,.116),p(.94,-.9,.116),p(.94,.9,.116),p(.06,.9,.116)]
    surface(f,'coffer',pts,undefined,null,0xfff5e4)
    const crown=p(.5,0,.128)
    for(let k=0;k<8;k++){
      const a=k*PI/4,b=(k+1)*PI/4
      const leaf=t=>p(.5+.221*Math.cos(t),.554*Math.sin(t),.126)
      const v=p(.5+.277*Math.cos(a+.39),.627*Math.sin(a+.39),.147)
      f.q([crown,leaf(a),v,leaf(b)],null,k%2?0xe0c596:0xebd9c3,0,undefined,[.73,1,.99,.88])
    }
  }
}
function roof(f){
  for(let j=0;j<5;j++){
    const d=axis(j)+bay/2
    for(const s of [-1,1])lunette(f,s,d)
    f.pillar(0,-d,[[drum+R-.094,.012],[drum+R-.068,.076],[drum+R-.027,.099],[drum+R,.137]],ash,10)
    track(f,[-R-.08,drum+.129,-axis(j)],[R+.08,drum+.129,-axis(j)],.016,cream)
  }
  for(let j=0;j<=5;j++)belt(f,axis(j),R,drum,j===5?.248:.167,25)
  // Short bay above the inner face of the façade.
  f.arch(0,drum,R,R+.102,-start,-.47,cream,28)
}
function aisle(f,s){
  const centre=(3.667+5.58)/2,r=(5.58-3.667)/2
  const x=s*centre,deck=4.468
  for(let j=0;j<=5;j++){
    const d=axis(j)
    f.arch(x,deck+.389,r-.063,r+.021,-d-.114,-d+.114,chalk,16)
    for(const k of [-1,1])f.arch(x,deck+.389,r-.045,r-.021,-d+k*.112-.018,-d+k*.112+.018,coffer,16)
    for(const k of [-1,1])f.block(x+k*r-.068,x+k*r+.068,deck,deck+.39,-d-.115,-d+.115,cream,true)
    if(j===5)continue
    const c=d+bay/2,wide=bay/2
    // Spherical sail cut by the two side walls and transverse arches.
    const point=(u,v,h=0)=>{
      const dx=u*r,dz=v*wide
      return [x+dx,deck+Math.sqrt(.389**2+r*r+wide*wide-dx*dx-dz*dz)-h,-c+dz]
    }
    for(let i=-6;i<6;i++)for(let k=-9;k<9;k++){
      const p=(a,b)=>point((i+a)/6,(k+b)/9)
      f.q([p(0,0),p(1,0),p(1,1),p(0,1)],null,plaster)
    }
    for(const k of [-1,1]){
      const P=(t,v)=>point(k*(t*2-1)*(1-v),t*2-1,.013)
      strip(f,17,P,0,.06,wash)
    }
    f.pillar(x,-c,[[6.382,.046],[6.429,.098],[6.559,.132]],coffer,10)
    track(f,[x-r-.152,deck+.101,-d],[x+r+.152,deck+.101,-d],.012,ash)
  }
}
function chancel(f){
  const d=(end+rear)/2,wide=(rear-end)/2,base=7.919,h=2.67
  // The four surfaces meet along the groins. Samples from each of the
  // four originals run from the inner border (v=0) to the outer one.
  const wings=[
    ['eastWeb',[[1,0],[0,-1]]],['westWeb',[[1,0],[0,1]]],
    ['northWeb',[[0,-1],[-1,0]]],['southWeb',[[0,-1],[1,0]]]
  ]
  for(const [key,[[xx,xz],[zx,zz]]] of wings){
    const p=(u,v,b=0)=>[2.761*(xx*u+zx*v),base+h*Math.sqrt(Math.max(0,1-u*u))-b,-d+wide*(xz*u+zz*v)]
    function piece(u,v){
      const t=(u*2-1)*v
      return p(t,v)
    }
    for(let i=0;i<18;i++)for(let j=0;j<15;j++){
      const P=(u,v)=>piece((i+u)/18,(j+v)/15)
      const q=[P(0,0),P(1,0),P(1,1),P(0,1)]
      f.q(j?q:q.slice(1),null,plaster)
    }
    function panelPoint(u,v,edge=0,z=.053){
      const t=2*u-1,k=Math.abs(t)
      const a=.214+.624*Math.pow(k,1.68)
      const outer=.883-.013*k*k
      return p((.725+edge*.97)*t,a+(outer-a)*v+edge*(v*2-1),z)
    }
    for(let i=0;i<32;i++)for(let j=0;j<6;j++){
      const uv=rect(i/32,1-j/6,(i+1)/32,1-(j+1)/6)
      surface(f,key,uv.map(([u,v])=>panelPoint(u,1-v)),uv,[1,1,1,1])
    }
    for(const [a,b,col] of [[-.003,.004,sepia],[.004,.018,gild],[.018,.023,sepia]]){
      for(const k of [0,1]){
        strip(f,32,(u,g)=>panelPoint(u,k,g,.066),a,b,col)
        strip(f,5,(v,g)=>panelPoint(k,v,g,.066),a,b,col)
      }
    }
  }
  for(let j=0;j<36;j++){
    const uv=i=>[.5+.5*Math.cos(i*PI/18),.5+.5*Math.sin(i*PI/18)]
    const p=(i,r)=>[r*Math.cos(i*PI/18),base+h-.079,-d-r*Math.sin(i*PI/18)]
    surface(f,'roundel',[[0,base+h-.079,-d],p(j,.462),p(j+1,.462)],[[.5,.5],uv(j),uv(j+1)])
    f.q([p(j,.462),p(j+1,.462),p(j+1,.525),p(j,.525)],null,sepia)
  }
  belt(f,end+.387,2.733,base,.254,19)
  belt(f,rear-.235,2.746,base,.191,20,false)
  const p=(t,r,z)=>[r*Math.cos(t),base+r*.971*Math.sin(t),-rear+z]
  for(let j=0;j<34;j++){
    const a=j*PI/34,b=(j+1)*PI/34
    surface(f,'lunette',[[0,base,-rear+.029],p(a,2.415,.029),p(b,2.415,.029)],
      [[.5,0],[.5+.5*Math.cos(a),Math.sin(a)],[.5+.5*Math.cos(b),Math.sin(b)]])
  }
  f.arch(0,base,2.41,2.59,-rear+.012,-rear+.149,cream,36)
  f.arch(0,base,2.414,2.46,-rear+.142,-rear+.172,gild,36)
}
export function vaults(f){
  roof(f)
  for(const s of [-1,1])aisle(f,s)
  chancel(f)
}
