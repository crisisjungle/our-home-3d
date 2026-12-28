import {Vector4} from 'three'

// Log actual foot travel after collision resolution. A swaying camera or
// walking into a wall cannot trigger ripples. A room jump clears old marks.
export function footfalls(){
  const marks=Array.from({length:4},()=>new Vector4(0,0,0,-10))
  let last=null,stride=0,index=0
  const reset=()=>{
    for(const m of marks)m.w=-10
    last=null;stride=index=0
  }
  function walk(root,f,now){
    const p=f?.hike
    if(!root||f?.external&&!p){
      if(last)reset()
      return false
    }
    // On shore the ground renderer uses east-negative X and north-positive
    // Z. In the home pass we can use the player's physical root directly.
    const x=p?-p.e:root.x,y=p?p.floor:root.y,z=p?p.n:root.z
    if(!last||last.hiking!==!!p){reset();last={x,z,hiking:!!p}}
    const dx=x-last.x,dz=z-last.z,d=Math.hypot(dx,dz)
    if(d>.55){reset();return false}
    stride+=d
    if(stride>=.43&&d>0){
      stride%=.43
      const sign=index%2===0?1:-1
      marks[index].set(x+sign*.084*dz/d,y,z-sign*.084*dx/d,now)
      index=(index+1)%marks.length
    }
    last.x=x;last.z=z
    return marks.some(m=>now-m.w<1.35)
  }
  return {marks,walk}
}

export const stepWave=/*glsl*/`
uniform vec4 steps[4];
uniform bool walking;
float footWave(vec3 p){
  float peak=0.;
  for(int i=0;i<4;i++){
    vec4 s=steps[i];
    float t=clock-s.w;
    if(t>1.35)continue;
    vec3 delta=p-s.xyz;
    float r=length(delta.xz)-1.68*t;
    float y=1.-smoothstep(.04,.37,abs(delta.y));
    float ring=exp(-abs(r)*14.)+.41*exp(-abs(r+.18)*19.);
    peak+=ring*y*(1.-smoothstep(.25,1.35,t));
  }
  return peak;
}
`
