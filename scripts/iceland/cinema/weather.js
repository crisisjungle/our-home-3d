import {flurries} from './snow.js'

// The land, rock splats and cliff meshes share positions measured in metres.
// Add the snow before atmospheric attenuation, including on the mirrored ray.
const winter=`
uniform float filmSnow,filmCloud,filmShadow,filmAmber;
vec3 frost(vec3 base,vec3 here,vec3 normal,float dist){
  vec3 n=normal*inversesqrt(max(dot(normal,normal),.0001));
  float day=lightMix.x, sunset=lightMix.y,night=lightMix.z;
  vec2 drift=vec2(.84*here.x-.54*here.z,.54*here.x+.84*here.z);
  if(filmAmber>.001){
    vec3 luma=vec3(.2126,.7152,.0722);
    float grass=smoothstep(.30,.79,n.y)*(1.-smoothstep(198.,410.,here.y));
    grass*=smoothstep(1.9,7.,here.y);
    float brown=fbm(drift*.027+here.y*.103);
    vec3 tint=mix(vec3(1.04,.86,.56),vec3(1.22,.73,.39),smoothstep(.22,.73,brown));
    base=mix(base,base*tint+dot(base,luma)*vec3(.042,.013,.0),filmAmber*grass);
  }
  if(filmSnow>.00005&&here.y>-.12){
    float y=here.y;
    float elevation=smoothstep(28.,461.,y);
    float luma=dot(base,vec3(.213,.715,.072));
    float tex=clamp(luma/(.154*day+.051*sunset+.008*night+.0005),.0,2.6);
    vec2 q=drift+vec2(.36,-.51)*y;
    float dune=fbm(q*.037+vec2(-14.2,36.7));
    float burr=fbm(q*.251+dune+.24*y);
    float sastrugi=fbm(q*vec2(.21,.72)+n.xz*.86+.1*y);
    float granular=noise(q*2.23+vec2(.8,.41)*y);
    float lee=dot(n.xz,vec2(.33,.94));
    float slope=clamp(n.y-.118*lee,0.,1.);
    float flakes=.41*(dune-.47)+.37*(burr-.51)+.196*(sastrugi-.48)+.12*(granular-.5);
    float pocket=.46*slope+.224*elevation+.117*clamp(tex-.7,-.66,.57)+flakes;
    // The first snow stays on the high ledges and in the lee of the basalt.
    // The storm then descends through pastures to a wet, uncovered waterline.
    float limit=mix(1.095,.298,filmSnow);
    float blanket=smoothstep(limit-.097,limit+.088,pocket);
    float cliff=smoothstep(.192,.673,slope+.81*flakes+.091*elevation);
    float waterline=smoothstep(.12,2.93,y+flakes*2.6);
    float coverage=blanket*waterline*(.074+.926*cliff);
    float clear=smoothstep(.05,.84,filmSnow);
    float ambient=clamp(.58+.27*tex+.107*slope+.171*flakes,.35,1.29);
    float direct=max(0.,dot(n,sunDir));
    float sparkle=.034*(granular-.4)+.037*(sastrugi-.28);
    float fall=.86+.095*n.y+.043*lee+.047*(dune-.48)+sparkle;
    vec3 sky=vec3(.391,.543,.722)*day+vec3(.227,.173,.204)*sunset+vec3(.029,.063,.096)*night;
    vec3 light=vec3(.426,.411,.368)*day+vec3(1.28,.554,.251)*sunset+vec3(.044,.066,.096)*night;
    vec3 snow=(sky*fall+light*direct)*ambient;
    float sparkleNight=.82+.14*smoothstep(-.4,.34,n.z)+.09*elevation;
    snow*=mix(1.,sparkleNight,night);
    float wall=(1.-smoothstep(.04,.24,abs(n.y)))*(1.-smoothstep(35.,67.,here.y));
    vec3 wet=mix(base,dot(base,vec3(.255,.672,.073))*vec3(.65,.77,.9),clear*.79*(1.-wall));
    base=mix(wet,snow,coverage*(.99-.022*tex));
  }
  if(filmShadow>.001){
    vec2 q=(here.xz+sunDir.xz*(500.-here.y))*vec2(.0021,.0034)+vec2(-.012,.005)*filmCloud;
    float sky=fbm(q);
    float sunlight=smoothstep(.342,.624,sky);
    base*=mix(vec3(1.),mix(vec3(.504,.611,.738),vec3(1.237,1.151,1.053),sunlight),filmShadow);
  }
  return base;
}
`
const air='vec3 air(vec3 col,vec3 ray,float dist){'
function install(m,uniforms,riverRocks){
  if(!m?.isShaderMaterial||!m.fragmentShader.includes(air)||!m.fragmentShader.includes('varying vec3 N;'))return
  if(!/\bN\s*=/.test(m.vertexShader))return
  const frag=m.fragmentShader
  if(riverRocks){
    // This opaque mesh also contains a narrow foam fringe. Its weather.w
    // channel already measures height above the surveyed channel datum.
    const output='gl_FragColor=vec4(air(col,ray,dist),1.);'
    if(!frag.includes(output)||!frag.includes('varying vec4 v;'))throw Error('Missing splash height')
    Object.assign(m.uniforms,uniforms)
    // bank-moss.js returns early. Apply to both exits of the combined shader.
    m.fragmentShader=frag.replace(air,winter+air).replaceAll(output,`
      if(filmSnow>.001){
        float dryRock=smoothstep(.031,.418,v.w+.036*(noise(.891*p.xz)-.5));
        // Fine pores in the rough-normal map catch snow on the basalt caps.
        // Keep the splashed parts of the vertical face wet and nearly black.
        vec3 facet=normalize(.31*grad+.29*normalize(N)+.4*n);
        vec2 stoneUV=p.xz+.783*p.y;
        float gritIce=.39*(noise(stoneUV*18.47)-.5)+.26*(noise(stoneUV*7.69)-.49)+.35*(fbm(stoneUV*2.42)-.46);
        float lumaIce=dot(col,vec3(.214,.715,.071));
        float windward=smoothstep(.18,.77,facet.y+.33*gritIce);
        float rim=smoothstep(.59,.88,filmSnow+.136*gritIce);
        float coldRock=smoothstep(.12,.83,filmSnow);
        vec3 wetRock=mix(col,lumaIce*vec3(.67,.765,.839),.91*coldRock);
        vec3 iceSky=vec3(.465,.605,.767)*lightMix.x+vec3(.25,.19,.20)*lightMix.y+vec3(.028,.064,.096)*lightMix.z;
        vec3 iceLight=vec3(.426,.42,.368)*lightMix.x+vec3(1.12,.55,.25)*lightMix.y+vec3(.044,.066,.096)*lightMix.z;
        float texIce=clamp(lumaIce/(.138*lightMix.x+.044*lightMix.y+.009*lightMix.z+.0001),.0,1.75);
        vec3 crust=(iceSky+iceLight*max(.0,dot(facet,sunDir)))*(.68+.309*texIce+.19*gritIce);
        col=mix(col,mix(wetRock,crust,windward*rim),dryRock);
      }
      ${output}`)
    return
  }
  if(/\bdarkSound\(|\batBridge\(|\bfoam\s*=|\bfresnelWater\b|\bcascade\s*\(/.test(frag))return
  Object.assign(m.uniforms,uniforms)
  m.fragmentShader=frag.replace(air,winter+air+'\n  col=frost(col,p,N,dist);')
  const roofs='gl_FragColor=vec4(air(light,ray,dist),opacity);'
  if(frag.includes(roofs)){
    // A hedge uses leaf cards with near-vertical geometric normals. Settle
    // snow on the individual tips, keeping the light from the windows.
    m.fragmentShader=m.fragmentShader.replace(roofs,`
      if(filmSnow>.06&&style.z>4.5){
        float scale=smoothstep(.19,.89,filmSnow);
        float tip=clamp(.46*style.y+.26*n.y+.28*noise(p.xz*5.+p.y*.97),0.,1.);
        float frostTip=scale*smoothstep(.603,.93,tip+.19*(noise(35.*p.xy+3.1*p.z)-.5));
        vec3 snowTint=vec3(.43,.54,.722)*lightMix.x+vec3(.34,.256,.215)*lightMix.y+vec3(.032,.064,.103)*lightMix.z;
        float tone=dot(light,vec3(.214,.716,.07));
        light=mix(light,tone*vec3(.63,.81,.88),scale*.87);
        light=mix(light,snowTint,frostTip);
      }
      ${roofs}`)
  }
}
// Separate clocks let the clouds race while grass, surf and spray retain
// their own velocities. The sky is evaluated once per eye, including mirrors.
function firmament(m,u){
  m.uniforms={...m.uniforms,seconds:u.filmCloud,phase:{value:0},...u}
  const subs=[
   ['float stars(vec2 q,float id){','uniform float filmArc,filmStrength,filmSnow,filmHorizon;\nfloat stars(vec2 q,float id){'],
   ['float t=seconds*.205+phase;','float t=filmArc;'],
   ['.46)*vec3(.62,.422,.412)', '.46+filmHorizon)*vec3(.62,.422,.412)'],
   ['vec3 green=mix(vec3(.102,.776,.233),vec3(.025,.564,.324),tint);',`
    float filament=pow(smoothstep(.34,.84,.6*silk+.4*thread),2.);
    float fine=noise(rays*974.+vec2(t*.64,-t*.24));
    float ridge=.41+.54*textureAlong+.35*silk+.159*thread+.148*fine;
    float run=.77+.23*cos(f*6.8-1.2*t+mass*3.)+.12*sin(f*20.-1.9*t);
    float streak=pow(clamp((textureAlong+.7*silk+.45*thread)*.57,.0,1.),2.);
    opacity*=.68+.36*max(.31,ridge*run)+filament*.071;
    vec3 green=mix(vec3(.125,.94,.326),vec3(.021,.625,.41),tint);`],
   ['vec3 tip=mix(green,vec3(.316,.11,.336),smoothstep(.146,.422,h))*.89;',`
    float plum=smoothstep(.091,.356,h+.035*textureAlong);
    vec3 tip=mix(green,vec3(.456,.117,.602),plum)*1.04;
    vec3 rim=vec3(.53,.087,.222)*exp(-sq((h+.02)/.018))*(.177+.46*streak);
    vec3 rayLight=mix(vec3(.124,.63,.387),vec3(.38,.097,.523),smoothstep(.05,.25,h));
    rayLight*=streak*exp(-sq(min(h,.0)/.035)-max(0.,h)*4.5)*(.18+.37*filament);
    `],
   ['return taper*(tip*','return filmStrength*taper*((rim+rayLight)*(.32+.83*pulse)+tip*'],
   ['*.943;','*.725;'],
   ['float base=.213+.109*sweep+.046*curl+.271*(mass-.38)', 'float base=.241+.135*sweep+.059*curl+.300*(mass-.38)'],
   ['*.391;', '*.339;'],
   ['.78*sheet+.199*haze', '.744*sheet+.138*haze'],
   ['float pulse=.045+1.22*smoothstep(.327,.696,wave+.15*(knot-.37)+.074*curl);',`
     float pulse=.039+1.26*smoothstep(.349,.746,wave+.146*(knot-.37)+.112*curl);
     float flicker=smoothstep(-.6,.88,sin(4.12*f+.36*t+1.6*mass+.43*wave));
     pulse*=.59+.55*flicker;`],
   ['float star=1.81*stars(uv*141.,8.)+.64*stars(uv*287.,-11.);',`
     float star=2.44*stars(uv*131.,8.)+.86*stars(uv*253.,-11.);
     float scintillation=.84+.31*noise(471.*uv+t*.48);
     star=star*scintillation+.26*stars(uv*391.,1.);
   `],
   ['sky+=glow*(.26+.67*max(0.,dir.z))*(.71+.41*dust);','sky+=glow*(.32+.78*max(0.,dir.z))*(.72+.44*dust);'],
   ['gl_FragColor=vec4(duskMeter(col),1.);',`
    vec3 polar=col*vec3(.726,.879,1.022)+vec3(.058,.084,.123)*(1.-smoothstep(.0,.5,ray.y));
    col=mix(col,polar,filmSnow*lightMix.x*.54);
    gl_FragColor=vec4(duskMeter(col),1.);`]
  ]
  for(const [before,after] of subs){
    if(!m.fragmentShader.includes(before))throw Error('Changed sky source '+before)
    m.fragmentShader=m.fragmentShader.replace(before,after)
  }
}
export function weather(land){
 const u=Object.fromEntries(['filmSnow','filmArc','filmStrength','filmShadow','filmCloud','filmHorizon','filmAmber'].map(k=>[k,{value:0}]))
 const fall=flurries(land)
 const seen=new Set()
 land.scene.traverse(o=>{
    const m=o.material
    if(!m||seen.has(m))return
    seen.add(m)
    if(o.name==='云层 · 极光')firmament(m,u)
    else if(!/水帘|贴石径流|飞沫|水雾|透光|湖与湿岸|岸边灯火|浅滩泡沫/.test(o.name))install(m,u,o.name==='河床 · 玄武岩、苔藓与卵石')
 })
 return {apply(s){
    u.filmCloud.value=s.cloudTime??s.time
    u.filmSnow.value=s.snow??0
    u.filmStrength.value=s.strength??1
    u.filmArc.value=s.arc??s.time*.205
    u.filmShadow.value=s.shadow??0
    u.filmAmber.value=s.amber??0
    fall(s)
    u.filmHorizon.value=s.horizon??0
 }}
}
