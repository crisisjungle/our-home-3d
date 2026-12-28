import * as T from 'three'
import {seeded} from './chart.js'
import {transect,stationDepth,moorings} from './shelf.js'
import {point,tint,turn} from './reef-geometry.js'
import {gravel,tube,substrate,chimney,outcrop,seaPig,walking} from './open-bank-forms.js'

const {sin,cos,abs,max,floor,sqrt}=Math
const {smoothstep}=T.MathUtils

function smoke(root,sources,clock,light){
  const geo=new T.BufferGeometry(),random=seeded(884712),mouth=[],state=[]
  for(const {x,y,z,r,h} of sources)for(let i=0;i<173;i++){
    mouth.push(x,y+h-.066,z)
    state.push((i+random())/173,turn*random(),r,random())
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(mouth,3))
  geo.setAttribute('column',new T.Float32BufferAttribute(state,4))
  const pixels={value:720},view=new T.Vector4()
  const plumes=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{clock,pixels,fill:light.fillLevel,beam:light.beamGain},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,pixels;
      attribute vec4 column;
      varying float alpha,phase,mixIn;
      void main(){
        float age=fract(column.x+clock*(.061+.022*column.w));
        float rise=age*(8.+7.*column.z);
        float a=position.z*.097+.51*clock;
        float spread=column.z*(.096+2.48*age)*(.45+.55*column.w);
        phase=column.y+age*7.6+.41*sin(1.34*rise-a);
        vec2 sweep=rise*vec2(.21*age+.061*sin(.93*rise-a),.108*cos(.68*rise-a));
        vec3 p=position+vec3(sweep.x+spread*cos(phase),rise,sweep.y+spread*sin(phase));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float d=length(mv.xyz);
        mixIn=age;
        alpha=.31*(1.-smoothstep(.08,.94,age))*(1.-smoothstep(16.,43.,d))*smoothstep(.11,1.8,d);
        gl_Position=projectionMatrix*mv;
        float size=(.43*column.z+age*1.81)*(.8+.46*column.w);
        gl_PointSize=min(266.,pixels*projectionMatrix[1][1]*size/max(.05,-mv.z));
      }`,
    fragmentShader:`
      uniform float fill,beam;
      varying float alpha,phase,mixIn;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float grain=sin(13.*p.x-phase)*cos(21.*p.y+phase);
        float edge=length(p)*(1.04+.13*grain);
        float body=1.-smoothstep(.015,.459,edge);
        vec3 ash=mix(vec3(.006,.013,.019),vec3(.228,.222,.217),smoothstep(.12,.89,mixIn)+.062*grain);
        gl_FragColor=vec4(ash*(.11+.72*fill+beam),alpha*body*(.88+.23*grain));
        #include <colorspace_fragment>
      }`
  }))
  plumes.frustumCulled=false
  plumes.name='热泉 · 沿流扩散的烟羽'
  plumes.onBeforeRender=renderer=>{pixels.value=renderer.getCurrentViewport(view).w}
  root.add(plumes)
  return plumes
}

// Static metre coordinates, collected into short offshore sections. Only
// visible instances are submitted. Collision queries use the same sections
// even when a pressure jump starts many kilometres from its destination.
export function banks(root,bed,clock,light){
  const random=seeded(910980)
  const bins=[],pose=new T.Object3D(),row=point(),stacks=[]
  const slot=z=>floor(-z/16)
  const rock=0,sponge=1,vent=2,spur=3,pig=4
  const widths=[1.31,.23,1.07,1.27,.47],heights=[1.08,1.02,1.04,1.14,.45]
  const up=point(0,1,0),normal=point(),slope=new T.Quaternion()
  const place=(type,x,z,r,h,colour,plume=false,tilt=0)=>{
    // Leave the original macro cameras and their orbit envelopes empty.
    if(moorings.some(m=>abs(m.z-z)<16&&abs(m.x-x)<11.6))return
    const y=bed(x,z)
    const a=random()*turn
    const index=slot(z)
    if(type===pig||type===sponge){
      const gap=type===pig?.56:.16
      for(let i=index-1;i<=index+1;i++){
        const bin=bins[i]
        if(!bin)continue
        for(const other of bin){
          const space=r*gap+(other.type===type?other.r*gap:other.radius)
          if((other.x-x)**2+(other.z-z)**2<space*space)return
        }
      }
    }
    pose.position.set(x,y,z)
    pose.rotation.set(0,a,tilt,'ZXY')
    pose.scale.set(r,h,r)
    if(type===pig||type===rock){
      const d=type===pig?.13:r*.33
      normal.set(bed(x-d,z)-bed(x+d,z),2*d,bed(x,z-d)-bed(x,z+d)).normalize()
      if(type===pig&&normal.y<.74)return
      pose.quaternion.premultiply(slope.setFromUnitVectors(up,normal))
      if(type===rock){
        // Sink loose rock into the slope instead of balancing a row of
        // round pebbles on a near-vertical cliff.
        pose.position.addScaledVector(normal,-.21*h)
        pose.scale.y*=.67+.19*normal.y
        pose.scale.z*=.76+.17*cos(3*a)
      }
    }
    pose.updateMatrix()
    const radius=r*(tilt?.94:widths[type]),height=h*heights[type]
    const item={type,x,y,z,r,h,radius,height,colour,matrix:pose.matrix.clone()}
    if(!bins[index])bins[index]=[]
    bins[index].push(item)
    if(plume)stacks.push(item)
  }

  // Follow different seams of rock and fans of debris; neither width nor
  // spacing is tied to a timer. Each band has a different grain and strike.
  const boulder=tint(0x907765),iron=tint(0x674b42),slate=tint(0x98a0a4)
  const chalk=tint(0xc5bd9b),nodules=tint(0x544d49),sulphur=tint(0xf8e6c4)
  function fan(from,to,strike,width,size,colour){
    const end=-transect(to).z
    let z=transect(from).z
    while(-z<end){
      const d=stationDepth(-z)
      const anchor=transect(d,row).x
      const side=strike+width*(.53*sin(.022*z)+.21*cos(.064*z)+.28*(random()-.5))
      const n=5+floor(random()*9)
      const scale=size*(.25+.75*random())
      for(let i=0;i<n;i++){
        const x=anchor+side+4*(random()-.5)
        const r=scale*(.21+.78*random()**2)
        if(abs(x-anchor)<r*1.8+2.8)continue
        const depth=z+5*(random()-.5)
        const h=r*(.31+random()*.77)
        place(rock,x,depth,r,h,colour)
      }
      z-=2.4+(3.21+11*random())*random()
    }
  }
  fan(118,194,-8,5,1.4,chalk)
  fan(322,494,-8,8,1.7,boulder)
  fan(753,811,-7,3,1.23,iron)
  fan(1170,1430,-9,4,2.81,slate)
  fan(1510,1660,6,8,1.4,chalk)
  fan(1820,1940,-11,6,2.17,boulder)
  fan(2310,2710,-10,8,3.2,iron)
  fan(3030,3270,6,8,2.6,boulder)
  fan(3130,3520,-9,6,2.3,slate)
  fan(3650,3900,-8,10,1.62,nodules)
  fan(3960,4120,-6,14,.81,nodules)
  fan(4180,4390,-9,13,1.38,chalk)
  fan(4440,4550,6,9,.79,nodules)
  fan(4660,4840,-9,17,1.71,iron)
  fan(5150,5440,-9,8,1.38,slate)
  fan(5770,6280,-10,3,2.73,iron)
  fan(6610,6940,-8,6,3.5,boulder)
  fan(7140,7510,-5,7,.61,nodules)
  fan(7660,7950,-10,3,2.51,slate)
  fan(8080,8325,-7,8,1.24,chalk)

  // At the spreading ridge a few large active smokers stand among cold
  // chimneys. The ship crosses the cleft, leaving the vents on both sides.
  for(const [z,dx,h] of [[-2443,-7,3.7],[-2486,7,5.4],[-2490,-9,6.5],[-2500,-8,7.6],
    [-2513,-7,5.9],[-2527,-7,8.93],[-2546,-12,8.6],[-2551,6,5.6],[-2571,-13,9.42],
    [-2594,-6,6.2],[-2641,7,3.5]]){
    const anchor=transect(stationDepth(-z),row).x+dx
    for(let i=0;i<12;i++){
      const angle=2.4*i
      const x=anchor+2.6*cos(angle)*sqrt(i/12),s=z+sin(angle)*i*.65
      const tall=i?h*(.25+.56*random()):h
      place(vent,x,s,tall*.194,tall,sulphur,!i||i===5||i===8)
      place(rock,x,s,.38+.17*tall,.19*tall,nodules)
    }
  }
  // Glass sponge patches grow on either side of a silt channel. The
  // narrow end of each tube remains buried even when the bed tilts.
  const ivory=tint(0xfff6df)
  for(let z=-6645;z>-7020;z-=1+random()*3.4){
    const x=transect(stationDepth(-z),row).x
    const dx=(sin(.068*z)>.48?1:-1)*(5.4+2.16*sin(.097*z))
    const size=.32+.46*random()
    const n=4+floor(14*random())
    for(let i=0;i<n;i++){
      const a=x+dx+3.61*(random()-.5),b=z+4.81*(random()-.5)
      const h=size*(.39+.68*random())
      if(abs(x-a)<2.67)continue
      place(sponge,a,b,h,h,ivory)
      if(i%5===0)place(rock,a+.17,b,h*.48,h*.32,nodules)
    }
  }

  // Along this exposed fault the same tube grows obliquely into the
  // current. From above the cross-section reads as a pale, broken seam.
  for(let z=-6771;z>-6841;z-=1.4+.75*random()){
    const x=-41+2.54*sin(.32*z)
    for(let i=0;i<11;i++){
      const a=x+2.1*(random()-.5),b=z+2.2*(random()-.5)
      const h=.52+.79*random()
      place(sponge,a,b,h,h,ivory,false,-.63-.41*random())
    }
  }
  // The long crossing of the plain opens into soft sediment. Sea pigs
  // follow food patches along shallow meanders between dark nodules.
  const pale=tint(0xf5dfed)
  for(const offset of [4270,4420,4660,4730]){
    for(let i=0;i<21;i++){
      const z=-offset-i*2.18
      const x=transect(stationDepth(-z),row).x-6.6+2.63*sin(z*.27)
      const side=1.2+1.7*random()
      for(let j=0;j<17;j++){
        const size=.12+.067*random()
        place(pig,x+side*(random()-.5),z+2.1*(random()-.5),size,size,pale)
      }
    }
  }

  // Broken sandstone shelves step down into a fault. Below the broad
  // plain, opposing rock faces tighten around the open centre channel.
  function fault(start,end,dir,rise,colour){
    let z=transect(start).z
    const far=transect(end).z
    while(z>far){
      const x=transect(stationDepth(-z),row).x
      const h=rise*(.62+.21*sin(.116*z)+.18*random())
      const r=(.81+random()*.57)*sqrt(h)
      const offset=dir*(r*1.48+3.43+2.69*random())
      place(spur,x+offset,z,r,h,colour)
      if(random()>.63)place(spur,x+offset*1.47,z-2.49,r*.86,h*.55,colour)
      z-=r*(.9+random()*1.65)
    }
  }
  fault(1340,1510,-1,8,chalk)
  fault(3410,3480,-1,12,sulphur)
  fault(3520,3620,1,16,boulder)
  fault(4230,4300,-1,7,slate)
  fault(4640,4710,-1,5.6,chalk)
  fault(5690,6000,-1,19,sulphur)
  fault(5900,6400,1,29,iron)
  fault(6240,6530,-1,13,slate)
  fault(7300,7430,-1,9,boulder)
  fault(7480,7760,1,17,slate)

  // Bound the GPU buffers by the largest nine adjacent sections the
  // visibility pass can visit. No growth when returning to another bank.
  const mineral=substrate(),reachBins=4
  const counts=bins.map(bin=>{
    const tally=widths.map(()=>0)
    for(const item of bin)tally[item.type]++
    return tally
  })
  function batch(name,type,geometry,material=mineral){
    let peak=0,count=0
    for(let i=0;i<counts.length;i++){
      count+=(counts[i]?.[type]||0)-(counts[i-2*reachBins-1]?.[type]||0)
      peak=max(peak,count)
    }
    const mesh=new T.InstancedMesh(geometry,material,peak)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,slate)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return mesh
  }
  const fields=[
    batch('坡脚 · 砾石与铁锰结核',rock,gravel()),
    batch('深海平原 · 玻璃海绵林',sponge,tube(),new T.MeshPhongMaterial({vertexColors:true,shininess:15})),
    batch('热泉 · 矿物烟囱群',vent,chimney()),
    batch('海沟 · 层状断崖',spur,outcrop()),
    batch('软泥底 · 海猪群',pig,seaPig(),walking(clock))
  ]
  const plume=smoke(root,stacks,clock,light)
  function top(x,z){
    let y=-Infinity
    const k=slot(z)
    for(let i=k-1;i<=k+1;i++){
      const bin=bins[i]
      if(!bin)continue
      for(const a of bin){
        const dx=abs(x-a.x),dz=abs(z-a.z)
        const r=a.radius
        if(dx>r+.18||dz>r+.18)continue
        const d=sqrt(dx*dx+dz*dz)
        if(d>r+.18)continue
        const edge=a.type===rock?.41*r:a.type===spur?.73*r:r
        y=max(y,a.y+a.height*(1-smoothstep(d,edge,r+.18)))
      }
    }
    return y
  }
  function update(eye,axis,cone){
    for(const mesh of fields)mesh.count=0
    const k=slot(eye.z)
    plume.visible=false
    for(let i=k-reachBins;i<=k+reachBins;i++){
      const bin=bins[i]
      if(!bin)continue
      for(const a of bin){
        const x=a.x-eye.x,y=a.y+.46*a.height-eye.y,z=a.z-eye.z
        const d2=x*x+y*y+z*z
        if(d2>62*62)continue
        if(a.type===vent)plume.visible=true
        // Test the enclosing sphere, including the top of a tall outcrop.
        // A tiny animal need not be drawn from the opposite canyon wall.
        if((a.type===pig&&d2>30*30)||(a.type===sponge&&d2>43*43))continue
        const radius=a.radius+.65*a.height
        if(x*axis.x+y*axis.y+z*axis.z+radius<cone*sqrt(d2))continue
        const mesh=fields[a.type],idx=mesh.count++
        mesh.setMatrixAt(idx,a.matrix)
        mesh.setColorAt(idx,a.colour)
      }
    }
    for(const mesh of fields){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,attr.itemSize*mesh.count)
        attr.needsUpdate=true
      }
    }
  }
  return {top,update}
}
