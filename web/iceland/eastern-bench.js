import * as T from 'three'

// The nine half-metre tiles on the southeastern flank are entirely
// outside the river survey. Their view of the northing-height chart
// can reuse the river sampler without another render pass.
export function easternFace(mat){
  if(!mat?.uniforms?.eastPhoto)return mat
  return new T.ShaderMaterial({
    defines:{KIRKJUFELL_EAST:1},vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,
    uniforms:{...mat.uniforms,bankPhoto:mat.uniforms.eastPhoto}
  })
}

// Inside the eastern wall block. Chart channels are low and mid-scale
// luminance residuals, measured easting and cross-view confidence.
export const easternBench=`
  #ifdef KIRKJUFELL_EAST
    vec2 uvEast=(vec2(en.y,pos.y)-vec2(1150.,264.))/vec2(152.,104.);
    vec4 plateEast=texture2D(bankPhoto,uvEast,-.26);
    float fitEast=abs(248.+152.*plateEast.b-en.x);
    float held=smoothstep(.07,.77,plateEast.a)*(1.-smoothstep(1.7,4.3,fitEast));
    float local=smoothstep(287.,316.,en.x)*(1.-smoothstep(373.,391.,en.x))*
        smoothstep(1168.,1201.,en.y)*(1.-smoothstep(1263.,1297.,en.y))*
        smoothstep(271.,295.,pos.y)*(1.-smoothstep(339.,354.,pos.y));
    local*=smoothstep(.19,.586,-norm.x)*(1.-smoothstep(.52,.873,up));
    float fractureTop=smoothstep(298.,319.,pos.y)*(1.-smoothstep(332.,338.,pos.y));
    // Near-tangent views see more than a metre of rock behind one
    // footprint. Fade only the projected term on those grazing rays.
    vec3 observer=normalize(cameraPosition-pos);
    float tangent=smoothstep(.043,.45,dot(observer,norm));
    float eastView=smoothstep(-.153,.413,-observer.x);
    float quality=eastView*(.57+.43*tangent);
    float projected=held*local*quality;
    float vent=1.-smoothstep(1207.,1239.,en.y);
    float middle=smoothstep(290.,299.,pos.y)*(1.-smoothstep(313.,322.,pos.y));
    // The shaded turn of the tongue lies behind the projecting ledge.
    // Keep the skylight on the paler seaward fracture planes.
    float shelter=1.-.072*vent*(.46+.54*fractureTop)*(1.-.79*smoothstep(.11,.6,up));
    float chalk=1.-.039*middle*vent;
    float angular=smoothstep(.27,.79,-norm.x);
    float gain=clamp(1.05+1.063*(plateEast.r-.5)+.805*(plateEast.g-.5),.619,1.432);
    float dash=plateEast.g-.5;
    float erosion=clamp(.45+.21*columns+.23*jointDetail+.27*dash,.19,.69);
    float basaltBand=smoothstep(283.,289.,pos.y)*(1.-smoothstep(294.,299.,pos.y));
    float grassCap=smoothstep(332.,340.,pos.y);
    vec3 easternRock=mix(vec3(.319,.31,.303),vec3(.469,.461,.428),erosion);
    easternRock*=clamp(1.+.58*columns+.51*jointDetail+.69*grain,.46,1.47);
    float soft=smoothstep(.34,.66,up+.21*grain);
    float strength=clamp(.352+.022*basaltBand-.16*grassCap-.31*soft,.02,.59);
    vec3 overhang=mix(albedo,easternRock,strength);
    float cool=1.-smoothstep(.23,.87,angular);
    overhang*=mix(vec3(.967,.946,1.016),vec3(1.016,.993,.984),cool);
    float ledge=1.-.116*soft*smoothstep(319.,335.,pos.y);
    float low=1.-smoothstep(282.,302.,pos.y);
    float scatter=1.+.052*low+.052*middle*angular*(1.-soft);
    albedo=mix(albedo,overhang*gain*chalk*shelter*ledge*scatter,projected);
    rockHeight+=projected*(.106*dash+.036*(plateEast.r-.5));
  #endif
`
