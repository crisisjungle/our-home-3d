import * as T from 'three'
import image from './avenue.webp'
import survey from './avenue.json'

// Retain the actual street vertices including their height and normals.
// This second colour pass over a small subset needs no extra texture unit
// in Prague's shared terrain material. It does not change walking height.
export async function avenue(parent,prague){
  const [x0,z0]=survey.origin,[a,b]=survey.axis
  const [l,t,w,h]=survey.box
  const terrain=prague.group.getObjectByName('Praha · terrain')
  const {attributes:{position:p,normal:n},index}=terrain.geometry
  const positions=[],uv=[],normals=[],indices=[],remap=new Map()
  function append(i){
    if(!remap.has(i)){
      remap.set(i,positions.length/3)
      const x=p.getX(i),z=p.getZ(i)
      const u=a*(x-x0)+b*(z-z0),v=-b*(x-x0)+a*(z-z0)
      positions.push(x,p.getY(i),z)
      if(n)normals.push(n.getX(i),n.getY(i),n.getZ(i))
      uv.push(((u-2)*20-l+.5)/w,(v*20-t+.5)/h)
    }
    indices.push(remap.get(i))
  }
  const ids=index.array
  for(let i=0;i<ids.length;i+=3){
    const j=ids[i],k=ids[i+1],s=ids[i+2]
    if(Math.min(p.getX(j),p.getX(k),p.getX(s))>348||Math.max(p.getX(j),p.getX(k),p.getX(s))<309||
       Math.min(p.getZ(j),p.getZ(k),p.getZ(s))> -331||Math.max(p.getZ(j),p.getZ(k),p.getZ(s))< -413)continue
    append(j);append(k);append(s)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  if(n)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  else g.computeVertexNormals()
  g.computeBoundingSphere()
  const atlas=await new T.TextureLoader().loadAsync(image)
  atlas.flipY=false;atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=12
  const material=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide,transparent:true,
    depthWrite:false,alphaTest:.003,polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-.5})
  material.forceSinglePass=true
  material.onBeforeCompile=shader=>{
    shader.uniforms.streetBox={value:new T.Vector4(l-.5,t-.5,w,h)}
    shader.uniforms.streetGradient={value:new T.Vector4(...survey.fit[0])}
    shader.uniforms.streetStart={value:new T.Vector4(...survey.fit[1])}
    shader.fragmentShader='uniform vec4 streetBox, streetGradient, streetStart;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        // The inset lines and their highlights follow the measured tram
        // tracks. Fade below the resolution of the source 5 cm pixels.
        vec2 q=vMapUv*streetBox.zw+streetBox.xy;
        vec4 lines=abs(q.y-(streetGradient*q.x+streetStart));
        float d=min(min(lines.x,lines.y),min(lines.z,lines.w));
        float fw=max(.09,fwidth(q.y));
        float strength=(1.-smoothstep(.83,3.72,fw))*smoothstep(288.,392.,q.x);
        float inside=1.-smoothstep(.46-fw*.53,.77+fw*.46,d);
        float rim=1.-smoothstep(.19,.62+fw*.38,abs(d-.94));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.043,.044,.046),strength*.67*inside);
        diffuseColor.rgb+=strength*.082*rim;
      `)
  }
  const mesh=new T.Mesh(g,material)
  mesh.name='17. listopadu · tramway'
  mesh.renderOrder=-1
  parent.add(mesh)
}
