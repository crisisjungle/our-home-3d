// St George and the dragon, after the casting documented by the Prague
// Castle Guard. The present outdoor copy stands in Plečnik's 1928 fountain.
// vitus_fountain_match.py resolves dimensions in the courtyard grid, with
// the level of the original terrain at the railing as local zero.
import * as T from 'three'
import {masonry,TAU,mix,lerp} from './mesh.js'
import {courtPoint,fountain} from './courtyard.js'
import projection from './exterior/bronze.json'

const frame=[.028,.105],postX=frame[0]-.9577,postZ=frame[1]
const height=2.8617
const mouth=[.206,3.727,.158]

function surround(b) {
  const [u,v]=frame,r=2.5226,h=.9243,half=2.9842/2
  for(const s of [-1,1]){
    b.box('rim',u+s*(half-.036),-.053,v,.072,.133,2*half,.98)
    b.box('rim',u,-.053,v+s*(half-.036),2*half-.144,.133,.072,1.11)
    b.box('rim',u+s*(half-.092),-.05,v,.04,.109,2*half-.144,.41)
    b.box('rim',u,-.05,v+s*(half-.092),2*half-.226,.109,.04,.43)
  }
  for(const [x,z]of [[u+r,v],[u-r,v],[u,v+r],[u,v-r]]){
    const w=.255,d=.255
    b.box('diorite',x,-.102,z,w+.069,.223,d+.069,.79)
    b.box('diorite',x,.121,z,w+.036,.036,d+.036,1.21)
    b.box('diorite',x,.157,z,w+.027,.026,d+.027,.72)
    b.box('diorite',x,.183,z,w,h-.317,d,1.03)
    b.box('diorite',x,h-.134,z,w+.05,.065,d+.038,.92)
  }
  // The handrail is round in plan, the four supports and the shallow
  // basin are square. A pair of staggered stud rows is visible in Y31.
  b.lathe('rail',u,h,v,[[-.122,r-.074],[-.124,r+.071],[-.052,r+.076],
    [-.048,r+.103],[-.014,r+.106],[0,r+.093],[0,r-.093],
    [-.014,r-.106],[-.048,r-.103],[-.052,r-.076],[-.122,r-.074]],104)
  for(const s of [-1,1])for(let j=0;j<188;j++){
    const theta=(j+(s>0?.5:0))*TAU/188,x=u+(r+s*.045)*Math.cos(theta),z=v+(r+s*.045)*Math.sin(theta)
    b.lathe('rivets',x,h,z,[[0,.011],[.013,.009],[.017,0]],4)
  }
  // The pedestal is offset by almost a metre towards the old provost's
  // residence so that the outlet above the dragon clears the lower ledge.
  const block=(lo,hi,w,d,shade=1)=>b.box('diorite',postX,lo,postZ,w,hi-lo,d,shade)
  block(-.127,.142,2.19,1.16,.84)
  block(.142,.173,2.208,1.177,.64)
  block(.173,.191,2.205,1.168,1.27)
  block(.19,.235,2.177,1.143,1.32)
  block(.235,.261,2.064,1.043,.88)
  block(.261,.347,1.957,.889,.97)
  block(.347,.367,1.951,.877,1.23)
  block(.367,.392,1.899,.827,1.13)
  const joint=(height-.198-.3914)/3
  for(let k=0;k<3;k++){
    const y=.3914+k*joint
    block(y,y+.009,1.777,.708,.68)
    block(y+.009,y+joint,1.79,.717,k===0?.89:k===1?.98:1.02)
  }
  // Fine inset border on the end panel visible at 5–7 s in Dvořák.
  for(const s of [-1,1]){
    const x=postX+.899
    b.box('diorite',x,.49,postZ+s*.274,.009,2.094,.014,.58)
    b.box('diorite',x,s<0?.48:2.58,postZ,.009,.015,.562,.59)
  }
  block(height-.199,height-.171,1.809,.742,.61)
  block(height-.171,height-.146,1.843,.785,.68)
  block(height-.146,height-.114,1.90,.842,.92)
  block(height-.114,height-.089,1.942,.895,1.18)
  block(height-.089,height,1.9853,.959,1.05)
  b.line('rim',[.14,.117,postZ], [.192,.117,postZ],.042,10,.58)
}

// A tube has independently tapered radii along the section and across it.
// Keep all the limbs in space even where one view hides their far side.
function foundry(b) {
  function volume(path,n=11,shade=1) {
    const points=path.map(p=>new T.Vector3(...p.slice(0,3)))
    const curve=new T.CatmullRomCurve3(points,false,'catmullrom',.48)
    const w=(path.length-1)*2
    const samples=Array.from({length:w+1},(_,j)=>{
      const v=j/w,tangent=curve.getTangent(v),c=curve.getPoint(v)
      const ref=Math.abs(tangent.z)<.968?new T.Vector3(0,0,1):new T.Vector3(1,0,0)
      const up=tangent.clone().cross(ref).normalize()
      const side=up.clone().cross(tangent).normalize()
      const k=Math.min(path.length-2,Math.floor(j/2)),f=j/2-k
      up.multiplyScalar(mix(path[k][3],path[k+1][3],f))
      side.multiplyScalar(mix(path[k][4]??path[k][3],path[k+1][4]??path[k+1][3],f))
      return [c,up,side]
    })
    b.grid('casting',n,w,(u,v,i,j)=>{
      const [c,up,side]=samples[j]
      return c.clone().addScaledVector(up,Math.cos(u*TAU)).addScaledVector(side,Math.sin(u*TAU)).toArray()
    },null,shade)
  }
  function boss(x,y,z,rx,ry,rz,shade=1,n=9) {
    b.grid('casting',n,6,(u,v)=>{
      const t=(v-.5)*Math.PI,s=Math.cos(t)
      return [x+rx*s*Math.cos(TAU*u),y+ry*Math.sin(t),z-rz*s*Math.sin(TAU*u)]
    },null,shade)
  }
  const wire=(ps,r=.012,shade=1,sides=5)=>b.rail('casting',ps,r,sides,shade)
  return {volume,boss,wire}
}

function horse({volume,boss,wire}) {
  volume([[-1.797,3.86,.132,.045],[-1.71,3.847,.117,.183,.171],[-1.57,3.841,.091,.25,.22],
    [-1.38,3.81,.096,.216,.201],[-1.14,3.817,.103,.219,.211],[-.934,3.847,.092,.236,.217],
    [-.786,3.879,.079,.204,.18],[-.704,3.965,.08,.075]],19)
  volume([[-.978,3.824,.122,.095],[-.876,3.919,.084,.183,.167],[-.856,4.079,.032,.162,.129],
    [-.809,4.244,-.014,.115,.094],[-.744,4.318,-.087,.074,.066]],15)
  // The horse turns its head towards the raised lance, with the muzzle
  // passing in front of its neck in both Y6 and Y7.
  volume([[-.765,4.35,-.124,.043],[-.728,4.34,-.163,.089,.081],
    [-.686,4.267,-.171,.102,.079],[-.661,4.178,-.156,.078,.058],[-.637,4.089,-.14,.069,.054],
    [-.637,4.051,-.127,.058,.047],[-.654,4.024,-.122,.013]],15,1.04)
  for(const s of [-1,1]){
    volume([[-.72,4.322,-.163+s*.054,.024],[-.717,4.375,-.162+s*.069,.028,.013],
      [-.716,4.415,-.166+s*.087,.009],[-.718,4.42,-.167+s*.091,.001]],8)
    boss(-.636,4.257,-.164+s*.068,.017,.019,.012,1.21)
    boss(-.596,4.066,-.132+s*.035,.009,.015,.012,.44)
    wire([[-.658,4.204,-.162+s*.061],[-.631,4.118,-.14+s*.056],[-.649,4.071,-.126+s*.063],
      [-.695,4.123,-.125+s*.063],[-.753,4.304,-.157+s*.08],[-.726,4.358,-.162+s*.046]],.009,1.48)
    wire([[-.656,4.096,-.14+s*.063],[-.794,4.105,-.067+s*.092],[-.965,4.117,s*.109],
      [-1.168,4.161,-.056+s*.06],[-1.277,4.192,-.076]],.0067,1.15,4)
    // Raised forelegs, the hoof ends resting on two different rocks.
    const far=s>0
    const knee=far?[-.474,3.753,.257]:[-.534,3.67,.032]
    const foot=far?[-.351,3.577,.216]:[-.494,3.432,.073]
    const z=.082+s*.133
    volume([[-.945,3.925,z,.05],[-.878,3.822,z,.115,.092],[-.775,3.753,z,.082,.067],
        [knee[0]-.078,knee[1]+.012,knee[2],.046],[...knee,.055],
        [mix(knee[0],foot[0],.52),mix(knee[1],foot[1],.52),mix(knee[2],foot[2],.52),.027],
        [foot[0]-.021,foot[1]+.027,foot[2],.035],[...foot,.032]],11)
    boss(...foot,.052,.046,.042,1.05)
    const dz=.096+s*.127
    const rear=far?[-1.614,3.382,.192]:[-1.687,3.454,.017]
    const hoof=far?[-1.449,3.192,.231]:[-1.478,3.218,-.01]
    volume([[-1.639,3.917,dz,.073],[-1.592,3.819,dz,.147,.119],
      [-1.539,3.734,dz,.111,.091],[-1.566,3.638,dz,.078,.062],
      [...rear,.052],[mix(rear[0],hoof[0],.65),mix(rear[1],hoof[1],.65),mix(rear[2],hoof[2],.65),.028],
      [hoof[0]-.037,hoof[1]+.036,hoof[2],.041],[...hoof,.038]],12)
    boss(...hoof,.059,.047,.046,1.09)
    wire([[-.7,3.892,.075],[-.738,3.921,.073+s*.096],[-.794,3.956,.075+s*.148],
      [-.895,3.996,.087+s*.16],[-1.071,4.013,.091+s*.122]],.012,1.24)
    wire([[-1.506,4.016,.078+s*.122],[-1.32,4.019,.099+s*.162],
      [-1.246,3.9,.095+s*.219],[-1.182,3.651,.095+s*.159]],.016,.89)
  }
  volume([[-1.704,3.948,.105,.048],[-1.802,3.881,.124,.042],[-1.921,3.762,.135,.031],
    [-1.949,3.727,.136,.051],[-1.981,3.712,.135,.028],[-2.02,3.69,.139,.039],[-2.043,3.658,.141,.002]],9,.86)
  for(let i=0;i<10;i++){
    const t=i/9
    wire([[-.746-.195*t,4.356-.239*t,-.083+.156*t],
          [-.822-.17*t,4.304-.219*t,-.084+.132*t],
          [-.789-.207*t,4.237-.233*t,-.1+.13*t]],.012,1.25,4)
  }
}

function rider({volume,boss,wire},b) {
  // The cuirass is twisted away from the horse's axis. The spear runs
  // down from the raised right hand to the mouth of the dragon.
  volume([[-1.166,4.035,.106,.091],[-1.177,4.136,.084,.112,.112],
    [-1.161,4.241,.068,.085,.078],[-1.151,4.324,.045,.099,.092],
    [-1.121,4.404,-.005,.135,.107],[-1.106,4.5,-.039,.091,.091],
    [-1.102,4.569,-.072,.046]],14,1.11)
  boss(-1.107,4.656,-.09,.093,.115,.103,1.09,16)
  boss(-1.113,4.694,-.075,.107,.093,.113,.91,13)
  // Face, chin and short hairline. The principal face detail is on Y6.
  boss(-1.079,4.626,-.161,.068,.086,.045,1.17)
  boss(-1.064,4.627,-.204,.014,.025,.012,1.03)
  for(let i=0;i<13;i++){
    const a=TAU*i/13
    boss(-1.11+.096*Math.cos(a),4.69+.01*Math.sin(3*a),-.081+.098*Math.sin(a),.019,.024,.019,.96,6)
  }
  volume([[-1.038,4.435,.018,.061],[-.988,4.56,.035,.048],[-.926,4.754,.012,.045],
    [-.91,4.833,-.088,.039],[-.898,4.904,-.177,.027]],10,1.18)
  volume([[-1.218,4.445,-.062,.061],[-1.284,4.392,-.037,.052],[-1.342,4.341,-.014,.041],
    [-1.313,4.259,-.048,.041],[-1.279,4.191,-.074,.028]],10,1.12)
  boss(-.8978,4.9042,-.1766,.037,.046,.036,1.24)
  boss(-1.2787,4.1916,-.0736,.043,.041,.037,1.17)
  volume([[-1.194,4.125,.007,.078],[-1.171,4.091,-.037,.088],[-1.143,4.035,-.092,.054],
    [-1.157,3.912,-.172,.058],[-1.187,3.707,-.265,.032],[-1.189,3.667,-.272,.036]],11,1.23)
  volume([[-1.219,3.676,-.253,.028],[-1.175,3.658,-.277,.034],[-1.083,3.638,-.304,.014]],9)
  volume([[-1.186,4.135,.13,.082],[-1.133,4.028,.265,.064],[-1.173,3.846,.344,.048],
    [-1.187,3.668,.334,.031],[-1.115,3.64,.303,.025]],10)
  // Saddle cloth and the skirt of the armour bridge the rider's
  // knees. In Y6 the metal lip rises distinctly behind the saddle.
  volume([[-1.458,4.042,.087,.014],[-1.369,4.078,.094,.066,.129],
    [-1.257,4.077,.102,.086,.143],[-1.174,4.087,.089,.083,.16],
    [-1.093,4.065,.094,.068,.155],[-1.028,4.071,.097,.031,.104]],15,1.16)
  for(const s of [-1,1]){
    wire([[-1.409,4.061,.083+s*.117],[-1.296,4.072,.091+s*.169],
      [-1.166,4.046,.085+s*.184],[-1.036,4.054,.091+s*.146]],.015,1.32)
    for(let k=0;k<5;k++){
      const x=-1.39+.071*k
      const r=.11+.043*Math.sin(k*Math.PI/4)
      wire([[x,4.083,.081+r*s],[x+.014,4.039,.084+s*(r+.041)],
            [x+.038,4.019,.083+s*(r+.058)]],.0078,1.24,4)
    }
  }
  for(const y of [4.12,4.18,4.253]){
    b.lathe('casting',-1.17,y,.075,[[-.008,.125],[0,.133],[.009,.128]],13,1.31)
  }
  const spear=[-1.094,3.5126,-.3244],tip=[-.808,5.6015,-.1165]
  wire([spear,tip],.0105,1.34,7)
  const a=lerp(spear,tip,.937),d=lerp(spear,tip,.795)
  const c=lerp(spear,tip,.885)
  volume([[...lerp(spear,tip,.944),.011],[...lerp(spear,tip,.966),.021],[...tip,.002]],6,1.47)
  // The flag leans out of the plane of the lance. Register the two
  // lower corners separately from the raised hand in Y4 and Y31.
  const outer=([x,y,z])=>[x+.316,y-.072,z+.087]
  b.face('pennon',a,outer(a),outer(d),d)
  wire([a,outer(a),outer(d),d],.0057,1.13,4)
  wire([c,[c[0]+.012,c[1],c[2]]],.011)
}

function dragon({volume,boss,wire},b) {
  // Broken stone platform under the casting. Sections follow the rock
  // clusters in Y6 and the reverse elevation Y26.
  const sections=[
    [-1.792,.21,.089,.194],[-1.57,.315,.05,.238],[-1.36,.28,.04,.266],
    [-1.18,.202,.038,.301],[-.925,.209,.014,.335],[-.721,.231,.055,.329],
    [-.523,.281,.076,.291],[-.398,.293,.095,.275],[-.275,.531,.115,.221],
    [-.192,.442,.158,.224],[-.097,.311,.147,.157]]
  for(let i=0;i<sections.length;i++) {
    const [x,h,z,r]=sections[i],n=i<7?3:4
    for(let j=0;j<n;j++){
      const d=j/(n-1)-.5,yl=height+h*(1-.44*Math.abs(d)+.115*Math.sin(i*3+j*6))
      const a=x+.072*d,c=z+1.55*d*r
      volume([[a,height,c,.164,.172],[a-.024,yl-.073,c,.124,.146],
        [a+.028*Math.cos(i+j),yl,c-.013,.081,.069],[a,yl+.015,c,.008]],5,.78+.11*Math.cos(i+j))
    }
  }
  volume([[-.272,3.36,.141,.048],[-.461,3.304,.032,.086],
    [-.657,3.248,-.124,.127,.144],[-.853,3.282,-.197,.127,.118],
    [-1.014,3.266,-.253,.113,.089],[-1.107,3.322,-.309,.072],
    [-1.114,3.42,-.329,.068],[-1.094,3.513,-.325,.047]],12,1.05)
  boss(-1.095,3.513,-.328,.073,.091,.057,1.12)
  for(const s of [-1,1]){
    wire([[-1.094,3.518,-.324+s*.034],[-1.148,3.584,-.315+s*.059],[-1.161,3.629,-.315+s*.071]],.016,1.26)
    volume([[-.803,3.307,-.186+s*.071,.059],[-.721,3.24,-.176+s*.163,.043],
      [-.701,3.119,-.171+s*.19,.024],[-.649,3.083,-.173+s*.184,.023]],7)
    const root=[-.834,3.354,-.195+s*.054]
    for(let j=0;j<4;j++){
      const a=[-.363-j*.056,3.293+j*.024,-.086+s*(.142-.018*j)]
      const c=[a[0]-.091,a[1]-.03,a[2]+s*.01]
      b.face('casting',root,a,c,null,.94)
      wire([root,a],.012,1.17)
    }
  }
  volume([[-.44,3.281,.063,.089],[-.305,3.408,.077,.064],[-.218,3.57,.122,.041],
          [-.102,3.662,.163,.052],[.056,3.739,.145,.053],[.162,3.737,.154,.033],
          [...mouth,.013]],10,.95)
  wire([mouth,[.221,3.733,.152],[.241,3.715,.153]],.007,1.16,5)
  for(const [x,y,z,r]of [[-.353,3.567,.214,.069],[-.495,3.416,.071,.061],
      [-1.472,3.203,-.01,.076],[-1.441,3.188,.232,.083],[-.646,3.116,-.362,.039]]){
    // The ankles are supported on individual raised rocks, not on
    // the flat ledge. Y26 separates the two contacts under the chest.
    volume([[x+.046,height,z+.021,r+.039],[x+.025,y-.19,z-.028,r+.02],
      [x-.015,y-.088,z-.015,r],[x,y-.032,z,r*.64],[x,y-.009,z,r*.42]],6,.96)
  }
  // Raised scales around the near flank, broad in the centre, tapering
  // to the folded wing. The underside is left smooth as in Y7.
  for(let i=0;i<16;i++)for(let j=-2;j<=2;j++){
    const t=(i+.5*(j&1))/16,x=-.994+.409*t
    const r=.111+.029*Math.sin(Math.PI*t)
    const a=j*.33
    const z=-.256+.149*t**1.59-r*Math.cos(a)
    const y=3.276+.018*Math.sin(t*5)+r*Math.sin(a)
    if((i===0||i===15)&&Math.abs(j)===2)continue
    boss(x,y,z,.0175,.018,.012,1.08+.04*Math.sin(i+3*j),5)
  }
}

// The surface is just proud of the terrain. The municipal paving is left
// untouched and the rail supplies the exclusion boundary. At 5–7 seconds
// the stream lands close to the corner of the plinth, not on its axis.
function water(b,clock,mats) {
  const ripple=new T.MeshStandardMaterial({color:0x575638,side:T.DoubleSide,roughness:.268,metalness:.16})
  const spray=new T.MeshBasicMaterial({color:0xcbd7d0,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false})
  spray.forceSinglePass=true
  for(const [m,jet]of [[ripple,false],[spray,true]]){
    m.customProgramCacheKey=()=>jet?'vitus-flow':'vitus-pool'
    m.onBeforeCompile=shader=>{
      shader.uniforms.vtTime=clock
      shader.vertexShader='varying vec2 vtFlow;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vtFlow=uv;')
      const body=jet?`
        float s=vtFlow.y;
        float drops=sin((s-vtTime*1.15)*172.)*sin((s-vtTime*1.178)*79.);
        diffuseColor.a*=mix(1.,smoothstep(-.23,.4,drops),smoothstep(.19,.85,s));
      `:`
        float d=length(vtFlow);
        float wave=sin(d*62.-vtTime*13.5)*sin(d*22.-vtTime*5.29);
        diffuseColor.rgb*=.85+.13*wave*exp(-d*1.21)+.10*sin(6.7*vtFlow.y+vtTime*.28);
        diffuseColor.rgb+=vec3(.8,.83,.82)*exp(-d*d*111.)*abs(wave);
      `
      shader.fragmentShader='varying vec2 vtFlow; uniform float vtTime;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>','#include <color_fragment>\n'+body)
    }
  }
  Object.assign(mats,{pool:ripple,waterJet:spray})
  const level=.038,splash=[.592,level,.165]
  const [x,z]=frame,r=1.423
  b.grid('pool',1,1,(u,v)=>[x+(2*u-1)*r,level,z+(2*v-1)*r],
    (u,v,p)=>[p[0]-splash[0],p[2]-splash[2]])
  for(const [w,skew]of [[.0064,.006],[.0038,-.014]]){
    b.grid('waterJet',5,65,(u,t)=>{
      const a=TAU*u
      const drop=3.689+.05
      return [mouth[0]+(splash[0]-mouth[0]+skew)*t+w*Math.sin(a),
        mouth[1]+.05*t-drop*t*t,
        mouth[2]+skew+(splash[2]-mouth[2])*t+w*Math.cos(a)]
    },(u,t)=>[u,t+skew])
  }
}

// Two independent photographs. Only the obverse carries the rider's
// face and lance, only the reverse carries the far saddle. Blend the two
// across the body at their real locations, before applying the city frame.
function mapCasting(mesh,reverse) {
  const g=mesh.geometry,p=g.attributes.position,uv=g.attributes.uv
  const back=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const at=r=>r[0]*x+r[1]*y+r[2]*z+r[3]
    const [a,b,c]=projection.y6.map(at),[u,v,d]=projection.y26.map(at)
    const neck=T.MathUtils.smoothstep(y,3.98,4.41)
    const seam=.085-.146*neck
    const fade=T.MathUtils.smoothstep(z-seam,-.071,.11)
    uv.setXY(i,a/c,Math.min(b/c,.937))
    back.push(u/d,Math.min(v/d,.91),fade)
  }
  g.setAttribute('farSide',new T.Float32BufferAttribute(back,3))
  const m=mesh.material
  m.customProgramCacheKey=()=>'vitus-bronze'
  m.onBeforeCompile=shader=>{
    shader.uniforms.vtBack={value:reverse}
    shader.vertexShader='attribute vec3 farSide; varying vec3 vtFar;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nvtFar=farSide;')
    shader.fragmentShader='uniform sampler2D vtBack; varying vec3 vtFar;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
        vec3 nearColour=texture2D(map,vMapUv).rgb;
        vec3 farColour=texture2D(vtBack,vtFar.xy).rgb;
        diffuseColor.rgb*=mix(nearColour,farColour,vtFar.z);
      `)
  }
}

export function george(group,maps,surface,query) {
  const model=new T.Group(),time={value:0}
  const bronze=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:maps.casting,
    metalness:.21,roughness:.426,side:T.DoubleSide})
  bronze.color.setRGB(1.21,1.25,1.31)
  const metal=(color,roughness=.529)=>new T.MeshStandardMaterial({
    color,metalness:.413,roughness,side:T.DoubleSide,vertexColors:true})
  const mats={
    diorite:surface('Diorite',maps.diorite,0xffffff,true),rim:metal(0x899894),
    rail:metal(0x5f5048,.405),rivets:metal(0xa98d6f,.31),pennon:metal(0x656971),
    casting:bronze,
  }
  // Overcast views Y4 and Y31 show the diorite as a cool grey stone.
  mats.diorite.color.setRGB(1.04,1.08,1.22)
  const b=masonry(model,mats)
  water(b,time,mats)
  surround(b)
  const form=foundry(b)
  horse(form)
  rider(form,b)
  dragon(form,b)
  b.finish()
  const [fx,fz]=fountain,[ax,az]=courtPoint(-13,0)
  const world=new T.Matrix4().set(
    ax-fx,0,fz-az,fx,
    0,1,0,query.walk(fx,fz),
    az-fz,0,ax-fx,fz,
    0,0,0,1)
  for(const mesh of model.children) {
    if(mesh.material===bronze)mapCasting(mesh,maps.reverse)
    mesh.geometry.applyMatrix4(world)
    mesh.receiveShadow=true
    mesh.castShadow=mesh.material!==mats.waterJet&&mesh.material!==mats.pool
  }
  model.name='Vitus · svatý Jiří · kašna'
  group.add(model)
  return t=>{time.value=t}
}
