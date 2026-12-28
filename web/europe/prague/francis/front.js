import {mix} from '../vitus/mesh.js'
import {xyz,shade,uv,unit} from './frame.js'
import {faces as front,axis,arc,extent,edge,course,panel,pilaster,moulding,bands,backRoof} from './wall.js'

const PI=Math.PI
const nicheWidth=.591
const doorWidth=1.024
const entry=.267
const doorY=x=>12.308-.438*(x/doorWidth)**2

function curvedStrip(b,f,c,r,steps,shape,tint=1){
  const at=(s,j)=>{
    const [x,y,d]=shape(mix(-r,r,s),j)
    return [x+c,y,d]
  }
  const rows=shape(0,null)
  b.grid(f.key,steps,rows-1,(s,t,i,j)=>f.at(...at(s,j)),
    (s,t,p,i,j)=>f.map(...at(s,j)),(s,t,p,i,j)=>shade(tint,0,f.glow(c,p[1])))
}

function niche(b,f,x,r=nicheWidth){
  const lo=15.416,top=18.03,sp=top-r
  // Semi-cylindrical recess and shell vault, tangent to the wall.
  b.grid('details',22,6,(s,t)=>f.at(x-r*Math.cos(s*PI),mix(lo,sp,t),-.613*Math.sin(s*PI)),
    (s,t)=>uv('niche',s,1.-t),shade(.412,0,.323))
  b.grid('details',22,10,(s,t)=>{
    const q=r*Math.cos(.5*t*PI)
    return f.at(x-q*Math.cos(s*PI),sp+r*Math.sin(.5*t*PI),-q*Math.sin(s*PI))
  },(s,t)=>uv('niche',s,.7*(1-t)),shade(.394,0,.281))
  b.grid('details',22,1,(s,t)=>f.at(x-r*t*Math.cos(s*PI),lo,-.615*t*Math.sin(s*PI)),
    (s,t)=>uv('niche',s,t),shade(.71,0,.304))
  // Fill precisely to the arc. The photographs of the statues on the
  // elevation are excluded from the opening.
  curvedStrip(b,f,x,r,22,(u,j)=>j===null?2:[u,j?18.335:sp+Math.sqrt(Math.max(0,r*r-u*u)),0])
  const row=[[0,-.014],[.015,.059],[.055,.059],[.063,.087],[.135,.087],[.174,.018],[.197,.018]]
  for(const sign of [-1,1]){
    b.grid(f.key,row.length-1,3,(s,t,i)=>f.at(x+sign*(r+row[i][0]),mix(lo,sp,t),row[i][1]),
      (s,t,p,i)=>f.map(x+sign*(r+row[i][0]),p[1]),shade(.968,0,.821))
  }
  const ring=(s,j)=>{
    const [out,d]=row[j]
    return [x-(r+out)*Math.cos(s*PI),sp+(r+out)*Math.sin(s*PI),d]
  }
  b.grid(f.key,22,row.length-1,(s,t,i,j)=>f.at(...ring(s,j)),
    (s,t,p,i,j)=>f.map(...ring(s,j)),shade(.991,0,.871))
  moulding(b,f,x-r-.278,x+r+.278,[[15.129,.008],[15.203,.056],
    [15.274,.093],[15.304,.176],[15.413,.176],[15.439,.108]],0,5)
}
function bay(b,f,a,z,x,curved=false){
  const r=curved?.624:nicheWidth
  const N=curved?24:6
  panel(b,f,a,z,6.24,15.416,0,N)
  panel(b,f,a,x-r,15.416,18.335,0,curved?10:3)
  panel(b,f,x+r,z,15.416,18.335,0,curved?10:3)
  panel(b,f,a,z,18.335,27.4,0,N)
  niche(b,f,x,r)
  if(curved){
    moulding(b,f,x-.723,x+.723,[[18.461,.039],[19.805,.039]],0,7)
    moulding(b,f,x-.678,x+.678,[[11.424,.003],[11.486,.072],[11.533,.072]],0,6)
    moulding(b,f,x-.745,x+.745,[[13.787,.009],[13.86,.134],[13.941,.134]],0,6)
  }
}

function ironWindow(b,x,lo,hi,w,n){
  const f=front
  const row=[[lo-.068,.019],[lo-.018,.089],[lo+.056,.089],[lo+.118,.023]]
  moulding(b,f,x-w-.131,x+w+.131,row,0,3)
  for(const sign of [-1,1]){
    const u=x+sign*(w+.064)
    moulding(b,f,u-.064,u+.064,[[lo+.03,.042],[hi,.042]],0,1)
  }
  moulding(b,f,x-w-.138,x+w+.138,[[hi-.044,.025],[hi+.047,.083],[hi+.109,.083]],0,3)
  // Diamond lattice clipped to its own frame. Both lower grilles have
  // a straight transom. The two small upper openings are distinct.
  const height=hi-lo,step=2*w/n,k=1.64
  panel(b,f,x-w,x+w,lo+.031,hi,.012,3,.956,.843)
  const point=(u,h)=>f.at(x+u-w,h+lo,.025)
  for(const sign of [-1,1]){
    for(let j=-n;j<=height/(k*step)+n;j++){
      const c=j*k*step
      const lower=Math.max(0,sign>0?-c/k:(c-height)/k)
      const upper=Math.min(2*w,sign>0?(height-c)/k:c/k)
      if(upper-lower<.018)continue
      b.line('iron',point(lower,c+sign*k*lower),point(upper,c+sign*k*upper),.0085,4,1.14)
    }
  }
  if(n>=6)b.line('iron',point(0,1.416),point(2*w,1.416),.018,6,1.08)
}

function masonryBlocks(b){
  // Thin actual offsets for the broad rusticated masonry around the
  // doorway and in the central bay. Courses follow the source joints.
  const left=-2.23,right=2.81
  for(let k=0;k<35;k++){
    const y=9.17+.308*k,hi=y+.293
    const cut=y<13.998?2.013:y<15.033?.0:y<18.311?.826:Math.abs(y-19.04)<.867?.788:0
    for(let i=-3;i<=3;i++){
      const c=axis+1.187*(i+(k%2?.505:0))
      const a=Math.max(left,c-.584),z=Math.min(right,c+.584)
      if(z-a<.017)continue
      const spans=cut?[[a,Math.min(z,axis-cut)],[Math.max(a,axis+cut),z]]:[[a,z]]
      for(const [p,q] of spans){
        if(q-p<.046)continue
        moulding(b,front,p,q,[[y,.014],[y+.009,.033],[hi-.008,.033],[hi,.014]],0,1,.967+.03*Math.sin(i*3+k*7))
      }
    }
  }
}

function door(b){
  const f=front,w=doorWidth,c=entry
  // Recessed arched threshold. Avoid painting the door a second time
  // on a solid wall behind the gate.
  const lo=8.866,bottom=8.761
  panel(b,f,-2.23,c-w,6.864,14.411)
  panel(b,f,c+w,2.81,6.864,14.411)
  panel(b,f,c-w,c+w,6.864,bottom)
  curvedStrip(b,f,c,w,26,(x,j)=>j===null?2:[x,j?14.411:doorY(x),0])
  b.prism('steps',xyz,c-w-.167,c+w+.167,bottom,lo,-1.66,-.772,shade(1.081,0,.33),[1.285,.832])
  for(const s of [-1,1]){
    b.grid('details',1,4,(a,t)=>f.at(c+s*w,mix(lo,doorY(w),t),mix(-.235,.079,a)),
      (a,t)=>uv('westStone',a,1.-t),shade(.657,0,.366))
  }
  curvedStrip(b,f,c,w,26,(x,j)=>j===null?2:[x,doorY(x),j?.08:-.232],.802)
  const deep=-.204
  const iron=(x,y,d=.018)=>f.at(c+x,y,deep+d)
  for(const sign of [-1,1]){
    const u=s=>w*(sign<0?s-1:s)
    b.grid('details',14,9,(s,t)=>iron(u(s),mix(lo,doorY(u(s)),t),0),
      (s,t,p)=>uv('door',.5+.5*u(s)/w,unit((12.328-p[1])/3.474)),shade(1.071,0,.487))
    b.line('doorIron',iron(sign*(w-.005),lo),iron(sign*(w-.005),doorY(w)),.021,6,.87)
    b.line('doorIron',iron(sign*.016,lo),iron(sign*.016,doorY(0)),.026,7,.97)
    // Flat metal diagonals meet in the central stile. The oval stud
    // at the centre of each field is visible in F158.
    for(let i=0;i<2;i++){
      const slope=i===0?1.243:-1.243
      for(let j=-5;j<=12;j++){
        const start=8.831+j*.465
        const x0=sign<0?-w:0,x1=sign<0?0:w
        const height=x=>start+slope*x
        const inside=x=>height(x)>lo+.009&&height(x)<doorY(x)-.028
        let a=null,z=null
        for(let k=0;k<=66;k++){
          const x=mix(x0,x1,k/66)
          if(inside(x)){a??=x;z=x}
        }
        if(a===null||z-a<.009)continue
        b.line('doorIron',iron(a,height(a)),iron(z,height(z)),.011,5,1.06)
      }
    }
  }
  b.line('doorIron',iron(-w,11.116,.022),iron(w,11.116,.022),.03,7,.968)
  b.rail('doorIron',Array.from({length:31},(_,i)=>{
    const u=mix(-w,w,i/30)
    return iron(u,doorY(u)-.018,.024)
  }),.019,6,.921)
  for(let j=0;j<15;j++){
    const h=9.061+.2325*j
    for(let i=-3;i<3;i++){
      const x=(i+(j%2?.5:1))*.372
      if(Math.abs(x)<.12||Math.abs(x)>w-.055||h>doorY(x)-.067)continue
      const ring=Array.from({length:9},(_,i)=>iron(x+.022*Math.sin(i*PI/4),h+.037*Math.cos(i*PI/4),.024))
      b.rail('stud',ring,.0062,4,.983)
    }
  }
  // Stone jambs, slender timber-coloured shafts and scroll capitals.
  for(const sign of [-1,1]){
    const u=c+sign*1.396
    const foot=(a,z,row,base=0)=>moulding(b,f,u-a,u+z,row,base)
    foot(.267,.267,[[8.767,.387],[9.022,.387],[9.113,.339],[9.168,.251]])
    foot(.202,.202,[[9.1,.233],[10.378,.233],[11.623,.233],[11.674,.311],
      [11.751,.311],[11.79,.373],[11.84,.373],[11.873,.296],[12.35,.376],
      [12.47,.427],[12.531,.432],[12.568,.497],[12.641,.497],[12.682,.395],[12.96,.392]])
    for(let i=-1;i<=1;i++)b.line('sandstone',f.at(u+.09*i,9.135,.222),f.at(u+.09*i,11.656,.222),.017,7,.595)
    const scroll=Array.from({length:39},(_,i)=>{
      const t=i/38,theta=.21+7.85*t,r=.164*(1-.687*t)
      return f.at(u+sign*(.146+r*Math.cos(theta)),12.31+r*Math.sin(theta),.432)
    })
    b.rail('sandstone',scroll,.03,6,.392)
    b.rail('sandstone',[f.at(u+sign*.164,11.819,.345),f.at(u+sign*.185,11.962,.389),scroll[0]],.026,6,.366)
  }
  const arch=[[0,.074],[.07,.156],[.126,.156],[.158,.216],[.226,.226],[.456,.153]]
  curvedStrip(b,f,c,1.212,26,(x,j)=>j===null?arch.length:[x,doorY(x)+arch[j][0],arch[j][1]])
  // Red eight-pointed cross and star on the original wedge.
  b.grid('details',2,1,(s,t)=>f.at(c+(s-.5)*mix(.304,.471,t),mix(12.268,12.899,t),.244),
    (s,t)=>uv('escutcheon',s,1.-t),shade(1.045,0,.72))
  moulding(b,f,c-1.69,c+1.69,[[12.849,.232],[12.916,.299],[12.945,.354],
    [13.016,.354],[13.043,.404],[13.126,.491],[13.172,.635],[13.25,.635],[13.271,.283]],0,6)
  const hood=[[0,.251],[.065,.289],[.118,.409],[.216,.506],[.26,.575],[.304,.636],[.348,.636],[.375,.096]]
  curvedStrip(b,f,c,1.911,44,(x,j)=>{
    if(j===null)return hood.length
    return [x,13.011+.741*(1-(x/1.93)**2)+hood[j][0],hood[j][1]]
  })
  // Glazed booking panel fixed half a metre to the right of the jamb.
  b.prism('iron',f.at,1.872,2.768,9.72,10.217,.032,.124,.782)
  b.grid('details',2,1,(s,t)=>f.at(mix(1.914,2.728,s),mix(9.779,10.152,t),.129),
    (s,t)=>uv('label',s,1.-t),shade(1.043,0,.733))
}

function pediment(b){
  const f=front,c=axis,w=8.865
  const crest=x=>27.468-.458*Math.abs(x)
  // The triangular front projects over the attic. The raking cornice
  // contains a deep soffit with its own descending row of modillions.
  const row=[[0,.106],[.027,.272],[.067,.361],[.14,.387],[.22,.507],
    [.298,.568],[.331,.697],[.46,.697],[.51,.909],[.594,.963],
    [.721,.963],[.769,1.075],[.845,1.075],[.929,.877],[1.074,.377],[1.172,.189],[1.275,.131]]
  curvedStrip(b,f,c,w,68,(x,j)=>j===null?row.length:[x,crest(x)-row[j][0],row[j][1]])
  for(const sign of [-1,1]){
    for(let i=0;i<36;i++){
      const x=sign*(i+.5)*8.527/36
      const h=crest(x)-1.018
      moulding(b,f,c+x-.058,c+x+.058,[[h-.179,.596],[h,.596]],.207,1,.91)
    }
    const side=sign*w,h=crest(side)
    b.grid('front',1,row.length-1,(s,t,i,j)=>f.at(c+side,h-row[j][0],row[j][1]*s),
      (s,t,p)=>f.map(c+side-.115*(1-s)*sign,p[1]),shade(.857,0,.61))
  }
  // The long tapered gallery window cuts the horizontal cornice.
  const half=y=>1.004-(y-21.29)*.059
  const top=x=>24.284-.136*x*x
  for(const sign of [-1,1]){
    const row=[[21.058,.358],[21.166,.421],[21.223,.421],[21.336,.329],
      [22.805,.288],[24.496,.26],[24.587,.367],[24.666,.367],[24.74,.193]]
    const x=(s,h)=>c+sign*(half(h)+s*.33)
    b.grid('front',3,row.length-1,(s,t,i,j)=>f.at(x(s,row[j][0]),...row[j]),
      (s,t,p)=>f.map(x(s,p[1]),p[1]),shade(.941,0,.939))
  }
  b.grid('front',16,6,(s,t)=>{
    const h=mix(21.284,top(2*s-1),t)
    return f.at(c+half(h)*(2*s-1),h,.036)
  },(s,t,p)=>f.map(c+half(p[1])*(2*s-1),p[1]),shade(.98,.9,.197))
  for(const sign of [-1,1]){
    b.grid('front',1,4,(s,t)=>{
      const h=mix(21.278,24.164,t)
      return f.at(c+sign*half(h),h,mix(.032,.323,s))
    },(s,t,p)=>f.map(c+sign*(half(p[1])+.06*s),p[1]),shade(.666,0,.745))
    b.line('iron',f.at(c+sign*.336,21.26,.073),f.at(c+sign*.279,24.263,.073),.023,7,.891)
  }
  for(const y of [21.943,22.674,23.402]){
    b.line('iron',f.at(c-half(y),y,.066),f.at(c+half(y),y,.066),.026,7,.816)
  }
  moulding(b,f,c-1.453,c+1.453,[[21.008,.204],[21.13,.264],[21.166,.401],[21.271,.401],[21.319,.124]],0,6)
  curvedStrip(b,f,c,1.195,26,(x,j)=>j===null?5:[x,top(x)+[0,.101,.194,.312,.434][j],[.048,.258,.307,.347,.093][j]])
  curvedStrip(b,f,c,2.605,34,(x,j)=>j===null?3:[x,25.388-.437*Math.abs(x)+j*.064,[.037,.133,.031][j]])
}

function plinth(b,x){
  const d=-.105
  const shape=[[7.472,.81],[7.854,.81],[8.069,.81],[8.106,.759],
    [8.19,.759],[8.203,.651],[8.353,.564],[8.413,.536],[9.15,.536],
    [9.216,.596],[9.33,.613],[9.362,.681],[9.413,.714],[9.489,.714],
    [9.517,.627],[9.599,.586],[9.635,.483],[9.78,.47],[9.802,.0]]
  for(let i=0;i<4;i++){
    const angle=i*PI/2,k=Math.cos(angle),q=Math.sin(angle)
    b.grid('details',8,shape.length-1,(s,t,n,j)=>{
      const [h,w]=shape[j],u=(2*s-1)*w,e=w*.802-.13*w*Math.cos((s-.5)*2*PI)
      return xyz(x+u*k+e*q,h,d+e*k-u*q)
    },(s,t,p)=>uv('piers',s,unit((9.806-p[1])/2.18)),shade(i===0?1.01:.819,0,.352))
  }
}

export function facade(b){
  for(const sign of [-1,1]){
    const left=sign<0,r=arc(sign)
    const a=left?edge(sign):2.81,z=left?-2.23:edge(sign)
    const x=left?-5.619:6.122
    bay(b,front,a,z,x)
    ironWindow(b,x,11.673,13.797,.506,6)
    ironWindow(b,x,18.479,19.56,.301,4)
    bands(b,front,left?a:2.48,left?-1.894:z)
    pilaster(b,front,left?-7.349:7.829,.711)
    pilaster(b,front,left?-3.689:4.195,.741)
    plinth(b,left?-5.755:6.255)

    bay(b,r,0,extent,extent*.5,true)
    bands(b,r,0,extent,true)
    pilaster(b,r,extent*.837,.738)
  }
  // The aperture of the main gate lies under the centre niche.
  panel(b,front,-2.23,2.81,14.411,15.416)
  panel(b,front,-2.23,axis-nicheWidth,15.416,18.335)
  panel(b,front,axis+nicheWidth,2.81,15.416,18.335)
  panel(b,front,-2.23,2.81,18.335,27.419,0,6)
  niche(b,front,axis)
  moulding(b,front,-.458,1.059,[[18.233,.019],[18.284,.085],[19.812,.085],[19.868,.035]],0,4)
  course(b,front,-1.895,2.479,[[20.023,.019],[20.813,.084],[20.957,.139],[21.106,.113],[21.234,.018]],6)
  masonryBlocks(b)
  door(b)
  pediment(b)
  backRoof(b)
}
