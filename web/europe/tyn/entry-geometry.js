// Measured from V. Bartoš, Xosema and antigerme's photographs of the west
// portal, the OpenStreetMap solid/void boundary and the 2016 access survey.
import { PI,tex,frame } from '../domes/stonework.js'
import { Workshop,signs,mix,pale,stone,joint,iron,oak,finish,head,archPoint,archivolt,interval } from './masonry.js'
import { schoolFront } from './school.js'
import { pavingY } from './paving.js'
import { terrace,pottedTrees } from './terrace.js'
import { shadePassage,plaster } from './passage-light.js'

const stucco=0xb29a82,wall=0xe6cdb4,ashlar=0x8e8272,tan=0xaba197
const grade=x=>7.71+(x+29.817)*.01579
const centre=x=>-.177-(x+25.103)*.03555
const strip=(b,x,y,z0,z1,y0,y1,m)=>interval(b,x,y,y0,y1,z0,z1,m)
const plank=(b,x,a,y,z,w,m)=>b.surface([[x,y,z-w/2],[x,y,z+w/2],[a,y,z+w/2],[a,y,z-w/2]],m)

function school(b){
  schoolFront(b)
  // Open arcade. The church route crosses it rather than following it
  // lengthwise. No through route is assumed in neighbouring IPR parcels.
  const stop=-25.012
  b.box(-27.17,12.739,-4.313,4.432,.628,19.914,stucco)
  for(const s of signs){
    const edge=s<0?-14.225:5.622
    const a=s<0?edge:-.183+1.216,c=s<0?-.183-1.216:edge
    strip(b,stop-.12,stop+.14,a,c,7.22,12.698,stucco)
  }
  for(const z of [-11.302,-6.944,3.283]){
    b.wall(stop-.143,7.765,z,2.487,2.55,'shop',.56)
    frame(b,stop-.153,7.751,z,2.571,2.612,.092,.053,ashlar)
  }
  head(b,stop-.138,stop+.04,9.948,-.183,1.217,1.136,12.721,stucco)
  archivolt(b,stop-.152,9.948,-.183,1.216,1.135,.133,.093,tan)
  b.wall(-25.245,8.705,-1.881,.622,1.167,'notice')
}

function covered(b){
  // Týn school is crossed by an inclined barrel vault. Sample the whole
  // surface in metres, including the latitude of the springing. This keeps
  // the joint between the walls and the semicircular head continuous.
  const left=-25.174,right=-6.735,r=1.185
  for(const s of signs){
    const wallAt=(x,h,u=0)=>[x,grade(x)+h,centre(x)+s*(r-u)]
    b.grid(49,8,(u,v)=>wallAt(mix(left,right,u),mix(-.34,2.02,v)),
      wall,(u,v)=>[(right-left)*u/2.75,(v*2.36-.34)/2.75])
    b.grid(49,1,(u,v)=>wallAt(mix(left,right,u),mix(-.117,.091,v),.014),
      0x947c67,(u,v)=>[(right-left)*u/2.472,v*.123])
  }
  b.grid(28,49,(u,v)=>{
    const a=PI*u,x=mix(left,right,v)
    return [x,grade(x)+2.02+r*Math.sin(a),centre(x)+r*Math.cos(a)]
  },wall,(u,v)=>[(right-left)*v/2.75,(2.02+PI*r*u)/2.75])
  // Wall switch and the conduit visible at the north end of Xosema's view.
  b.frame(-6.846,centre(-6.846)+r,PI/2,()=>{
    b.wall(-.028,9.089,0,.064,.115,'switchPlate')
  })
  b.cylinder(-6.782,centre(-6.782)-r+.04,8.058,10.279,.019,iron,7)
  // A single section at the exit closes the gap between the full length of
  // the surveyed passage and the coarser, recessed IPR gable.
  const z=centre(right),y=grade(right)+2.02
  strip(b,-8.923,right,-5.095,z-r-.096,7.41,11.864,stucco)
  strip(b,-8.923,right,z+r+.094,5.658,7.41,11.864,stucco)
  head(b,right+.008,right-.048,y,z,r,r,11.856,stucco)
  archivolt(b,right+.024,y,z,r-.004,r-.004,.113,.047,wall)
  for(const s of signs)b.box(right-.017,9.84,z+s*(r+.056),.061,4.019,.116,wall)
  b.box(-7.788,14.345,-.049,2.084,5.084,6.674,wall)
}

function pavements(b){
  for(const [start,end,n,a,c,m,gain]of [
    [-30.157,-25.075,3,-14.256,5.689,8,.808],
    [-25.075,-6.733,11,-2.164,1.131,1,.777],
    [-6.733,.032,4,-3.263,2.63,2,1.142]
  ]){
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const p=(s,t)=>{
        const x=mix(start,end,(i+s)/n),z=mix(a,c,(j+t)/m)
        return [x,pavingY(x,z),z]
      }
      b.grid(7,4,(u,v)=>p(v,u),'pavingClean',(u,v)=>[i%2?1-u:u,j%2?1-v:v],gain)
    }
  }
  b.surface([[-6.02,8.113,-1.363],[-6.02,8.113,-1.137],
    [-5.851,8.113,-1.137],[-5.851,8.113,-1.363]],'castGrate')
  const treads=[[-2.456,2.431],[-2.136,2.166],[-1.816,1.935]]
  for(const [i,[x,r]]of treads.entries()){
    const y=8.10+.17*(i+1)
    const row=[[x,-1.325],[x,1.325],[x+.526,r],[-.106,r],[-.106,-r],[x+.526,-r]]
    const p=row.map(([d,u])=>[d,y,u-.087])
    b.surface(p,'courtFloor',row.map(([d,u])=>[.5+.5*u/r,(d-x)/(-.106-x)]),.912)
    for(let j=0;j<p.length;j++){
      const a=p[j],c=p[(j+1)%p.length]
      const h=(q,v)=>[q[0],v,q[2]]
      b.surface([h(a,y-.176),h(c,y-.176),c,a],ashlar,null,.84)
      b.surface([h(a,y-.033),h(c,y-.033),c,a],tan)
    }
  }
  b.box(-.302,8.625,-.087,.436,.05,1.93,tan)
  plank(b,-1.441,-.525,8.619,-.087,1.463,0x454442)
  for(let i=0;i<30;i++)b.box(-.987,8.621,-.79+i*.048,.895,.006,.014,0x565352)
}

function door(b){
  b.frame(0,-.087,0,()=>{
    // The closed leaves, hardware and the 1677 date are projected separately
    // onto the door, with its carved rectangular beadings raised in relief.
    b.wall(-.265,8.65,0,1.90,3.022,'oakDoor')
    for(const s of signs){
      const z=s*.485
      for(const [y,h] of [[8.82,1.105],[10.191,.965]]){
        frame(b,-.267,y,z,.569,h,.024,.037,oak)
        frame(b,-.286,y+.066,z,.446,h-.132,.017,.032,0x83502a)
      }
    }
    b.box(-.281,10.025,0,.045,2.75,.029,oak)
    b.wall(-.32,9.897,-.123,.31,.286,'hinge')
    const spring=11.672
    for(const [n,[r,depth,mat]]of [[.951,-.27,stone],[1.042,-.349,tan],[1.135,-.425,ashlar],[1.224,-.486,pale],
      [1.352,-.617,stone],[1.474,-.741,joint],[1.584,-.843,pale],[1.691,-.917,ashlar],[1.792,-1.08,tan]].entries()){
      const t=n===3||n===4?.137:.111
      for(const s of signs){
        b.box((depth+.172)/2,(spring+8.61)/2,s*(r+t/2),.172-depth,spring-8.61,t,mat)
        b.cylinder(depth,s*(r+.045),9.472,spring,.062,mat,9)
        if(n%2===0)b.wall(depth-.061,9.506,s*(r+.024),.082,spring-9.506,'lowerJamb')
      }
      archivolt(b,depth+.15,spring,0,r,1.242+(r-.951),t,.181,mat,.27)
    }
    head(b,-.213,.221,spring,0,.95,1.242,18.06,tan,.27)
    for(let j=0;j<5;j++){
      b.grid(28,1,(u,v)=>{
        const [z,h]=archPoint(u,.948,1.242,.27)
        return [-.244,spring+Math.min((j+v)*.249,h),z]
      },'glazing',(u,v,p)=>[.5+p[2]/1.896,Math.min(1,(p[1]-spring)/.249-j)])
    }
    b.box(-.289,spring+.614,0,.065,1.221,.042,iron)
    for(const s of signs){
      b.box(-.526,8.822,s*1.423,1.193,1.414,.955,ashlar)
      b.box(-.529,9.533,s*1.446,1.263,.125,.995,stone)
      b.box(-.301,11.509,s*2.168,.768,7.05,.641,tan)
      for(let j=0;j<6;j++){
        b.wall(-.696,9.573+j*.913,s*2.17,.622,.916,'ashlar',.725+.047*(j%3))
      }
      for(let j=0;j<2;j++)b.wall(-1.137,8.143,s*(1.177+j*.483),.48,1.333,'jambFoot',1.032)
    }
    for(let j=0;j<4;j++)b.wall(-.238,13.812+j*1.072,0,3.78,1.079,'ashlar',.858)
    for(const s of signs)b.wall(-.235,11.656,s*1.489,.979,2.227,'ashlar',.812)
  })
}

function courtyard(b){
  // The interior face on the north is inset from the parcel line. The two
  // noticeboards are directly on the continuation of the passage wall.
  const north=[[-6.746,-2.022],[-2.177,-2.48],[.192,-2.605]]
  const south=[[.183,2.55],[-2.139,2.491],[-6.744,2.471]]
  for(const [i,line]of [north,south].entries()){
    for(let j=0;j<line.length-1;j++)b.line(line[j],line[j+1],w=>{
      const low=8.104
      b.box(.15,13.104,0,.346,10.523,w+.107,wall)
      b.box(-.018,8.235,0,.102,.324,w+.017,tan)
      if(!j&&!i){
        const z=-.149
        // The arched side passage to Via Musica appears as a dark recess.
        b.box(-.038,9.198,z,.111,2.193,1.29,0x392b21)
        b.disc(-.098,10.277,z,.642,.701,0x47382d,24,0,PI)
        archivolt(b,-.117,10.272,z,.64,.709,.142,.071,ashlar)
        for(const s of signs){
          b.box(-.148,9.19,z+s*.714,.124,2.191,.148,ashlar)
          b.wall(-.215,8.139,z+s*.712,.142,2.173,'jamb')
          b.box(-.116,9.175,z+s*.583,.076,2.101,.075,0x211d17)
        }
        for(let k=0;k<6;k++)b.box(-.106,9.112,z-.518+k*.214,.039,2.079,.026,0x241f1b)
        for(const [k,a]of [-1.887,-1.247,1.419].entries()){
          const h=k===0?1.34:k===1?1.171:.886
          const width=k===1?.468:.566,y=9.721-h*.51
          b.box(-.059,y+h*.5,a,.054,h+.032,width+.039,iron)
          b.wall(-.089,y,a,width,h,k===1?'board':'notice',1.318)
          frame(b,-.103,y,a,width,h,.024,.042,iron)
        }
        b.cylinder(-.116,-2.216,low-.037,10.317,.023,iron,9)
      }
      if(!i&&j){
        b.wall(-.043,8.491,.262,1.221,4.135,'wallFrieze',.814)
      }
      if(i){
        const z=j?.429:0
        const a=10.196
        b.wall(-.08,8.142,z,1.373,2.069,j?'oakShop':'shop')
        b.disc(-.067,a,z,.706,.69,0x524b40,18,0,PI)
        b.grid(20,1,(u,v)=>{
          const theta=PI*(1-u)
          return [-.101,a+.681*v*Math.sin(theta),z+.68*Math.cos(theta)]
        },'ironArch',(u,v,p)=>[.5+(p[2]-z)/1.396,(p[1]-a)/.718])
        archivolt(b,-.041,a,z,.684,.688,.089,.104,tan)
        for(const s of signs){
          b.box(-.075,9.19,z+s*.712,.151,2.16,.094,tan)
          b.beam([-.129,a,z],[-.129,a+.492,z+s*.471],.027,iron,.041,[1,0,0])
        }
        b.box(-.118,a,z,.104,.071,1.434,iron)
        if(!j){
          b.wall(-.109,11.191,z,.284,.212,'ironLamp')
        }else{
          const c=-1.312
          b.wall(-.055,9.063,c,.731,1.072,'shopNotice')
          frame(b,-.061,9.038,c,.766,1.12,.023,.043,iron)
          b.box(-.066,9.535,1.789,.166,3.081,.066,0x5d5346)
          b.wall(-.136,11.262,.523,.286,.214,'ironLamp')
        }
      }
      const z=j?-.173:.12
      for(const h of [12.612,15.391]){
        b.wall(-.04,h,z,1.058,1.321,'schoolWindow')
        b.box(-.071,h,z,.15,.08,1.164,tan)
        frame(b,-.059,h,z,1.084,1.366,.052,.041,0xb29f8d)
      }
      b.box(-.139,18.244,0,.247,.244,w+.16,0x736553)
      b.box(-.178,18.374,0,.331,.071,w+.22,0x302826)
    })
  }
  strip(b,-6.81,.053,-5.028,-2.619,7.332,17.06,wall)
  strip(b,-7.11,.053,2.586,5.66,7.332,17.53,wall)
  strip(b,-7.19,-6.752,.491,2.51,7.328,16.932,wall)
  b.frame(-3.592,-2.304,0,()=>{
    b.box(0,10.983,.473,.054,.058,1.158,iron)
    b.box(0,10.768,.606,.042,.318,.981,0x70202a)
    b.wall(-.026,10.621,.607,.916,.285,'viaMusica',1.391)
    for(const s of signs)b.box(0,10.933,.607+s*.359,.022,.117,.021,iron)
  })
}

function westWindow(b){
  // Six vertical lights aligned with the IPR wall (feature 79878, coping
  // y=35.00). The quatrefoils and the central turning rosette are from
  // Jan Sommer's December 2022 picture of this specific window.
  const y=18.0,top=34.532,r=2.642,rise=4.281,spring=top-rise
  b.frame(-.036,-.08,0,()=>{
    for(let k=0;k<18;k++){
      const h=13.583+k*1.172
      for(const s of signs){
        const w=h<y?3.678:1.319,z=h<y?1.838:3.284
        b.wall(-.012,h,s*z,w,1.176,'ashlar',.839+(k%3)*.091)
      }
    }
    for(const s of signs){
      for(const [z,w,x,d]of [[r+.149,.333,.019,.338],[r+.382,.145,-.016,.473],[r+.553,.178,-.031,.521]]){
        b.box(x,(y+spring)*.5,z*s,d,spring-y,w,0x857a6d)
      }
      b.cylinder(-.18,s*(r+.21),y,spring,.06,0x6a5f53,10)
    }
    const height=spring-y
    const w=2*r/6
    for(let i=0;i<6;i++){
      const z=-r+(i+.5)*w
      for(let j=0;j<6;j++){
        b.wall(-.084,y+j*height/6,z,w,height/6+.011,'hexagon',.742)
        b.box(-.112,y+j*height/6,z,.043,.035,w,iron)
      }
      if(i)b.cylinder(-.138,z-w*.5,y,spring,.089,0x4a4641,9)
    }
    b.box(-.204,y-.126,0,.457,.254,2*r+1.31,0x5c564d)
    b.box(-.244,y-.257,0,.473,.117,2*r+1.376,0x736a60)
    b.grid(36,1,(u,v)=>{
      const [z,h]=archPoint(u,r,rise,.441)
      return [-.117,spring+v*h,z]
    },'westWindow',(u,v,p)=>[.5+p[2]/(r*2.082),(p[1]-spring)/rise],.786)
    for(let i=0;i<5;i++)archivolt(b,-.035,spring,0,r+i*.143,rise+i*.139,
      .153,.111+.05*i,i%2?0x62544a:0x857c6c,.441)
  })
}

export async function buildEntry(ground){
  const b=new Workshop()
  school(b)
  terrace(b,ground)
  covered(b)
  courtyard(b)
  pavements(b)
  door(b)
  westWindow(b)
  pottedTrees(b)
  shadePassage(b)
  const model=await finish(b,'泰恩学校骑楼与教堂西门',[-39,-16,1,6])
  plaster(model.group)
  return model
}
