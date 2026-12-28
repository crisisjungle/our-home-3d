import * as T from 'three'
import {inflateMap} from './decode.js'
import shelf from './sill.json'
import {shared} from './light.js'

// Downstream basalt ledges. A measured face joins a short, modelled
// return under the turf. Directions are fixed in metres as the eye moves.
const vertex=`
  attribute vec3 sampleAt;
  varying vec3 p,N,chart;
  void main(){
    p=position;N=normal;chart=sampleAt;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
const fragment=shared+`
  varying vec3 chart;
  uniform sampler2D sill,basalt,lichen,joints,pierPhoto,bankPhoto;
  uniform vec3 craft;
  uniform float flying;
  void main(){
    vec3 eye=p-cameraPosition;
    float distanceToEye=length(eye);
    vec3 ray=eye/distanceToEye;
    vec3 n=normalize(gl_FrontFacing?N:-N);
    vec3 q=vec3(p.xz*.77,p.y);
    vec2 plane=vec2(dot(q.xy,vec2(-.57,.822)),q.z);
    vec2 slice=plane+.17*q.xy;
    vec4 field=texture2D(sill,chart.xy,-.32);
    float tangent=abs(dot(n,vec3(-.82164,0.,-.57)));
    vec3 source=normalize(vec3(-81.7,7.29,-3.335)-p);
    float look=smoothstep(-.09,.56,dot(-ray,source));
    float face=smoothstep(.055,.61,dot(n,source));
    float coverage=smoothstep(.15,.91,field.a)*clamp(chart.z,0.,1.);
    float use=coverage*smoothstep(.062,.425,tangent)*face*(.265+.735*look);
    vec3 tri=pow(abs(n),vec3(3.));
    tri/=max(.001,tri.x+tri.y+tri.z);
    vec3 st=p+.092*noise(p.xz+vec2(.5,.77)*p.y);
    vec3 mineral=texture2D(basalt,st.zy*.35,-.47).rgb*tri.x
       +texture2D(basalt,st.xz*.35,-.47).rgb*tri.y
       +texture2D(basalt,st.xy*.35,-.47).rgb*tri.z;
    vec3 chips=texture2D(joints,st.zy*.173,-.31).rgb*tri.x
       +texture2D(joints,st.xz*.173,-.31).rgb*tri.y
       +texture2D(joints,st.xy*.173,-.31).rgb*tri.z;
    float fine=texture2D(joints,slice*.89+.29*p.xz).r-.5;
    float joint=clamp((chips.r-.47)*.74+(chips.g-.47)*.67+fine*.39,-.5,.4);
    vec3 cap=texture2D(lichen,p.xz*.42+vec2(.046,.187)*mineral.r).rgb;
    float top=smoothstep(.26,.73,n.y)*smoothstep(5.51,7.67,p.y);
    float growth=smoothstep(.28,.76,cap.g+joint*.31+.52*top+.112*noise(p.xz*1.7));
    float seam=1.-smoothstep(.013,.163,abs(fract(p.y*.91+.31*chips.r+.14*mineral.g)-.5));
    vec3 stone=vec3(.352,.318,.275)*(.63+mineral.g+1.39*joint-.154*seam)+.19*mineral;
    vec3 moss=vec3(.283,.296,.142)*(.49+1.27*cap.g)+cap*.16;
    float grainMask=1.-smoothstep(16.,47.,distanceToEye);
    float grainValue=texture2D(joints,slice*1.52-.7*p.xz,-.24).g-.49;
    vec3 sampleColor=field.rgb*(1.+.107*(mineral.r-.21)+.23*fine+.39*grainMask*grainValue);
    float baseDetail=smoothstep(.064,.39,tangent)*face;
    vec3 mineralColor=mix(stone,moss,growth);
    vec3 wide=textureLod(sill,chart.xy,4.).rgb;
    vec3 mineralBed=mineralColor*(.737+.835*wide.g);
    float station=13.2*chart.x-5.805;
    // Depth is chart-local. Undo the surveyed similarity before reading
    // the lateral taper and the shadow below its projecting ledge.
    float depth=dot(p-vec3(-62.71128,6.89313,18.09146),vec3(-.898708,-.003709,-.611633));
    // The pair of cameras cannot see the return behind station 4.3.
    // Carry only the mineral detail of an adjacent bed around the corner,
    // in depth and height. Its colour and light come from the side itself.
    float turn=smoothstep(3.63,4.23,station)*(1.-smoothstep(7.28,8.73,station));
    float side=turn*smoothstep(-3.12,-1.92,depth)*(1.-smoothstep(.38,.91,abs(n.y)));
    float knee=1.-smoothstep(5.31,5.82,station);
    float foot=turn*(1.-smoothstep(5.39,5.91,p.y+.21*joint+.11*fine+.53*knee));
    vec2 slab=vec2(2.76+.84*depth-.43*(station-4.34),6.75+.87*(p.y-6.94));
    vec2 uv=(slab+vec2(5.805,-1.805)+.057*(chips.rg-.5))/vec2(13.2,8.);
    vec4 exposed=texture2D(sill,uv,-.19);
    vec3 fleck=exposed.rgb-textureLod(sill,uv,3.8).rgb;
    float vein=smoothstep(.4,.94,exposed.a);
    vec3 flank=mix(mineralColor,vec3(.455,.394,.338),.57-.37*growth);
    flank+=.88*fleck*vein+.061*joint+.19*fine;
    vec3 bed=mix(mineralColor,mineralBed,baseDetail*coverage);
    vec3 color=mix(mix(bed,flank,side),sampleColor,use*(1.-.20*foot));
    float wet=1.-smoothstep(2.34,3.51,p.y+.17*joint+.18*mineral.g);
    color*=1.-.257*wet;
    n=normalize(n+.21*vec3(mineral.r-.27,chips.r-.5,chips.b-.5));
    // Retain soft bounced light inside the deep overhangs. Directions of
    // the observed ridges come from the stereo depth, not the grey image.
    // A small diffuse contribution preserves the wet grey recesses.
    color+=vec3(.022,.021,.018)*(1.-smoothstep(.05,.24,color.g));
    vec3 base=pastureTint(pow(clamp(color,vec3(.019),vec3(1.)),vec3(2.17)));
    float shade=.99+.17*use+.19*side;
    vec3 bounce=surface(base,vec3(0.,1.,0.),.16);
    vec3 lit=mix(surface(base,n,.86),bounce,.46*side*(1.-use))*shade;
    float ceiling=smoothstep(4.95,5.91,station)*(1.-smoothstep(6.49,7.33,station));
    lit*=1.-.51*ceiling*(1.-smoothstep(4.81,5.49,p.y+.18*joint));
    // Overhead rock screens the lower fragments, especially in the notch.
    float shadeEdge=1.-smoothstep(7.06,7.56,station+.31*joint);
    lit*=1.-foot*shadeEdge*(.46+.34*(1.-smoothstep(.16,.89,depth))+.14*joint);
    // Match the field above the overhang in the same metre coordinates.
    // Keep the moss on the lip, and let clumps grow into the cracks.
    vec2 en=vec2(-p.x,p.z);
    vec2 deck=vec2(en.x-51.,25.75-en.y);
    vec2 sampleUV=vec2(232.,672.)+clamp(deck*16.,vec2(1.),vec2(303.,239.));
    vec4 survey=texture2D(pierPhoto,vec2(.0,1.)+sampleUV*vec2(1./1600.,-1./2240.),-.54);
    float apron=smoothstep(6.86,8.28,station);
    float grasses=smoothstep(.029,.15,survey.g-survey.b)*(1.-smoothstep(.012,.097,survey.r-survey.g));
    vec3 soil=mix(mineralColor,survey.rgb,smoothstep(.17,.76,survey.a));
    soil=mix(soil,vec3(.397,.415,.184)*(.57+.93*cap.g),.46*apron+.36*grasses);
    float grass=cap.g-.46;
    float blind=smoothstep(6.62,7.31,station);
    soil=mix(soil,vec3(.336,.374,.157)*(.85+.6*grass),.64*blind);
    vec3 bank=texture2D(bankPhoto,bankUV(en),-.39).rgb;
    float outer=1.-smoothstep(-3.73,-1.43,depth+.28*joint+.21*grass);
    soil=mix(soil,bank,outer*(.56+.41*grasses));
    float damp=smoothstep(5.63,8.,p.y+.92*joint+.4*grass);
    float bridge=smoothstep(14.83,15.98,en.y)*(1.-smoothstep(17.3,18.06,en.y))*
      (1.-smoothstep(60.98,61.78,en.x));
    float turfWeight=smoothstep(.23,.79,n.y+.16*joint+.1*grass)*damp;
    turfWeight=mix(turfWeight,smoothstep(.035,.49,n.y+.093*grass),bridge*damp);
    turfWeight*=1.-.77*use*(1.-bridge);
    vec3 turfLight=surface(pastureTint(pow(max(soil*(1.02+.45*grass+.33*joint),vec3(.021)),vec3(2.17))),n,1.);
    float verge=blind*(1.-use)*smoothstep(5.61,6.99,p.y+.89*joint+.38*grass);
    lit=mix(lit,turfLight,max(turfWeight,.81*verge));
    lit*=shipShadow(p,craft,flying);
    float edge=pow(1.-max(.0,-dot(n,ray)),4.);
    lit+=mist(reflect(ray,n))*wet*(.021+.128*edge);
    gl_FragColor=vec4(air(lit,ray,distanceToEye),1.);
    #include <colorspace_fragment>
  }`
function decode(s){
  return inflateMap(s)
}
export function basaltShelf(scene,uniforms,ground){
  const {rows,columns,start,along,center,pitch,height,thickness}=shelf
  // Each column is encoded as signed 7 mm differences down the face.
  // Older charts from wall.py have byte depths without differencing.
  const relief=shelf.delta?new Int16Array(decode(shelf.delta).buffer):new Int8Array(decode(shelf.depth).buffer)
  if(shelf.delta)for(let k=columns;k<relief.length;k++)relief[k]+=relief[k-columns]
  const crest=new Int16Array(decode(shelf.top).buffer)
  const [te,tn]=along,[e0,n0]=center
  const wing=21,roof=27,cols=columns+2*wing,rings=rows+roof
  const positions=new Float32Array(cols*rings*3)
  const chart=new Float32Array(positions.length)
  const indices=new Uint32Array((cols-1)*(rings-1)*6)
  const {lerp,smoothstep}=T.MathUtils
  // A continuous ridge across the upper return. Independent of the
  // measured station samples, so a small break cannot repeat in stripes.
  function value(x,y){
    const a=Math.floor(x),b=Math.floor(y)
    const u=smoothstep(x-a,0,1),v=smoothstep(y-b,0,1)
    const at=(i,j)=>((Math.imul((i+432)*5387^j*47521,1623329897)>>>6)&65535)/65535-.5
    return lerp(lerp(at(a,b),at(a+1,b),u),lerp(at(a,b+1),at(a+1,b+1),u),v)
  }
  let offset=0
  for(let c=0;c<cols;c++){
    const i=Math.max(0,Math.min(columns-1,c-wing))
    const u=(c-wing-i)/wing
    const edge=Math.abs(u)
    const station=start+pitch*i+1.24*u
    const heightAt=j=>crest[Math.min(columns-1,Math.max(0,j))]*.001
    // The far overhang lies outside the second lens. Elevations
    // are estimated from the calibrated 83 sightline, with a turf
    // setback behind its two lower lips. The unseen return is a model.
    const block=smoothstep(station,4.03,4.25)*(1.-smoothstep(station,7.21,7.61))
    const level=7.49+.44*smoothstep(station,5.34,5.93)-.48*smoothstep(station,5.88,7.12)
    const crown=level+.109*value(3.41*station,5.2)+.048*value(12.21*station,7.7)
    const top=lerp(heightAt(i)-edge*.62,crown,block)
    let meanTop=0
    for(let k=-10;k<=10;k++)meanTop+=heightAt(i+k)*(11-Math.abs(k))/121
    meanTop=lerp(meanTop-edge*.62,crown+.69,block)
    const ridge=8.74-.097*station-.117*Math.max(0,station-3.)
    for(let r=0;r<rings;r++){
      const j=Math.max(0,r-roof)
      const t=Math.max(0,1.-r/roof)
      const p=r*cols+c,k=p*3
      const fold=edge*(.37*value(station*1.47,j*.053)+.119*value(station*4.65,j*.143))
      const s=station+fold+.14*value(station*1.03,j*.064)*smoothstep(edge,0,.37)
      const side=.56*value(s,3.16*edge+Math.floor(j*.023))+.114*value(s*8.3,j*.127)
      const d=lerp(relief[j*columns+i]*thickness,-.24+side,smoothstep(edge,0,.62))
      let front=lerp(d,-3.18,edge*.57+edge*edge*.43)
      let h=lerp(top,height,j/(rows-1))
      if(s>3.75&&s<7.05){
        // Between the two measured slabs the hidden wall used to retreat
        // along a ruled plane. Break the joint over the depth of the turn.
        const scale=smoothstep(s,3.75,4.29)*(1-smoothstep(s,5.9,7.05))
        const chips=.052*value(s*8.11,h*6.73)+.094*value(s*4.2,h*2.49)
        const shoulder=s+.13*value(s*1.7,h*2.8)+chips
        const split=1-smoothstep(Math.abs(shoulder-4.39),.014,.106)
        const notch=1-smoothstep(Math.abs(h-6.57+.32*(s-4.32)+chips),.023,.127)
        front+=scale*(chips-.062*split-.067*notch)
        // The broken foot reappears under the overhang in view 83.
        // Take it back into the bank below the lip, keeping the recess.
        const base=smoothstep(shoulder,4.03,4.46)*(1-smoothstep(shoulder,5.43,6.22))
        const notchHeight=h+.61*chips+.103*value(s*4.,h)
        const block=1-smoothstep(notchHeight,5.27,5.52)
        const toe=.29*smoothstep(5.32-h,0.,1.25)
        const face=.718-.117*(s-4.62)+2.09*chips+.19*value(s*2.51,h*1.16)+toe
        // Close the recess before the grassy bank can pierce its back.
        const sill=.364+.78*chips-.47*smoothstep(notchHeight,5.63,5.86)
        front=lerp(front,Math.max(front,lerp(sill,face,block)),base)
      }
      if(s>4.11){
        // A dry shelf with a deep, shaded underside. Separate the
        // blocks in depth at the fracture visible on camera 83.
        const m=smoothstep(s,4.11,4.32)*(1.-smoothstep(s,7.19,7.62))
        const rough=.098*value(4.7*s,2.36*h)+.052*value(11.24*s,7.4*h)
        const joint=s+rough+.053*value(1.84*s,h)
        const seam=1-smoothstep(Math.abs(joint-5.52),.017,.105)
        const step=smoothstep(joint,5.36,5.73)
        const underside=5.86+.27*step+.88*rough+.065*Math.sin(2.33*s)
        const tucked=1.-smoothstep(h,underside-.16,underside+.015)
        const depth=.67+.158*step-.35*smoothstep(s,6.49,7.35)
        const knee=(1.-smoothstep(joint,4.76,5.05))*(1-smoothstep(h,4.81,5.12))
        const breakLine=.16*Math.sin(s*3.6)+.83*rough
        const inner=.61-.29*step-.201*seam-.27*smoothstep(joint,5.37,5.89)
        const retreat=(1.-knee)*(1-smoothstep(h+breakLine,4.4+.31*step,4.58+.37*step))
        const foot=inner-.48*retreat+.089*Math.cos(7.1*h+2.4*s)
        const rockFace=lerp(depth-.174*seam,foot,tucked)
        const toe=(1.-smoothstep(h+rough,3.38-.27*(s-4.15),3.53-.27*(s-4.15)))*(1.-smoothstep(joint,4.94,5.48))
        const frontFace=lerp(rockFace,.91-.27*(s-4.16),toe)
        front=lerp(front,frontFace+rough+.14*value(s*.97,h*1.29),m)
      }
      // Carry the irregular lip into the continuous grid behind the wall.
      const depth=lerp(front,-5.03,t)
      // sill.json and its colour map are in the original stereo frame.
      // Apply the bridge and plunge-pool registration from eastbank.py
      // once, here. Preserve native chart coordinates for colour.
      const x=e0+s*te+depth*tn,y=n0+s*tn-depth*te,z=h
      // Station 3.7 is the last shared view. The blind outer end
      // joins the independently surveyed grass apron in world space.
      const frameMix=1.-smoothstep(s,7.44,8.51)
      const e=lerp(x,.91981017*x-.00826186*y+.00764742*z+6.69803657,frameMix)
      const n=lerp(y,.00821494*x+.91982497*y+.00565911*z+.99388547,frameMix)
      const datum=frameMix*(1.02451405-.0076978*x-.00559039*y)
      const scale=lerp(1,.91982987,frameMix)
      h=datum+scale*z
      if(t>0){
        const rough=.32*value(s*.79,depth*.93)+.128*value(s*2.86,depth*2.47)+.047*value(s*7.23,depth*6.37)
        const lip=lerp(top,meanTop,smoothstep(t,.071,.153))
        const base=lerp(lip,ridge-.37*edge+rough,smoothstep(t,0,.4))
        // The bank drops steeply beneath the measured overhang. End
        // the return behind that break, over the continuous turf.
        const join=smoothstep(depth-.32*rough,-4.93,-3.76)
        h=lerp(ground.elevation(e,n)-.115,datum+scale*base,join)
      }
      // The second photograph ends at the large right-hand block. Let
      // its return run under the vegetated bank instead of ending in a
      // long vertical face. Preserve the short dark overhang at the lip.
      if(s>3.3){
        const bank=ground.elevation(e,n)
        const inset=.134*Math.max(0,-depth)+.49*value(s*.93,depth)+.14*value(s*4.91,depth*2.52)
        const end=s+.28*inset+.33*(1.-smoothstep(z,4.36,5.87))
        const weight=smoothstep(end,6.98,8.27)
        h=lerp(h,Math.min(h,bank-.19),weight)
      }
      positions[k]=-e;positions[k+1]=h;positions[k+2]=n
      chart[k]=(s+5.8+.005)/13.2;chart[k+1]=(z-1.8-.005)/8
      const frame=Math.min(chart[k],1-chart[k],chart[k+1],1-chart[k+1])
      chart[k+2]=(1.-smoothstep(t,0.,.035))*(1.-smoothstep(edge,0.,.049))
          *smoothstep(i,1,36)*smoothstep(columns-1-i,1,7)*smoothstep(frame,.001,.02)
      if(c===cols-1||r===rings-1)continue
      indices[offset++]=p;indices[offset++]=p+cols;indices[offset++]=p+1
      indices[offset++]=p+1;indices[offset++]=p+cols;indices[offset++]=p+cols+1
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(positions,3))
  g.setAttribute('sampleAt',new T.BufferAttribute(chart,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide}))
  mesh.name='下瀑 · 玄武岩断面'
  mesh.userData.riverCaster=true
  scene.add(mesh)
  // A conservative envelope also protects the window and the chase
  // camera under a steep approach. The inside of the bank is solid.
  return (e,n)=>{
    if(e<49||e>70||n<9||n>31)return 0
    const x=e-62.71128,y=n-18.09146
    const s=.611578*x+.898691*y,d=.898708*x-.611633*y
    return s> -7.45&&s<9.07&&d> -7.00&&d<2.00?9.88:0
  }
}
