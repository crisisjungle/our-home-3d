// East bank of Kirkjufellsfoss, estimate of the January 2026 works.
// Measurements and their limits are in scripts/iceland/reconstruction/
// municipal.py. This is the completed first phase only.
import * as T from 'three'
import {batch,random} from '../outside-art.js'
import {shared} from './light.js'
import {inflateMap} from './decode.js'
import plan from './overlook.json'
import light from './overlook-shade.json'

const vertex=`
  attribute vec3 tint,pattern;
  varying vec3 p,N,style,colour;
  void main(){
    p=position;N=normal;style=pattern;colour=tint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const fragment=shared+`
  uniform vec3 craft;
  uniform float flying;
  uniform sampler2D platformLight,basalt,joints;
  varying vec3 style,colour;
  float line(float u,float thickness){
    float w=max(.0001,fwidth(u));
    return (1.-smoothstep(thickness-w*.38,thickness+w*.55,abs(fract(u+.5)-.5)))
           *(1.-smoothstep(.24,.87,w));
  }
  void main(){
    vec3 v=p-cameraPosition;
    float L=length(v);
    v/=L;
    vec3 n=normalize(gl_FrontFacing?N:-N);
    float up=max(0.,n.y);
    vec2 patchUV=p.xz+vec2(p.y*.617,p.y);
    if(style.z>1.16&&style.z<1.2&&up<.41)
      patchUV=style.xy*vec2(1.,.68)+.135*p.xz;
    float spot=noise(patchUV*2.14);
    float grainy=noise(patchUV*46.);
    float wear=noise(patchUV*12.1);
    vec2 st=(vec2(-p.x,p.z)+vec2(12.,36.))/vec2(48.,32.);
    vec4 cover=texture2D(platformLight,st);
    float attached=1.-smoothstep(.054,.28,abs(p.y-(15.+cover.a*10.2)));
    // At the seat foot a filtered texel straddles two top surfaces
    // 42.6 cm apart. Neither surface is at their interpolated height.
    // The apron is the only receiver below the seat at these edges.
    if(style.z>.99&&style.z<1.08&&up>.84)attached=max(attached,smoothstep(.04,.32,cover.b));
    float dirt=cover.b*attached;
    float nearDetail=1.-smoothstep(6.2,19.,L);
    float grit=nearDetail*(noise(patchUV*147.)-.5);
    float m=style.z;
    vec3 c=colour;
    float light=.94,gloss=.0,rough=.87;
    if(m>3.5){
      // Basalt riprap below the open edge of the second flight.
      c*=.51+.64*spot+.45*grainy+.14*wear;
      c*=mix(vec3(.85,.77,.59),vec3(.87,.94,.99),smoothstep(.21,.54,spot));
      c*=.46+.54*max(.14,n.y);
      c*=.356+.697*smoothstep(.046,.49,style.y+.096*grit);
      c*=1.+.28*grit;
      // Keep the fracture across adjacent facets. The survey resolves
      // the rubble, but not the cleavage on the individual blocks.
      vec2 q=patchUV*vec2(.86,1.14);
      vec3 seam=texture2D(joints,.394*q+.011*(wear-.5),-.32).rgb;
      vec3 grain=texture2D(basalt,q*1.31+.028*seam.rg,-.28).rgb;
      float fissure=(1.-smoothstep(.19,.42,seam.g+.12*(grain.b-.46)))*nearDetail;
      float moss=nearDetail*smoothstep(.54,.83,.49*spot+.53*seam.b+.39*grain.r)
                       *smoothstep(.19,.72,up+.26*grit);
      c*=1.+nearDetail*(.64*(grain.g-.45)+.47*(seam.r-.48))-.43*fissure;
      c=mix(c,c*vec3(1.24,1.17,.79)+vec3(.018,.016,.003),moss*.63);
      gloss=.047+.12*fissure;
      rough=.93-.28*fissure;
    }else if(m>2.5){
      // Square grating on the landings and steps. Account for the depth
      // of a bearing bar when the camera grazes the walking surface.
      // Resolve through-slots only while the cell is several pixels
      // wide. Otherwise integrate the dark openings rather than alias.
      vec2 cell=style.xy/vec2(.034,.036);
      vec2 footprint=max(fwidth(cell),vec2(.0001));
      float width=max(footprint.x,footprint.y);
      float fine=1.-smoothstep(.166,.62,width);
      float grazing=1.-abs(dot(v,n));
      vec2 d=abs(fract(cell+.5)-.5);
      vec2 opening=vec2(.068,.053)+grazing*vec2(.334,.195);
      vec2 rail=smoothstep(opening-.35*footprint,opening+.46*footprint,d);
      float hole=rail.x*rail.y;
      float clear=1.-smoothstep(.148,.487,width);
      vec2 gap=(d-opening)/(.5-opening);
      if(min(gap.x,gap.y)>1.-clear*(1.-smoothstep(.41,.64,grazing))&&hole>.845)discard;
      // Keep the crossing ties on the same stations as the physical
      // joists. In DJI 0822 these still read after the slots disappear.
      float structure=line((style.x-.45)/.91,.047);
      float crossbar=line(style.y/1.8,.015);
      float tooth=mix(.283+.128*grazing,1.-.864*hole,fine);
      vec2 bevel=1.-smoothstep(vec2(.011)+.18*footprint,vec2(.054)+.51*footprint,abs(d-opening));
      float lip=fine*max(bevel.x*rail.y,bevel.y*rail.x);
      float polish=smoothstep(.22,.86,wear+.34*(spot-.41)+.65*grit);
      float wet=clamp(.21+.72*dirt+.67*(spot-.5),.0,.92);
      c*=tooth*(.427+.367*spot+.267*grainy+.334*wear+.322*grit);
      c*=1.-.415*structure-.172*crossbar;
      c*=mix(vec3(1.145,.983,.851),vec3(.712,.663,.617),wet);
      c+=lip*(.027+.061*polish)*vec3(1.,.71,.482);
      light=.69+.17*up;
      rough=.93-.28*polish-.21*wet-.261*lip;
      gloss=(.054+.065*wet+.09*polish+.174*lip)*(1.-hole*fine);
    }else if(m>1.5||m<.5){
      // Weathering steel with a worn, lighter top on the handrail.
      c*=.51+.45*spot+.18*wear+.31*grainy;
      c*=mix(vec3(.74,.76,.71),vec3(1.22,1.08,.93),wear);
      c*=.7+.42*up;
      float film=smoothstep(.28,.82,.54*spot+.61*wear+.61*grit);
      c*=mix(vec3(.723,.648,.574),vec3(1.23,1.08,1.01),film);
      c*=1.-.147*dirt;
      rough=.78-.33*up-.196*film;
      gloss=(.067+.176*up)*(.51+.84*film);
    }else{
      // Poured aprons, with transverse cuts and fine washed aggregate.
      float coarse=noise(patchUV*7.3);
      float pores=noise(patchUV*96.);
      float seam=m<1.08?line(style.x/2.18,.0033):.0;
      float ridge=m<1.08?line((style.x+.009)/2.18,.0068):.0;
      float join=1.-.631*seam+.196*ridge;
      float tide=noise(patchUV*vec2(.63,1.13));
      c*=join*(.41+.24*spot+.35*grainy+.19*wear+.13*coarse+.22*tide);
      c*=mix(vec3(.724,.798,.79),vec3(1.03,1.,.968),smoothstep(.23,.59,tide+.29*wear));
      c*=1.-.22*smoothstep(.59,.86,pores)*(1.-smoothstep(.01,.057,fwidth(style.x)));
      c*=.77+.27*up;
      // Worn aggregate in bands along the direction of foot traffic.
      // At the apron edge rain draws rust from the steel onto the slab.
      float streak=noise(vec2(style.x*3.18,style.y*7.42)+.334*spot);
      float scuff=smoothstep(.571,.821,.61*streak+.32*coarse+.27*wear+.16*grit);
      float rust=smoothstep(.084,.536,dirt*(.19+.87*grainy+.78*wear));
      if(m>1.08)rust*=.18;
      c*=1.+nearDetail*(.136-.288*scuff+.329*grit+.131*(pores-.5));
      c*=mix(vec3(1.),vec3(.886,.694,.54),rust);
      if(m>1.16&&up<.41){
        float run=noise(vec2(style.x*13.7,style.y*1.81));
        float base=smoothstep(.43,.931,style.y+.16*spot+.117*run);
        float nose=1.-smoothstep(.006,.051,style.y+.016*grit);
        c*=1.+.31*nose-.41*base+nearDetail*(.336*(run-.5)+.183*grit);
        c*=mix(vec3(1.),vec3(.83,.781,.625),base);
      }
      rough=.97-.186*scuff-.127*rust;
      gloss=.022+.039*rust+.018*scuff;
    }
    float occ=attached*dot(cover.rg,lightMix.xy);
    // Marks darken the receiving surface beside the fixing, much less so
    // the metal plate, bolt heads or seat top that cast them.
    float dim=1.-((m<.5||m>1.08&&m<2.5)?.28:.84)*dirt;
    c*=n.y<-.42?.29:1.;
    c*=dim*(1.-.318*occ);
    light*=1.-.94*occ;
    vec3 bump=vec3(grainy-.5,grit,wear-.5);
    vec3 r=reflect(v,normalize(n+nearDetail*(.021+.123*rough)*bump));
    float spec=pow(max(0.,dot(r,sunDir)),mix(104.,17.,rough))*(lightMix.x+.54*lightMix.y);
    float edge=pow(1.-abs(dot(n,v)),3.);
    vec3 shine=gloss*(vec3(.43,.38,.29)*spec+mist(r)*(.037+.25*edge)*(1.31-.65*rough));
    vec3 lit=(surface(c,n,light)+shine*dim*(1.-.9*occ))*shipShadow(p,craft,flying);
    gl_FragColor=vec4(air(lit,v,L),1.);
    #include <colorspace_fragment>
  }
`

const {clamp,lerp}=T.MathUtils
const [upper,middle,lower]=plan.levels
const {landing}=plan
const grate=0x633e2f,frame=0x53352b,iron=0x40302a,crown=0x744635,stone=0x96948c
const mag=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const turn=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])
const lerp2=([e,n],[x,y],t)=>[lerp(e,x,t),lerp(n,y,t)]
const level=(h,p)=>typeof h==='function'?h(...p):h
const apron=(e,n)=>lerp(23.24,upper,clamp(((e+9.2)*.28-(n+5.97)*.96)/20,0,1))
const through=(a,b,t)=>lerp2(a,b,clamp(t/mag(a,b),0,1))

export function overlookMask(e,n,margin=0){
  if(e< -13||e>55||n> -4||n< -37)return false
  if(e>28&&n< -14){
    for(let i=1;i<plan.exit.length;i++){
      const [x,z]=plan.exit[i-1],[u,v]=plan.exit[i]
      const a=u-x,b=v-z
      const t=clamp(((e-x)*a+(n-z)*b)/(a*a+b*b),0,1)
      if((e-x-t*a)**2+(n-z-t*b)**2<(.89+margin)**2)return true
    }
  }
  if(e>35)return false
  for(const poly of walkSurfaces){
    let inside=false
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [x,z]=poly[i],[u,v]=poly[j]
      if((z>n)!==(v>n)&&e<x+(u-x)*(n-z)/(v-z))inside=!inside
      const a=u-x,b=v-z
      const t=clamp(((e-x)*a+(n-z)*b)/(a*a+b*b),0,1)
      if((e-x-t*a)**2+(n-z-t*b)**2<(.307+margin)**2)return true
    }
    if(inside)return true
  }
  return false
}
const walkSurfaces=Object.entries(plan)
  .filter(([k])=>/_(concrete|steel|stair|bench)$/.test(k)).map(([,p])=>p)

// Wet edges in the 3.125 cm deck light map. Mark only the ambient
// channel of the existing surface, leaving both suns and heights intact.
// Attach marks to the actual sole plates, channel toes and bench feet.
function contact(data){
  const W=light.nx,H=light.ny,s=W/48
  return ([e,n],[E,N],inner,radius,strength)=>{
    const x=(e+12)*s-.5,z=(n+36)*s-.5,a=(E-e)*s,b=(N-n)*s
    const r=radius*s,len=a*a+b*b
    const x0=Math.max(0,Math.floor(Math.min(x,x+a)-r)),x1=Math.min(W-1,Math.max(x,x+a)+r)
    const z0=Math.max(0,Math.floor(Math.min(z,z+b)-r)),z1=Math.min(H-1,Math.max(z,z+b)+r)
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const k=4*(j*W+i)
      if(!data[k+3])continue
      const dx=i-x,dz=j-z,t=len?clamp((dx*a+dz*b)/len,0,1):0
      const d=(dx-t*a)**2+(dz-t*b)**2
      if(d>=r*r)continue
      const f=1-T.MathUtils.smoothstep(Math.sqrt(d),inner*s,r)
      data[k+2]+=Math.round(strength*f*f*(255-data[k+2]))
    }
  }
}

// A watertight shell for an apron or bench. Steel infill is a single
// slotted surface, carried by real joists and deep perimeter channels.
function plate(b,vertices,h,depth,tint,material,angle=0){
  const co=Math.cos(angle),si=Math.sin(angle)
  const points=vertices.map(([e,n])=>{
    const y=level(h,[e,n])
    return [-e,y,n,(e-vertices[0][0])*co+(n-vertices[0][1])*si,
        (n-vertices[0][1])*co-(e-vertices[0][0])*si]
  })
  if(material===3){
    const from=Math.min(...points.map(p=>p[3]))
    for(const p of points)p[3]-=from
  }
  const tris=T.ShapeUtils.triangulateShape(vertices.map(p=>new T.Vector2(...p)),[])
  const drop=([x,y,z,u,v])=>[x,y-depth,z,u,v]
  for(const face of tris){
    const verts=face.map(i=>points[i])
    b.facet(verts,tint,1,material)
    if(material!==3)b.facet(verts.map(drop).reverse(),tint,.55,material)
  }
  for(let i=0;i<points.length;i++){
    const a=points[i],d=points[(i+1)%points.length]
    const length=Math.hypot(a[0]-d[0],a[2]-d[2])
    const edge=([x,y,z],u,v)=>[x,y,z,u,v]
    b.facet([edge(a,0,0),edge(d,length,0),edge(drop(d),length,1),edge(drop(a),0,1)],
      material===3?frame:tint,.89,material===3?2:1.17)
  }
}
function channel(b,A,B,ha,hb,width,depth,tint=frame){
  const len=mag(A,B)
  if(len<.001)return
  const co=(B[0]-A[0])/len,si=(B[1]-A[1])/len
  const point=([e,n],h,r)=>[-e+si*r,h,n+co*r]
  const w=width*.5
  const a=point(A,ha,-w),c=point(B,hb,-w),d=point(B,hb,w),f=point(A,ha,w)
  const bottom=([x,y,z])=>[x,y-depth,z]
  b.quad(a,c,d,f,tint,1.19)
  b.quad(bottom(a),bottom(f),bottom(d),bottom(c),tint,.45)
  for(const [p,q] of [[a,c],[c,d],[d,f],[f,a]])b.quad(p,q,bottom(q),bottom(p),tint,.83)
}
function joists(b,verts,h,angle){
  const co=Math.cos(angle),si=Math.sin(angle)
  const u=([e,n])=>e*co+n*si
  const stations=verts.map(u),from=Math.min(...stations),end=Math.max(...stations)
  for(let at=from+.45;at<end;at+=.91){
    const cuts=[]
    for(const [i,p] of verts.entries()){
      const q=verts[(i+1)%verts.length]
      if((u(p)>at)===(u(q)>at))continue
      cuts.push(lerp2(p,q,(at-u(p))/(u(q)-u(p))))
    }
    cuts.sort(([e,n],[x,z])=>(n-z)*co-(e-x)*si)
    for(let j=1;j<cuts.length;j+=2){
      const a=cuts[j-1],d=cuts[j]
      channel(b,a,d,h-.033,h-.033,.045,.157)
      channel(b,a,d,h-.16,h-.16,.109,.027,iron)
    }
  }
  for(const [i,p] of verts.entries()){
    const q=verts[(i+1)%verts.length]
    b.contact(p,q,.038,.182,.417)
    channel(b,p,q,h+.013,h+.013,.043,.201)
    channel(b,p,q,h+.018,h+.018,.074,.022,crown)
  }
}
function pillars(b,ground,shades,a,d,h){
  const spans=Math.max(1,Math.ceil(mag(a,d)/3.81))
  for(let i=0;i<=spans;i++){
    const p=lerp2(a,d,(.21+(spans-.42)*i/spans)/spans)
    const [e,n]=p,f=ground.elevation(e,n)
    if(f>=h-.35)continue
    b.tube(-e,f-.42,n,.231,.226,.55,0x78756e,10)
    b.tube(-e,f+.031,n,.122,.119,h-f-.17,iron,10)
    for(const pad of [f+.175,h-.191])b.slab(-e,pad-.036,n,.318,.036,.324,frame)
    shades.ambient(e,n,.32,.3,0,.72,.6)
  }
}
function barrier(b,a,d,h0,h1,kind='steel',first=true){
  const L=mag(a,d)
  const spans=Math.max(1,Math.round(L/(kind==='apron'?1.38:1.46)))
  const top=kind==='apron'?1.05:1.09
  const rod=(r0,r1,y,w,t,tint)=>{
    const u=lerp2(a,d,r0),v=lerp2(a,d,r1)
    channel(b,u,v,lerp(h0,h1,r0)+y,lerp(h0,h1,r1)+y,w,t,tint)
  }
  const post=(t,size,ht,lo,colour)=>{
    const [e,n]=lerp2(a,d,t)
    const y=lerp(h0,h1,t)
    b.slab(-e,y+lo,n,size,ht-lo,size,colour)
  }
  for(let i=first?0:1;i<=spans;i++){
    const t=i/spans
    post(t,.053,top-.016,-.073,iron)
    const base=lerp2(a,d,t)
    b.contact(base,base,kind==='steel'?.033:.06,.219,.712)
    if(kind==='apron'||kind==='concrete'){
      post(t,.125,.021,-.024,frame)
      const [e,n]=base
      for(const x of [-.04,.04])for(const z of [-.04,.04]){
        b.tube(-e+x,lerp(h0,h1,t)+.019,n+z,.009,.009,.018,0xa17d57,5)
      }
    }
  }
  rod(0,1,top,.071,.029,crown)
  rod(0,1,.72,.045,.019,iron)
  if(kind==='apron')rod(0,1,.263,.008,.008,0x867768)
  else{
    rod(0,1,.093,.032,.025,frame)
    const gap=kind==='concrete'?.148:.096
    const bars=Math.ceil(L/spans/gap)
    for(let i=0;i<spans;i++)for(let j=1;j<bars;j++){
      post((i+j/bars)/spans,.011,.719,.087,iron)
    }
  }
}
function stairs(b,shades,obstacle,quad,start,end,split){
  const [a,u,v,d]=quad
  const runs=split?[0,.35,.7,1.05,1.4,3.5,3.85,4.2,4.55,4.9]:
      Array.from({length:12},(_,i)=>.35*i)
  const rise=(start-end)/runs.length
  const inner=t=>through(u,a,t),outer=t=>through(v,d,t)
  const slope=turn(u,a)
  for(let i=1;i<runs.length;i++){
    const t0=runs[i-1],t1=runs[i],tread=start-rise*i
    const p=inner(t0),q=inner(t1),r=outer(t1),s=outer(t0)
    plate(b,[p,q,r,s],tread,.045,grate,3,slope)
    channel(b,q,r,tread+.002,tread+.002,.026,.056,0xa17756)
    channel(b,p,s,tread+.012,tread+.012,.024,.058,frame)
    if(t1-t0>.55){
      for(const l of [t0+.7,t0+1.4])channel(b,inner(l),outer(l),tread-.015,tread-.015,.048,.17)
    }
    const [e,n]=lerp2(q,s,.5)
    obstacle(e,n,t1-t0+.08,2.09,tread+1.31,Math.cos(slope),Math.sin(slope))
  }
  const run=runs.at(-1)
  for(const [from,to,y,h] of split?[[0,1.4,start,start-rise*5],[1.4,3.5,start-rise*5,start-rise*5],[3.5,run,start-rise*5,end]]:[[0,run,start,end]]){
    barrier(b,inner(from),inner(to),y,h,'steel',from===0)
    for(const f of [inner,outer])channel(b,f(from),f(to),y-.026,h-.026,.075,.246)
    const [e,n]=lerp2(inner(from),outer(to),.5)
    shades.ambient(e,n,to-from,2.08,slope,.85,.54)
  }
}


function seats(b,ground,shades,obstacle){
  for(const [verts,y] of [[plan.upper_bench,upper],[plan.middle_bench,middle],[plan.lower_bench,lower]]){
    const h=y+.426
    // Bury the unsupported corner at the top of the first flight.
    plate(b,verts,h,y===upper?.721:.62,stone,1.15)
    for(let i=0;i<verts.length;i++){
      const p=verts[i],q=verts[(i+1)%verts.length]
      const [e,n]=lerp2(p,q,.5),angle=turn(p,q)
      b.contact(p,q,.025,.191,.396)
      channel(b,p,q,h+.002,h+.002,.016,.018,0xaca393)
      shades.ambient(e,n,mag(p,q),.37,angle,.68,.37)
      obstacle(e,n,mag(p,q),.6,h+.051,Math.cos(angle),Math.sin(angle))
      const len=mag(p,q),dist=h-ground.elevation(e,n)
      if(y!==upper&&dist>.54)channel(b,p,q,h-.604,h-.604,.136,dist-.2,0x645d54)
      // Section joints on long precast pieces.
      if(len>2.5&&i<3){
        for(const t of len>4?[.32,.66]:[.5]){
          const a=lerp2(p,q,t),v=[a[0]+.326*Math.sin(angle),a[1]-.326*Math.cos(angle)]
          const m=lerp2(a,v,.53)
          if(!overlookMask(...m))continue
          channel(b,a,v,h+.004,h+.004,.005,.008,0x655a50)
        }
      }
    }
  }
  // A small dark insert in the lower return is visible in the nadir
  // image. Do not invent lettering for a plate we cannot read.
  const a=plan.lower_bench[2],d=plan.lower_bench[1]
  const [e,n]=lerp2(a,d,.687)
  b.frame([-e,n],.997,-.074,()=>{
    b.slab(0,lower+.427,-.216,.781,.009,.316,0x53514d)
    for(let i=-4;i<=4;i++)b.slab(i*.077,lower+.437,-.216,.009,.006,.277,0x817d74)
  })
}

function returnSteps(b){
  const a=plan.lower_concrete[1],d=plan.lower_concrete[0]
  const angle=turn(a,d)
  const length=mag(a,d)
  // A short concrete return joins the lower gravel apron to the
  // projecting steel nose. Its height is inferred from oblique views.
  const f=(t,s)=>[a[0]+t*Math.cos(angle)-s*Math.sin(angle),a[1]+t*Math.sin(angle)+s*Math.cos(angle)]
  for(let j=0;j<2;j++){
    const u=j*.296,v=(j+1)*.296
    const p=f(0,u),q=f(length-.21*j,u),r=f(length-.21*(j+1),v),s=f(0,v)
    const top=lower-(lower-landing)*(j+1)/3
    plate(b,[p,q,r,s],top,top-landing+.13,stone,1.17,angle)
    channel(b,r,s,top+.003,top+.003,.014,.018,0xb9b4ac)
  }
}

function spillStones(b,ground,shades){
  const rand=random(282822)
  const a=plan.lower_stair[2],d=plan.lower_stair[3]
  const shape=new T.IcosahedronGeometry(1,1)
  const blocks=new T.IcosahedronGeometry(1,2)
  const chip=(r,h,seed,tint,verts=shape.attributes.position)=>{
    function point(i){
      const a=verts.getX(i),b=verts.getY(i),c=verts.getZ(i)
      const grit=.093*Math.sin(4*a+9*b+4*c+seed)+.069*Math.sin(9*a+3*b-7*c)
      // Split a shallow cap off the top, with two steeper fractures.
      const radius=1.+grit
      const x=clamp((a-.127*c)*radius,-.72+.1*b,.9-.17*c)
      const z=clamp((c+.124*b)*radius,-.9+.17*a,.88+.07*b)
      const y=Math.min(b*radius,.77-.35*a+.13*c)
      return [x*r,h+y*r*(.72+.198*Math.sin(seed)),z*r*(.75+.145*Math.cos(seed)),x,y]
    }
    for(let i=0;i<verts.count;i+=3)b.facet([point(i),point(i+1),point(i+2)],tint,1,4)
  }
  for(let j=0;j<3;j++){
    let t=0
    while(t<1.){
      const reach=.112+.23*rand()
      t+=reach/5.6
      const [e,n]=lerp2(a,d,t)
      const z=n-.24-j*.324+.12*rand(),h=ground.elevation(e,z)
      const x=e+.21*(rand()-.5)
      if(t<.99){
        const c=[0x8a8376,0x6d645d,0x7e7e74,0x96938a,0x797874][Math.floor(5*rand())]
        const y=h+.093*reach
        // Vary the angular rock faces as well as the colour and size.
        b.frame([-x,z],Math.cos(t*17+j),Math.sin(t*17+j),()=>{
          chip(reach*1.19,y,rand()*60,c,reach*1.19>.26?blocks.attributes.position:undefined)
        })
        shades.ambient(x,z,reach*1.2,reach*1.4,0,.81,.26)
      }
      t+=reach/5.6
    }
  }
  // Loose fill beneath the outer corner and alongside the grey apron.
  // Keep the pieces out of the grating, steps and traffic lanes.
  const scatter=random(250822)
  for(const [a,d,num,wide] of [[plan.upper_bench[2],plan.upper_bench[3],12,.31],
      [plan.upper_bench[3],plan.upper_bench[4],37,.57],[[7.4,-31.77],[9.7,-34.05],24,.76]]){
    const angle=turn(a,d)
    for(let j=0;j<num;j++){
      const r=.034+.129*scatter()**2,off=.06+wide*scatter()**2
      const [u,v]=lerp2(a,d,(j+scatter())/num)
      const x=u+Math.sin(angle)*off,z=v-Math.cos(angle)*off
      const h=ground.elevation(x,z)
      const tint=[0x706859,0x756c62,0x5c5954,0x837a69,0x56534d][j%5]
      const theta=6.28*scatter()
      b.frame([-x,z],Math.cos(theta),Math.sin(theta),()=>chip(r,h-r*.14,scatter()*47,tint))
      if(r>.085)shades.ambient(x,z,r*1.5,r,theta,.64,.146)
    }
  }
  // The outer verge has several times the gravel density of the wheel
  // lanes. Small angular chips sit in the terrain, never on a raised strip.
  const fines=new T.IcosahedronGeometry(1,0)
  for(let i=0;i<287;i++){
    const s=(i<132?-.09:4.83)+scatter()*(i<132?17.96:6.54)
    const t=i<132?-2.36-.979*T.MathUtils.smoothstep(s,5,16)-scatter()**2*1.9:
      1.41+.36*(s-5.21)+1.85*(scatter()+scatter()-1)
    const x=.19+.584*s+.81175*t,z=-27.5-.81175*s+.584*t
    if(overlookMask(x,z,-.166))continue
    const r=(i<132?.024:.031)+(i<132?.062:.108)*scatter()**2.34,theta=6.28*scatter()
    const tint=[0x706455,0x88857a,0x57534c,0x786c5b,0x655849][i%5]
    const h=ground.elevation(x,z)-.192*r
    b.frame([-x,z],Math.cos(theta),Math.sin(theta),()=>chip(r,h,48*scatter(),tint,fines.attributes.position))
    if(r>.082)shades.ambient(x,z,r*1.43,r*1.2,theta,.58,.136)
  }
  fines.dispose()
  blocks.dispose()
  shape.dispose()
}

// Use the same vertical envelopes for the ship and the physical steps.
// A thin row of oriented obstacles follows each outer rail. A single
// bounding box around the entire complex would close off the river.
function protect(verts,h,obstacle,shades,ao){
  for(const [i,p] of verts.entries()){
    const q=verts[(i+1)%verts.length],len=mag(p,q)
    const angle=turn(p,q),count=Math.max(1,Math.ceil(len/2.78))
    for(let j=0;j<count;j++){
      const a=lerp2(p,q,j/count),d=lerp2(p,q,(j+1)/count)
      const [e,n]=lerp2(a,d,.5)
      obstacle(e,n,len/count+.1,1.53,Math.max(level(h,a),level(h,d))+1.18,Math.cos(angle),Math.sin(angle))
      shades.ambient(e,n,len/count,ao>.64?1.07:.41,angle,ao,.62)
    }
  }
}

export function overlook(scene,uniforms,ground,obstacle,shades){
  const b=batch()
  const pixels=inflateMap(light.cover)
  b.contact=contact(pixels)
  const {upper_steel:A,middle_steel:B,lower_steel:C,approach_concrete:road,
    upper_stair:first,lower_stair:second}=plan
  for(const [p,height,ang] of [[road,apron,turn(road[0],road[5])],
      [plan.upper_concrete,upper,turn(A[1],A[0])],[plan.lower_concrete,lower,turn(C[7],C[8])]]){
    plate(b,p,height,p===plan.upper_concrete?.51:.438,stone,1,ang)
    protect(p,height,obstacle,shades,.44)
  }
  for(const [p,h,angle] of [[A,upper,turn(A[2],A[3])],[B,middle,turn(B[2],B[1])],[C,landing,turn(C[6],C[5])]]){
    plate(b,p,h,.036,grate,3,angle)
    joists(b,p,h,angle)
    protect(p,h,obstacle,shades,.86)
  }
  for(const [a,q] of [[0,6],[6,5]])barrier(b,road[a],road[q],apron(...road[a]),apron(...road[q]),'apron',a===0)
  barrier(b,A[2],A[3],upper,upper,'steel',false)
  barrier(b,A[3],first[1],upper,upper,'steel',false)
  barrier(b,first[0],B[2],middle,middle,'steel',false)
  barrier(b,B[2],B[1],middle,middle,'steel',false)
  barrier(b,B[1],second[1],middle,middle,'steel',false)
  barrier(b,C[7],C[6],landing,landing)
  barrier(b,C[6],C[5],landing,landing,'steel',false)
  barrier(b,C[5],C[4],landing,landing,'steel',false)
  barrier(b,second[0],C[7],lower,lower,'concrete',false)
  barrier(b,C[7],C[8],lower,lower,'concrete',false)
  stairs(b,shades,obstacle,first,upper,middle,false)
  stairs(b,shades,obstacle,second,middle,lower,true)
  returnSteps(b)
  for(const [a,d,z] of [[A[2],A[3],upper],[B[2],B[1],middle],[C[6],C[5],landing],[C[5],C[4],landing]]){
    pillars(b,ground,shades,a,d,z)
  }
  seats(b,ground,shades,obstacle)
  spillStones(b,ground,shades)
  const geo=b.geometry()
  geo.computeVertexNormals()
  const field=new T.DataTexture(pixels,light.nx,light.ny)
  field.generateMipmaps=true
  field.minFilter=T.LinearMipmapLinearFilter
  field.magFilter=T.LinearFilter
  field.needsUpdate=true
  shades.occlusion?.(-18,-46,192,144,inflateMap(light.soil))
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,
    uniforms:{...uniforms,platformLight:{value:field}},side:T.DoubleSide
  }))
  mesh.material.addEventListener('dispose',()=>field.dispose())
  mesh.name='Kirkjufellsfoss · 东岸三层观景台'
  mesh.userData.riverCaster=true
  scene.add(mesh)
  return mesh
}

