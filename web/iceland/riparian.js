import * as T from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import survey from './shore.json'
import {bankCorners} from './sod-return.js'
import {eastBank} from './verge.js'
import {poolLevel,wetShingle} from './shingle.js'
import {poolRise} from './pool-stage.js'

// Orthophoto cover on the 2021 shoreline. Shape, relief of the living
// layer and individual blades are estimated on the same flight terrain.
const vertex=`
  attribute vec4 cover;
  varying vec4 v;
  varying vec3 p,N;
  uniform float seconds;
  void main(){
    v=cover;
    p=position;
    N=normal;
    if(v.x>1.5){
      float wind=sin(1.37*seconds+.79*p.z+.12*p.x)+.31*sin(.53*p.z+3.7*seconds);
      p.xz+=vec2(.014,.006)*wind*v.y*v.y;
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
const fragment=shared+`
  varying vec4 v;
  uniform sampler2D basalt,lichen,turf,joints,bankPhoto,gravelPhoto;
  uniform vec3 craft;
  uniform float flying,riverStage;
  vec3 projectStone(sampler2D tex,vec3 x,vec3 w){
    return texture2D(tex,x.xy,-.24).rgb*w.z+texture2D(tex,x.xz,-.24).rgb*w.y+
           texture2D(tex,x.zy,-.24).rgb*w.x;
  }
  void main(){
    vec3 ray=p-cameraPosition;
    float d=length(ray);
    ray/=d;
    vec3 dx=dFdx(p),dy=dFdy(p);
    vec3 n0=normalize(cross(dx,dy));
    vec3 n=normalize(mix(n0,normalize(N)*sign(dot(N,n0)),.74));
    vec3 source=texture2D(bankPhoto,bankUV(vec2(-p.x,p.z)),-.14).rgb;
    float blade=texture2D(turf,p.xz*.61,-.29).g-.5;
    if(v.x<-.5){
      vec2 uv=vec2(-p.x-6.,p.z+19.)/12.;
      vec4 sampleBar=texture2D(gravelPhoto,uv,-.31);
      float footprint=max(length(dx),length(dy));
      float detail=1.-smoothstep(.008,.042,footprint);
      float grain=(noise(p.xz*98.+.63*sampleBar.gb)-.5)*detail;
      float relief=sampleBar.a-.49;
      float pool=noise(p.xz*.93+.28*sampleBar.gb)-.5;
      // The same August gravel appears dry and pale in #32, dark with
      // a thin film in #99/100, and submerged in #135. Use world height
      // on the bed and every stone, not a fixed ordinary-flow waterline.
      float drawdown=1.-smoothstep(.0,1.,riverStage);
      float tide=riverStage<.5?${poolRise(0)}:riverStage>1.5?${poolRise(2)}:0.;
      float clearance=v.y-tide;
      float wet=1.-smoothstep(.037,.187,clearance+.029*relief+.057*pool);
      vec3 stone=sampleBar.rgb+(grain*.117+relief*.184+pool*.074);
      if(v.x> -1.5)stone=mix(stone,vec3(.024,.009,.002)+v.w*.77,.47);
      stone*=mix(vec3(.94,.88,.813),vec3(.79,.723,.697),wet);
      vec3 gradS=cross(dy,n),gradT=cross(n,dx);
      float area=dot(dx,gradS);
      float bump=relief*.025+.003*grain;
      n=normalize(n-(gradS*dFdx(bump)+gradT*dFdy(bump))/max(.000001,area));
      // Broken skylight on the crowns, dark interstices. At grazing angles
      // only the water film on a few facets catches the disc of the sun.
      vec3 reflected=reflect(ray,n);
      float edge=pow(1.-clamp(dot(n,-ray),0.,1.),4.3);
      float crown=smoothstep(-.047,.304,relief+.127*grain+.09*pool);
      if(v.x> -1.5)crown=max(crown,.77*smoothstep(.61,1.,v.z));
      float glitter=pow(max(.0,dot(reflected,sunDir)),97.)*lightMix.x;
      float halo=.0035+crown*(.031+.096*edge+.69*glitter);
      halo+=.017*(1.-smoothstep(-.003,.011,clearance+.005*relief));
      vec3 base=pow(clamp(stone,vec3(.047),vec3(.92)),vec3(2.13));
      vec3 lit=surface(base*(1.-.49*wet),n,.96)+mist(reflected)*halo*wet;
      if(drawdown>.0){
        float exposed=smoothstep(-.006,.019,clearance+.013*relief+.012*pool);
        float ash=clamp(.371+dot(stone,vec3(.233,.31,.203))+.19*relief+.16*grain,.33,1.);
        vec3 dust=vec3(.631,.558,.453)*ash*ash;
        vec3 halfN=normalize(mix(vec3(.0,1.,.0),n,.67));
        vec3 dry=surface(dust,halfN,.96)+incidentLight(p,.8,.47)*dust*(.49+.1*july);
        lit=mix(lit,dry,exposed*drawdown);
      }
      lit*=v.z*shipShadow(p,craft,flying);
      gl_FragColor=vec4(air(lit,ray,d),1.);
      #include <colorspace_fragment>
      return;
    }
    vec3 col;
    float bounce=1.,sheen=0.;
    if(v.x>1.5){
      float tip=clamp(v.y,0.,1.);
      n=normalize(vec3(.09,.93,.12)+.37*n0);
      // Dark stems under the canopy. Finer yellow-green tips catch the sky.
      vec3 root=mix(vec3(.363,.285,.14),vec3(.348,.423,.115),v.z);
      col=mix(root,source,.32)*(.82+.39*v.w+.32*blade);
      col+=vec3(.124,.104,.057)*tip;
      bounce=.42+.63*tip;
    }else{
      vec3 w=n*n;w*=w;w/=dot(w,vec3(1.));
      vec3 chip=projectStone(basalt,p*.63,w);
      vec3 moss=projectStone(lichen,p*.42,w);
      vec3 seam=projectStone(joints,p*.213+.011*moss,w)-.5;
      float fine=1.-smoothstep(.013,.052,max(length(dx),length(dy)));
      float grit=(noise((p.xz+vec2(.49,.83)*p.y)*53.)-.5)*fine;
      float speck=chip.g-.284+.24*grit+.21*seam.r;
      float growth=moss.g-.31+.23*blade+.16*grit;
      // Both rock and soil carry signed metres above the local stream.
      // Small changes in capillary height break up the dark wet edge.
      float wet=1.-smoothstep(-.025,.223,v.y+.18*seam.g+.24*growth);
      bool sod=v.x>.5;
      vec3 soil=mix(vec3(.334,.248,.164),source,.24);
      vec3 rock=vec3(.375,.357,.321)*(.76+.61*v.w);
      vec3 earth=(sod?soil:rock)*clamp(1.+1.38*speck+.72*seam.g+.33*growth+.5*seam.b,.41,1.63);
      vec3 plant=mix(vec3(.384,.435,.141),source,sod?.46:.21);
      plant*=1.+1.07*growth+.52*blade+.58*speck+.43*seam.g;
      float green=sod?.75*v.z+.21*n.y:.37*v.z+.45*n.y;
      float cap=smoothstep(.294,.771,green+1.25*growth+.33*seam.g-.36*wet);
      col=mix(earth,plant,cap);
      if(sod){
        col+=vec3(.211,.194,.119)*cap*smoothstep(.18,.41,growth+.81*blade+.23*seam.r);
        col=mix(source*(1.+.82*speck+.48*seam.g+.29*blade),col,smoothstep(.0,.036,v.w));
        float bank=smoothstep(26.8,28.4,-p.x)*(1.-smoothstep(36.67,38.1,-p.x))
          *(1.-smoothstep(-1.52,-.69,p.z))*smoothstep(-9.21,-8.39,p.z);
        float fringe=smoothstep(-.12,.22,v.y+.37*growth+.21*speck);
        vec3 peat=earth*(.57+.38*moss.g+.19*blade);
        vec3 grass=plant*vec3(1.08,1.03,.91)*(.84+.23*blade+.29*moss.g);
        col=mix(col,mix(peat,grass,fringe),bank*.73*(1.-smoothstep(.21,.61,v.y)));
        if(p.x< -63.18&&p.x> -69.73&&p.z>20.&&p.z<27.2){
          float amount=smoothstep(.006,.089,v.w+.029*seam.r);
          float cover=smoothstep(.36,.79,v.y+.54*growth+.38*seam.g+.24*blade);
          vec3 edge=earth*(.48+.48*moss.g+.42*blade+.11*speck);
          vec3 tread=plant*vec3(1.02,.97,1.04)*(.78+.22*blade+.29*moss.g);
          col=mix(col,mix(edge,tread,cover),amount*(1.-smoothstep(.98,1.56,v.y)));
        }
      }else col+=vec3(.41,.384,.339)*smoothstep(.19,.38,speck+.47*seam.g+.41*seam.b);
      if(!sod&&v.z<0.){
        float basaltFace=smoothstep(.967,1.367,1.+.44*speck+.17*growth+.1*seam.r);
        col=mix(earth*vec3(.856,.891,.914),col,.37)+.071*basaltFace;
        wet=max(wet,1.-smoothstep(.011,.171,v.y+.126*growth+.08*speck));
      }
      // The stones that break the raised lip of the lower pool have
      // dark faces in 68. Keep their surveyed centres and the wet edge.
      if(!sod&&p.x< -75.3&&p.x> -79.4&&p.z>5.23&&p.z<9.63){
        float bank=smoothstep(75.3,76.13,-p.x)*(1.-smoothstep(78.48,79.4,-p.x));
        bank*=smoothstep(5.23,6.65,p.z)*(1.-smoothstep(9.08,9.63,p.z));
        vec3 chipTone=vec3(.316,.296,.284)+.38*speck+.17*seam.g+.08*growth;
        col=mix(col,chipTone,.84*bank);
      }
      col*=1.-.34*wet;
      // Project the chip relief onto the actual surface, including the
      // steep clefts where an overhead texture would stretch vertically.
      float relief=.0061*(chip.g+.49*seam.b+.53*moss.g);
      vec3 u=cross(dy,n),b=cross(n,dx);
      float area=dot(dx,u);
      n=normalize(n-(u*dFdx(relief)+b*dFdy(relief))/max(.000001,area));
      bounce=.89+.11*smoothstep(.05,.46,v.y);
      float film=smoothstep(.036,.294,speck+.34*seam.g)*(1.-smoothstep(.01,.091,abs(v.y)));
      sheen=wet*(1.-.74*cap)*(.008+.064*film+.057*pow(1.-clamp(dot(-ray,n),0.,1.),3.));
    }
    vec3 base=pastureTint(pow(clamp(col,vec3(.017),vec3(.96)),vec3(2.17)));
    vec3 lit=(surface(base,n,.89)*bounce+sheen*mist(ray))*shipShadow(p,craft,flying);
    if(v.x>.5&&p.x< -63.2&&p.x> -69.46&&p.z>20.&&p.z<27.2){
      // On the return of the lower sill the overhang screens the sky.
      float station=(-p.x-62.71)*.611578+(p.z-18.09)*.898691;
      float depth=(-p.x-62.71)*.898708-(p.z-18.09)*.611633;
      float shade=smoothstep(3.54,4.29,p.y+.25*blade)*(1.-smoothstep(6.97,7.66,station));
      float ledge=depth+.28*smoothstep(5.28,6.36,station);
      float inside=1.-smoothstep(.225,.512,ledge+.14*blade);
      float tuft=smoothstep(.021,.127,v.w);
      lit=mix(lit,lit*vec3(1.14,1.27,1.02),tuft);
      lit*=mix(vec3(1.07,1.13,.89),vec3(.047,.059,.052),shade*inside);
    }
    gl_FragColor=vec4(air(lit,ray,d),1.);
    #include <colorspace_fragment>
  }`

// View 83 shows a low grassy apron meeting the undercut on its right.
// The overhead survey sees the top rock in this small blind patch.
// Fit a cushion to the existing slope, including a buried ring on all
// sides. Its stems and roots share the ten-centimetre island grid.
function shelteredBank(ground){
  const {smoothstep}=T.MathUtils
  const rnd=random(86732),sod=[],tufts=[],chips=[]
  for(let j=271;j>=201;j--)for(let i=633;i<=693;i++){
    const e=i*.1,n=j*.1,h=ground.elevation(e,n)
    const s=(e-62.71)*.611578+(n-18.09)*.898691
    const edge=Math.min(j-201,271-j,i-633,693-i)
    const pad=.51+.21*Math.sin(7.45*e-4.39*n)+.14*Math.sin(n*13.68+2.4*e)+.26*(rnd()-.5)
    const ragged=.16*Math.sin(e*3.82-n*2.19)+.28*(pad-.41)+.051*(rnd()-.5)
    const cover=smoothstep(edge,0,7)*smoothstep(s+ragged,3.86,4.67)
      *(1.-smoothstep(s+ragged,7.71,10.12))
      *smoothstep(h+ragged,2.29,3.14)*(1-smoothstep(h+ragged,5.14,5.86))
    const lift=Math.round(-18+cover*(82+73*pad+41*(rnd()-.5)))
    const green=Math.round(123+75*pad+23*(rnd()-.5))
    sod.push(i*10,j*10,lift,Math.round((h-2.29)*1000)+lift,1,green,94)
    if(s>5.77&&h<5.05&&lift>42&&rnd()<.27+.29*pad){
      tufts.push(i*10,j*10,Math.round(56+73*rnd()),Math.round(4e3*(rnd()-.5)),2,green,89)
    }
  }
  // Scattered fragments under the eroded edge are modelled. Place
  // each on the sloping strand and bury the bottom ring in its bed.
  const seed=random(34549)
  for(let i=0;i<174;i++){
    const n=21.04+4.75*seed(),e=65.46+.292*(n-21.04)+1.96*seed()
    const h=ground.elevation(e,n)
    if(h<2.24||h>2.98||seed()<.41+.27*Math.sin(3.84*n-.63*e))continue
    const r=.032+.104*seed()**2
    chips.push(Math.round(e*100),Math.round(n*100),Math.round(r*1000),
      Math.round((h-2.29)*1000),0,Math.round(52+59*seed()),Math.round(41+81*seed()))
  }
  return sod.concat(tufts,chips)
}

// Two protruding blocks on the return from the low fall. Plan outlines
// follow the 2021 survey. The height of the square shoulder above the
// water comes from the 2011 and 2015 bank views at different tide marks.
function mouthStones(ground,xyz,style,faces,protect){
  const randomEdge=random(47442)
  const blocks=[
    // e, n, half-width, half-length, water level, exposed height, yaw
    [84.15,18.82,.537,.748,.98,.696,.103],
    [103.64,29.45,.557,.49,0,.454,-.476],
    [82.48,19.34,.26,.21,1.22,.171,.53],
    [82.76,17.47,.275,.51,1.19,.32,.29],
    [83.38,17.95,.15,.142,1.1,.213,-.27],
    [86.35,19.22,.148,.13,.67,.253,-.41],
    [87.62,21.55,.206,.186,.52,.124,-.21],
    [88.43,21.75,.134,.118,.47,.084,.74],
    [89.05,19.69,.325,.477,.435,.481,-.27],
    [90.14,18.12,.266,.284,.37,.29,.261],
    [90.19,17.04,.338,.423,.37,.653,-.141],
    [89.66,16.51,.134,.211,.4,.575,.4],
    [95.81,22.9,.291,.234,.06,.171,.37],
    [95.3,22.34,.174,.139,.08,.09,.15],
    [149.36,33.39,.177,.188,0,.129,.44],
    [172.03,36.23,.218,.157,0,.132,-.397],
    [176.22,44.34,.171,.182,0,.193,.89]
  ]
  // Clusters of small gravel sit just above and below the waterline.
  // Their distribution follows the strip, not individually measured stones.
  const beach=random(93824)
  for(let i=0;i<177;i++){
    const x=133.7+51.1*beach()
    let a=15,b=43
    for(let j=0;j<11;j++){
      const n=(a+b)*.5
      if(ground.elevation(x,n)>.01)a=n
      else b=n
    }
    const n=a-.62*beach()+.251*beach()
    const y=ground.elevation(x,n)
    if(y<-.116||y>.335)continue
    const r=.045+.128*beach()**2
    blocks.push([x,n,r,r*(.56+.56*beach()),0,Math.max(.014,y+r*(.416+.357*beach())),6.28*beach()])
  }
  for(const [e,n,rx,rz,h,rise,turn] of blocks){
    const slab=rx>.5
    const steps=slab?24:e>120?6:12,count=slab?8:e>120?4:5
    const cosine=Math.cos(turn),sine=Math.sin(turn)
    const shape=slab&&e<100?.366:.74
    const root=xyz.length/3
    let span=0,top=0
    function point(x,y,z){
      xyz.push(-x,y,z)
      style.push(0,y-h,-.337,.65+.174*randomEdge())
      span=Math.max(span,Math.abs(x-e),Math.abs(z-n));top=Math.max(top,y)
      return xyz.length/3-1
    }
    const power=v=>Math.sign(v)*Math.abs(v)**shape
    for(let j=0;j<steps;j++){
      const a=2*Math.PI*j/steps
      const phase=.93+.079*Math.sin(3*a+e)+.046*Math.sin(6*a+n)+.033*randomEdge()
      const bevel=.21+.085*Math.cos(a*3+n)+.067*Math.sin(a)
      const crown=.893+.138*Math.cos(a-.74)+.071*Math.sin(a*4+.8)
      for(let k=0;k<count;k++){
        const t=k/(count-1)
        const lip=Math.max(0,(t-.571)/.429)
        const scale=phase*(1.065+.046*randomEdge()-bevel*lip*lip-.283*lip**4)
        const u=rx*(scale*power(Math.cos(a))-.11*t),v=rz*(scale*power(Math.sin(a))+.11*t)
        const x=e+u*cosine-v*sine,z=n+v*cosine+u*sine
        const base=Math.min(h,ground.elevation(x,z))-.16*rz
        const y=h+rise*(crown-.81*(1-lip)**2-1.63*Math.max(0,.54-t)+.052*(randomEdge()-.5))
        point(x,k===0?Math.min(base,y):y,z)
      }
    }
    const centre=point(e+.08*rx,h+.956*rise,n-.12*rz)
    for(let j=0;j<steps;j++){
      const a=root+count*j,b=root+count*((j+1)%steps)
      for(let k=0;k<count-1;k++)faces.push(a+k,b+k,b+k+1,a+k,b+k+1,a+k+1)
      faces.push(a+count-1,b+count-1,centre)
    }
    protect(e,n,span+.001,top)
  }
}

export function riverbank(scene,uniforms,ground){
  const rnd=random(39196)
  const a=inflateMap(survey.points)
  const surveyPoints=new Int16Array(a.buffer,a.byteOffset,a.byteLength/2)
  const xyz=[],style=[],faces=[]
  const {width,step,west,north,offsets}=survey.shingle
  // Occlusion under the 2,128 photographed stone centres. Store it in
  // the unused green channel of the bed, so no extra draw pass is needed.
  const shade=new Float32Array(width*width)
  function stoneContact(e,n,r){
    const u=(e-west)/step,v=(north-n)/step,extent=1.65*r/step
    const x0=Math.max(0,Math.ceil(u-extent)),z0=Math.max(0,Math.ceil(v-extent))
    for(let z=z0;z<=Math.min(v+extent,width-1);z++)for(let x=x0;x<=Math.min(u+extent,width-1);x++){
      const d2=((x-u)**2+(z-v)**2)/(extent*extent)
      const k=z*width+x
      shade[k]=Math.max(shade[k],.55*(1-T.MathUtils.smoothstep(d2,.08,1)))
    }
  }
  // Records are grouped by material so the foreground blades can be
  // dropped in one draw range. The edge is complete before they sprout.
  const ceiling=new Map(),edge=new Map()
  function cell(e,n){return Math.floor(e)*256+Math.floor(n)}
  function protect(e,n,span,top){
    for(let x=Math.floor(e-span);x<=e+span;x++)for(let z=Math.floor(n-span);z<=n+span;z++){
      const key=cell(x,z)
      ceiling.set(key,Math.max(top,ceiling.get(key)||0))
    }
  }
  function key(x,z){return x*2048+z} // 10 cm grid
  mouthStones(ground,xyz,style,faces,protect)
  const bedStart=xyz.length,mouth=faces.length
  let coarse=0
  for(const samples of [surveyPoints,shelteredBank(ground)])for(let i=0;i<samples.length;i+=7){
    const e=samples[i]*.01,n=samples[i+1]*.01,r=samples[i+2]*.001
    const kind=samples[i+4],tint=samples[i+5]/255,value=samples[i+6]/204
    const vertex=(x,y,z,v,t=tint,k=value)=>{
      xyz.push(-x,y,z);style.push(kind,v,t,k)
      return xyz.length/3-1
    }
    if(kind===2){
      const angle=samples[i+3]*.0005,c=Math.cos(angle),s=Math.sin(angle)
      // A tuft bends as a group. Vary the lean and centre of individual
      // blades so a very low flight sees an uneven silhouette.
      const arch=r<0,len=Math.abs(r)
      const count=arch?4+Math.floor(rnd()*6):6+Math.floor(rnd()*8)
      for(let j=0;j<count;j++){
        const root=len*Math.sqrt(rnd())*(arch?.64:1),a=rnd()*Math.PI*2
        const x=e+root*Math.sin(a),z=n+root*Math.cos(a)
        const y=ground.elevation(x,z)-.022
        const id=edge.get(key(Math.round(x*10),Math.round(z*10)))
        const lift=id===undefined?0:Math.max(0,style[4*id+3])
        const w=(arch?.0024:.0036)*(.71+2.24*rnd()+4.8*lift),dx=w*Math.cos(a),dz=w*Math.sin(a)
        const reach=len*(arch?.68+.51*rnd():.16+.71*rnd())
        const tipX=x+reach*(c+.81*Math.sin(a)),tipZ=z+reach*(s+.87*Math.cos(a))
        const green=T.MathUtils.clamp(tint+.39*rnd()-.24,.07,1),luma=value+.58*rnd()-(arch?.39:.26)
        const A=vertex(x-dx,ground.elevation(x-dx,z-dz)-.022,z-dz,0,green,luma)
        const B=vertex(x+dx,ground.elevation(x+dx,z+dz)-.022,z+dz,0,green,luma)
        if(arch){
          // Blades that trail over the damp toe bend past the cushion.
          // Leave their roots embedded even when a wave drops away.
          const X=x+.31*(tipX-x),Z=z+.31*(tipZ-z)
          const Y=y+lift+len*(.056+.258*rnd())
          const C=vertex(X-.63*dx,Y,Z-.63*dz,.38,green,luma)
          const D=vertex(X+.63*dx,Y,Z+.63*dz,.38,green,luma)
          const E=vertex(tipX,Y-len*(.54+.87*rnd()),tipZ,.79,green,luma)
          faces.push(A,B,C,B,D,C,C,D,E)
        }else{
          const C=vertex(tipX,y+lift+len*(.51+.78*rnd()),tipZ,1,green,luma)
          faces.push(A,B,C)
        }
      }
      continue
    }
    // The turf grows over the old loose stones. Keep their observed
    // pre-apron bed instead of perching them on top of the grass.
    const old=kind===0&&samples===surveyPoints?ground.apronHeight(e,n):undefined
    let h=old??ground.elevation(e,n)
    if(kind===0&&samples!==surveyPoints){
      const bed=Math.min(h,ground.elevation(e+r,n),ground.elevation(e-r,n),
        ground.elevation(e,n-r),ground.elevation(e,n+r))
      h=Math.min(h-.097*r,bed+.028)
    }
    const onBar=kind<0||wetShingle(e,n)>0
    const above=onBar?h-poolLevel:samples[i+3]*.001
    if(kind===1){
      // Rows arrive north to south. Share the previous three vertices
      // and the terrain diagonal so even the buried edges stay attached.
      const x=samples[i]/10,z=samples[i+1]/10
      const west=edge.get(key(x-1,z)),north=edge.get(key(x,z+1)),nw=edge.get(key(x-1,z+1))
      // At the toe of the meadow the peat wall breaks into small
      // rooted cushions. Keep shared vertices and all buried edges.
      let height=r
      if(r>0&&e>26.8&&e<38.1&&n<-.71&&n> -9.21){
        const m=T.MathUtils.smoothstep
        const reach=m(e,26.8,28.4)*(1-m(e,36.67,38.1))
        const fringe=m(above,-.149,.086)*(1-m(above,.14,.49))
        const pad=.54*Math.cos(e*5.87-n*2.19)+.28*Math.sin(e*15.36+n)+.18*Math.sin(n*25.75-7.1*e)
        height=T.MathUtils.clamp(r+fringe*reach*(.021+.078*pad),.003,.21)
      }
      const id=vertex(e,h+height,n,above+height-r,tint+.34*(value-.51),height)
      edge.set(key(x,z),id)
      if(nw!==undefined&&west!==undefined&&north!==undefined)faces.push(nw,west,north,west,id,north)
      protect(e,n,.101,h+height)
      if(samples===surveyPoints)coarse=faces.length
      continue
    }
    // Resolve the photographed island outcrops with more chipped rings.
    // Distant shingle and small pebbles only need a base and two layers.
    const broken=e>13&&e<42&&n<2.5&&n> -9&&r>.257
    const count=broken?Math.ceil(28*r)+6:kind<0?6:r<.14?4:r<.27?5:6
    const rows=broken?Math.ceil(8*r)+4:kind<0?4:3
    const start=xyz.length/3
    const across=.76+.32*rnd(),along=.61+.35*rnd()
    const height=kind<0?.014+r*(.26+.43*rnd()):r*((r>.72?.91:broken?.53:.28)+.44*rnd())
    const tilt=r*(rnd()-.5)*.43
    const turn=rnd()*2*Math.PI,c=Math.cos(turn),s=Math.sin(turn)
    const cx=r*(rnd()-.5)*.41,cz=r*(rnd()-.5)*.39
    const erosion=.65+1.8*rnd()
    let top=h+height,span=0
    if(kind<0)stoneContact(e,n,r)
    for(let j=0;j<count;j++){
      const phase=(j+.26*rnd())*Math.PI*2/count
      const radius=.91+.124*rnd()+.087*Math.cos(phase*3)+.054*Math.cos(phase*7)
      for(let k=0;k<rows;k++){
        const t=Math.max(0,(k-1)/(rows-2))
        const a=phase+(.59*rnd()-.29)*Math.PI*2/count
        const u=r*across*Math.cos(a),b=r*along*Math.sin(a)
        const size=radius*(.88+.19*rnd()+.11*Math.sin(t*Math.PI)-(kind<0?.43:.63)*t**erosion)
        const x=e+(u*c-b*s)*size+cx*t,z=n+(u*s+b*c)*size+cz*t
        const y=k===0?Math.min(h,ground.elevation(x,z))-.39*r:
          h+height*(-.203+1.01*t+.18*rnd())+tilt*Math.cos(a)*t
        const shade=kind<0?.5+.5*T.MathUtils.smoothstep(y-h,.004,height*.87):tint
        vertex(x,y,z,above+y-h,shade)
        top=Math.max(top,y)
        span=Math.max(span,Math.abs(x-e),Math.abs(z-n))
      }
    }
    const centre=vertex(e+cx,h+height,n+cz,above+height,kind<0?1:tint)
    for(let j=0;j<count;j++){
      const a=start+rows*j,b=start+rows*((j+1)%count)
      for(let k=0;k<rows-1;k++)faces.push(a+k,b+k,b+k+1,a+k,b+k+1,a+k+1)
      faces.push(a+rows-1,b+rows-1,centre)
    }
    // Collision clearance uses a conservative obstacle footprint so a
    // projecting corner is protected, even between terrain vertices.
    protect(e,n,span+.001,top)
    if(samples===surveyPoints&&kind>=0)coarse=faces.length
  }
  // The shingle bed and its loose pebbles share an ENU texture. Keep
  // individual facets at the boundary so the waves lap around the bar.
  const lift=new Int8Array(inflateMap(offsets).buffer)
  const ids=new Int32Array(width*width).fill(-1)
  if(lift.length!==ids.length)throw Error('Invalid gravel surface')
  const put=(i,j)=>{
    const k=j*width+i
    if(ids[k]>=0)return ids[k]
    const e=west+i*step,n=north-j*step
    // Lower the interstices between the raised grains until water can
    // pass through. The buried rim remains below the parent triangles.
    const pore=wetShingle(e,n)*T.MathUtils.clamp((21-lift[k])*.00065,0,.008)
    const y=ground.elevation(e,n)+Math.max(-.018,lift[k]*.001-pore)
    ids[k]=xyz.length/3
    xyz.push(-e,y,n)
    style.push(-2,y-poolLevel,1-shade[k],0)
    protect(e,n,step,y)
    return ids[k]
  }
  for(let j=0;j<width-1;j++)for(let i=0;i<width-1;i++){
    const k=j*width+i
    if(Math.max(lift[k],lift[k+width],lift[k+1],lift[k+1+width])< -10)continue
    const a=put(i,j),b=put(i+1,j),c=put(i,j+1),d=put(i+1,j+1)
    faces.push(a,c,b,b,c,d)
  }
  const geometry=new T.BufferGeometry()
  // The mouth extends 70 m beyond the detailed bank. Keep grass LOD
  // on the original sphere. Frustum culling still uses the full mesh.
  const positions=new T.Float32BufferAttribute(xyz,3)
  geometry.setAttribute('position',new T.BufferAttribute(positions.array.subarray(bedStart),3))
  geometry.computeBoundingSphere()
  const bankBounds=geometry.boundingSphere.clone()
  geometry.setAttribute('position',positions)
  geometry.setAttribute('cover',new T.Float32BufferAttribute(style,4))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  const shore=new T.Mesh(geometry,material)
  shore.name='岸边 · 碎石和草根'
  const corners=bankCorners(scene,uniforms,ground,vertex)
  const meadow=eastBank(scene,uniforms,ground,survey.verge)
  scene.add(shore)
  return {
    height:(e,n)=>e< -25||e>191||n< -28||n>61?0:Math.max(corners.height(e,n),ceiling.get(cell(e,n))||0),
    update(camera){
      corners.update(camera)
      meadow(camera)
      const d=bankBounds.distanceToPoint(camera.position)
      const start=d>193?mouth:0
      shore.visible=d<410
      geometry.setDrawRange(start,(d>103?coarse:faces.length)-start)
    }
  }
}
