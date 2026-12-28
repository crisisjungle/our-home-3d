// Same plane, same elevation as the survey under the southern cafe row.
// The edge of the 603 apron is shared. The outer bound follows the
// south end of the lane grid used by fabric/eastSquare.js.
import * as T from 'three'
import {axes} from './frame.js'
const {ShapeUtils,Vector2}=T
function square(u,v){
  return [742.21+.310723*u-.950501*v,-126.66+.950501*u+.310723*v]
}
const boundary=[
  axes[5].plan(.013,-.206),axes[5].plan(axes[5].w,-.206),
  axes[0].plan(axes[0].w,-.217),axes[1].plan(axes[1].w,-.214),
  axes[2].plan(axes[2].w,-.208),axes[3].plan(axes[3].w,-.195),
  axes[4].plan(.015,-.185),axes[4].plan(axes[4].w,-.17),
  axes[4].plan(axes[4].w,7.1),square(31.4,51.4),[748.83765269,-95.79139926],
  [751.83477581,-86.74835537],[763.06743262,-88.27103667],[776.13190929,-89.7043805],
  axes[5].plan(.008,7.414)
]
const bounds=poly=>[
  Math.min(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1])),
  Math.max(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[1]))
]
function clip(poly,a,b,c){
  if(!poly.length)return poly
  const out=[]
  let prev=poly.at(-1),s=a*prev[0]+b*prev[1]+c
  for(const q of poly){
    const d=a*q[0]+b*q[1]+c
    if((s<0)!==(d<0)){
      const t=s/(s-d)
      out.push(prev.map((v,i)=>v+t*(q[i]-v)))
    }
    if(d>=0)out.push(q)
    prev=q
    s=d
  }
  return out
}

// Use the same ground triangles as the walk query. In particular,
// the shop corner is half a metre higher than the first pointed arch.
export function pavement(b,{position:p,indices:ids}){
  const points=boundary.map(([x,z])=>new Vector2(x,z))
  const parts=ShapeUtils.triangulateShape(points,[]).map(tri=>{
    const poly=tri.map(i=>boundary[i])
    const lines=poly.map(([u,v],i)=>{
      const [x,z]=poly[(i+1)%3]
      return [v-z,x-u,u*z-v*x]
    })
    return {box:bounds(poly),lines}
  })
  const point=i=>[p[i],p[i+2],p[i+1]]
  const xyz=([x,z,y])=>[x,y,z]
  const uv=([x,z])=>[(x-696)*17/1536,(z+99)*17/1248]
  for(let i=0;i<ids.length;i+=3){
    const a=3*ids[i],c=3*ids[i+1],d=3*ids[i+2]
    if(Math.min(p[a],p[c],p[d])>783||Math.max(p[a],p[c],p[d])<696||
       Math.min(p[a+2],p[c+2],p[d+2])> -52||Math.max(p[a+2],p[c+2],p[d+2])< -99)continue
    const tri=[point(a),point(c),point(d)]
    const [x,z,r,t]=bounds(tri)
    for(const {box,lines}of parts){
      if(r<box[0]||t<box[1]||x>box[2]||z>box[3])continue
      let poly=tri
      for(const line of lines)poly=clip(poly,...line)
      for(let j=2;j<poly.length;j++){
        const q=[poly[0],poly[j-1],poly[j]]
        b.face('street',...q.map(xyz),null,1,q.map(uv))
      }
    }
  }
}

function vec(v){return 'vec2('+v.map(a=>a.toFixed(8)).join(',')+')'}
const detail=[
  'vec2 P=streetPoint.xz;',
  'vec2 gradX=dFdx(P),gradY=dFdy(P);',
  'vec3 base=pow(texture2D(map,vMapUv).rgb,vec3(2.2));',
  'vec2 square=mat2(.310723,-.950501,.950501,.310723)*(P-vec2(742.21,-126.66));',
  // Existing west and north fabric fades back to the city colour
  // layer. Use a feather there, away from the measured curbstones.
  'float west=31.4+max(0.,square.y-51.4)*2.105;',
  'float along=dot(P-vec2(714.95,-63.75),vec2(-.7578,.65249));',
  'diffuseColor.a*=smoothstep(west,west+1.765,square.x)*(1.-smoothstep(11.09,12.32,along));',
  'vec2 interval=vec2(368.)/vec2(1536.,1248.);',
  'float patchNo=2.;',
  'vec2 origin=vec2(742.21,-126.66);',
  'vec2 pitch=vec2(5.109,2.598);',
  'vec2 bearing=vec2(.310723,.950501);',
  'float scale=2.64;',
  'if(square.y>19.18 && square.x<37.23-min(3.8,max(0.,square.y-30.)*.237)){',
  '  origin=vec2(0.);bearing=vec2(.02379,-.99972);pitch=vec2(1.98,1.76);patchNo=0.;scale=1.84;',
  '}else if(square.y>3.253 && square.y<17.65 && square.x<41.89-square.y*.269){',
  '  pitch=vec2(2.7);patchNo=1.;scale=1.39;',
  '}',
  // Use the measured alignment of each run. The seams are not
  // parallel to the facade. U grows to the left on the map.
  ...[0,1,5].flatMap((i,j)=>{
    const f=axes[i],s=[.14545291,.0454116,0][j],c=1/Math.hypot(1,s)
    const r=vec([(f.dx-s*f.dz)*c,(f.dz+s*f.dx)*c])
    return [
      '{ vec2 axis='+r+',a='+vec(f.a)+';',
      '  vec2 q=mat2(axis.x,-axis.y,axis.y,axis.x)*(P-a);',
      '  if(q.x>'+['.027','8.722','-.008'][j]+' && q.x<'+['15.18','14.715','22.28'][j]+
        ' && q.y<'+['2.66','5.076','2.62'][j]+'){',
      '    bearing=axis;origin=a;pitch=vec2(1.92);patchNo=1.;scale=1.73;',
      i===5?'    if(q.x<1.38){patchNo=3.;pitch=vec2(2.56,1.05);scale=2.17;}':'',
      '  }',
      i===5?'  else if(q.x>-.008 && q.x<24.31 && q.y<7.6){bearing=axis.yx*vec2(-1.,1.);origin=a;}':'',
      '}'
    ]
  }),
  'mat2 turn=mat2(bearing.x,-bearing.y,bearing.y,bearing.x);',
  'vec2 cell=turn*(P-origin)/pitch;',
  'if(patchNo>1.5)cell.y+=.1823*floor(cell.x);',
  'vec2 uv=(vec2(8.+384.*patchNo,872.))/vec2(1536.,1248.)+interval*fract(cell);',
  'vec3 s=textureGrad(map,uv,turn*gradX*interval/pitch,turn*gradY*interval/pitch).rgb;',
  'float slope=abs(patchNo-2.)<.1?0.:dot(s.gb-.502,vec2(-.246,.437));',
  'float joint=clamp(1.+(s.r-.502)*scale+slope,.148,1.884);',
  'diffuseColor.rgb*=base*mix(1.,joint,1.-smoothstep(48.,119.,distance(cameraPosition,streetPoint)));'
].join('\n')
export function stone(map,night){
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,flatShading:true,transparent:true,depthWrite:false,
    forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-1.25,polygonOffsetUnits:-2})
  m.name='Staroměstské náměstí · pavement'
  m.customProgramCacheKey=()=> 'storch/pavement/1'
  m.onBeforeCompile=s=>{
    s.uniforms.streetNight=night
    s.vertexShader='varying vec3 streetPoint;\n'+s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nstreetPoint=position;')
    s.fragmentShader='varying vec3 streetPoint;uniform float streetNight;\n'+s.fragmentShader
      .replace('#include <map_fragment>',detail)
      .replace('#include <opaque_fragment>',[
        'outgoingLight=.52*outgoingLight+diffuseColor.rgb*mix(vec3(.55),vec3(.032,.048,.09),streetNight);',
        '#include <opaque_fragment>'].join('\n'))
  }
  return m
}
