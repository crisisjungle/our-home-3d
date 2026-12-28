// V01–05. Only the inward front faces of the lower courses and skirting
// participate. Preserve all returns, the window reveal and the upper wall.
// Layout in walls.py, 128 texels/m. RGB is stone, A encodes local gain in
// stops. Both receive the active lighting of the nave, including at night.
export function lowerWall(shader,courses){
  shader.uniforms.lowerCourses={value:courses}
  shader.vertexShader='varying float innerBlock;\n'+shader.vertexShader.replace(
    '#include <project_vertex>',`
      #include <project_vertex>
      float ledge=step(.999,objectNormal.y)*(1.-step(.001,abs(transformed.y-.559)));
      innerBlock=step(.999,-objectNormal.z)+2.*ledge;
    `)
  shader.fragmentShader='varying float innerBlock; uniform sampler2D lowerCourses;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
      float bay=floor((church.x-1.6)/9.6);
      float u=church.x-(6.4+9.6*bay);
      vec2 region=bay<.5?vec2(330.,2.5):bay<1.5?vec2(1086.,3.25):
        bay<2.5?vec2(1826.,2.375):bay<3.5?vec2(2534.,3.):vec2(3498.,4.375);
      float flank=abs(u);
      float exposure=min(1.,innerBlock)*(1.-smoothstep(4.23,4.59,church.y));
      exposure*=.50+.50*smoothstep(.01,.145,church.y);
      if(bay==3.)exposure*=smoothstep(.52,1.36,church.y);
      if(bay==4.)exposure*=smoothstep(.15,.91,church.y);
      float localWall=exposure*smoothstep(.08,.99,region.y-flank);
      float row=church.y*128.;
      if(innerBlock>1.5)row=mix(596.5,607.5,clamp((church.z-28.6945)/.1055,0.,1.));
      else if(church.z<28.73)row=min(row,71.5);
      else if(church.y>.55)row=max(row,72.5);
      vec2 stoneUV=vec2((region.x+u*128.)/4096.,row/608.);
      vec4 block=texture2D(lowerCourses,stoneUV);
      vec3 oldStone=texture2D(map,vMapUv).rgb;
      // At the flanks only the broad colour and light taper towards the
      // responds. Retain the existing marble grain on the unrecorded wall.
      float edge=region.y-.71;
      vec2 shoulderUV=vec2((region.x+clamp(u,-edge,edge)*128.)/4096.,row/608.);
      vec4 glow=textureLod(lowerCourses,shoulderUV,innerBlock>1.5?2.:4.25);
      vec3 ratio=glow.rgb*exp2(8.*glow.a-3.)/vec3(.463,.424,.366);
      float reach=exposure*(1.-smoothstep(edge-.45,4.54,flank));
      vec3 field=oldStone*mix(vec3(1.),clamp(ratio,vec3(.24),vec3(5.)),reach);
      diffuseColor.rgb*=mix(field,block.rgb*exp2(8.*block.a-3.),localWall);
    `).replace('#include <normal_fragment_maps>',`
      float grain=dot(block.rgb,vec3(.26,.64,.10));
      vec2 surfaceSlope=mix(dHdxy_fwd(),.007*vec2(dFdx(grain),dFdy(grain)),localWall);
      normal=perturbNormalArb(-vViewPosition,normal,surfaceSlope,faceDirection);
    `)
}
