// ENU, metres. Envelope fitted to three rectified bank views, with
// clearance from the projected basalt beneath the moss. See arc28.
import {MathUtils} from 'three'

const {smoothstep,clamp,lerp}=MathUtils
const slope=(f,t)=>(f(t+.001)-f(t-.001))*500

export function southSpill(n,baseRun){
  if(n>=-8.74)return null
  const gate=clamp((n+10.779)/1.29,0,1)
  const strength=smoothstep(-n,8.74,9.456)
  const crown=strength*(1-.72*gate)*.179
  const drift=strength*(.57*gate+.43*gate*gate)*.228
  const run=lerp(baseRun,2.046+.27*gate,smoothstep(-n,9.4,9.51))
  const fringe=-1+.52*smoothstep(n,-10.791,-10.656)
  // The outer streamline turns round the hanging moss and the inner
  // edge fans out into the next tongue at high water. Both shoulders
  // must still pass the basalt projection at about 15.8 m elevation.
  function east(t){
    const step=crown*smoothstep(t,.213,.581)*(1-smoothstep(t,.664,.983))
    return run*t-.483*strength*t**3+step+drift*t*(1+.91*(1-t))
  }
  function north(t,fan){
    const notch=.147*Math.exp(-(((t-.296)/.114)**2))*smoothstep(t,0,.19)
    const outer=-.452-1.018*t-.191*t*t-3.35*Math.max(0,t-.612)**2-notch
    const inner=-2.671*t-1.46*t*(1-t)
    const shift=fan*t*(n< -9.4?.09+.91*t*t:.58+.42*smoothstep(t,0,.21))
    return strength*(lerp(outer,inner,gate)+.58*t**3)+(1-strength)*shift
  }
  return {
    strength,run,east,north,
    speed:run+1.91*drift,
    seat:strength*.452*(1-gate),
    tuck:.362*smoothstep(-n,10.779,10.817),
    width:(u,v)=>lerp(v,Math.max(v,fringe),smoothstep(u,.52,1)*strength),
    impactSpeed:(t,span)=>slope(east,t)/span,
    velocity:(t,fan,span)=>slope(u=>north(u,fan),t)/span
  }
}

// The two transparent passes share the same outlet coverage and
// material clock. Neither side may put opaque water across the slots.
export const southSkin=`
  if(stage>.5&&p.x> -9.&&U.y< -8.04&&age>.0&&feed.w>=.0){
    // Holes in a falling sheet grow from air pockets. Use the
    // launch time on both sides, so those holes travel with the jet.
    float t=U.x-time;
    float high=smoothstep(1.03,1.87,stage);
    float margin=U.y+.049*(root.b-.47)+.053*(billow.a-.53);
    float spill=1.-smoothstep(-9.68,-9.31,margin);
    float branch=smoothstep(8.04,8.6,-U.y);
    float gathered=1.-smoothstep(-10.55,-10.06,margin);
    float heavy=smoothstep(.41,.602,age);
    float sprayAge=smoothstep(.626,.946,age);
    float lip=smoothstep(.029,.184,age);

    float east=dot(vec2(-p.x,p.z),vec2(.769,.639));
    float qx=mix(U.y,east+1.79,.49*lip);
    float disturb=.36*(billow.a-.51)+.37*(strand.b-.56);
    float transverse=qx+(.14+.36*age)*disturb+.031*(root.b-.5);
    float longitudinal=t+.018*(billow.g-.53)+.007*(strand.g-.51);
    float eddy=noise(vec2(7.37*transverse,4.78*longitudinal));
    vec2 uv=vec2(23.41*transverse,41.89*longitudinal)+.68*strand.ba;
    float fold=noise(uv+vec2(.88*eddy,.44*disturb));
    float cord=noise(uv*vec2(2.82,1.71)+1.16*fold+.34*beads.ba);
    float pit=noise(uv*vec2(5.35,4.38)+2.9*cord+.84*beads.rg);
    // Individual droplets have very short exposures. Fragment the
    // edges of each packet at a finer scale than the waves at release.
    float grainy=texture2D(grain,(uv*vec2(7.11,8.29)+1.03*beads.xy)/256.,-.39).r;
    float swell=.34*eddy+.31*fold+.32*cord+.18*pit+.153*spray+.079*(grainy-.5);
    float valve=.67*smoothstep(.352,.72,swell)+.33*smoothstep(.27,.81,cord+.21*spray);
    float lace=smoothstep(.381,.728,.42*fold+.37*pit+.35*cord+.13*spray);
    float meat=.52+.38*gathered+.11*high;
    float holes=.34+.18*lip+.136*sprayAge-.32*gathered-.091*heavy;
    float tongue=smoothstep(holes-.12,holes+.213,swell+.19*high+.059*heavy);
    float beam=clamp(.32*valve+.29*lace+.62*tongue,.036,1.);
    float edge=smoothstep(-10.79,-10.625,margin+.065*(pit-.5));
    float core=beam*mix(.27+.71*edge,1.,.26*valve);
    core*=1.-.45*heavy*(1.-.43*lace);
    core*=1.-.17*lip*(.73-.56*valve);
    float slit=smoothstep(.41,.72,.37*eddy+.42*pit+.35*grainy+.19*spray);
    float mist=.041+.79*slit+.22*lace;
    core=mix(core,core*mist,high*heavy);
    core*=1.-sprayAge*(.36+.211*(1.-gathered)-.21*lace);
    core*=1.-smoothstep(.916,.989,age)*(.83-.39*pit);
    float gap=branch*(1.-spill);
    float flare=smoothstep(.103,.326,age)*high;
    float torn=.13+.76*smoothstep(.322,.69,swell);
    float peeled=.11+.71*smoothstep(.47,.82,.37*pit+.33*cord+.45*grainy+.18*spray);
    torn=mix(torn,peeled,.69*heavy);
    coverage=mix(coverage,torn,flare*gap);
    coverage=mix(coverage,core,lip*spill);
    float clarity=.24+.58*valve+.32*lace+.47*(pit-.51)+.24*(grainy-.5);
    float body=clamp(.16+.52*tongue+.36*valve+.23*meat,.13,1.);
    vec3 shine=mix(clearWater*.8,foam,body)*clamp(clarity+.17*heavy,.19,1.38);
    float shade=1.-high*(.15+.275*heavy);
    shade*=1.-high*(.21-.14*slit);
    col=mix(col,shine*shade,lip*(spill+.73*gap));
  }
  bool sideSkin=stage>.5&&p.x> -7.74&&U.y< -10.53&&U.x>-.431&&feed.w>=.0;
  if(sideSkin){
    // On the south bank the dry end is buried under the lip. Where
    // its edge is visible across a recess the feed narrows to a film.
    float rim=.037*(root.b-.49)+.021*(strand.g-.49);
    float shoulder=smoothstep(-.413,-.17,U.x)*(1.-smoothstep(.0,.234,age));
    float edge=smoothstep(-10.794,-10.679,U.y+rim+.027*spray);
    float fringe=smoothstep(.32,.71,.36*beads.b+.47*droplets.a+.26*root.b+.24*spray);
    coverage*=mix(1.,edge*(.49+.31*fringe+.27*edge),shoulder);
    col=mix(col,mix(clearWater*.62,foam,.32+.46*fringe),shoulder*(1.-edge));
  }
`
