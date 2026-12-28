// Ambient fill recorded from the crossing, distinct from the central
// nave's row of lamps. All masks are attached to stone in world space.
export function choirSpill(key){
  if(!['stone','shaft','capitals'].includes(key))return ''
  return `
    if(p.y>17.1&&p.x>103.7&&p.x<121.4){
      float fromPiers=length(vec2(abs(p.x-112.)-4.8,p.z-9.6));
      float marble=(1.-smoothstep(2.33,3.48,fromPiers))*smoothstep(17.1,19.85,p.y)*
                   (1.-smoothstep(29.3,32.76,p.y));
      float underLamp=exp(-.3*abs(p.y-23.23)-.43*abs(p.z-11.18));
      outgoingLight*=vec3(1.)+marble*vec3(.38,.53,.68);
      outgoingLight+=marble*(vec3(.022,.023,.026)+diffuseColor.rgb*
                 (vec3(.27,.28,.33)+underLamp*vec3(.31,.33,.35)));
      ${key==='stone'||key==='capitals'?`
        if(p.y<23.62&&p.y>19.78&&p.z>9.66&&fromPiers<2.48){
          bool westPier=p.x<112.;
          // Static texture projection from Chabe01's calibrated 73.
          // Only the carved frieze participates. Both overhangs, the
          // lamps, the foreground leaves and their shadows are masked.
          vec3 rel=p-vec3(111.33112827,1.50919455,28.57352332);
          float d=dot(rel,vec3(.02798316,.68969393,-.7235601));
          float U=(dot(rel,vec3(2819.52514,269.17128,-286.73447))/d-(westPier?0.:752.))/235.;
          float V=(dot(rel,vec3(15.434873,-1577.77607,-2413.6806))/d-255.)/235.;
          if(U>.0&&U<1.&&V>.0&&V<1.){
            vec2 sheet=vec2((778.5+235.*U)/1024.,1.-((westPier?10.5:266.5)+235.*V)/512.);
            vec4 carving=texture2D(organDetails,sheet);
            vec3 normalAtLip=normalize(inverseTransformDirection(normal,viewMatrix));
            float directional=1.04+.19*normalAtLip.z+.11*normalAtLip.y;
            vec3 giltStone=carving.rgb*directional*vec3(1.15,1.171,1.18);
            outgoingLight=mix(outgoingLight,giltStone,.961*carving.a);
          }
        }
      `:''}
      ${key==='stone'?`
        float northWeb=(1.-smoothstep(5.9,9.33,abs(p.x-112.)))*smoothstep(35.12,42.51,p.y)*
                       (1.-smoothstep(4.96,10.84,abs(p.z+2.51)));
        float limelight=1.-.34*smoothstep(38.,49.,p.y);
        if(northWeb>.0){
          vec2 tile=1.-abs(fract(p.zy/vec2(7.,5.))*2.-1.);
          vec3 warmPlaster=texture2D(organDetails,vec2((8.5+239.*tile.x)/1024.,
                                  1.-(316.5+179.*tile.y)/512.)).rgb;
          outgoingLight+=northWeb*limelight*(warmPlaster*.61+diffuseColor.rgb*vec3(.25,.244,.228));
        }
      `:''}
    }
  `
}
