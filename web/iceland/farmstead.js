import * as T from 'three'
import {shared} from './light.js'
import {kirkjufellStead} from './kirkjufell-stead.js'
import {padSurface,porchGrade} from './sward.js'
import {porchDepth,sideDeck,rearLip,eaveLip,kitchen,bathLength,bathDepth,
  screenLength,returnDepth,bathDoorOffset,bathLampX,gateX,bathRise,screenPitch} from './site-cottages.js'

// The two Hálsaból timber cottages and the white farm buildings, built in
// local OSM axes. Surface codes are consumed by the shared settlement shader.
const wood=3,deck=3.1,glass=3.2,paint=3.3,sheet=3.4
const darkSteel=0x292d2b,cedar=0x753e2a,post=0x5b3323,steel=0x3d4241,dark=0x302824

// A single pane batch for the timber cottages and farm buildings.
// Each facade supplies the same local coordinates as its surrounding sash.
const glazing=new WeakMap()
function panesAt(shades,site){
  let panes=glazing.get(shades)
  if(!panes){
    panes={position:[],size:[],room:[],local:[],axis:[],index:[],sites:[]}
    glazing.set(shades,panes)
  }
  const id=panes.sites.length
  const {point,c,s,Y,w,half,exit=-1}=site
  const [e,n]=point(0,0)
  panes.sites.push({...site,e,n,y:Y+1.41})
  return (transform,face,local=(x,y,z)=>[x+w/2,y-Y,z])=>(x,y,z,width,height,warm)=>{
    const start=panes.position.length/3
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      const along=x+width*(a-.5),up=y+height*b
      const [X,Z]=transform(along,z)
      const [e,n]=point(X,Z)
      panes.position.push(-e,up,n)
      panes.room.push(a,b,warm,id)
      panes.size.push(width,height,half)
      panes.axis.push(c,-s,face,-exit)
      panes.local.push(...local(X,up,Z))
    }
    panes.index.push(start,start+1,start+2,start,start+2,start+3)
  }
}
function cabinPanes(shades,point,c,s,Y,w,half,isWest){
  // The open return and stairs run down the north side of each cottage.
  const exit=-1
  const mount=panesAt(shades,{point,c,s,Y,w,half,isWest,exit})
  const end=x=>(u,v)=>[x-v,u]
  const side=(x,z)=>[x,z]
  const bathDoor=level=>mount(side,2,(x,y,z)=>[x-w*.5+rearLip,y-level,z+half+bathDepth])
  return {exit,bathDoor,side:mount(side,0),entrance:mount(end(-w*.5+porchDepth),1),rear:mount(end(w*.5-rearLip),0)}
}

// The wings at Háls are nested rotations. Follow the local frames when
// inserting glazing, so no window needs a second survey position or bearing.
export function farmFacade(b,shades,ground,site){
  const {point}=site
  const mount=site.glazing!==false&&panesAt(shades,{...site,farm:true})
  let local=(x,z)=>[x,z]
  const glaze=mount&&mount((x,z)=>local(x,z),site.glazing==='guest'?-2-site.unit:-1)
  function soil(x,z){
    const [e,n]=point(...local(x,z))
    let h=ground.elevation(e,n)
    for(const fill of shades.fills)h=Math.max(h,fill(e,n))
    return h
  }
  function frame(origin,cos,sin,draw){
    const outer=local
    local=(x,z)=>outer(origin[0]+cos*x-sin*z,origin[1]+sin*x+cos*z)
    b.frame(origin,cos,sin,draw)
    local=outer
  }
  return {...b,frame,glaze,soil}
}

// March the existing DEM outwards once per azimuth. Save the first visible
// range at each elevation, so the reflected ridges follow the survey and the
// sky remains live. All the panes of a building share one elevation profile.
function panorama(ground,sites){
  const width=768,rows=164
  const data=new Uint8Array(width*rows*sites.length*4)
  const slopes=Float64Array.from({length:rows},(_,k)=>{
    const sin=(k+.5)*1.24/rows-.5
    return sin/Math.sqrt(1-sin*sin)
  })
  for(const [i,{e,n,y}] of sites.entries())for(let j=0;j<width;j++){
    const a=2*Math.PI*(j+.5)/width,dx=-Math.sin(a),dz=Math.cos(a)
    let k=0,last=-y,prev=0,peak=-1
    for(let r=2;r<9800&&k<rows;r*=1.054){
      const h=Math.max(0,ground.elevation(e+dx*r,n+dz*r))-y
      const grad=(h-last)/(r-prev)
      peak=Math.max(peak,h/Math.sqrt(h*h+r*r))
      const end=Math.min(rows,Math.round((peak+.5)*rows/1.24))
      for(;k<end;k++){
        const at=(j+(k+i*rows)*width)*4
        // RGB stores log range, height above sea level and uphill grade.
        const tan=slopes[k]
        const d=prev&&tan!==grad?T.MathUtils.clamp((last-grad*prev)/(tan-grad),prev,r):r
        data[at]=Math.round(Math.log2(d)*(255/14))
        data[at+1]=Math.min(255,Math.round(Math.max(0,y+tan*d)*.5))
        data[at+2]=Math.round(255*Math.min(1,Math.max(0,grad)))
      }
      last=h;prev=r
    }
    // Store the horizon separately, retaining subpixel coverage of the ridge.
    const horizon=Math.round(T.MathUtils.clamp((peak+.08)/.82,0,1)*255)
    for(let line=0;line<rows;line++){
      const at=(j+(line+i*rows)*width)*4
      if(k&&line>=k)for(let c=0;c<3;c++)data[at+c]=data[at-width*4+c]
      data[at+3]=horizon
    }
  }
  const map=new T.DataTexture(data,width,rows*sites.length)
  map.wrapS=T.RepeatWrapping
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
const glassVertex=`
  attribute vec3 local,size;
  attribute vec4 room,axis;
  varying vec3 p,N,deck,span;
  varying vec4 windowUV,orientation;
  void main(){
    p=position;N=normal;deck=local;span=size;
    windowUV=room;orientation=axis;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
// Clear autumn sky reflected in both the glass and corrugated roof. Use
// the world position of the reflecting surface, including during a pass.
// The steel takes a softer sample of the same cloud deck as the panes.
export const houseReflection=`
  uniform sampler2D harvestSky;
  // Broad lobes of the July sky. Use the same moving cloud layer and
  // sun as summer.js. Fine cirrus falls below a pane's reflection filter.
  vec3 summerReflection(vec3 point,vec3 dir,float level){
    vec3 v=julyRay(point,dir);
    vec2 q=vec2(atan(v.x,v.z)*(.5/PI)+julyAzimuth,asin(clamp(v.y,.0,1.))*(2./PI));
    vec3 flux=exp2(textureLod(harvestSky,q,level).rgb*(255./68.))-1.;
    float height=max(.0,dir.y);
    vec3 clear=vec3(.017,.063,.351)+vec3(.557,.804,.739)*exp(-vec3(5.28,4.22,1.97)*height);
    clear+=vec3(.001,.043,.141)*exp(-sq((height-.197)*6.4));
    float white=clamp((flux.r/(.028+flux.b)-.455)*2.38,.0,1.);
    float cover=white*smoothstep(.152,.746,flux.g)*(1.-smoothstep(1.13,2.87,flux.g));
    vec3 body=vec3(.836,.967,1.204)*(.374+.394*min(1.26,flux.g));
    float facing=max(.0,dot(dir,sunDir));
    vec3 sky=mix(clear,body,.761*cover)+vec3(.094,.101,.094)*pow(facing,9.);
    return mix(mist(dir),sky,smoothstep(.002,.064,height));
  }
  vec3 clearReflection(vec3 point,vec3 direction,float level){
    vec3 v=cloudRay(point,direction);
    vec2 q=vec2(atan(v.x,v.z)*(.5/PI)+clearAzimuth,asin(clamp(v.y,.0,1.))*(2./PI));
    vec3 flux=exp2(textureLod(harvestSky,q,level).rgb*(255./68.))-1.;
    return flux*vec3(1.386,1.547,1.374)/(1.+.842*flux.g)+vec3(.074,.136,.184);
  }
`
const glassFragment=shared+houseReflection+`
  uniform sampler2D skyline,turf;
  uniform float profileHeight;
  varying vec3 deck,span;
  varying vec4 windowUV,orientation;
  vec3 landscape(vec3 r,float tintWeight){
    float az=atan(r.x,r.z)*(.5/PI);
    vec2 uv=vec2(az,asin(clamp(r.y,0.,1.))*(2./PI));
    vec3 sky=vec3(.018,.05,.072)*lightMix.z;
    if(lightMix.x>.001){
      vec3 day=textureLod(daySky,uv+vec2(.263+seconds*.000028,0.),.89).rgb;
      vec3 cloud=(exp2(day*(255./68.))-1.)*vec3(.447,.509,.556);
      if(harvest>.001)cloud=mix(cloud,clearReflection(p,r,.87),harvest);
      if(july>.001&&orientation.z>-.5)cloud=mix(cloud,summerReflection(p,r,.87),july);
      float silver=pow(max(.0,dot(r,sunDir)),77.);
      cloud+=silver*vec3(.681,.571,.418)*sunlight(p);
      vec3 dome=mix(vec3(.679,.761,.843),cloud,smoothstep(.016,.162,r.y));
      // At the sheltered front the clear sky shows up deep blue in
      // photo 02. Restore the colour lost when compressing its radiance
      // for the sky dome. The tint falls away at grazing angles.
      if(tintWeight>.0){
        float height=smoothstep(.012,.197,r.y);
        vec3 tint=mix(vec3(.991,1.388,1.967),vec3(.719,1.344,2.288),height);
        dome*=mix(vec3(1.),tint,(harvest+.55*july)*tintWeight);
      }
      sky+=lightMix.x*dome;
    }
    if(lightMix.y>.001){
      vec3 dusk=textureLod(duskSky,uv+vec2(.46,0.),.89).rgb;
      sky+=lightMix.y*(exp2(dusk*(255./68.))-1.)*vec3(.599,.432,.423);
    }
    sky=mix(sky,mix(mist(r),vec3(.243,.444,.569),smoothstep(.02,.38,r.y)),autumn);
    vec4 hit=texture2D(skyline,vec2(az,profileHeight*(clamp((r.y+.5)/1.24,.005,.995)+windowUV.w)));
    vec3 terrain=hit.rgb;
    float d=exp2(14.*terrain.r);
    // Reconstruct the first visible point in metres from the DEM
    // profile. Grass runs with the field even on a grazing reflection.
    vec2 dir=r.xz/max(.001,length(r.xz));
    vec2 at=p.xz+d*dir;
    vec2 ridgeUV=vec2(at.x+at.y*.43,terrain.g*510.);
    float strata=noise(ridgeUV*vec2(.019,.291))-.5;
    float face=fbm(at*.046);
    vec2 grass=texture2D(turf,at*.0261,-.32).rg-.5;
    float wind=noise(at*vec2(.063,.536));
    float bluff=smoothstep(.072,.57,.452*terrain.b+.779*terrain.g+.13*strata);
    vec3 field=vec3(.119,.147,.039)*max(.193,.331+1.189*face+.217*wind+.84*grass.x+.48*grass.y);
    vec3 rock=vec3(.041,.044,.052)*(.827+.853*strata+.216*face);
    vec3 ground=mix(field,rock,bluff);
    vec3 slope=surface(pastureTint(ground),vec3(0.,1.,0.),.718-.476*bluff);
    float fjord=1.-smoothstep(.0,.019,terrain.g);
    slope=mix(slope,mist(r)*vec3(.096,.146,.173),fjord);
    float ridge=hit.a*.82-.08;
    return mix(sky,air(slope,r,d),smoothstep(-.004,.004,ridge-r.y));
  }
  // Signed interval through a rectangular porch member in deck metres.
  float member(vec3 point,vec3 invRay,vec3 center,vec3 extent){
    vec3 mid=(center-point)*invRay,run=abs(invRay)*extent;
    vec3 near=mid-run,far=mid+run;
    return min(far.x,min(far.y,far.z))-max(.0,max(near.x,max(near.y,near.z)));
  }
  // Intersect reflected rays with the porch in its own axes. This preserves
  // parallax along the handrail and table without drawing another camera.
  vec3 veranda(vec3 r,vec3 view,vec3 origin){
    vec2 along=orientation.xy;
    vec3 v=vec3(dot(r.xz,along),r.y,dot(r.xz,vec2(-along.y,along.x)));
    float front=(origin.x-.108)/max(.002,-v.x);
    float left=span.z+${sideDeck};
    float side=((v.z<0.?left:span.z)-origin.z*sign(v.z))/max(.002,abs(v.z));
    vec3 q=origin+v*min(front,side);
    float x=front<side?q.z:q.x;
    float spacing=(span.z+left)/6.;
    float post=abs(mod(x+left+spacing*.5,spacing)-spacing*.5);
    float beam=abs(mod(q.y-.234+.132,.264)-.132);
    float gap=min(abs(q.y-.92)-.031,beam-.054);
    if(q.y<.178)gap=1.;
    if(front<side)gap=min(gap,post-.056);
    float timber=clamp(.5-gap/max(.007,fwidth(gap)),0.,1.);
    timber*=step(0.,q.y)*step(q.y,.951);
    // The long side rail turns past the eave. Its intersection cannot
    // determine the edge of the reflected roof on that side of the door.
    vec3 inv=1./mix(min(v,vec3(-.00001)),max(v,vec3(.00001)),step(vec3(.0),v));
    float corner=v.z>.0?span.z:-span.z;
    float upright=member(origin,inv,vec3(.259,1.2585,corner),vec3(.059,1.2585,.0615));
    float lintel=member(origin,inv,vec3(1.0085,2.55,corner),vec3(.8705,.079,.071));
    float support=max(upright,lintel);
    timber=max(timber,smoothstep(-.005,.005,support));
    float board=.36+.63*noise(vec2(x*2.33,q.y*39.4));
    vec3 wood=vec3(.174,.047,.027)*board*mix(.46,1.,step(q.y,1.04));
    float pitch=.972/span.z;
    float hit=min((3.58-origin.y-pitch*origin.z)/max(.001,v.y+pitch*v.z),
      (3.58-origin.y+pitch*origin.z)/max(.001,v.y-pitch*v.z));
    vec2 roof=origin.xz+v.xz*hit;
    if(roof.x>.0&&roof.x<${porchDepth}&&abs(roof.y)<span.z+${eaveLip}){
      timber=1.;
      float cut=abs(fract(roof.x/.144+.5)-.5);
      wood=vec3(.083,.029,.012)*(.213+.57*noise(roof*vec2(38.,1.7)))
        *(.34+.66*smoothstep(.0,.056,cut));
    }
    if(q.y<0.){
      vec2 floor=origin.xz-v.xz*origin.y/v.y;
      float rows=floor.y< -span.z?round(${sideDeck}/.145):round(2.*span.z/.145);
      float row=(floor.y+span.z)*rows/(floor.y< -span.z?${sideDeck}:2.*span.z);
      float seam=abs(fract(row+.5)-.5);
      float dry=noise(floor*vec2(2.17,63.7));
      wood=vec3(.203,.108,.077)*(.51+.69*dry)*(.29+.71*smoothstep(.0,.038,seam));
      wood*=.62+.37*smoothstep(.41,1.,floor.x);
      timber=1.;
    }
    if(v.y<-.01){
      vec2 centre=vec2(.921,1.57*orientation.w);
      // Trestles, plank seats and top, in order from the ground up.
      for(int j=0;j<2;j++){
        float side=j==0?-1.:1.;
        float t=(centre.y+side*.674-origin.z)/(v.z+.00001);
        vec3 leg=origin+v*t;
        float dx=abs(leg.x-centre.x);
        if(t>0.&&leg.y>0.&&leg.y<.738&&
            (abs(dx-.471+.48*leg.y)<.057||(dx<.654&&abs(leg.y-.356)<.05))){
          timber=1.;wood=vec3(.054,.021,.013);
        }
      }
      for(int j=0;j<2;j++){
        float y=j==0?.449:.777;
        vec3 top=origin+v*(y-origin.y)/v.y;
        vec2 d=abs(top.xz-centre);
        float edge=j==0?abs(d.x-.557)-.125:d.x-.329;
        if(origin.y>y&&edge<0.&&d.y<.913){
          float strip=abs(fract(edge/(j==0?.125:.132)+.5)-.5);
          float grain=.52+.82*noise(top.xz*vec2(37.,3.53));
          wood=vec3(.33,.161,.114)*grain*(.33+.67*smoothstep(.0,.071,strip));
          wood+=vec3(.047,.061,.052)*smoothstep(.931,1.221,grain);
          timber=1.;
        }
      }
    }
    return mix(view,surface(wood,vec3(0.,1.,0.),.57),timber);
  }
  // From an oblique angle the opposite window is visible through the
  // corner of the sitting room (gallery 02 and 13). Intersect its sash
  // in cabin metres so the opening moves independently of the reflection.
  vec3 cornerView(vec3 inside,vec3 ray,bool front){
    vec2 a=orientation.xy;
    vec3 v=vec3(dot(ray.xz,a),ray.y,dot(ray.xz,vec2(-a.y,a.x)));
    float t=front?(-span.z-.025-deck.z)/min(-.001,v.z):
                  (${porchDepth}-.025-deck.x)/min(-.001,v.x);
    if(t<.0||t>6.4)return inside;
    vec3 q=deck+t*v;
    float edge;
    if(front){
      float u=q.x-${porchDepth+kitchen.offset};
      float y=q.y-${kitchen.sill};
      edge=min(${kitchen.width*.5-.042}-abs(u),${kitchen.height*.5-.042}-abs(y-${kitchen.height*.5}));
      edge=min(edge,min(abs(u-${kitchen.width*.095})-.028,abs(y-${kitchen.height*2/3})-.022));
      if(u>${kitchen.width*.095})edge=min(edge,abs(y-${kitchen.height*.355})-.022);
    }else{
      float z=abs(q.z);
      edge=min(.896-abs(z-1.673),.854-abs(q.y-1.203));
      edge=min(edge,min(abs(z-1.851)-.028,abs(q.y-1.501)-.022));
      if(z>1.851)edge=min(edge,abs(q.y-.944)-.022);
      edge=max(edge,min(.338-z,.926-abs(q.y-1.134)));
    }
    if(edge<-.022)return inside;
    vec3 view=landscape(ray,0.);
    if(!front)view=veranda(ray,view,q);
    float opening=smoothstep(-.018,.024,edge)*(1.-smoothstep(31.,64.,distance(p,cameraPosition)));
    return mix(inside,view,.61*opening*lightMix.x);
  }
  // The door at the back of the cottage looks across the enclosed bath.
  // Its local origin is the rear post at deck height. Reflected rays see
  // the slats, the round surround and the lid before the distant hillside.
  vec3 bathView(vec3 r,vec3 view){
    vec2 along=orientation.xy;
    vec3 v=vec3(dot(r.xz,along),r.y,dot(r.xz,vec2(-along.y,along.x)));
    float rear=(-.07-deck.x)/max(.001,v.x);
    float screen=(deck.z-.026)/max(.001,-v.z);
    float turn=${(bathLength-screenLength)/returnDepth};
    float gate=(deck.x+${screenLength}+turn*deck.z)/max(.001,-v.x-turn*v.z);
    float t=min(rear,screen);
    vec3 q=deck+t*v;
    if(gate<t){
      t=gate;
      q=deck+t*v;
      if(q.z>${returnDepth})return view;
    }
    float alongBoard=screen<t+.001?q.x:q.z;
    float drop=gate==t?min(.12,.12*q.z/${returnDepth}):.0;
    float u=(q.y+drop)/${screenPitch};
    float grain=noise(vec2(alongBoard*2.76,q.y*36.));
    float gap=smoothstep(.824,.889,fract(u))*(1.-smoothstep(.921,1.,fract(u)));
    float top=(rear==t?${12*screenPitch}:${10*screenPitch})+.013-drop;
    vec3 timber=vec3(.213,.053,.028)*(.42+.93*grain);
    if(q.y<.0){
      vec2 uv=deck.xz+v.xz*max(.0,deck.y)/max(.001,-v.y);
      float seam=abs(fract(uv.y/.145+.5)-.5);
      timber=vec3(.127,.052,.03)*(.35+.65*smoothstep(.0,.061,seam))*(.53+.71*grain);
      gap=0.;
    }
    vec2 delta=deck.xz-vec2(-1.758,1.281);
    float len=max(.001,dot(v.xz,v.xz));
    float b=dot(delta,v.xz);
    float det=b*b-len*(dot(delta,delta)-1.);
    float wall=(-b-sqrt(max(.0,det)))/len;
    float y=deck.y+wall*v.y;
    if(det>.0&&wall>.0&&wall<t&&y>.0&&y<.792){
      vec2 radial=normalize(delta+wall*v.xz);
      vec2 normal=along*radial.x+vec2(-along.y,along.x)*radial.y;
      float lip=smoothstep(.626,.803,y);
      vec3 n=normalize(vec3(normal.x,lip*.92,normal.y));
      vec3 vinyl=surface(vec3(.012,.016,.024),n,.47);
      return vinyl+mist(reflect(r,n))*(.009+.023*lip);
    }
    if(v.y<-.01){
      float lid=(deck.y-1.006)/-v.y;
      vec2 pt=delta+lid*v.xz;
      if(lid>.0&&lid<t&&pt.y<-.024&&length(pt)<.96){
        return surface(vec3(.446,.419,.367),vec3(.0,1.,.0),.67);
      }
      float pool=(deck.y-.777)/-v.y;
      float rim=length(delta+pool*v.xz);
      if(pool>.0&&pool<t&&rim<1.){
        float wave=noise((delta+pool*v.xz)*12.14+vec2(.36,-.22)*seconds);
        vec3 col=mix(vec3(.147,.236,.319)*(.563+.746*wave),vec3(.027,.039,.049),smoothstep(.848,.896,rim));
        return surface(col,vec3(.0,1.,.0),.67);
      }
    }
    vec3 wallColor=surface(timber,vec3(0.,1.,0.),.51);
    return mix(wallColor,view,max(.77*gap,smoothstep(top-.014,top+.014,q.y)));
  }
  // Mýrar has no overhang in front of the glazing. Intersect the two
  // open rails and the slatted screen in the north terrace coordinate frame.
  vec3 terrace(vec3 r,vec3 view){
    vec2 axis=orientation.xy;
    vec3 v=vec3(dot(r.xz,axis),r.y,dot(r.xz,vec2(-axis.y,axis.x)));
    bool entry=deck.x>5.01&&deck.x<5.29;
    if(entry&&v.x>.0){
      float end=(6.19-deck.x)/v.x;
      float gap=(2.525-deck.z)/max(.001,v.z);
      float floorHit=(-.051-deck.y)/min(-.001,v.y);
      if(v.y<.0&&floorHit<end){
        vec2 hit=deck.xz+floorHit*v.xz;
        float edge=abs(fract(hit.y/.137+.5)-.5);
        vec3 wood=vec3(.281,.17,.084)*(.42+.67*noise(hit*vec2(4.81,39.1)));
        return surface(wood,vec3(0.,1.,0.),.672)*(.421+.579*smoothstep(.01,.063,edge));
      }
      // Reflections in the west-facing door also see the short return
      // of the deck, up to the point where the viewer passes the rail.
      if(gap<end){
        vec3 point=deck+end*v;
        float beam=min(abs(point.y-.373),abs(point.y-.76));
        float post=abs(fract((point.z-2.525)/1.21+.5)-.5);
        float cover=(1.-smoothstep(.036,.063,min(beam,post)))*step(point.y,.861);
        return mix(view,surface(vec3(.024,.091,.017),vec3(.0,.72,.69),.48),cover);
      }
    }
    if(deck.z<2.49||v.z<=.0)return view;
    float front=(4.929-deck.z)/max(.001,v.z);
    float edge=v.x<0.?-.093:6.19;
    float side=abs(edge-deck.x)/max(.001,abs(v.x));
    vec3 q=deck+v*min(front,side);
    vec2 g=q.xz;
    float grain=noise(g*vec2(23.,2.14));
    float timber=.179+.189*grain;
    vec3 tint=vec3(.123,.224,.052)*timber;
    if(q.y<-.05){
      vec2 at=deck.xz-v.xz*(deck.y+.051)/min(-.001,v.y);
      float line=abs(fract(at.y/.139+.5)-.5);
      vec3 oak=vec3(.207,.138,.079)*(.33+.51*noise(at*vec2(2.14,31.)))*smoothstep(.01,.056,line);
      return surface(oak,vec3(.0,1.,.0),.73);
    }
    float beam=min(abs(q.y-.38),abs(q.y-.767))-.054;
    if(front<side)beam=min(beam,abs(fract((q.x+.044)/1.545+.5)-.5)*1.545-.046);
    float cover=(1.-smoothstep(-.009,.018,beam))*step(q.y,.862);
    if(side<front&&v.x<0.){
      float board=abs(fract((q.z-2.525)/.134)-.5);
      cover=max(cover,(1.-smoothstep(.32,.46,board))*step(q.y,1.93));
    }
    return mix(view,surface(tint,vec3(.0,.676,.737),.62),cover);
  }
  // Small solids behind the guest windows. Intersect them in room
  // coordinates so the side door and terrace see the same furnishings.
  float guestHit(vec3 eye,vec3 inv,vec3 halfSize){
    vec3 centre=-eye*inv;
    vec3 halfSpan=halfSize*abs(inv);
    vec3 a=centre-halfSpan,b=centre+halfSpan;
    float enter=max(a.x,max(a.y,a.z)),leave=min(b.x,min(b.y,b.z));
    return leave>=max(.0,enter)?max(.0,enter):1.e4;
  }
  // The three green cottages vary in colour and the drop of their blinds.
  // Intersect a shallow room in building coordinates, including the far
  // window. This lets reflections slide across the interior at low speed.
  vec3 guestRoom(vec3 ray,float ambient,float cloth,float pleat){
    vec2 axis=orientation.xy;
    vec3 v=vec3(dot(ray.xz,axis),ray.y,dot(ray.xz,vec2(-axis.y,axis.x)));
    vec3 signV=step(vec3(0.),v);
    vec3 side=mix(vec3(.117,.019,-2.396),vec3(4.927,2.592,2.396),signV);
    vec3 t=(side-deck)*(signV*2.-1.)/max(abs(v),vec3(.0001));
    float depth=max(.0,min(t.x,min(t.y,t.z)));
    vec3 q=deck+depth*v;
    float across=t.x<t.z?q.z:q.x;
    float unit=-orientation.z-2.;
    float floorHit=step(t.y,min(t.x,t.z))*step(v.y,0.);
    float lit=(lightMix.z+.181*lightMix.y)*(.453+.641*smoothstep(.144,.556,windowUV.z));
    vec3 nearLamp=(q-vec3(3.523,1.857,1.167-.113*unit))*vec3(.728,.565,.637);
    float wash=.286+1.051/(1.+dot(nearLamp,nearLamp));
    float shade=.626+.317*smoothstep(.0,.314,q.y);
    float trim=1.-smoothstep(.052,.079,q.y);
    float board=abs(fract(across/.249)-.5);
    vec3 wall=vec3(.061,.067,.067)*shade*(.897+.115*noise(q.xz*8.92));
    wall*=.774+.226*smoothstep(.0,.036+fwidth(board),board);
    wall*=1.-.38*trim;
    // The narrow casement beyond the kitchen. Its own glass is dark
    // after sunset, even when the work surface below it is lit.
    float east=step(t.x,min(t.y,t.z))*step(v.x,.0);
    float sill=max(abs(q.z+.721)-.233,abs(q.y-1.74)-.224);
    float window=east*(1.-smoothstep(-.014,.018,sill));
    wall=mix(wall,vec3(.006,.015,.024)+vec3(.166,.231,.304)*ambient,window);
    wall*=1.-.687*east*(1.-smoothstep(.014,.057,abs(sill)));
    float plank=abs(fract(q.x/.166+.5)-.5);
    vec3 floorTone=vec3(.043,.029,.018)*(.586+.778*noise(q.xz*vec2(13.28,2.076)));
    vec2 centre=vec2(3.617,1.186-.13*unit);
    vec2 footprint=(q.xz-centre)*vec2(.843,1.328);
    float shadow=.36+.64*smoothstep(.354,1.175,dot(footprint,footprint));
    wall=mix(wall,floorTone*shadow*(.68+.32*smoothstep(.0,.074,plank)),floorHit);
    vec3 inv=(signV*2.-1.)/max(abs(v),vec3(.0001));
    float hit=guestHit(deck-vec3(.436,.479,.534),inv,vec3(.301,.448,1.538));
    if(hit<depth){
      vec3 h=deck+v*hit;
      float seam=abs(fract((h.z+.981)/.498)-.5);
      wall=vec3(.091,.083,.069)*(.58+.36*smoothstep(.013,.042,.5-seam));
      if(h.y>.862)wall=vec3(.136,.082,.042)*(.809+.235*step(.917,h.y));
      else if(h.y<.121)wall*=.33;
      else if(abs(h.y-.742)<.022&&seam<.148)wall*=.14;
      depth=hit;
    }
    // Raked lounge chairs. The narrow bases, padded seats and sloped
    // backs intersect independently of the viewing direction.
    for(int i=0;i<2;i++){
      float k=float(i)*2.-1.;
      vec2 chair=centre+vec2(.536*k,.126*k);
      float spin=.253*k+.041*unit,c=cos(spin),s=sin(spin);
      mat2 rotate=mat2(c,s,-s,c);
      vec3 seat=deck;seat.xz=rotate*(deck.xz-chair);
      vec3 dir=v;dir.xz=rotate*v.xz;
      vec3 invSeat=(step(vec3(0.),dir)*2.-1.)/max(abs(dir),vec3(.0001));
      float base=guestHit(seat-vec3(.0,.179,.0),invSeat,vec3(.137,.176,.141));
      float pad=guestHit(seat-vec3(.0,.387,.008),invSeat,vec3(.32,.089,.298));
      seat.z+=.224*(seat.y-.39);
      dir.z+=.224*dir.y;
      invSeat.z=(step(.0,dir.z)*2.-1.)/max(.0001,abs(dir.z));
      float back=guestHit(seat-vec3(.0,.607,-.223),invSeat,vec3(.306,.313,.076));
      hit=min(base,min(pad,back));
      if(hit<depth){
        vec3 h=seat+hit*dir;
        vec3 fabric=mix(vec3(.009,.012,.013),vec3(.023,.019,.014),step(1.5,unit));
        float bevel=.703+.329*smoothstep(.255,.311,abs(h.x));
        wall=fabric*bevel*(hit==base?.216:hit==pad?1.284:.967);
        depth=hit;
      }
    }
    // A short pedestal extends to the floor under a round timber top.
    vec2 table=centre+vec2(-.028,.626);
    hit=guestHit(deck-vec3(table.x,.284,table.y),inv,vec3(.041,.281,.041));
    if(hit<depth){
      wall=vec3(.026,.016,.009);
      depth=hit;
    }
    float h=(.566-deck.y)*inv.y;
    float edge=length(deck.xz+h*v.xz-table);
    if(h>.0&&h<depth&&edge<.323){
      wall=vec3(.135,.089,.048)*(.47+.48*smoothstep(.0,.017,.323-edge));
    }
    // Glass stays reflective by day. Restrict the warm pool of light
    // at night to the interior, allowing for the drawn bathroom blind.
    vec3 lamps=vec3(1.396,.877,.521)*lit*(.848+.197*step(.5,unit));
    // Daylight reaches the kitchen across the lounge. The fitted blind
    // casts a softer patch near the top of the back wall by the casement.
    float day=.46+.489*smoothstep(-2.26,2.1,q.z)+.21*smoothstep(.13,1.83,q.y);
    day*=.71+.29*smoothstep(.0,.361,2.59-q.y);
    vec3 room=wall*(vec3(1.167,1.072,.962)*day*ambient+lamps*(1.643+5.164*wash));
    vec3 linen=(.626+.511*pleat)*vec3(.172,.149,.112)*(.851*ambient+.856*lamps);
    return mix(room,linen,cloth);
  }
  void main(){
    vec3 ray=normalize(p-cameraPosition);
    vec3 n=gl_FrontFacing?N:-N;
    vec2 uv=windowUV.xy;
    float heat=windowUV.z;
    float porch=1.-step(.5,abs(orientation.z-1.));
    bool bath=orientation.z>1.5;
    bool farm=orientation.z<-.5;
    float facing=clamp(abs(dot(ray,n)),.001,1.);
    vec2 stain=vec2(p.x+p.z,p.y);
    float film=noise(stain*vec2(61.,4.2));
    // Glazing is constrained along the frame. Use a millimetric bow in
    // each pane to turn the reflected ray, leaving the room ray intact.
    vec3 pane=n;
    if(!farm){
      vec2 q=2.*uv-1.;
      float volume=(.0013+.0016*heat)*min(span.x,span.y);
      vec2 slope=4.*volume*q*(1.-q.yx*q.yx)/span.xy;
      pane=normalize(n+vec3(n.z*slope.x,slope.y,-n.x*slope.x));
    }
    vec3 r=reflect(ray,pane);
    r.y+=.0028*(noise(stain*vec2(2.22,3.47))-.5);
    vec3 scene=landscape(r,porch*smoothstep(.457,.728,facing));
    if(orientation.z< -1.5)scene=terrace(r,scene);
    if(porch>.5)scene=veranda(r,scene,deck);
    if(bath)scene=bathView(r,scene);
    // UV runs along the original sash, even on the back-facing wall.
    // Flipping its tangent with the lighting normal reverses parallax.
    vec2 tangent=vec2(N.z,-N.x);
    vec2 shift=vec2(dot(ray.xz,tangent),ray.y)*(.184/max(.14,facing));
    vec2 inside=uv+shift/span.xy;
    // The south-facing side windows have a pale drawn curtain. Keep the
    // sheltered front door and sitting room dark behind the reflected sky.
    float u=inside.x*span.x;
    float pull=noise(vec2(4.49*u+.46*inside.y,11.721*heat));
    float fold=34.91*u+heat*17.+.47*inside.y+2.69*pull;
    float yarn=noise(vec2(59.3*u,inside.y*3.57));
    float pleat=.541+.096*sin(fold)+.071*sin(2.17*fold)+.21*(pull-.5)+.132*(yarn-.5);
    float selvedge=smoothstep(.44,.507,abs(inside.x-.496));
    float shade=(1.-.413*selvedge)*(.721+.272*smoothstep(.0,.279,1.-uv.y));
    float room=step(.167,heat)*step(heat,.84);
    float opening=mix(.235,.026,room);
    float cloth=(1.-porch)*smoothstep(opening-.031,opening+.031,abs(inside.x-.52)+.073*pleat);
    bool north=abs(orientation.z)<.5&&deck.z< -span.z&&span.x>1.2;
    if(north)cloth*=smoothstep(.422,.488,abs(inside.x-.5));
    if(bath)cloth*=.34;
    // Narrow windows at the farm have darker reveals and mostly open blinds.
    // One small cottage casement has a half-drawn blind above the opening.
    if(farm){
      float border=abs(inside.x-.458)-.471+.331*heat+.061*pleat;
      cloth=.29*smoothstep(-.017,.022,border)*step(.75,span.y);
      if(orientation.z< -1.5){
        float unit=-orientation.z-2.;
        float edge=.436-.082*step(1.5,unit)+.034*pleat;
        float curtain=step(.63,span.y)*smoothstep(edge,edge+.037,abs(inside.x-.517));
        float drop=.917-.162*step(span.x,.667)-.117*step(1.5,unit);
        float blind=smoothstep(drop-.008,drop+.014,inside.y);
        cloth=max(.573*curtain,.824*blind);
        if(span.x<.55)cloth=max(cloth,.83);
      }
    }else if(span.x<.68&&heat>.45){
      cloth*=.06+.94*smoothstep(.488,.501,inside.y+.01*pleat);
    }
    float light=smoothstep(.0,.43,dot(n,sunDir))*(.74+.26*smoothstep(.0,.14,1.-uv.y));
    float edge=min(min(uv.x,1.-uv.x)*span.x,min(uv.y,1.-uv.y)*span.y);
    float reveal=.227+.773*smoothstep(.028,.093,edge);
    reveal*=.864+.136*smoothstep(.036,.292,edge);
    float ambient=lightMix.x+.32*lightMix.y+.056*lightMix.z;
    // In both autumn flights the ridge blocks the low sun. The linen
    // loses its direct beam and only the last small casement stays pale.
    float shadeDusk=farm?.0:autumn;
    float lastRoom=smoothstep(5.97,6.41,deck.x)*step(span.z,deck.z);
    cloth=mix(cloth,max(cloth,.71),lastRoom*shadeDusk);
    light*=1.-.94*shadeDusk;
    ambient*=1.-shadeDusk*(.849-.38*lastRoom);
    // The exposed linen catches a warm band below the lip of the
    // roof. At the entrance a second set of drapes is pulled clear
    // of the doorway, 43 cm back from the exterior glass.
    float linen=.046+.762*light+.048*shadeDusk*lastRoom;
    vec3 interior=vec3(.007,.009,.011)+vec3(.951,.797,.536)*cloth*(.517+pleat)*shade*linen;
    if(porch>.5&&span.x>1.2){
      float depth=abs(deck.z+2.37*shift.x);
      float hem=smoothstep(2.106+.072*pleat,2.161+.074*pleat,depth);
      float drop=.546+.371*smoothstep(.034,.474,1.-inside.y);
      interior+=vec3(.121,.094,.061)*hem*(.149+.794*pleat)*shade*drop;
    }
    // Light on the cloth falls off beneath the overhang. Keep the
    // reflected view, the lamps and the white farmhouse independent.
    if(!farm){
      float shade=lightMix.x*(1.-autumn)*smoothstep(22.,94.,distance(p,cameraPosition));
      interior*=1.-shade*(.811+.157*smoothstep(.11,.91,uv.y));
    }
    interior*=ambient;
    if((north||porch>.5)&&lightMix.x>.01)interior=cornerView(interior,ray,!north);

    vec2 lamp=inside-vec2(.249+.49*heat,.62);
    float glow=(.109+2.21*exp(-7.26*dot(lamp,lamp)))*(.463+.706*pleat+.44*cloth);
    if(orientation.z< -1.5)interior=guestRoom(ray,ambient,cloth,pleat);
    else interior+=vec3(1.361,.662,.261)*heat*heat*(lightMix.z+.205*lightMix.y*(1.-shadeDusk))*glow;
    float fresnel=(farm?.089:.112)+.769*pow(max(0.,1.-facing),3.72);
    fresnel+=porch*(.033+.212*smoothstep(.15,.79,1.-facing));
    if(bath)fresnel+=.113;
    if(!farm)fresnel+=.101*july*smoothstep(-.061,.208,r.y);
    if(orientation.z< -1.5)fresnel+=.039+.193*smoothstep(-.086,.293,r.y);
    fresnel=min(.951,fresnel);
    vec3 lit=(interior*(1.-fresnel)+scene*fresnel*(.962+.083*film))*reveal;
    if(!farm){
      // Salt dries in thin runs below the sill and on the lower bead.
      // Keep it in the pane's coordinates as the reflections move.
      float close=1.-smoothstep(3.1,8.7,distance(cameraPosition,p));
      float bead=1.-smoothstep(.038,.139,edge);
      vec2 point=uv*span.xy;
      float streak=noise(point*vec2(158.,5.13));
      float drip=noise(point*vec2(62.,24.4)+.54*streak);
      float trace=smoothstep(.683,.931,.63*drip+.61*streak-.14*film);
      float dew=(.16+.84*bead)*trace*close;
      lit=mix(lit,vec3(.36,.38,.41)*ambient,.147*dew);
    }
    gl_FragColor=vec4(air(lit,ray,distance(cameraPosition,p)),1.);
    #include <colorspace_fragment>
  }
`

// The yard is assembled after all the buildings. Finish the window batch
// there and return the same footprints to prune stems beneath the decks.
export function finishCabins(scene,uniforms,ground,shades){
  const panes=glazing.get(shades)
  if(!panes)return []
  glazing.delete(shades)
  const map=panorama(ground,panes.sites)
  const geometry=new T.BufferGeometry()
  for(const name of ['position','room','local','size','axis']){
    const width=name==='room'||name==='axis'?4:3
    geometry.setAttribute(name,new T.Float32BufferAttribute(panes[name],width))
  }
  geometry.setIndex(panes.index)
  geometry.computeVertexNormals()
  const material=new T.ShaderMaterial({vertexShader:glassVertex,fragmentShader:glassFragment,
    uniforms:{...uniforms,skyline:{value:map},profileHeight:{value:1/panes.sites.length}},side:T.DoubleSide})
  material.addEventListener('dispose',()=>map.dispose())
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Hálsaból · 门廊和侧窗'
  scene.add(mesh)
  const cabins=panes.sites.filter(site=>!site.farm).sort((a,b)=>a.isWest-b.isWest)
  uniforms.cottageDeck={value:cabins.map(({point,w,Y,half})=>{
    const [e,n]=point(-w*.5,0)
    return new T.Vector4(-e,n,Y,half)
  })}
  uniforms.cottageAxis={value:cabins.map(({c,s,w})=>new T.Vector3(c,-s,w-rearLip))}
  return cabins
}

// The local wall faces ±Z. Rotate a gable (a face normal to X) by 90°.
// Coordinates supplied to the texture are in metres on the actual surface.
function panel(b,x1,x2,y,z,h,col,kind=wood,brightness=1){
  b.quad([x1,y,z],[x2,y,z],[x2,y+h,z],[x1,y+h,z],col,
    brightness,Math.abs(x2-x1),h,kind)
}
// Each overlapping course throws its own shadow at the eaves. The
// tiny fraction in the surface code indexes the row of the plank scan.
function siding(b,x1,x2,Y,z,h,col,side,holes,brightness=1){
  const rows=Math.round(h/.145),step=h/rows
  // At 700 m one depth-buffer interval is wider than the reveal. Cut
  // proper openings through both the face and the lip of every course.
  // Preserve the uncut UVs on either side of the jamb and at the lintel.
  holes.sort((a,b)=>a[0]-b[0])
  function strip(y,top,from,to,kind){
    const levels=[y,top]
    for(const [,,sill,head] of holes){
      if(sill>y&&sill<top)levels.push(sill)
      if(head>y&&head<top)levels.push(head)
    }
    levels.sort((a,b)=>a-b)
    const vertex=(x,q)=>{
      const t=(q-y)/(top-y)
      return [x,q,z+side*(from+(to-from)*t),x-x1,t*step]
    }
    for(let j=1;j<levels.length;j++){
      const low=levels[j-1],high=levels[j]
      if(high-low<1e-6)continue
      let x=x1
      const piece=right=>{
        if(right>x)b.facet([vertex(x,low),vertex(right,low),vertex(right,high),vertex(x,high)],
          col,kind?brightness:.589,kind)
      }
      for(const [left,right,sill,head] of holes)if(low<head&&high>sill){
        piece(left);x=right
      }
      piece(x2)
    }
  }
  for(let i=0;i<rows;i++){
    const y=Y+i*step
    strip(y+.004,y+step,.015,0,wood+.001*(i+1))
    strip(y,y+.004,0,.015,0)
  }
}
function end(b,x,z,draw){
  b.frame([x,z],0,1,draw)
}
// The handle and the three knuckles on the opposite stile all stand
// proud of the rebate. Local +Z faces out of the glazed door.
function doorFittings(b,x,y,z,w,h,side,trim){
  b.frame([x,z],side,0,()=>{
    const u=w*.5-.072,latch=y+.902,metal=0x887b69
    for(const k of [-1,1]){
      b.slab(k*u,y+.026,.074,.092,h-.046,.086,trim)
      b.slab(k*(u-.049),y+.041,.068,.013,h-.079,.027,0x36251b)
      b.slab(0,y+h*.5+k*(h*.5-.058)-.041,.071,w-.084,.082,.079,trim)
    }
    b.slab(0,y-.037,.132,w+.047,.014,.11,0x645443)
    for(const t of [.12,.51,.871]){
      const a=y+h*t
      b.tube(-u-.046,a,.129,.012,.012,.082,darkSteel,7)
      b.tube(-u-.046,a+.041,.129,.014,.014,.01,metal,7)
      b.slab(-u-.021,a+.014,.118,.043,.052,.009,steel)
    }
    b.slab(u,latch-.128,.124,.069,.197,.017,0x655947)
    for(const t of [-.11,.051])b.slab(u,latch+t,.134,.009,.009,.006,metal)
    for(const [Y,r,Z] of [[latch-.072,.018,.145],[latch,.023,.194]]){
      const at=(i,z)=>[u+r*Math.cos(i*Math.PI/5),Y+r*Math.sin(i*Math.PI/5),z]
      for(let i=0;i<10;i++){
        const front=at(i,Z),next=at(i+1,Z)
        b.quad(at(i,.13),at(i+1,.13),next,front,steel,1,1,1,.208)
        b.tri([u,Y,Z],front,next,metal)
      }
    }
    b.slab(u,latch-.08,.145,.005,.019,.004,darkSteel)
    const grip=(i,x,r)=>[x,latch+r*Math.cos(i*Math.PI/4),.193+r*Math.sin(i*Math.PI/4)]
    for(let i=0;i<8;i++){
      b.quad(grip(i,u+.008,.016),grip(i+1,u+.008,.016),grip(i+1,u-.129,.013),
        grip(i,u-.129,.013),metal,1,1,1,.208)
      b.tri(grip(0,u-.132,0),grip(i,u-.129,.013),grip(i+1,u-.129,.013),metal)
    }
  })
}
function windowFrame(b,x,y,z,w,h,side,frame,columns=2,rows=2,warm=1,glaze,holes){
  const front=z+side*(glaze?.019:.057)
  const margin=glaze?.036:.055
  const backing=holes?front-side*.178:front
  panel(b,x-w*.5-margin,x+w*.5+margin,y-.047,backing,h+.094,dark,paint,.55)
  const inset=.062,thick=.064
  const rail=(u,v,l,g,tint)=>b.slab(u,v,front+side*.054,l,g,.095,tint)
  // The broad side casement has a full-height fixed light at left,
  // with a shorter opening light at right, unlike the balcony glazing.
  const offset=columns===2&&rows===2&&w>1.24&&w<1.3
  const transom=glaze&&rows===3
  const opening=transom&&side>0?Math.sign(x):1
  const divide=transom?opening*w*.095:offset?w*.064:0
  const pane=glass+warm*.025
  const plane=front+side*(glaze?.006:.021),x1=x-w*.5,x2=x+w*.5
  if(holes){
    const l=x1+.015,r=x2-.015,lo=y+.014,hi=y+h-.014
    holes.push([l,r,lo,hi])
    for(const u of [l,r])b.quad([u,lo,backing],[u,hi,backing],[u,hi,plane],[u,lo,plane],dark,.57)
    for(const v of [lo,hi])b.quad([l,v,backing],[r,v,backing],[r,v,plane],[l,v,plane],dark,.64)
  }
  // A continuous sheet behind the sash keeps curtains in register.
  if(glaze)glaze(x,y,plane,w,h,warm)
  else b.quad([x1,y,plane],[x2,y,plane],[x2,y+h,plane],[x1,y+h,plane],0x526478,1,1,1,pane)
  for(let i=0;i<=columns;i++){
    const trim=i===0||i===columns?inset:thick*.59
    rail(x-w*.5+i*w/columns+(i===1?divide:0),y-inset,trim,h+inset*2,frame)
  }
  for(let j=0;j<=rows;j++){
    const trim=j===0||j===rows?inset:thick*.61
    const part=offset&&j===1
    if(transom&&j===1)rail(x+.298*w*opening,y+.355*h,.405*w,trim,frame)
    else rail(part?x+w*.282:x,y+j*h/rows-trim*.5,part?w*.436:w,trim,frame)
  }
  b.slab(x,y-.096,front+side*.081,w+.174,.059,.181,frame)
  b.slab(x,y+h+.055,front+side*.057,w+.169,.042,.151,frame)
  const strip=side*.105+front
  for(const k of [-1,1])b.slab(x+k*(w*.5+.016),y-.05,strip,.018,h+.129,.017,0x977053)
  if(rows>1){
    // Dark glazing bead directly inside the painted sash and drip edge.
    const gasket=front+side*.039
    for(const k of [-1,1]){
      b.slab(x+k*(w*.5-.035),y+.015,gasket,.014,h-.031,.021,0x392822)
      b.slab(x,y+h*.5+k*(h*.5-.035)-.007,gasket,w-.056,.014,.021,0x45302a)
    }
    b.slab(x,y-.053,front+side*.174,w+.185,.017,.017,0x925844)
    // A smaller operable sash sits proud of the fixed glazing.
    const sign=opening
    const width=transom?.405*w:offset?.436*w:w
    const u=x+sign*(w-width)*.5
    const low=y+(transom?.355*h:0),height=transom?.312*h:.5*h
    for(const k of [-1,1]){
      const hinge=u+sign*(width*.5-.019)
      const yl=low+height*(.48+.288*k)-.034
      b.slab(u+k*(width*.5-.039),low+.026,strip,.029,height-.035,.031,frame)
      b.slab(u,low+height*.5+k*(height*.5-.024),strip,width-.059,.029,.031,frame)
      b.slab(hinge,yl,strip,.031,.078,.049,steel)
      b.slab(hinge,yl+.052,strip,.033,.011,.055,0x90795f)
    }
  }
}

function roof(b,center,base,length,depth,rise,color,trim,overhang=.36,pine=false){
  const x1=center-length*.5-overhang,x2=center+length*.5+overhang
  const side=pine?eaveLip:overhang
  const edge=base-rise*side*2/depth,span=depth*.5+side
  const top=base+rise
  for(const k of [-1,1]){
    const z=k*span
    const s=(y1,y2,c,kind,lit=1)=>b.quad([x1,y1,z],[x2,y1,z],[x2,y2,0],[x1,y2,0],
      c,lit,x2-x1,Math.hypot(z,y2-y1),kind)
    s(edge+.024,top+.024,color,sheet)
    // The soffit sees mostly bounced light from the deck. Its shadows
    // should continue into the gable instead of showing as a bright lid.
    s(edge-.137,top-.137,pine?0x8a4422:0x563827,pine?3.101:deck,pine?1.476:.54)
    b.slab(center,edge-.185,z+k*.044,x2-x1+(pine?0:.038),pine?.196:.217,.101,trim)
    for(const x of [x1,x2]){
      if(pine){
        const X=x+(x===x1?-.017:.017),length=Math.hypot(z,top-edge)
        b.quad([x,edge+.024,z],[x,top+.024,0],[x,top-.174,0],[x,edge-.174,z],post,.52)
        // The upper bargeboard overhangs a narrow recessed drip strip.
        b.quad([X,edge+.024,z],[X,top+.024,0],[X,top-.092,0],[X,edge-.092,z],trim,1.08,length,.116,.226)
        b.quad([X,edge-.092,z],[X,top-.092,0],[x,top-.092,0],[x,edge-.092,z],post,.71)
        b.quad([X,edge+.024,z],[X,top+.024,0],[x,top+.024,0],[x,edge+.024,z],cedar,.96)
        b.quad([X,edge+.024,z],[X,edge-.092,z],[x,edge-.092,z],[x,edge+.024,z],cedar,.77)
        b.quad([X,edge-.12,z],[X,top-.12,0],[X,top-.169,0],[X,edge-.169,z],cedar,1.06,length,.049,.226)
        b.quad([X,edge-.169,z],[X,top-.169,0],[x,top-.169,0],[x,edge-.169,z],cedar,.74)
      }else b.quad([x,edge+.024,z],[x,top+.024,0],[x,top-.174,0],[x,edge-.174,z],trim)
    }
  }
  if(pine)b.slab(center,top-.219,0,x2-x1,.109,.122,post)
  // Follow the pitch into both sheets and return the folded cap down
  // against each bargeboard. A flat lip would float on the steeper roofs.
  for(const k of [-1,1]){
    const lip=top+.021-2*rise*.117/depth,z=k*.117
    b.quad([x1-.018,top+.075,0],[x2+.018,top+.075,0],[x2+.018,lip,z],
      [x1-.018,lip,z],trim)
    for(const i of [-1,1]){
      const x=i<0?x1-.018:x2+.018
      b.quad([x,top+.075,0],[x,lip,z],[x,lip-.037,z],[x,top-.027,0],trim,.77)
      b.quad([x,lip,z],[x,lip-.037,z],[x-.022*i,lip-.037,z],[x-.022*i,lip,z],trim,.59)
    }
  }
}
function gables(b,x1,x2,y,d,h,col){
  for(const x of [x1,x2])b.tri([x,y,-d*.5],[x,y,d*.5],[x,y+h,0],col,.79)
}

// Thresholds are level even when the DEM falls sharply across a doorway.
// A small, tapered gravel fill meets the existing slope on all four sides.
// Its narrow end extends under the sill. The same finished triangles are
// sampled by nearby planting and by the flight clearance check.
function landing(pads,point,foot,xy,half,front,side,back,level){
  const narrow=half<1,step=narrow?.135:.232,start=pads.vertices.length
  const width=half+side+(narrow?0:1.88),length=front+back
  const cols=Math.ceil(2*width/step),rows=Math.ceil(length/step)
  const ramp=t=>t<0?1:t>=1?0:1-t*t*(3-2*t)
  function at(i,j){
    const u=(2*i/cols-1)*width,v=j/rows*length-back
    const [x,z]=xy(u,v),y=foot(x,z)
    const rim=narrow?1:1+.072*Math.sin(v*1.12+u*.44)+.036*Math.sin(v*2.31-u)
    // The west apron carries on under the door at the low end. Taper it
    // back into the drive before reaching the bend.
    const ledge=narrow||u<0?0:1.86*ramp((v-.34)/5.69)
    const shoulder=ramp((Math.abs(u)-half-ledge)/(side*Math.min(1.,rim)))
    const slope=ramp((v-.35)/(front-.35))*ramp((-v-.31)/(back-.31))
    const w=shoulder*slope
    const [east,north]=point(x,z)
    // Carry some of the natural downhill grade into the long driveway.
    // The two smaller landings stay level under each full tread.
    const target=level-(narrow?0:.124*Math.max(0,v-.52))
    pads.vertices.push(-east,y-.044+w*(Math.max(target-y,.061)+.044),north)
  }
  const [x,z]=xy(0,0),[ux,uz]=xy(1,0),[vx,vz]=xy(0,1)
  const flip=(uz-z)*(vx-x)<(ux-x)*(vz-z)
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const v=pads.vertices.length/3
    at(i,j)
    if(i&&j){
      const a=v-cols-2,c=v-1
      if(flip)pads.indices.push(a,c,v,a,v,a+1)
      else pads.indices.push(a,v,c,a,a+1,v)
    }
  }
  return padSurface(pads.vertices,start,cols,rows,point,xy,width,length,back)
}

function threshold(foot,xy,half){
  let top=-Infinity
  for(let j=0;j<=3;j++)for(let i=-6;i<=6;i++){
    top=Math.max(top,foot(...xy(i*half/6,-.34+j*.295)))
  }
  return top+.071
}

function stair(b,foot,x,half,exit,Y,trim,grade){
  const run=.292
  let count=Math.max(1,Math.round((Y-foot(x,exit*(half+1.22)))/.182)-1)
  let end,apron
  const xy=(u,v)=>[x+u,end+exit*v]
  // Iterate once more if a change in tread count moves the landing uphill.
  for(let i=0;i<4;i++){
    end=exit*(half+run*(count-.5))
    apron=threshold(foot,xy,.88)
    const candidate=Math.max(1,Math.round((Y-apron)/.177)-1)
    if(candidate===count||i===3)break
    count=candidate
  }
  grade(xy,.88,3.62,1.87,1.91,apron)
  const rise=(Y-apron)/(count+1)
  for(let j=0;j<count;j++){
    const z=exit*(half+run*(j+.5)),y=Y-rise*(j+1)
    b.slab(x,y-.071,z,1.416,.071,run-.008,0x815237)
    for(const k of [-1,1]){
      const X=x+.592*k
      b.slab(X,y-rise-.081,z,.115,rise+.036,run+.046,post)
      for(const v of [-.076,.076])b.slab(X,y-.009,z+v,.021,.013,.021,steel)
    }
  }
  // A continuous stringer ties the stair to the landing and the front beam.
  for(const k of [-1,1]){
    const X=x+.592*k,Z=end+exit*run*.5
    const A=Y-rise*.5-.083,B=apron+rise*.5-.083
    for(const side of [-1,1]){
      const u=X+.063*side
      b.quad([u,A,exit*half],[u,B,Z],[u,B-.163,Z],[u,A-.163,exit*half],cedar,.84)
    }
    b.quad([X-.063,A-.163,exit*half],[X-.063,B-.163,Z],[X+.063,B-.163,Z],[X+.063,A-.163,exit*half],post)
  }
  // The short opening beside the bath has a single step and no sloping
  // railing in the yard photograph. Continue its two bearers to ground.
  for(const k of [-1,1]){
    const X=x+k*.592
    const base=Math.min(apron-.145,foot(X,end)-.146)
    b.slab(X,base,end,.107,apron+rise-base-.059,.104,trim)
    b.slab(X,apron-.136,end,.211,.171,.203,0x656057)
  }
  return {x,end,level:apron,exit,start:exit*half}
}

// A sloping brace has the full thickness of the trestle leg on each side.
function brace(b,x,y,X,Y,z,width,depth,col){
  const face=(x,y,k)=>[x+k*width*.5,y]
  const a=face(x,y,-1),c=face(X,Y,-1),d=face(X,Y,1),f=face(x,y,1)
  for(const k of [-1,1]){
    const Z=z+k*depth*.5
    b.quad([...a,Z],[...c,Z],[...d,Z],[...f,Z],col,.93)
    const [u,v]=k>0?[f,d]:[a,c]
    b.quad([...u,z-depth*.5],[...v,z-depth*.5],[...v,z+depth*.5],[...u,z+depth*.5],col,.71)
  }
}

function picnic(b,x,Y,z){
  function slats(center,y,width,n){
    const pitch=width/n
    for(let i=0;i<n;i++){
      const X=center+(i+.5-n*.5)*pitch,w=pitch-.007
      b.slab(X,y-.044,z,w,.042,1.826,cedar)
      const board=i*.145
      b.facet([[X-w*.5,y,z-.913,0,board],[X-w*.5,y,z+.913,1.826,board],
        [X+w*.5,y,z+.913,1.826,board+.141],[X+w*.5,y,z-.913,0,board+.141]],
        i%2?0x9f5435:0xa35c3e,1.28,3.102)
      for(const k of [-1,1])b.tube(X,y-.009,z+k*.674,.008,.007,.012,steel,5)
    }
  }
  slats(x,Y+.777,.658,5)
  for(const k of [-1,1]){
    slats(x+.557*k,Y+.449,.251,2)
    const Z=z+k*.674
    for(const j of [-1,1]){
      brace(b,x+j*.478,Y-.015,x+j*.115,Y+.741,Z,.111,.069,0x754325)
      b.slab(x+j*.344,Y+.349,Z+k*.095,.026,.026,.024,steel)
    }
    b.slab(x,Y+.638,Z-k*.063,.608,.096,.074,post)
    b.slab(x,Y+.307,Z+k*.058,1.313,.099,.069,0x854a2c)
  }
  b.slab(x,Y+.309,z,.08,.113,1.42,post)
}

// The gable is made of shorter courses continuing above the window heads.
function boardEnds(b,x1,x2,Y,half,rise,col){
  const count=Math.ceil(rise/.145)
  for(const [side,x] of [[1,x1],[-1,x2]])end(b,x,0,()=>{
    for(let j=0;j<count;j++){
      const a=half*(1-j/count),f=half*(1-(j+1)/count)
      const y=Y+j*rise/count,h=rise/count,z=side*.012
      b.facet([[-a,y,z,half-a,0],[a,y,z,half+a,0],[f,y+h,0,half+f,.144],[-f,y+h,0,half-f,.144]],
        side===1?0x955232:col,(side===1?.872:.784)-.031*j,wood+.001*(j+7))
      b.quad([-a,y,0],[a,y,0],[a,y,z],[-a,y,z],post,.65)
    }
  })
}

function lantern(b,x,Y){
  const y=Y+1.64,z=.223
  b.slab(x,y+.024,.071,.119,.213,.153,steel)
  b.slab(x,y+.192,.163,.038,.042,.153,dark)
  b.tube(x,y-.016,z,.019,.087,.071,dark,8)
  b.tube(x,y+.243,z,.133,.022,.092,dark,8)
  b.tube(x,y+.329,z,.022,.017,.033,steel,5)
  for(let i=0;i<6;i++){
    const at=(j,h,r)=>[x+r*Math.sin(j*Math.PI/3),y+h,z+r*Math.cos(j*Math.PI/3)]
    b.quad(at(i,.055,.083),at(i+1,.055,.083),at(i+1,.24,.11),at(i,.24,.11),
      0xb1875b,1,1,1,glass+.026)
    const [u,,v]=at(i,0,.097)
    b.slab(u,y+.039,v,.022,.218,.021,dark)
  }
}

function deckBoards(b,x0,x1,Y,z0,z1,col){
  const rows=Math.round((z1-z0)/.145),pitch=(z1-z0)/rows
  // Only bridge the gap between chamfers. A foot centred on a joint
  // meets the deck without putting a second plane under every board.
  const depth=Y-.002
  let previous=z0
  for(let i=0;i<rows;i++){
    const a=z0+i*pitch,v=i*.145,z=a+pitch
    const gap=.0024+.00048*Math.cos(i*18.34)
    const lo=i?a+gap:a,hi=i===rows-1?z:z-gap
    if(i)b.quad([x0,depth,previous],[x1,depth,previous],[x1,depth,lo],[x0,depth,lo],0x241915,.38)
    previous=hi
    const top=(x,s,y=Y)=>[x,y,s,x-x0,v+.145*(s-a)/pitch]
    const u=lo+.0019,t=hi-.0019
    const grade=1.035+.121*Math.cos(i*2.14)
    b.facet([top(x0,u),top(x1,u),top(x1,t),top(x0,t)],col,grade,deck)
    for(const [ridge,edge] of [[u,lo],[t,hi]]){
      b.facet([top(x0,ridge),top(x1,ridge),top(x1,edge,depth),top(x0,edge,depth)],col,.91*grade,deck)
    }
    if(!i)b.quad([x0,Y,a],[x0,Y-.039,a],[x1,Y-.039,a],[x1,Y,a],post,.54)
    if(i===rows-1)b.quad([x0,Y,z],[x0,Y-.039,z],[x1,Y-.039,z],[x1,Y,z],post,.62)
  }
}

// A low round shield and the darker slats of the metal grille.
function bathLight(b,x,y,z){
  const ring=(a,r,Z)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z+Z]
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,t=(j+1)*Math.PI/6
    b.quad(ring(a,.12,0),ring(t,.12,0),ring(t,.118,.054),ring(a,.118,.054),darkSteel)
    b.quad(ring(a,.118,.054),ring(t,.118,.054),ring(t,.091,.062),ring(a,.091,.062),steel)
    const p=(a,r)=>[...ring(a,r,.062),.5+r*5*Math.cos(a),.5+r*5*Math.sin(a)]
    b.facet([p(a,.091),p(t,.091),p(0,0)],0x8b867a,1,glass+.017)
  }
  for(let j=0;j<4;j++){
    const h=.013+j*.022
    b.slab(x,y+h,z+.068,2*Math.sqrt(.009-h*h),.009,.013,darkSteel)
  }
}

function tub(b,cx,cz,level){
  const profile=[[.913,0],[.948,.04],[.979,.125],[.993,.334],[1.006,.526],[1.008,.661],
    [1.002,.73],[.975,.781],[.938,.803],[.893,.8],[.868,.758],[.848,.69]]
  // Preserve the profile angles in the same local frame as the screen.
  // The flexible rim curves through the highlight on the inside as well.
  const slope=profile.map((pt,j)=>{
    const [r,h]=profile[j-1]||pt,[R,H]=profile[j+1]||pt
    return Math.atan2(r-R,H-h)
  })
  const count=72
  const ring=(i,j)=>{
    const a=i*2*Math.PI/count,[r,h]=profile[j]
    return [cx+r*Math.cos(a),level+h,cz+r*Math.sin(a),a,slope[j]]
  }
  const water=[]
  for(let i=0;i<count;i++){
    for(let j=1;j<profile.length;j++){
      b.facet([ring(i,j-1),ring(i+1,j-1),ring(i+1,j),ring(i,j)],
        j<10?0x161e2b:0x5684aa,j>2?1:.62,.174)
    }
    const angle=i*2*Math.PI/count,u=Math.cos(angle),v=Math.sin(angle)
    water.push([cx+.871*u,level+.753,cz+.871*v,.5+.398*u,.5+.398*v])
  }
  b.facet(water,0x638da7,1,-.76)
  // The insulated lid folds back over the outer half of the tub.
  for(let j=0;j<2;j++){
    const y=level+.799+.102*j,z=cz-.024-j*.009
    const at=(i,h,r)=>[cx+Math.cos(i*Math.PI/20)*r,y+h,z-Math.sin(i*Math.PI/20)*r]
    for(let i=0;i<20;i++){
      for(const [h,H,r,R,c] of [[0,.013,.936,.969,0x243038],[.013,.081,.969,.964,0x323d48],
        [.081,.094,.964,.952,0x49505a],[.094,.103,.952,.922,0x262c35]]){
        b.quad(at(i,h,r),at(i+1,h,r),at(i+1,H,R),at(i,H,R),c,1,1,1,.164)
      }
      b.tri([cx,y+.107,z],at(i,.103,.922),at(i+1,.103,.922),j?0xbab4a5:0x47494b)
    }
    b.quad(at(0,0,.953),at(20,0,.953),at(20,.103,.947),at(0,.103,.947),0x364251)
    b.slab(cx,y+.079,z,1.911,.019,.026,0x53606a)
  }
  for(const k of [-1,1]){
    b.slab(cx+k*.86,level+1.001,cz-.091,.097,.018,.143,0x252d36)
    b.slab(cx+k*.86,level+1.016,cz-.073,.097,.023,.021,0x414851)
  }
}

function bathHose(b,box,z1,cx,cz,level){
  const knots=[[box,.566,z1-.218],[box-.016,.457,z1-.246],[box-.017,.229,z1-.25],
    [box-.031,.086,z1-.231],[box-.097,.029,z1-.22],[box-.29,.019,z1-.234],
    [cx-.047,.019,z1-.277],[cx-.286,.019,z1-.382],[cx-.381,.027,cz+.966],
    [cx-.408,.061,cz+.846]]
  const curve=new T.CatmullRomCurve3(knots.map(([x,y,z])=>new T.Vector3(x,level+y,z)))
  const segments=52,{normals,binormals}=curve.computeFrenetFrames(segments,false)
  let prev
  for(let i=0;i<=segments;i++){
    const p=curve.getPointAt(i/segments)
    const ring=Array.from({length:9},(_,j)=>{
      const a=j*Math.PI*.25
      return p.clone().addScaledVector(normals[i],.017*Math.cos(a))
        .addScaledVector(binormals[i],.017*Math.sin(a)).toArray()
    })
    if(prev)for(let j=0;j<8;j++){
      b.quad(prev[j],prev[j+1],ring[j+1],ring[j],i>1&&i<segments-2?0xf0ca38:0x695638,1,1,1,.124)
    }
    prev=ring
  }
  b.tube(box,level+.539,z1-.218,.022,.024,.062,0x786949,10)
  b.tube(box,level+.591,z1-.218,.026,.021,.064,steel,10)
  for(const y of [.547,.58,.606])b.tube(box,level+y,z1-.218,.025,.026,.008,0x999783)
  b.slab(box,level+.646,z1-.215,.089,.014,.018,0xa19e87)
  b.slab(box,level+.599,z1-.156,.033,.034,.143,steel)
  b.tube(box-.076,level,z1-.074,.013,.013,.674,darkSteel)
  for(const y of [.153,.432,.586])b.tube(box-.076,level+y,z1-.074,.017,.017,.016,0x8f8973)
}

function postCap(b,x,y,z,width){
  b.slab(x,y,z,width,.014,width,steel)
  for(let i=0;i<4;i++){
    const corner=j=>[x+(j<2?1:-1)*width*.5,y+.014,z+(j===0||j===3?-1:1)*width*.5]
    b.tri(corner(i),corner((i+1)%4),[x,y+.039,z],0x766e60,.837)
  }
}

// The bath rests on a single low platform. The privacy screen height
// follows the slat count in photo 11 and the outside posts in 13 and 15.
function bath(b,ground,right,half,Y,timber,trim){
  const z0=-half-bathDepth,z1=-half,stop=z0+returnDepth
  const low=right-bathLength,outer=right-screenLength,end=right+.045
  const level=Y+bathRise,front=right-2.85
  function platform(x,X,h,z,Z){
    b.slab((x+X)*.5,Y-.217,(z+Z)*.5,X-x,h-Y+.207,Z-z,0x513224)
    deckBoards(b,x,X,h,z,Z,0x815239)
  }
  const sill=z1-.538
  // One low step up from the porch, then the higher sill under the door.
  platform(low-.483,low,level,z1-1.192,sill)
  platform(low-.483,low-.213,level,sill,z1)
  platform(low-.213,front,Y+.287,sill,z1)
  platform(low,front,level,stop,sill)
  platform(outer,end,level,z0,stop)
  platform(front,end,level,stop,z1)
  // Shorten each successive plank at the diagonal turn by the entrance.
  for(let i=0;i<9;i++){
    const edge=t=>[outer+(low-outer)*t,level,z0+returnDepth*t]
    const a=edge(i/9),d=edge((i+1)/9-.002)
    const face=i?[a,[outer,level,a[2]],[outer,level,d[2]],d]:[a,[outer,level,d[2]],d]
    b.facet(face.map(([x,y,z])=>[x,y,z,x-low,z-z0]),0x815239,1.1,deck)
  }
  b.quad([outer,Y-.217,z0],[low,Y-.217,stop],[low,level,stop],[outer,level,z0],post)
  // Three posts on each side, sharing the taller corner. In the two
  // opposing photographs the shorter run drops to a low end by the stair.
  const cap=level+10*screenPitch,high=level+12*screenPitch
  for(const x of [outer,(outer+right)*.5]){
    b.slab(x,Y-.24,z0,.114,cap+.276-Y,.119,trim)
    postCap(b,x,cap+.036,z0,.153)
  }
  for(const dz of [0,bathDepth*.5,bathDepth-.084]){
    const x=right-.054,z=z0+dz
    b.slab(x,Y-.24,z,.134,high+.282-Y,.121,trim)
    postCap(b,x,high+.042,z,.161)
  }
  for(let j=-3;j<12;j++){
    const y=level+screenPitch*j
    if(j<10)b.slab((right+outer)*.5,y,z0,screenLength,.109,.052,j<0?timber:j%3?trim:0x83462f)
    b.slab(right-.04,y,z0+bathDepth*.5,.059,.109,bathDepth,j%3?trim:0x854931)
  }
  b.slab(right-.04,high-.019,z0+bathDepth*.5,.089,.033,bathDepth+.007,0x8e5136)
  b.slab((right+outer)*.5,cap-.019,z0,screenLength,.033,.092,0x8e5136)
  // The privacy return follows the drop to the back door.
  const toe=Math.min(Y-.23,ground(low,stop)-.103)
  b.slab(low,toe,stop,.112,cap-toe-.084,.115,trim)
  postCap(b,low,cap-.084,stop,.145)
  for(let i=-2;i<10;i++){
    const a=level+i*screenPitch,bottom=a-.12
    b.quad([outer,a,z0],[low,bottom,stop],[low,bottom+.109,stop],[outer,a+.109,z0],i%3?trim:0x854931)
    b.quad([outer,a+.109,z0],[low,bottom+.109,stop],[low+.052,bottom+.109,stop],[outer+.052,a+.109,z0],0x985741)
  }
  b.quad([outer-.046,cap+.014,z0],[low-.046,cap-.106,stop],
    [low+.108,cap-.106,stop],[outer+.108,cap+.014,z0],0x9d684b)
  for(const x of [right-.17,outer+.21]){
    const y=ground(x,z0)-.134
    if(y<level-.12)b.tube(x,y,z0+.143,.129,.096,level-y-.11,dark,6)
  }
  const cx=right-1.758,cz=z0+1.281
  tub(b,cx,cz,level)
  for(const x of [right-2.612,right-1.118])bathLight(b,x,cap-.178,z0+.034)
  b.frame([right-.07,z0],0,1,()=>{
    for(const z of [.826,2.404])bathLight(b,z,high-.278,0)
  })
  const box=right-1.273
  b.slab(box,level+.641,z1-.086,.251,.314,.182,0xc2c0b1)
  for(let j=0;j<4;j++)b.slab(box-.129,level+.711+.054*j,z1-.099,.012,.012,.103,0x72736b)
  b.slab(box,level+.919,z1-.106,.269,.038,.201,0xd9d7c9)
  bathHose(b,box,z1,cx,cz,level)
  return level
}

// Keep the millimetre bevel on the exposed rails, posts, stairs and window
// mouldings. Their texture follows the long axis even after a nested frame
// turns the whole gable. Flashing, fasteners and paint retain their finish.
const stain=new Set([post,cedar,0x8b482f,0xa34530,0x92412e,0xb4472e,0x815237,0x854a2c,
  0x83462f,0x854931,0x8e5136,0x9d5538,0x9e5b39,0x713026,0x977053,0x925844])
export function mill(b,select=(color,kind)=>!kind&&stain.has(color)){
  function slab(x,y,z,w,h,d,color,kind=0){
    const len=Math.max(w,h,d)
    if(!select(color,kind)||len<.217||Math.min(w,h,d)<.012){
      return b.slab(x,y,z,w,h,d,color,kind)
    }
    const dims=[w,h,d],axis=dims.indexOf(len),u=(axis+1)%3,v=(axis+2)%3
    const a=dims[u]*.5,r=dims[v]*.5,t=Math.min(.004,.22*a,.22*r)
    const inset=[[-a+t,-r],[a-t,-r],[a,-r+t],[a,r-t],[a-t,r],[-a+t,r],[-a,r-t],[-a,-r+t]]
    const shift=.113*Math.sin(.174*y+18.7*z+9.128*x)
    const at=(i,k,s)=>{
      const q=[x,y+h*.5,z]
      const [A,B]=inset[i%8]
      q[axis]+=len*k;q[u]+=A;q[v]+=B
      return [...q,q[axis]+5.89*shift,s+shift]
    }
    let start=0
    for(let i=0;i<8;i++){
      const stop=start+(i%2?t*1.414:2*((i===0||i===4?a:r)-t))
      const tone=(i%2?1.092:.841)+shift
      b.facet([at(i,-.5,start),at(i+1,-.5,stop),at(i+1,.5,stop),at(i,.5,start)],
        color,tone,i%2?.228:.226)
      start=stop
    }
    for(const k of [-.5,.5]){
      b.facet(inset.map(([A,B],i)=>[...at(i,k,0).slice(0,3),A,B]),color,.764,.23)
    }
  }
  return {...b,slab}
}

// The gallery's front elevation shows a beam running past the post
// carrying the antenna. The reverse views put a second rail along that
// uncovered return, interrupted by the short stair beside the screen.
function northPorch(b,ground,w,half,Y,trim,grade,exit){
  const left=-w*.5,gate=gateX(w),low=w*.5-rearLip-bathLength
  const north=-half-sideDeck,mid=north+sideDeck*.5
  b.slab((left+low)*.5,Y-.245,mid,low-left,.21,sideDeck,0x482d22)
  b.slab((left+low)*.5,Y-.361,north+.226,low-left-.08,.127,.185,0x392820)
  deckBoards(b,left,low,Y,north,-half,0x955b40)
  for(const x of [left+.223,(left+low)*.5,low-.211]){
    const z=north+.226,y=ground(x,z)-.149
    b.tube(x,y,z,.143,.138,Y-y-.103,0x292824,11)
    b.tube(x,y+.047,z,.212,.187,.168,0x514e47,9)
    b.slab(x,Y-.399,z,.339,.051,.321,0x47392f)
  }
  const a=left+.095,c=gate-.71,x=(a+c)*.5
  for(let i=0;i<=3;i++){
    const q=a+(c-a)*i/3
    if(i)b.slab(q,Y-.183,north+.052,.094,1.103,.104,trim)
    if(i===3)b.slab(q,Y+.951,north+.052,.154,.026,.155,steel)
    for(let j=0;j<3;j++)b.slab(q,Y+.231+j*.264,north-.048,.021,.021,.013,steel)
  }
  for(let j=0;j<3;j++){
    b.slab(x,Y+.18+j*.264,north-.017,c-a+.13,.108,.054,trim)
    b.slab((left+low)*.5,Y-.122*(j+1),north,low-left,.119,.048,trim)
  }
  b.slab(x,Y+.89,north+.031,c-a+.136,.061,.131,0x9e5b39)
  return stair(b,ground,gate,-north,exit,Y,trim,grade)
}

// The knee runs from the wall clips out to the gutter below the fascia.
function downpipe(b,x,Y,z,side){
  const knee=[[.153,2.213],[.162,2.26],[.215,2.293],[.536,2.411],[.589,2.452],[.601,2.49]]
  b.tube(x,Y-.187,z+side*.153,.055,.055,2.4,steel,8)
  for(const y of [.31,1.97])b.tube(x,Y+y,z+side*.153,.067,.067,.043,0x7e7a6b,8)
  let last
  for(let i=0;i<knee.length;i++){
    const [u,h]=knee[i],[a,l]=knee[Math.max(0,i-1)],[d,r]=knee[Math.min(knee.length-1,i+1)]
    const turn=i&&i<knee.length-1?Math.atan2(d-a,r-l):0
    const ring=Array.from({length:8},(_,j)=>{
      const p=j*Math.PI*.25,t=Math.sin(p)*.055
      return [x+.055*Math.cos(p),Y+h-Math.sin(turn)*t,z+side*(u+Math.cos(turn)*t)]
    })
    if(last)for(let j=0;j<8;j++){
      const k=(j+1)%8
      b.quad(last[j],last[k],ring[k],ring[j],steel)
    }
    last=ring
  }
}

function cottage(base,ground,w,half,Y,isWest,grade,panes,contact){
  const b=mill(base)
  const trim=isWest?0x8b482f:0xa34530,timber=isWest?0x92412e:0xb4472e
  const left=-w*.5,right=w*.5-rearLip,front=left+porchDepth
  const ht=2.68,rise=.972
  // A wood deck on piles. The substrate is the original sloping meadow.
  b.slab((left+right)*.5,Y-.245,0,right-left,.21,half*2+.11,0x482d22)
  for(const k of [-1,0,1]){
    b.slab((left+right)*.5,Y-.361,(half-.24)*k,right-left-.08,.127,.185,0x392820)
  }
  for(let j=0;j<=3;j++){
    const x=left+.22+(right-left-.44)*j/3
    for(let k=-1;k<=1;k++){
      const z=(half-.24)*k,y=ground(x,z)-.16
      if(Y-y>.13){
        b.tube(x,y,z,.153,.132,Y-y-.067,0x292824,11)
        contact(x,z,.389,.389,.991,.259)
        // Keep the downhill edge of the shoe buried on the west slope.
        b.tube(x,y+.06,z,.218,.193,.178,0x534f45,9)
        if(Y-y>.66){
          b.tube(x,Y-.436,z,.132,.14,.081,0x403633,8)
          b.slab(x,Y-.388,z,.357,.043,.337,0x47392f)
        }
      }
    }
  }
  // Small graded stone at the west piles, coarser rubble at the east
  // edge of the porch in the photograph from the yard.
  for(let j=0;j<48;j++){
    const t=(j+.5)/48
    const z=(2*half+sideDeck-.42)*t-half-sideDeck+.21,x=left+.294+.387*Math.sin(j*4.13)
    const y=isWest?porchGrade(ground(x,z),x-left,z,half,Y):ground(x,z)
    const r=Math.min(Y-y-.26,(isWest?.075:.153)*(1+.562*Math.cos(5.08*j)))
    if(r>.043&&Math.abs(z)>.249)b.frame([x,z],Math.cos(j*2.77),Math.sin(j*2.77),()=>{
      // A mound of gravel fills the same contact map as the footings.
      contact(x,z,1.94*r,1.79*r,.977,.081+.39*r)
      b.pebble(0,y-.042,0,1.17*r,.636*r,r,j%3?0x797566:0x464239)
      b.pebble(.874*r,y-.027,.366*r,.519*r,.396*r,.555*r,0x767165)
    })
  }
  deckBoards(b,left,front+.013,Y,-half,half,0x955b40)
  const exit=panes.exit,north=-half-sideDeck
  const span=half-north
  b.slab(left+.013,Y-.369,-sideDeck*.5,.026,.371,span+.109,post)
  for(let j=0;j<3;j++){
    const y=Y-.129*(j+1)
    b.slab(left+.016,y,-sideDeck*.5,.048,.126,span+.12,timber)
    const x=left-.01,z=half+.06,Z=north-.06
    b.quad([x,y,Z],[x,y,z],[x,y+.126,z],[x,y+.126,Z],0x843f2d,.664,z-Z,.126,wood+.001*(j+3))
  }
  const lower=northPorch(b,ground,w,half,Y,trim,grade,exit)
  const level=bath(b,ground,right,half,Y,timber,trim)
  for(const side of [-1,1]){
    const z=side*half
    const holes=[]
    b.slab(right-.01,Y,z,.134,ht,.144,trim)
    b.slab(front+.038,Y,z,.126,ht,.144,trim)
    b.slab((front+right)/2,Y+.02,z,right-front,.094,.134,post)
    for(let j=1;j<=2;j++){
      b.slab((front+right)*.5,Y-.119*j,z+side*.024,right-front,.113,.063,timber)
    }
    b.slab((left+front)*.5,Y-.118,z+side*.019,front-left,.124,.076,trim)
    b.slab((front+right)/2,Y+ht-.145,z,right-front,.147,.22,post)
    b.slab(left+.259,Y,z,.118,ht-.163,.123,trim)
    b.slab((left+front+.177)*.5,Y+ht-.209,z,front-left-.099,.158,.142,trim)
    // The ends of the rafters follow the soffit above the long wall.
    // The porch is open between the longitudinal beam and the fascia.
    for(let x=front+.132;x<right;x+=.81){
      const tip=(dx,u,dy)=>[x+dx,Y+ht-.07-u*rise/half+dy,z+side*u]
      const at=(dx,dy)=>tip(dx,eaveLip-.01,dy)
      for(const d of [-.037,.037]){
        b.quad(tip(d,.068,0),at(d,0),at(d,-.063),tip(d,.068,-.063),cedar)
      }
      b.quad(tip(-.037,.068,-.063),tip(.037,.068,-.063),at(.037,-.063),at(-.037,-.063),post)
    }
    if(side!==exit)for(let i=0;i<3;i++){
      b.slab((left+front)*.5,Y+.18+i*.264,z,front-left+.112,.108,.053,trim)
    }
    // Folded fascia and the steel gutter clipped onto the rafters.
    const lip=z+side*(eaveLip+.063),rim=Y+ht-.071
    b.slab(0,rim-.267,lip,w-.04,.099,.076,0x59362b)
    b.slab(0,rim-.17,lip+side*.035,w-.04,.025,.034,0x8a4634)
    for(let x=left+.35;x<right;x+=1.63)b.slab(x,rim-.286,lip,.039,.134,.143,0x51342d)
    b.slab(0,rim-.211,lip+side*.053,w-.03,.017,.017,0x804130)
    b.slab(0,rim-.095,lip+side*.039,w-.03,.023,.021,0x452924)
    downpipe(b,side>0?right-.119:front+2.56,Y,z,side)
    if(side>0){
      windowFrame(b,front+1.15,Y+1.04,z,1.29,1.07,1,trim,2,2,isWest?.67:.75,panes.side,holes)
      windowFrame(b,front+2.764,Y+1.08,z,.57,1.03,1,trim,1,2,isWest?.39:.23,panes.side,holes)
      windowFrame(b,right-2.77,Y+1.08,z,.59,1.03,1,trim,1,2,isWest?.12:.52,panes.side,holes)
    }else{
      const door=right-bathDoorOffset
      windowFrame(b,front+kitchen.offset,Y+kitchen.sill,z,kitchen.width,kitchen.height,-1,trim,2,3,isWest?.54:.78,panes.side,holes)
      windowFrame(b,door,Y+.389,z,.86,1.826,-1,trim,1,1,.58,panes.bathDoor(level),holes)
      doorFittings(b,door,Y+.389,z,.86,1.826,-1,trim)
      b.frame([bathLampX(w),z],-1,0,()=>lantern(b,0,Y+.046))
    }
    siding(b,front,right,Y,z,ht,timber,side,holes)
  }
  end(b,front,0,()=>{
    const holes=[]
    for(const k of [-1,1]){
      const lum=isWest?(k===1?.86:.53):(k===1?.38:.72)
      windowFrame(b,k*1.673,Y+.309,0,1.877,1.788,1,trim,2,3,lum,panes.entrance,holes)
    }
    windowFrame(b,0,Y+.118,0,.849,2.035,1,trim,1,1,isWest?.42:.55,panes.entrance,holes)
    siding(b,-half,half,Y,0,ht,timber,1,holes,.858)
    doorFittings(b,0,Y+.118,0,.849,2.035,1,trim)
    for(const k of [-1,1])lantern(b,k*(half-.241),Y)
  })
  end(b,right,0,()=>{
    const holes=[]
    for(const k of [-1,1])windowFrame(b,k*half*.49,Y+1.077,0,.83,1.08,-1,trim,2,2,k>0?.15:.43,panes.rear,holes)
    siding(b,-half,half,Y,0,ht,timber,-1,holes,.94)
  })
  boardEnds(b,front,right,Y+ht,half,rise+.054,timber)
  roof(b,0,Y+ht+.065,w-2*rearLip,half*2,rise,0x852322,0x713026,rearLip,true)
  // Porch balustrade, picnic bench and a small antenna.
  for(let j=0;j<=6;j++)b.slab(left+.12,Y,north+j*span/6,.102,.937,.111,trim)
  for(let j=0;j<3;j++){
    const y=Y+.18+j*.264
    b.slab(left+.094,y,-sideDeck*.5,.068,.108,span+.124,trim)
    for(let k=0;k<=6;k++)b.slab(left+.054,y+.047,north+k*span/6,.014,.024,.023,steel)
  }
  b.slab(left+.109,Y+.89,-sideDeck*.5,.149,.061,span+.159,0x9d5538)
  b.slab(left+.5*porchDepth+.036,Y+.89,-exit*half,porchDepth-.021,.061,.14,0x9e5b39)
  const cap=Y+.953
  b.quad([left+.035,cap,north-.08],[left+.035,cap,half+.08],
    [left+.183,cap,half+.08],[left+.183,cap,north-.08],0xb56744,1.39,span,.141,3.103)
  picnic(b,left+.921,Y,-1.57*exit)
  // The pale aerial and return lead rise above the left end of the eave.
  const mast=left-.064,z=.211-half-eaveLip,metal=0xc5c3b2
  b.tube(mast,Y+ht-.182,z,.021,.014,1.526,metal,6)
  b.slab(left-.032,Y+ht-.125,z,.145,.098,.134,steel)
  for(const h of [.1,.837]){
    b.tube(mast,Y+ht+h,z,.031,.031,.049,0x635f56,7)
  }
  // A loose loop of the white return lead hangs out below the clips.
  const lead=[[.025,.961],[.036,.762],[.077,.463],[.091,.179],[.079,.027],
    [.053,-.013],[.025,-.024],[.004,-.007],[-.019,.026],[-.025,.119]]
  for(let i=1;i<lead.length;i++){
    const pts=(j,d)=>[mast+d,Y+ht+lead[j][1],z-lead[j][0]]
    const edge=(j,d)=>[mast,Y+ht+lead[j][1],z-lead[j][0]+d]
    for(const point of [pts,edge]){
      b.quad(point(i-1,-.006),point(i-1,.006),point(i,.006),point(i,-.006),0xd9d2b6)
    }
  }
  for(let j=0;j<5;j++)b.slab(mast,Y+ht+.894+j*.114,z,.611-.063*j,.012,.014,metal)
  return lower
}

// A single gabled volume in the farm's axes. Use actual footprint wings
// where the survey indicates a union of volumes, rather than stretching one.
function wing(b,x,z,w,d,Y,h,rise,color,top,front=1,barn=false){
  b.frame([x,z],1,0,()=>{
    const a=w*.5,r=d*.5,trim=0xe2ddcc
    b.slab(0,Y-4.6,0,w-.026,4.662,d-.026,0x918d81,3.27)
    for(const k of [-1,1]){
      panel(b,-a,a,Y+.035,k*r,h,color,paint)
      b.slab(k*(a-.037),Y,k*r,.13,h,.12,trim)
      b.slab(0,Y+h-.193,k*r,w,.18,.198,0x765851)
      const count=Math.floor(w/(barn?4.1:3.2))
      if(!barn&&k>0){
        const door=-a+w*.5/count
        b.slab(door,Y+.035,k*r+.061,1.052,2.186,.118,top)
        b.slab(door,Y+2.194,k*r+.174,1.33,.117,.53,trim)
        panel(b,door-.327,door+.327,Y+1.184,k*r+.14,.836,0x556579,glass+.013)
        b.slab(door+.411,Y+1.012,k*r+.147,.08,.13,.09,steel)
      }
      for(let i=!barn&&k>0?1:0;i<count;i++){
        windowFrame(b,-a+w*(i+.5)/count,Y+h-(barn?1.21:1.7),k*r,barn?1.18:1.31,barn?.68:1.15,k,trim,2,1,barn?.03:.52)
      }
      end(b,k*a,0,()=>{
        panel(b,-r,r,Y+.03,0,h,color,paint)
        if(k===front&&barn){
          panel(b,-r*.63,r*.63,Y+.056,-k*.026,h-.28,0x7f3d32,wood)
          b.slab(0,Y-.168,-k*.118,r*1.26+.224,.228,.276,0x6a6056)
          b.slab(0,Y+.049,-k*.104,r*1.26,.05,.174,0x342c24)
          for(const axis of [-1,1]){
            b.slab(axis*r*.639,Y+.04,-k*.069,.103,h-.248,.129,trim)
            b.slab(axis*.17,Y+1.064,-k*.084,.061,.221,.057,steel)
          }
          b.slab(0,Y,-k*.063,.091,h-.2,.111,trim)
          b.slab(0,Y+h-.228,-k*.088,r*1.26+.21,.094,.216,trim)
        }else if(d>3.5)for(const j of [-1,1]){
          windowFrame(b,j*r*.51,Y+.98,0,Math.min(1.34,d*.216),1.17,-k,trim,2,1,barn?.08:.55)
        }
      })
    }
    gables(b,-a,a,Y+h,d,rise,color)
    roof(b,0,Y+h,w,d,rise,top,0x815147,.241)
    if(!barn)b.slab(.23*w,Y+h,0,.47,rise+.49,.489,trim)
  })
}

// OSM 223927219 is an offset pair of gables with two shorter transverse
// wings. Their ridges, white approach wall and the smaller separate house
// can be seen together at 24–27 seconds in the Caio Cezar flight.
const lime=0xeae8dd,render=0xeeeade,edgePaint=0xd0cabc,oxide=0x873337
function sash(b,x,y,z,w,h,side,warm,split=false){
  // A narrow metal sash with a dark reveal and an outward-sloping sill.
  const outer=z+side*.058,glassZ=z+side*.014
  panel(b,x-w*.5-.071,x+w*.5+.071,y-.068,z+side*.009,h+.12,0x282b28,paint,.83)
  b.glaze(x,y,glassZ,w,h,warm)
  const trim=0xc1c0b2,bead=0x59574a
  const rail=(u,v,a,d,t,offset=.0,depth=.075)=>b.slab(u,v,outer+side*offset,a,d,depth,t)
  for(const k of [-1,1]){
    rail(x+k*(w*.5+.022),y-.056,.059,h+.119,trim)
    rail(x+k*(w*.5-.016),y,.023,h,bead,-.024,.042)
    rail(x,y+h*.5+k*(h*.5+.021)-.021,w+.134,.046,trim)
  }
  rail(x,y+.59*h,w,.033,bead,-.012,.044)
  if(split)rail(x+.084*w,y,.041,h,trim,-.017,.051)
  b.slab(x,y+h+.048,z+side*.069,w+.186,.019,.151,edgePaint)
  b.slab(x,y-.107,z+side*.074,w+.186,.051,.175,0x827e72)
  const a=x-w*.5-.102,d=x+w*.5+.102
  b.quad([a,y-.036,z],[d,y-.036,z],[d,y-.061,z+side*.186],[a,y-.061,z+side*.186],edgePaint)
}

function serviceDoor(b,x,Y,z,side,narrow=false){
  const w=narrow?.881:1.03,h=narrow?1.989:2.097
  const plane=z+side*.087
  panel(b,x-w*.5-.066,x+w*.5+.066,Y,z+side*.033,h+.079,0x493f31,paint)
  panel(b,x-w*.5,x+w*.5,Y+.042,z+side*.046,h-.04,0xbeb9a6,3.33)
  for(const k of [-1,1])b.slab(x+k*(w*.5+.023),Y,plane,.067,h+.031,.086,lime)
  b.slab(x,Y+h,plane,w+.187,.054,.113,lime)
  b.slab(x,Y+h+.046,z+side*.121,w+.218,.026,.233,steel)
  b.slab(x,Y+.015,z+side*.101,w+.12,.064,.217,0x514e46)
  b.slab(x+w*.362,Y+.932,z+side*.071,.054,.168,.034,steel)
  b.slab(x+w*.297,Y+1.017,z+side*.108,.153,.032,.049,steel)
  sash(b,x,Y+1.193,z+side*.049,w*.67,narrow?.308:.55,side,.21)
}

// Both long edges get a lipped gutter below the folded metal flashing.
// Only external corners carry a downspout. Tail pipes stop near grade.
function barnRoof(b,w,d,Y,rise,tint,drains=[]){
  const e=d*.5+.204,lip=Y-.408*rise/d
  roof(b,0,Y,w,d,rise,tint,0x66342c,.204)
  for(const k of [-1,1]){
    b.slab(0,lip-.202,k*(e+.118),w+.45,.103,.082,0x685a50)
    b.slab(0,lip-.121,k*(e+.159),w+.46,.026,.031,0xa89c87)
    for(let i=-w*.5+.47;i<w*.5;i+=1.62){
      b.slab(i,lip-.223,k*(e+.083),.039,.133,.183,0x49453f)
    }
  }
  for(const [x,side] of drains){
    const z=side*(d*.5+.092),base=b.soil(x,z+side*.104)+.128
    b.slab(x,lip-.277,z+side*.11,.118,.166,.299,steel)
    b.tube(x,base,z,.052,.052,lip-base-.16,0x756e62,8)
    for(let y=base+.37;y<lip-.29;y+=1.47)b.tube(x,y,z,.066,.066,.042,steel,8)
    b.slab(x,base-.021,z+side*.067,.117,.121,.198,0x514e46)
  }
}
// Concrete runs down into the slope at the old slab coordinates. Use the
// exposed height at each joint for the damp band and the aggregate texture.
function foundation(b,w,d,y){
  const low=y-4.1,top=y+.048
  const a=(w-.037)*.5,r=(d-.037)*.5
  function side(u,z){
    const count=Math.ceil(2*u/1.88)
    let x=-u,h=b.soil(x,z)
    for(let i=1;i<=count;i++){
      const X=u*(2*i/count-1),H=b.soil(X,z)
      b.facet([[x,low,z,.117,.552*(low-h)],[X,low,z,.883,.552*(low-H)],
        [X,top,z,.883,.552*(top-H)],[x,top,z,.117,.552*(top-h)]],
        0x908c7f,.822+.058*Math.cos((i-1)*4.53),.31)
      x=X;h=H
    }
  }
  for(const k of [-1,1]){
    side(a,k*r)
    end(b,0,0,()=>side(r,k*a))
  }
  b.quad([-a,top,-r],[a,top,-r],[a,top,r],[-a,top,r],0x908b80)
}

function wallShell(b,w,d,y,h,rise,finish,top,drains){
  const a=w*.5,r=d*.5
  foundation(b,w,d,y)
  for(const k of [-1,1]){
    panel(b,-a,a,y,k*r,h,render,finish)
    b.slab(0,y+h-.129,k*r,w+.103,.162,.148,edgePaint)
    b.slab(0,y+.021,k*r,w,.056,.069,0x878070)
    for(const x of [-a+.016,a-.016])b.slab(x,y,k*r,.107,h,.088,lime)
    end(b,k*a,0,()=>{
      panel(b,-r,r,y,0,h,render,finish)
      b.slab(0,y+.021,0,d,.062,.083,0x8a8071)
      b.slab(0,y+h-.079,.018*k,d+.053,.094,.103,edgePaint)
    })
  }
  gables(b,-a,a,y+h,d,rise,lime)
  barnRoof(b,w,d,y+h,rise,top,drains)
}

function hals(b,main,low){
  const darkRoof=0x723536
  // The front room projects from the longer house. Carry the roof below
  // the taller volume to avoid an open seam where the ridges change height.
  b.frame([11.34,-5.91],1,0,()=>{
    wallShell(b,8.46,6.22,main,3.03,.837,3.32,darkRoof,
      [[4.031,-1],[4.031,1]])
    end(b,4.23,0,()=>{
      sash(b,-1.59,main+1.057,0,1.313,1.154,-1,.32)
      sash(b,1.64,main+1.029,0,1.363,1.181,-1,.13)
    })
    sash(b,2.904,main+1.193,3.11,.759,1.097,1,.13)
    for(const x of [-2.71,.377,2.21])sash(b,x,main+1.206,-3.11,1.01,1.107,-1,.14,true)

  })
  b.frame([-3.029,-5.329],1,0,()=>{
    wallShell(b,20.345,7.402,main+.263,3.362,1.178,3.32,oxide,
      [[-9.966,-1],[-9.966,1]])
    for(const [x,w] of [[-8.21,1.449],[-5.841,.808],[-1.968,1.255],[1.69,1.04],[5.23,1.418],[8.01,.88]]){
      sash(b,x,main+1.443,-3.701,w,1.056,-1,x<.0?.29:.47,w>1.19)
    }
    serviceDoor(b,-7.69,main+.26,3.701,1)
    b.slab(-7.69,main-.713,4.068,1.68,1.0,.721,0x82786a)
    b.slab(-7.69,main-.963,4.569,1.76,1.076,.406,0x8b8271)
    end(b,-10.1725,0,()=>{
      sash(b,-1.765,main+1.3,0,1.17,1.262,1,.45,true)
      sash(b,1.278,main+1.36,0,1.29,1.146,1,.28,true)
    })
    // Shallow sheet-metal roof vents on the taller range.
    for(const x of [-6.51,2.591]){
      b.slab(x,main+4.49,.42,.413,.285,.434,0x736961)
      b.slab(x,main+4.762,.42,.492,.062,.501,0xb4a99c)
    }
  })
  b.frame([-4.809,2.046],0,1,()=>{
    wallShell(b,7.437,7.052,low-.111,2.846,1.155,3.31,oxide,
      [[3.536,1]])
    end(b,3.7185,0,()=>{
      for(const x of [-1.92,.37,2.18])sash(b,x,low+1.457,0,1.102,.644,-1,.07)
    })
    for(const x of [-2.54,.1,2.261])sash(b,x,low+1.51,3.526,.932,.65,1,.09)
  })
  b.frame([2.909,2.531],0,1,()=>{
    wallShell(b,10.663,8.422,low,2.716,1.045,3.31,0x883738,
      [[5.139,-1],[5.139,1]])
    // The long white wall under the eaves faces the drive. There is a
    // narrow dark opening at each end. Exact door hardware is inferred.
    const z=-4.211
    serviceDoor(b,-4.292,low+.194,z,-1,true)
    serviceDoor(b,4.219,low,z,-1,true)
    panel(b,-3.596,3.05,low+.04,z-.018,2.442,0xd9d7cb,3.33)
    for(const x of [-3.62,3.063])b.slab(x,low,z-.077,.081,2.49,.112,edgePaint)
    b.slab(-.283,low+2.468,z-.077,6.874,.074,.123,steel)
    b.slab(-.283,low+2.518,z-.145,6.912,.035,.178,edgePaint)
    b.slab(-.283,low+.046,z-.048,6.619,.047,.069,steel)
    b.slab(-.283,low+.055,z-.044,.032,2.402,.054,edgePaint)
    for(const k of [-1,1]){
      b.slab(-.283+k*.133,low+.821,z-.087,.043,.217,.044,steel)
      for(const y of [.814,1.024])b.slab(-.283+k*.133,low+y,z-.051,.038,.031,.086,steel)
    }
    // The level slab meets the existing tapered gravel apron.
    b.slab(-.042,low-.44,z-.359,9.796,.5,.747,0x867e6e,3.27)
    b.slab(-4.292,low-.14,z-.388,1.24,.381,.826,0x8c8270)
    b.slab(-4.292,low-.142,z-.929,1.258,.233,.318,0x847c70)
    b.slab(4.219,low-.404,z-.833,1.247,.405,.272,0x847c70)
    end(b,5.3315,0,()=>{
      sash(b,-2.722,low+1.46,0,.942,.57,-1,.1)
      sash(b,1.751,low+1.52,0,1.17,.57,-1,.07)
    })
    for(const x of [-1.61,1.94]){
      b.tube(x,low+3.654,.431,.145,.123,.212,0xb1afa8,8)
      b.tube(x,low+3.86,.431,.147,.141,.052,0x695b52,8)
    }
  })
}

function halsAnnex(b,y){
  wallShell(b,7.98,4.63,y,2.377,.68,3.32,0x823335,
    [[3.77,1],[-3.77,-1]])
  end(b,3.99,0,()=>{
    sash(b,.537,y+.862,0,.816,.996,-1,.176)
    serviceDoor(b,-1.505,y,0,-1,true)
  })
  const step=4.268
  b.slab(step,y-.534,-1.501,.585,.595,1.381,0x837764)
  b.slab(step+.454,y-.631,-1.501,.36,.536,1.446,0x786f65)
  b.slab(step+.797,y-.812,-1.501,.332,.549,1.446,0x847b69)
  for(const x of [-2.919,-1.449,2.261])sash(b,x,y+.94,2.315,.647,1.054,1,.16)
  for(const x of [-2.12,.421,2.227])sash(b,x,y+1.222,-2.315,.716,.729,-1,.18)
  end(b,-3.99,0,()=>sash(b,.39,y+1.102,0,1.078,.917,1,.23,true))
}

export function farmstead(b,id,e,n,w,d,c,s,base,ground,shades,glows,pads){
  const point=(x,z)=>[e-c*x-s*z,n-s*x+c*z]
  const foot=(x,z)=>ground.elevation(...point(x,z))
  const grade=(xy,...args)=>shades.fills.push(landing(pads,point,foot,xy,...args))
  const lamps=(x,z,y,strength,r)=>{
    const [east,north]=point(x,z)
    glows.push([-east,y,north,strength])
    shades.light(east,north,r)
  }
  const at=(build)=>b.frame([-e,n],c,-s,build)
  const facade=Y=>farmFacade(b,shades,ground,{point,c,s,Y,w,half:d*.5})
  const angle=Math.atan2(s,c)
  const contact=(x,z,w,d,strength,fade)=>shades.contact(...point(x,z),w,d,angle,strength,fade)
  const shadow=(x,z,w,d,h)=>{
    shades.project(...point(x,z),w,d,angle,h)
    if(id===223927219||id===223927462)contact(x,z,w-.031,d-.031,.882,.407)
  }
  const white=0xdddace,red=0x9b3635
  switch(id){
    case 223927330:
    case 223927480:{
      const west=id===223927480,half=d*.5,y=base
      const panes=cabinPanes(shades,point,c,s,y,w,half,west)
      let step
      at(()=>{step=cottage(b,foot,w,half,y,west,grade,panes,contact)})
      shadow(-rearLip*.5,0,w-rearLip,2*half,3.79)
      contact(-rearLip*.5,0,w-rearLip-.17,2*half-.18,.62,.454)
      const porch=w-rearLip-bathLength
      shadow((porch-w)*.5,-half-sideDeck*.5,porch,sideDeck,1.14)
      contact((porch-w)*.5,-half-sideDeck*.5,porch-.097,sideDeck-.08,.569,.42)
      contact(-w*.5+.519,-sideDeck*.5,1.016,2*half+sideDeck-.103,.984,.28)
      shades.ambient(...point(-w*.5+.492,-sideDeck*.5),1.09,2*half+sideDeck-.23,angle,.932,.52)
      for(const z of [.226-half-sideDeck,.24-half,0,half-.24]){
        const [x,n]=point(-w*.5+.21,z)
        shades.ambient(x,n,.33,.33,0,.97,.69)
        contact(-w*.5+.22,z,.348,.348,.99,.432)
      }
      shadow(w*.5-rearLip-bathLength*.5,-half-bathDepth*.5,bathLength,bathDepth,1.56)
      const from=point(step.x,step.end),to=point(step.x,step.end+step.exit*1.8)
      shades.drive(...from,...to,3.39,false)
      shadow(step.x,(step.end+step.start)*.5,1.4,Math.abs(step.end-step.start)+.37,.51)
      for(const k of [-1,1]){
        shades.ambient(...point(step.x+k*.643,step.end),.247,.237,angle,.98,.39)
        contact(step.x+k*.643,step.end,.209,.201,.96,.246)
      }
      shades.light(...from,3.29,.39)
      lamps(bathLampX(w),-half-.223,y+1.833,.25,2.81)
      lamps(-w*.5+porchDepth-.223,half-.241,y+1.73,.42,3.39)
      lamps(-w*.5+porchDepth-.223,.241-half,y+1.73,.38,3.1)
      return {top:y+4.055,w:w+1.03,d:2*(half+bathDepth+.16)}
    }
    case 223927219:{
      // OSM 223927219 has ten corners around the four connected ranges.
      const main=foot(1,-5.8)-1.03
      const xy=(u,v)=>[7.59+v,2.16+u]
      const level=threshold(foot,xy,3.19),low=level-.036
      at(()=>{
        grade(xy,3.19,16.1,6.56,4.11,level)
        hals(facade(main),main,low)
      })
      shades.drive(...point(7.56,2.16),...point(14.9,2.61),8.41,false)
      shades.drive(...point(7.96,.45),...point(13.55,.48),2.34,true)
      shades.drive(...point(7.96,3.91),...point(14.26,4.03),2.14,true)
      shades.ambient(...point(7.68,2.16),.14,9.73,Math.atan2(s,c),.82,.52)
      contact(7.53,2.16,.27,9.88,.928,.32)
      shades.ambient(...point(-10.716,-.862),1.74,1.066,Math.atan2(s,c),.92,.64)
      shadow(11.34,-5.91,8.46,6.22,3.842)
      shadow(-3.029,-5.329,20.345,7.402,4.612)
      shadow(-4.809,2.046,7.052,7.437,3.851)
      shadow(2.909,2.531,8.422,10.663,3.787)
      lamps(13.3,-6,main+1.72,.56,5.2)
      return {top:Math.max(main,low)+5.1,w:w+3,d:d+2}
    }
    case 223927462:{
      at(()=>halsAnnex(facade(base+.084),base+.084))
      shadow(0,0,7.98,4.63,3.02)
      contact(4.591,-1.501,1.276,1.431,.772,.253)
      shades.ambient(...point(4.664,-1.501),1.31,1.461,Math.atan2(s,c),.88,.55)
      shades.drive(...point(4.,-1.5),...point(6.7,-2.13),2.28,false)
      return {top:base+4.1}
    }
    case 792217631:
      return kirkjufellStead(b,at,foot,base,shadow)
    case 203731702:
      at(()=>{
        wing(b,.8,-1.3,w-.66,d-2.6,base,2.96,1.21,white,red)
        wing(b,-1.7,4.6,w*.67,2.4,base,2.43,.61,white,red)
      })
      shadow(0,0,w,d,4.33)
      lamps(-3,6,base+1.8,.61,5.2)
      return {top:base+5.1,w:w+2}
    case 203755916:
      at(()=>{
        wing(b,.1,-1.81,21.6,9.4,base-.38,6.1,3.2,0xe4e2dc,red)
        wing(b,4.35,5.43,4.4,5.16,base,6,2.11,white,red)
        b.slab(2.67,base+6,.15,4.14,4.28,4.14,white)
        b.slab(2.67,base+9.97,.15,4.39,.288,4.39,0x7e8184)
        for(const k of [-1,1]){
          for(let j=-1;j<=1;j++){
            b.slab(2.67+j*.789,base+8.72,.15+k*2.074,.293,.926,.071,0x393a39)
            b.slab(2.67+k*2.074,base+8.72,.15+j*.789,.071,.926,.293,0x393a39)
          }
        }
        b.tube(2.67,base+10.26,.15,3.298,0,6.63,0x2a2e38,4,Math.PI/4)
        b.slab(2.67,base+16.72,.15,.083,1.47,.071,steel)
        b.slab(2.67,base+17.69,.15,1.06,.098,.079,steel)
      })
      shadow(0,0,w,d,9.8)
      lamps(.47,5.2,base+2.86,.78,7.3)
      return {top:base+18.36}
    default:return null
  }
}
