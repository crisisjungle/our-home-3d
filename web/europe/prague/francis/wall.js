import {mix} from '../vitus/mesh.js'
import {xyz as base,shade,uv,smooth,offsets,unit} from './frame.js'

// The basement of the west return ends beside the museum. Rectifying
// ks45L against the 12 sash corners and jambs places the edge of stone
// to the right of no. 3. Preserve the measured niche axis and attic.
function xyz(u,y,d){
  const correction=.392*smooth((-u-10.104)/2.008)*smooth((d+8.46)/4.08)*smooth((21-y)/3.6)
  return base(u+correction,y,d)
}

// The old solid remains in the municipal lookup. Hide precisely its
// front, returns and two longitudinal walls. The rear and the inclined
// roof facets joining the drum are kept.
export function coverElevation(meshes,id,b){
  let count=0
  for(const [key,entry] of Object.entries(meshes)){
    if(!(key==='roofs'||key.startsWith('wall'))||!entry.owners?.includes(id))continue
    const {indices,position:p,owners}=entry
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==id)continue
      let front=-1e3,back=1e3,lo=1e3,hi=-1e3
      for(let k=0;k<3;k++){
        const j=indices[3*i+k]*3
        const d=offsets(p[j],p[j+2])[1]
        back=Math.min(back,d)
        front=Math.max(front,d)
        lo=Math.min(lo,p[j+1])
        hi=Math.max(hi,p[j+1])
      }
      const hip=key==='roofs'&&lo>26.2&&hi<28.19&&back<-5.71
      if(hip){
        // Keep the original IPR vertex positions and diagonal of every
        // hip, changing only the photograph draped across the triangle.
        const points=[],maps=[]
        for(let k=0;k<3;k++){
          const j=indices[3*i+k]*3
          const [u,d]=offsets(p[j],p[j+2])
          points.push([p[j],p[j+1],p[j+2]])
          maps.push([(u+14)/28,(-.5-d)/35.5])
        }
        b.face('hip',...points,null,shade(.946,0,.221),maps)
      }else if(front<-6.12||hi<6||hi>28.29)continue
      const changed=entry.superseded??=new Uint8Array(owners.length)
      if(!changed[i]){changed[i]=1;count++}
    }
  }
  return count
}

const tau=Math.PI*2
export const axis=.298
export const frontUV=(u,y)=>[unit((u+8.155)/16.915),unit((y-7.42)/20.244)]
export const faces={key:'front',at:(u,y,d=0)=>xyz(u,y,-1.198+d),map:frontUV,
  glow:(u,y)=>(.439+.851*smooth((y-8)/13))*(1-.45*smooth((Math.abs(u-.30)-4)/5))}
export const edge=sign=>sign<0?-8.098:8.658
const dx=sign=>sign<0?-12.251:12.241
const depth=sign=>sign<0?-4.219:-4.163
const sideAxis=sign=>sign<0?[-9.221,-3.12]:[9.69,-3.018]
export const extent=5.37

// Stations picked on the two concave returns. The axes of the two
// outer niches are fixed independently from the two eave endpoints.
export function arc(sign){
  const a=edge(sign),z=dx(sign),lo=-1.198,hi=depth(sign)
  const [m,h]=sideAxis(sign)
  const c=2*m-.5*(a+z),k=2*h-.5*(lo+hi)
  function at(u,y,d=0){
    const t=u/extent
    const x1=mix(a,c,t),x2=mix(c,z,t),d1=mix(lo,k,t),d2=mix(k,hi,t)
    const l=Math.hypot(x2-x1,d2-d1)
    return xyz(mix(x1,x2,t)-sign*(d2-d1)/l*d,y,mix(d1,d2,t)+sign*(x2-x1)/l*d)
  }
  return {key:'curves',at,map:(u,y)=>[(sign<0?.001:.501)+.498*unit(u/extent),unit((y-7.42)/20.24)],
    glow:(u,y)=>(.31+.52*smooth((y-8.)/12))*(1-.46*u/extent)}
}

// Horizontal courses are projected into the same calibrated plate
// as the panel behind them. The UVs therefore remain continuous over
// corners, capitals and the curved ashlar of the two wings.
export function course(b,f,a,z,row,n=1,tint=1,glass=0){
  const x=(s,j)=>mix(a-(row[j][2]??0),z+(row[j][2]??0),s)
  b.grid(f.key,n,row.length-1,(s,t,i,j)=>f.at(x(s,j),row[j][0],row[j][1]),
    (s,t,p,i,j)=>f.map(x(s,j),p[1]),(s,t,p,i,j)=>shade(tint*(row[j][3]??1),glass,f.glow(x(s,j),p[1])))
}
export function panel(b,f,a,z,lo,hi,d=0,n=1,tint=1,glass=0){
  const rows=Math.max(1,Math.ceil((hi-lo)/2))
  const profile=Array.from({length:rows+1},(_,i)=>[mix(lo,hi,i/rows),d])
  course(b,f,a,z,profile,n,tint,glass)
}

// Close the cut sides with strips of the same stone. The small side
// UV offsets prevent the end grain from stretching in grazing views.
export function moulding(b,f,a,z,row,back=0,n=2,tint=1){
  course(b,f,a,z,row,n,tint)
  for(const sign of [-1,1]){
    const x=j=>(sign<0?a:z)+sign*(row[j][2]??0)
    b.grid(f.key,1,row.length-1,(s,t,i,j)=>f.at(x(j),row[j][0],mix(back,row[j][1],s)),
      (s,t,p,i,j)=>f.map(x(j)-.082*(1-s)*sign,p[1]),
      (s,t,p,i,j)=>shade(tint*.801,0,f.glow(x(j),p[1])*.78))
  }
  for(const rowAt of [row[0],row.at(-1)]){
    const [h,d,spread=0]=rowAt
    if(back===d)continue
    b.grid(f.key,n,1,(s,t)=>f.at(mix(a-spread,z+spread,s),h,mix(back,d,t)),
      (s,t)=>f.map(mix(a-spread,z+spread,s),h-.094*(1-t)),
      (s,t,p)=>shade(tint*.801,0,f.glow(mix(a,z,s),p[1])*.71))
  }
}

export function pilaster(b,f,x,w,base=0){
  function strip(row,back=0){
    moulding(b,f,x-w,x+w,row.map(([h,d,e,k])=>[h,base+d,e,k]),base+back,3)
  }
  // Slabs on the dado, two fillets and the broad taperless Doric shaft.
  strip([[6.67,.188,.132],[7.75,.188,.132],[8.244,.188,.132],
    [8.301,.268,.171],[8.38,.268,.171],[8.453,.171,.097],
    [8.55,.119,.08],[9.92,.119,.08],[11.382,.119,.08],
    [11.437,.213,.13],[11.569,.213,.13],[11.62,.235,.146],
    [11.722,.235,.146],[11.754,.118,.038]])
  strip([[8.71,.137,-.124],[8.742,.157,-.096],[11.205,.157,-.096],
    [11.239,.137,-.124]],.11)
  strip([[11.73,.157,.073],[11.792,.218,.105],[11.924,.218,.105],
    [11.993,.171,.047],[12.064,.164,.027],[12.139,.128,0],[13.59,.128],
    [15.2,.128],[16.955,.128],[18.587,.128],[19.937,.128],
    [19.964,.176,.055],[20.035,.176,.055],[20.049,.151,.034],
    [20.248,.151,.034],[20.261,.209,.085],[20.305,.209,.085],
    [20.369,.278,.146],[20.449,.368,.22],[20.498,.391,.232],
    [20.602,.391,.232],[20.62,.436,.272],[20.732,.436,.272]])
}

const sill=[[6.72,.111],[7.85,.111],[8.27,.111],[8.323,.186],[8.396,.186],
  [8.418,.073],[8.485,.046],[8.55,.018]]
const string=[[11.357,.015],[11.395,.113],[11.568,.112],[11.608,.131],
  [11.682,.131],[11.738,.033]]
const belt=[[20.697,.084],[20.793,.127],[20.94,.127],[20.976,.193],
  [21.065,.193],[21.106,.122],[22.094,.122],[22.143,.165]]
const cornice=[
  [22.129,.152],[22.213,.247],[22.255,.328],[22.335,.329],[22.367,.44],
  [22.42,.44],[22.484,.513],[22.505,.584],[22.643,.584],[22.671,.609],
  [22.69,.908,0,.694],[22.75,.908],[22.77,.982],[22.917,.982],[22.977,1.028],
  [23.017,1.047],[23.105,1.097],[23.146,1.174],[23.211,1.174],
  [23.243,1.215],[23.347,1.215],[23.403,.049],
]

const coping=[[26.811,.029],[26.842,.083],[26.89,.083],[26.971,.184],
    [27.093,.184],[27.162,.077],[27.271,.077],[27.303,.176],[27.407,.176],[27.437,-.371]]

function dentils(b,f,a,z,n){
  const span=(z-a)/n,half=span*.263
  for(let i=0;i<n;i++){
    const x=a+span*(i+.5)
    moulding(b,f,x-half,x+half,[[22.49,.699],[22.646,.699]],.535,1,.973)
  }
}
export function bands(b,f,a,z,curved=false){
  const n=curved?28:6
  course(b,f,a,z,sill,n)
  course(b,f,a,z,string,n)
  course(b,f,a,z,belt,n)
  course(b,f,a,z,cornice,n)
  dentils(b,f,a,z,curved?24:29)
  course(b,f,a,z,coping,n,.958)
  if(!curved){
    for(const [x,side] of [[a,-1],[z,1]]){
      b.grid(f.key,1,cornice.length-1,(s,t,i,j)=>f.at(x,cornice[j][0],cornice[j][1]*s),
        (s,t,p)=>f.map(x-.135*(1-s)*side,p[1]),shade(.78,0,.88))
    }
  }
}

function endWalls(b,sign){
  const u=dx(sign),d=depth(sign)
  const farU=sign<0?-12.23:12.34,farD=sign<0?-25.33:-22.87
  const total=d-farD
  const at=(s,h,extra=0)=>xyz(mix(u,farU,s/total)+sign*extra,h,d-s)
  // The front edge of the attic returns to the drum roof at 26.31.

  const f={key:'street',at,map:(s,y)=>[unit(s/total),unit((y-7)/19.34)],
    glow:(s,y)=>.233+.17*smooth((y-8.)/14)}
  if(sign>0){
    panel(b,f,0,total,5.19,26.345,0,32,.971)
    for(const row of [sill,string])course(b,f,0,total,row,11,.928)
    for(const [s,e] of [[0,.008],[.203,.327],[.638,.714],[.933,1]]){
      moulding(b,f,total*s,total*e,[[8.44,.08],[11.39,.08],[11.721,.098],
        [14.42,.098],[17.49,.098],[20.281,.098],[20.443,.188],[20.623,.187],
        [20.667,.285],[20.751,.285]],0,2)
    }
    for(const [x,w] of [[.098,.058],[.823,.048]]){
      for(const y of [11.57,15.333]){
        const a=(x-w)*total,z=(x+w)*total
        moulding(b,f,a,z,[[y-.069,.038],[y+.022,.126],[y+.107,.126]],0,2)
      }
    }
    for(const [a,z] of [[0,.29],[.62,1]]){
      moulding(b,f,total*a,total*z,cornice.map(([y,t])=>[y,t*.724]),0,5)
    }
    // Two survey-visible iron tie rods carry tram contact wires.
    for(const s of [2.81,13.976]){
      b.line('iron',at(s,24.363),at(s,24.542,1.548),.05,6,.83)
      b.line('iron',at(s,23.662),at(s,24.485,1.18),.021,6,.85)
    }
  }else{
    // The lower western end is flush with the monastery. The upper
    // wall and arched clerestory are clear of its roof in F43 and F91.
    for(let i=0;i<6;i++){
      const p=i*total/6,q=(i+1)*total/6
      b.grid('details',3,9,(s,t)=>at(mix(p,q,s),mix(5.19,20.94,t)),
        (s,t)=>uv('westStone',s,.963-.772*t),shade(.875,0,.256))
      b.grid('details',3,4,(s,t)=>at(mix(p,q,s),mix(20.94,26.326,t)),
        (s,t)=>uv('west',.38+.605*(i%2?1-s:s),1.-t),shade(1.03,0,.32))
    }
    b.grid('details',4,3,(s,t)=>at(3.184*s,mix(23.163,26.337,t),.086),
      (s,t)=>uv('westWing',s,1.-t),shade(1,0,.343))
    b.grid('details',3,2,(s,t)=>at(1.039+s*.921,mix(23.302,24.53,t),.113),
      (s,t)=>uv('westWindow',s,.851*(1-t)),shade(.916,.65,.137))
    b.grid('details',4,6,(s,t)=>at(8.53+s*3.27,mix(20.807,25.71,t),.061),
      (s,t)=>uv('westArch',1-s,1.-t),shade(.933,0,.256))
    b.grid('details',7,1,(s,t)=>at(mix(8.418,11.99,s),25.273+.211*Math.sin(s*Math.PI),.074+.45*t),
      (s,t)=>uv('roofSkin',s,t),shade(.881,0,.219))
    const turn={...f,key:'details',map:(s,y)=>uv('westStone',unit(s/3.21),unit((24-y)*.052))}
    for(const row of [sill,string,belt,cornice])course(b,turn,0,3.135,row.map(([y,t])=>[y,t*.724]),4)
  }
  const corner=arc(sign)
  // Bridge each raised course across the change of normal. The
  // backing walls already meet exactly and need no zero-width face.
  for(const row of [sill,string,belt,cornice]){
    for(const lane of (sign>0&&row===cornice?[0]:[0,1])){
      b.grid('curves',1,row.length-1,(s,t,i,j)=>{
        const [h,e]=row[j]
        if(lane===0)return s?at(0,h,e*.724):corner.at(extent,h,e)
        return at(0,h,e*.724*(1-s))
      },(s,t,p)=>corner.map(extent-.134*(s+lane),p[1]),shade(lane?.835:.964,0,.277))
    }
  }
  // Return the little coping above the roof to the rear of the parapet.
  const row=coping
  b.grid('curves',1,row.length-1,(s,t,i,j)=>corner.at(extent,row[j][0],mix(row[j][1],-.375,s)),
    (s,t,p)=>corner.map(extent-.186*s,p[1]),shade(.938,0,.272))
}

export function backRoof(b){
  // Rear edge of the concave attic, behind the angel plinths. The
  // surviving surveyed hip panels terminate at d=−4.22 … −4.16.
  const edgeD=u=>mix(-4.22,-4.16,(u+12.25)/24.49)
  for(const sign of [-1,1]){
    const f=arc(sign)
    endWalls(b,sign)
    b.grid('details',26,2,(s,t)=>{
      const a=f.at(extent*s,27.414,-.304)
      const z=xyz(mix(edge(sign),dx(sign),s),26.291,depth(sign)-.042)
      return a.map((p,k)=>mix(p,z[k],t))
    },(s,t)=>uv('roofSkin',s,t),shade(.947,0,.266))
    b.grid('details',2,1,(s,t)=>xyz(dx(sign),mix(26.28,27.441,t),depth(sign)-3.052*s),
      (s,t)=>uv('westWing',s,.351-.338*t),shade(.912,0,.241))
    b.grid('details',3,2,(s,t)=>xyz(dx(sign)-sign*1.422*t,27.446-.207*t,depth(sign)-3.052*s),
      (s,t)=>uv('roofSkin',s,t),shade(.935,0,.252))
  }
  b.grid('details',25,5,(s,t)=>{
    const u=mix(edge(-1),edge(1),s)
    return xyz(u,mix(27.432,26.333,t),mix(-1.479,edgeD(u)-.095,t))
  },(s,t)=>uv('roofSkin',s,t),shade(.974,0,.24))
  // Two pale oval roof lights behind the parapet in F43. Keep the
  // footprints of the two capped survey cylinders.
  for(const u of [-6.083,6.014]){
    const at=(s,r,y)=>xyz(u+1.874*r*Math.sin(tau*s),y,-4.104+1.879*r*Math.cos(tau*s))
    const row=[[26.246,1],[27.197,1],[27.273,1.018],[27.385,1.018],[27.424,.972]]
    b.grid('details',40,row.length-1,(s,t,i,j)=>at(s,row[j][1],row[j][0]),
      (s,t)=>uv('west',.383+.591*s,.95-.889*t),shade(.836,0,.242))
    b.grid('details',40,12,(s,t)=>at(s,.978*t,28.175-.756*t*t),
      (s,t)=>uv('skylight',.5+.484*t*Math.sin(tau*s),.5+.484*t*Math.cos(tau*s)),shade(.94,0,.23))
  }
}
