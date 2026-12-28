import * as T from 'three'
import {batch} from '../outside-art.js'
import {lighting} from './rock-surface.js'

// Two flights of long-tailed terns bank across the open water. The body
// follows the tangent to the orbit; only the outer wing bends with the wind.
export function terns(group,uniforms){
  const b=batch(),white=0xfff6df,ink=0x244260
  b.pebble(0,0,.06,.24,.246,.85,white)
  b.pebble(0,.16,.68,.19,.185,.28,white)
  b.pebble(0,.247,.734,.199,.112,.226,ink)
  b.pebble(0,.118,1.06,.095,.088,.37,0xff9a1d)
  for(const s of [-1,1]){
    const A=[.11*s,.0,.37],B=[1.08*s,.39,.43],C=[2.49*s,.29,-.18],D=[3.11*s,.07,-.82]
    const a=[.09*s,0,-.44],c=[1.21*s,.27,-.52],d=[2.32*s,.16,-.66]
    b.quad(A,B,c,a,white);b.quad(B,C,d,c,0xf9fcff);b.tri(C,D,d,ink)
    b.tri([.12*s,0,-.41],[.51*s,.11,-1.56],[.0,.0,-.74],white)
    b.pebble(.18*s,.184,.779,.033,.033,.031,0x070e16)
  }
  const m=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      uniform float seconds;
      attribute vec3 tint;
      varying vec3 color,p;
      void main(){
        vec3 v=position;
        float span=max(.0,abs(v.x)-.23);
        float phase=.81*float(gl_InstanceID);
        float glide=.5+.5*sin(seconds*1.23+phase);
        float a=(.19+.43*glide)*sin(7.24*seconds+phase*2.-.314*span);
        v.y+=sin(a)*span;
        v.x=sign(v.x)*(abs(v.x)-span*(1.-cos(a)));
        color=tint;
        p=(instanceMatrix*vec4(v,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:lighting+`
      varying vec3 color,p;
      void main(){
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        vec3 c=color*(ambient()+sunColor()*(.24+.76*max(.0,dot(n,sunDir))));
        gl_FragColor=vec4(veil(c,p),1.);
        #include <colorspace_fragment>
      }`
  })
  const birds=new T.InstancedMesh(b.geometry(),m,15)
  birds.name='白尾燕鸥';birds.frustumCulled=false
  birds.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(birds)
  const dummy=new T.Object3D()
  const {sin,cos,hypot,abs,max}=Math
  return time=>{
    const house=uniforms.craft.value
    for(let i=0;i<birds.count;i++){
      const low=i>8,j=low?i-9:i,course=low?-1:1
      const a=time*(low?.113:.146)-j*.123+(low?1.6:-.29)
      const r=(j%2?1:-1)*(9+j*3.32)
      const x=(94+r)*sin(a)*course,z=243+(59+r)*cos(a)
      const y=(low?-96:62)+22*cos(2.*a)+5.*sin(i*4.11+a)
      dummy.position.set(x,y,z)
      // Peel away on approach, leaving the full height of the balloon
      // envelope clear. No bird is a solid obstacle to the pilot.
      const dx=x-house.x,dz=z-house.z,d=max(.01,hypot(dx,dz))
      const vertical=1-T.MathUtils.smoothstep(abs(y-house.y-21),36,58)
      const avoid=vertical*max(0,53.-d)*(1-T.MathUtils.smoothstep(d,29,53))/d
      dummy.position.x+=(d<=.01?.01:dx)*avoid;dummy.position.z+=dz*avoid
      dummy.rotation.set(.19*sin(2.*a),Math.atan2((94+r)*cos(a)*course,-(59+r)*sin(a)),.32*course+.17*sin(a+i),'YXZ')
      dummy.scale.setScalar(.84+.18*sin(i*5.))
      dummy.updateMatrix();birds.setMatrixAt(i,dummy.matrix)
    }
    birds.instanceMatrix.needsUpdate=true
  }
}
