import * as T from 'three'
import {local,joints,line,angle,pi,blend} from './frame.js'

// Centre and rotation of 80023 between the church and St Francis.
// The 2009 west wall runs from (222.005,19.128) to (221.058,28.352).
// Keep it and the existing city collision behind the carved entrance.
const X=221.5315,Z=23.74,A=Math.atan2(.947,9.224)
const half=Math.hypot(.947,9.224)*.5
const pale=0xd4b587,shadow=0xa08463,straw=0xcaae81
const granite=0x675d51,bronze=0x584735,gold=0xcc9e56

function doors(k){
  const {box,grid,picture,rib,lathe}=k
  const radius=1.427,spring=10.327
  const floor=6.614
  box(0,floor,.173,4.612,6.093,.19,granite)
  // The closed red gate appears in both tower views. Tile its clear
  // central field without baking traffic cables or cars into the leaves.
  for(let j=0;j<3;j++)for(let i=0;i<2;i++){
    picture('collegeRed',(i-.5)*radius,floor+j*(spring-floor)/3,.277,radius,(spring-floor)/3)
  }
  const arch=(u,x,y=.998)=>[-x*Math.cos(pi*u),spring+y*Math.sin(pi*u)]
  grid('collegeRed',40,1,(u,v)=>{
    const [x,y]=arch(u,radius)
    return [x,blend(spring,y,v),.277,.5+.49*x/radius,.844*(y-spring)*v,.361]
  })
  for(const [w,z,c]of [[.117,.313,granite],[.207,.319,0x574b3d]]) {
    rib(line(32,u=>[...arch(u,radius+w,.998+w),z]),.064,c)
  }
  box(0,floor,.294,.042,spring-floor,.031,0x412c26)
  box(0,spring-.061,.292,2*radius,.061,.039,0x52382d)
  for(const sign of [-1,1]){
    const x=sign*2.043
    box(x,floor,.35,.59,6.154,.291,granite)
    for(let j=0;j<6;j++){
      const y=floor+j*.886
      box(x,y,.414,.548,.869,.232,granite)
      grid('collegeArch',1,1,(u,v)=>[x+(u-.5)*.515,y+v*.863,.537,u,(v+j%3)/3])
    }
    for(const [y,w,h,z] of [[6.67,.786,.206,.415],[6.895,.722,.081,.476],
      [10.224,.624,.104,.433],[10.39,.657,.066,.467],[11.75,.719,.442,.427],
      [12.193,.77,.085,.483],[12.34,.661,.273,.43],[12.61,.747,.108,.471]]){
      box(x,y,z,w,h,.35,granite)
    }
    lathe(sign*1.909,.376,[[13.381,.216],[13.641,.215],[13.704,.266],
      [13.815,.166],[13.945,.251],[14.167,.293],[14.388,.236],[14.486,.106],[14.511,0]],bronze)
  }
  picture('collegeLabel',0,11.369,.403,1.502,1.334)
  box(0,12.677,.331,5.013,.135,.588,granite)
  grid('collegeVault',40,4,(u,v)=>{
    const t=2*u-1
    const h=.11+1.159*(1-t*t)
    return [2.467*t,12.773+v*h,.449+.051*Math.sin(pi*v),u,.08+.71*h*v]
  })
  for(const [y,r,c]of [[12.739,.136,granite],[12.873,.075,0x857664],[12.984,.029,bronze]]){
    rib(line(36,u=>[(2*u-1)*2.501,y+1.13*(1-(2*u-1)**2),.522]),r,c)
  }
}

function portal(k){
  const {box,picture,course}=k
  box(-.835,6.398,-.088,2*half+1.648,16.214,.381,straw)
  for(const sign of [-1,1]){
    const x=sign*3.703
    for(let j=0;j<10;j++){
      const y=6.572+j*1.052
      box(x,y,.134,1.873,1.025,.142,j%2?pale:straw)
      if(j%2===0)picture('collegeStone',x,y,.209,1.828,1.027)
    }
    for(let j=0;j<3;j++){
      box(x,10.031+j*2.081,.213,.254,.774,.078,shadow)
      box(x,10.069+j*2.081,.254,.197,.704,.031,0x332927)
    }
    box(x,8.274,.217,1.164,.456,.095,shadow)
    box(x,8.308,.269,1.058,.378,.025,0x493c2f)
    course(x,.219,.354,1.712,[[6.434,.037,shadow],[7.564,.041,shadow],[7.727,.143,straw],
      [7.813,.143,pale],[7.901,.046,straw],[7.962,.028]])
    box(sign*2.513,14.842,.124,.417,3.099,.11,pale)
    for(const dx of [-.176,.176])box(sign*2.513+dx,14.839,.217,.036,3.12,.093,shadow)
    const edge=sign*3.986
    box(edge,17.583,.193,1.589,3.993,.241,straw)
    picture('collegeCarving',edge,17.472,.337,1.579,1.413,0xffffff,sign>0)
    box(edge,18.91,.241,1.778,.123,.298,pale)
    box(edge,19.77,.221,1.802,.097,.294,shadow)
    box(edge,19.85,.29,1.866,.1,.299,pale)
    picture('collegeLeaf',edge,19.971,.329,1.482,1.082,0xffffff,sign>0)
  }
  box(0,14.746,.128,3.872,3.367,.099,straw)
  box(0,15.141,.214,2.596,2.619,.091,0x705742)
  picture('college',0,14.849,.263,2.516,2.888)
  box(0,17.757,.202,4.887,.093,.348,pale)
  box(0,17.853,.222,5.047,.083,.349,shadow)
  picture('collegeScroll',0,17.924,.253,4.859,1.277)
  doors(k)
}

function windowPair(k,base,height,attic=false){
  const {box,picture}=k
  const w=attic?1.315:1.472
  box(0,base-.138,.165,2*w+.654,height+.356,.147,pale)
  for(const sign of [-1,1]){
    const mid=sign*(w+.33)*.5
    picture(attic?'collegeDormer':'collegeWindow',mid,base,.245,w,height)
    box(mid,base,.264,.061,height,.041,0x5c4232)
    box(mid,base+height*.63,.263,w,.061,.05,0x5f483a)
  }
  box(0,base-.149,.277,2*w+.692,.093,.189,shadow)
}

function gable(k){
  const {box,grid,picture,rib,lathe,quad}=k
  windowPair(k,19.327,1.81)
  box(-.689,21.427,.242,10.744,.213,.313,shadow)
  box(-.689,21.61,.345,10.881,.105,.352,pale)
  for(let j=-36;j<=27;j++)box(j*.165,21.307,.427,.094,.207,.137,pale)
  box(0,22.023,-.054,8.348,3.427,.364,pale)
  for(let j=0;j<7;j++){
    const x=8.848*((j+.5)/7-.5)
    grid('collegeRoof',1,1,(u,v)=>[x+(u-.5)*8.848/7,21.888+.413*v,.484-.331*v])
  }
  box(0,22.28,.165,8.735,.133,.206,shadow)
  box(0,22.469,.187,8.694,.106,.221,pale)
  windowPair(k,23.027,1.376,true)
  for(const sign of [-1,1])for(let j=0;j<6;j++){
    box(sign*3.959,22.486+j*.487,.166,.548,.456,.156,straw)
  }
  const w=4.431,y=25.387,h=2.484
  box(0,25.121,.231,8.628,.109,.312,shadow)
  box(0,25.253,.316,8.819,.142,.347,pale)
  k.k.grid('plain',2,1,(u,v)=>[(2*u-1)*w,y+h*v*(1-Math.abs(2*u-1)),.128],pale)
  picture('collegeEye',0,25.664,.137,1.639,1.209)
  for(const sign of [-1,1]){
    const base=[sign*w,y,.124],peak=[0,y+h,.124]
    quad(base,peak,[0,28.374,-4.689],[sign*w,25.14,-4.689],0x955441)
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      grid('collegeRoof',1,1,(u,v)=>{
        const a=(u+i)/5,b=(v+j)/5
        return [sign*w*(1-a),blend(y+h*a,25.211+3.216*a,b)+.049,.133-4.822*b]
      })
    }
    for(const [dh,r,c]of [[-.196,.062,shadow],[.034,.133,pale],[.157,.043,straw]]){
      rib([base,peak].map(([x,y,d])=>[x,y+dh,d+.116]),r,c,6)
    }
  }
  for(const [x,bottom]of [[0,27.978],[-3.814,25.787],[3.814,25.787]]){
    lathe(x,-.181,[[0,.219],[.131,.221],[.177,.153],[.341,.266],[.513,.325],
      [.672,.26],[.806,.144],[.842,.063],[1.003,.012]].map(([y,r])=>[y+bottom,r]),bronze)
    for(let j=-2;j<=2;j++){
      rib([[x,bottom+.74,-.202],[x+j*.136,bottom+1.089-Math.abs(j)*.079,-.177]],.025,gold,5)
    }
  }
}

export function college(main,materials){
  const g=new T.Group()
  const [u,d]=local(X,Z)
  g.position.set(u,0,d)
  g.rotation.y=angle-A
  main.add(g)
  const k=joints(materials,'Klementinum · západní brána')
  portal(k)
  gable(k)
  k.done(g)
  // Corrections to 2009 cornice levels from paired 2019 tower images.
  // In the lower order the portal and crest sit slightly north of the
  // attic axis. Apply one continuous warp to stone and image UV surfaces.
  for(const mesh of g.children){
    const attr=mesh.geometry.attributes.position
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),y=attr.getY(i),d=attr.getZ(i)
      const along=(a,b,v)=>Math.min(1,Math.max(0,(v-a)/(b-a)))
      const face=along(-4.69,-.12,d)
      const centre=1-along(2.41,3.412,Math.abs(x))
      const lift=.179*along(6.65,10.73,y)+.169*along(9.76,13.81,y)
        -.181*along(16.24,19.363,y)+.461*along(20.895,22.723,y)
      attr.setX(i,x-.256*centre*face*(1-along(14.812,19.683,y)))
      attr.setY(i,y+face*lift)
    }
    mesh.geometry.computeVertexNormals()
    mesh.geometry.computeBoundingSphere()
  }
}

export function collegeBlocks(x,z){
  if(x<219.82||x>222.64||z<17.054||z>28.478)return false
  const u=(z-Z)*Math.cos(A)-(x-X)*Math.sin(A)
  const d=-(x-X)*Math.cos(A)-(z-Z)*Math.sin(A)
  return u>-6.426&&u<4.713&&d>-.17&&d<(Math.abs(u+.256)<2.423?.703:.461)
}


export function collegeHeight(x,z){
  if(x<220.37||x>226.99||z<18.59||z>28.735)return -Infinity
  const u=(z-Z)*Math.cos(A)-(x-X)*Math.sin(A)
  const d=-(x-X)*Math.cos(A)-(z-Z)*Math.sin(A)
  if(Math.abs(u)>4.445||d> .364||d< -4.697)return -Infinity
  const t=(.133-d)/4.822,r=Math.abs(u)/4.431
  return blend(28.548-2.484*r,28.476-3.216*r,t)
}
