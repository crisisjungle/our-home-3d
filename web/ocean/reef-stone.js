import {point,tint,turn} from './reef-geometry.js'

const {sin,cos,max,min}=Math

// A small, local contact-shadow field. The continuous shelf and the isolated
// preview use the same footprints. Cost per ground sample stays constant,
// even under a bank of hundreds of boulders.
export function footprints(){
  const scale=12,mid=156,stride=2*mid+1
  const mask=new Float32Array(stride*stride).fill(1)
  function add(x,z,w,d,shade=.68){
    const x0=mid+x*scale,z0=mid+z*scale
    const rx=max(1.1,w*1.54*scale),rz=max(1.1,d*1.54*scale)
    const j0=max(0,Math.floor(z0-rz)),j1=min(stride-1,Math.ceil(z0+rz))
    const i0=max(0,Math.floor(x0-rx)),i1=min(stride-1,Math.ceil(x0+rx))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const a=(i-x0)/rx,b=(j-z0)/rz,f=max(0,1-a*a-b*b)
      const k=j*stride+i
      mask[k]=min(mask[k],1-shade*f*f*(3-2*f))
    }
  }
  function sample(x,z){
    const u=x*scale+mid,v=z*scale+mid
    if(u<=0||u>=stride-1||v<=0||v>=stride-1)return 1
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*stride+i
    return (1-b)*((1-a)*mask[k]+a*mask[k+1])+b*((1-a)*mask[k+stride]+a*mask[k+stride+1])
  }
  return {add,sample}
}

// A limestone shoulder has a broad crown for a living colony, an undercut
// band and a submerged base. Transport the same erosion field around every
// ring, fading its high frequencies on small stones to preserve the outline.
// The first and last vertices are true poles, shared by all meridians.
export function outcrop(mesh,x,y,z,w,h,d,c,seed,lod=0,rocky=false,bed=null,attached=null){
  const start=mesh.count
  const n=lod===2?49:lod===1?31:lod===-2?18:lod<0?15:23
  const rings=lod===2?18:lod===1?12:lod===-2?6:lod<0?5:8
  const rough=lod===2?1:lod===1?.72:lod<0?.09:.32
  const P=point(),pale=tint(rocky?0xc6b9a8:0xe0bc94),tone=c.clone()
  const roll=sin(seed)*.068,lean=cos(1.37*seed)*.086
  const phase=seed*.68,flute=rocky?.62:1
  const grit=sin(seed+2.4)*.18+.74
  const top=y+.964*h
  const crust=rocky?-1:0
  mesh.vertex(P.set(x,top,z),c,1.06,0,0,crust)
  for(let j=1;j<=rings;j++){
    // Most samples lie on the exposed crown and shoulder. The last ring
    // sinks into the ground following the local cross-slope.
    const t=(j-1)/(rings-1),theta=2.13*(.73/rings+(1-.73/rings)*t)
    const radius=sin(theta),height=cos(theta)
    for(let i=0;i<n;i++){
      const a=turn*i/n+phase
      const X=radius*cos(a),Z=radius*sin(a)
      const lobes=.114*sin(2.8*X+1.9*Z+seed)*cos(3.7*Z+height+phase)
        +.061*sin(4.5*Z-3.3*X+phase+.8*height)
      const wave=sin(2.5*X+2.6*Z+seed)
      const ledge=sin(8.1*height+phase+wave)
      const pocket=sin(5.4*X+4.8*height+seed)*cos(4.3*Z+3.8*height-phase)
      const seam=cos(8.1*Z+3*X+phase)*sin(8.6*X+height*2.2+seed)
      const pit=max(0,pocket*.71+seam*.49-.56)
      const erosion=rough*(.089*pocket+.031*seam+.09*flute*ledge-.52*pit*pit)
      const bulge=lobes+erosion
      const R=(1+bulge)*(.953+.035*height+.068*sin(phase+1.75*height))
      const px=x+w*(R*X+lean*radius*radius)
      const pz=z+d*(R*Z+roll*radius*radius)
      const shoulder=radius*radius
      let Y=.964-(1-height)*(.775-.158*max(0,height))
      Y+=shoulder*(.7*lobes+.59*erosion+.055*sin(3.3*X+1.7*Z+phase))
      let py=y+h*Y
      if(j===rings&&bed)py=min(py,bed(px,pz)-min(.14,h*.25))
      const weather=max(0,pocket*.58+ledge*.18+seam*.24)
      tone.copy(c).lerp(pale,rough*.18*weather*weather)
      const value=(.56+.42*max(0,height)+.065*grit)*(1+.81*bulge+rough*(.08*ledge-.84*pit))
      mesh.vertex(P.set(px,py,pz),tone,value,0,0,crust)
    }
    if(j===1)mesh.start(n)
    else mesh.join(n)
  }
  mesh.cap(n,P.set(x,y-h*.72,z),c,.37,0,0,crust)
  if(attached)encrust(mesh,attached,start,n,rings,x,z,min(w,d,h*1.56),seed,lod,rocky)
  return point(x,y+.931*h,z)
}

// Small encrusting sponges share the actual flank vertices of a rock.
// The outline rolls from a wide skirt into an irregular pale lip and
// back down a dark excurrent opening. The base is buried in the host.
function encrust(s,patch,start,n,rings,x,z,radius,seed,lod,cool){
  const count=lod===2?13:lod?6:3
  const sides=lod===2?11:8
  const v=s.positions,P=point(),axis=point(),U=point(),V=point()
  const pigment=cool?[0xba7248,0x86503e,0xa9845d,0xb38d6c]:
    [0xd66237,0xea9752,0x9b4864,0xb34e45,0xb49b54,0x7e9294,0xc78491]
  const stone=tint(0x64312e),cream=tint(0xffe8be)
  const spin=Math.atan2(-z,-x)
  const pos=(i,j)=>point().fromArray(v,3*(start+1+(j-1)*n+(i+n)%n))
  for(let j=0;j<count;j++){
    const a=spin+j*2.39996+.51*sin(seed+j)
    const i=Math.round((a-seed*.68)*n/turn)%n
    const row=Math.round(rings*(.505+.178*sin(2.83*j+seed)))
    const p=pos(i,row)
    U.subVectors(pos(i+1,row),pos(i-1,row)).normalize()
    V.subVectors(pos(i,row+1),pos(i,row-1))
    axis.crossVectors(U,V).normalize()
    if(axis.y<-.24||axis.lengthSq()<.98)continue
    V.crossVectors(axis,U).normalize()
    const c=tint(pigment[Math.floor((.498+.496*cos(seed+j*7.89))*pigment.length)])
    const lip=c.clone().lerp(cream,.34)
    const dark=c.clone().lerp(stone,.7).multiplyScalar(.48)
    const r=min(.059,radius*(.054+.044*sin(2.9*j-seed)))
    const length=.67+.34*cos(seed+4.11*j)
    if(r<.008)continue
    const rows=[[-.67,.94,dark],[.08,1.03,c],[.57,.81,c],[.86,.61,c],
      [1,.443,lip],[.94,.289,lip],[.58,.235,dark]]
    const mouths=r>.024&&j%3===0?3:1
    for(let b=0;b<mouths;b++){
      const s=b?8:sides
      const scale=b?r*(.47+.17*sin(j+3*b)):r
      const angle=seed+b*2.18+j
      const origin=p.clone()
      if(b)origin.addScaledVector(U,r*cos(angle)).addScaledVector(V,r*sin(angle)*.86)
      for(let k=0;k<rows.length;k++){
        const [h,w,col]=rows[k]
        for(let m=0;m<s;m++){
          const u=m*turn/s
          const width=scale*w*(1+.14*sin(3*u+seed+h)+.061*cos(5*u-j+h))
          P.copy(origin).addScaledVector(U,width*cos(u)+scale*h*.14)
            .addScaledVector(V,width*sin(u)*.79)
            .addScaledVector(axis,scale*(h*(length+.12*b)+.062*sin(2*u+seed)))
          patch.vertex(P,col,k<2?.75:1,0,0,-1)
        }
        if(k)patch.join(s)
      }
      patch.cap(s,P.copy(origin).addScaledVector(axis,.15*scale),dark,.27,0,0,-1)
    }
  }
}

// A single eroded stone collar surrounds the anemone. Its inner face
// slopes beneath the oral disc, with the near rim cut down for sightlines.
export function anemoneBowl(s,x,z){
  const rock=tint(0xb69b73),lime=tint(0xd8b78b),shadow=tint(0x7d6856)
  const rings=[[.131,-.65,shadow],[.161,-.566,shadow],[.197,-.537,rock],
    [.227,-.52,rock],[.268,-.514,lime],[.306,-.521,lime],[.34,-.547,rock],
    [.376,-.591,rock],[.412,-.668,rock],[.445,-.771,shadow],[.407,-.827,shadow]]
  const P=point(),n=107
  for(let j=0;j<rings.length;j++){
    const [radius,level,c]=rings[j]
    for(let i=0;i<n;i++){
      const a=i*turn/n
      const outer=sin(3*a+.84)+.66*cos(7*a+.31)+.44*sin(11*a+j*.18)
      const R=radius*(1+(.033+.003*j)*outer)
      const lip=.027*sin(4*a-.38)+.022*cos(7*a+j*.057)+.006*cos(13*a+.067*j)
        -.027*max(0,sin(a))
      const rough=.006*sin(18*a+.54*j)+.009*sin(3*a+1.54*j)
      P.set(x+R*cos(a),level+lip+rough,z+R*sin(a)*.93)
      s.vertex(P,c,.88+rough*6+.041*outer,0,0,-1)
    }
    if(j)s.join(n)
  }
}
