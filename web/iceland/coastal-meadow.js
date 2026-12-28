// Low coastal ground west of the mountain. No additional texture sample.
// Compare the midsummer strips and autumn sky separately at these sites.
import * as T from 'three'
import {inflateMap} from './decode.js'
import area from './coastal-meadow.json'

const {e,n,nx,ny,step}=area
const bytes=inflateMap(area.field)
if(bytes.length!==nx*ny*2)throw Error('Invalid coastal meadow survey')

// The field uses the same two triangles and the same moving light as the
// existing coast. Interpolate stitched vertices, including 10 m beach cells.
function sample(x,y,channel){
  const u=Math.floor(x),v=Math.floor(y),i=2*(v*nx+u)+(channel>>1),shift=4*(channel&1)
  const a=(bytes[i]>>shift)&15,b=(bytes[i+2]>>shift)&15
  const c=(bytes[i+2*nx]>>shift)&15,d=(bytes[i+2*nx+2]>>shift)&15
  const f=a+(x-u)*(b-a),g=c+(x-u)*(d-c)
  return Math.round((f+(y-v)*(g-f))*17)
}
const meadowLight=`
  if(coastGrass.x>.003&&pos.y>.39){
    float diffuseCover=coastGrass.x*smoothstep(.4,1.6,pos.y)*smoothstep(.35,.88,norm.y);
    float leaf=coastGrass.y,cut=coastGrass.w;
    float worn=coastGrass.z-.5;
    float straw=noise(.14*vec2(.893*en.x+.45*en.y,-.15*en.x+.297*en.y))-.49;
    float stem=noise(vec2(.64*en.x+.33*en.y,-.061*en.x+.127*en.y))-.51;
    float age=clamp(.32*jointDetail+.156*stem+.12*straw+.87*worn,-.43,.54);
    float blade=clamp(.55+.68*leaf+.287*cut+.75*age,.41,1.66);
    float lift=clamp(1.+.29*cut+.68*worn+.14*stem+.194*straw,.49,1.56);
    float grey=dot(lit,vec3(.29,.57,.14));
    vec3 grass=vec3(.752,1.018,.721)*grey*(.92+.11*blade);
    vec3 turf=mix(lit,grass,.43*leaf)*(.984+.41*age+.056*cut);
    // Autumn light separates cut strips from the cooler wet ground.
    float fen=smoothstep(2760.,2940.,en.y+45.*age)*(1.-smoothstep(3200.,3640.,en.y));
    vec3 faded=mix(vec3(1.25,.814,.797),vec3(1.43,.989,.547),leaf);
    vec3 autumnGrass=mix(lit,grey*faded,.43)*lift*(.87+.11*leaf);
    vec3 fill=vec3(.0194,.005,.00317)*(.784+.29*blade+.263*cut+.57*age);
    float banks=smoothstep(2110.,2410.,en.y);
    float course=dot(en,vec2(.893,.45));
    float fibre=sin(course*2.31)*(.71+.33*stem)*(1.-smoothstep(1.,3.,fwidth(course)));
    float trough=1.-smoothstep(.02,.31,abs(cut-.413)+.071*straw-.08*age);
    float cutFace=.20*fibre*cut-.415*trough*cut*2.1;
    float swale=clamp(.98+.281*worn+cutFace,.63,1.39);
    vec3 cove=vec3(.0039,.0046,.00027)*(1.-smoothstep(2650.,2730.,en.y))*smoothstep(-1120.,-875.,en.x);
    autumnGrass=(autumnGrass+fill+cove)*swale;
    autumnGrass*=mix(vec3(.937,.94,.94),vec3(1.063,1.041,1.025),banks);
    float low=1.-smoothstep(2348.,2450.,en.y);
    autumnGrass*=1.-.13*low;
    float cutLine=1.-smoothstep(.11,.43,abs(fract((course+.54*stem)/30.)-.5)*4.);
    float aftermath=smoothstep(-1290.,-1010.,en.x)*(1.-smoothstep(2530.,2625.,en.y));
    autumnGrass*=1.-.183*cutLine*cut*(.62+.44*stem)-.161*(1.-aftermath)*cut;
    float seaGreen=smoothstep(-1015.,-914.,en.x)*(1.-smoothstep(2634.,2770.,en.y));
    float margin=1.-smoothstep(2520.,2615.,en.y);
    autumnGrass+=seaGreen*vec3(.002,.0012,.0004)*(1.-margin);
    float bankLight=1.-smoothstep(4.,6.4,pos.y);
    autumnGrass*=1.-.18*bankLight;
    vec3 peat=lit*vec3(.645,.538,.697)*(.998+.884*age+.18*cut);
    autumnGrass=mix(autumnGrass,peat,fen*(1.-.47*smoothstep(-853.,-681.,en.x)*leaf));
    float northern=smoothstep(3140.,3470.,en.y);
    autumnGrass=mix(autumnGrass,lit*vec3(.927,.866,.968)*(1.+age*.79),northern);
    lit=mix(lit,mix(turf,autumnGrass,autumn),diffuseCover);
  }
`
export function meadowFinish(){
  const finishes=new Map()
  return mesh=>{
    const geo=mesh.geometry,p=geo.attributes.position,mat=mesh.material
    let values
    for(let k=0;k<p.count;k++){
      const x=(-p.getX(k)-e)/step,y=(n-p.getZ(k))/step,z=p.getY(k)
      if(x<0||y<0||x>=nx-1||y>=ny-1||z<=0||z>=35)continue
      const strength=sample(x,y,0)
      if(!strength)continue
      if(!values)values=new Uint8Array(p.count*4)
      values[k*4]=strength
      for(let t=1;t<4;t++)values[k*4+t]=sample(x,y,t)
    }
    if(!values)return
    geo.setAttribute('swardTone',new T.BufferAttribute(values,4,true))
    if(!mat?.isShaderMaterial||!mat.vertexShader.includes('p=position;'))return
    if(!finishes.has(mat)){
      const marker='float tide=inlet*'
      finishes.set(mat,new T.ShaderMaterial({
        uniforms:mat.uniforms,defines:{...mat.defines},
        vertexShader:'attribute vec4 swardTone;varying vec4 coastGrass;\n'+mat.vertexShader.replace('p=position;','coastGrass=swardTone;p=position;'),
        fragmentShader:'varying vec4 coastGrass;\n'+mat.fragmentShader.replace(marker,meadowLight+'\n  '+marker)
      }))
    }
    mesh.material=finishes.get(mat)
  }
}
