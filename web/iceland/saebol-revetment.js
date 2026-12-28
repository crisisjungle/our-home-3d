// Kirkjufellsá – Fellsendi. The blue side of the embankment is washed
// stone. The narrow water behind it has a much lower, silty margin.
import * as T from 'three'
import {batch,random,tau} from '../outside-art.js'
import {linkStation,roadside} from './road-profile.js'
import {landFragment,surfaceVertex} from './light.js'
import link from './saebol-link.json'
import {lagoonBands} from './saebol-lagoon.js'
const {lerp,smoothstep,clamp}=T.MathUtils
function sounding(t,r){
  const s=(t-link.start)/link.pitch,i=Math.floor(s),u=clamp(.5*(r-4),0,5.999)
  const j=Math.floor(u)
  const at=row=>lerp(row[j],row[j+1],u-j)
  return lerp(at(link.sea[i]),at(link.sea[i+1]),s-i)
}

// Beyond the observed cross sections (r=16), the 4 m parent alternates
// between dry triangles and submerged ones. Keep its local mean shoreline
// without reproducing the grid diagonals as a row of pointed spits.
function toeLine(grid){
  const raw=new Float32Array(133)
  for(let i=0;i<raw.length;i++){
    const [e,n,s,c]=roadside(392+2*i,0)
    let a=16,b=30
    for(let k=0;k<11;k++){
      const r=(a+b)*.5
      if(grid.sample(e-r*s,n+r*c)>0)a=r
      else b=r
    }
    raw[i]=(a+b)*.5
  }
  // Triangular window, two metres between sections, four metres RMS.
  const edge=raw.map((r,i)=>{
    let sum=0
    for(let j=-4;j<=4;j++)sum+=(5-Math.abs(j))*raw[clamp(i+j,0,raw.length-1)]
    return lerp(r,sum/25,.92)
  })
  return s=>{
    const t=(s-392)*.5,i=Math.floor(t)
    return lerp(edge[i],edge[i+1],t-i)
  }
}

export function gradeArmour(grid){
  const {e,n,nx,ny,heights:h,step}=grid
  const tide=new Uint8Array(h.length*4)
  const coast=toeLine(grid)
  for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
    const k=i+j*nx,x=e+i*step,z=n-j*step
    const q=linkStation(x,z)
    if(!q)continue
    const [s,r,deck]=q
    const m=smoothstep(Math.min(i,j,nx-1-i,ny-1-j)*step,0,11)
    if(r>3&&r<30){
      const band=smoothstep(r,4.,6.)*(1-smoothstep(r,14.9,19.4))
      const stone=smoothstep(r,3.65,5.18)*(1-smoothstep(r,10.63,17.5))
      const sand=smoothstep(r,9.1,16.2)*(1-smoothstep(r,18.,25.4))
      const wiggle=(.071*Math.sin(2.1*x+4.6*z)+.044*Math.cos(6.3*x-.48*z))*stone
      const bank=deck+.092+sounding(s,r)+wiggle
      h[k]=lerp(h[k],bank,m*band)
      // Carry the last measured level down to the filtered zero crossing.
      // Ease back into the old bed below water and at both ends of the cut.
      if(s>402&&s<648&&r>14.9){
        const rim=coast(s)
        const target=r<=16?bank:bank*(rim-r)/(rim-16)
        const along=smoothstep(s,402,425)*(1-smoothstep(s,625,648))
        h[k]=lerp(h[k],target,m*along*(1-smoothstep(r,rim+1.15,Math.min(30,rim+5))))
        // Wet shingle up to the swash limit used for walking (+105 mm).
        // Leave a soft margin above it rather than a hard contour line.
        const wet=1-smoothstep(h[k],.048,.216)
        tide[4*k+2]=Math.round(255*m*along*smoothstep(r,14.9,16)*wet)
      }
      tide[4*k]=Math.round(255*stone*m)
      tide[4*k+1]=Math.round(204*sand*m)
    }else if(r< -3.3){
      const at=lagoonBands(s)
      if(!at)continue
      const [toe,dark,,far,grass]=at
      const amount=smoothstep(s,420,427)*(1-smoothstep(s,627,642))*m
      const rough=r+.3*Math.sin(.619*x-.433*z)+.13*Math.cos(2.194*x)
      const brink=1-smoothstep(rough,-4.7,-3.29)
      const wash=smoothstep(rough,grass-.6,far+.68)*(1-smoothstep(rough,dark,toe+.22))
      tide[4*k+1]=Math.round(255*amount*brink*smoothstep(rough,grass-1,dark))
      tide[4*k+2]=Math.round(255*amount*wash)
      tide[4*k+3]=Math.round(255*amount*brink*smoothstep(rough,grass-2,grass+.67))
    }
  }
  grid.tide=tide
  return grid
}
export function armourAttribute(geo,grid,positions){
  const p=new Uint8Array(positions.length/3*4)
  for(let i=0,k=0;i<positions.length;i+=3,k+=4){
    const q=4*((-positions[i]-grid.e)+(grid.n-positions[i+2])*grid.nx)/grid.step
    for(let j=0;j<4;j++)p[k+j]=grid.tide[q+j]
  }
  geo.setAttribute('margin',new T.BufferAttribute(p,4,true))
}
const shore=`
  {
    vec3 scatter=shoreBand.rgb;
    float cover=clamp(max(max(scatter.x,scatter.y),max(scatter.z,shoreBand.a)),0.,1.);
    if(cover>.001){
      float dark=smoothstep(.09,.76,scatter.z+.235*(joint-.53)+.111*grit);
      float stone=smoothstep(.03,.96,scatter.x+.34*(clumps-.57)+.256*grain);
      float wet=1.-smoothstep(.56,1.58,pos.y+.11*grit+.161*grain);
      float crack=noise(ground*vec2(10.1,12.3)+.8*shingle);
      float fleck=noise(ground*vec2(62.2,42.7));
      vec3 gravel=mix(vec3(.329,.292,.251),vec3(.486,.433,.352),
        clamp(.45+.8*(joint-.46)+.44*(clumps-.49)+.23*shingle,.0,1.));
      vec3 block=mix(vec3(.204,.17,.143),vec3(.365,.311,.25),clamp(.5+grain+.7*fracture,.0,1.));
      vec3 ash=mix(gravel,block,stone);
      ash=mix(ash,vec3(.181,.165,.149)+.067*vec3(1.,.99,.8)*clumps,dark);
      float low=.426*grain+.32*fracture+.39*shingle+.4*grit;
      float splinters=.46*(crack-.5)+.58*(fleck-.5)+.37*(chips.g-.31);
      float relief=clamp(1.+low+.796*splinters,.43,1.68);
      ash*=relief*(1.-.28*wet);
      float fade=smoothstep(.018,.84,cover+.1*grit+.213*grain);
      albedo=mix(albedo,ash,fade);
      h=mix(h,.051*low+.068*splinters+.059*stone*(joint-.5),fade);
      rockHeight*=1.-.91*fade;
    }
  }
`
export function armourMaterial(mat){
  if(!mat?.isShaderMaterial)return mat
  const anchor='vec3 n=brokenNormal(norm,pos,h+rockHeight'
  const decl='varying vec4 shoreBand;\n'
  const vertexShader=decl+'attribute vec4 margin;\n'+surfaceVertex.replace('p=position;','shoreBand=margin;p=position;')
  const fragmentShader=decl+landFragment.replace(anchor,shore+anchor)
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:mat.uniforms})
}

// The crest has large irregular blocks embedded in finer fill. The
// photographs establish their density and height, not individual stones.
export function eastArmour(scene,material,ground,obstacle){
  if(!ground.lagoon)return
  const rnd=random(2855610433),height=ground.elevation
  const palette=[0x493e35,0x4b4439,0x483829,0x594938,0x655140,0x594f45,0x504740,0x413b37]
  for(let from=342;from<878;from+=68){
    const b=batch()
    function rock(t,r,w,amount,minor){
      const [e,n]=roadside(t,r)
      const y=height(e,n)
      if(y<-.13)return
      const d=w*(.56+.46*rnd()),spin=rnd()*tau
      const c=Math.cos(spin),s=Math.sin(spin),tint=palette[Math.floor(rnd()*palette.length)]
      const h=Math.max(.075,amount*w*(.76+.59*rnd()))
      const N=minor?4:5+Math.floor(2*rnd())
      const base=[],lip=[],clip=[],peak=.31*w*(rnd()-.5)
      const p=(x,z,dy)=>[-e-x,y+dy,n+z,-x/w,z/w]
      const roll=(rnd()-.5)*.46
      for(let i=0;i<N;i++){
        const a=tau*(i+.371*(rnd()-.5))/N
        const u=w*Math.cos(a),v=d*Math.sin(a)
        const dx=c*u-s*v,dz=s*u+c*v
        const taper=.64+.344*rnd()
        base.push(p(dx,dz,Math.min(-.37*h-.112,height(e+dx,n+dz)-y-.12)))
        const dy=h*(.33+.431*rnd())+dx*roll
        lip.push(p(dx*taper,dz*taper,dy))
        const cap=.35+.36*rnd()
        clip.push(p(dx*cap+peak,dz*cap,.912*h+.063*h*rnd()+cap*dx*roll))
      }
      const colour=.89+.24*rnd()
      for(let i=0;i<N;i++){
        const j=(i+1)%N
        b.facet([base[i],base[j],lip[j],lip[i]],tint,.726*colour,3.117)
        if(!minor)b.facet([lip[i],lip[j],clip[j],clip[i]],tint,.935*colour,3.117)
      }
      b.facet(minor?lip:clip,tint,colour,3.117)
      // A low block can still protrude on the downslope side. Measure
      // clearance at its actual tilted rim, not just at the centre.
      let top=y,proud=0
      for(const ring of minor?[lip]:[lip,clip])for(const [x,Y,z] of ring){
        top=Math.max(top,Y)
        proud=Math.max(proud,Y-height(-x,z))
      }
      if(proud>.11)obstacle(e,n,1.71*w,1.68*d,top+.022,c,s)
    }
    const end=Math.min(878,from+68)
    for(let t=from;t<end;){
      const rise=smoothstep(t,344,399)*(1-smoothstep(t,651,759))
      const w=(.443+.351*rnd())*(.889+.147*rise)
      const r=5.24+.49*rnd()+.166*Math.sin(t*.48)
      if(rnd()<.39+.591*rise)rock(t,r,w,.46+.64*rise,false)
      t+=w*(1.091+.469*rnd())
    }
    for(let k=0;k<323;k++){
      const t=lerp(from,end,rnd()),r=5.3+10.87*rnd()**1.62
      const swell=smoothstep(t,342,405)*(1-smoothstep(t,660,882))
      if(rnd()>swell+.153)continue
      const w=.149+.594*rnd()**1.54
      rock(t,r,w,.84+.112*swell,w<.322)
    }
    for(let k=0;k<173;k++){
      const t=lerp(from,end,rnd())
      const side=rnd()<.61?1:-1
      const r=side*(4.07+.851*rnd())
      rock(t,r,.051+.117*rnd()**2,.56,true)
    }
    const m=new T.Mesh(b.geometry(),material)
    m.name='54 号公路 · 海侧块石'
    m.userData.footing='rock'
    m.userData.prepareArrival=true
    scene.add(m)
  }
}
