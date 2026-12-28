import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
import {random} from '../outside-art.js'

// One periodic patch of short-crested waves, shared by the different
// wavelength bands. Integer wave vectors close at the tile edges. Store
// both slopes and height from the same phases, plus a crossing ripple.
export function waveMap(){
  const size=128,rnd=random(719051),sum=new Float32Array(size*size*4)
  const sin=Float32Array.from({length:size},(_,i)=>Math.sin(i*Math.PI*2/size))
  for(let j=0;j<96;j++){
    const a=(rnd()-.5)*2.14,k=5+22*rnd(),phase=Math.floor(size*rnd())
    const u=Math.round(Math.sin(a)*k),v=Math.round(Math.cos(a)*k)
    const nx=-u/17,nz=-v/17
    for(let y=0,i=0;y<size;y++){
      let theta=y*v+phase,cross=y*(v-u)-phase
      for(let x=0;x<size;x++,i+=4,theta+=u,cross+=v+u){
        const slope=sin[(theta+32)&127]
        sum[i]+=nx*slope;sum[i+1]+=nz*slope
        sum[i+2]+=sin[theta&127];sum[i+3]+=sin[cross&127]
      }
    }
  }
  const bytes=new Uint8ClampedArray(sum.length)
  for(let k=0;k<bytes.length;k++)bytes[k]=127.5+5.68*sum[k]
  const waves=new DataTexture(new Uint8Array(bytes.buffer),size,size)
  waves.generateMipmaps=true
  waves.magFilter=LinearFilter;waves.minFilter=LinearMipmapLinearFilter
  waves.wrapS=waves.wrapT=RepeatWrapping
  waves.anisotropy=2
  waves.needsUpdate=true
  return waves
}

export const swellLight=`
uniform sampler2D waves;
// Independent headings, speeds and periods keep the reflected sky from
// sliding as one texture. Filter the slopes before distorting the mirror.
vec4 train(vec2 at){
  return texture2D(waves,at,-.57)*2.-1.;
}
float coastalWind(vec2 en){
  // The low headland shelters the small lake behind the western beach.
  float lake=smoothstep(970.,1080.,-en.x-max(0.,en.y-4150.)*1.34)*
    smoothstep(3310.,3630.,en.y);
  return 1.-lake*(1.-smoothstep(1660.,1960.,-en.x))*(1.-smoothstep(4350.,4610.,en.y));
}
vec3 breakwater(vec3 water,vec2 en,float shore,
  float foamWidth,float wind,float gust,vec4 swell,vec4 chop,vec4 ripple,vec4 fine){
  // Open sea faces the western shingle and the northern lip of Hnausar.
  // The inland lake, cut-off inlet and lee of the spit are sheltered.
  float outer=smoothstep(2880.,3050.,en.y)*coastalWind(en);
  float cape=smoothstep(1610.,1980.,en.y)*smoothstep(230.,704.,en.x);
  cape*=.12+.88*smoothstep(1940.,2024.,en.y+.57*max(0.,en.x-983.));
  float north=smoothstep(2370.,2810.,en.y)*smoothstep(-355.,124.,en.x);
  float fetch=max(outer,max(cape,.65*north))*(1.-smoothstep(1620.,2380.,abs(en.x)));
  if(shore>=116.||fetch<.001)return water;
  // In the view from the summit the shingle shallows extend several
  // dozen metres further into the bay than the breakers below the cliffs.
  float beach=outer*(1.-smoothstep(-670.,-265.,en.x))*(1.-smoothstep(3860.,4360.,en.y));
  // Different reaches break at different depths. Phase increases towards
  // the sea, so crests roll in. Average unresolved troughs at altitude.
  float coast=shore+1.54*swell.b+.91*chop.b+.37*ripple.a;
  // Wind-driven sets arrive obliquely, then bend towards the contour as
  // the bed rises. Preserve the larger packets when the sky view averages
  // the ripples away. Use an explicit LOD inside this shoreline branch.
  vec2 dir=normalize(mix(vec2(.26,.95),vec2(.9,.36),beach));
  vec2 facing=vec2(dot(en,vec2(dir.y,-dir.x)),dot(en,dir))+seconds*vec2(.51,3.2);
  vec2 packet=textureLod(waves,facing/394.,log2(1.+.094*foamWidth)).ba*2.-1.;
  float wave=coast*(.281+.143*wind)+seconds*1.24+14.*wind+2.91*swell.a+2.08*chop.a;
  wave+=smoothstep(1.,31.,coast)*8.3*packet.x;
  float pulse=.5+.5*cos(wave);
  float crest=mix(smoothstep(.41,.96,pulse),.41,smoothstep(2.4,10.,foamWidth));
  float clusters=smoothstep(.31,.714,.4*gust+.62*wind+.23*swell.b+.18*swell.a+.33*packet.y);
  float shoal=1.-smoothstep(5.+8.*beach,22.+41.*clusters+beach*(26.+25.*clusters),coast);
  float crestBed=1.-smoothstep(.6,4.5,coast+1.37*pulse);
  float cross=.45*chop.a+.38*chop.b+.56*ripple.b+.57*ripple.a+.48*fine.b;
  float torn=smoothstep(.11,.54,.16*crest+.27*clusters+.27*swell.b+.37*packet.x+cross);
  float fizz=smoothstep(-.26,.23,cross+.97*fine.a);
  float foam=max(crestBed*(.29+.54*fizz),torn*(.58+.42*crest));
  foam*=shoal*(.43+.92*clusters)*fetch*(1.-smoothstep(16.,60.,foamWidth));
  foam*=1.-.61*smoothstep(3.,21.,foamWidth)*(1.-smoothstep(16.,135.,cameraPosition.y));
  vec3 white=vec3(.72,.814,.86)*(.85+.15*gust)*lightMix.x
            +vec3(.327,.238,.234)*lightMix.y+vec3(.036,.072,.09)*lightMix.z;
  return mix(water,white,clamp(foam,0.,.94));
}
`
