// Two open tour cars in V72 and a later, broadside car in V157.
// The bonnet, glass, chrome rims and seats follow the visible outlines.
// Wheel contact points are independent of the inferred wheelbase. The
// undercarriage and the far trim are construction estimates.
import * as T from 'three'
import {brush,tau,lerp,white,seq} from './moulding.js'
import ledger from './tower_street.json'

const {cos,sin,abs,max,min,PI}=Math
const sides=[-1,1],tyre=0x15141b,dark=0x201c21,chrome=0xadb1be,steel=0x596270
const rows=ledger.vehicles.map(([ref,x,z,bearing,L,W,H,R,A,B],index)=>({
  ref,x,z,bearing,L,W,H,R,A,B,index,c:cos(bearing),s:sin(bearing)
}))
export function coachTop(x,z,key,pad=0){
  if(x< -570||x> -543||z< -140.6||z> -135.7)return -Infinity
  for(const q of rows){
    if(q.ref!==key||q.y==null)continue
    const dx=x-q.x,dz=z-q.z,u=dx*q.c+dz*q.s,v=dz*q.c-dx*q.s
    if(u>-.553*q.L-pad&&u<.535*q.L+pad&&abs(v)<.558*q.W+pad)
      return q.y+q.H+(q.index===1?.455:.159)
  }
  return -Infinity
}

// A rigid tangent frame above the surveyed carriageway. Do not deform
// the chassis over a change of crossfall or across a stone joint.
export function setRoad(q,walk){
  const {x,z,A,B,c,s,W}=q
  q.X=(u,v)=>x+c*u-s*v
  q.Z=(u,v)=>z+s*u+c*v
  const grade=(u,v)=>walk(q.X(u,v),q.Z(u,v))
  const a=.433*W
  const wheels=[]
  const sample=u=>{
    const left=grade(u,-a),right=grade(u,a)
    wheels.push([u,-a,left],[u,a,right])
    return [(left+right)*.5,(right-left)/W/.866]
  }
  const [y0,g0]=sample(-A),[y1,g1]=sample(B)
  const pitch=(y1-y0)/(A+B),roll=(g0+g1)*.5
  q.y=y0+A*pitch
  const Y=(u,v)=>q.y+pitch*u+roll*v
  q.point=(u,h,v=0)=>[q.X(u,v),Y(u,v)+h,q.Z(u,v)]
  q.wheels=wheels.map(([u,v,h])=>[u,v,h-Y(u,v)])
  return q
}
const buildRows=walk=>rows.map(q=>setRoad(q,walk))
export function passengers(walk){
  const [red,pale]=rows.every(q=>q.point)?rows:buildRows(walk)
  const on=(q,u,v,floor,kind,scale,yaw,coat,shade,seated)=>{
    const [x,y,z]=q.point(u*q.L,floor,v*q.W)
    return {x,y,z,yaw:PI*.5-q.bearing+yaw,kind,scale,coat,shade,trousers:.43,
      floorY:y,aboard:true,sceneDate:'crown72',room:null,square:null,id:null,
      seated,stopped:true,offset:2.361+q.index}
  }
  return [on(red,.016,-.192,.249,1011,.88,.036,0xc8b1ad,.911,true),
    {...on(pale,.048,.227,.363,51,.91,-1.369,0x1b3978,.981,false),dye:.957}]
}

function block(b,f,a,c,y,t,z,w,col){
  const p=(i,j,k)=>f(i?c:a,j?t:y,k?w:z)
  for(const k of [0,1]){
    b.quad(p(0,0,k),p(1,0,k),p(1,1,k),p(0,1,k),col)
    b.quad(p(0,k,0),p(0,k,1),p(1,k,1),p(1,k,0),col)
    b.quad(p(k,0,0),p(k,1,0),p(k,1,1),p(k,0,1),col)
  }
}
function bulb(g,p,x,y,z,a,b,c,col,n=12){
  g.grid(n,7,(u,v)=>{
    const r=(v-.5)*3.096
    return p(x+a*cos(r)*cos(tau*u),y+b*sin(r),z+c*cos(r)*sin(tau*u))
  },col)
}
function rolling(m,q){
  const {point:p,R,W}=q
  for(const [x,d,gap]of q.wheels){
    const k=Math.sign(d)
    const wheel=(theta,r,s)=>p(x+cos(theta)*r,R+gap+sin(theta)*r,d+k*s)
    const ring=(chart,g,col,n=32)=>{
      g.grid(n,chart.length-1,(u,v,i,j)=>{
        const [r,z]=chart[j]
        return wheel(u*tau,r*R,z)
      },col)
    }
    ring([[.616,-.077],[.812,-.098],[.946,-.089],[1,-.061],[1,.062],[.969,.087],[.902,.098],
      [.86,.099],[.83,.096],[.68,.088],[.632,.079]],m.body,tyre)
    ring([[.022,-.076],[.598,-.075],[.628,.061],[.682,.086],[.674,.096],[.611,.098],[.531,.071],[.19,.069],[.012,.093]],m.body,0x2d2a2b)
    ring([[.661,.092],[.666,.099],[.631,.103],[.595,.091]],m.trim,chrome)
    ring([[.216,.08],[.245,.102],[.208,.123],[.113,.141],[.013,.145]],m.trim,steel,20)
    for(let j=0;j<16;j++){
      m.trim.pinch(wheel(tau*j/16,.205*R,.106),wheel(tau*(j+.62)/16,.622*R,.091),.009,.006,steel,4)
      m.trim.pinch(wheel(tau*j/16,.205*R,.106),wheel(tau*(j-.68)/16,.622*R,.091),.005,.004,0x818596,4)
    }
    // Compound curved mudguards, with rolled outer lips.
    const fore=x>0,lo=fore?.22:-.35,hi=fore?PI+.297:PI+.231
    const path=(t,v)=>{
      const a=lerp(lo,hi,t)
      const r=R+.057+.034*sin(v*PI)+.041*sin(a)-.021*Math.pow(v,4)
      const toe=(fore?max(0,t-.745):max(0,.24-t))
      return p(x+1.176*r*cos(a)+(fore?-1:1)*toe*.878,
        R+gap+r*sin(a)-toe*.094,d+k*(-.218+.35*v))
    }
    m.body.grid(26,6,path,m.paint)
    m.body.pipe(seq(26,t=>path(t,1)),.017,m.edge,6)
    m.body.pipe(seq(26,t=>path(t,.074)),.023,dark,5)
    // Turn the rolled edge into the toe of the running board.
    const arc=fore?1:0,station=x+(fore?-1:1)*R*1.37
    m.body.grid(4,6,(u,v)=>{
      const e=path(arc,v),n=p(station,(q.index===1?.35:q.index===0?.245:.291)+.054,
        d+k*(-.21+.35*v))
      return e.map((c,i)=>lerp(c,n[i],u)+Number(i===1)*.019*sin(PI*u))
    },m.paint)
    const edge=path(fore?1:0,.96)
    m.body.pinch(edge,p(x+(fore?-1:1)*R*1.79,.272,d+k*.145),.021,.026,m.paint)
  }
  for(const u of [-q.A,q.B]){
    m.body.pinch(p(u,R,-.43*W),p(u,R,.43*W),.049,.049,0x312c2e,8)
  }
}

function seats(m,q){
  const {L,H,W,point:p}=q
  const red=q.index===0?0xaa1f29:0xbc1721
  const pad=q.index===0?.245:q.index===1?.35:.291
  const deck=pad+.387
  for(const [u,v] of [[-.403,.914],[-.069,.935]]){
    const x=L*u,h=H*v,w=.343*W
    block(m.body,p,x,x+.433,deck-.115,deck,-w,w,red)
    m.body.grid(24,5,(a,t)=>{
      const z=(2*a-1)*w
      return p(x+t*.439,deck+.014+.032*sin(t*PI)+.009*cos(PI*a*22),z)
    },red)
    // Rounded red bench back with stitched recesses and two headrests.
    for(const sign of sides){
      const wrap=(a,t)=>{
        const ht=lerp(deck-.114,h-.173,t)
        const rolls=.014+.018*(1.-cos(22*PI*a))
        return p(x+.064-.103*t+sign*(.031+rolls),
          ht-.101*t**6*Math.pow(abs(2*a-1),8),(2*a-1)*w)
      }
      m.body.grid(33,6,wrap,sign<0?0x731324:red)
      m.body.pipe(seq(26,a=>wrap(a,1)),.013,0xcf3f43,6)
      m.body.pipe(seq(6,t=>wrap(1,t)),.021,red,5)
      if(sign>0)for(const side of sides){
        const z=w*.55*side
        bulb(m.body,p,x-.03,h-.187,z,.064,.178,.138,red)
        m.body.pinch(p(x,h-.25,z),p(x-.031,h-.104,z),.044,.055,red,5)
      }
    }
    for(let j=0;j<=10;j++){
      const z=(j/5-1)*w
      m.body.pipe([p(x+.114,deck,z),p(x+.067,(deck+h)*.5-.089,z),p(x+.015,h-.181,z)],.0046,0x731c26,4)
    }
  }
}

function passengerBox(m,q){
  const {point:p,H,W,L,index}=q,bright=index===1
  const floor=[.245,.35,.291][index]
  const sill=[.713,.689,.704][index]
  const front=[.18,.21,.174][index]
  const width=bright?.441:.417
  // Side mouldings run level with the sill. The ends narrow to clear
  // the rear arches and to meet the stationary scuttle.
  const box=(u,t,k,out=0)=>{
    const x=lerp(-.47,front,u)
    const turn=max(0.,1.-u*7)
    const end=max(0.,u*11-10)
    const radius=width-.054*(1.-t)**2-.029*turn*turn-.027*end
    return p(x*L,lerp(floor+.033,sill*H,t),k*(W*radius+out))
  }
  const {body:b,paint:color,edge}=m
  block(b,p,-.464*L,front*L,floor-.052,floor+.04,-W*.382,W*.382,dark)
  for(const k of sides){
    const wall=(u,v)=>box(u,v,k)
    b.grid(22,7,wall,color)
    b.grid(19,4,(u,v)=>box(u,v,k,-.044),0x301f28)
    b.grid(22,2,(u,v)=>box(u,1,k,-v*.045),dark)
    b.pipe(seq(24,u=>wall(u,1)),.028,0x1e1a1d,7)
    b.pipe(seq(22,u=>box(u,.968,k,.003)),.007,edge)
    b.pipe(seq(22,u=>box(u,.108,k,.003)),.019,edge)
    // Visible door edges and two round swivelling catches.
    for(const x of [-.391,-.062,front-.02]){
      const u=(x+.47)/(front+.47)
      b.pipe(seq(8,t=>box(u,.13+t*.83,k,.001)),.005,0x411720,4)
      if(x!==-.391)for(const v of [.226,.88]){
        m.trim.pinch(box(u,v-.044,k,.011),box(u,v+.036,k,.011),.012,.012,steel,6)
      }
    }
    for(const x of [-.331,.013]){
      const a=x*L,z=width*W*k,y=sill*H-.082
      bulb(m.trim,p,a,y,z,.035,.049,.021,chrome)
      m.trim.pipe([p(a,y,z),p(a+.02,y,z+.037*k),p(a+.112,y+.009,z+.043*k)],.012,steel,7)
    }
    const v0=-q.A+q.R*1.13,v1=q.B-q.R*1.074
    block(b,p,v0,v1,floor-.018,floor+.066,k*.342*W,k*.522*W,edge)
    for(const d of [.44,.47,.496])
      b.pinch(p(v0,floor+.066,k*W*d),p(v1,floor+.066,k*W*d),.008,.008,tyre)
    m.trim.pinch(p(v0,floor+.032,.522*W*k),p(v1,floor+.032,.522*W*k),.015,.015,steel)
  }
  for(const u of [0,1])b.grid(9,6,(a,t)=>{
    const [x,h,d]=box(u,t,1)
    return [x,h,d].map((v,i)=>lerp(box(u,t,-1)[i],v,a))
  },color)
  block(b,p,(front-.061)*L,(front+.016)*L,.398*H,sill*H,-.351*W,.351*W,0x311916)
  // Folded black canvas and the stacked bows at the rear.
  for(let j=0;j<4;j++){
    const hoop=(t,v)=>{
      const a=(t*2-1),u=(-.49+.073*abs(a)**6+.028*v)*L
      return p(u,H*(sill+.016*j-.009*cos(PI*a))+.02*sin(PI*v),a*W*(.439+.014*v))
    }
    b.grid(20,4,hoop,j%2===0?0x1e181e:0x151219)
    b.pipe(seq(22,t=>hoop(t,0)),.021,j%2?0x2b2021:0x201b21)
  }
  // Safety hoop. Made from bent tube, including its two exposed sockets.
  const top=H*1.039,leg=W*(bright?.391:.376)
  const arch=(d,y)=>p(L*(-.065+.039*(y-H*sill)/(top-H*sill)),y,d)
  const rail=[arch(-leg,H*(sill-.101))]
  for(const k of sides)rail.push(...seq(9,t=>{
    const a=(k===1?t:1-t)*PI/2
    return arch(k*(leg-.146+.146*sin(a)),top-.146+.146*cos(a))
  }))
  b.pipe([...rail,arch(leg,H*(sill-.101))],.035,0x18161d,9)
  for(const k of sides)b.pinch(arch(leg*k,H*sill-.02),arch(leg*k,H*sill+.075),.045,.039,dark,9)
}
function screen(m,q){
  const {H,W,L,point:p,index}=q,pale=index===1
  const base=[.18,.21,.174][index],top=[.178,.204,.174][index]
  const pos=(u,t,d=0)=>p(lerp(base,top,t)*L+d,H*lerp(.705,1,t),(u*2-1)*W*lerp(.398,.382,t))
  const frame=pale?steel:m.paint
  m.glass.grid(2,2,(u,v)=>pos(u,v),0x9eb1b3)
  for(const i of [0,1]){
    m.body.pinch(pos(i,0),pos(i,1),.029,.023,frame,7)
    m.body.pinch(pos(0,i),pos(1,i),.021,.021,frame,8)
    m.body.pinch(pos(0,i?.978:.081),pos(1,i?.978:.081),.016,.016,dark,6)
    m.body.pinch(pos(i,.694),pos(i,.88),.018,.018,steel,5)
    const k=i?1:-1
    m.trim.pipe([pos(i,.739),pos(i,.755,-.021),p((top-.037)*L,H*.96,k*.478*W)],.008,chrome)
    bulb(m.body,p,(top-.037)*L,H*.96,k*.478*W,.028,.074,.049,dark,9)
  }
  if(pale){
    // Flat front sign in the 2015 plate. Text is only legible here.
    m.print.grid(4,3,(u,v)=>pos(lerp(.967,.035,u),lerp(.918,.097,v),.032),white,'tour')
    m.body.grid(4,3,(u,v)=>pos(u,lerp(.085,.925,v),.03),0xcbcdd3)
  }else m.body.grid(6,2,(u,v)=>pos(u,1.-v*.156,.007),m.paint)
  const x=L*(base-.081),h=H*.721,z=-W*.177
  const wheel=(t,r=.182)=>p(x-.548*r*cos(t*tau),h+.837*r*cos(t*tau),z+r*sin(t*tau))
  m.body.pipe(seq(24,t=>wheel(t)),.016,0x251518,7)
  for(let j=0;j<3;j++)m.trim.pinch(wheel(j/3,0),wheel(j/3),.015,.009,steel)
  m.body.pinch(wheel(0,0),p(x+.21,h-.23,z),.035,.032,dark,8)
}

function motor(m,q){
  const {L,H,W,point:p,index}=q
  const pale=index===1,fore=pale?.417:.405
  const rear=pale?.21:.18,high=pale?.725:.688
  // Convex bonnet and recessed front, with the slats individually
  // modelled. The rear is wider and joins the cowl behind the lamps.
  const rim=(t,u,dr=0,dx=0)=>{
    const a=t*tau,cs=cos(a),sn=sin(a),S=v=>Math.sign(v)*abs(v)**.611
    const r=lerp(.383,.199,u)*W
    const h=lerp(.733,high,u)*H,lo=lerp(.291,.191,u)*H
    return p(L*lerp(rear-.01,fore,u)+dx,
      lerp(lo,h,.5+.5*S(cs))+dr*cs,r*S(sn)+dr*sn)
  }
  m.body.grid(44,6,(t,u)=>rim(t,u),m.paint)
  m.body.grid(22,4,(u,v)=>rim(lerp(-.5,.5,v)*u,0),m.paint)
  const at=(a,b,u)=>rim(a,b,u)
  for(const k of sides){
    m.body.grid(2,7,(u,v)=>p((rear-.039*u+.005)*L,lerp(.218,.694,v)*H,k*W*(.382+.034*u)),m.paint)
    m.body.grid(8,2,(u,v)=>p((rear+.044*v)*L,lerp(.197,.403,u)*H,k*W*(.384-.077*v)),m.paint)
  }
  m.trim.pipe(seq(44,t=>at(t,1,.01)),.033,chrome,7)
  m.trim.pipe(seq(44,t=>rim(t,1,-.033,.019)),.012,steel,6)
  const mid=H*(high+.191)*.5,dy=H*(high-.191)*.5
  const gf=(u,v,dx)=>{
    const z=u*(.199*W)
    return p(fore*L+dx,mid+v*dy*max(0,1-abs(u)**3.28)**.305,z)
  }
  m.body.grid(22,7,(u,v)=>gf(u*2-1,v*2-1,-.004),0x1a1a1b)
  for(let j=-16;j<=16;j++){
    const z=.947*j/16
    m.trim.pinch(gf(z,-.94,.008),gf(z,.94,.008),.0049,.0049,steel,4)
  }
  m.trim.pipe(seq(15,t=>gf(t*1.923-.962,-.243,.037+.02*sin(PI*t))),.018,chrome,6)
  m.trim.pinch(gf(0,.986,.02),gf(0,1.116,.02),.018,.024,steel,7)
  bulb(m.trim,p,fore*L,H*high+.047,0,.046,.011,.042,steel)
  for(const k of sides){
    m.body.pipe(seq(6,v=>rim(k*.176,v,.006)),.006,dark)
    for(let i=0;i<13;i++){
      const u=.234+i*.039
      for(const [r,off,c] of [[.006,0.,0x331d27],[.009,-.012,m.paint]]){
        m.body.pipe(seq(4,t=>rim((.227+.092*t)*k,u,.002,off)),r,c,5)
      }
    }
    for(const size of [0,1]){
      const x=(size?.486:pale?.445:.446)*L
      const h=(size?.308:.489)*H
      const z=(size?.352:pale?.254:.267)*W*k
      const a=size?.073:.113
      m.trim.pinch(p(x-.098,h-.13,z),p(x,h-.034,z),.023,.019,steel)
      m.trim.pinch(p(x-.052,h,k*.121*W),p(x-.052,h,z),.021,.019,steel)
      bulb(m.trim,p,x-.068,h,z,.164* (size?.55:1),a,a,steel,16)
      m.trim.pipe(seq(20,t=>p(x,h+cos(t*tau)*a,z+sin(t*tau)*a)),.015,chrome,7)
      bulb(m.trim,p,x+.017,h,z,.039,.941*a,.941*a,0xd6e3ef,15)
      bulb(m.body,p,x+.053,h+.024,z,.012,.014,.027,0xf4f2e6,8)
    }
    m.body.pinch(p(.311*L,.246*H,k*.192*W),p(.473*L,.188*H,k*.304*W),.042,.038,dark)
    m.body.pinch(p(-.398*L,.317*H,k*.194*W),p(-.505*L,.236*H,k*.33*W),.031,.026,dark)
  }
  for(const end of sides){
    const y=end>0?.195*H:.234*H
    const bumper=(t,h)=>p(L*(end>0?.47:-.511)-end*.148*t*t,y+h,t*W*.48)
    for(const h of [-.043,.043])
      m.trim.pipe(seq(16,t=>bumper(2*t-1,h)),.016,chrome,6)
    for(const k of sides)m.trim.pinch(bumper(k,-.043),bumper(k,.043),.016,.016,chrome,6)
    const a=end>0?.472*L:-.511*L
    // Blank number plate. No identifiers are kept.
    block(m.body,p,a,a+.021*end,y-.065,y+.065,-.241,.241,0xcac9c2)
  }
}
function contact(q,group,walk){
  const {L,W,X,Z,A,B}=q
  const plane=new T.PlaneGeometry(1,1,30,12)
  const vertex=plane.attributes.position
  for(let i=0;i<vertex.count;i++){
    const u=vertex.getX(i)*L*1.213,v=vertex.getY(i)*W*1.68
    const x=X(u,v),z=Z(u,v)
    vertex.setXYZ(i,x,walk(x,z)+.013,z)
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1.49,polygonOffsetUnits:-3,
    uniforms:{axles:{value:new T.Vector2(-A/(L*.6065),B/(L*.6065))}},
    vertexShader:'varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec2 axles;varying vec2 st;void main(){
      vec2 r=abs(st);
      float a=(1.-smoothstep(.577,1.,r.x))*(1.-smoothstep(.432,.893,r.y));
      float x=min(abs(st.x-axles.x),abs(st.x-axles.y));
      float tyre=exp(-77.*x*x-33.*(r.y-.516)*(r.y-.516));
      gl_FragColor=vec4(.003,.002,.007,min(.956,.907*a+.386*tyre));
    }`
  })
  const mesh=new T.Mesh(plane,mat)
  mesh.name='tour · contact '+q.index
  group.add(mesh)
}
// One local horizon per car, from the empty street rendered at belt height.
// Rotate the reflected direction back into survey coordinates, never attach
// the photograph or reflections to the camera.
function reflectSite(mat,probe,night,key){
  if(!probe)return
  mat.customProgramCacheKey=()=>'tower-'+key
  mat.onBeforeCompile=s=>{
    s.uniforms.place={value:probe}
    s.uniforms.dusk=night
    s.vertexShader='varying float placeRow;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nplaceRow=uv.x;')
    const strength={
      glass:'float k=.544+.293*rim;diffuseColor.a=.171+.49*pow(rim,2.);',
      body:`float red=max(diffuseColor.r,diffuseColor.b);
        float gloss=smoothstep(.038,.169,red);
        float k=mix(.002,.022,gloss)+.121*gloss*pow(rim,3.);`,
      trim:`float k=mix(.357,.89,smoothstep(.172,.595,diffuseColor.b));
        float lens=smoothstep(.639,.831,diffuseColor.b);
        glaze*=.577+.695*smoothstep(.137,.423,diffuseColor.b)+lens*1.9;
        glaze+=lens*.103*vec3(.71,.833,1.);`
    }[key]
    s.fragmentShader='uniform sampler2D place;uniform float dusk;varying float placeRow;\n'+s.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec3 look=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-look,normal),viewMatrix);
        float rim=1.-clamp(abs(dot(look,normal)),0.,1.);
        vec2 st=vec2(atan(ray.z,ray.x)*.15915494,
          (clamp(.5-.31831*asin(clamp(ray.y,-1.,1.)),.018,.982)+placeRow)/3.);
        vec3 glaze=texture2D(place,st).rgb;
        ${strength}
        glaze*=mix(vec3(.94,.973,1.064),vec3(.104,.136,.227),dusk);
        outgoingLight=mix(outgoingLight,glaze,k);
        #include <opaque_fragment>`)
  }
}
export function installCars(walk,sheet,map,probe,night){
  const base={vertexColors:true,side:T.DoubleSide}
  const materials={
    body:new T.MeshPhongMaterial({...base,specular:0x30272c,shininess:53}),
    trim:new T.MeshPhongMaterial({...base,specular:0xf5f8fc,shininess:76}),
    print:new T.MeshLambertMaterial({...base,map}),
    glass:new T.MeshPhongMaterial({...base,transparent:true,opacity:.241,
      depthWrite:false,specular:0xa9d3f3,shininess:93})
  }
  for(const key of ['body','trim','glass'])reflectSite(materials[key],probe,night,key)
  for(const q of buildRows(walk)){
    const group=sheet(q.ref)
    const m={body:brush(),trim:brush(),glass:brush(),print:brush(),
      paint:[0x77101c,0xe2e6ee,0xab1521][q.index],edge:[0x521222,0xc7bec4,0x84141a][q.index]}
    rolling(m,q)
    seats(m,q)
    passengerBox(m,q)
    screen(m,q)
    motor(m,q)
    contact(q,group,walk)
    for(const [key,mat] of Object.entries(materials)){
      const g=m[key].finish()
      if(!g)continue
      if(key!=='print'){
        const a=g.getAttribute('uv')
        for(let j=0;j<a.count;j++)a.setX(j,q.index)
      }
      const mesh=new T.Mesh(g,mat)
      mesh.castShadow=mesh.receiveShadow=key!=='glass'
      mesh.name='tour · '+key+' '+q.index
      group.add(mesh)
    }
  }
}
