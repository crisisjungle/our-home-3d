// View toward the lantern, Livioandronico2013, labelled at 960 × 704.
// +X faces the altar, so Christ occupies the lower (east) web, the
// devil the opposite one. The painted gallery around the twenty-four
// elders is part of the mural. The masonry opening starts above that band.
import { PI,tex,lit,ivory } from './stonework.js'
import stations from '../../../scripts/europe/domes/fiore_stations.json'

const lowest=[[613,670],[804,479],[804,219],[611,30],[344,30],[153,220],[153,478],[341,670]]
const painted=[[515,428],[567,374],[567,300],[513,246],[439,246],[384,300],[384,374],[438,428]]
const opening=[[489,366],[506,349],[506,325],[489,308],[465,308],[447,325],[447,349],[464,366]]
const finish=tex('judgement')
const uv=([u,v])=>[(u-143)/671,(680-v)/661]
const mix=(p,q,t)=>p.map((v,j)=>v+(q[j]-v)*t)

// The 24 elders occupy only about 850 source pixels in the full vault
// photograph. Use the higher-resolution Milafirenze detail in that band.
// Register the second image by a fixed projective camera in model metres.
// Its UVs must remain fixed on the masonry as the visitor moves around it.
function elders(material,detail){
  const {camera:c,size:[w,h]}=stations.find(s=>s.key==='c3_4_6')
  const eye=c.slice(0,3),forward=c.slice(3,6).map((q,i)=>(q-eye[i])/40),up=c.slice(8)
  const lens=h*.5/Math.tan(c[6]*PI/360)
  const vec=v=>'vec3('+v.map(x=>x.toFixed(10)).join(',')+')'
  material.customProgramCacheKey=()=>'fiore.elders'
  material.onBeforeCompile=shader=>{
    shader.uniforms.uElders={value:detail}
    const varying='varying vec4 vElders;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 d = position - ${vec(eye)};
      vec3 look = ${vec(forward)}, above = ${vec(up)};
      vElders = vec4(dot(d,cross(look,above)), -dot(d,above), dot(d,look), position.y);`)
    shader.fragmentShader=varying+'uniform sampler2D uElders;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
      #include <map_fragment>
      vec2 image = vec2(.5) + (vElders.xy / max(1.,vElders.z)) * ${lens.toFixed(7)} / vec2(${w}.,${h}.);
      vec2 uvDetail = (image * vec2(4592.,3056.) - vec2(288.,0.)) / vec2(3552.,3024.);
      vec2 border = min(uvDetail,1.-uvDetail);
      float mask = smoothstep(85.01,85.39,vElders.w)*(1.-smoothstep(89.64,89.88,vElders.w))
                 * smoothstep(.01,.034,min(border.x,border.y));
      vec3 closeView = texture2D(uElders,vec2(uvDetail.x,1.-uvDetail.y)).rgb;
      diffuseColor.rgb = mix(diffuseColor.rgb,closeView*vec3(.88,1.,1.065),mask);`)
  }
}

// Independent corner observations on each web correct the offset between
// the optical centre, illusory balustrade and octagonal lantern opening.
// The projection uses the range of each horizontal course. Interpolating
// linearly in height would distort the faces toward the base of the dome.
export function judgement(b,x,profile){
  b.muralDetails={judgement:{map:'elders',attach:elders}}
  const eye=2.523
  const angle=i=>(i+.5)*PI/4
  const first=profile[0],last=profile.at(-1)
  // The edge visible in the nadir photograph is the outer face of
  // the stone handrail, about a metre closer to the viewer than the
  // wall. Projecting the bottom row at the wall would hide it *again*
  // behind the modelled gallery. Pin the painted rail independently.
  const near=last[1]/(last[0]-eye),balustrade=.11977
  const handrail=(first[1]-.9235/Math.cos(PI/8))/(53.85+.8485-eye)
  const foot=first[1]/(first[0]-eye)
  const point=([y,r],i)=>[x+r*Math.cos(angle(i)),y,r*Math.sin(angle(i))]
  const pixel=([y,r],i)=>{
    const ray=r/(y-eye)
    if(ray<balustrade)return mix(opening[i],painted[i],(ray-near)/(balustrade-near))
    // The short strip behind the balusters is hidden in the reference.
    // Keep only the boundary pigment there, never the photographed railing.
    const t=ray>handrail ? .995+.005*(ray-handrail)/(foot-handrail) : .995*(ray-balustrade)/(handrail-balustrade)
    return mix(painted[i],lowest[i],t)
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    let previous
    for(const row of profile){
      const a=point(row,i),c=point(row,j),u=pixel(row,i),v=pixel(row,j)
      const next=Array.from({length:5},(_,k)=>[mix(a,c,k/4),uv(mix(u,v,k/4))])
      if(previous)for(let k=0;k<4;k++){
        const patch=[previous[k],previous[k+1],next[k+1],next[k]]
        b.surface(patch.map(q=>q[0]),finish,patch.map(q=>q[1]))
      }
      previous=next
    }
  }
  innerLantern(b,x,last)
}

// The gallery photograph shows a 3-slot band and narrow arched lights.
// Use a real eight-sided well at the eye instead of a disc at the sill.
// The window heights follow the exterior section. The mouldings and
// crown are approximate where the central photograph is overexposed.
function innerLantern(b,x,[y,r]){
  const marble=lit(0xe8edf3),tint=lit(0xc0d7f4),white=lit(0xfffcf3)
  const crown=tex('judgement',0xffffff,([a,h,c])=>uv([476.62+c*9.672,335.013+(a-x)*9.667]))
  const levels=[[y,r],[90.18,3.133,marble],[90.29,3.069,ivory],[90.63,3.073,white],
    [90.69,3.047],[90.87,2.998,white],[91.68,2.977],[91.727,2.929,marble],
    [92.431,2.927,tint],[92.489,2.879],[92.63,2.901,marble],
    [93.36,2.898,white],[93.91,2.893,tint],[94.09,2.843,marble],
    [101.984,2.843,white],[102.327,2.694,tint],[103.073,2.41,crown],
    [104.123,1.491,crown],[104.56,.987,crown],[104.583,.06,crown]]
  // Reuse the subdivisions at the top of each painted web all the way
  // up the stone well. A single long edge here made a raster crack at
  // the T junction when looking straight up from the west crossing.
  for(let i=0;i<8;i++){
    const corner=(j,h,d)=>[x+d*Math.cos((j+.5)*PI/4),h,d*Math.sin((j+.5)*PI/4)]
    let previous
    for(const [h,d,finish=marble] of levels){
      const a=corner(i,h,d),c=corner((i+1)%8,h,d)
      const row=Array.from({length:5},(_,k)=>mix(a,c,k/4))
      if(previous)for(let k=0;k<4;k++)b.surface([previous[k+1],previous[k],row[k],row[k+1]],finish)
      previous=row
    }
  }
  b.cylinder(x,0,104.437,104.67,.289,crown,16)
  b.around(x,0,-2.619,8,()=>{
    for(const z of [-.665,0,.665])b.wall(.064,91.852,z,.47,.276,0x788697)
    b.wall(-.007,94.179,0,1.146,6.608,white)
    b.disc(-.007,100.787,0,.573,.575,white,16,0,PI)
    b.ring(-.028,100.785,0,.672,.681,.114,.163,marble,16,0,PI)
    for(const s of [-1,1])b.box(-.092,97.437,s*.632,.175,6.769,.124,marble)
    b.box(-.096,94.21,0,.197,.121,1.491,ivory)
  })
}
