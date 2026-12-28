// A small public garden can straddle two grades. Clip the perimeter at
// its own vertices and the paving rows, then use the final triangles for
// feet as well as the camera. Do not extrapolate the flat forum.
export function plantedBed(b,paving,origin,ring,{soil='prato',tint=0xffffff,h=.123,curb=.196,
  size=1.076,width=.263,colour=0xc9c8bb,seams=[]}={}){
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
  const west=Math.min(...xs)-width,east=Math.max(...xs)+width
  const north=Math.min(...zs)-width,south=Math.max(...zs)+width
  const rows=[...new Set([...zs,...seams])].sort((x,y)=>x-y)
  const faces=new Map(),base=(x,z)=>paving.base(origin.x+x,origin.z+z)-origin.y
  // Index the small level surfaces and the stone course. A coincident
  // edge counts at the upper height, including the corners of the bed.
  function triangle([x,y,z],[a,h,c],[d,e,f]){
    const u=a-x,v=c-z,p=d-x,q=f-z,det=u*q-v*p
    if(Math.abs(det)<1e-7)return
    const sample=(X,Z)=>{
      const m=((X-x)*q-(Z-z)*p)/det,n=((Z-z)*u-(X-x)*v)/det
      if(m>=-1e-7&&n>=-1e-7&&m+n<=1.0000001)return y+(h-y)*m+(e-y)*n
      return -Infinity
    }
    for(let i=Math.floor(Math.min(x,a,d)/3);i<=Math.floor(Math.max(x,a,d)/3);i++){
      for(let j=Math.floor(Math.min(z,c,f)/3);j<=Math.floor(Math.max(z,c,f)/3);j++){
        const hash=128*i+j
        if(!faces.has(hash))faces.set(hash,[])
        faces.get(hash).push(sample)
      }
    }
  }
  function top(material,a,d,e,f,colour){
    triangle(a,d,e);triangle(e,f,a)
    const verts=[a,d,f,e]
    b.grid(material,1,1,(u,v)=>verts[u+v*2],colour)
  }
  const segments=ring.map((a,i)=>[a,ring[(i+1)%ring.length]])
  for(let i=1;i<rows.length;i++){
    const t=rows[i-1],s=rows[i],mid=(t+s)/2
    const lines=segments.filter(([[,a],[,c]])=>(a>mid)!==(c>mid)).map(([[a,t],[c,s]])=>
      z=>a+(c-a)*(z-t)/(s-t)).sort((a,c)=>a(mid)-c(mid))
    for(let k=1;k<lines.length;k+=2){
      const l=lines[k-1],r=lines[k]
      const step=seams.length&&t>=seams.at(-1)?5.5:1.567
      const n=Math.ceil((s-t)/step),m=Math.ceil(Math.max(r(s)-l(s),r(t)-l(t))/step)
      const p=(u,v)=>{
        const z=s+(t-s)*v/n,x=l(z)+(r(z)-l(z))*u/m
        return [x,base(x,z)+h,z,x/12.8,z/12.8]
      }
      for(let j=0;j<n;j++)for(let q=0;q<m;q++)top(soil,p(q,j),p(q+1,j),p(q+1,j+1),p(q,j+1),tint)
    }
  }
  for(const [[x,z],[a,c]]of segments){
    const dx=a-x,dz=c-z,len=Math.hypot(dx,dz),n=Math.ceil(len/size)
    if(!n)continue
    for(let i=0;i<n;i++){
      const p=(u,v)=>{
        const q=(i+u)/n+(1-2*u)*.0055/len
        const X=x+dx*q+dz*(v-.5)*width/len,Z=z+dz*q-dx*(v-.5)*width/len
        return [X,base(X,Z)+curb,Z,(i+u)*len/(n*2.1),v*width/2.1]
      }
      const block=[p(0,0),p(1,0),p(1,1),p(0,1)]
      top('slab',...block,colour)
      const foot=([u,y,v])=>[u,y-curb-.046,v]
      for(let j=0;j<4;j++){
        const d=block[j],e=block[(j+1)%4]
        b.quad('slab',foot(d),foot(e),e,d,colour,j%2?.122:len/n*.448,.132)
      }
    }
  }
  paving.gardens.push((x,z)=>{
    const X=x-origin.x,Z=z-origin.z
    if(X<west||X>east||Z<north||Z>south)return
    const matches=faces.get(128*Math.floor(X/3)+Math.floor(Z/3))
    if(!matches)return
    let y=-Infinity
    for(const sample of matches)y=Math.max(y,sample(X,Z))
    return Number.isFinite(y)?origin.y+y:null
  })
}

// Crown outlines come from the plan or a site photograph. The interior
// forks beneath them are estimates. Leave the road open under the branches.
export function shadeTree(b,x,y,z,top,r,tint,pine=false){
  const h=pine?r*.422:Math.min(r,top*.368)
  const shoulder=y+top-h,stem=pine?.29:r*.087
  const fork=y+Math.max(.62,top-2.31*h)
  const az=x*1.79+z*.89
  b.lathe('trunk',x,z,[[y-.19,stem*1.43],[y+.39,stem],[fork,stem*.754],[shoulder,stem*.385]],
    pine?9:7,0xded1b6)
  for(let i=0;i<7;i++){
    const a=i*.8976+az,c=Math.cos(a),s=Math.sin(a)
    const low=fork+i*h*.063,run=(.44+.31*Math.sin(1.318*i+az)**2)*r
    b.rib('trunk',[[x,low,z],[x+.32*run*c,low+.59*h,z+.32*run*s],
      [x+run*c,shoulder+.04*h,z+run*s]],[stem*.55,stem*.39,.046],0xc6b495,5)
  }
  const count=pine?146:73
  for(let i=0;i<count;i++){
    const a=2.399963*i+az,c=Math.cos(a),s=Math.sin(a)
    const rise=(2*i+1)/count-1
    const d=Math.sqrt(1-rise*rise)*(.46+.37*Math.sin(i*1.299+az)**2)*r
    const w=(.69+.13*Math.cos(a*3.2))*r
    const theta=a+.77*Math.sin(i*4.987)
    const dx=Math.cos(theta),dz=Math.sin(theta)
    const tilt=.93*Math.sin(i*2.19)
    b.grid('leaves',1,1,(u,v)=>{
      const U=(u-.5)*w,V=(v-.5)*h*.844
      return [x+d*c+dx*U-tilt*V*dz,shoulder+rise*h*.814+V*Math.sqrt(1-tilt**2),
        z+d*s+dz*U+tilt*V*dx,u,v,(1.13+.53*rise)*(.93+.26*Math.cos(a*3))]
    },tint)
  }
}
