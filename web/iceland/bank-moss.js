// Wet cushions sample the fitted undercut at 1/72 m. The skirt dips
// inside the solid basalt so that there are no open edges to fly under.
import {MathUtils} from 'three'
import {random} from '../outside-art.js'
import {inflateMap} from './decode.js'
import growth from './bank-moss.json'

const {clamp}=MathUtils

export function bankMoss(xyz,weather,indices){
  const {height:h,width:w,step,n,bytes}=growth
  const samples=w*h
  const raw=inflateMap(bytes)
  if(raw.length!==4*samples)throw Error('Upper bank cover chart')
  const vertex=new Int32Array(samples).fill(-1)
  const y=growth.h
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i,tip=raw[k]+256*raw[k+samples]
    if(!tip)continue
    vertex[k]=xyz.length/3
    xyz.push(-1-tip/500,y+step*j,n+step*i)
    weather.push(raw[k+3*samples]/255,0,raw[k+2*samples]/255,288)
  }
  for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
    const k=j*w+i,a=vertex[k],b=vertex[k+1],c=vertex[k+w],d=vertex[k+w+1]
    if(Math.min(a,b,c)>=0)indices.push(a,b,c)
    if(Math.min(b,c,d)>=0)indices.push(c,b,d)
  }
  // Hang slender interleaved strands only from downward steps on the
  // measured face. Each root is a vertex of the mat. Local width and
  // hanging lengths are inferred from the low-water exposure.
  const pick=random(627317),ends=new Uint8Array(w*h)
  for(let j=10;j<h-3;j++)for(let i=2;i<w-2;i++){
    const k=j*w+i,v=vertex[k]
    if(v<0||vertex[k+1]<0||vertex[k-w]<0||vertex[k+w]<0||vertex[k-1]<0)continue
    const x=xyz[3*v],u=xyz[3*v+1],z=xyz[3*v+2],pigment=weather[4*v+2]
    if(z< -12.73||z> -11.39||u<12.8||u>16.19||pigment<.47||x> -2.08)continue
    const rim=xyz[3*vertex[k-w]]-x
    if(rim<.003||ends[k]||pick()>.053*clamp(.32+rim*18,0,1))continue
    for(let t=1;t<=10;t++)for(let a=-1;a<=1;a++)ends[k+t*w+a]=1
    const length=Math.min(u-12.14,.053+pick()**2*.28+(z> -12.21&&pick()<.11?.44:0))
    const radius=.0051+.012*pick()**1.7
    const drift=.007+.045*pick(),spin=pick()*6.28
    const shade=.31*weather[4*v]+.23+.31*pick()
    const curl=.28*(pick()-.36)
    const turns=Math.max(4,Math.ceil(length/.047))
    let prev=xyz.length/3
    for(let a=0;a<=turns;a++){
      const t=a/turns,drop=t*length
      const arc=1-Math.exp(-drop*33)
      const left=x+.004-arc*(drift+.012*Math.cos(12*drop+spin)+.019*Math.sin(drop*7+spin))
      const north=z+.027*drop+.016*Math.sin(drop*13+spin)*arc+.099*curl*arc*arc
      const b=xyz.length/3
      const taper=radius*(1.06-.81*t)*(.56+.76*pick())
      const lum=shade*(.77+.39*pick())
      for(let c=0;c<4;c++){
        const angle=spin+Math.PI*.5*c-.73*t
        xyz.push(left+taper*Math.cos(angle),u-drop,north+taper*Math.sin(angle))
        weather.push(lum,1,.87,288+t)
        if(a){
          const e=(c+1)%4
          indices.push(prev+c,prev+e,b+c,b+c,prev+e,b+e)
        }else{
          indices.push(v,b+c,b+(c+1)%4)
        }
      }
      prev=b
    }
  }
}


// World-space projections keep fine strands vertical as the observer circles the falls.
export const dampMoss=`
  if(cliff>8.5){
    vec2 span=vec2(.77*p.z-.62*p.x,p.y);
    float close=1.-smoothstep(.009,.051,max(fwidth(span.x),fwidth(span.y)));
    vec3 weights=n*n;
    vec3 clump=cushion(p.zy*.72)*weights.x+cushion(p.xz*.73)*weights.y+cushion(p.xy*.74)*weights.z;
    vec2 uv=span+.017*clump.rg;
    vec3 tips=cushion(p.zy*1.96+.025*clump.rg)*weights.x+cushion(p.xz*1.73)*weights.y+cushion(p.xy*1.57+.02*clump.rg)*weights.z;
    vec3 lower=cushion(mat2(.82,-.59,.59,.82)*span*.47);
    vec4 wet=texture2D(waves,span*vec2(.75,.11)+.031*clump.rg);
    float draw=1.-smoothstep(-12.47,-11.46,p.z);
    float runoff=smoothstep(-12.57,-11.52,p.z);
    float thin=noise(vec2(70.*span.x+.43*wet.b,span.y*2.1)+.38*tips.rg);
    float drag=noise(vec2(41.1*span.x+.8*clump.r-.27*span.y,span.y*2.74));
    float drowned=smoothstep(.18,.47,runoff)*smoothstep(.28,.63,drag+.17*(clump.b-.39));

    float crown=.43*clump.b+.21*tips.b+.36*lower.b-.5;
    float stalk=noise(uv*vec2(48.7,3.87)+.8*lower.rg)-.5;
    float needle=noise(uv*vec2(143.,48.)+tips.rg)-.5;
    float cut=clamp(.33+.76*v.x+.13*n.y+.94*crown+.14*stalk+.13*(drag-.5)+.088*needle*close,.031,1.21);
    vec3 stone=jointStone(p,n,1.,.117)*.61;
    float leaf=smoothstep(.191,.701,v.z+.76*crown+.34*(wet.a-.5)+.41*stalk);
    vec3 model=mix(vec3(.012,.032,.007),vec3(.317,.315,.041),smoothstep(.14,.921,cut));
    float detail=clamp(.94+2.33*crown+.54*stalk+.12*draw+.42*needle*close,.083,2.57);
    vec3 leaves=pastureTint(model)*(detail*cut);
    vec3 own=mix(stone,leaves,leaf);
    own=mix(own,vec3(.011,.023,.018)*(.74+.41*thin),drowned*.57);
    vec3 damp=normalize(n+vec3(tips.r-.5,lower.g-.5,tips.g-.5)*1.57+.87*vec3(clump.r-.5,stalk,clump.g-.5));
    if(v.y>.5){
      float root=smoothstep(.0,.17,v.w);
      damp=normalize(n+.43*vec3(clump.r-.5,stalk,tips.r-.5));
      own=pastureTint(mix(vec3(.027,.053,.006),vec3(.236,.251,.031),v.x))*detail*(.64+.51*root);
    }
    vec3 light=surface(own,damp,.73);
    vec3 rain=reflect(ray,damp);
    float sheen=pow(1.-clamp(-dot(ray,damp),.0,1.),3.);
    vec3 col=light*(.79+.53*v.x)+mist(rain)*(.004+.121*sheen)*(.57+.45*leaf);
    float rivulet=smoothstep(.57,.92,thin+.13*wet.g)*runoff;
    float lane=noise(vec2(11.1*span.x,4.4*span.y+2.1*seconds));
    col+=surface(vec3(.84,.94,.84),damp,.69)*rivulet*(.019+.158*lane*lane)*(.213+drowned);
    if(v.y>.5)col+=mist(rain)*(.08+.13*sheen)*smoothstep(.67,.98,v.w)*(.14+.56*thin);
    gl_FragColor=vec4(air(col,ray,dist),1.);
    #include <colorspace_fragment>
    return;
  }
`
