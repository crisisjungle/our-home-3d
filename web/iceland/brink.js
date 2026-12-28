import {MathUtils} from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import layout from '../../scripts/iceland/reconstruction/brink-profile.json'
import chart from './brink-plate.json'
import corner from './elbow.json'
import island from './nose.json'
import ledge from './throat.json'
import outlet from '../../scripts/iceland/reconstruction/throat-profile.json'
import {mossShoulder} from './moss-shoulder.js'
import {crownSurface,notchBed} from './island.js'

const {smoothstep,lerp,clamp}=MathUtils
function line(a,n,j=1){
  let i=1
  while(i<a.length-1&&n>a[i][0])i++
  const u=a[i-1],v=a[i]
  return lerp(u[j],v[j],clamp((n-u[0])/(v[0]-u[0]),0,1))
}
export const upper=n=>line(layout.lip,n)
export function brinkFloor(e,n){
  if(e>= -6.91&&e<1.89&&n>= -10.97&&n< -1.5)return 21.36
  if(n>6.13&&n<19.36&&e>-.85&&e<(n>14.3?9.11:n>7.1?7.61:5.49))return 20.96
  if(e< -5.3||e>7.46||n< -21||n>19)return 0
  if(n< -9.4&&e<5.49)return n< -14.34?21.45:20.56
  if(n>7.1)return 21.19
  // The dark tooth projects beyond the river centreline. Keep the
  // keel above its nose even in the driest seasonal setting.
  if(n> -9.93&&n< -6.91&&e<3.98)return 20.07
  if(n> -3.68&&n<5.9&&e<5.87)return 20.33
  if(n>2.69&&n<5.23&&e>=upper(n)+1.9)return 12.62
  return e<upper(n)+.88?20.07:0
}

// Shared ENU receiver. At the steep face, stereo gives east as a function
// of north and height. Only the front uses those samples. A separate return
// builds the dry upper surface and reaches into the three-dimensional bed.
function chartSampler(){
  const {width,height,step,north0,top,scale}=chart
  const read=s=>inflateMap(s)
  const east=new Int8Array(read(chart.offsets).buffer)
  const confidence=read(chart.confidence)
  if(east.length!==width*height||confidence.length!==east.length)throw Error('Invalid upper rock chart')
  return (n,y)=>{
    if(n<north0||y<top-6.04||y>top)return [0,0]
    const x=clamp((n-north0)/step,0,width-1.001),v=(top-y)/step
    const l=Math.floor(x),b=Math.floor(v),dx=x-l,dy=v-b
    const k=b*width+l
    const at=A=>lerp(lerp(A[k],A[k+1],dx),lerp(A[k+width],A[k+width+1],dx),dy)
    return [at(east)*scale,at(confidence)/255]
  }
}

// Parameterise this wall by north and height. A plan height would erase
// both the recess below the lichen and the projecting block beneath it.
export function overhang(table=corner){
  const {nx,ny,north,base,step,scale}=table
  const bytes=inflateMap(table.cells)
  if(bytes.length!==4*nx*ny)throw Error('Upper fall depth table size')
  const east=new Int16Array(bytes.buffer,bytes.byteOffset,nx*ny)
  const mask=bytes.subarray(east.length*2)
  for(let k=nx;k<east.length;k++)east[k]+=east[k-nx]
  for(let j=0;j<ny;j++)for(let k=j*nx+1;k<(j+1)*nx;k++)east[k]+=east[k-1]
  return (n,h)=>{
    const x=(n-north)/step,y=(h-base)/step
    if(x<0||y<0||x>=nx-1||y>=ny-1)return [0,0,0]
    const i=Math.floor(x),j=Math.floor(y),k=j*nx+i
    const at=(a,s,t)=>lerp(lerp(a[k*s+t],a[(k+1)*s+t],x-i),
      lerp(a[(k+nx)*s+t],a[(k+nx+1)*s+t],x-i),y-j)
    return [scale*at(east,1,0),at(mask,2,0)/255,at(mask,2,1)/255]
  }
}

// The terrain is single-valued. Sample its eastern edge from below,
// so the face of the estimated foot seats over it without replacing
// the measured recesses, or making the terrain wall visible in gaps.
function foundation(height,n,e){
  const x=e+1.52,dx=.064
  const bed=Array.from({length:52},(_,i)=>height(x-dx*i,n))
  let k=1
  return z=>{
    while(k<bed.length&&bed[k]<z)k++
    if(k===bed.length)return e-2.
    const t=clamp((z-bed[k-1])/Math.max(.001,bed[k]-bed[k-1]),0,1)
    return x-(k-1+t)*dx
  }
}

export function riverCliff(xyz,weather,indices,height,joints,patch={},divider={},mossChart={},outer={}){
  const read=chartSampler(),face=overhang(),nose=overhang(island),north=overhang(ledge),remaining=random(708917)
  // East corrections on the actual upper-bank triangles. Keep the
  // original chart usable for the first pass of facet_depth.py.
  const facets=corner.facets?new Int8Array(inflateMap(corner.facets).buffer):null
  if(facets&&facets.length!==196*164)throw Error('Upper bank facet table size')
  const profileCut=corner.returnCut?inflateMap(corner.returnCut):null
  if(profileCut&&profileCut.length!==196*164)throw Error('Upper bank cleft chart size')
  const crown=crownSurface(),capRng=random(3742189)
  let tooth
  for(const [part,original] of layout.walls.entries()){
    const farBank=part===3,points=farBank?outlet.wall:original
    const start=xyz.length/3,near=points[0][0],far=points.at(-1)[0]
    const close=part===0,spur=part===2,step=close||part===3
    const rng=close?random(702421):spur?random(91637):farBank?random(99771):remaining
    const rows=close?211:spur?259:farBank?258:91,cap=farBank?48:step?23:spur?114:15,span=rows+cap+4
    // Keep the pattern on the other banks stable when adding sections.
    if(close||spur||part===1){
      const oldColumns=Math.ceil((far-near)/.098)+1
      const previous=spur?34:cap
      for(let skip=oldColumns*(3*(91+previous+4)+previous+3);skip>0;skip--)remaining()
    }
    if(part===1){
      tooth=mossShoulder(xyz,weather,indices,height,joints,mossChart)
      continue
    }
    const cols=Math.ceil((far-near)/(close?.047:spur?.036:farBank?.037:.098))
    if(close)Object.assign(patch,{start,span,cols,i0:17,i1:212,j0:52,j1:215})
    if(spur)Object.assign(divider,{start,span,cols,i0:7,i1:cols-8,j0:55,j1:rows})
    if(farBank)Object.assign(outer,{start,span,cols,i0:6,i1:cols-10,j0:38,j1:rows})
    for(let i=0;i<=cols;i++){
      const a=lerp(near,far,i/cols)
      const edge=Math.min(i,cols-i)
      const wrap=1-smoothstep(edge,0,close?6.51:spur?8.65:3.18)
      const cut=spur?.24*Math.exp(-(((a-3.41)/.48)**2))+.17*Math.exp(-(((a-.55)/.31)**2)):0
      // Beyond the last static ties the divider falls away into the
      // first of the two steps. Narrow the unobserved return as well.
      const slot=spur?smoothstep(a,4.09,5.43):0
      const lip=line(points,a,2)-cut+.038*Math.cos(a*7.46)+.028*Math.sin(3.64*a)
        -1.23*slot
      const origin=line(points,a,1)-1.27*slot,back=line(points,a,3)-1.83*slot
      const floor=farBank?line(points,a,4):0,rim=farBank?line(points,a,5):0
      const toe=spur?foundation(height,a,origin):null
      let turn=origin
      for(let j=0;j<span;j++){
        const draw=spur&&j>rows+37?capRng:rng
        const up=Math.min(j/rows,1)
        const roll=Math.max((j-rows)/cap,0)
        const t=Math.min(roll,1.)
        const flute=spur?.36*Math.exp(-(((a-2.014)/.283)**2)):0
        const h=lerp(9.14,lip,up)-flute*smoothstep(up,.878,1)
        const n=a+(close?.42:spur||farBank?.17:1)*(.043*Math.sin(2.04*h+a+t*6)+.035*(draw()-.5))
        const [dx,support]=farBank?[0,0]:read(n,h)
        const depth=lerp(origin,back,t)
        const k=h+(origin-depth)*.64
        // Only the foot of the northern cliff is inferred. Short cross
        // joints end on the dipping beds below the photographed lichen.
        const blind=farBank?1.-smoothstep(h,14.51,16.83):0
        const dip=blind*(.245*Math.cos(n*2.9+k*.77)+.127*Math.sin(n*1.75-k*1.46))
        const [distance,level]=joints(n*1.23+.077*k+.081*Math.cos(k*1.47)+.61*dip,
          k*.61+n*.19+dip+.34*blind*(k-14.41))
        const [fracture,salt]=joints(n*3.26+.32*k+depth*.45,k*2.53-n*.13+depth*.72)
        const seam=1-smoothstep(distance,.013,.146)
        const crack=1-smoothstep(fracture,.014,.14)
        const chips=.29*(level-.5)+.103*(salt-.5)-.226*seam-.087*crack+.046*(draw()-.5)
        const hollow=1.-smoothstep(h,13.73,15.28)
        const cave=step?.37:spur?.94:.24
        const arch=cave*hollow*(.73+.22*Math.sin(n*2.41))
        const wall=.12*Math.sin(2.51*a+h*.71)+.16*Math.cos(h*2.54+.34*a)
        const joint=chips*(1.-.53*blind)+.09*Math.cos(a*4.29+h*.19)+wall*.39
          +blind*(.081*Math.cos(6.83*a-3.61*h)+.066*Math.sin(a*3.13+h*2.1)+.076*(salt-.5))
        let pitch=1.-.79*support
        let e=origin+dx+joint*pitch*(1.-.56*up**6)-arch
        if(farBank){
          // Return to the inferred edge around the water and grass.
          // The new depth chart supplies the overhang in between.
          e=origin+(floor-origin)*(1.-smoothstep(h,13.81,17.31))
            +(rim-origin)*smoothstep(h-lip,-2.11,.08)
            +joint*(.67-.35*smoothstep(h-lip,-.74,.03))
        }
        e-=wrap*Math.min(1.31,.67*(origin-back))
        let y=h+.043*(draw()-.5)+.029*(level-.5)
        let confidence=0
        if((close||spur||farBank)&&j<=rows){
          const [depth,weight,measured]=(close?face:farBank?north:nose)(n,h)
          confidence=weight*measured
          e=lerp(e,depth+joint*(.26-.226*measured),weight)
          y=lerp(y,h,.93*weight)
          if(spur){
            y=lerp(y,h,.69)
            const apron=toe(h)+.202+joint*.51+.063*Math.cos(7.9*a-1.6*h)
            const edgeSeat=smoothstep(edge,1.,10.)
            const slot=(1.-confidence)*(1.-smoothstep(h,14.86,17.08))
            e+=slot*edgeSeat*Math.max(0,apron-e)
            // Blend to the bank behind the last vertical section.
            e-=.61*(1-edgeSeat)
            // A short jamb projects from beneath the sloping moss beside
            // the outlet. Retain all observed depth on the front face.
            const jamb=smoothstep(a,4.41,5.19)*(1.-smoothstep(a,5.45,5.69))
            e+=(1.-confidence)*jamb*(.52+.22*Math.sin(2.28*h+n))*(1.-smoothstep(h,17.33,18.7))
          }
          pitch*=1.-.81*confidence
        }
        // The small tip emerges between the slab and southern bank.
        // Recess the old wrap where it covered the shallow notch.
        if(close){
          const slot=smoothstep(a,-11.39,-10.42)
          const undercut=smoothstep(a,-11.94,-11.07)*(1-smoothstep(a,-10.89,-10.61))
          e-=(.631*slot+.651*undercut)*smoothstep(y,13.12,17.43)
          // Return the submerged side of the soil chart behind the
          // wet basalt. Only the hidden face between the old wing and
          // the apron is inferred. Keep the surveyed lip and foot.
          const pocket=smoothstep(a,-11.436,-11.197)*(1-smoothstep(a,-10.891,-10.646))
          const heel=smoothstep(y,12.71,15.81)*(1-smoothstep(y,18.42,18.897))
          const fill=1.214-.58*(n+11)+.114*(1-smoothstep(y,14.87,17.17))
          e+=Math.max(0.,fill+.314*joint-e)*heel*pocket*(1-confidence)
        }
        if(j===rows)turn=e
        if(j>rows){
          e=lerp(turn,back,t)+.11*(draw()-.5)*Math.sin(Math.PI*t)
          y+=.052*Math.sin(a*3.48+e*2.)+.39*chips-.19*smoothstep(t,.81,1.)
          if(!step){
            y-=.49*smoothstep(t,.78,1)
            if(spur){
              const west=-2.59+1.1*smoothstep(a,3.15,4.29)+3.4*smoothstep(a,4.19,5.72)
              e=lerp(turn,west,t)
              const cut=.91*smoothstep(a,4.62,5.41)
              y=crown(e,n,turn,h,chips)-cut*smoothstep(t,.07,.44)
            }
          }
        }
        if(close&&a> -11.2&&h>18.87){
          // Keep the blind return out of the slot around the last
          // projecting tooth. Do not move the stereo-controlled face.
          const runnel=Math.exp(-(((n+10.273+.158*e)/.254)**2))
          y-=.211*runnel*smoothstep(h,18.87,19.13)*(1.-confidence)
        }
        if(spur)y=notchBed(e,n,y)
        // Return the west and side seats beneath the sampled surface.
        if(j>rows+cap)y=lerp(y,height(e,n)-.21,(j-rows-cap)/3)
        if(part===0&&a< -16.41){
          const turn=smoothstep(-a+.18*Math.cos(2.64*h),16.51,20.31)
          e-=.64*turn*turn*(1-confidence)
          y=lerp(y,Math.min(y,height(e,n)-.22),turn*(1-confidence))
        }
        if(!i||i===cols||!j)y=Math.min(height(e,n)-.14,y)
        const outward=j<=rows?1:0
        const wet=step?h-11.46:Math.max(0,(h-10.8)*.48)
        const shade=(.74+.26*up-.21*hollow)*(.99-(.52*seam+.26*crack)*pitch*(1.-.67*blind))
        const green=(step?.19:.28)-.1*support+.23*smoothstep(up,.85,1)+.18*(salt-.51)
        const moss=green+(step?.31:.04)*smoothstep(t,.02,.73)
        if(close&&facets&&i>=patch.i0&&i<=patch.i1&&j>=patch.j0&&j<=patch.j1){
          const k=(j-patch.j0)*196+i-patch.i0
          e+=.001*facets[k]
          if(profileCut)e-=profileCut[k]/600
        }
        xyz.push(-e,y,n)
        weather.push(shade,level,moss,wet+32.*outward)
        if(i<cols&&j<span-1){
          const v=start+i*span+j,w=v+span
          indices.push(v,w,v+1,v+1,w,w+1)
        }
      }
    }
  }
  return tooth
}
