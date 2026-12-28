import * as T from 'three'
import bodies from './jambs.bin'
import opening from './opening.json'
import {line,crown} from '../stone.js'

// The local axes are U across the V20 glass, Y up and D toward the viewer
// from the wall. Half-millimetre storage, a single draw for all levels.
// A position can have several texture coordinates, but only one normal.
export function installJambs(group,mats){
  const h=new DataView(bodies.buffer,bodies.byteOffset,bodies.byteLength)
  const [n,m,f,split,first]=[0,1,2,3,4].map(i=>h.getUint32(4*i,true))
  if(!n||n>=65536||20+7*n+6*(m+f)!==bodies.byteLength)throw Error('Invalid V20 survey')
  const words=(p,q)=>new Uint16Array(bodies.buffer,bodies.byteOffset+20+6*p,q*3)
  const packed=words(0,n),coords=words(n,m),tri=words(n+m,f)
  const offset=20+6*(n+m+f)
  const src=new Float32Array(3*n),sets=new Uint16Array(f*3),index=new Uint32Array(f*3)
  for(let i=0;i<3*n;i+=3){
    src[i]=150.684-.0005*packed[i+2]
    src[i+1]=.0005*packed[i+1]
    src[i+2]=.0005*packed[i]-6
  }
  for(let i=0;i<f*3;i++){
    index[i]=tri[i]+(i<3*first?0:split)
    sets[i]=coords[index[i]*3]
  }
  const raw=new T.BufferGeometry()
  raw.setAttribute('position',new T.BufferAttribute(src,3))
  raw.setIndex(new T.BufferAttribute(sets,1))
  raw.computeVertexNormals()
  const normals=raw.getAttribute('normal').array
  const xyz=new Float32Array(3*m),normal=new Float32Array(3*m)
  const clr=new Float32Array(3*m),uv=new Uint16Array(2*m)
  for(let i=0;i<m;i++){
    const v=3*i,p=coords[v]
    const lux=bodies[offset+p]/190
    const high=1+.82*T.MathUtils.smoothstep(src[3*p+1],10.,17.)
    for(let d=0;d<3;d++){
      xyz[v+d]=src[3*p+d]
      normal[v+d]=normals[3*p+d]
      clr[v+d]=lux*lux*high*2.14
    }
    uv[2*i]=coords[v+1]
    uv[2*i+1]=65535-coords[v+2]
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index,1))
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.BufferAttribute(normal,3))
  g.setAttribute('color',new T.BufferAttribute(clr,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,mats.jambLight)
  mesh.name='《启示录》· 两列斜壁上的石像'
  group.add(mesh)
}
const north=[6.93,10.512,14.287,17.715,21.23,24.915]
const south=[6.954,10.532,14.106,17.642,21.23,24.915]
const rise=7.12,r=opening.width*.5,R=.5*(r+rise*rise/r)
const bottom=opening.sill,start=bottom+23.7-rise
const lineR=R+5.088-r
const shoulder=start+Math.acos((R-r)/lineR)*lineR
const tilt=26*Math.PI/180,ct=Math.cos(tilt),st=Math.sin(tilt)
const ash=0x948476,pale=0xb9a994,foot=0x726253,dark=0x544335
const mix=(a,b,t)=>a+(b-a)*t
export function surround(k,point){
  for(const s of [-1,1]){
    // Sweep the splayed section, keeping the recess clear behind the
    // bodies and the soffit. All paths converge on the same mitre.
    const g=(offset,y,d)=>{
      const r0=R+offset
      const bend=Math.max(0,y-start)/lineR
      const ease=Math.max(0,1-(shoulder-y)/2.55)
      const a=bend+ease*(Math.acos((R-r)/r0)-(shoulder-start)/lineR)
      return point(s*(r0*Math.cos(a)+r-R),Math.min(start,y)+r0*Math.sin(a),1.28+d)
    }
    function pillar([p,d,h],[u,z,y],col){
      const span=Math.hypot(u-p,z-d)
      for(const upper of [false,true])k.grid('stone',2,upper?34:6,(a,t)=>{
        const Y=upper?mix(start,shoulder,t):mix(mix(h,y,a),start,t)
        return [...g(mix(p,u,a),Y,mix(d,z,a)),span*a/2.06,Y*.351,.78]
      },col)
    }
    const skin=[[0,opening.z-1.28],[.079,-.431],[.162,-.416],[.29,-.392],[.543,-.303],
      [.673,-.205],[.718,-.021],[.623,0]].map(([p,d])=>[p,d,bottom-Math.min(.623,p)])
    for(let j=1;j<skin.length;j++)pillar(skin[j-1],skin[j],j<=2?foot:j>6?ash:dark)
    const rib=(path,r,col,n=7)=>k.rib('stone',path,r,col,n)
    for(const [offset,d,r0,col] of [[.011,-.462,.062,foot],[.044,-.392,.031,pale],
      [.034,-.339,.042,ash],[.695,-.091,.086,ash],[.727,.002,.07,pale],
      [.798,.019,.039,ash],[.864,.031,.095,foot],[.981,.022,.065,pale]]){
      const base=bottom-(bottom-4.4231)*Math.min(1,(d+1.28-opening.z)/.647)
      rib([g(offset,base-.036,d),...line(39,t=>g(offset,mix(start,shoulder,t),d))],r0,col,9)
    }
    // The hand-carved plinth is part of each statue. These separate
    // supports taper down to a pendant canopy over the preceding level.
    const rows=s===-1?north:south
    function niche(y,x,l,d){
      return g(5.088-r+x*ct-st*d,y+l,-.126+x*st+ct*d)
    }
    for(let j=0;j<6;j++){
      const y=rows[j],drop=j===0?.736:[0,1.079,1.283,1.152,1.203,1.257][j]
      const pt=(x,h,d)=>niche(y,x,h*drop,d)
      const radius=(u,r)=>{
        const n=u*8,a=(Math.floor(n)-.5)*Math.PI/4,b=a+Math.PI/4,t=n%1
        return [r*mix(Math.sin(a),Math.sin(b),t),r*mix(Math.cos(a),Math.cos(b),t)-.009]
      }
      const post=(u,r,h)=>{const [x,d]=radius(u,r);return pt(x,h,d)}
      const fillet=(path,tint)=>{
        for(let i=1;i<path.length;i++){
          const [h,p]=path[i-1],[l,q]=path[i]
          k.grid('stone',8,1,(u,v)=>[...post(u,mix(p,q,v),mix(h,l,v)),u*.62,(v*.1+i)*.076,.72+.176*v],tint)
        }
      }
      fillet([[-.007,.015],[.004,.278],[-.026,.317],[-.064,.321],[-.084,.269],
        [-.114,.242],[-.132,.295],[-.157,.266]],pale)
      if(!j){
        fillet([[-.157,.266],[-.266,.204],[-.547,.228],[-.754,.133],[-.863,.179],[-.929,.084],[-1,.003]],ash)
        for(let i=-2;i<=2;i++){
          const a=i/8
          rib([post(a,.236,-.167),post(a+.019,.278,-.341),post(a,.236,-.495),
            post(a-.017,.158,-.704),post(a,.139,-.827)],.046,pale,8)
          rib([post(a+.051,.192,-.261),post(a+.046,.241,-.432),
            post(a+.038,.209,-.556),post(a,.218,-.593)],.031,ash,7)
        }
      }else{
        fillet([[-.157,.266],[-.25,.228],[-.302,.219],[-.42,.198],[-.845,.175],[-.891,.181],[-.907,.012]],foot)
        fillet([[-.636,.215],[-.666,.252],[-.69,.224],[-.714,.21]],ash)
        for(let i=-2;i<=2;i++){
          const a=(i+.5)/8
          rib([post(a,.257,-.187),post(a,.233,-.73),post(a,.218,-.9)],.026,pale,7)
          rib([post(a,.238,-.701),post(a,.22,-.835)],.042,ash)
          rib([post(a,.218,-.835),post(a,.224,-.943)],.026,pale)
          rib([post(a,.224,-.938),post(a,.223,-1.)],.014,pale)
          for(const n of [-1,1]){
            const cusp=line(6,u=>post(a+(1+n*u)/16,.239-.007*u,-.296-.244*crown(u,1,1.56)/1.56))
            rib(cusp,.017,pale,6)
          }
          rib([post(a+.0625,.237,-.477),post(a+.0625,.271,-.614)],.023,ash)
          rib([post(a+.0625,.224,-.546),post(a+.0625,.219,-.792)],.023,ash)
          rib([post(a+.0625,.219,-.778),post(a+.0625,.21,-.916)],.014,pale)
          rib(line(7,t=>post(a+.036+.046*t,.22,-.269+.09*Math.sin(Math.PI*t))),.023,ash)
        }
      }
    }
    // Open quatrefoils in the upper band over the sloping figures.
    const first=26.765
    for(const x of [-.273,.273])rib(line(16,t=>niche(mix(first,shoulder,t),x,0,.12)),.064,ash,8)
    const n=9
    for(let j=0;j<n;j++){
      const h=mix(first,shoulder,(j+.5)/n)
      rib(line(24,t=>{
        const a=t*Math.PI*2,p=.20+.027*Math.cos(4*a)
        return niche(h,p*Math.sin(a),p*Math.cos(a),.111)
      }),.038,ash,6)
    }
  }
}
