import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import sand from './coast_sand_rocks_02-diff.webp'
import grit from './coast_sand_rocks_02-nor_gl.webp'
import stone from './rock_boulder_dry-diff.webp'
import normal from './rock_boulder_dry-nor_gl.webp'

const {sin,cos,abs,PI}=Math,{smoothstep}=T.MathUtils
// The floor falls away beneath the shoal. The outer ridges frame a narrower
// gorge at the bottom. Navigation and geometry share the same height function.
export function bed(x,z){
  const d=smoothstep(-z,22,155),w=abs(x+4*sin(z*.095))
  const ridge=smoothstep(w,21-13*d+2*sin(.26*z),52-24*d+5*sin(.13*z))
  const striation=sin(.32*x+.11*z)+.56*sin(.58*z+.39*x)+.26*cos(x*1.5-z*.7)+.15*sin(z*3+x)
  const mass=19+26*d+9*sin(.11*z)+6*sin(.23*x)+3*sin(.29*z)
  return Math.min(-3,-37-111*d+ridge*mass+striation*(.55+ridge*2.2)+1.6*sin(.12*x+.13*z))
}

export async function rift(scene,random,noise){
  const loader=new T.TextureLoader()
  const [map,normalMap,rock,rough]=await Promise.all([sand,grit,stone,normal].map(url=>loader.loadAsync(url)))
  for(const tex of [map,normalMap,rock,rough]){
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  }
  map.colorSpace=rock.colorSpace=T.SRGBColorSpace
  const floor=new T.PlaneGeometry(216,360,216,360)
  floor.rotateX(-PI/2);floor.translate(0,0,-90)
  const p=floor.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=bed(x,z)
    p.setY(i,y)
    floor.attributes.uv.setXY(i,(x+.49*y)/6,(z+.36*y)/6)
    const c=.62+.15*cos(z*.3+x*.55)+.16*sin(z*.82)
    colors.push(.38*c,.78*c,c)
  }
  floor.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  floor.computeVertexNormals()
  scene.add(new T.Mesh(floor,new T.MeshStandardMaterial({map,normalMap,vertexColors:true})))

  const obstacles=[],dummy=new T.Object3D()
  const shape=new T.IcosahedronGeometry(1,1)
  const a=shape.attributes.position
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=.92+.095*sin(7*x+y)*cos(z*9)+.09*cos(y*13+4*z)
    a.setXYZ(i,x*k,y*k,z*k)
  }
  shape.computeVertexNormals()
  const rocks=new T.InstancedMesh(shape,new T.MeshStandardMaterial({map:rock,normalMap:rough}),1450)
  for(let i=0;i<rocks.count;i++){
    const z=55-288*random(),x=(random()-.5)*128
    const h=bed(x,z),r=.12+random()**3*(abs(x)>17?6:1.15)
    dummy.position.set(x,h-.12*r,z);dummy.scale.set(r,r*(.53+.61*random()),r*.92)
    dummy.rotation.set(random(),random()*6,random());dummy.updateMatrix()
    rocks.setMatrixAt(i,dummy.matrix)
    rocks.setColorAt(i,new T.Color(.45,.68,.78).multiplyScalar(.38+.68*random()))
    if(r>.45)obstacles.push([x,z,h+r*1.16,r*1.15,h-r*1.25])
  }
  scene.add(rocks)
  const vents=new T.Group(),time={value:0},tips=[],spires=[]
  const chimneys=new T.MeshStandardMaterial({map:rock,normalMap:rough,vertexColors:true,side:T.DoubleSide})
  function stack(x,z,h,r){
    const y=bed(x,z)-.5,g=new T.CylinderGeometry(1,1,1,22,24,true)
    const p=g.attributes.position,colors=[]
    let firstGrain
    for(let i=0;i<p.count;i++){
      const u=p.getY(i)+.5,theta=g.attributes.uv.getX(i)*2*PI
      const grain=random()
      if(i%23===0)firstGrain=grain
      const k=r*(.28+.78*(1-u)**2+.045*cos(u*31))*(1+.19*sin(theta*4+u*7)+.17*sin(theta*11+u*15)+.1*(i%23===22?firstGrain:grain))
      p.setXYZ(i,p.getX(i)*k+.18*r*sin(6*u),u*h+.08*sin(theta*7+u),p.getZ(i)*k)
      const c=.51+.27*sin(u*17)+.14*random()
      colors.push(c,c*.86,c*.6)
      g.attributes.uv.setXY(i,theta/PI*2,u*h*.58)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
    g.translate(x,y,z);spires.push(g)
    obstacles.push([x,z,y+h+.3,r*1.15,y])
    if(h>4)tips.push([x,y+h,z])
  }
  const colonies=[[-2,-172,10],[4,-176,6],[-9,-182,8],[7,-196,12],[-5,-208,7]]
  for(const [x,z,h] of colonies){
    stack(x,z,h,2.1)
    for(let i=0;i<12;i++){
      const u=i*2.4,r=1+2.4*random()
      stack(x+r*cos(u),z+r*sin(u),1+random()*h*.58,.4+random()*.94)
    }
  }
  vents.add(new T.Mesh(mergeGeometries(spires),chimneys))
  // Colonies of white tubes with scarlet branchial plumes, rooted in the slope.
  const tube=new T.CylinderGeometry(1,1,1,6,11),pts=tube.attributes.position,tint=[]
  for(let i=0;i<pts.count;i++){
    const u=pts.getY(i)+.5
    const r=u>.76?.42+sin(PI*(u-.76)*3.2)*1.2:1
    pts.setXYZ(i,pts.getX(i)*r+u*u*7+sin(u*7)*.45,u,pts.getZ(i)*r*(u>.76?.39:1))
    tint.push(...(u>.76?[1,.042,.012]:[.83,.75,.56]))
  }
  tube.computeVertexNormals();tube.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  const worms=new T.InstancedMesh(tube,new T.MeshStandardMaterial({vertexColors:true}),1800)
  for(let i=0;i<worms.count;i++){
    const [x,z]=colonies[Math.floor(i/45)%colonies.length]
    const angle=Math.floor(i/45)*1.67,r=2+.04*(i%45)+random()*1.3
    const xp=x+r*cos(angle)+random(),zp=z+r*sin(angle)+random()
    dummy.position.set(xp,bed(xp,zp)-.23,zp)
    dummy.scale.set(.043,.75+random()*1.53,.043)
    dummy.rotation.set(0,random()*6,.24*random());dummy.updateMatrix()
    worms.setMatrixAt(i,dummy.matrix)
  }
  vents.add(worms)
  const xyz=[],ages=[],smoke=new T.BufferGeometry()
  for(const tip of tips)for(let i=0;i<85;i++){xyz.push(...tip);ages.push(i/85)}
  smoke.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  smoke.setAttribute('dataAge',new T.Float32BufferAttribute(ages,1))
  const cloud=new T.Points(smoke,new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{time,field:{value:noise},scale:{value:1}},
    vertexShader:`
      attribute float dataAge;
      uniform float time,scale;
      varying float age,phase,fade;
      void main(){
        phase=position.x+position.y+position.z;
        age=fract(time*.105+dataAge+phase);
        vec3 v=position+vec3(age*(4.+sin(age*14.+time)),age*14.,age*cos(age*12.+phase));
        vec4 p=modelViewMatrix*vec4(v,1.);
        gl_Position=projectionMatrix*p;
        fade=1.-smoothstep(18.,43.,length(p.xyz));
        gl_PointSize=scale*(.84+age*7.)/max(.5,-p.z);
      }`,fragmentShader:`
      uniform sampler2D field;
      varying float age,phase,fade;
      void main(){
        float n=texture2D(field,gl_PointCoord*.59+vec2(age,phase)).r;
        float a=(1.-smoothstep(.06,.48,length(gl_PointCoord-.5)))*smoothstep(.26,.68,n);
        gl_FragColor=vec4(vec3(.013,.03,.046)+.12*n*n,fade*a*.53*(1.-age));
      }`
  }))
  cloud.frustumCulled=false
  vents.add(cloud);scene.add(vents)
  const rim=new T.PointLight(0x47caff,420,40)
  rim.position.set(-4,-136,-178);scene.add(rim)
  function constrain(v,previous){
    v.x=T.MathUtils.clamp(v.x,-58,58);v.z=T.MathUtils.clamp(v.z,-222,42)
    for(const [x,z,top,r,bottom] of obstacles){
      if(v.y<bottom||v.y>top+.45)continue
      const dx=v.x-x,dz=v.z-z,d=Math.hypot(dx,dz)
      if(d>=r+.22)continue
      if(previous.y>=top+.44){v.y=top+.45;continue}
      v.x=x+(r+.22)*dx/(d||1);v.z=z+(r+.22)*dz/(d||1)
    }
    v.y=T.MathUtils.clamp(v.y,bed(v.x,v.z)+1.1,-.9)
  }
  return {constrain,tick(t,camera,height){
    time.value=t;cloud.material.uniforms.scale.value=height*.78
    vents.visible=camera.position.y<-68&&camera.position.z<-84
  }}
}
