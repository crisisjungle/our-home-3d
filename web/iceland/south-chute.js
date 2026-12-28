// Lowered notches between shelves on the south half of the upper fall.
// ENU measurements, in metres. Profiles denote the exposed brink. The
// wet channel hidden beneath the foam is estimated. See chute_profile.py.
import {MathUtils} from 'three'
import {inflateMap} from './decode.js'
import layout from './chute-caps.json'

const {lerp,smoothstep:s,clamp}=MathUtils
const bell=(x,r)=>Math.exp(-((x/r)**2))

// Actual north, east, water height at low flow. Keep the small fall
// between the two dark steps, behind the mossy projections on both sides.
const sill=[
  [-11.19,1.26,19.18],[-10.77,1.618,19.083],[-10.52,1.728,19.052],[-10.19,1.837,19.08],
  [-9.91,1.996,19.051],[-9.52,2.337,19.096],[-9.19,2.73,19.108],[-8.5,2.84,19.151],
  [-7.84,2.33,19.21],[-7.56,2.14,19.188],[-7.19,1.78,19.204],[-6.84,1.53,19.18],
  [-6.27,1.191,19.168],[-6.08,1.073,19.175],[-5.86,1.06,19.21],[-5.67,.867,19.287],
  [-5.46,.664,19.371],[-5.13,.471,19.421],[-4.93,.349,19.457],[-4.67,.244,19.597],
  [-4.3,.233,19.667],[-4.04,.322,19.653],[-3.72,.447,19.666],[-3.51,.61,19.715],
  [-3.32,.798,19.58],[-2.96,1.07,19.417],[-2.61,1.34,19.291],[-2.16,1.52,19.329]
]
function line(n,i){
  let k=1
  while(k<sill.length-1&&sill[k][0]<n)k++
  const a=sill[k-1],b=sill[k]
  return lerp(a[i],b[i],clamp((n-a[0])/(b[0]-a[0]),0,1))
}
export const shiftSouth=n=>n-.673*s(-n,9.38,10.206)
export const southWeight=n=>s(-n,2.71,3.359)
// Northern stations of both sides of the shallow channels exposed in
// the late summer photograph. The second and third are one small fork.
export const summerSlots=[
  [-10.666,-10.427,1.28,.15,.58],
  [-9.953,-9.857,1.57,.26,.24],
  [-9.768,-9.658,1.59,.31,.31],
  [-7.361,-7.164,2.37,-.16,.51],
  [-6.395,-5.868,2.22,-.15,.65],
  [-5.54,-4.793,2.76,-.31,.99]
]

// The outermost thread tightens at the notch. Half a metre lower
// water strikes the irregular edge and separates again. Horizontal
// offsets relative to the ballistic envelope come from the summer
// photo and the clearance to the recovered face (see thread_fit.py).
// Preserve the launch, height, contact point and time of each parcel.
export function summerThread(n,t){
  if(n> -10.3){
    // The paired veins fall more vertically. A low rock deflects them
    // back out below the exposed crease, still above the plunge pool.
    const turn=s(t,.195,.444)*(1-s(t,.478,.714))
    return [-.047*turn,-.105*turn]
  }
  const convergence=.51*s(t,0,.14)*(1-s(t,.16,.27))
  const spread=.63*s(t,.166,.253)*(1-s(t,.406,.576))
  const lateral=(spread-convergence)*(n+10.546)
  const lean=s(t,.017,.097)*(1-s(t,.419,.591))
  const arc=s(t,.151,.345)*(1-s(t,.327,.541))
  // The outside threads turn across a lip at 17.87 m.
  const rim=(1-s(n,-10.656,-10.535))*bell(t-.36,.078)
  const side=(1-s(n,-10.609,-10.457))*bell(t-.245,.091)*s(t,.016,.116)
  return [.59*lateral-.046*lean-.085*arc+.134*rim-.038*side,lateral-.071*lean-.111*arc+.08*rim-.028*side]
}
// Expose small rounded basalt ribs *between* the jets. At the point of
// release even a thin stream has two faces. Allow for its thickness
// here, then return the rock under the sheet where it begins to curl.
function lowGroove(n){
  let open=0,depth=0
  const twin=n< -9.39&&n> -10.33
  for(const [a,b,,,power] of summerSlots){
    const edge=Math.min(n-a,b-n)
    const slit=s(edge,twin?-.081:-.147,twin?.003:-.003)
    open+=slit*(1-open)
    depth=Math.max(depth,(.033+.068*power)*s(edge,-.027,Math.min(.097,(b-a)*.41)))
  }
  return [open,depth]
}
export function chuteRim(n,prior){
  const edge=line(n,1)+.021*Math.cos(10.23*n)+.014*Math.cos(21.*n)
  return lerp(prior,edge,southWeight(n))
}
export function chuteHead(n,stage,prior){
  const h=line(n,2)+.017*Math.sin(8.7*n)
  const high=stage===0?0:(stage===2?.584:.225)*(1-.52*s(n,-5.51,-4.29))
  return lerp(prior,h+high,southWeight(n))
}

// Water upstream of the sill runs down a shallow stair and turns south
// behind the boulder before emerging on either side. The surface and
// falling lanes use one velocity clock and have the same release height.
export function chuteFlow(n,e,stage,head,left){
  const back=s(-n,3.69,6.47)
  const shelf=lerp(19.641,19.39,back)+(stage===2?.479:stage===1?.172:0)
  const cross=s(-e,.31,1.684)
  const high=lerp(shelf,19.936-.592*back+(stage===2?.33:stage===1?.106:0),cross)
  const front=lerp(head,high,s(left,0,2.89))
  const gate=s(left,.024,.62)
  // A shallow forebay feeds the main tongue from behind the two
  // emergent stones. Preserve its head up to the short hydraulic step.
  const pool=(stage===0?.052:stage===1?.022:0)*bell(n+5.34,1.04)*bell(e+.98,1.29)
  return front+(.015*Math.cos(14.3*e+1.8*n)+pool)*gate
}

// Restore the small bed between the apron and the ends of the new
// facets. Cut only the covered areas of the old 0.5 m lattice. Scatter
// decisions elsewhere must be independent of the refined floor.
export function gradeChute(tile,lattice){
  const {step,nx:w,heights:a}=tile
  const west=-3,north=-2,nx=1+6/step,ny=1+10/step
  const prior=new Float32Array(nx*ny)
  for(let j=0;j<ny;j++){
    const n=north-j*step,start=(west-tile.e+(tile.n-n)*w)/step
    prior.set(a.subarray(start,start+nx),j*nx)
    for(let i=1;i<nx-1;i++){
      const e=west+i*step
      const shoulder=bell(n+10.536,.479)*s(e,-1.1,.72)
      const cut=s(n,-6.45,-4.88)*(1-s(n,-3.61,-2.6))
      const bank=1-s(e,1.71,2.86)
      const lip=chuteRim(n,1.)
      const height=18.984-8.67*s(e,lip-.76,lip+.477)
      const amount=Math.max(.97*shoulder,cut*s(e,-1.12,.08))*bank
      const k=start+i
      a[k]=lerp(a[k],Math.min(a[k],height),amount)
    }
  }
  const old=lattice(west,north,nx,ny,step,prior)
  return (e,n)=>old.contains(e,n)?old.sample(e,n):undefined
}

// Sample the first bank encountered on a horizontal ray from the pool.
// At low water the face is visible all the way down to the plunge basin.
// Let the foot wrap the DEM facets to avoid a scalloped material boundary.
function bankSection(soil,n,rim){
  const e=rim+1.91,dx=.045
  const bed=Array.from({length:83},(_,i)=>soil(e-i*dx,n))
  return h=>{
    let j=1
    while(j<bed.length&&bed[j]<h)j++
    if(j===bed.length)return rim-2.
    return e-dx*(j-1+clamp((h-bed[j-1])/Math.max(.001,bed[j]-bed[j-1]),0,1))
  }
}

export function chuteApron(patch,soil,joints){
  const foot=new Map()
  // The two slim slots are barely 9 cm apart. Keep the existing grid
  // elsewhere, but resolve the flanks and the crest of their divider.
  function knots(count,lo,hi,div){
    const list=[0]
    for(let i=0;i<count;i++){
      const pieces=i>=lo&&i<hi?div:1
      for(let k=1;k<=pieces;k++)list.push((i+k/pieces)/count)
    }
    return list
  }
  const rows=knots(116,40,54,2),cols=knots(257,36,55,4)
  const nx=rows.length-1,nz=cols.length-1
  patch(nx,nz,(i,j)=>{
    const u=rows[Math.round(i*nx)],v=cols[Math.round(j*nz)]
    const n=lerp(-11.27,-2.73,v),rim=chuteRim(n,1.12)
    if(!foot.has(v))foot.set(v,bankSection(soil,n,rim))
    const start=line(n,2)
    const t=clamp(u/.39,0,1),bend=s(u,.39,.46),down=clamp((u-.425)/.553,0,1)
    const end=s(u,.979,1)
    const edge=s(Math.min(n+11.27,-2.73-n),0,.51)
    const slot=.138*bell(n+7.24,.176)+.16*bell(n+6.21,.263)+.158*bell(n+4.46,.472)
    const behind=.072+slot*.28+.52*bell(n+8.654,.761)+.12*s(n,-4.14,-3.32)
    const x=rim-behind-(1-t)*3.39-.061*bend
    const z=lerp(start-.118,10.02,down)+.28*(1-t)
    const [gap,tone]=joints(x*2.43+.91*n+z*1.26,3.09*n+.42*x+.39*z)
    const [fine,f]=joints(x*7.82+n+.47*z,6.8*n+.8*x+z*2.91)
    const slit=1-s(gap,.011,.17)
    const chip=.079*(tone-.49)+.039*(f-.5)-.066*slit-.027*(1-s(fine,.012,.095))
    const base=.084*Math.sin(n*11.+.43*z)+.053*Math.cos(n*4.7+z*3.7)
    const cleft=.127*bell(n+6.431,.154)+.048*bell(n+9.887,.111)
    const axis=x+bend*((chip+base)*.83-.117-.067*down-cleft)-.87*(1-edge)
    const crust=.079+.039*Math.sin(9.81*n)+.043*Math.cos(3.36*n+4.77*axis)
    const crest=chip+.027*Math.sin(4.31*n+3.01*axis)-.59*slot+crust
    // The small rib replaces the old filler on this section. Keep
    // the blind bed beneath its wet western edge below the surface.
    const cove=s(n,-9.93,-9.38)*(1-s(n,-7.86,-7.443))
    // Recess the hidden channel behind each photographed lip. A crown
    // extending through the summer surface had cut the lateral supply.
    const cut=.193*bell(n+5.83+.19*axis,.394)*bell(axis-.242,.815)
       +.164*bell(n+9.923+.22*axis,.192)*bell(axis-.31,.425)
       +.115*bell(n+10.21+.237*axis,.239)*bell(axis-.681,.911)
       +.105*bell(n+9.967,.133)*bell(axis-1.32,.62)
    const h=z+crest-.079*bend-.047*s(down,0,.04)-(.39*cove+cut)*(1-bend)
    const shoulder=foot.get(v)(h)+.21+chip+.54*base-.21*(1-edge)
    const stratum=.049*Math.cos(5.2*n-.91*h)-.057*slit+.09*Math.sin(n*4.13+.37*h)
    const low=s(down,.084,.213)
    const root=Math.max(axis,shoulder+stratum*.57)
    let e=lerp(axis,root,low)-end*1.95
    const contact=soil(e,n)-.19
    const blend=s(t,.0,.16)*(1-end)*edge
    let y=lerp(Math.min(contact,h-.034),h,blend)
    const seat=s(n,-11.24,-10.81)*(1-s(n,-4.647,-4.263))*
      (1-s(n,-9.652,-9.365)+s(n,-7.736,-7.456))
    const twin=s(n,-10.18,-10.035)*(1-s(n,-9.724,-9.466))
    const amount=seat*s(u,.334-.033*twin,.388-.029*twin)*(1-s(u,.47,.556))
    let green=0
    if(amount>0){
      const [open,depth]=lowGroove(n)
      const foot=s(u,.39,.457)
      const front=chuteHead(n,0,start)-.037-depth+(.13-.033*twin)*(1-open)
      // Both grooves share a flooded sill. A narrow rib only emerges
      // in the last 35 cm, with a low saddle between the incisions.
      const blade=bell(n+9.813-.012*(1-t),.050)
      const joint=(.044*slit+.017*(1-s(fine,.01,.071)))*(1-.92*blade)
      const saw=.013*Math.cos(n*14.68+12.*x)
      const rimlet=s(n,-10.22,-9.98)*(1.-s(n,-9.934,-9.914))
        +s(n,-9.689,-9.631)*(1.-s(n,-9.537,-9.442))
      const bar=s(t,.893,.982)*(1-s(u,.39,.429))
      const shoulder=bell(n+9.589,.087)+bell(n+10.08,.114)
      const ridge=bar*(shoulder*.025+rimlet*(.009+saw)+(.061-saw)*blade)
      const z=front+ridge+(.049*(tone-.52)+.073*(f-.5)-joint)*(1.-.81*open)
      const lip=rim-.017-.63*joint+.016*(tone-.42)-.039*blade
      const column=lip-.12*foot*foot-.34*s(u,.443,.55)-3.39*(1-t)
      e=lerp(e,column,amount)
      y=lerp(y,z-.47*foot-2.1*s(u,.435,.557)+.217*(1-t),amount)
      green=amount*(1.-open)*(.24+.27*bell(n+10.94,.52)+.34*twin)
    }
    return [e,n,y,192-.16-.35*down,.153+.13*tone+.23*(1-bend)+green]
  })
}

const bytes=s=>inflateMap(s)
// Each stone is closed, with a shared vertex at each pole. The colour
// confidence is defined only on measured portions of the triangulation.
export function shelfStones(xyz,weather,indices,ground){
  const start=xyz.length/3
  for(const {name,c,cols,rows,xyz:packed,moss,support} of layout.stones){
    const inlet=name==='inlet'
    const projecting=name==='tuft'||name==='rimstone'
    const code=projecting?256:inlet?224:160
    const first=xyz.length/3
    const q=new Int16Array(bytes(packed).buffer),mask=bytes(support)
    const total=2+cols*(rows-1)
    if(q.length!==3*total||mask.length!==total)throw Error('Invalid shelf geometry')
    for(let i=0;i<total;i++){
      const e=c[0]+q[i*3]*.001,n=c[1]+q[3*i+1]*.001,h=c[2]+q[3*i+2]*.001
      const down=Math.max(0,-q[i*3+2]*.001)
      const plant=s(Math.floor((i-1)/cols),rows-5,rows-1)
      // Projecting tufts grow on the new vertical sill, well above
      // the terrain underneath. Seat their roots in the wall itself.
      const y=projecting?h:lerp(h,Math.min(h,ground(e,n)-.17),plant)
      const wet=1-s(y,19.11,20.192)
      const tint=.21*Math.cos(e*7.19+n*4.81+y*4.12)+.14*Math.sin(3.6*e+n*9.34)
      const weight=mask[i]/255.
      xyz.push(-e,y,n)
      weather.push(.93-.151*down,weight,.13+.65*moss+tint-.15*down,code+.75-1.06*wet)
    }
    for(let i=0;i<cols;i++){
      const next=(i+1)%cols,tip=first+total-1
      indices.push(first,first+1+i,first+1+next)
      for(let j=0;j<rows-2;j++){
        const a=first+1+cols*j+i,b=a+cols,c=first+1+cols*j+next,d=c+cols
        indices.push(a,b,c,c,b,d)
      }
      indices.push(tip-cols+i,tip,tip-cols+next)
    }
  }
  const stop=xyz.length/3
  return {start,stop}
}
export function shelfUV(xyz,{start,stop},coords){
  const {projection:[p,q,r],origin:[x,y],size:[w,h]}=layout
  for(let i=start;i<stop;i++){
    const e=-xyz[3*i],n=xyz[3*i+2],z=xyz[3*i+1]
    const dot=a=>a[0]*e+a[1]*n+a[2]*z+a[3]
    const t=(2/3)/dot(r)
    coords[2*i]=Math.round(65535*clamp((dot(p)*t-x)/w,.001,.33))
    coords[2*i+1]=Math.round(65535*clamp(1-(dot(q)*t-y)/h,.017,.986))
  }
}
