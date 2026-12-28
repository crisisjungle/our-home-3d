import * as T from 'three'

export const TAU=Math.PI*2
export const mud=-.5
export const smooth=T.MathUtils.smoothstep
const {sin,cos,PI}=Math
const V=T.Vector3

export function group(parent,name,x=0,y=0,z=0,scale=1) {
  const g=new T.Group()
  g.name=name
  g.position.set(x,y,z)
  g.scale.setScalar(scale)
  parent.add(g)
  return g
}

// The first column is a station along the animal. Hermite interpolation
// keeps transitions between differently spaced cross-sections smooth.
export function profile(rows) {
  return x=>{
    let k=0
    while(k<rows.length-2 && rows[k+1][0]<x)k++
    const a=rows[Math.max(0,k-1)],b=rows[k],c=rows[k+1],d=rows[Math.min(rows.length-1,k+2)]
    const span=c[0]-b[0],t=T.MathUtils.clamp((x-b[0])/span,0,1)
    return b.slice(1).map((start,i)=>{
      const j=i+1,delta=c[j]-start
      const p=(c[j]-a[j])*span/(c[0]-a[0]),q=(d[j]-b[j])*span/(d[0]-b[0])
      return start+t*(p+t*(3*delta-2*p-q+t*(p+q-2*delta)))
    })
  }
}

// All appendages that share a skin and motion field use one indexed mesh.
// Colour is linear after decoding the hex swatch. Each cell can be shaded
// independently (e.g. ventral countershading, a darker fin root).
export class Tissue {
  xyz=[]
  rgb=[]
  indices=[]
  tint=new T.Color()
  // callback(u,v) -> [x,y,z,sRGB colour,local brightness]
  grid(sides,rows,point,wrap=true,flip=false) {
    const width=wrap?sides:sides+1,first=this.xyz.length/3
    for(let y=0;y<=rows;y++)for(let x=0;x<width;x++) {
      const [px,py,pz,color,tone=1]=point(x/sides,y/rows)
      this.xyz.push(px,py,pz)
      const c=this.tint.set(color)
      this.rgb.push(c.r*tone,c.g*tone,c.b*tone)
      if(y===0||x>=sides)continue
      const a=first+(y-1)*width+x,b=x+1===width?a+1-width:a+1,c0=a+width,d=b+width
      if(flip)this.indices.push(a,b,c0,c0,b,d)
      else this.indices.push(a,c0,b,c0,d,b)
    }
  }
  oval([x,y,z],[w,h,d],color,sides=14,tilt=0,spin=0,tone=1) {
    const C=cos(tilt),S=sin(tilt),a=cos(spin),b=sin(spin)
    this.grid(sides,Math.max(4,Math.ceil(sides*.62)),(u,v)=>{
      const r=sin(PI*v),X=-w*cos(PI*v),Y=h*r*sin(TAU*u),Z=d*r*cos(TAU*u)
      return [x+(C*X-S*Y)*a+Z*b,y+S*X+C*Y,z+Z*a-(C*X-S*Y)*b,color,tone]
    })
  }
  // A parallel-transport frame prevents thin filaments from flipping when
  // their tangent passes through a vertical or horizontal orientation.
  strand(points,radii,color,sides=7,count=(points.length-1)*3,tone=1) {
    const nodes=points.map(p=>new V(...p))
    const path=new T.CatmullRomCurve3(nodes)
    const p=new V(),n=new V(),b=new V(),t=new V()
    let r
    this.grid(sides,count,(u,v)=>{
      if(u===0) {
        path.getPoint(v,p)
        path.getTangent(v,t)
        if(v===0) n.set(0,Math.abs(t.y)<.9?1:0,Math.abs(t.y)<.9?0:1)
        b.crossVectors(t,n).normalize()
        n.crossVectors(b,t).normalize()
        if(typeof radii==='number')r=radii
        else{
          const f=v*(radii.length-1),i=Math.min(radii.length-2,Math.floor(f))
          r=radii[i]+(radii[i+1]-radii[i])*(f-i)
        }
      }
      const A=r*cos(u*TAU),B=r*sin(u*TAU)
      return [p.x+A*n.x+B*b.x,p.y+A*n.y+B*b.y,p.z+A*n.z+B*b.z,color,tone]
    },true,true)
  }
  mesh(parent,name,{shine=34,specular=0x373b43,opacity=1,soft=.12,pattern='',relief='',finish='',flex='',time,order=0,side=T.DoubleSide}={}) {
    const shape=new T.BufferGeometry()
    shape.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    shape.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    shape.setIndex(this.indices)
    shape.computeVertexNormals()
    shape.computeBoundingSphere()
    if(flex)shape.boundingSphere.radius*=1.5
    const mat=new T.MeshPhongMaterial({
      vertexColors:true,shininess:shine,specular,side,
      transparent:opacity<1,opacity,depthWrite:opacity>=.91
    })
    mat.forceSinglePass=true
    // Flex ray strips and skin with the same displacement, including the
    // normal field. Fixed t produces the same pose at any frame rate.
    const key=['hadal',soft,pattern,relief,finish,flex].join('/')
    mat.customProgramCacheKey=()=>key
    mat.onBeforeCompile=shader=>{
      if(time)shader.uniforms.bioTime=time
      const declarations='varying vec3 bioSurface;\n'+(time?'uniform float bioTime;\n':'')
      const deformation=flex?'vec3 flexPoint(vec3 p){'+flex+'\nreturn p;}\n':''
      shader.vertexShader=declarations+deformation+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nbioSurface=position;\n'+(flex?'transformed=flexPoint(position);\n':'')
      )
      if(flex)shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        if(dot(objectNormal,objectNormal)<1.e-8)objectNormal=vec3(0.,1.,0.);
        vec3 u0=normalize(cross(objectNormal,abs(objectNormal.y)>.88?vec3(1.,0.,0.):vec3(0.,1.,0.)));
        vec3 v0=cross(objectNormal,u0);
        vec3 p0=flexPoint(position);
        vec3 n0=cross(flexPoint(position+.0004*u0)-p0,flexPoint(position+.0004*v0)-p0);
        if(dot(n0,n0)>1.e-17)objectNormal=normalize(n0);
      `)
      shader.fragmentShader=declarations+`
        float pigmentHash(vec3 q){
          q=fract(q*vec3(.1017,.113,.097));
          q+=dot(q,q.yzx+17.813);
          return fract((q.x+q.z)*q.y);
        }
        float pigment(vec3 q){
          vec3 k=floor(q),s=fract(q);
          s=s*s*(3.-2.*s);
          vec2 w=vec2(0.,1.);
          return mix(mix(mix(pigmentHash(k),pigmentHash(k+w.yxx),s.x),
                         mix(pigmentHash(k+w.xyx),pigmentHash(k+w.yyx),s.x),s.y),
                     mix(mix(pigmentHash(k+w.xxy),pigmentHash(k+w.yxy),s.x),
                         mix(pigmentHash(k+w.xyy),pigmentHash(k+w.yyy),s.x),s.y),s.z);
        }
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        {
          vec3 p=bioSurface;
          ${pattern}
        }
      `).replace('#include <opaque_fragment>',`
        {
          vec3 p=bioSurface;
          float fresnel=max(0.,1.-abs(dot(normalize(vViewPosition),normal)));
          outgoingLight+=diffuseColor.rgb*${soft.toFixed(4)}*(.28+fresnel*fresnel);
          ${finish}
        }
        #include <opaque_fragment>
      `)
      if(relief)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        {
          // Height and surface derivatives are in the same local frame.
          // Only the final normal is in view space. No texture or UV seam.
          vec3 p=bioSurface;
          float height=0.,visibility=1.;
          ${relief}
          vec3 sx=normalize(dFdx(-vViewPosition)),sy=normalize(dFdy(-vViewPosition));
          vec3 a=cross(sy,normal),b=cross(normal,sx);
          float d=dot(sx,a);
          vec3 gradient=a*dFdx(height)/max(.00001,length(dFdx(p)))+
                        b*dFdy(height)/max(.00001,length(dFdy(p)));
          if(abs(d)>.002)normal=normalize(abs(d)*normal-sign(d)*gradient*visibility);
        }
      `)
    }
    const mesh=new T.Mesh(shape,mat)
    mesh.name=name
    mesh.renderOrder=order
    parent.add(mesh)
    return mesh
  }
}

// A contact patch remains anchored in the mud even when a fin pushes the
// body upwards. Transparent, feathered geometry keeps the seabed visible.
export function shadow(parent,x,y,z,w,d,strength=.52) {
  const s=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    uniforms:{shade:{value:strength}},
    vertexShader:`varying vec2 radius;
    void main(){
      radius=position.xy;
      vec4 point=vec4(position,1.);
      #ifdef USE_INSTANCING
        point=instanceMatrix*point;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*point;
    }`,
    fragmentShader:`varying vec2 radius;uniform float shade;
    void main(){gl_FragColor=vec4(.02,.045,.07,shade*pow(max(0.,1.-dot(radius,radius)),2.6));}`
  }))
  s.name='海床接触阴影'
  s.position.set(x,y,z)
  s.scale.set(w,d,1)
  s.rotation.x=-Math.PI/2
  s.renderOrder=-2
  parent.add(s)
  return s
}
