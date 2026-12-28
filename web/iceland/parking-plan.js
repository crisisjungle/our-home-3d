import survey from './map.json'
import {parkingSurvey} from './parking-data.js'
import {entryMask,entryLight} from './farm-entry.js'

// The January 2026 oblique and two longer views share these local axes.
// scripts/iceland/reconstruction/carpark.py measures offsets and spacing.
// Origin at the open end of the centre aisle, z increases towards Route 54.
// Retain the original OSM connections and the outer gravel underneath.
export const angle=.3294
const c=Math.cos(angle),s=Math.sin(angle),east=-29.94054,north=168.20147
export const point=(x,z)=>[east+c*x-s*z,north+s*x+c*z]
export const local=(e,n)=>[(e-east)*c+(n-north)*s,(n-north)*c-(e-east)*s]
const approach=818169507,aisle=1264564913
export const inParking=id=>id===approach||id===aisle||id===1264564912||id===837402684
const join=id=>local(...survey.roads.find(way=>way[0]===id)[2][0])

// Inner and outer ends of each stroke, number of bays, spacing. The two
// broad accessible bays lie immediately south of the first normal row.
export const rows=[
  [-19.95,-14.95,22,2.557],
  [-1.57,-6.57,11,2.548],
  [1.57,6.57,10,2.548],
  [15.29,19.67,4,11.208]
]
// The cross-lines turn slightly south towards the east of the lot. Keep
// the adjustment continuous through both turning loops and the long bays.
export const stripeSlope=.0094
export const shift=x=>-stripeSlope*Math.max(-6.5,x)
export const diagonal=[29.54,4.816,.3143]
const walk=[[-20,-10],[-15,-10],[.17,-18.77],[1.22,-19.18],[2.44,-19.38],
  [3.65,-19.34],[4.83,-19.05],[5.91,-18.52],[6.95,-17.68],[19.75,-1.63]]
export const lot=[[-20.36,56.74],[-20.26,-10.24],[-15.11,-10.24],
  ...walk.slice(2,-1).map(([x,z])=>[x,z-.26]),[20,-1.88],[20.05,44.88],
  [18.93,47.43],[16.93,49.62],[13.41,51.95],[-4.55,61.65],[-8.84,65.13],[-12.4,57.27]]
// The pale triangular approach in the winter photograph splits around
// undisturbed turf. Leave the separate long gravel trail on its own mesh.
export const fork=[
  [-22.57,-34.1,-19.92,-34.1],[-22.6,-38.92,-19.85,-36.52],
  [-22.64,-45.6,-19.35,-38.03],[-19.86,-44.57,-17.02,-38.56],
  [-14.71,-43.16,-13.23,-36.01],[-8.96,-39.95,-9.37,-33.48],
  [-6.53,-37.45,-7.81,-32.39]
]
const apron=[[-22.37,-6.16],[-19.3,-6.16],[-13.91,-9.48],[2.63,-17.8],
  [19.68,-.4],[21.67,-2.67],[6.21,-24.32],...fork.map(([x,z])=>[x,z]).reverse()]
const island=[[-19.85,-36.52],[-20.01,-17.47],[-19.09,-15.42],[-17.43,-15.23],
  [-13.28,-18.45],[-6.76,-25.97],[-7.81,-32.39],[-17.02,-38.56],[-19.35,-38.03]]
const verge=[[-22.29,-8.87],[-24.26,10.83],[-24.01,39.72],[-25.46,59.68],
  [-24.04,63.22],[-20.16,63.12],[-12.53,59.39],[-12.9,54.71],[-19.72,2.99],[-19.74,-9.05]]
// Work in the local frame of Route 54 here. Along is eastbound, set-back
// increases towards the parking lot. Keep the original carriageway join.
const [mouthE,mouthN]=survey.roads.find(r=>r[0]===approach)[2][0]
const tx=.9427978502,tn=-.3333649857
export const exitPoint=(a,b)=>[mouthE+tx*a+tn*b,mouthN+tn*a-tx*b]
export const exitMarker=[2.22,6.61]
export const yieldRow=Array.from({length:6},(_,i)=>[-5.73+i*1.025,5.65+i*.035])
const turn=(a,b,r)=>[...local(...exitPoint(a,b)),r]
const access=[[-9.47,52.31,3.52],[-9.36,57.16,3.16],[-9.03,63.8,2.79],
  [-8.37,70.27,2.74],[-7.12,75.54,2.67],[-5.28,80.73,2.56],[-2.91,85.66,2.52],
  [.87,91.58,2.63],turn(-6.57,26.7,2.79),turn(-6.64,19.4,2.96),turn(-6.55,14.9,3.08)]
// Western lip and the longer outer curve estimated in 34476920 and
// DJI 0828. Extend under the near edge only. The small jog at zero keeps
// the map anchor on asphalt without pushing the lay-by across the road.
const flare=[[-9.5,18.18],[-9.83,14.53],[-10.13,12.61],[-10.43,11.34],
  [-10.86,10.09],[-11.42,8.91],[-12.11,7.82],[-12.89,6.86],[-13.8,6.03],
  [-14.78,5.31],[-15.89,4.69],[-17.02,4.22],[-18.16,3.84],[-19.16,3.56],
  [-19.14,2.08],[-5.45,2.08],[-2.62,-1.52],[2.29,-1.52],[4.18,1.53],[8.15,1.54],
  [8.15,3.22],[6.18,3.56],[4.69,3.88],[3.3,4.36],[2.1,4.94],[1.1,5.68],
  [.27,6.48],[-.63,7.4],[-1.52,8.39],[-2.24,9.4],[-2.83,10.28],
  [-3.12,11.46],[-3.34,12.87],[-3.49,15.12],[-3.66,18.18]]
  .map(([u,v])=>exitPoint(u,v))

// Signed distances at quarter-metre intervals in the last 512 rows of
// yardPaths. The same triangles carry both the paint and the road surface.
// Scan each edge only within the rows it crosses or shades. Clip before
// writing, including the southern path as it blends into the older mesh.
export function parkingMask(data,width,offset){
  const px=e=>(e+96)*4,py=n=>(n-124)*4
  const lo=t=>Math.max(0,Math.floor(t)-12)
  const put=(i,j,ch,d)=>{
    const k=2*(width*(j+offset)+i)+ch
    data[k]=Math.max(data[k],Math.min(255,Math.round(154+52*d)))
  }
  function segment(a,b){
    const [x,z]=a,dx=b[0]-x,dz=b[1]-z
    return {x,z,dx,dz,inv:1/(dx*dx+dz*dz)}
  }
  function along(e,n,k){
    return Math.min(1,Math.max(0,((e-k.x)*k.dx+(n-k.z)*k.dz)*k.inv))
  }
  function gap(e,n,k,t){
    return (e-k.x-k.dx*t)**2+(n-k.z-k.dz*t)**2
  }
  function polygon(ch,...rings){
    const edges=rings.flatMap(ring=>ring.map((p,i)=>segment(p,ring[(i+1)%ring.length])))
    const x=edges.map(k=>px(k.x)),z=edges.map(k=>py(k.z))
    const ja=lo(Math.min(...x)),jb=Math.min(512,Math.max(...x)+12)
    const ia=lo(Math.min(...z)),ib=Math.min(width,Math.max(...z)+12)
    for(let j=ja;j<jb;j++){
      const e=(j+.5)*.25-96
      const spans=[],near=[]
      for(const k of edges){
        const h=e-k.x
        if((h<0)!==(h<k.dx))spans.push(k.z+k.dz*h/k.dx)
        if(h>Math.min(0,k.dx)-3&&h<Math.max(0,k.dx)+3)near.push(k)
      }
      for(let i=ia;i<ib;i++){
        const n=(i+.5)*.25+124
        let d=9,inside=false
        for(const cut of spans)if(n<cut)inside=!inside
        for(const k of near)d=Math.min(d,gap(e,n,k,along(e,n,k)))
        if(inside||d<9)put(i,j,ch,(inside?1:-1)*Math.sqrt(d))
      }
    }
  }
  function strip(ch,line){
    for(let t=1;t<line.length;t++){
      const [x,z,r]=line[t-1],[X,Z,R]=line[t]
      const a=point(x,z),b=point(X,Z),k=segment(a,b)
      const l=lo(px(Math.min(a[0]-r,b[0]-R))),u=Math.min(512,px(Math.max(a[0]+r,b[0]+R))+12)
      const m=lo(py(Math.min(a[1]-r,b[1]-R))),v=Math.min(width,py(Math.max(a[1]+r,b[1]+R))+12)
      for(let j=l;j<u;j++)for(let i=m;i<v;i++){
        const e=(j+.5)*.25-96,n=(i+.5)*.25+124,a=along(e,n,k)
        put(i,j,ch,r+(R-r)*a-Math.sqrt(gap(e,n,k,a)))
      }
    }
  }
  const world=ring=>ring.map(([x,z])=>point(x,z))
  polygon(1,parkingSurvey.surface[1].slice(1))
  polygon(1,world(apron),world(island))
  polygon(1,world(verge))
  strip(1,[[...join(837402684),.66],[-23,-15.44,.87],[-19.28,-14.36,1.29]])
  polygon(0,world(lot))
  polygon(0,flare)
  strip(0,access)
  entryMask(polygon,data,width,offset)
}

const number=x=>x.toFixed(4)
const vec=pair=>'vec2('+pair.map(number).join(',')+')'
const span=(a,b)=>'d=min(d,lotLine(q,'+vec(a)+','+vec(b)+'));'
const row=([a,b,n,step])=>'d=min(d,bayLines(q,'+vec([Math.min(a,b),Math.max(a,b)])+','+
  number(step)+','+number(n*step)+'));'
const [start,interval,tilt]=diagonal
export const parkingLight=`
  ${entryLight}
  // All distances below are metres. Integrate the narrow paint over the
  // pixel instead of pushing a second surface towards the camera.
  float lotLine(vec2 p,vec2 a,vec2 b){
    vec2 t=b-a;
    return length(p-a-t*clamp(dot(t,p-a)/dot(t,t),0.,1.));
  }
  float bayLines(vec2 p,vec2 ends,float pitch,float extent){
    float z=clamp(pitch*floor(.5+p.y/pitch),0.,extent);
    return length(p-vec2(clamp(p.x,ends.x,ends.y),z));
  }
  float lotInk(float d,float r,float aa){
    return clamp(.5+.5*(r-d)/aa,0.,min(1.,r/aa));
  }
  vec2 exitUV(vec2 pt){
    return mat2(${tx},${tn},${tn},${-tx})*(pt-${vec([mouthE,mouthN])});
  }
  // Six weathered yield teeth. Unit spacing and a very slight skew
  // follow the oblique sequence. Faces point at cars leaving the lot.
  float exitPaint(vec2 road,float db,float aa){
    vec2 first=${vec(yieldRow[0])};
    vec2 pitch=${vec(yieldRow[1].map((x,i)=>x-yieldRow[0][i]))};
    float i=clamp(floor((road.x-first.x)/pitch.x+.5),0.,5.);
    vec2 q=road-(first+i*pitch);
    float sd=max(-q.y,max(q.y-.601,.867*abs(q.x+.044*q.y)+.37*q.y-.222));
    float teeth=(1.-smoothstep(-aa,aa,sd))/(1.+4.25*aa*aa);
    float mid=lotLine(road,vec2(-6.29,5.81),vec2(-6.56,17.03));
    mid=min(mid,lotLine(road,vec2(-6.56,17.03),vec2(-6.62,22.51)));
    float edge=lotInk(abs(db-.249),.044,aa)*smoothstep(3.92,5.26,road.y);
    return max(.95*teeth,max(edge*.63,lotInk(mid,.047,aa)*.56));
  }
  float lotArrow(vec2 p,vec2 tip,vec2 dir,float aa){
    vec2 q=vec2(dot(p-tip,vec2(dir.y,-dir.x)),dot(tip-p,dir));
    float shaft=lotInk(lotLine(q,vec2(0.,1.82),vec2(0.,5.07)),.061,aa);
    float head=max(abs(q.x)-.178*q.y,q.y-2.02);
    return max(shaft,1.-smoothstep(-aa,aa,head));
  }
  float lotAccess(vec2 p,float aa){
    // Forward-leaning wheelchair pictogram. Both face the approach lane.
    vec2 t=vec2(p.y+2.5,-p.x-17.37);
    if(t.x< -2.5)t.x+=5.;
    if(max(abs(t.x),abs(t.y))>.93)return 0.;
    vec2 wheel=t+vec2(.15,.21);
    float d=abs(length(wheel)-.303);
    if(wheel.x<0.&&wheel.y>.095)d=1.;
    d=min(d,lotLine(t,vec2(-.43,.286),vec2(-.25,.531)));
    d=min(d,lotLine(t,vec2(-.25,.531),vec2(.104,.27)));
    d=min(d,lotLine(t,vec2(.104,.27),vec2(-.139,.067)));
    d=min(d,lotLine(t,vec2(-.139,.067),vec2(.36,.036)));
    d=min(d,lotLine(t,vec2(.36,.036),vec2(.33,-.354)));
    d=min(d,lotLine(t,vec2(-.21,.443),vec2(.022,.262)));
    return max(lotInk(d,.076,aa),lotInk(length(t-vec2(.257,.521)),.145,aa));
  }
  float lotPaint(vec2 p,float aa){
    vec2 q=vec2(p.x,p.y+${number(stripeSlope)}*max(-6.5,p.x));
    if(q.y>62.||q.y< -20.||aa>.78)return 0.;
    float d=20.;
    ${rows.map(row).join('\n    ')}
    ${span([-1.57,0],[-1.57,28.03])}
    ${span([1.57,0],[1.57,25.48])}
    ${span([15.29,0],[15.29,44.82])}
    float extra=0.;
    if(q.y<1.){
      // Southern half-circle opens into the three-metre centre aisle.
      if(q.y<=0.)d=min(d,abs(length(q*vec2(1.,.967))-8.24));
      d=min(d,lotLine(vec2(abs(q.x),q.y),vec2(6.5,0.),vec2(8.24,0.)));
      d=min(d,bayLines(vec2(q.x,-q.y),vec2(-20.,-15.),5.,10.));
      ${span([-20,0],[-20,-10])}
      extra=lotAccess(q,aa);
      if(q.y< -1.){
        ${walk.slice(1).map((p,i)=>span(walk[i],p)).join('\n        ')}
        extra=max(extra,lotArrow(p,vec2(-4.16,-10.61),vec2(.746,-.666),aa));
      }
    }
    if(q.y>24.&&q.x<10.){
      ${span([-6.54,28.03],[-8.06,28.03])}
      ${span([-8.06,28.03],[-8.06,32.13])}
      ${span([6.54,25.48],[8.08,25.48])}
      ${span([8.08,25.48],[8.08,26.95])}
      vec2 r=vec2(q.x,q.y+${number(tilt)}*q.x-${number(start)});
      d=min(d,.952*bayLines(r,vec2(-8.06,8.08),${number(interval)},${number(3*interval)}));
      ${span([-4.98,50.34],[8.26,46.13])}
      ${span([-8.06,56.21],[5.58,51.91])}
      if(q.x< -4.98&&q.y<56.21)d=min(d,abs(length(q-vec2(-.927,56.21))-7.133));
      if(q.x>5.58&&q.y>46.13)d=min(d,abs(length(q-vec2(.688,46.13))-7.572));
      extra=lotInk(lotLine(q,vec2(-5.76,56.09),vec2(-4.19,60.76)),.234,aa);
      extra=max(extra,lotArrow(p,vec2(1.14,56.01),vec2(-.954,.300),aa));
    }
    if(q.x>10.){
      vec2 tip=vec2(q.y>22.?11.79:11.73,q.y>22.?40.84:5.03);
      extra=lotArrow(p,tip,vec2(0.,1.),aa);
    }
    return max(extra,lotInk(d,.058,aa))*(1.-smoothstep(.49,.78,aa));
  }
  vec3 parkingSurface(vec3 base,vec2 pt){
    // Two unused corners in this tile hold the entrance on the far side of Route 54.
    if(pt.x>0.||(pt.x> -22.&&pt.y>225.))return base;
    vec2 uv=vec2((pt.y-124.)/192.,.75+(pt.x+96.)/512.);
    if(uv.x<=.001||uv.x>=.999||uv.y<=.751||uv.y>=.999)return base;
    vec2 mask=texture2D(yardPaths,uv).rg;
    if(max(mask.r,mask.g)<.018)return base;
    vec2 q=mat2(${c},${-s},${s},${c})*(pt-${vec([east,north])});
    float aa=max(.006,.44*length(fwidth(q)));
    float fine=noise(pt*12.68);
    float large=fbm(pt*.29);
    float grit=farmSample(pt*.71,.0);
    float gravel=farmSample(pt*.296,.0);
    float shoulder=(mask.r-.604)*4.904;
    float edge=shoulder+1.46+1.37*(large-.5)+1.34*(fine-.5)+3.87*(gravel-.28);
    float apron=smoothstep(-.74,.48,edge);
    float path=smoothstep(.349,.76,mask.g+.203*(fine-.51));
    float tarmac=smoothstep(-.014-aa,.037+aa,shoulder+.17*(fine-.51));
    vec3 sand=vec3(.244,.206,.171)*(.034+1.56*gravel+2.84*grit+.36*large);
    sand*=.55+.38*fine+.19*path;
    float worn=fbm(pt*vec2(.52,.43));
    // A loop around both ends, irregularly polished wheel tracks and
    // spills at the long bays. Winter snow in the reference is transient.
    float arc=length(vec2(q.x,min(0.,q.y)+max(0.,q.y-43.+.25*q.x)));
    float lane=abs(arc-11.56+.67*(large-.5)+.28*sin(.34*q.y+.13*q.x));
    float track=(1.-smoothstep(.09,.63,abs(lane-.83)))*(.12+.87*large+.27*gravel);
    float dust=1.-smoothstep(.16,1.47,shoulder+.47*(worn-.44));
    float spill=smoothstep(.64,.87,noise(q*1.96)+.3*(worn-.46));
    float depot=1.-smoothstep(1.1,2.32,abs(q.x-17.39));
    float oil=smoothstep(.51,.81,noise(q*vec2(.83,.174))+.19*(worn-.46));
    float detail=1.-smoothstep(.018,.092,aa);
    float aggregate=mix(.5,noise(pt*51.08),detail);
    float chip=detail*smoothstep(.74,.88,aggregate+.24*(grit-.24));
    sand*=1.+detail*(.68*(aggregate-.5)+.19*chip);
    vec3 tar=vec3(.095,.091,.086)*(.016+.29*large+.36*fine+.91*grit+.36*worn+.32*aggregate+.42*chip);
    tar*=1.-.128*track-.076*(1.-smoothstep(.35,2.7,lane))-.084*spill;
    tar*=1.-depot*(.13+.27*spill+.29*oil);
    tar=mix(tar,sand,.51*dust);
    float paint=lotPaint(q,aa)*(.49+.45*fine+.28*large+.29*grit-.18*spill-.33*chip);
    if(pt.y>252.){
      vec2 road=exitUV(pt);
      float alpha=smoothstep(252.,261.,pt.y);
      // Darker tar at the highway join. Keep the worn edges in metres.
      float clay=1.-smoothstep(.02,1.31,shoulder+.34*(gravel-.32));
      vec3 sealed=vec3(.051,.052,.056)*(.32+.29*large+.19*fine+.87*grit+.22*worn+.21*aggregate);
      sealed*=.94+.086*sin(dot(road,vec2(3.62,.26)))+.50*chip;
      sealed*=mix(.74,1.,smoothstep(3.51,6.91,road.y));
      tar=mix(tar,mix(sealed,sand,.16*clay),alpha);
      sand*=mix(vec3(1.),vec3(.64,.61,.59),alpha);
      float wornPaint=exitPaint(road,shoulder,aa)*clamp(.15+.52*large+.4*fine-.46*chip,.04,1.);
      paint=mix(paint,wornPaint,alpha);
    }
    tar=mix(tar,vec3(.69,.684,.643),clamp(paint,.0,1.));
    vec3 light=surface(mix(sand,tar,tarmac),normalize(N.y<0.?-N:N),.95);
    light+=tarmac*vec3(.013,.016,.019)*(.38+.63*worn)*(lightMix.x+.62*lightMix.y);
    if(pt.y>252.){
      vec2 v=exitUV(pt)-${vec(exitMarker)};
      float pole=1.-smoothstep(.02,.28,length(v));
      vec2 sun=vec2(${tx},${tn})*(-sunDir.x)+vec2(${tn},${-tx})*sunDir.z;
      sun/=max(.173,sunDir.y);
      float contact=(1.-smoothstep(.017,.049+aa,lotLine(v,vec2(0.),-sun*2.37)))*.42;
      float panel=1.-smoothstep(.14,.39+aa,lotLine(v,-sun*1.94,-sun*2.29));
      light*=1.-.46*pole-max(panel*.46,contact)*smoothstep(.07,.28,sunDir.y);
    }
    return mix(base,light,max(apron,path)*smoothstep(124.31,127.73,pt.y));
  }
`
