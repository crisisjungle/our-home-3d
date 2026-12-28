import * as T from 'three'
import {workshop,tau} from '../inside/stone.js'
import street from './street-objects.json'
import neptuneSite from './navona/site.json'
import stone from '../domes/stone.webp'
import {imperiali,plants} from './imperiali.js'

const metal=0x343334,plinth=0x665d53
const mix=(x,z,t)=>[x[0]+(z[0]-x[0])*t,x[1]+(z[1]-x[1])*t]
function bench(b,x,z,angle,rome){
  const color=rome?0xf5eddd:0xa6a19c
  const w=rome?2.49:2.23
  const c=Math.cos(angle),s=Math.sin(angle)
  b.box('slab',x,.363,z,w,.135,.549,color,angle)
  b.box('slab',x,.498,z,w-.047,.017,.507,color,angle)
  const at=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v]
  for(const off of (rome?[-.953,0,.953]:[-.773,.773])){
    // Shallow scroll supports with chamfered feet; traced on the two
    // end benches, looking south to the Four Rivers fountain.
    const section=[[0,.197],[.046,.194],[.062,.156],[.223,.112],[.30,.132],[.349,.177],[.364,.176]]
    for(let i=1;i<section.length;i++){
      const [y,t]=section[i-1],[h,r]=section[i]
      const ends=(y,t)=>[at(off-t*.69,y,-t),at(off+t*.69,y,-t),at(off+t*.69,y,t),at(off-t*.69,y,t)]
      const a=ends(y,t),d=ends(h,r)
      for(let j=0;j<4;j++){
        const l=(j+1)%4
        b.quad('slab',a[l],a[j],d[j],d[l],color,.18,.07)
      }
    }
  }
}
// Four Navona lamps, including the whole shaft at the southern end.
// Keep their mapped bases. Heights along the closest post come from the
// Fallaner plate, checked against the matching lamp in the Wilfredor view.
const navFinial=9.701
function navLamp(b,x,z){
  b.box('stone',x,0,z,.784,.155,.784,plinth)
  const turn=(profile,sides=12,color=metal)=>b.lathe('stone',x,z,profile,sides,color)
  // Plinth, flared pedestal, two globular collars and tapering iron shaft.
  turn([[.113,.386],[.163,.388],[.193,.325],[.221,.329],[.241,.361],
    [.299,.36],[.351,.311],[.388,.28],[.427,.267],[.936,.212],[1.041,.22],
    [1.083,.264],[1.145,.279],[1.167,.284],[1.19,.286],[1.241,.201],
    [1.311,.178],[1.345,.16],[1.364,.199],[1.389,.178],[1.443,.132],
    [1.578,.139],[1.653,.163],[1.754,.178],[1.813,.177],[1.887,.156],
    [1.924,.107],[1.961,.119],[1.983,.128],[2.002,.142],[2.091,.174],
    [2.161,.183],[2.202,.169],[2.261,.121],[2.283,.13],[2.317,.108],
    [2.337,.115],[2.379,.087],[2.491,.103],[2.637,.116],[2.678,.111],
    [2.708,.14],[2.753,.13],[2.798,.102],[2.831,.084],[2.882,.108],
    [2.903,.107],[2.937,.091],[4.016,.085],[4.038,.091],[4.063,.09],
    [4.096,.084],[5.274,.076],[5.304,.085],[5.318,.078],[5.393,.077],
    [5.419,.086],[5.441,.085],[5.46,.073],[6.28,.07],[6.31,.085],
    [6.351,.072],[6.873,.069],[6.923,.093],[6.957,.079],[6.981,.097],
    [7.111,.097],[7.157,.079],[7.177,.1],[7.213,.136],[7.244,.162],
    [7.276,.166],[7.317,.129],[7.352,.089],[7.431,.061],[7.488,.071],
    [7.539,.109],[7.603,.082],[7.67,.069],[7.695,.002]])
  for(let i=0;i<10;i++){
    const q=tau*i/10,pt=(r,y)=>[x+r*Math.cos(q),y,z+r*Math.sin(q)]
    b.rib('stone',[pt(.102,2.417),pt(.146,2.473),pt(.113,2.537),
      pt(.119,2.58),pt(.139,2.638),pt(.122,2.653)],.021,metal,4)
    if(!(i%2))b.rib('stone',[pt(.285,.407),pt(.256,.474),pt(.226,.964),pt(.253,1.085)],.014,metal,4)
  }
  // The two long sides of the open yoke run in the square's longitudinal
  // plane. In the southern view they almost coincide through perspective.
  for(const s of [-1,1]){
    const pts=[[0,7.569],[.15,7.591],[.238,7.653],[.277,7.746],[.285,7.857],
      [.285,9.233],[.26,9.326],[.198,9.4],[.134,9.451],[0,9.49]]
    b.rib('stone',pts.map(([u,y])=>[x,y,z+u*s]),.015,metal,5)
    for(const y of [7.912,9.141])b.lathe('stone',x,z+s*.285,[[y-.072,.018],
      [y-.055,.042],[y-.031,.023],[y,.045],[y+.034,.029],[y+.064,.024]],7,metal)
  }
  turn([[8.685,.213],[8.719,.212],[8.74,.174],[8.921,.109],[8.934,.122],
    [9.115,.1],[9.129,.119],[9.162,.106],[9.19,.074],[9.223,.076],[9.257,.026],
    [9.416,.021],[9.435,.042],[9.454,.055],[9.516,.047],[9.531,.067],[9.551,.026],
    [9.608,.029],[9.634,.05],[9.672,.033],[navFinial,.004]])
  b.lathe('light',x,z,[[8.649,.003],[8.661,.141],[8.687,.203],[8.72,.195],[8.896,.129],
    [8.924,.122]],12,0xb1b7be)
}
function curb(b){
  // Piazza Navona. The stone curb passes outside the observed lamp and
  // bench centres. The straight sides are interrupted by circular ends.
  const r=13.196,mid=-29.18
  const top=-86.08,bottom=119.06
  const ring=[]
  for(const s of [1,-1]){
    const cy=s>0?bottom:top
    for(let i=0;i<=52;i++){
      const q=Math.PI*i/52
      ring.push([mid+r*s*Math.cos(q),cy+r*s*Math.sin(q)])
    }
    for(let i=1;i<171;i++)ring.push([mid-r*s,cy-s*(bottom-top)*i/171])
  }
  for(let i=0;i<ring.length;i++){
    const a=ring[i],p=ring[(i+1)%ring.length],l=Math.hypot(p[0]-a[0],p[1]-a[1])
    const [x,z]=mix(a,p,.5),angle=Math.atan2(p[1]-a[1],p[0]-a[0])
    b.box('slab',x,0,z,l-.011,.056,.355,i%7===1?0xd7cdbf:0xf0e9db,angle)
    b.box('slab',x,.056,z,l-.015,.012,.328,0xfff8eb,angle)
  }
}
function bollard(b,x,z,h){
  b.lathe('stone',x,z,[[0,.145],[.059,.158],[.1,.126],[.188,.112],[.25,.133],[.3,.116],
    [h-.211,.092],[h-.175,.12],[h-.145,.122],[h-.133,.101],[h-.07,.126],[h-.026,.085],[h,.01]],9,metal)
}
function shadows(parent,points,angles){
  const g=new T.PlaneGeometry().rotateX(-Math.PI/2)
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 st;void main(){vec2 a=abs(st*2.-1.);float alpha=exp(-dot(a,a)*4.5);gl_FragColor=vec4(.017,.014,.009,alpha*.49);}'})
  const mesh=new T.InstancedMesh(g,mat,points.length),pos=new T.Object3D()
  points.forEach(([x,z,w,h],i)=>{
    pos.position.set(x,.012,z);pos.rotation.y=-angles[i]
    pos.scale.set(w,1,h);pos.updateMatrix();mesh.setMatrixAt(i,pos.matrix)
  })
  mesh.name='停留处 · 石座下的阴影';mesh.layers.set(1)
  parent.add(mesh)
}
// Store only the stationary objects: empty ground in the same bounding
// rectangle stays fully traversable.
export async function streets(parent,sites,materials,paving){
  const [sheet]=await Promise.all([new T.TextureLoader().loadAsync(stone),plants(materials)])
  sheet.colorSpace=T.SRGBColorSpace;sheet.wrapS=sheet.wrapT=T.RepeatWrapping;sheet.anisotropy=6
  materials.slab=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:sheet})
  const boxes=[]
  for(const [key,items] of Object.entries(street)){
    const site=sites.find(s=>s.id===key)
    const part=new T.Group()
    part.position.set(site.x,site.y,site.z)
    const m=workshop(materials,site.name+' · 石座、路灯与路缘')
    const points=[],angles=[]
    const add=(x,z,y,w,d,angle=0)=>{
      points.push([x,z,w*1.77,d*2.73]);angles.push(angle)
      boxes.push({x:x+site.x,z:z+site.z,h:site.y+y,w:w*.5+.12,d:d*.5+.12,c:Math.cos(angle),s:Math.sin(angle)})
    }
    if(key==='agnese'){
      curb(m)
      // Unlike a facade, the 55 cm iron rail is below the roof cut-off.
      // Register its measured footprint as low street furniture. Do not
      // increase its visible height or cast a solid shadow below the arcs.
      // Use the same surveyed northern fence as the visible rails.
      const path=neptuneSite.fence.path
      path.forEach(([a,b],j)=>{
        const [u,v]=path[(j+1)%path.length],k=Math.hypot(u-a,v-b)
        boxes.push({x:site.x+(a+u)*.5,z:site.z+(b+v)*.5,h:site.y+.548,
          w:.116+k*.5,d:.176,c:(u-a)/k,s:(v-b)/k})
      })
      const edge=items.find(o=>o.id===262032514).outer.map(([a,b])=>
        new T.Vector2(-28.62+(a+28.62)*1.083,-76.49+(b+76.49)*1.083))
      const border=new T.CurvePath()
      for(let i=0;i<edge.length;i++)border.add(new T.LineCurve(edge[i],edge[(i+1)%edge.length]))
      for(let j=0;j<24;j++){
        const a=border.getPoint(j/24),q=border.getPoint((j+1)/24),d=q.clone().sub(a)
        const k=d.length()
        boxes.push({x:site.x+(a.x+q.x)*.5,z:site.z+(a.y+q.y)*.5,h:site.y+.546,
          w:.116+k*.5,d:.176,c:d.x/k,s:d.y/k})
      }
    }
    if(key==='loreto')imperiali(m,add,paving,site)
    for(const {kind,line} of items){
      if(!line)continue
      const [x,z]=line[0]
      if(kind==='bench'){
        const nav=key==='agnese',end=nav&&(z< -86.08||z>119.06)
        const angle=end?Math.atan2(z-(z<0?-86.08:119.06),x+29.18)+Math.PI/2:
          nav?Math.PI*.5:key==='fiore'?.024:-.218
        bench(m,x,z,angle,nav)
        add(x,z,.515,nav?2.49:2.23,.56,angle)
      }else if(kind==='street_lamp'){
        navLamp(m,x,z)
        add(x,z,navFinial,.81,.81)
      }else if(kind==='kerb'){
        for(let j=1;j<line.length;j++){
          const a=line[j-1],d=line[j],l=Math.hypot(d[0]-a[0],d[1]-a[1])
          const count=Math.ceil(l/1.14)
          for(let n=0;n<count;n++){
            const [u,v]=mix(a,d,(n+.5)/count)
            if(u< -131.9||v< -54.9||u>121.9||v>122.9)continue
            m.box('slab',u,.001,v,l/count-.012,.084,.21,0xb9b3aa,Math.atan2(d[1]-a[1],d[0]-a[0]))
          }
        }
      }else if(kind==='bollard'){
        const a=line.at(-1),n=Math.max(1,Math.round(Math.hypot(a[0]-x,a[1]-z)/2.52))
        for(let i=0;i<=(line.length>1?n:0);i++){
          const [u,v]=mix(line[0],a,i/n)
          bollard(m,u,v,.816);add(u,v,.816,.27,.27)
        }
      }
    }
    m.finish(part)
    shadows(part,points,angles)
    parent.add(part)
  }
  return function height(x,z){
    for(const p of boxes){
      const dx=x-p.x,dz=z-p.z
      if(Math.abs(dx)<2&&Math.abs(dz)<2&&Math.abs(dx*p.c+dz*p.s)<p.w&&Math.abs(dx*p.s-dz*p.c)<p.d)return p.h
    }
    return -Infinity
  }
}
