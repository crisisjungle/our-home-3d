// These channels are registered ground-based measurements, never camera billboards.
// East and north refer to metres from the falls, elevation remains the DEM.
import packet from './lower-cover.json'
import {inflateMap} from './decode.js'

export function lowerSamples(){
  const {east,north,width:w,height:h,scale,data}=packet
  const bytes=inflateMap(data)
  if(bytes.length!==w*h*2||scale[0]!==179||scale[1]!==284)throw Error('Invalid eastern cover')
  const field=new Int8Array(bytes.buffer,bytes.byteOffset,bytes.length)
  return function sample(positions,west,south,right,top){
    if(right<east||west>=east+w||top<north||south>=north+h)return
    let out
    // Sample the actual stitched positions. Shared vertices on different
    // meshes and both sides of coarse/fine joins get identical residuals.
    for(let i=0;i<positions.length;i+=3){
      if(positions[i+1]<23||positions[i+1]>229)continue
      const u=-positions[i]-east,v=positions[i+2]-north
      if(u<0||u>=w-1||v<0||v>=h-1)continue
      const x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y
      for(let c=0;c<2;c++){
        const k=2*(y*w+x)+c,j=k+2*w
        const s=(1-a)*field[k]+a*field[k+2],t=(1-a)*field[j]+a*field[j+2]
        const q=Math.round((1-b)*s+b*t)
        if(q===0)continue
        if(!out)out=new Int8Array(positions.length/3*2)
        out[i/3*2+c]=q
      }
    }
    return out
  }
}


// Two oblique baselines agree on these short exposed rock strips. Only
// their positions and interrupted widths are measured. Fracture shapes and
// the small talus below them are inferred, as elsewhere in the rock field.
export function lowerChips(height,rnd,centres,shape,deposit){
  const cells=inflateMap(packet.contacts)
  if(cells.length%3)throw Error('Invalid low rock contacts')
  for(let i=0;i<cells.length;i+=3){
    const e=420+cells[i]+.836*(rnd()-.5),n=1050+cells[i+1]+.829*(rnd()-.5)
    const cover=cells[i+2]/255
    if(rnd()>cover*1.354)continue
    const dx=(height(e-.43,n)-height(e+.43,n))/.86
    const dz=(height(e,n+.43)-height(e,n-.43))/.86
    const incline=Math.hypot(dx,dz)
    if(incline<.19||incline>1.47)continue
    const direction=Math.atan2(dz,dx)
    const radius=(.27+.238*rnd()+.237*cover)*(.56+.44*cover)
    const amount=5+Math.floor(13*rnd())
    for(let j=0;j<amount;j++){
      const main=j<3
      const spill=main?(rnd()-.5)*.737:.17+3.08*rnd()**1.32
      const across=(rnd()-.5)*(main?1.19:2.63)
      const x=e+(dx*spill-dz*across)/incline,z=n-(dz*spill+dx*across)/incline
      const r=radius*(j===0?1:j<3?.37+.372*rnd():.078+.317*rnd()**1.82)
      if(r<.073)continue
      const floor=height(x,z)
      const ax=(height(x-r,z)-height(x+r,z))/(2*r)
      const az=(height(x,z+r)-height(x,z-r))/(2*r)
      const angle=direction+(rnd()-.5)*(main?.912:3.21)
      const depth=main?.67+1.024*rnd():.49+.57*rnd()
      // The smallest chips sit across several steep triangles. Keep
      // enough thickness to expose their tops and bury both corners
      // when the view-dependent scale contracts around the anchor.
      const rise=main?.871+.362*rnd():Math.max(.66,.41+.64*rnd())
      const burial=r*(.068+.151*rnd())
      const tone=main?.139+.213*rnd():.17+.287*rnd()
      // Shorten the tilt of isolated blocks, and keep their centres inside
      // their own ground triangle as the subpixel size filter contracts.
      const lean=(main?.721:.826)/Math.max(1.,Math.hypot(ax,az))
      centres.push(-x,floor-burial,z,r)
      shape.push(Math.cos(angle),Math.sin(angle),depth,rise)
      deposit.push(ax*lean,az*lean,tone)
    }
  }
}
