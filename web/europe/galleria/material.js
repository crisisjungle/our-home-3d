import * as T from 'three'
import atlasTexture from './atlas.webp'
import carvingTexture from './raffaele.webp'
import streetArt from './shop.webp'
import {streetShade} from './street-stone.js'
import {region} from './stone.js'

const vertex='attribute float surface; varying vec4 vPiazza;\n'
const common=`
varying vec4 vPiazza;
uniform float uDusk;
float speck(vec2 p){
  vec3 r=fract(vec3(p.xyx)*vec3(.1093,.1137,.1073));
  r+=dot(r,r.yzx+31.7);
  return fract((r.x+r.y)*r.z);
}
float seam(float f,float thickness){
  float w=fwidth(f)+.0001;
  return (1.-smoothstep(thickness-w,thickness+w,abs(fract(f+.5)-.5)))*(1.-smoothstep(.24,.9,w));
}
vec3 surf(vec4 r, vec2 uv){
  return textureGrad(map,r.xy+fract(uv)*r.zw,dFdx(uv)*r.zw,dFdy(uv)*r.zw).rgb;
}
`
function tileRect(name){
  return 'vec4('+region(name).map(x=>x.toFixed(7)).join(',')+')'
}
function shade(street){
  return `
  vec3 p=vPiazza.xyz;
  float kind=mod(vPiazza.w,32.);
  bool hasPatch=vPiazza.w>31.;
  vec2 uv=vMapUv;
  vec3 localNormal=normalize(cross(dFdx(p),dFdy(p)));
  vec2 masonry=vec2(abs(localNormal.z)>abs(localNormal.x)?p.x:p.z,p.y);
  float wet=speck(floor(masonry*vec2(16.,.83)));
  float dust=speck(floor(p.xz*17.+p.y*32.));
  float grain=1.-smoothstep(.008,.08,length(fwidth(p)));
  vec3 base=hasPatch?texture2D(map,uv).rgb:vec3(1.);
  vec3 amber=vec3(1.,.583,.248);
  ${street?streetShade():''}if(kind==18.){
    // The sculpted stone is resampled from the registered, shaded originals.
    // Preserve the darkest incisions without baking a second black shadow.
    base=texture2D(map,uv).rgb;
    base*=1.125;
    totalEmissiveRadiance+=base*(.203+.55*uDusk*amber);
  }else if(kind==7.){
    // Rows of curved coppi. Coordinates run parallel / perpendicular to
    // the eaves. The texture sample is from the portici themselves.
    vec2 c=uv/vec2(.195,.35);
    float cap=(.5+.5*cos(c.x*6.283185))*(1.-smoothstep(.23,1.25,fwidth(c.x)));
    float w=speck(floor(c));
    vec3 clay=surf(${tileRect('ember')},uv*.321);
    float fade=1.-smoothstep(.37,1.45,fwidth(c.y));
    float tail=smoothstep(.57,.947,fract(c.y))*fade;
    float repairs=speck(floor(uv*vec2(.297,.544)));
    float stained=speck(floor(vec2(c.x,uv.y*.294)));
    base=mix(vec3(.415,.205,.126),clay*vec3(.838,1.073,1.17),.39)
      *(.876+cap*.287+.19*w-.405*seam(c.x,.067)-.347*seam(c.y,.049)+tail*.117)
      *(.883+stained*.144+repairs*.111);
  }else if(kind==8.){
    base*=.88+.18*speck(floor(uv*vec2(1.38,.24)))-.46*seam(uv.x*1.38,.037)-.17*seam(uv.y*.24,.015)
      +.225*seam(uv.x*1.38-.052,.028);
  }else if(kind==13.){
    vec2 c=uv/vec2(.63,.614);
    base*=.909+.14*speck(floor(c))-.32*max(seam(c.x,.009),seam(c.y,.009));
  }else if(kind==14.){
    // The roof lights have opaque backing. Keep them in the wall batch,
    // apart from the transparent glass of the covered shopping street.
    float bar=max(seam(uv.x,.034),seam(uv.y,.027));
    vec3 sky=vec3(.162,.229,.246)*(.79+.29*speck(floor(uv)));
    base=mix(sky,vec3(.592,.625,.641),bar);
    totalEmissiveRadiance+=(1.-bar)*mix(vec3(.027,.047,.053),vec3(.32,.176,.087),uDusk);
  }else if(kind==15.){
    float cuts=seam(uv.y/.112,.158);
    base*=.64+.22*grain-.61*cuts+.162*seam(uv.y/.112-.224,.069)-.28*seam(uv.x/1.64,.013);
  }else if(kind==16.){
    base*=.865+.187*speck(floor(uv*vec2(3.01,1.)))-.426*seam(uv.x*3.01,.025);
  }else if(kind==17.){
    // Candoglia slabs around the five terracotta surrounds on La Rinascente.
    vec2 q=uv/vec2(1.37,.72);
    float deposit=speck(floor(q));
    float channel=speck(floor(vec2(uv.x*4.31,uv.y*.075)));
    base*=.882+.131*deposit+.063*channel-.264*max(seam(q.x,.0067),seam(q.y,.012));
  }else if(kind==10.){
    base=surf(${tileRect('pebbles')},uv*.36);
  }else if(kind==12.){
    // Circular cast-iron rosettes between the glazed ribs.
    vec2 q=uv/1.16;
    vec2 f=fract(q)-.5;
    float radius=length(f);
    float angle=atan(f.y,f.x);
    float petal=length(vec2(cos(angle*8.)*.119,sin(angle*8.)*.119)-vec2(.0,radius-.29));
    float aa=clamp(length(fwidth(q)),.01,.25);
    float metal=1.-smoothstep(.024-aa,.024+aa,min(min(abs(radius-.436),abs(radius-.12)),petal));
    metal=max(metal,smoothstep(.44-aa,.48+aa,max(abs(f.x),abs(f.y))));
    base=mix(vec3(.49,.527,.54),vec3(.047,.049,.043),metal);
    totalEmissiveRadiance+=(1.-metal)*mix(vec3(.51,.532,.51),vec3(.64,.385,.194),uDusk);
  }else if(kind==11.){
    float grid=max(seam(uv.x,.028),seam(uv.y,.024));
    vec3 sky=vec3(.18,.244,.28);
    base=mix(sky,vec3(.036,.042,.041),grid);
    diffuseColor.a=mix(.51+.27*uDusk,.96,grid);
    totalEmissiveRadiance+=(1.-grid)*mix(vec3(.058,.082,.111),vec3(.48,.26,.12),uDusk)*.68;
  }else if(!hasPatch && kind!=2. && kind!=1. && kind!=4.){
    float stone=seam(masonry.y/.61,.009)+seam(masonry.x/.96+floor(masonry.y/.61)*.5,.011);
    base*=1.-.087*stone-.054*wet;
  }
  if(kind!=11.)base*=1.-.127*grain*(1.-dust);
  if(kind!=4.&&kind!=10.&&kind!=2.&&kind!=18.&&kind!=27.&&kind!=29.&&kind!=30.)base*=.69+.31*smoothstep(.1,1.73,p.y);
  // The shorter southern portico ends at the Arengario. Using the
  // northern extent on both sides shaded a wedge of Piazzetta Reale.
  // See fronts and triumph in arcades.js, including the end surrounds.
  bool porticoS=p.x> -159.5&&p.x< -81.3&&p.z>61.&&p.z<70.;
  bool porticoN=p.x> -159.&&p.x<53.&&p.z< -63.&&p.z> -77.;
  if((porticoS||porticoN)&&p.y<10.5){
    float depth=max(0.,abs(p.z)-(p.z>0.?62.:66.));
    base*=1.-.62*smoothstep(.0,3.5,depth);
  }
  if(abs(p.x+50.61)<6.2&&p.z< -67.&&p.z> -134.&&p.y<24.)base*=.68;
  diffuseColor.rgb*=base;
  vec3 c=diffuseColor.rgb;
  if(kind==24.){
    totalEmissiveRadiance+=vec3(.155,.157,.19)+vec3(1.,.785,.592)*uDusk*1.58;
  }else if(kind==2.){
    totalEmissiveRadiance+=amber*(.35+uDusk*1.23);
  }else if(kind==9.||kind==3.){
    float glow=kind==9.?.42:.17;
    totalEmissiveRadiance+=c*(vec3(.225)+amber*(.37+.58*uDusk))+amber*(.023+glow*uDusk*.38);
  }else if(kind==6.||kind==0.||kind==5.||kind==1.){
    float h=speck(floor(masonry*vec2(.22,.17)));
    float shop=1.-smoothstep(.004,.038,dot(c,vec3(.34)));
    float pulse=.5+.5*cos((masonry.x+1.71)*1.39);
    float flood=(kind==6.?.67:kind==5.?.85:.27)*(.69+.51*pulse);
    totalEmissiveRadiance+=c*amber*uDusk*flood;
    if(kind==1. || (hasPatch&&p.y>10.)){
      totalEmissiveRadiance+=amber*(kind==1.?.55:.3*shop)*uDusk*step(.56,h);
    }
  }
  `
}
export async function surfaceMaterials(){
  const loader=new T.TextureLoader()
  const [map,detail,street]=await Promise.all([atlasTexture,carvingTexture,streetArt].map(u=>loader.loadAsync(u)))
  for(const image of [map,detail,street]){
    image.anisotropy=6
    image.colorSpace=T.SRGBColorSpace
  }
  const night={value:0}
  function make(name,options){
    const fragment=shade(options.map===street)
    const m=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide,...options})
    m.name=name
    m.onBeforeCompile=s=>{
      s.uniforms.uDusk=night
      s.vertexShader=vertex+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPiazza=vec4(position,surface);')
      s.fragmentShader=s.fragmentShader.replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n'+common)
        .replace('#include <map_fragment>','')
        .replace('#include <color_fragment>','#include <color_fragment>\n'+fragment)
    }
    m.customProgramCacheKey=()=>'piazza-2-'+name
    return m
  }
  const wall=make('米兰广场 · 宫墙、拱券与铺瓦',{})
  const carving=make('圣拉斐尔 · 柱像与铭牌',{map:detail})
  const glass=make('长廊 · 玻璃与铁窗棂',{transparent:true,depthWrite:false,forceSinglePass:true})
  const floor=make('宫前广场与拱廊 · 铺地',{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const via=make('圣拉斐尔街 · 建筑与步道',{map:street})
  return {wall,glass,floor,carving,via,pavement:via,night,dispose(){via.dispose();street.dispose();map.dispose();detail.dispose();carving.dispose();wall.dispose();glass.dispose();floor.dispose()}}
}
