import * as T from 'three'
import {random,tau} from '../outside-art.js'
import {landFragment,surfaceVertex} from './light.js'
import {townEN,streetCos,streetSin} from './saebol-plan.js'
import shore from './saebol-shore.json'

// Sæból, 2025 municipal orthophoto. Cross-shore distances are in street
// metres. Open water between the two surveyed runs is interpolated.
const sea=[...shore.visibleSeaWest,...shore.visibleSeaEast]
const {lerp,smoothstep}=T.MathUtils
function at(line,u){
  if(u<=line[0][0])return line[0][1]
  for(let i=1;i<line.length;i++){
    const [x,y]=line[i]
    if(x>=u){
      const [a,b]=line[i-1]
      return lerp(b,y,(u-a)/(x-a))
    }
  }
  return line.at(-1)[1]
}

// Three-metre stations include both sharp turns at u=-31 and -28.
// Interpolate once per terrain vertex. Reuse the existing texture units.
const bands=[shore.turf,shore.rubbleInner,shore.algaeInner,sea]
const stations=Float32Array.from(Array.from({length:77},(_,i)=>bands.map(line=>at(line,3*i-142))).flat())
const coastVertex=`
  vec2 en=vec2(-position.x,position.z)-vec2(2146.,-78.);
  vec2 axis=vec2(${streetCos},${streetSin});
  float along=dot(en,axis);
  float across=dot(en,vec2(-axis.y,axis.x));
  float station=clamp((along+142.)/3.,0.,75.9999);
  int i=int(station);
  shoreOffset=across-mix(shoreBands[i],shoreBands[i+1],fract(station));
`

// Insert before the terrain normal and lighting passes. Share the dusk,
// weather, yard masks, moving house shadow and all four grid seams.
const intertidal=`
  {
    float along=dot(en-vec2(2146.,-78.),vec2(${streetCos},${streetSin}));
    float across=dot(en-vec2(2146.,-78.),vec2(-${streetSin},${streetCos}));
    // Shorter turf on the sheltered side of the stone margin. In the
    // summer mosaic the two lawns at the west end have a much drier
    // apron between the sea house and the end of the asphalt.
    float yard=smoothstep(-92.,-74.,along)*(1.-smoothstep(65.,81.,along));
    yard*=smoothstep(-112.,-94.,across)*(1.-smoothstep(-12.,-1.4,shoreOffset.x));
    yard*=smoothstep(.77,.981,norm.y)*smoothstep(2.7,5.7,pos.y);
    if(yard>.001){
      vec2 q=vec2(along,across);
      float dry=smoothstep(.17,.96,1.1-length((q-vec2(-19.,50.))*vec2(.052,.078))+
        .33*(clumps-.54)+.093*grit);
      float cut=clamp(.46+.77*(clumps-.51)+.41*(joint-.5)+.17*grassShade,.04,.95);
      vec3 sod=mix(vec3(.281,.328,.151),vec3(.438,.457,.237),cut);
      sod=mix(sod,vec3(.554,.487,.346),dry*.82);
      float passes=sin(2.69*(q.x+.039*q.y)+.93*clumps);
      float stripe=passes*(.011+.018*noise(q*.241))*(1.-.74*dry);
      float fibres=clamp(.63*grassShade+.24*grain+.36*shingle+.22*grit,-.46,.5);
      albedo=mix(albedo,sod*(1.+stripe+fibres),.81*yard);
      h=mix(h,.056*fibres+.004*stripe+.013*grit, .67*yard);
    }
    float fade=smoothstep(-140.,-129.,along)*(1.-smoothstep(70.,83.,along));
    fade*=smoothstep(-.53,-.04,pos.y)*(1.-smoothstep(1.,7.,shoreOffset.w));
    float drift=2.4*(jointsNear-.5)+.98*grain+.66*grit+.69*shingle;
    fade*=smoothstep(-.62,1.08,shoreOffset.x+.64*drift);
    if(fade>.0){
      float bare=smoothstep(-.96,.64,shoreOffset.y+drift);
      float weed=smoothstep(-1.9,1.57,shoreOffset.z+2.73*drift+3.16*(joint-.5));
      float wash=smoothstep(-9.7,-1.64,shoreOffset.z+2.17*drift);
      float wet=1.-smoothstep(.05,.67,pos.y+.09*drift);
      float west=1.-smoothstep(-93.,-54.,along);
      // Broken rock and mixed gravel from the shared ground scans. Keep
      // the sub-metre fissures visible obliquely without a regular paving
      // pattern. Use the parent gradients at transitions into the beach.
      // The grass sampler is a mapped survey, not a repeating texture.
      vec2 gritField=textureGrad(turf,turfAt*.061,sdx*.046,sdy*.046).rg;
      float chip=textureGrad(basalt,turfAt*.332,sdx*.223,sdy*.223).g-.28;
      float fissure=textureGrad(lichen,turfAt*.129,sdx*.081,sdy*.081).r-.38;
      float fines=dot(gritField-vec2(.504,.482),vec2(.49,.56));
      float mottled=clamp(.53+.69*(joint-.5)+.81*(jointsNear-.5)+.73*grain+fissure,.0,1.);
      vec3 straw=mix(vec3(.344,.354,.181),vec3(.706,.618,.476),mottled);
      straw*=clamp(1.+.51*grassShade+.45*shingle+.46*grit+1.24*fines,.49,1.51);
      vec3 dry=mix(vec3(.503,.438,.385),vec3(.53,.433,.36),west);
      vec3 cobble=mix(dry,vec3(.344,.317,.282),wash*(.81-.42*west));
      vec3 wrack=mix(vec3(.233,.228,.204),vec3(.392,.347,.259),mottled);
      vec3 beach=mix(cobble,wrack,weed);
      float ridges=.39*grain+.71*fracture+.48*grit+.61*(chips.g-.28);
      float relief=1.28*fines+1.35*chip+1.07*fissure+.21*(jointsNear-.5)+ridges;
      beach*=clamp(1.+relief-.144*wet,.37,1.72);
      albedo=mix(albedo,mix(straw,beach,bare),fade);
      h=mix(h,.062*fines+.088*chip+.123*fissure+.05*ridges+.051*weed*(jointsNear-.5),fade*bare);
      rockHeight*=1.-fade*bare;
      // Borrow the inlet's sky reflection only in the wet pockets at the
      // waterline, leaving the dry boulder tops and grass untouched.
      inlet=max(inlet,fade*weed*(.083+.34*smoothstep(-.12,.22,-fissure-.48*relief)));
    }
  }
`
export function saebolSurface(mat){
  if(!mat?.isShaderMaterial)return mat
  const anchor='vec3 n=brokenNormal(norm,pos,h+rockHeight'
  const vertexShader='varying vec4 shoreOffset;\nuniform vec4 shoreBands[77];\n'+
    surfaceVertex.replace('p=position;',coastVertex+'p=position;')
  const fragmentShader='varying vec4 shoreOffset;\n'+landFragment.replace(anchor,intertidal+anchor)
  const uniforms=Object.assign(Object.create(mat.uniforms),{shoreBands:{value:stations}})
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader})
}

// A narrow pale strip descends the beach, with a small L-shaped patch
// beside it. Function and section are unknown. Follow the actual sampled
// terrain on both sides, bury the skirt and lose the last metres in wrack.
function greyStrip(b,level,shades,obstacle){
  function row(u,v,width,raise){
    const [e,n]=townEN(u,v),floor=level(e,n)
    return {base:[-e,floor-.105,n],top:[-e,floor+raise,n,width,.63]}
  }
  function side(a,c){
    b.quad(a.base,c.base,c.top.slice(0,3),a.top.slice(0,3),0x756d60,1,1,.59,.26)
  }
  function panel(a,c,d,f,brightness,first,last,left,right){
    b.facet([a.top,c.top,d.top,f.top],0xafa692,brightness,.26)
    if(first)side(a,c)
    if(last)side(d,f)
    if(left)side(f,a)
    if(right)side(c,d)
    if(brightness<.38)return
    const e=-(a.top[0]+d.top[0])/2,n=(a.top[2]+d.top[2])/2
    const dx=a.top[0]-c.top[0],dz=c.top[2]-a.top[2]
    const w=Math.hypot(dx,dz),depth=Math.hypot(a.top[0]-f.top[0],a.top[2]-f.top[2])
    const top=Math.max(a.top[1],c.top[1],d.top[1],f.top[1])
    obstacle(e,n,w,depth,top,dx/w,dz/w)
    shades.ambient(e,n,w,depth,Math.atan2(dz,dx),.21,.39)
  }
  const {linearFeature:line,linearWidth:w,apron}=shore
  let previous
  for(let j=1;j<line.length;j++){
    const [x,y]=line[j-1],dx=line[j][0]-x,dy=line[j][1]-y
    const len=Math.hypot(dx,dy),steps=Math.ceil(len/.62)
    for(let i=previous?1:0;i<=steps;i++){
      const u=x+dx*i/steps,v=y+dy*i/steps
      const end=smoothstep(v,54.5,65.3)
      const lift=.109-.074*smoothstep(v,37,55)-.062*end
      const pair=[0,1].map(k=>{
        const r=w*(k-.5)/len
        return row(u+dy*r,v-dx*r,k,lift)
      })
      if(previous)panel(...previous,pair[1],pair[0],1-.22*smoothstep(v,37,53)-.64*end,
        j===1&&i===1,j===line.length-1&&i===steps,true,true)
      previous=pair
    }
  }
  // The orthophoto bounds contain gravel under the short return. Keep
  // it exposed instead of filling the entire bounding quadrilateral.
  const [p,q,r,s]=apron
  const pad=Array.from({length:7},(_,i)=>[0,.5,1].map(t=>{
    const u=lerp(lerp(s[0],r[0],t),lerp(p[0],q[0],t),i/6)
    const v=lerp(lerp(s[1],r[1],t),lerp(p[1],q[1],t),i/6)
    return row(u,v,t,.146)
  }))
  for(let i=0;i<6;i++)for(let j=i<4?1:0;j<2;j++){
    panel(pad[i][j],pad[i][j+1],pad[i+1][j+1],pad[i+1][j],1.04,
      i===0||(!j&&i===4),i===5,!j||i<4,j===1)
  }
}

// Keep the measured strip and the adjoining patch free of large clasts.
function onStrip(u,v,r){
  if(v<31-r||v>66+r)return false
  const x=-91.9-.509*(v-31.88)
  return Math.abs(u-x)<.56+1.15*r||u> -93.15-r&&u< -89.86+r&&v>33.93-r&&v<38.7+r
}

const dry=[0x867464,0x635954,0x534b48,0x736762,0x625c57,0x9b8775]
const wet=[0x504c41,0x4e4946,0x595550,0x383636,0x70665b]
const weed=[0x4a432d,0x454137,0x695630,0x474436,0x5a4f36]
const straw=[0xa09354,0xb8a575,0x736d37,0x979043,0x84794b]

// Approximate centres and half-widths of the large exposed crowns on
// the 2025 orthophoto, in metres. Their heights and fractures are inferred.
const ledges=[
  [-61.5,71,1.1],[-43.8,78,.9],[-39.7,80,1.3],[-37,79,1.2],[-32,86,1.3],
  [-29,88,1.4],[-25,89,1.2],[-22.5,90,1.8],[-22,86.5,1.3],[-19,94,1.4],
  [4.5,94,1.1],[16.5,96,1.4],[19.5,96,1.2],[22.5,94,1.3],[26,93.5,1.4],
  [28.5,93,1.3],[37,91,1.4],[40.3,88.5,1.1],[42,89.5,1.6],[44,88,1.1],
  [47,88.5,1.3],[50.5,86.2,1.4],[52,87,1.2],[58,87,1.6],[60,88,1.3],
  [63.5,90.6,1.4],[67,88,1.3],[71,87,1.5]
]

export function saebolShore(b,ground,shades,obstacle){
  const level=ground.elevation,rnd=random(20250621)
  const pick=colors=>colors[Math.floor(rnd()*colors.length)]
  greyStrip(b,level,shades,obstacle)

  // The positions of individual stones are inferred. The larger clusters
  // start east of the pale strip. The west beach is finer and redder.
  function stone(u,v,r,ledge=false){
    if(v<at(shore.turf,u)+.73+r*1.93||onStrip(u,v,r))return
    const [e,n]=townEN(u,v),y=level(e,n)
    if(y<-.08)return
    const band=v-at(shore.algaeInner,u)
    const wrack=band+.8+2.6*rnd()>1.95&&rnd()<.73
    const tint=pick(wrack?weed:band> -5*rnd()?wet:dry)
    const spin=tau*rnd(),c=Math.cos(spin),s=Math.sin(spin)
    const d=r*(.52+.41*rnd())
    const h=ledge?.27+.29*rnd():r*(.52+.54*rnd())*(wrack?.53:1)
    const base=[],rim=[],count=r>.32?6:5
    function point(x,z,height){
      const east=e+x,north=n+z
      return [-east,level(east,north)+height,north,-x/r,z/r]
    }
    const peak=point(.29*r*(rnd()-.5),.29*r*(rnd()-.5),h)
    let top=peak[1]
    for(let i=0;i<count;i++){
      const a=tau*(i+.29*(rnd()-.5))/count
      const x=r*Math.cos(a),z=d*Math.sin(a),dx=x*c-z*s,dz=x*s+z*c
      base.push(point(dx,dz,-.069-.32*h))
      const scale=ledge?.73+.22*rnd():.56+.37*rnd()
      const p=point(dx*scale,dz*scale,h*((ledge?.47:.31)+.51*rnd()))
      rim.push(p)
      top=Math.max(top,p[1])
    }
    for(let i=0;i<count;i++){
      const j=(i+1)%count
      b.facet([base[i],base[j],rim[j],rim[i]],tint,.77+.24*rnd(),3.117)
      b.facet([rim[i],rim[j],peak],tint,.91+.23*rnd(),3.117)
    }
    if(top-y>.245){
      obstacle(e,n,1.6*r,1.6*d,top,c,s)
      shades.ambient(e,n,r*1.28,d*1.28,spin,.28,.61*r)
    }
  }
  for(let i=0;i<300;i++){
    const u=-134+209*rnd(),edge=at(shore.rubbleInner,u),algae=at(shore.algaeInner,u)
    const v=rnd()<.66?lerp(edge,algae,rnd()):lerp(algae,at(sea,u),rnd()**1.66)
    const scale=(.32+.59*rnd())*(u< -75?.53:1)
    const pieces=2+Math.floor(3*rnd())
    for(let j=0;j<pieces;j++){
      const a=tau*rnd(),d=j?scale*(.95+2.17*rnd()):0
      stone(u+d*Math.cos(a),v+d*Math.sin(a),scale*(j?.19+.44*rnd():.52+.48*rnd()))
    }
  }
  for(const [u,v,r] of ledges)stone(u,v,r,true)
  // Small groups of low, seaweed-covered stones uncovered by the tide.
  for(let i=0;i<30;i++){
    const u=-128+196*rnd(),v=at(sea,u)-.91-3.71*rnd()
    for(let j=0;j<3;j++)stone(u+j*.61,v+1.82*(rnd()-.5),.21+.43*rnd())
  }

  // Short tufts on the exposed band between the cut lawn and first
  // stones. No growth on the inland walking loop or on the grey strip.
  for(let i=0;i<580;i++){
    const u=-135+210*rnd(),rim=at(shore.turf,u)
    const v=rim+.39+rnd()**1.76*Math.max(.73,at(shore.rubbleInner,u)-rim)
    if(onStrip(u,v,.22))continue
    const [e,n]=townEN(u,v),h=.093+.193*rnd(),tint=pick(straw)
    for(let j=0;j<5;j++){
      const a=tau*rnd(),x=Math.cos(a),z=Math.sin(a)
      const r=.056+.085*rnd(),w=.005+.013*rnd()
      const p=e+.53*r*x,q=n+.53*r*z
      b.facet([
        [-(p-w*z),level(p-w*z,q+w*x)-.032,q+w*x,0,0],
        [-(p+w*z),level(p+w*z,q-w*x)-.032,q-w*x,1,0],
        [-p-r*x,level(p,q)+h*(.64+.43*rnd()),q+r*z,.5,.93]
      ],tint,.95+.35*rnd(),4)
    }
  }
}
