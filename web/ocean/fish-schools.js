import * as T from 'three'
import {form,turn,swim} from './fish-form.js'
import {species,anatomy} from './fish-shapes.js'
import {scales} from './fish-skin.js'

const {sin,cos,hypot,sqrt}=Math
const {smoothstep}=T.MathUtils

// The smallest chromis slip into gaps in the branching coral. Derive a
// clearance surface from the actual colony once, instead of a solid sphere.
// A 2 cm lattice and a pair of sweeps soften the approach to each branch.
export function coralTips(root){
  const points=root.getObjectByName('礁盘与活珊瑚')?.geometry?.attributes.position
  if(!points)return null
  const n=328,x0=-3.32,z0=-5.25
  const y=new Float32Array(n*n).fill(-.58)
  for(let i=0;i<points.count;i++){
    const x=Math.round((points.getX(i)-x0)*50),z=Math.round((points.getZ(i)-z0)*50)
    if(x<0||z<0||x>=n||z>=n)continue
    const p=x+n*z
    y[p]=Math.max(y[p],points.getY(i)+.012)
  }
  for(const step of [1,n])for(let j=0;j<n;j++){
    const a=step===1?j*n:j
    for(let i=1;i<n;i++){
      const k=a+i*step
      y[k]=Math.max(y[k],y[k-step]-.014)
    }
    for(let i=n-2;i>=0;i--){
      const k=a+i*step
      y[k]=Math.max(y[k],y[k+step]-.014)
    }
  }
  return (x,z)=>{
    const u=(x-x0)*50,v=(z-z0)*50
    if(u<0||u>=n-1||v<0||v>=n-1)return -.58
    const i=Math.floor(u),j=Math.floor(v),a=i+n*j,b=a+n
    return T.MathUtils.lerp(T.MathUtils.lerp(y[a],y[a+1],u-i),T.MathUtils.lerp(y[b],y[b+1],u-i),v-j)
  }
}

// A school follows a common curved streamline. Each member has its own
// transverse offset and lags the turn according to its position in the line.
// The analytic derivative keeps the orientation repeatable when seeking.
export function school(root,clock,random,neighbours,name,n,center,reach,scatter,speed,phase,span=4,scale=1,canopy=null){
  const s=species[name]
  const fish=new T.InstancedMesh(anatomy(s,false),scales(name,clock),n)
  fish.name=s.name+' · 鱼群';fish.frustumCulled=false
  fish.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(fish)
  const pose=new T.Object3D(),c=new T.Vector3(),away=new T.Vector3()
  const [cx,cy,cz]=center,[rx,ry,rz]=reach,[width,height,depth]=scatter
  const members=Array.from({length:n},(_,i)=>{
    const theta=i*2.39996323+random()*.2,radial=sqrt((i+.5)/n)
    const along=(random()+random()-1)
    return {a:along*span+phase,x:along*width,y:height*radial*sin(theta),z:depth*radial*cos(theta),
      seed:random()*turn,side:random()*.059+.014,size:s.length*scale*(.61+random()*.41),
      centre:new T.Vector3(),speed:new T.Vector3(),roll:0}
  })
  return (t,camera)=>{
    if(camera)c.copy(camera.position)
    else c.setScalar(0)
    for(const p of members){
      const wave=t*speed+p.a+.094*sin(p.seed+t*.47)
      const rate=speed+.094*.47*cos(p.seed+t*.47)
      const drift=t*1.31+p.seed,side=p.side
      const x=cx+p.x+rx*sin(wave)+side*sin(drift)
      const y=cy+p.y+ry*sin(2*wave+.4)+side*cos(drift*.75)
      const z=cz+p.z+rz*cos(wave)+side*sin(drift*.8)
      const dx=rx*cos(wave)*rate+side*1.31*cos(drift)
      const dy=ry*2*rate*cos(2*wave+.4)-side*.98*sin(drift*.75)
      const dz=-rz*rate*sin(wave)+side*1.048*cos(drift*.8)
      p.centre.set(x,y,z)
      p.speed.set(dx,dy,dz);p.roll=.21*cos(wave)+.105*sin(drift)
      const distance=hypot(x-c.x,y-c.y,z-c.z)
      if(distance<.65){
        away.subVectors(p.centre,c).normalize()
        p.centre.addScaledVector(away,.42*(1-smoothstep(distance,.15,.65)))
      }
      // The close-up subjects keep their paths. The school opens a lane,
      // easing the outer edge so the change is gradual as a subject arrives.
      for(const {focus,radius} of neighbours){
        const pad=radius+p.size*.58
        const d=away.subVectors(p.centre,focus.position).length()
        if(d<pad*1.45){
          const gap=pad*1.08-d
          p.centre.addScaledVector(away,.5*(gap+sqrt(gap*gap+.01*pad*pad))/Math.max(.001,d))
        }
      }
    }
    // One symmetric spacing pass over small nearby schools. All positions
    // start from this frame's streamlines, never from the previous frame.
    for(let i=0;i<n;i++){
      const a=members[i]
      for(let j=0;j<i;j++){
        const b=members[j],gap=.36*(a.size+b.size)
        const d2=a.centre.distanceToSquared(b.centre)
        if(d2>=gap*gap)continue
        const d=sqrt(d2)
        away.subVectors(a.centre,b.centre).multiplyScalar(.5*(gap-d)/Math.max(.001,d))
        a.centre.add(away);b.centre.sub(away)
      }
    }
    let i=0
    for(const p of members){
      const {x,y,z}=p.centre,v=p.speed
      let height=y,pitch=v.y
      if(canopy){
        const floor=canopy(x,z)+p.size*.51,gap=y-floor,length=sqrt(gap*gap+.0006)
        height=floor+.5*(gap+length)
        const slope=(canopy(x+.14*v.x,z+.14*v.z)-canopy(x-.14*v.x,z-.14*v.z))/.28
        pitch=T.MathUtils.lerp(slope,v.y,.5*(1+gap/length))
      }
      swim(pose,x,height,z,v.x,pitch,v.z,p.roll)
      pose.scale.setScalar(p.size);pose.updateMatrix();fish.setMatrixAt(i++,pose.matrix)
    }
    fish.instanceMatrix.needsUpdate=true
  }
}

function silverBody(near){
  const g=form()
  // A true 3D body is important even at this size. Its dark dorsal face
  // briefly replaces the bright lateral surface as the school banks.
  const shape=near?[[-.32,.021],[-.16,.054],[.12,.084],[.325,.069],[.505,0]]
    :[[-.32,.02],[.107,.085],[.31,.068],[.505,0]]
  g.patch(shape.length-1,near?4:3,(u,v)=>{
    const [x,h]=shape[Math.round(u*(shape.length-1))]
    const a=v*turn+(near?0:Math.PI*.5),l=sin(a)
    return [x,h*l,h*.61*cos(a),l>.52?0x244d61:l<-.58?0xb2c1c8:0xd6edf3]
  })
  g.patch(1,2,(u,v)=>{
    const k=2*v-1
    return [-.314-u*(.072+.12*Math.abs(k)),k*(.019+u*.094),0,0x6a90a0]
  })
  if(near)g.patch(1,1,(u,v)=>[.09-.125*u-.075*v,.066+.068*v*(1-u),0,0x385669])
  return g.geometry()
}

const flow=`
  attribute vec4 shoalLane;
  uniform float schoolTime;
  vec3 shoalCentre(float t,vec4 lane){
    float a=.348*t-.16*lane.x+.195*lane.z+.11*lane.y;
    float s=sin(a),c=cos(a);
    float ripple=sin(.665*lane.x+.37*t+lane.z*.13);
    vec3 p=lane.xyz+vec3(2.09*s,.51*ripple+.24*c,.74*c+.42*ripple);
    p.x+=.084*sin(1.29*t+lane.w);
    p.y+=.056*cos(t*1.06+lane.w)+.037*(p.x+1.)*(p.x+1.);
    p.z+=.1*cos(t*.8+lane.w);
    // Fold the lower edge above the reef without a hard cutoff.
    float clearance=-.58+.44*smoothstep(.45,1.6,p.x);
    float gap=p.y-clearance;
    p.y=clearance+.5*(gap+sqrt(gap*gap+.11));
    vec3 diff=p+modelMatrix[3].xyz-cameraPosition;
    float dist=length(diff);
    p+=diff*(1.1*(1.-smoothstep(.12,1.62,dist))/max(.001,dist));
    return p;
  }
`

// Subdivide the reef-side shoal into a dense core and looser sunlit rim.
// Moving a few thousand separate JS objects would dwarf the cost of the fish.
export function silverWall(root,clock,random){
  for(const near of [false,true]){
    const n=near?1632:3280
    const body=silverBody(near)
    const geometry=new T.InstancedBufferGeometry()
    geometry.setIndex(body.index)
    for(const k of ['position','normal','color'])geometry.setAttribute(k,body.attributes[k])
    const lanes=new Float32Array(4*n)
    for(let i=0;i<n;i++){
      const a=i*2.399963,t=(random()+random()+random()-1.5)*.67
      const r=sqrt(random()*Math.max(0,1-t*t))
      // Keep a few scattered stragglers while packing the interior. Vary
      // the cross-section along the spine to avoid a flat sheet from above.
      const edge=near?1:.52+.48*r*r
      const x=near?-1.39+t*4.18:-2.02+t*(3.06+2.61*t*t)
      const y=(near?.53:.627)+(near?.897:.76*edge)*r*sin(a)+.05*random()
      const z=(near?-3.28:-4.946)+(near?.839:edge*(.93+.26*sin(2.1*x)))*r*cos(a)
      lanes.set([x,y,z,random()*turn],4*i)
    }
    geometry.setAttribute('shoalLane',new T.InstancedBufferAttribute(lanes,4))
    geometry.instanceCount=n
    const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xe9f9fb,shininess:52})
    mat.customProgramCacheKey=()=>near?'silver-rim':'silver-core'
    mat.onBeforeCompile=shader=>{
      shader.uniforms.schoolTime=clock
      shader.vertexShader=flow+shader.vertexShader
        .replace('#include <beginnormal_vertex>',`
          #include <beginnormal_vertex>
          vec3 origin=shoalCentre(schoolTime,shoalLane);
          vec3 delta=origin-shoalCentre(schoolTime-.083,shoalLane);
          vec3 head=normalize(delta+vec3(.00001,0.,0.));
          float roll=delta.z*6.+.18*sin(shoalLane.w+schoolTime*1.2);
          vec3 side=normalize(cross(head,vec3(0.,1.,.006)));
          vec3 up=cross(side,head);
          vec3 rotated=side*cos(roll)+up*sin(roll);
          mat3 schoolBasis=mat3(head,cross(rotated,head),rotated);
          objectNormal=schoolBasis*objectNormal;
        `)
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float tail=max(0.,.16-position.x);
          transformed.z+=.21*tail*tail*sin(18.57*schoolTime+shoalLane.w+position.x*6.);
          float size=${near?'.134':'.146'}+.04*fract(shoalLane.w*47.);
          transformed=origin+schoolBasis*transformed*size;
          float glint=pow(abs(dot(rotated,normalize(cameraPosition-modelMatrix[3].xyz-origin))),8.);
          float light=mix(.37,1.21,glint)*(.75+.25*fract(shoalLane.w*7.));
          // The core receives less skylight than the turning edge.
          vec3 core=(shoalLane.xyz-vec3(-2.02,.64,-4.946))*vec3(.44,1.37,1.28);
          light*=.27+.73*smoothstep(.25,1.26,length(core));
          vColor.rgb*=light;
        `)
    }
    const m=new T.Mesh(geometry,mat)
    m.frustumCulled=false;m.name=near?'沙丁鱼 · 亮边':'沙丁鱼 · 银墙';root.add(m)
  }
  // Track the volume between the two schools, using the average lane
  // in shoalCentre. This keeps the reef visible below as the fish turn.
  const focus=new T.Object3D(),shadow=root.userData.shoalShadow
  root.add(focus)
  function centre(point,t,x,z){
    const a=.348*t-.16*x+.195*z+.07,ripple=sin(.665*x+.37*t+.13*z)
    point.set(x+2.09*sin(a),.64+.51*ripple+.24*cos(a),z+.74*cos(a)+.42*ripple)
  }
  return {focus,label:'俯看沙丁鱼群',radius:1.65,elevation:1.15,azimuth:-.3,tick(t){
    centre(focus.position,t,-1.91,-4.48)
    if(shadow){
      for(let i=0;i<3;i++)centre(shadow[i],t,-3.16+1.14*i,-4.946)
      centre(shadow[3],t,-1.39,-3.28)
    }
  }}
}
