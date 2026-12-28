// Film foreground only. Build the racemes, petals, stems and palmate leaves
// in metres. The rack focus and the wind use the same geometry in every ray.
import * as T from 'three'

export function lupines(land){
 const pos=[],tone=[],wind=[],indices=[]
 let seed=817301
 const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 const v=(...a)=>new T.Vector3(...a),up=v(0,1,0),tau=2*Math.PI
 const spin=a=>v(Math.cos(a),0,Math.sin(a))
 const move=(origin,...steps)=>{
   const p=origin.clone()
   for(let i=0;i<steps.length;i+=2)p.addScaledVector(steps[i],steps[i+1])
   return p
 }
 function plant(e,n,height,turn,phase){
   const here=v(-e,land.terrain.elevation(e,n)-.028,n)
   const lean=spin(turn),bend=.046+.096*rnd()
   const line=t=>move(here,up,height*t,lean,bend*t*(1-.27*t))
   const blue=rnd()
   function surface(rows,cols,tile){
     const start=pos.length/3
     for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
        const [pt,colour,shade]=tile(r/rows,c/cols)
        pos.push(pt.x,pt.y,pt.z)
        tone.push(...colour.map(c=>c*shade))
        const f=Math.max(0,(pt.y-here.y)/height)
        wind.push(phase,f*f*height)
        if(c===cols||r===rows)continue
        const i=start+r*(cols+1)+c,j=i+cols+1
        indices.push(i,j,i+1,i+1,j,j+1)
     }
   }
   // Stem tapers to the unopened terminal bud.
   surface(14,6,(t,a)=>[move(line(t),spin(a*tau),.0031*(1-.72*t)),[.154,.235,.043],.56+.5*t])
   for(let k=0;k<8;k++){
     const f=.135+.054*k,a=turn+2.4*k,radial=spin(a),root=line(f)
     const center=move(root,radial,.067+.043*rnd(),up,.042+.027*rnd())
     surface(1,4,(t,u)=>[move(root.clone().lerp(center,t),up,.0012*Math.sin(tau*u),
          spin(a+Math.PI/2),.0012*Math.cos(tau*u)),[.11,.232,.052],.8])
     const tilt=.22+rnd()*.58,scale=.072*(.91+.42*rnd())*(1.21-.75*f)
     for(let j=0;j<8;j++){
       const b=a+tau*j/8,axis=spin(b),across=spin(b+Math.PI/2)
       const length=scale*(.9+.24*rnd())
       surface(6,4,(t,h)=>{
         const s=h*2-1,breadth=.109*length*(.01+Math.sin(Math.PI*t)**.64)
         const p=move(center,axis,t*length,across,breadth*s,up,
           length*(t*(.49-.37*t)+t*tilt*Math.cos(a-b))+.25*breadth*Math.abs(s))
         return [p,[.055,.155,.028],(.54+.51*f+.137*t)*(1.+.28*Math.abs(s))]
       })
     }
   }
   const count=Math.floor(62+height*23),length=.285+.065*rnd()
   for(let j=0;j<count;j++){
      const f=(j+.17*rnd())/count,t=1-length+length*f,a=turn+j*2.398+.19*rnd()
      const axis=spin(a),side=spin(a+tau*.25),root=line(t)
      const size=.0136*(1.05+.21*rnd())*(1-.79*f**2.66)
      const violet=[.126+.063*blue,.056+.038*blue,.368+.256*rnd()]
      const banner=[.27+.09*blue,.202+.12*blue,.796]
      const bud=.58+.39*rnd(),blush=rnd()
      const color= f>.91?[.295,.298,.537]:violet
      const origin=move(root,axis,.61*size,up,size*.15)
      // A folded standard petal with a pale eye, two darker wings
      // enclosing the keel and a green calyx in the shade of the next whorl.
      surface(5,6,(r,h)=>{
        const x=h*2-1,arc=Math.sqrt(Math.max(.0001,Math.sin(Math.PI*r)))
        const p=move(origin,axis,size*(.18+.55*r-.39*r*r+.154*x*x),side,size*.63*arc*x,
              up,size*(1.19*r+.24*r*r-.075*(1.-Math.abs(x))))
        const eye=(r>.17&&r<.63&&Math.abs(x)<.51&&f<.847)
        return [p,eye?[.865,.793,.884]:banner,bud*(.52+.58*r)*(f>.8?.9:1)]
      })
      for(const sign of [-1,1])surface(4,4,(r,h)=>{
         const x=h*2-1,arc=Math.sqrt(Math.max(.001,Math.sin(Math.PI*r)))
         const p=move(origin,axis,size*(1.29*r+.12*arc),side,sign*size*(.046+.38*arc*(1-.72*x*x)),
              up,size*((.44-.3*r)*r+.43*x*arc+.08*blush))
         return [p,color,bud*(.604+.224*x+.257*r)]
      })
      surface(2,4,(r,h)=>[move(root,axis,.85*size*r,up,.27*size*Math.sin(h*tau),side,.21*size*Math.cos(h*tau)),
        [.102,.156,.038],.47+.23*r])
   }
 }
 // The closest stems pass through the first focal plane. Follow the contour
 // in the distance so that no roots float as the camera rises.
 for(const [e,n,h,num] of [[-76.57,619.19,.58,4],[-75.21,619.69,.51,4],[-73.5,620.17,.62,6],
   [-74.78,621.85,.604,5],[-77.28,622.12,.544,6],[-72.8,624.38,.69,5]]){
    const start=rnd()*tau
    for(let i=0;i<num;i++){
      const a=i*2.399+start,r=.074*Math.sqrt(i)
      plant(e+r*Math.cos(a),n+r*Math.sin(a),h*(i===0?1:.6+.33*rnd()),Math.PI-a,rnd()*tau)
    }
 }
 const geo=new T.BufferGeometry()
 for(const [k,a,size] of [['position',pos,3],['pigment',tone,3],['flex',wind,2]])geo.setAttribute(k,new T.Float32BufferAttribute(a,size))
 geo.setIndex(indices);geo.computeVertexNormals()
 const u={sun:{value:land.sunDir},clock:{value:0},level:{value:1}}
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
   vertexShader:`
   attribute vec2 flex;
   attribute vec3 pigment;
   varying vec3 tint,axis,p;
   uniform float clock;
   void main(){
     float wave=clock*2.21+position.x*1.98+position.z*.73;
     float gust=.037*sin(wave)+.0095*sin(3.1*clock+flex.x)+.015*sin(clock*4.36+position.z);
     p=position+vec3(-.8,.01,.64)*gust*flex.y;
     tint=pigment;axis=normal;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`
   uniform vec3 sun;
   uniform float level;
   varying vec3 tint,axis,p;
   void main(){
     vec3 n=normalize(axis)*(gl_FrontFacing?1.:-1.),eye=normalize(cameraPosition-p);
     float f=dot(n,sun),transmit=max(.0,-f);
     float thin=.49*transmit+.085*pow(1.-abs(clamp(dot(eye,n),-1.,1.)),2.);
     vec3 ambient=vec3(.44,.55,.794)*(.656+.26*n.y);
     vec3 c=tint*(ambient+vec3(1.26,1.102,.849)*(thin+.87*max(.0,f)));
     c+=vec3(.075,.067,.061)*pow(clamp(dot(n,normalize(sun+eye)),0.,1.),25.);
     gl_FragColor=vec4(c*level,1.);
   }`})
 const flowers=new T.Mesh(geo,mat)
 flowers.name='山麓 · 羽扇豆';flowers.visible=false
 land.scene.add(flowers)
 return s=>{flowers.visible=!!s.flowers;u.clock.value=s.time;u.level.value=s.flowerLight||1}
}
