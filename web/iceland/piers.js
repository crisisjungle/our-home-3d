// North / elevation chart of the two downstream rock piers. The
// projected front can turn back under the crest. A vertical clearance
// envelope remains available to the pilot, separately from the bed.
// Regenerate with scripts/iceland/reconstruction/basin_surface.py.
import {MathUtils} from 'three'
import {inflateMap} from './decode.js'
import encoded from './piers.json'

const {clamp,smoothstep:s,lerp}=MathUtils
const {width,height,top,pitch,north}=encoded
const bytes=k=>inflateMap(encoded[k])
const east=new Int16Array(bytes('east').buffer),level=new Int16Array(bytes('crest').buffer)
const weight=bytes('support')
if(east.length!==width*height||weight.length!==east.length||level.length!==width)throw Error('Incomplete lower basin survey')
for(let j=0;j<height;j++)for(let i=1,k=j*width+1;i<width;i++,k++)east[k]+=east[k-1]

function section(n){
  return clamp((n-north)/pitch,0,width-1.0001)
}
export function pierTop(n){
  const f=section(n),i=Math.floor(f)
  return .01*lerp(level[i],level[i+1],f-i)
}
export function pierEast(n,z){
  const u=section(n),v=clamp((top-z)/pitch,0,height-1.0001)
  const i=Math.floor(u),j=Math.floor(v),k=i+j*width
  return 59+.002*lerp(lerp(east[k],east[k+1],u-i),lerp(east[k+width],east[k+width+1],u-i),v-j)
}

// Recess the broad terrain just below the reconstructed skin. Retain
// the former lattice for deterministic sampling elsewhere on the bank.
export function gradePiers(falls,lattice){
  const west=50,start=12,d=falls.step,nx=1+13/d,ny=1+13/d
  const old=new Float32Array(nx*ny)
  for(let j=0;j<ny;j++){
    const n=start-d*j,k=(west-falls.e+(falls.n-n)*falls.nx)/d
    old.set(falls.heights.subarray(k,k+nx),j*nx)
    const along=s(n,-.88,-.09)*(1-s(n,10.28,11.46))
    const cap=pierTop(n)
    for(let i=1;i<nx-1;i++){
      const e=west+i*d
      const mask=along*s(e,50.33,52.15)*(1-s(e,60.92,62.24))
      if(!mask)continue
      // A single ramp through the lip leaves a second, flat wall
      // poking out of the sloping apron. Invert the vertical section
      // at this sample and recess the underlying bed inside the stone.
      let ceiling=cap-.27
      while(ceiling>1.8&&pierEast(n,ceiling)<e+.31)ceiling-=.12
      ceiling=Math.min(ceiling,cap-.27)-.24
      const h=falls.heights[k+i]
      falls.heights[k+i]=lerp(h,Math.min(h,ceiling),mask)
    }
  }
  const before=lattice(west,start,nx,ny,d,old)
  return (e,n)=>before.contains(e,n)?before.sample(e,n):undefined
}

export function pierFloor(e,n){
  if(e<47.04||e>62.29||n< -1.32||n>11.62)return 0
  const h=pierTop(n)
  // The upstream return of the green island starts before the face.
  // Its turf crowns can rise above the final crest of the wet rock.
  const swell=e<57.86&&n>6.32&&n<8.81?9.98:0
  return e<Math.max(pierEast(n,h)+.48,61.23)?Math.max(swell,h+.36):8.69
}

export function piers(xyz,weather,indices,soil,joints){
  const start=xyz.length/3,first=0,rows=193,back=58,stride=rows+back+1
  for(let i=first;i<width;i++){
    const n=north+i*pitch,cap=pierTop(n),head=pierEast(n,cap)
    const side=s(Math.min(i-first,width-1-i),0,7)
    for(let j=0;j<stride;j++){
      const t=Math.min(1,j/rows),r=Math.max(0,(j-rows)/back)
      const z=lerp(1.48,cap,t)
      const cell=clamp(Math.round((top-z)/pitch),0,height-1)
      const support=weight[i+width*cell]/255
      const [seam,tone]=joints(n*3.19+z*.67+r*11.7,z*2.43-.32*n+.46*r)
      const [joint,bed]=joints(n*1.69-z*.39+r*3.9,z*1.43+.17*n+.68*r)
      const cut=1-s(seam,.008,.139),notch=1-s(joint,.003,.087)
      const rough=(.074*(tone-.52)+.121*(bed-.5)-.054*cut-.035*notch+.047*Math.cos(n*6.71+z*4.38))
      const films=s(n,5.93,6.21)*(1-s(n,8.5,8.84))
      const chipped=(1-.96*support)*s(t,.03,.2)*(1-s(t,.89,1))*(1-.69*films)
      const retreat=Math.max(1.15,head-lerp(47.8,52.44,s(n,2.14,7.37)))
      let e=pierEast(n,z)+rough*chipped
      let y=z
      if(r>0){
        e-=r*retreat
        const fade=s(r,0,.115)
        const trough=s(n,4.02,4.19)*(1-s(n,4.43,4.71))+s(n,5.06,5.72)*(1-s(n,5.89,6.44))
        const rise=.52*s(n,6.27,7.6)*(1-s(n,9.69,10.28))
        const crown=s(n,-1.33,-.69)*(1-s(n,3.37,4.16))
        const bed=8.41+rise-.32*trough+1.53*crown
        const envelope=lerp(cap,bed,s(r,.14,.74))
        y=envelope+fade*(rough+.076*Math.sin(n*3.79+2.23*e))
        // Separate, low crowns on the inside of the bend, visible in
        // both the overhead photograph and the three east-bank views.
        const dome=(x,v,w,d)=>Math.exp(-(((e-x)/w)**2+((n-v)/d)**2))
        y+=fade*(.54*dome(53.5,7.42,1.52,1.13)+.29*dome(54.9,7.33,1.07,.84)
          +.48*dome(54.43,4.77,1.36,.43)+.29*dome(52.52,4.31,1.29,.54)
          +.19*dome(56.8,9.28,.92,.72)-.26*dome(57.05,6.23,1.04,.57))
        y+=.049*Math.sin(5.7*e+n*1.31)*fade
        // Measured vertical sections meet the crown at irregular
        // intervals. Switch to plan coordinates for the upstream slab,
        // so the same crack need not run all the way to its back.
        const land=s(r,.094,.39)
        const toe=2.1+.52*(e-48.53)+.16*Math.cos(e*5.331)
        const bite=s(n-toe,-.34,.55)*(1-s(e,50.88,52.7))*s(n,.1,1.41)
        const bend=s(n,3.79,5.61)*(1-s(n,5.61,6.4))
        const cleft=dome(55.97,8.45,.99,.48)+dome(57.62,6.86,.67,.59)
        const slope=s(n,-1.28,-.72)*(1-s(n,2.98,3.61))
        const backing=bed+.043*Math.sin(n*4.89+e*2.64)+.22*dome(52.03,1.74,1.91,1.36)
        y=lerp(y,backing,slope*s(r,.036,.32))
        const height=.104*Math.cos(2.83*e-4.37*n)+(.061*(tone-.61)-.057*notch)*(1-slope)
        y+=land*(height-.97*bite-.21*cleft+.29*bend)
        const throat=dome(56.37,6.99,1.12,.49)+.69*dome(56.74,7.44,1.1,.57)
        y-=.91*throat*land
        const fadeBack=lerp(s(r,.86,1),1-s(e-head+retreat,.001,.79),slope)
        y=lerp(y,Math.min(y,soil(e,n)-.23),fadeBack)
      }
      e-=.61*(1-side)
      if(j===0||side<1)y=lerp(Math.min(y,soil(e,n)-.17),y,j===0?0:side)
      const wet=clamp((y-2.27)*.37,.01,2.71)
      const exposure=.76+.22*bed-.18*cut-.19*notch
      const pigment=s(y,2.01,6.1)*(.37+.23*Math.cos(n*2.08+y*1.15)+.19*(tone-.38))
      xyz.push(-e,y,n)
      weather.push(lerp(exposure,.99,support),tone,pigment,128+wet)
      if(i<width-1&&j<stride-1){
        const v=start+(i-first)*stride+j,b=v+stride
        indices.push(v,b,v+1,v+1,b,b+1)
      }
    }
  }
  const layout={start,first,stride,rows,count:xyz.length/3-start}
  rapidStones(xyz,weather,indices,soil,joints)
  return layout
}

// The orthomosaic locates these blocks around the braided rapids.
// East, north, plan radii, yaw, rise, moss cover and local water mark.
// Only the footprint is observed. The short vertical faces are estimated.
const blocks=[
  [37.87,-7.26,.818,.414,.28,.27,.72,10.16],
  [39.91,-7.42,.818,.432,.25,.4,.52,10.02],
  [38.92,-5.31,.479,.385,.35,.16,.68,10.1],
  [40.8,-5.07,.602,.357,.38,.29,.66,9.96],
  [39.4,-1.41,.686,.338,.63,.2,.62,10.07],
  [41.82,-.98,.545,.32,.29,.27,.66,9.98],
  [42.97,-4.3,.987,.677,.68,.41,.4,9.82],
  [43.58,-3.58,.602,.32,.48,.24,.5,9.76],
  [42.07,.37,.517,.15,.34,.15,.83,9.91],
  [42.76,1.41,.555,.235,.47,.24,.78,9.84],
  [42.44,2.04,.385,.197,.57,.19,.84,9.84],
  [45.79,.03,.949,.714,.61,.36,.32,9.59],
  [47.28,1.41,.884,.414,.69,.37,.57,9.49],
  [47.25,-1.44,1.137,.479,.54,.28,.54,9.47],
  [48.69,-3.05,.808,.508,.67,.35,.51,9.42],
  [48.5,.37,.761,.367,.48,.27,.57,9.43],
  [48.45,4.87,.207,.338,-.56,.17,.94,9.41],
  [50.76,8.1,.197,.244,.21,.13,.73,9.28],
  [50.77,-3.55,.432,.338,.37,.14,.83,9.34],
  [52.13,-1.21,.733,.526,.49,.15,.36,9.25],
  [52.59,5.81,.282,.15,.13,.11,.52,9.28],
  [52.48,6.23,.226,.291,.44,.1,.85,9.24],
  [52.57,4.51,.536,.432,.51,.22,.39,9.23],
  [53.09,4.93,.338,.489,-.36,.19,.45,9.22],
  [53.1,7.62,.649,.432,.87,.33,.9,9.21],
  [53.83,8.21,.62,.451,.71,.24,.48,9.19],
  [53.79,6.34,.461,.329,.53,.22,.41,9.15],
  [54.9,7.43,.912,.714,.48,.36,.36,9.06],
  [55.59,7.76,.592,.564,.57,.3,.54,9.07],
  [55.83,5.41,.771,.367,-.42,.41,.48,9.01],
  [57.58,8.88,.686,.479,.16,.26,.65,8.57],
  [58.71,9.49,.338,.376,-.31,.19,.8,8.51],
  [54.03,4.01,.69,.41,.63,.31,.48,9.11],
  [54.65,4.16,.63,.28,.23,.27,.32,9.04],
  [55.19,3.79,.73,.35,-.17,.19,.62,9.01],
  [56.02,3.68,.52,.19,-.21,.17,.55,8.94],
  [56.19,4.99,.73,.31,-.08,.41,.33,8.97],
  [56.89,5.24,.74,.52,-.42,.39,.77,8.94],
  [57.48,4.63,.59,.36,-.33,.25,.61,8.81],
  [57.24,7.79,.61,.38,.17,.24,.41,8.93],
  [57.95,7.54,.53,.48,.43,.25,.58,8.84],
  [58.53,7.14,.57,.32,.48,.21,.41,8.66],
  [58.83,7.61,.28,.24,.37,.18,.36,8.62],
  [48.22,.55,.48,.52,.43,.36,.56,9.46],
  [48.97,2.14,.46,.41,.51,.22,.53,9.48],
  [38.55,-5.84,.49,.32,.51,.19,.79,10.1],
  [39.47,-5.49,.41,.23,.18,.15,.58,10.07],
  [41.17,-7.37,.77,.51,.41,.27,.8,9.97],
  [42.27,-5.44,.61,.31,.57,.24,.38,9.92],
  [38.49,-1.94,.33,.47,.44,.26,.53,10.14],
  [41.21,.31,.43,.16,.22,.14,.69,9.98],
  [42.91,-.9,.29,.11,.25,.17,.38,9.87],
  [46.48,-4.04,.39,.31,.51,.17,.61,9.57],
  [47.39,-2.84,.47,.36,.76,.21,.8,9.52],
  [48.66,-1.31,.63,.31,.61,.26,.61,9.49],
  [56.22,8.78,.49,.36,.43,.24,.68,9.08],
  [56.94,8.89,.53,.45,.22,.32,.33,8.94],
  [57.62,9.02,.59,.43,.27,.36,.47,8.89],
  [58.52,9.38,.48,.35,.51,.27,.69,8.82],
  [55.19,4.72,.51,.28,.19,.21,.51,9.04],
  [54.61,4.07,.51,.34,.41,.26,.55,9.18]
]
const cell=(e,n)=>Math.floor(e*2)*128+Math.floor(n*2)
const floor=new Map()
for(const [e,n,rx,rz,,rise,,water] of blocks){
  const r=1.26*Math.hypot(rx,rz)
  for(let i=Math.floor((e-r)*2);i<=(e+r)*2;i++)for(let j=Math.floor((n-r)*2);j<=(n+r)*2;j++){
    const k=i*128+j
    floor.set(k,Math.max(floor.get(k)||0,water+1.36*rise+.05))
  }
}
export const rapidFloor=(e,n)=>e<35||e>59||n< -10||n>11?0:(floor.get(cell(e,n))||0)

// Attach each jointed basalt block to the actual floor. Rock and water
// use the same height field for surface pressure and reflected light.
function rapidStones(xyz,weather,indices,soil,joints){
  for(const [e,n,rx,rz,yaw,rise,moss,water] of blocks){
    const cs=Math.cos(yaw),sn=Math.sin(yaw)
    const count=rx>.57?20:12,stride=6,start=xyz.length/3
    const angular=.64+.15*Math.sin(e*3.39+n*4.67)
    const rim=v=>Math.sign(v)*Math.abs(v)**angular
    function emit(x,z,y,grain,tint){
      xyz.push(-x,y,z)
      weather.push(grain,.54+.24*Math.cos(6.14*x+13.84*z),-.68-.81*tint,128+y-water)
    }
    for(let i=0;i<count;i++){
      const a=6.283185*i/count
      const rough=.93+.091*Math.sin(3*a+n)+.106*Math.sin(5*a-e)+.043*Math.cos(8*a-n)
      const lean=.108*Math.sin(a*2.13+e)+.067*Math.cos(4*a)
      const ridge=.91+.22*Math.sin(a+e)+.105*Math.cos(3*a+n)
      for(let j=0;j<stride;j++){
        const u=j/(stride-1)
        const bevel=s(u,.48,1)
        const scale=rough*(1.046-.28*bevel-.29*bevel**5+.039*Math.cos(i+4*u))
        const p=rx*(scale*rim(Math.cos(a))-.097*u),q=rz*(scale*rim(Math.sin(a))+.12*u)
        const x=e+p*cs-q*sn,z=n+p*sn+q*cs
        const [joint,tone]=joints(x*3.2+z*.87,z*2.4-x*.78)
        const slit=1-s(joint,.005,.143)
        const edge=water+rise*(-.52+1.48*s(u,.04,.951)+ridge-.96+lean*(1-bevel))
        const y=j?edge+rise*(.162*(tone-.5)-.121*slit):Math.min(soil(x,z)-.06,water-.47)
        emit(x,z,y,(.56+.34*u)*(1-.23*slit),moss+.119*lean+.21*tone)
      }
    }
    const centre=start+count*stride
    emit(e-.067*rx,n+.04*rz,water+rise*.91,.93,moss*.59)
    for(let i=0;i<count;i++){
      const a=start+i*stride,b=start+((i+1)%count)*stride
      for(let j=0;j<stride-1;j++)indices.push(a+j,b+j,b+j+1,a+j,b+j+1,a+j+1)
      indices.push(a+stride-1,b+stride-1,centre)
    }
  }
}
