import packet from './eastern-cover.json'
import {inflateMap} from './decode.js'

// Prepared on the same metric grid as the stereo evidence. The two
// previous channels remain intact, even on mixed and stitched blocks.
function filmBytes(){
  const {nx,ny,data}=packet
  const bytes=inflateMap(data)
  if(bytes.length!==nx*ny*2)throw Error('Invalid eastern film')
  return new Int8Array(bytes.buffer,bytes.byteOffset,bytes.length)
}

export function eastSurvey(){
  const {e,n,nx,ny}=packet
  const a=filmBytes()
  return (p,west,south,right,top,base)=>{
    if(west>=e+nx||south>=n||right<e||top<=n-ny)return base
    let out
    for(let i=0,j=0;i<p.length;i+=3,j+=4){
      if(p[i+1]<68||p[i+1]>269)continue
      const u=-p[i]-e,v=n-p[i+2]
      if(u<0||u>=nx-1||v<0||v>=ny-1)continue
      const x=Math.floor(u),y=Math.floor(v),dx=u-x,dy=v-y
      for(let c=0;c<2;c++){
        const k=2*(y*nx+x)+c,m=k+2*nx
        const t=(1-dx)*a[k]+dx*a[k+2],b=(1-dx)*a[m]+dx*a[m+2]
        const q=Math.round(4*((1-dy)*t+dy*b))
        if(!q)continue
        if(!out){
          out=new Int8Array(p.length/3*4)
          if(base)for(let b=0,o=0;b<base.length;b+=2,o+=4){
            out[o]=base[b];out[o+1]=base[b+1]
          }
        }
        out[j+2+c]=q
      }
    }
    return out??base
  }
}

// The dark contacts have to be present in two station groups. Their
// measured centres seed angular fragments, not a second collision layer.
// The individual sizes and buried faces are inferred at sub-image scales.
export function eastChips(height,rnd,centres,shape,deposit){
  const {e,n,nx,ny}=packet,a=filmBytes()
  for(let k=0;k<nx*ny;k++){
    const code=-a[k*2+1]
    if(code<15)continue
    const cover=(code-7)/23
    if(rnd()>.227+.527*cover)continue
    const x=e+k%nx+.687*(rnd()-.5),y=n-Math.floor(k/nx)+.694*(rnd()-.5)
    const dx=height(x-.5,y)-height(x+.5,y),dz=height(x,y+.5)-height(x,y-.5)
    const gradient=Math.hypot(dx,dz)
    if(gradient<.34||gradient>2.38)continue
    const breakage=.211+.184*cover+.154*rnd()
    const chips=1+Math.floor(3.49*rnd())
    for(let i=0;i<chips;i++){
      const length=i===0?0:.146+2.29*rnd()**1.63,width=(rnd()-.5)*(i===0?.68:1.97)
      const u=x+(dx*length-dz*width)/gradient,v=y-(dz*length+dx*width)/gradient
      const r=i===0?breakage:breakage*(.193+.524*rnd()**1.45)
      if(r<.078)continue
      const ax=(height(u-r,v)-height(u+r,v))/(2*r)
      const az=(height(u,v+r)-height(u,v-r))/(2*r)
      const slope=Math.hypot(ax,az)
      if(slope>2.44)continue
      const angle=Math.atan2(-ax,az)+(rnd()-.5)*(i?.643:.352)
      const lean=(i?.937:.777)/Math.max(1.,.677*slope)
      const depth=(.62+.42*rnd())/Math.sqrt(1.+slope*slope)
      const rise=i?.68+.342*rnd():.983+.424*rnd()
      const tone=i?.231+.221*rnd():.234+.166*rnd()
      centres.push(-u,height(u,v)-r*(.073+.089*rnd()),v,r)
      shape.push(Math.cos(angle),Math.sin(angle),depth,rise)
      deposit.push(ax*lean,az*lean,tone)
    }
  }
}
