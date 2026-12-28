import * as T from 'three'
import tracks from './traces.json'
import {firstLight,finalLight} from './sky.js'

// Track a long exposure through space. Interpolate between measured
// rays with depth compensation for approximately uniform angular speed.
// Three of the tracks show a second, lower and offset, navigation light.
// The light and its glint use the very same world point.
const amber=[1.82,.942,.43],green=[.003,.116,.064],red=[1.05,.027,.08]
const hull=[.021,.014,.007],warm=[.352,.247,.071],cream=[2.67,1.83,1.27]
const patterns={
  A:[[0,0,1,1.36,amber],[-.93,21,1.05,.63,green],[-1.02,30,3.92,6.05,hull],[.02,29,1.05,2.84,warm]],
  B:[[0,0,1,1.82,amber],[1.06,42,1.03,.98,red],[1.54,68,4.38,8,hull]],
  C:[[0,0,1,1.77,cream],[1,46,1.07,1.11,red],[1.61,65,4.85,12,hull],[-.21,66,1.21,7.46,[.119,.089,.009]]],
  D:[[0,0,1,1.35,amber],[-.79,26,1,.64,green],[-1.38,38,4.19,6.13,hull],[-2.74,45,.93,.65,[.168,.092,.043]]],
  F:[[1.13,-12,1,.67,[.422,.187,.083]],[0,0,1,3.6,[1.651,1.342,.393]],[.25,0,.41,3.15,cream],
    [.52,0,.123,3.19,[.04,.101,1.72]],[-.2,13,3.32,4.71,[.063,.034,.007]]],
  G:[[-.96,-24,.64,1.42,amber],[-.92,-4,.69,.89,red],[.12,10,3.68,7,hull],
    [0,0,1,6,[.008,.127,1.91]],[0,0,.966,2.82,[.834,1.84,2.14]],[1.031,3,.233,1.89,[.123,.106,.033]]]
}
// Only the four passes with visible returns across the dark water.
const glimmer={A:[.171,.071,.027],D:[.212,.092,.031],F:[1.115,.804,.186],G:[.009,.068,1.224]}
export function trackPoint(rows,i){
  if(i<rows[0][0]||i>rows.at(-1)[0])return null
  const j=rows.findIndex(p=>p[0]>=i)
  if(j<=0)return rows[0].slice(1)
  const a=rows[j-1],b=rows[j],t=(i-a[0])/(b[0]-a[0])
  const f=t*a[5]/((1-t)*b[5]+t*a[5])
  return a.slice(1).map((v,k)=>T.MathUtils.lerp(v,b[k+1],f))
}

export function passingLights(scene,bank){
  const g=new T.BufferGeometry()
  const v=new T.BufferAttribute(new Float32Array(6*3*16),3)
  const c=new T.BufferAttribute(new Float32Array(6*3*16),3)
  const uv=new T.BufferAttribute(new Float32Array(6*2*16),2)
  g.setAttribute('position',v);g.setAttribute('shade',c);g.setAttribute('coord',uv)
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,forceSinglePass:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec3 tint;
      varying vec2 point;
      attribute vec3 shade;
      attribute vec2 coord;
      void main(){
        point=coord; tint=shade;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying vec2 point;
      void main(){
        float edge=max(0.,abs(point.x)-.895);
        float h=point.y*point.y;
        float glow=(exp(-h*1.34)+.073*exp(-.196*h))*exp(-edge*edge*82.);
        gl_FragColor=vec4(tint,glow);
      }`
  })
  const group=new T.Mesh(g,m)
  group.name='Vltava · 27452 · running lights'
  group.layers.set(1)
  group.visible=false;group.frustumCulled=false
  scene.add(group)
  const sources=[new T.Vector4(),new T.Vector4()]
  const tints=[new T.Vector3(),new T.Vector3()]
  const uniforms={movingLight:{value:sources},movingTint:{value:tints}}
  const vertices=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]
  const eye=new T.Vector3(168.414,7.128,-100.294)
  function update(camera){
    group.visible=false
    for(const s of sources)s.w=0
    if(bank.x===0||camera.userData.calendar!==27452)return
    const weight=bank.x*(1.-T.MathUtils.smoothstep(camera.position.distanceTo(eye),1.,21.))
    if(weight<=0)return
    const now=T.MathUtils.lerp(firstLight,finalLight,bank.y)*30000/1001
    let n=0,k=0
    for(const [name,rows] of Object.entries(tracks)){
      const point=trackPoint(rows,now)
      if(!point)continue
      const [x,y,z,width,depth]=point
      const strength=weight*T.MathUtils.smoothstep(now,rows[0][0],rows[0][0]+1)*
        (1.-T.MathUtils.smoothstep(now,rows.at(-1)[0]-1,rows.at(-1)[0]))
      if(strength===0)continue
      for(const [dx,dy,span,height,colour]of patterns[name]){
        for(const [u,b]of vertices){
          const side=width*(.635*u*span+dx)
          const lift=(height*3.1*b-dy)*depth*.00049442
          v.setXYZ(n,x+.42529*side+.02907*lift,y-.00964*side+.99957*lift,z-.90501*side+.00301*lift)
          c.setXYZ(n,colour[0]*strength,colour[1]*strength,colour[2]*strength)
          uv.setXY(n++,1.27*u,b*3.1)
        }
      }
      // A dark hull interrupts the far reflections even for two
      // passes whose own light returns fall outside the film.
      if(k<sources.length){
        sources[k].set(x,y,z,width*.5)
        tints[k].fromArray(glimmer[name]||[.001,.0004,.0001]).multiplyScalar(strength)
        k++
      }
    }
    if(!n)return
    v.needsUpdate=c.needsUpdate=uv.needsUpdate=true
    g.setDrawRange(0,n)
    group.visible=true
  }
  return {update,uniforms}
}
