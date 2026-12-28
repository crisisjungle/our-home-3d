// Survey frame of the Duomo: +X from the west portal to the choir, +Z south.
// Keep the stair heights and their walkable surfaces in one place. The bands
// under the side windows are behind railings, with access only at the doors.
import { PI, tex, ivory, cream } from './stonework.js'
import { relief } from './carved-relief.js'

const west=-4.41,south=22.9,tread=.444,rise=.451/4,front=.451
const iron=0x383731,edge=0x656258,light=0xe9e6dc,course=0xb9ac99
const sides=[-1,1]
const floor=tex('stepsF',0xfffbf8,([x,,z])=>[(x-1.186)/1.878,z/11.09],1.12)
const band=tex('courtF',0xf8f9f9,([x,,z])=>[z/.97,x/5.27])
const sill=.567
const offset=23.97
export const sideDoors=sign=>[26.69,sign>0?77.25:76.36]
const newel=1.201
const endWidth=2.706
const towerIn=15.45,towerOut=17.19,towerZ=31.16

export function fioreApproach(x,z){
  const w=Math.abs(z)
  if(x>=west&&x<-.905&&w<=south){
    const step=Math.min(3,Math.floor((Math.min(x-west,south-w)+1e-8)/tread))
    return rise*(1+step)
  }
  if(x>=-.905&&x<.024&&(w<2.089||Math.abs(z+13.57)<1.19||Math.abs(z-13.06)<1.19))return .494
  if(x>=-.905&&x<1.26&&w>21.298&&w<=south)return rise*(1+Math.min(3,Math.floor((south-w)/tread)))
  if(w>=20.748&&w<=offset+.074&&x>23&&x<81){
    const [small,large]=sideDoors(z)
    if(Math.abs(x-small)<1.931)return sideSteps(w)
    if(Math.abs(x-large)<endWidth-.279)return Math.min(sill,Math.max(.029,(offset+.08-w)*sill/(offset-21.09)))
  }
  if(x>=14.932&&x<=towerOut&&Math.abs(z-towerZ)<.946){
    return Math.min(4,1+Math.floor((towerOut-x)/((towerOut-towerIn)/4)))*.13
  }
  return null
}
function sideSteps(z){
  return z>22.86?.03:Math.min(3,1+Math.floor((22.86-z)/.517))*sill/3
}

// A narrow cast iron rail is smaller than a cell of the skyline height
// field. Keep the line segments too, so an oblique section cannot be crossed
// between sample points. Coordinates are recorded after all local rotations.
function rail(b,x,z,u,v,h){
  const a=b.ox+x*b.c-z*b.s,c=b.oz+x*b.s+z*b.c
  const dx=(u-x)*b.c-(v-z)*b.s,dz=(u-x)*b.s+(v-z)*b.c
  if(!b.railRuns)b.railRuns=[]
  b.railRuns.push([a,c,dx,dz,1/(dx*dx+dz*dz),h])
}
export function fenced(scene,b){
  const runs=b.railRuns||[],skyline=scene.height
  return {...scene,height(x,z){
    let y=skyline(x,z)
    if(y>3.15)return y
    for(const [ax,az,u,v,scale,h] of runs){
      if(h<=y)continue
      const dx=x-ax,dz=z-az,t=Math.min(1,Math.max(0,(dx*u+dz*v)*scale))
      if((dx-t*u)**2+(dz-t*v)**2<.035)y=h
    }
    return y
  }}
}
function spiral(b,x,z){
  b.box(x,.101,z,.344,.205,.344,0x433c32)
  b.box(x,.219,z,.293,.053,.293,iron)
  const row=(y,k)=>Array.from({length:8},(_,i)=>{
    const a=i*PI/4+k*.386,r=i%2?.084:.158
    return [x+r*Math.cos(a),y,z+r*Math.sin(a)]
  })
  let prev=row(.241,0)
  for(let k=1;k<=12;k++){
    const q=row(.241+.064*k,k)
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      b.surface([prev[i],prev[j],q[j],q[i]],i%2?0x4f483d:iron)
    }
    prev=q
  }
  b.lathe(x,z,[[1,.128],[1.053,.141],[1.075,.103],[1.11,.17],[1.144,.168],[newel,.069]],iron,8)
}
function crossFence(b,points,decorate=true,final=false){
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az
    const n=Math.max(1,Math.round(Math.hypot(dx,dz)/2.072))
    rail(b,ax,az,bx,bz,1.031)
    for(const y of [.21,.992])b.beam([ax,y,az],[bx,y,bz],.036,iron,.032)
    for(let k=0;k<n;k++){
      const x=ax+dx*k/n,z=az+dz*k/n
      if(k===0&&decorate)spiral(b,x,z)
      else{
        b.box(x,.516,z,.055,1.032,.055,iron)
        b.box(x,.982,z,.078,.102,.078,iron)
        b.box(x,.218,z,.071,.071,.071,iron)
      }
      for(const s of sides)b.beam([x,.602+.37*s,z],[x+dx/n,.602-.37*s,z+dz/n],.022,iron,.023)
    }
  }
  if(final)spiral(b,...points.at(-1))
}
export function baptisteryRails(b,i,flat){
  const side=flat+1.05,w=side*Math.tan(PI/8)
  function run(x,z,u,v){
    rail(b,x,z,u,v,1.017)
    const n=Math.max(1,Math.round(Math.hypot(x-u,z-v)/1.86))
    for(const h of [.221,.986])b.beam([x,h,z],[u,h,v],.029,iron,.032)
    for(let k=0;k<=n;k++)b.box(x+(u-x)*k/n,.503,z+(v-z)*k/n,.032,1.021,.032,iron)
  }
  if(i===0||i===2||i===6){
    // The visitor barrier sits in front of the marble shafts. It consists
    // of alternating short and full-height uprights, with a small spear.
    const half=i===0?2.337:i===2?2.111:2.282,top=i===0?3.08:2.963
    const x=-1.098,tip=top+.14
    rail(b,x,-half,x,half,tip)
    for(const s of sides){
      run(-1.05,s*(half+.557),-1.05,s*w)
      run(-1.05,s*(half+.557),-.208,s*(half+.557))
      rail(b,x,s*half,-.14,s*half,tip)
      b.box(x,top/2,s*half,.078,top+.052,.077,iron)
      for(let j=1;j<=6;j++)b.box(x+j*.137,top/2,s*half,.033,top,.043,iron)
      for(const h of [.176,1.77,top-.131])b.box(-.652,h,s*half,.956,.052,.046,iron)
    }
    for(let j=-13;j<=13;j++){
      const z=j*half/14,y=top-(j%2===0?.148:0)
      b.box(x,y/2,z,.035,y,.038,iron)
      b.lathe(x,z,[[y-.084,.022],[y+.012,.048],[y+.126,.003]],iron,4,PI*.25,false)
    }
    for(const h of [.116,.263,1.77,top-.131])b.box(x,h,0,.058,.054,half*2,iron)
  }else if(i===4){
    run(-5.06,-7.305,-5.06,7.305)
    for(const s of sides)run(-5.06,7.305*s,-1.05,w*s)
  }else run(-1.05,-w,-1.05,w)
}
function apron(b){
  // The returns and broad threshold come from the north and south views
  // across Piazza San Giovanni. The thin perimeter rope is temporary.
  const projection=tex('treadsF',0xffffff,([x,,z])=>[(x-west)/(4*tread),z/11.102],1.11)
  for(let i=0;i<4;i++){
    const x=west+tread*i,w=south-i*tread,h=rise*(i+1)
    const bottom=i===0?-.166:h-rise-.012
    b.wall(x,bottom,0,w*2,h-bottom,course)
    for(const side of sides){
      const z=w*side
      b.surface([[x,bottom,z],[1.393,bottom,z],[1.393,h,z],[x,h,z]],course)
    }
    const lower=i===3?floor:projection
    b.surface([[x,h,-w],[1.393,h,-w],[1.393,h,w],[x,h,w]],lower)
    b.box(x-.005,h-.017,0,.034,.039,w*2+.03,light)
    for(const side of sides)b.box((x+1.393)/2,h-.018,w*side,1.393-x,.037,.032,light)
  }
  b.box(-1.026,front+.006,0,.108,.009,42.34,0x786c62)
  for(const [z,w] of [[-13.57,5.56],[0,8.28],[13.06,5.71]]){
    b.box(-.5,.469,z,1.02,.05,w,light)
    b.box(-.92,.453,z,.048,.053,w,0xc7b9a1)
  }
}
function flank(b,side){
  const [p,q]=sideDoors(side)
  const start=1.26,end=82
  const z=side*offset
  b.box((start+end)/2,-.025,side*21.965,end-start,.1,4.003,band)
  for(const [x0,x1] of [[start,p-2.173],[p+2.173,q-endWidth],[q+endWidth,end]]){
    const centre=(x0+x1)/2,length=x1-x0
    for(const [out,up,h,m] of [[21.24,.108,.196,course],[21.168,.221,.061,light],[21.031,.384,.286,course],[20.976,.556,.099,ivory],[20.917,.644,.085,cream]]){
      b.box(centre,up,side*(out+19.91)/2,length,h,out-19.91,m)
    }
  }
  for(let j=2;j<5;j++){
    const x=1.31+20*j
    for(const [distance,y,w,h]of [[21.662,.127,2.775,.229],[21.483,.382,2.476,.267],[21.382,.539,2.319,.082]]){
      b.box(x,y,side*(20+distance)/2,w,h,distance-20,ivory)
    }
  }
  for(let j=0;j<3;j++){
    const w=22.86-j*.517,h=(j+1)*sill/3
    b.box(p,h/2,side*(w+20.372)/2,4.358,h,w-20.372,light)
  }
  // Porte dei Canonici and della Mandorla are approached on shallow ramps.
  const x0=q-endWidth,x1=q+endWidth,foot=side*(offset+.08),lip=side*21.17
  b.surface([[x0,.033,foot],[x1,.033,foot],[x1,sill,lip],[x0,sill,lip]],0xa8a097)
  for(const x of [x0,x1])b.surface([[x,.027,foot],[x,.025,lip],[x,sill,lip]],edge)
  b.box(q,.289,side*20.774,2*endWidth,.56,.81,cream)
  b.close(()=>{
    const a=p-2.16,r=p+2.16
    crossFence(b,[[a,side*21.32],[a,z]],false)
    crossFence(b,[[a,z],[start,z],[start,side*21.53]],true)
    crossFence(b,[[r,side*21.32],[r,z]],false)
    crossFence(b,[[r,z],[x0,z]],true,true)
    crossFence(b,[[x0,side*21.28],[x0,z]],false)
    crossFence(b,[[x1,side*21.34],[x1,z]],false)
    // Continuous boundary around the western exedra and the three apses.
    crossFence(b,[[x1,z],[82.326,z],[84.779,side*26.58],[88.693,side*29.49]])
  },2)
}
// Horizontal offset of the outer tribune shells measured from the
// corresponding centre of the drum. The east terrace is slightly shorter.
export const radialOffset=a=>a===0?29.39:29.49
function curvedPlinth(b){
  const c=Math.cos(PI/8),tan=Math.tan(PI/8),radius=19.307
  for(const a of [0,PI/2,-PI/2]){
    b.frame(108+radialOffset(a)*Math.cos(a),radialOffset(a)*Math.sin(a),a,()=>{
      const p=[[.016,19.315],[.033,19.314,band],[.033,18.146,band],[.16,18.146,course],[.206,18.134,light],[.21,17.869,light],[.447,17.869,course],[.473,17.77,light],[.54,17.77,light],[.56,17.493,cream],[.68,17.493,course]]
      b.lathe(0,0,p.map(([y,r,m])=>[y,r/c,m]),course,8,PI/8,false)
      b.close(()=>{
        const v=radius*tan
        const ring=[[0,-radius],[v,-radius],[radius,-v],[radius,v],[v,radius],[0,radius]]
        crossFence(b,ring,true,true)
      },2)
    })
  }
  for(const s of sides){
    for(const d of sides){
      const x=108+d*18.456,z=s*18.456
      b.lathe(x,z,[[-.04,9.21],[.038,9.21,band],[.04,8.502,band],[.172,8.502,course],[.201,8.473,light],[.23,8.264,light],[.427,8.264,course],[.483,8.159,light],[.492,7.803,ivory],[.586,7.803]],light,32)
    }
    b.close(()=>crossFence(b,[[127.307,s*29.49],[130.776,s*26.5],[134.341,s*22.743],[137.39,s*19.307]],false),2)
  }
}
export function cathedralBase(b){
  apron(b)
  for(const s of sides)flank(b,s)
  curvedPlinth(b)
}

// The door occupies two of seven bays, in the right half of the east face.
// The offset can be read in all three drawings on Rijksmuseum RP-P-OB-39.205.
export const giottoCentre=[7.944,33.168]
const eastZ=giottoCentre[1]-towerZ
function giottoDoor(b){
  const s=.009956,h=.52+812*s
  const photo=tex('torrePort',0xffffff,([,y,z])=>[.5+(z-eastZ)/(286*s),(y-.52)/(812*s)],1.42)
  const u=x=>eastZ+(x-143)*s,v=y=>h-y*s
  const surface=(x,pts)=>b.surface(pts.map(([c,r])=>[x,v(r),u(c)]),photo)
  b.wall(-.051,.52,eastZ,286*s,671*s,photo)
  surface(-.083,[[6,811],[275,811],[275,266],[206,264],[136,156],[64,266],[6,266]])
  for(const [a,c]of [[8,66],[213,277]]){
    const at=u((a+c)*.5)
    b.box(-.236,(.52+v(263))/2,at,.429,v(263)-.52,(c-a)*s,photo)
    b.box(-.22,v(511),at,.605,.276,(c-a)*s+.069,photo)
    for(const d of [a+13,c-11])b.cylinder(-.431,u(d),.519,v(266),.068,photo,7)
  }
  for(const c of [58,222])b.beam([-.207,v(309),u(c)],[-.207,v(169),u(139)],.131,photo,.287,[1,0,0])
  b.box(-.177,v(526),eastZ,.42,.364,1.603,photo)
  b.ring(-.221,v(404),u(131),.476,.512,.072,.111,photo,19)
  b.box(-.071,v(699),u(130),.102,2.16,.971,0x170e08)
  b.close(()=>{
    const top=(x,r,rows)=>relief(b,tex('torrePort'),[286,812],rows,[-.345,v(r),u(x)],[x,r],s,.115,ivory,1.58)
    top(28,232,[[131,20,32],[147,16,36],[161,9,43],[175,6,47],[192,12,39],[223,14,40],[234,8,38]])
    top(133,147,[[38,121,131],[52,117,137],[68,107,145],[88,106,156],[107,115,159],[143,111,153],[148,111,151]])
    top(231,238,[[144,227,242],[164,222,237],[170,215,244],[181,209,246],[213,217,253],[238,221,252]])
  },2)
}
export function towerBase(b){
  b.box(0,.151,0,15.167,.591,15.167,course)
  b.around(0,0,7.025,4,i=>{
    const stop=4.518
    const ranges=i===0?[[-7.114,eastZ-1.276],[eastZ+1.276,7.114]]:[[-7.114,7.114]]
    for(const [start,end]of ranges){
      const len=end-start,at=(start+end)/2
      for(const [h,d,t,m] of [[.066,.962,.132,course],[.152,.937,.056,light],[.195,.856,.046,course],[.237,.841,.054,ivory],[.324,.789,.128,course],[.469,.762,.174,cream],[.582,.861,.051,light],[.74,.592,.261,course],[.939,.49,.17,cream],[1.123,.453,.27,0x3d4744],[1.321,.493,.153,ivory],[1.408,.534,.071,cream],[1.496,.473,.108,light],[1.588,.434,.07,ivory]]){
        b.box(-d/2+.009,h,at,d,t,len,m)
      }
    }
    for(const s of sides){
      const trim=tex('giottoK',0xffffff,([,y,z])=>[.5+(z-6.054*s)/2.209,(y-1.43)/11.24],1.616)
      b.box(-.334,7.043,6.037*s,.434,11.298,2.221,trim)
      for(const r of [1.53,1.611,5.959,6.271,7.386,7.92,8.46,11.978,12.348])b.box(-.441,r,6.065*s,.414,.113,2.232,trim)
      b.box(-.321,7.06,4.781*s,.266,11.33,.489,trim)
      b.box(-.472,7.06,4.781*s,.066,11.17,.134,0xbca78b)
    }
    if(i===0){
      const face=tex('formelleG',0xffffff,([,y,z])=>[.5+z/(2*stop),(y-1.47)/11.258],1.51)
      b.wall(-.046,1.47,0,stop*2,11.258,face)
      for(const [h,t]of [[1.901,.096],[2.166,.079],[6.38,.172],[6.743,.223],[7.112,.117],[7.349,.123],[7.888,.09],[8.635,.077],[12.577,.091]]){
        for(const [x,y]of h<7.36?[[-stop,eastZ-1.27],[eastZ+1.27,stop]]:[[-stop,stop]])b.box(-.111,h,(x+y)/2,.203,t,y-x,face)
      }
      // The original photograph includes the three statues. The marble
      // band behind their detached reliefs is sampled in the next bay.
      b.wall(-.064,6.841,eastZ,1.057,1.665,tex('formelleG',0xffffff,([,y,z])=>[.35+(z-eastZ)/(2*stop),(y-1.47)/11.258],1.51))
      giottoDoor(b)
    }else if(i===1){
      b.wall(-.059,1.427,0,2*stop,11.243,tex('towerSide'),1.17)
    }else if(i===2){
      const west=tex('formelleW',0xffffff,([,y,z])=>[.5+z/(2*stop),(y-1.51)/11.231],2.517)
      b.wall(-.054,1.51,0,stop*2,11.231,west)
      for(const [h,t] of [[1.757,.103],[5.561,.132],[6.483,.197],[6.974,.163],[7.621,.091],[12.19,.115]])b.box(-.106,h,0,.192,t,2*stop,west)
    }
  })
  b.close(()=>{
    for(let i=0;i<4;i++){
      const x=towerOut-giottoCentre[0]-i*(towerOut-towerIn)/4
      b.box((x+6.852)/2,.065*(i+1),-eastZ,x-6.852,.13*(i+1),2.324,light)
    }
    crossFence(b,[[8.536,-eastZ-1.357],[8.536,-8.536],[-8.536,-8.536],[-8.536,8.536],[8.536,8.536],[8.536,-eastZ+1.357]],true,true)
    for(const s of sides)crossFence(b,[[8.536,-eastZ+1.357*s],[7.73,-eastZ+1.357*s]],false)
  },2)
}
