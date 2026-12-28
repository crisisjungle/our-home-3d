// Distances are in metres. The coarse field describes the shape of the
// updrafts, not a set of rendered spheres. All cameras sample the same air.
import * as T from 'three'
import {random} from '../outside-art.js'

const nx=192,ny=80,bottom=-460,band=104
function texture(data,w,h,d,wrapY,packed=false){
  const t=new T.Data3DTexture(data,w,h,d)
  t.format=packed?T.RGBAFormat:T.RedFormat
  t.minFilter=t.magFilter=T.LinearFilter
  t.wrapS=t.wrapR=T.RepeatWrapping
  if(wrapY)t.wrapT=T.RepeatWrapping
  t.needsUpdate=true
  return t
}

// Read one channel using WebGL's normalised coordinates, texel centres
// and wrap modes. The external camera can then integrate just the part of
// the cloud between it and the house, without reading pixels back from WebGL.
export function sampler(texture,channel=0){
  const {width:w,height:h,depth:d,data}=texture.image
  const stride=texture.format===T.RedFormat?1:4
  const wrap=texture.wrapT===T.RepeatWrapping
  return (u,v,r)=>{
    const x=u*w-.5,y=v*h-.5,z=r*d-.5
    const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z)
    const tx=x-a,ty=y-b,tz=z-c
    const i=(a%w+w)%w,k=(c%d+d)%d
    const j=wrap?(b%h+h)%h:Math.max(0,Math.min(h-1,b))
    const offset=(i+w*(j+h*k))*stride+channel
    const dx=i===w-1?(1-w)*stride:stride
    const dy=w*stride*(wrap?(j===h-1?1-h:1):(b<0||b>=h-1?0:1))
    const dz=w*h*stride*(k===d-1?1-d:1)
    const p=offset+dy,q=offset+dz,s=p+dz
    const lower=(1-ty)*((1-tx)*data[offset]+tx*data[offset+dx])+ty*((1-tx)*data[p]+tx*data[p+dx])
    const upper=(1-ty)*((1-tx)*data[q]+tx*data[q+dx])+ty*((1-tx)*data[s]+tx*data[s+dx])
    return ((1-tz)*lower+tz*upper)/255
  }
}

// Mirror the near-field density function in sky-shaders.js. This is local
// density in [0,1], before multiplication by extinction and path length.
export function coverageSampler({shape,detail,origin,scale},cliffs,seconds){
  const field=sampler(shape),grain=sampler(detail)
  const stretch=cliffs ? .62 : 1,erosion=cliffs ? .46 : .42
  return (x,y,z)=>{
    const wx=42*Math.sin(.048*seconds.value),wz=25*Math.sin(.041*seconds.value)
    let density=field(origin.x+(x+wx)*scale.x,origin.y+y*scale.y,origin.z+(z+wz)*scale.z)
    if(!cliffs)density*=T.MathUtils.smoothstep(y,-306,-253)
    if(density<=.27)return 0
    if(density>.82)return 1
    const u=(x+wx*1.9)*stretch,v=y*stretch,w=(z+wz*1.9)*stretch
    const drift=.54*grain(u*.00195,v*.00195,w*.00195)+
      .29*grain(w*.00576,u*.00576,v*.00576)+.17*grain(v*.0167,w*.0167,u*.0167)
    return T.MathUtils.smoothstep(density+erosion*(drift-.47),.421,.602)
  }
}

// Periodic cellular noise. Store the distances once, then sample at different
// physical scales instead of finding neighbouring cells inside a ray march.
export function cloudGrain(){
  const rand=random(7744),n=64,count=8
  const data=new Uint8Array(n*n*n)
  const points=Float32Array.from({length:count**3*3},()=>.12+.76*rand())
  const idx=(x,y,z)=>3*((x&7)+8*(y&7)+64*(z&7))
  for(let z=0,k=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,k++){
    const u=x/8,v=y/8,w=z/8
    let r=2
    for(let j=(w|0)-1;j<=(w|0)+1;j++)for(let i=(v|0)-1;i<=(v|0)+1;i++){
      for(let a=(u|0)-1;a<=(u|0)+1;a++){
        const p=idx(a,i,j)
        const dx=u-a-points[p],dy=v-i-points[p+1],dz=w-j-points[p+2]
        r=Math.min(r,dx*dx+dy*dy+dz*dz)
      }
    }
    data[k]=255*Math.max(0,1-Math.sqrt(r))
  }
  return texture(data,n,n,n,true)
}

// Approximate multiple scattering by integrating optical depth toward the
// two key light directions and the zenith. The last grid axis is z. Carry
// transmission slice by slice to avoid shadow-marching per screen pixel.
function illuminate(field,dx,dy){
  const data=new Uint8Array(field.length*4)
  const stride=nx*ny
  const day=new Float32Array(256),warm=new Float32Array(256)
  const dX=dx/dy,dZ=-.45/.65*dX,wY=.17/.97*dy/dx,wZ=.32/.97
  for(let i=0;i<256;i++){
    const n=Math.max(0,Math.min(1,(i-101)/53))
    day[i]=Math.exp(-n*.023/dy)
    warm[i]=Math.exp(-n*.035/dx)
  }
  const row=nx*4
  // The y sweep is also used for the diffuse skylight contribution.
  for(let y=ny-1;y>=0;y--)for(let z=0;z<nx;z++){
    let a=(z*stride+y*nx)*4
    for(let x=0;x<nx;x++,a+=4){
      const b=a+row,c=b+(x===nx-1?4-row:4)
      const s=z?-4*stride:4*stride*(nx-1)
      const entry=field[a/4]
      data[a]=entry
      if(y===ny-1){data[a+1]=data[a+3]=255;continue}
      const trans=(data[b+1]*(1-dX)+data[c+1]*dX)*(1+dZ) -
        dZ*(data[b+s+1]*(1-dX)+data[c+s+1]*dX)
      data[a+1]=Math.round((.959*trans+10.455)*day[entry])
      data[a+3]=Math.round((.903*data[b+3]+24.735)*(.49+.51*day[entry]))
    }
  }
  // The setting sun grazes the field, so sweep in x with a lead-in for
  // continuity where the volume wraps.
  for(let k=nx+38;k>=0;k--){
    const x=k%nx,step=x===nx-1?4-row:4
    for(let z=0;z<nx;z++){
      let a=(z*stride+x)*4
      const t=z===nx-1?4*stride*(1-nx):4*stride
      for(let y=0;y<ny;y++,a+=row){
        const b=a+step+2
        const trans=y===ny-1||k===nx+38?255:
          (data[b]*(1-wY)+data[b+row]*wY)*(1-wZ) +
          (data[b+t]*(1-wY)+data[b+row+t]*wY)*wZ
        data[a+2]=Math.round((.941*trans+15.045)*warm[data[a]])
      }
    }
  }
  return data
}

export function weather(cliffs){
  const rand=random(381720),span=cliffs?8450:6240,rise=cliffs?2140:1280
  const dx=nx/span,dy=ny/rise
  const field=new Uint8Array(nx*ny*nx)
  // A smoothed union of ellipsoids. Rasterise their narrow bands into a
  // wrapping texture so distant banks don't pop when crossing a tile edge.
  function puff(x,y,z,a,b,c){
    const s=Math.min(a,b,c),margin=1+Math.min(1.45,band/s)
    const cx=x*dx+nx/2,cy=(y-bottom)*dy,cz=z*dx+nx/2
    const w=a*dx,h=b*dy,d=c*dx
    const x0=Math.floor(cx-w*margin),x1=Math.ceil(cx+w*margin)
    const z0=Math.floor(cz-d*margin),z1=Math.ceil(cz+d*margin)
    const y0=Math.max(1,Math.floor(cy-h*margin)),y1=Math.min(ny-2,Math.ceil(cy+h*margin))
    for(let k=z0;k<=z1;k++){
      const zz=((k-cz)/d)**2
      for(let j=y0;j<=y1;j++){
        const yz=zz+((j-cy)/h)**2
        if(yz>margin*margin)continue
        const offset=nx*(j+ny*((k+nx)%nx))
        for(let i=x0;i<=x1;i++){
          const r=Math.sqrt(yz+((i-cx)/w)**2)
          if(r>margin)continue
          const v=127.5+s*(1-r)*127.5/band
          const p=offset+(i+nx)%nx
          const old=field[p],f=Math.max(0,34-Math.abs(old-v))
          field[p]=Math.min(255,Math.max(old,v)+f*f/136)
        }
      }
    }
  }
  function cumulus(x,y,z,width,peak,depth=width*.72){
    puff(x,y,z,width,width*.26,depth)
    const side=(rand()-.5)*.49
    for(let i=0;i<10;i++){
      const px=(i%5-2)*.38+(rand()-.5)*.19,pz=(i<5?1:-1)*rand()*.57
      const size=width*(.22+.24*rand())
      const tip=peak*(.62+.48*rand())*Math.max(.14,1-Math.abs(px-side)*.91)
      const a=x+width*px,b=z+depth*pz,c=y+tip*.42
      puff(a,c,b,size,tip*.59+size*.21,size*.88)
      for(let k=0;k<3;k++){
        const angle=rand()*Math.PI*2
        const r=size*(.33+rand()*.47)
        puff(a+.69*size*Math.cos(angle),c+tip*rand()*.62,b+.65*size*Math.sin(angle),r,r*(.73+rand()*.38),r)
      }
    }
  }
  const plane=cliffs?-370:-181
  for(let i=0;i<880;i++){
    const x=(rand()-.5)*span,z=(rand()-.5)*span,w=65+rand()*170
    const lift=(rand()-.5)*46,h=38+rand()*63
    if(cliffs)puff(x,plane+lift,z,w*1.26,h,w)
    else{
      const ridge=.46*Math.sin(x*.0035)+.32*Math.cos(z*.0053)+.24*Math.cos(x*.0051-z*.0087)
      if(i>440||ridge<-.38)continue
      puff(x,plane+lift+52*ridge+17,z,w*1.06,h*.78,w)
    }
  }
  for(let i=0;i<140;i++){
    const x=(rand()-.5)*span,z=(rand()-.5)*span,w=115+rand()*250
    if(cliffs?Math.hypot(x,z)<2950:Math.hypot(x,z)<1420)continue
    const tall=rand()>.64
    cumulus(x,plane+rand()*112,z,w,tall?110+rand()*420:35+rand()*130)
  }
  if(cliffs){
    cumulus(1110,-217,-2490,730,600)
    cumulus(-1700,-277,-2470,690,860)
    cumulus(-2750,-316,1650,690,870)
    cumulus(2700,-228,1320,725,745)
    cumulus(970,-269,3710,770,700)
    cumulus(-720,202,3340,810,1230)
    cumulus(-2110,104,2870,570,996)
    cumulus(1200,202,3240,675,1000)
    cumulus(-570,685,2750,495,363)
    cumulus(-1150,781,3015,340,325)
    cumulus(-1950,739,2830,612,463)
    cumulus(915,711,2905,564,433)
    cumulus(2465,428,2080,407,736)
  }else{
    // Staggered openings at the two ends of the first flight corridor.
    cumulus(-772,-104,646,364,528)
    cumulus(725,-91,525,297,418)
    cumulus(1160,-58,1120,411,549)
    cumulus(257,-107,1510,283,125)
    cumulus(-364,-125,1202,219,182)
    cumulus(-198,-151,390,145,90)
    cumulus(326,-139,395,136,93)
    cumulus(-407,-82,98,177,156)
    cumulus(556,-80,-55,214,144)
    cumulus(740,-52,-987,400,493)
    cumulus(-349,-81,-1260,500,637)
    cumulus(-1125,-97,-527,456,304)
    cumulus(-176,-132,-373,146,123)
    cumulus(348,-95,-496,192,150)

    // Wind shear opens a skylight through the first cloud street. A house
    // flying below it can see the same blue opening and shafts of sunlight.
    for(let k=0;k<nx;k++)for(let i=0;i<nx;i++){
      const x=(i-nx/2)/dx,z=(k-nx/2)/dx
      const a=(x-124+62*Math.sin(z*.015))/153
      const b=(z-119+27*Math.cos(x*.019))/138
      const r=Math.hypot(a,b)
      if(r>1.7)continue
      for(let j=0;j<ny;j++){
        const y=bottom+j/dy
        const edge=r-1-((y+145)/217)**2
        const index=i+nx*(j+ny*k)
        field[index]=Math.min(field[index],Math.max(0,127.5+edge*237.))
      }
    }
  }
  return {shape:texture(illuminate(field,dx,dy),nx,ny,nx,false,true),detail:cloudGrain(),
    origin:new T.Vector3(.5+.5/nx,-bottom/rise+.5/ny,.5+.5/nx),
    scale:new T.Vector3(1/span,1/rise,1/span)}
}
