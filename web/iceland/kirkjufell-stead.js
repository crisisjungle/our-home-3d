// The lone Kirkjufell farm on the southeast meadow, OSM 792217631.
// See reconstruction/stead31. Positive Z faces the water. Local Y is
// relative to the player's actual ground sampler at the centre of the L.
import {random} from '../outside-art.js'

const iron=-636,board=-634,render=-632,stone=-633,oldWood=-635
const timber=0x433b32,sill=0x423d35,weather=0x6f6250,dark=0x241f1b
const cap=0x45413e
const shell=[
  // u is along a ridge and v is the signed distance from its axis.
  {long:true,start:-5.32,end:5.11,centre:-3.095,half:2.625,eave:2.072,rise:1.641},
  {long:false,start:-.47,end:6.165,centre:2.65,half:2.46,eave:1.111,rise:1.102}
]

// Work in the coordinates of one plane. Continue the material coordinates
// through the boarded openings and from one sheet of metal to the next.
function surf(b,point,u0,u1,v0,v1,col,light,style,off=0){
  const xy=(u,v)=>[...point(u,v,off),u,v]
  b.facet([xy(u0,v0),xy(u1,v0),xy(u1,v1),xy(u0,v1)],col,light,style)
}

function walls(b,rng,foot,face,slab,u0,u1,low,top,paint,gain,entrance){
  const fill=(l,r,y,H,c,strength=1,style=render,f=0)=>{
    if(r>l&&H>y)surf(b,face,l,r,y,H,c,strength*gain,style,f)
  }
  const edge=entrance?entrance[0]-entrance[1]*.5:0
  const gap=entrance?edge+entrance[1]:0
  const level=u=>{const [x,,z]=face(u,top,0);return foot(x,z)}

  // A buried continuous plinth. The outer stones close the irregular
  // gap left by a sloping meadow, including along the short bank side.
  const count=Math.ceil((u1-u0)/.46)
  for(let k=0;k<count;k++){
    const a=u0+(u1-u0)*k/count,c=u0+(u1-u0)*(k+1)/count
    const y=Math.min(level(a),level((a+c)/2),level(c))-.173
    fill(a,c,y,low,0x696455,.934,stone)
  }
  const palette=[0x5b594e,0x635e51,0x655e4f,0x555349,0x635e50,0x656054]
  const joint=rng()*.045
  for(let row=0;row<6;row++){
    let a=u0
    while(a<u1-.001){
      let c=Math.min(u1,a+.26+.62*rng())
      if(c>u1-.134)c=u1
      const x=(a+c)*.5,depth=.032+.056*rng()
      const topY=low+joint-.23*row+.051*(rng()-.5)+.029*Math.sin(2.2*x)
      const bottom=topY-.211-.053*rng()
      if(level(x)<topY+.038&&(!entrance||a>gap||c<edge)){
        const col=palette[Math.floor(rng()*palette.length)]
        const left=a+.006+rng()*.021,right=c-.006-rng()*.023
        const bevel=.031+.033*rng()
        const stonePoint=(u,y,f)=>[...face(u,y,f),u,y]
        const points=[stonePoint(left,bottom+.031,depth*.73),
          stonePoint(left+bevel,bottom,depth*.91),stonePoint(right-.036,bottom+.018,depth*.68),
          stonePoint(right,topY-.042,depth),stonePoint(right-.063,topY-.007,depth),
          stonePoint(left+.054,topY,depth*.87),stonePoint(left,topY-.074,depth*.82)]
        b.facet(points,col,gain*(.94+.19*rng()),stone)
        b.facet([points[4],points[5],stonePoint(left+.037,topY+.01,.0),
          stonePoint(right-.045,topY,.0)],0x5f5946,.71*gain,stone)
      }
      a=c
    }
  }
  // Weathered grey render, stained below the lip.
  function span(a,c){
    const count=Math.max(1,Math.ceil((c-a)/1.73))
    for(let j=0;j<count;j++){
      const x=a+(c-a)*j/count,z=a+(c-a)*(j+1)/count
      const lift=.952+.077*rng()
      fill(x,z,low,top,paint,lift)
    }
  }
  if(!entrance)span(u0,u1)
  else{
    const head=top-entrance[2],base=Math.max(level(edge),level(gap))+.045
    span(u0,edge);span(gap,u1)
    fill(edge,gap,head,top,paint,1.)
    fill(edge,gap,Math.min(base,low),head,dark,.41,stone)
    const n=Math.ceil(entrance[1]/.16),step=entrance[1]/n
    // A dark service opening with vertical weathered battens. No glass
    // or artificial light. The exact joinery cannot be seen in the photos.
    const swatch=[0x443f32,0x37352c,0x46382c,0x524438]
    for(let j=0;j<n;j++){
      const a=edge+step*j
      fill(a+.007,a+step-.008,base+.018,head-.018,swatch[j%4],.63+.23*rng(),oldWood,.027)
    }
    for(const u of [edge,gap])slab(u,base-.089,.082,.105,head-base+.16,.125,timber,oldWood)
    slab((edge+gap)/2,head,.083,entrance[1]+.23,.116,.136,weather,oldWood)
    slab((edge+gap)/2,base-.117,.11,entrance[1]+.2,.12,.23,sill,stone)
    for(const t of [.24,.77])slab(edge+.18,base+(head-base)*t,.083,.362,.042,.035,0x38241d)
  }
  fill(u0,u1,top-.176,top,0x433c34,.74,oldWood,.018)
  slab((u0+u1)*.5,top-.105,.053,u1-u0+.104,.112,.135,weather,oldWood)
}

function body(b,foot,base,rng,part){
  const {long,start,end,centre,half,eave,rise}=part
  const H=base+eave,R=H+rise,lip=.15,r=half+lip
  const Y=base+(long?.356:.087),len=end-start
  // The transverse roof dies into the eave of the higher, longer roof.
  const begin=start-lip,finish=end+lip
  const at=(u,y,v)=>long?[centre+v,y,u]:[u,y,centre+v]
  const beam=(u,y,v,w,h,d,c,code=0)=>b.slab(...at(u,y,v),long?d:w,h,long?w:d,c,code)
  const axis=Math.hypot(r,rise)
  for(const sign of [-1,1]){
    const wall=(u,y,v)=>at(u,y,sign*(half+v))
    const sl=(u,y,v,w,h,d,c,code)=>beam(u,y,sign*(half+v),w,h,d,c,code)
    const shed=long&&sign===1
    const entry=long&&sign<0?[.17,1.12,.144]:!long&&sign>0?[.176,1.02,.167]:null
    walls(b,rng,foot,wall,sl,start,shed?.19:end,Y,H,
      long?(sign<0?0x644f3d:0x837966):(sign<0?0x756957:0x998a6b),long&&sign<0?.69:.925,entry)
    if(shed)surf(b,wall,.19,end,Y,H,0x534a39,.65,render)
    // The outer wing has one gable. Its other end closes at the main wall.
    if(long||sign===1){
      const stop=sign>0?end:start
      const front=(s,y,v)=>at(stop+v*sign,y,s)
      const slab=(u,y,v,w,h,d,c,code)=>beam(stop+v*sign,y,u,d,h,w,c,code)
      const back=sign<0
      walls(b,rng,foot,front,slab,-half,half,Y,H,back?0x756d5b:long?0xab9879:0x85725b,.918,null)
      const apex=(u,y)=>[...front(u,y,.0),u+half,y-Y]
      b.facet([apex(-half,H),apex(half,H),apex(0,R-.011)],back?0x574539:0x74635a,.92,board)
      for(const s of [-1,1]){
        const edge=(t,y)=>front(s*t*r,R-rise*t+y,.087)
        b.quad(edge(0,-.011),edge(1,-.011),edge(1,-.138),edge(0,-.138),timber,.78)
      }
      if(long&&back){
        // Recessed louvres under the ridge, deliberately unlit.
        surf(b,front,-.291,.291,H+.15,H+.62,dark,.87,board,.03)
        for(let i=0;i<4;i++)slab(0,H+.172+i*.121,.068,.64,.057,.091,timber,oldWood)
      }
    }
    // The seaward side of the low wing catches light in the June frames.
    // Keep its dull silver finish apart from the darker, oxidised rear.
    const tin=long?(sign<0?0x503b37:0x533b31):sign>0?0xa19579:0x6f3e2b
    const roof=(u,v,k)=>at(u,H+rise*v/axis+k,sign*r*(1-v/axis))
    const N=Math.round((finish-begin)/.756)
    for(let j=0;j<N;j++){
      const a=begin+(finish-begin)*j/N,d=begin+(finish-begin)*(j+1)/N
      const tone=.846+.271*rng()
      const fade=.57+.26*rng()
      const edge=axis*fade
      surf(b,roof,a,d,0,edge,tin,tone,iron)
      surf(b,roof,a,d,edge,axis,!long&&sign>0?0x9c6246:tin,tone*.956,iron)
    }
    for(const u of [begin,finish]){
      b.quad(roof(u,0,0),roof(u,axis,0),roof(u,axis,-.078),roof(u,0,-.078),cap,.81)
    }
    beam((begin+finish)*.5,H-.107,sign*r,len+2*lip,.111,.074,cap,oldWood)
    surf(b,roof,begin,finish,axis-.143,axis,cap,.94,iron,.039)
  }
  beam((begin+finish)*.5,R-.018,0,finish-begin+.05,.091,.066,cap,oldWood)
}

// Sparse, low tussocks against the damp base. The cuts at both doors
// are kept clear. Every root uses the same height as the collision test.
function verge(b,rng,foot){
  for(const [x,z,u,v] of [[-5.72,-5.32,-5.72,5.11],[-5.72,5.11,6.165,5.11],
    [6.165,5.11,6.165,.19],[6.165,.19,-.47,.19],[-.47,.19,-.47,-5.32],
    [-.47,-5.32,-5.72,-5.32]]){
    const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
    for(let s=.19+.47*rng();s<length;s+=.49+1.36*rng()){
      const X=x+dx*s,Z=z+dz*s
      if(X< -5.6&&Math.abs(Z-.17)<1.12||Z>5.07&&Math.abs(X-.176)<1.06)continue
      const n=Math.floor(4+12*rng()),height=.096+.163*rng()
      for(let i=0;i<n;i++){
        const offset=(rng()-.5)*.674,span=.086+.267*rng()**2
        const a=X+dx*offset-dz*span,t=Z+dz*offset+dx*span
        const y=foot(a,t),r=.008+.026*rng(),theta=rng()*Math.PI*2
        const xx=Math.cos(theta)*r,zz=Math.sin(theta)*r
        const tip=[a+.054+2.4*xx,y+height*(.43+.63*rng()),t+2.3*zz,1,1]
        const col=[0x73693e,0x736e39,0x585932,0x7e7739,0x555932][i%5]
        b.facet([[a-xx,y-.031,t-zz,0,0],[a+xx,y-.031,t+zz,1,0],tip],col,.961,4)
      }
    }
  }
}

export function kirkjufellStead(b,at,foot,base,shadow){
  const rng=random(792217631)
  at(()=>{
    for(const part of shell)body(b,foot,base,rng,part)
    verge(b,rng,foot)
  })
  shadow(-3.095,-.105,5.25,10.43,3.713)
  shadow(2.848,2.65,6.635,4.92,2.213)
  // The stock flight obstacle adds another metre of lateral clearance.
  return {top:base+4.03,w:12.95,d:11.36}
}

export const steadSurface=`
  // Only the southeast farm uses this band of material codes.
  // All colours and light are computed in the shared linear colour space.
  vec2 face=style.xy;
  float width=fwidth(face.x);
  float age=farmSample(face*vec2(.64,.46),.5);
  float bloom=noise(face*vec2(.535,1.31));
  float run=noise(face*vec2(6.711,.813));
  float pit=noise(face*vec2(29.,25.));
  float scratch=noise(face*vec2(19.,1.91)+vec2(1.61,.42));
  float fine=1.-smoothstep(.056,.31,width);
  vec3 axis=normalize(cross(vec3(.0001,1.,.0001),n)+vec3(.00017,.0,.00012));
  if(style.z< -635.5){
    // Weathered sheet. A patchy coating exposes dull zinc where the
    // spray and runoff abrade the pigment. The lap follows the actual ridge.
    float rib=sin(70.3717*face.x)*(1.-smoothstep(.012,.078,width));
    float join=seam(1.323*face.x,.029);
    float rust=smoothstep(.473,.82,.41*run+.21*bloom+.4*age+.219*scratch);
    float flakes=smoothstep(.54,.88,.43*scratch+.34*pit+.47*age+.35*join);
    float oxide=clamp(rust*(.25+.33*fine)+.41*flakes*fine,.0,.76);
    float rivet=seam(face.x/.398,.028)*seam(face.y/1.24,.031);
    c*=.616+.71*age+.33*bloom-.25*join+.134*rib+.19*pit-.43*rivet;
    c=mix(c,vec3(.178,.061,.018)*(.54+.67*pit),oxide);
    n=normalize(n+axis*(.202*rib+.084*(run-.5)));
    float edge=pow(1.-clamp(abs(dot(ray,n)),0.,1.),3.);
    vec3 sky=mist(reflect(ray,n));
    shine=sky*(.007+.063*edge)*(.88+.12*age)*(1.-.6*oxide);
  }else{
    // Height of the meadow at this footprint, fitted to the same
    // terrain. This only softens the wall colour where damp grass begins.
    vec2 e=vec2(-p.x-518.2,p.z-539.2);
    vec2 t=vec2(dot(e,vec2(.754,.657)),dot(e,vec2(.657,-.754)));
    float h=p.y-(7.508+.019*t.x-.093*t.y+.001*t.x*t.y-dot(t*t,vec2(.00364,.00519)));
    float dew=1.-smoothstep(.018,.24+.32*run+.13*bloom,h);
    float seep=smoothstep(.45,.791,.31*run+.21*bloom+.45*age+.273*scratch);
    if(style.z< -634.5){
      float knots=farmSample(face.yx*vec2(.15,.46),.0);
      c*=.66+.91*knots+.36*run;
      c*=1.-.59*seam(6.21*face.x,.065);
    }else if(style.z< -633.5){
      c*=.81+.29*run+.21*bloom-.21*seam(1.32*face.x,.031);
      c*=1.+.12*cos(face.x*59.)*(1.-smoothstep(.012,.078,width));
    }else{
      float foot=1.-step(-632.5,style.z);
      float stain=farmSample(face*vec2(.192,.141)+vec2(.17,.69),.0);
      float chip=smoothstep(.31,.61,age+.21*bloom+.18*stain);
      float mortar=seam(face.x*.578,.009)*(1.-foot);
      float cracks=smoothstep(.68,.856,.47*pit+.43*run+.26*bloom);
      c*=.54+.89*age+.269*stain+.263*bloom-.29*seep;
      c*=.76+.271*pit+.23*scratch-.18*mortar-.32*cracks*fine;
      c*=.86+.16*foot;
      c=mix(c,c*vec3(.672,.691,.528),chip*(.52+.31*foot));
      n=normalize(n+axis*(age-.21)*(.18+.36*foot)*fine);
    }
    c*=1.-.54*dew;
    c=mix(c,c*vec3(.78,.887,.514),dew*.83);
  }
`
