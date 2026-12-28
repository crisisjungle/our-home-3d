// Dated stationary traffic in Malostranské náměstí and Mostecká.
// Survey and image coordinates in scripts/europe/prague/cupola/parking.py.
// Units are metres. +u is forward along a vehicle, +v to the driver's
// right. The mesh stays in the street when the observer turns or walks.
import * as T from 'three'
import {parkedSwan,streetPaint} from '../cihelna/cars.js'
import {parkedSeason} from './calendar.js'
export {parkedSeason} from './calendar.js'
import quarter from '../mostecka/quarter16.webp'
import finishMap from './coachwork.webp'
import layout from './coachwork.json'
import observations from './parking.json'
import {park19,streetGlass} from '../roofline/park19.js'
import crossing from '../roofline/crossing.json'
import environment from './car-glass.webp'
const {abs,min,max,cos,sin,sqrt,hypot,PI,exp}=Math
const {clamp,lerp:mix}=T.MathUtils
const tau=2*PI
const rgb=(n,f=1)=>new T.Color(n).multiplyScalar(f).toArray()
const darken=(a,k)=>a.map(v=>v*k)
const tyre=rgb(0x151417),matte=rgb(0x242225),rim=rgb(0x989da6),ebony=rgb(0x0c0c0e)
const snow=rgb(0xe1e0e6),salt=rgb(0xa29fa4)
const white=rgb(0xe4e2d3),garnet=rgb(0xa61220),reed=rgb(0x56565e)
const glass=rgb(0x142024),deck=rgb(0x222126)
const epoch=i=>i===149?2:i===111||i===112?1:0
const probe=i=>i===149?3:i===132?1:i===133?0:i===134?2:4
const rows=[[],[],[]],august=[],years=[...rows,august,[],[],[],[]]
const seasonOf=ref=>ref==='brickSwan'?6:ref==='brickSwanDay'?7:ref==='roof19'?3:ref==='e2'?4:ref==='u0'?5:parkedSeason(ref)
export function trafficDate(camera){
 const {calendar,ridge}=camera?.userData??{}
 return seasonOf(calendar)>=3?calendar:ridge
}
for(const item of [...observations,...park19,...crossing,...parkedSwan]){
 const [x,z,r,l,w,h,radius,y,u,v]=item.pose
 const attrs=new Set(item.flags.split(' '))
 const rise=attrs.has('rack')||attrs.has('taxi')?.153:item.body?.211:attrs.has('roofbox')?.455:attrs.has('drift')?.197:attrs.has('rail')?.121:attrs.has('patch')||attrs.has('light')||attrs.has('bonnet')?.135:.048
 const list=typeof item.ref==='string'?years[seasonOf(item.ref)]:item.ref===0?august:rows[epoch(item.ref)]
 list.push({...item,attrs,x,z,c:cos(r),s:sin(r),l,w,h,radius,y,u,v,rise})
}
export function parkedTop(x,z,ref,pad=0){
 if(!ref)return -Infinity
 const period=seasonOf(ref)
 if(period>=6?x< -106||x> -95||z< -256||z> -206:period>=4?x< -512||x> -472||z< -136||z> -112:
    period===3?x< -504||x> -395||z< -127||z> -89:x< -664||x> -610||z< -226||z> -127)return -Infinity
 const group=years[period]
 if(!group)return -Infinity
 let top=-Infinity
 for(const a of group){
   const X=x-a.x,Z=z-a.z
   if(abs(X)>3.9||abs(Z)>3.9)continue
   const u=X*a.c+Z*a.s,v=Z*a.c-X*a.s
   const mirrors=u>a.l*.066-.187&&u<a.l*.234+.192
   if(abs(u)>a.l*.5+pad||abs(v)>a.w*.5+pad+(mirrors?.164:0))continue
   const t=a.y+u*a.u+v*a.v
   top=max(top,t+a.h+a.rise+.039)
 }
 return top
}
// The strip builder emits independent crease normals at the seams of
// body panels and smooth normals across each individual curved surface.
function batch(){
 const p=[],uv=[],colors=[],index=[],film=[]
 let slot=0
 function add(a,c,k,art){
   p.push(a[0],a[1],a[2])
   colors.push(c[0],c[1],c[2])
   uv.push(k,slot)
   if(art)film.push(...art);else film.push(0,0,0)
 }
 function grid(nx,ny,at,c,k=0,map=null){
   const a=p.length/3
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
     add(at(i/nx,j/ny,i,j),typeof c==='function'?c(i/nx,j/ny,i,j):c,k,map?.(i/nx,j/ny,i,j))
     if(i<nx&&j<ny){
       const m=a+i+j*(nx+1)
       index.push(m,m+1,m+nx+2,m,m+nx+2,m+nx+1)
     }
   }
 }
 function mesh(m,name){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   if(film.length)g.setAttribute('film',new T.Float32BufferAttribute(film,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   // A surface of revolution has a shared centre line. Discard the
   // collapsed half of its terminal quads after float32 quantisation.
   const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
   const pos=g.attributes.position
   let end=0
   for(let j=0;j<index.length;j+=3){
     a.fromBufferAttribute(pos,index[j])
     b.fromBufferAttribute(pos,index[j+1])
     c.fromBufferAttribute(pos,index[j+2])
     if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-16)continue
     index[end++]=index[j];index[end++]=index[j+1];index[end++]=index[j+2]
   }
   index.length=end
   g.setIndex(index);g.computeVertexNormals()
   const part=new T.Mesh(g,m)
   part.name='Malostranské náměstí · '+name
   return part
 }
 return {grid,mesh,slot(i){slot=i}}
}
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const ridge=(x,a,b)=>clamp((x-a)/(b-a),0,1)
function car(b,ao,o,walk){
 const {x,z,c,s,l,w,h,radius,attrs,shape,tag}=o
 const tower=o.ref===0||typeof o.ref==='string'
 const first=tag==='M1',second=tag==='M2',focus=first||second
 const [front,wind,rear,back,belt,wheel]=shape
 const panel=(key,gain=1)=>{const [x,y,width,height]=layout.rects[key]
   return (f,v)=>[(x+clamp(f,.009,.991)*width)/layout.width,(y+clamp(v,.009,.991)*height)/layout.height,gain]}
 const metal=focus?panel(tag+'door',.87):null
 const beacon=panel(focus?tag+'lamp':'A7lamp',focus?.916:.684)
 const taillight=panel(focus?tag+'rear':'A7rear',focus?.961:.726)
 const light=focus?panel(tag+'light',.794):null
 const windshield=focus?panel(tag+'pane',.802):null
 const hood=focus?panel(tag+'hood',.768):null
 const hub=focus?panel(tag+'rim',.834):null
 const A=l/2,B=w/2,m=radius
 const windowTop=attrs.has('canopy')?deck:attrs.has('sky')?rgb(0x48b2df):rgb(Number.parseInt(o.paint,16),.853)
 const body=rgb(Number.parseInt(o.paint,16),.863),skirt=darken(body,.715)
 const taxi=attrs.has('taxi')
 const hatch=attrs.has('c3'),touring=attrs.has('mazda')
 const sample=(u,v,f)=>[-u/436,v/146,f]
 const band=attrs.has('band')||attrs.has('apron'),dark=attrs.has('midnight'),estate=attrs.has('rail')
 const dusty=attrs.has('drift'),patch=attrs.has('patch')
 const grip=attrs.has('bonnet'),roofed=dusty||patch||grip||attrs.has('light')
 const utility=o.p==='bus'||o.p==='panel'
 const at=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v]
 const shoe=(u,v)=>walk(x+c*u-s*v,z+s*u+c*v)
 // Each tyre follows its own contact. Estimate the chassis plane from
 // the four contacts so the body does not tilt over a low kerb.
 const samples=[]
 let base=0,du=0,dv=0
 for(const i of [-1,1])for(const j of [-1,1]){
   const u=A*i*wheel,v=B*j*.87
   const y=shoe(u,v)
   samples.push({u,v,y,i,j});base+=y*.25;du+=y*.25/u;dv+=y*.25/v
 }
 const point=(u,y,v)=>at(u,base+du*u*(first?.739:.924)+dv*v+y,v)
 const p=(a,y,v)=>point((taxi?a+.069*ridge(-a,.772,1)*ridge(y,.182,.381):a)*A,h*y,v*B)
 b.slot(o.slot??probe(o.ref))
 const {grid}=b
 // An open load bed replaces the passenger shell. Keep the same four
 // contact samples, wheels, reflection atlas, shadows and collision frame.
 if(o.body){o.body(b,p,o);return runningGear()}
 const elm=(a,y,v,L,H,D,col,k=0,n=9)=>{
   grid(n,5,(f,t)=>{
     const v0=(t-.5)*PI,q=cos(v0),r=tau*f
     return p(a+L*q*cos(r),y+H*sin(v0),v+D*q*sin(r))
   },col,k)
 }
 function wing(a,y){
   const t=ridge(abs(a),.794,1)
   const heel=ridge(y,.398,.09)
   return 1.-t*t*(.224+.021*t)-.053*heel*heel-.027*ridge(y,.51,.694)-.011*ridge(abs(a),.705,.796)
 }
 const start=a=>belt+(first?.012:taxi?.036:.067)*ridge(a,-.05,back)+.012*ridge(a,0,front)
 const scallop=a=>a<back?(taxi?.009:.056)*ridge(a,back,-1)**2:a>front?(.064*ridge(a,front,1)**1.52+.083*ridge(a,.824,1)**2.18):0
 const beltAt=a=>start(a)-scallop(a)
 const lift=a=>.113+.048*ridge(abs(a),.34,.842)+.044*ridge(abs(a),.81,1)+
   (first?.063:second?.036:.021)*ridge(abs(a),.73,.99)+.084*ridge(-a,.78,.99)
 const gap=a=>{
   const r=m+.043,k=abs(abs(a)-wheel)*A
   return max(lift(a),min((beltAt(a)-.04)*h,(r>k?m+sqrt(max(0,r*r-k*k)):.132)))/h
 }
 const chamfer=(a,y)=>a*(1.-.032*ridge(abs(a),.864,1)*ridge(y,.281,.10))
 const side=(a,y,j,extra=0)=>p(chamfer(a,y),y,j*(wing(a,y)+extra))
 const rub=dusty?darken(snow,.77):body
 const loop=[-1,-.986,-.947,-.909,-.862,-.80,-.671,-.54,-.405,-.31,-.17,0,.156,.273,.418,.556,.68,.80,.868,.942,.979,1,back,front]
 for(const i of [-1,1])for(let t=0;t<=12;t++)loop.push(i*wheel+(m+.043)*cos(PI*t/12)/A)
 for(const i of [-1,1])for(const j of [-1,1])for(const shift of [.0425,.046,.053])loop.push(i*wheel+(m+shift)*j/A)
 const axis=loop.filter(t=>abs(t)<=1).sort((a,b)=>a-b).filter((t,i,a)=>!i||t-a[i-1]>.0001)
 for(const j of [-1,1]){
   // Panels and the dark recess inside each wheel opening.
   const f=[0,.094,.21,.613,.708,.934,1]
   grid(axis.length-1,f.length-1,(_,v,i,r)=>{
     const a=axis[i],y=mix(gap(a),beltAt(a),f[r])
     return side(a,y,j,[0,-.006,.001,.006,.01,.007,-.002][r])
   },(_,v,i,r)=>darken(rub,[.43,.623,.78,.91,.995,.96,.83][r]),.054)
   grid(axis.length-1,1,(_,v,i)=>{const a=axis[i],y=gap(a);return p(a,y,j*wing(a,y)*(1-.32*v))},ebony)
   grid(axis.length-1,1,(_,v,i)=>{const a=axis[i];return p(a,mix(gap(a),.148,v),j*.68)},ebony)
   for(const end of [-1,1]){
     const r=m+.042
     grid(16,1,(t,q)=>{
       const a=end*wheel+(r+.021*q)*cos(PI*t)/A
       const y=(m+(r+.021*q)*sin(PI*t))/h
       return side(a,y,j,.007+(1-q)*.016)
     },skirt,.049)
   }
   // The lower moulding between the wheel wells and the two door gaps.
   for(const [y,tone,depth] of taxi?[[.087,ebony,.014],[.118,ebony,.014]]:[[.151,ebony,.014],[.188,attrs.has('bright')?rim:skirt,.011]]){
     grid(5,1,(u,v)=>side((u*2-1)*(wheel-(m+.072)/A),y+(taxi?.033:.019)*v,j,depth),tone,.142)
   }
   if(taxi){
     for(const [lo,hi] of [[-1,-.752],[.754,1]]){
       grid(12,3,(u,v)=>side(mix(lo,hi,u),mix(gap(mix(lo,hi,u)),.192,v),j,.015),matte,.054)
     }
   }
   if(metal){
     // Car-specific enamel and the observed rain streaks. Neither a
     // background plane nor a silhouette. Attached to both door skins.
     grid(14,8,(u,t)=>side(mix(first?.431:.429,first?-.382:-.417,u),mix(.181,belt+.004,t),j,.014),body,.079,(u,v)=>{const q=metal(u,v);q[2]*=min(1,12*u,11*(1-u),10*v,10*(1-v));return q})
   }
   if(!metal&&!taxi)for(const a of [-.424,.004,front-.031]){
     const lo=max(.204,gap(a))
     grid(1,7,(u,v)=>side(a+.00274*u,mix(lo,start(a),v),j,.012),matte)
   }
   if(!metal&&!taxi)for(const a of [-.351,.19]){
     elm(a,start(a)-.063,j*1.005,.049,.012,.019,attrs.has('bright')||dark?rim:skirt,.219,7)
   }
   if(dark&&!metal)grid(1,8,(u,v)=>side(.338+.103*u,.208+.282*v,j,.017),matte,.07)
   if(band)grid(10,2,(u,v)=>side(-.812+u*1.51,mix(max(gap(-.812+u*1.51),.179),attrs.has('apron')?.418:.511,v),j,.013),attrs.has('apron')?matte:rgb(0x9f593b),.048)
 }
 // Underbody and curved corners independent of the wheel axis.
 grid(1,1,(u,v)=>p(u*1.89-.945,.135,(v*2-1)*.674),ebony)
 // The top of the sill closes across the full width, including the
 // bonnet, below the windshield and the rear hatch.
 const shoulder=(u,v,dy=0)=>p(u+.012*max(0,ridge(u,.826,1))*(1-v*v),
  beltAt(u)+.033*(1-v*v)+dy,v*(wing(u,beltAt(u))-.001))
 grid(axis.length-1,10,(_,t,i)=>shoulder(axis[i],t*2-1),body,.081)
 if(focus)grid(11,8,(u,v)=>shoulder(mix(.941,front,v),u*1.69-.845,.004),body,.097,hood)
 for(const j of [-1,1]){
   const h0=beltAt(j)
   const face=(u,v,rise=0)=>p(chamfer(j,v)+j*(.032*(1-u*u)+rise),v,u*wing(j,v))
   // The rounded ends extend a few centimetres past the shoulder.
   // Join the two curves so low views cannot see through the boot.
   if(tower)grid(10,1,(u,t)=>{
     const k=u*2-1,left=shoulder(j,k),right=face(k,h0)
     return left.map((x,i)=>mix(x,right[i],t))
   },body,.068)
   grid(10,5,(u,v)=>face(u*2-1,mix(gap(j),h0,v)),(u,v)=>darken(body,.654+v*.349),.051)
   // Metal bumpers, lamps and reflectors are separate surfaces. The
   // registration field has no names, numbers or logo textures.
   grid(9,3,(u,v)=>face(u*2-1,.163+v*.066,.009+.011*sin(PI*v)),j===1?skirt:matte,.07)
   const backPanel=j<0&&(hatch||touring)
   const gate=taxi&&j<0
   if(backPanel){
     const line=(y,w,d,c,k=.082)=>grid(18,1,(u,t)=>face((2*u-1)*w,y+t*.012,d),c,k)
     // Bumpers turn up at the corners. Lower mouldings are separate
     // from the rear hatch and the two circular exhaust tips.
     if(hatch){
       grid(27,5,(u,v)=>{
         const s=2*u-1,y=.267+.073*abs(s)**4
         return face(.971*s,.119+v*(y-.119),.018+.017*sin(PI*v))
       },matte,.045)
       grid(22,4,(u,v)=>face((u*2-1)*(.713-.04*v),.183+.054*v,.039),rgb(0x454347),.047)
       grid(18,4,(u,v)=>face((u*2-1)*(.474-.018*v),.21+.067*v,.034),body,.078)
       line(.454,.663,.008,skirt)
       for(const s of [-1,1]){
         for(const y of [.574,.597])grid(8,2,(u,t)=>face(s*u*.079,y+t*.013-.023*u,.012),rim,.77)
       }
     }else{
       grid(30,4,(u,v)=>face((2*u-1)*.986,.129+v*(.039+.052*(2*u-1)**4),.027),matte,.051)
       for(const s of [-1,1]){
         for(const [r,d,c] of [[.043,.058,rim],[.031,.06,matte]]){
           grid(18,3,(u,v)=>face(s*.711+r*cos(tau*u)*v,.154+r*.634*sin(tau*u)*v,d),c,.131)
         }
       }
       grid(22,1,(u,v)=>face((2*u-1)*.904,.548+.011*v+.068*(2*u-1)**2,.014),rim,.476)
       grid(24,3,(u,v)=>face((.071+.014*v)*cos(tau*u),.621+(.027+.008*v)*sin(tau*u),.014),rim,.581)
     }
     for(const s of [-1,1]){
       grid(3,20,(u,v)=>face(s*(.683+.054*v+u*.008),.241+.301*v,.008),skirt)
       grid(8,1,(u,v)=>face(s*(.29+.177*u),.341+v*.015,.013),rim,.189)
     }
     line(.431,.359,.018,skirt)
     line(.442,.361,.017,body)
   }
   if(gate){
     // Recess, hatch seams and the separate step just above the bumper.
     for(const d of [-1,1])grid(2,8,(u,v)=>face(d*(.664+.09*v+u*.008),.281+.283*v,.005),skirt)
     grid(15,2,(u,v)=>face((u-.5)*1.334,.284+.006*v,.008),skirt)
     grid(15,3,(u,v)=>face((u-.5)*1.474,.381+.011*v,.008),darken(body,.601))
     grid(18,7,(u,v)=>face((u-.5)*1.624,.238+.06*v,.026*sin(PI*v)*sin(PI*u)),body,.065)
   }
   const plateH=gate?.077:.069
   grid(3,1,(u,v)=>face((u*2-1)*.336,(gate?.397:j<0?h0-.192:.27)+plateH*v,gate?.013:.007),matte)
   grid(3,1,(u,v)=>face((u*2-1)*.287,(gate?.402:j<0?h0-.188:.274)+(plateH-.008)*v,gate?.014:.008),rgb(tower?0xe2dfdb:0x928e83))
   if(j===1){
     for(let r=0;r<5;r++)grid(5,1,(u,v)=>face((u*2-1)*(.632-r*.01),h0-.026-r*.021-v*.018,.003),r%2?matte:ebony,.025)
     grid(5,1,(u,v)=>face((u*2-1)*.66,h0-.021-v*.009,.005),reed,.184)
   }
   for(const i of [-1,1]){
     const lamp=(t,v,amount)=>{
       const a=j*(1-(j===1?.112:.108)*max(0,2*t-1))
       const h1=j===1?h0-.026:dark?h0-.072:h0-.064
       const y=h1+(v-.5)*(j>0?.085:.112)+t*(j===1?.038:.008)
       if(t<.5)return face(i*(.556+.877*t),y,amount*2.)
       return side(a,y,i,.014+amount)
     }
     if(backPanel){
       if(hatch){
         const oval=(u,v,w,h,raise,y)=>{
           const a=tau*u,x=Math.sign(cos(a))*abs(cos(a))**.683
           const dy=Math.sign(sin(a))*abs(sin(a))**.718
           return face(i*(.765+w*x*v),y+h*v*dy,raise+.009*(1-v*v))
         }
         grid(26,6,(u,v)=>oval(u,v,.152,.077,.009,.539),ebony,.058)
         grid(26,6,(u,v)=>oval(u,v,.138,.064,.014,.539),rgb(0x752022),.106)
         grid(20,6,(u,v)=>oval(u,v,.115,.031,.022,.557),rgb(0xb0322a),.071)
         grid(15,3,(u,v)=>oval(u,v,.082,.011,.033,.543),matte,.043)
         for(const j of [0,1])grid(10,3,(u,v)=>face(i*(.666+.108*j+.089*u),.491+.024*v,.034),j?reed:rgb(0xbb8755),.183)
       }else{
         for(const [w,d,col] of [[1,.016,matte],[.824,.025,garnet]]){
           grid(21,6,(u,v)=>{
             const y=.544+.078*u+(.029+.032*sin(u*PI))*(v-.44)*w
             return face(i*(.417+u*.559),y,d)
           },col,.091)
         }
         for(const [w,col,d] of [[.075,ebony,.032],[.052,garnet,.036]]){
           grid(19,6,(u,v)=>face(i*(.722+w*v*cos(u*tau)),.589+.62*w*v*sin(u*tau),d),col,.094)
         }
       }
       continue
     }
     if(taxi&&j<0){
       // E2. A rounded trapezoid wraps continuously over the hatch seam.
       // The small negative U range selects the dated body sample. Only the
       // lens, hubcap and enamel sections are used, never the number plate.
       const tail=(u,v,depth)=>{
         const zv=abs(2*v-1),bend=.084*zv**8+.059*v**5
         const t=mix(bend,1-bend,u)
         const y=.391+.188*v+.0021*u
         if(t<=.4)return face((.816+.2*t/.4)*i,y,depth+.01)
         const s=(t-.4)/.6
         const x=-1+(.081-.019*v)*s
         const lip=.038+.259*depth+.013*(1-s)
         const a=side(x,y,i,lip)
         const q=face(1.016*i,y,depth+.01)
         return a.map((r,index)=>mix(q[index],r,min(1,s*4)))
       }
       grid(30,12,(u,v)=>tail(u,v,.006),matte,.061)
       grid(30,12,(u,v)=>tail(.029+.941*u,.017+v*.965,.029),garnet,.062,(u,v)=>
          sample(mix(429-7*v,390+5*v,u),49-43*v,.958))
       continue
     }
     const lens=j>0?beacon:taillight
     grid(10,5,(u,v)=>lamp(u,v,.012),ebony,.082)
     grid(10,4,(u,v)=>{
       const f=.058+.887*u,d=.061+.866*v
       return lamp(f,d+.068*sin(u*PI),.018)
     },j>0?reed:garnet,.089,lens)
     if(j>0&&attrs.has('rack'))grid(7,4,(u,v)=>lamp(.251+.188*u,.1+.8*v,.021),
       (u,v)=>rgb(0xffdb90,1.61+9.6*sin(PI*u)*sin(PI*v)))
     const lights=[.063,.104]
     if(j>0)for(const t of lights)grid(2,1,(u,v)=>face((.69+u*.254)*i,.168+t+v*.014,.018),ebony)
   }
 }
 const top=(s0,t)=>mix(mix(back,front,s0),mix(rear,wind,s0),t)
 const sill=(u,t)=>mix(start(u),.969+.021*(1-(u*.873)**2),t)
 function cabin(u,t,v,extra=0,dy=0){
   const a=top(u,t)
   const h0=sill(a,t)+(.032+.006*t)*(1-v*v)-.024*t-.021*t*(u*2-1)**6
   const width=mix(wing(a,h0),.755+.029*(1-(2*u-1)**2),t)+.028*sin(PI*t)
   const inset=(1-.068*ridge(t,.811,1))*(width+extra)
   const beam=sin(PI*t)*.016*(2*u-1)-.023*(2*u-1)**7*ridge(t,.796,1)
   return p(a+beam,h0+dy,v*inset)
 }
 // Window skins sit between the metal frame and the seats. A narrow
 // radius on each post avoids flat black rectangles on the A and C pillars.
 const barWidth=utility?.082:.052
 for(const j of [-1,1]){
   const sideGlass=(u,t,add)=>cabin(u,t,j,add)
   grid(12,6,(u,t)=>sideGlass(u,t,0),dark?deck:attrs.has('sky')?windowTop:body,.056)
   const glassTint=utility?rgb(0x171d22):glass
   if(taxi){
     // Gasket follows the glass, avoiding exposed body colour between
     // the two fixed panes and the passenger window.
     const pane=(u,t,extra)=>{
       const bend=.026*max(0,1-u*18)*max(0,1-(1-abs(2*t-1))*5)
       return sideGlass(.053+.923*u+bend,.034+.891*t,extra)
     }
     grid(28,8,(u,v)=>pane(u,v,.008),ebony,.012)
     grid(28,8,(u,v)=>pane(.011+.981*u,.04+.913*v,.014),
       (u,t)=>darken(rgb(0x102723),1.19-.615*t+.133*u),.05)
     for(const [x,width] of [[.267,.027],[.654,.061]]){
       grid(4,6,(u,v)=>pane(x+width*(u-.5),v,.024),matte,.046)
       grid(2,5,(u,v)=>pane(x+width*(u-.5)*.85,v,.026),ebony,.022)
     }
   }
   const panes=utility&&o.p==='panel'&&!attrs.has('glass')?[.626,.981]:
     dark?[.033,.307,.338,.613,.648,.973]:
       estate||utility?[.045,.248,.284,.572,.605,.975]:[barWidth+.017,.519,.557,.968]
   if(focus)grid(18,8,(u,t)=>sideGlass(mix(.96,.051,u),.044+.876*t,.013),glass,.182,light)
   if(!focus&&!taxi)for(let f=0;f<panes.length;f+=2){
     const lo=panes[f],hi=panes[f+1]
     const pane=(u,t,marg)=>{
       const fillet=(max(0,1-8*u)+max(0,8*u-7))*(t>.89?.014:t<.12?.009:0)
       const r=mix(lo+marg+fillet,hi-marg-fillet,u)
       return sideGlass(r,mix(.035+2*marg,.946-2*marg,t),.007+marg)
     }
     grid(8,5,(u,t)=>pane(u,t,0),ebony,.113)
     grid(8,4,(u,t)=>pane(u,t,.007),(u,t)=>darken(glassTint,1.3-t*.574+.057*u),taxi?.078:dark||f<2&&estate?.159:.322)
   }
   if(!taxi)grid(16,1,(u,t)=>sideGlass(u,.009+.019*t,.013),dark||estate||attrs.has('bright')?rim:matte,.293)
   if(!taxi&&(estate||dark))grid(13,1,(u,t)=>sideGlass(u,.964+.016*t,.014),dark?deck:rim,.213)
   const a=front-(utility?.121:.118)
   const y=start(a)+.076
   elm(a+.029,y-.046,j,.042,.026,.072,ebony,.024,7)
   elm(a,y,j*1.074,.045,.054,.112,dark?deck:body,.115)
   elm(a-.029,y,j*1.082,.017,.038,.091,rim,.469)
   const end=j<0?0:1
   grid(14,6,(u,v)=>cabin(end,v,u*2-1),body,.077)
   if(j<0&&(hatch||touring)){
     const v0=hatch?.122:.154
     const pane=(u,v,f,d)=>{
       const x=2*u-1,rx=Math.abs(x)**8
       return cabin(0,v0+.733*v+.049*rx*(1.-2*v),x*(.89-.079*v)*f,0,d)
     }
     grid(28,9,(u,v)=>pane(u,v,1.,.012),ebony,.052)
     grid(26,11,(u,v)=>pane(u,.009+.971*v,.978,.017),rgb(0x141c22),.082)
     grid(22,3,(u,v)=>cabin(0,.978-.054*v,.764*(u*2-1),0,.031),body,.108)
     grid(13,2,(u,v)=>cabin(0,.775+.047*v,.44*(2*u-1),0,.024),garnet,.065)
     grid(14,1,(u,v)=>cabin(0,.166+.033*u+.019*v,-.154+.914*u,0,.027),ebony,.025)
     if(hatch){
       grid(10,1,(u,v)=>cabin(0,.057+.019*v,-.377+.754*u,0,.016),rim,.517)
       grid(8,1,(u,v)=>p(-.621+.092*u,1.+.139*u,(2*v-1)*.009),ebony)
     }
   }else if(j>0||o.p!=='panel'||attrs.has('glass')){
     grid(14,6,(u,v)=>{
       const t=taxi&&j<0?.074+.808*v:.034+.912*v
       return cabin(end,t,(2*u-1)*(taxi&&j<0?.848-.049*(2*v-1)**6:.909+.025*t),0,.007)
     },j>0?rgb(0x1a2527):rgb(0x12171c),taxi?.066:tower?(j>0?.279:.091):j>0?.168:.134,j>0&&(first||second)?(u,v)=>windshield(u,v):null)
     if(j>0)for(let i=0;i<2;i++){
       grid(7,1,(u,v)=>cabin(1,.061+u*.019+v*.013,(i-1+u)*.87,0,.013),ebony)
     }
   }else grid(2,1,(u,v)=>cabin(0,v,(u-.5)*.009,0,.003),matte)
 }
 grid(12,10,(u,t)=>cabin(u,1,t*2-1),windowTop,tower?.136:.081)
 function rails(j){
   for(let i=0;i<3;i++){
     const n=.12+i*.369,a=top(n,1)
     elm(a,.994,j*.707,.059,.022,.026,matte,.02,6)
   }
   grid(15,6,(u,v)=>{
     const n=.044+.883*u,a=top(n,1),q=tau*v
     return p(a,.983+.028*cos((u-.5)*PI)+.01*cos(q),j*(.701+.024*sin(q)))
   },attrs.has('bright')?rim:reed,.187)
 }
 if(estate||attrs.has('bright')){rails(-1);rails(1)}
 if(attrs.has('rack')){
   // Pair of transverse rails visible above the foreground saloon (U0).
   for(const a of [-.346,.063]){
     for(const j of [-1,1]){
       elm(a,.978,j*.683,.039,.059,.052,ebony,.031,7)
     }
     grid(9,10,(u,v)=>p(a+.019*cos(tau*v),1.026+.016*sin(tau*v)+.014*sin(PI*u),1.79*u-.895),matte,.055)
   }
 }
 if(attrs.has('taxi')){
   // E2: the yellow light is curved from side to side, has a black
   // checker band and is carried by a transverse bar behind the screen.
   elm(-1.043,.522,0,.009,.036,.064,rim,.248)
   elm(-1.053,.522,0,.007,.029,.05,matte,.074)
   grid(9,1,(u,t)=>cabin(0,.931+t*.036,(u-.5)*.484,.004,.013),garnet)
   for(const j of [-1,1]){
     elm(.057,.974,j*.706,.042,.046,.038,ebony)
     // Two leaves follow the door seams, with the lower rear corner
     // swept forward to clear the wheel. The handles have their own relief.
     for(const rearDoor of [true,false]){
       const a=(u,v)=>rearDoor?mix(-.042,-.428+.089*max(0,1-v*1.784),u):.443-.483*u
       const door=(u,v)=>side(a(u,v),mix(.167,beltAt(a(u,v))-.003,v),j,.016)
       grid(16,9,door,body,.071,(u,v)=>{
         const start=rearDoor?182:76,end=rearDoor?296-31*max(0,1-v*1.585):181
         return sample(mix(start,end,u),98-96*v,
           .915*min(1,12*u,13*(1-u),8*v,11*(1-v)))
       })
       grid(1,12,(u,v)=>side(a(.998+.012*u,v),mix(.167,beltAt(a(.999,v)),v),j,.019),darken(skirt,.617),.021)
       const x=rearDoor?-.373:.041
       elm(x,rearDoor?.522:.483,j*1.019,.049,.013,.014,matte,.121,10)
     }
     grid(10,5,(u,v)=>side(.421-.758*u,.34+.028*v,j,.024+.009*sin(PI*v)),skirt,.08)
   }
   grid(12,8,(u,v)=>p(.057+.013*cos(tau*v),1.014+.009*sin(tau*v),1.466*u-.733),matte,.041)
   for(const i of [-1,1])elm(.051,1.022,i*.166,.012,.027,.017,matte)
   const light=rgb(0xffeb4f,1.236)
   const cap=(t,a)=>p(.051+.041*cos(a),1.04+.042*sin(a),t*.267)
   grid(12,10,(u,t)=>cap(u*2-1,t*PI),light,.016)
   grid(1,1,(u,t)=>p(.051+.082*(u-.5),1.04,(t*2-1)*.267),skirt)
   for(const j of [-1,1])grid(9,1,(u,t)=>p(.051+.041*t*cos(u*PI),1.04+.042*t*sin(u*PI),j*.267),light)
   for(let i=0;i<6;i++)for(const j of [-1,1]){
     grid(1,4,(u,t)=>{
       const a=(t*.711+.12)*PI,w=-.861+.298*i+.143*u
       return p(.051+j*.043*cos(a),1.04+.043*sin(a),w*.267)
     },ebony)
   }
 }
 if(attrs.has('roofbox')){
   elm(-.24,1.16,0,.46,.113,.481,reed,.059,14)
   elm(-.24,1.195,0,.457,.092,.482,skirt,.061,14)
   for(const a of [-.535,.043])elm(a,1.055,0,.026,.036,.694,matte,.014,8)
 }
 function runningGear(){
  // Tyres, tread, alloy rims and wheel barrels. The lip of each arch is
  // computed from the same nominal tyre radius as its contact point.
  for(const {u,v,y,j} of samples){
    const q=(f,r,d)=>at(u+cos(f)*r*m,y+m-.009+sin(f)*r*m,v+j*d)
    const section=[[-.74,.072],[-.745,.639],[-.87,.942],[-.7,.986],[0,1.01],[.745,.995],[.927,.917],[.937,.721],[.919,.633]]
    grid(22,8,(f,t,i,r)=>q(tau*f,section[r][1],section[r][0]*.107),tyre,.016)
    grid(22,1,(f,t)=>q(tau*f,mix(.593,.67,t),.104),dark?reed:rim,.199)
    grid(22,1,(f,t)=>q(tau*f,.625*t,.082),ebony)
    grid(20,1,(f,t)=>q(tau*f,.552*t,.083),dark?matte:reed,.046)
    grid(12,2,(f,t)=>q(tau*f,.174*t,.115-.011*t),skirt,.064)
    grid(12,1,(f,t)=>q(tau*f,t*.091,.123),reed,.299)
    if(focus)grid(28,4,(f,v)=>q(tau*f,.641*v,.118),matte,.088,(f,v)=>hub(.5-.484*v*cos(tau*f),.5+.484*v*sin(tau*f)))
    if(taxi){
      const front=u>0
      grid(36,6,(f,t)=>q(tau*f,.656*t,.115+.006*(1-t*t)),rim,.061,(f,t)=>
        sample((front?42:322)+(front?25:22)*t*cos(tau*f),(front?93:108)-(front?27:30)*t*sin(tau*f),.965))
    }
    const count=dark?12:attrs.has('bright')?10:7,shade=dark?rgb(0x38383a):rim
    if(!focus&&!taxi)for(let i=0;i<count;i++){
      const angle=tau*i/count
      grid(2,3,(f,t)=>q(angle+.114*t+(2*f-1)*mix(.258,.072,t),.126+.493*t,.114-.021*abs(f-.5)-.006*sin(t*PI)),shade,.175)
    }
    // Contact shadow follows the paving on uneven corners, and stays
    // local to the tyre rather than painting a black stripe on the road.
    ao.grid(5,4,(a,b)=>{
      const ex=u+.714*(a-.5),ez=v+.426*(b-.5)
      return at(ex,shoe(ex,ez)+.021,ez)
    },(a,b)=>[.636*exp(-13*((a-.5)**2+(b-.5)**2)),0,0])
  }
  ao.grid(20,10,(a,b)=>{
    const ex=l*(a-.5)*1.254,ez=w*(b-.5)*1.518
    return at(ex,shoe(ex,ez)+.017,ez)
  },(a,b)=>[.919*(1-ridge(abs(a-.5),.304,.5))*(1-ridge(abs(b-.5),.224,.5)),0,0])
 }
 runningGear()
 if(!roofed)return
 // Snow is a second surface. The windows on brushed vehicles stay
 // exposed, while the two stationary, snowed-in saloons retain a mantle.
 const scatter=(u,v)=>.004*sin(93.5*u+11*v)+.003*cos(v*53+17*u)+.0034*sin(41.3*u+49.8*v)
 grid(24,18,(u,t)=>{
   const f=2*t-1
   const extra=scatter(u,t)+.014+.028*Number(!grip)+.039*Number(dusty)
   return cabin(u,1,f,.036,extra-.011*f*f)
 },snow)
 if(dusty||grip){
   grid(16,17,(u,v)=>{
     const edge=grip?max(0,mix(.936,.404,u)+.041*sin(14*u)):1
     const a=mix(front,1,u),t=(v*2-1)*edge
     return shoulder(a,t,scatter(a,t)+.018+(dusty?.039:.002)+.005*cos(u*3))
   },snow)
 }
 for(const j of [-1,1]){
   grid(14,8,(u,t)=>{
     const ext=dusty?.095+scatter(u,t):.058
     const start=clamp(dusty?-.014:patch?.863+.04*sin(u*8+j):.886-.058*sin(u*13+j),0,1)
     return cabin(u,mix(start,1,t),j,ext*(1-.38*t),scatter(u,t)+t*(dusty?.081:.039)-.003)
   },(u,t)=>darken(snow,.778+.235*t))
   const start=dusty?.003:.88
   grid(21,11,(v,t)=>{
     const a=clamp(start+.086*sin(47*v+j)*Number(!dusty),.001,.992)
     return cabin(j===1?1:0,mix(a,1,t),2*v-1,.034,scatter(v,t)+.015+t*(dusty?.062:.027))
   },snow)
   if(dusty)for(let i=0;i<3;i++)elm(-.592+i*.534,.606,j*.964,.25,.044,.066,salt,.009,8)
 }
}
function finish(glassMap,ledger,night,body16=ledger,swan=false){
 const mat=new T.MeshStandardMaterial({roughness:.64,metalness:.029,side:T.DoubleSide,vertexColors:true})
 mat.customProgramCacheKey=()=>swan?'Cihelná coachwork':'Praha coachwork'
 mat.onBeforeCompile=s=>{
   s.uniforms.streetView={value:glassMap}
   s.uniforms.coating={value:ledger}
   s.uniforms.body16={value:body16}
   s.uniforms.afterDark=night
   s.vertexShader='attribute vec3 film;varying vec3 cabinUV;varying vec2 paint;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\npaint=uv;cabinUV=film;')
   s.fragmentShader='uniform sampler2D body16;uniform sampler2D coating; varying vec3 cabinUV;varying vec2 paint;uniform sampler2D streetView;uniform float afterDark;\n'+
     s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 dir=normalize(vViewPosition);
      float rim=1.-clamp(abs(dot(normal,dir)),0.,1.);
      vec3 bounced=inverseTransformDirection(reflect(-dir,normal),viewMatrix);
      ${swan?streetPaint:`vec2 sampleUV=vec2(atan(bounced.z,bounced.x)*.15915494,
        (.5-.316*asin(clamp(bounced.y,-1.,1.))+paint.y)*.2);
      vec3 lookup=texture2D(streetView,sampleUV).rgb;`}
      float ground=dot(lookup,vec3(.229,.629,.142));
      lookup=mix(lookup,vec3(.708,.849,1.05)*ground,smoothstep(.1,.161,paint.x)*.676);
      vec3 surface=texture2D(coating,cabinUV.xy).rgb;
      if(cabinUV.x<0.)surface=texture2D(body16,vec2(-cabinUV.x,cabinUV.y)).rgb;
      float lum=dot(outgoingLight,vec3(.291,.594,.115));
      surface*=mix(1.018,.217,afterDark)*(.947+lum*.082);
      outgoingLight=mix(outgoingLight,surface,cabinUV.z);
      float weight=paint.x*(.581+1.352*pow(rim,2.44));
      outgoingLight=outgoingLight*(1.-min(.842,weight))+
        lookup*weight*mix(vec3(.93,.96,.99),vec3(.131,.16,.225),afterDark);
      #include <opaque_fragment>`)
 }
 return mat
}
function contact(){
 const mat=new T.MeshBasicMaterial({
   vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 })
 mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
    'diffuseColor.a=clamp(vColor.r,0.,1.);outgoingLight=vec3(.004,.003,.009);\n#include <opaque_fragment>')
 }
 return mat
}
export function vehicles(list,walk,material,shadow){
 const b=batch(),ao=batch()
 for(const o of list)car(b,ao,o,walk)
 const mesh=b.mesh(material,'parked'),cast=ao.mesh(shadow,'contact')
 mesh.castShadow=mesh.receiveShadow=true
 const g=new T.Group()
 g.userData.cars=list.length
 g.add(mesh,cast)
 return g
}
export const inventory=()=>rows
export const inventory19=()=>august
export const vehiclesFor=ref=>years[seasonOf(ref)]??[]
export async function parking(parent,q,state){
 const tl=new T.TextureLoader()
 const [image,ledger,local,body16]=await Promise.all([environment,finishMap,streetGlass,quarter].map(src=>tl.loadAsync(src)))
 body16.flipY=false;body16.colorSpace=T.SRGBColorSpace;body16.anisotropy=8
 ledger.flipY=false
 ledger.colorSpace=T.SRGBColorSpace;ledger.anisotropy=8
 for(const view of [image,local]){
   view.colorSpace=T.SRGBColorSpace
   view.flipY=false
   view.wrapS=T.RepeatWrapping
 }
 const material=finish(image,ledger,state.night),contactMat=contact()
 const mostecka=finish(local,ledger,state.night,body16)
 const group=new T.Group()
 group.name='Praha · parked traffic'
 parent.add(group)
 // Build just the requested period. Free flight does not load the
 // park geometry until an actual source lens for the street is visited.
 const sets=new Map()
 let season=-1
 function update(camera){
   const key=seasonOf(trafficDate(camera))
   if(key===season)return
   season=key
   if(key>=0&&!sets.has(key)){
     const g=key>=6
      ?vehicles(years[key],state.bankStreet.walk,finish(state.bankStreet.mirror,ledger,state.night,ledger,true),contactMat)
      :vehicles(years[key],q.walk,key>=3?mostecka:material,contactMat)
     g.name=['leden 2010','květen 2019','červen 2021','Mostecká · srpen 2019','Malostranské náměstí · říjen 2016','Malostranské náměstí · září 2012','Cihelná · soumrak','Cihelná · den'][key]
     sets.set(key,g)
     group.add(g)
   }
   for(const [i,g] of sets)g.visible=key===i
 }
 return {update,dispose(){image.dispose();local.dispose();ledger.dispose();body16.dispose()}}
}
