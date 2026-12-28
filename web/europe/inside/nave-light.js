import lights from './west-lamps.json' with {type:'json'}

// Only the regular main piers. Shell instancing keeps their axis available
// after the octagonal niches have been rotated. Work at the vertices so
// these local sources do not add lights, shadow maps or per-pixel loops.
export function naveLight(shader,glass,key){
  shader.uniforms.aisleExposure={value:glass.color}
  shader.vertexShader='varying vec2 pierIrradiance;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    pierIrradiance=vec2(0.);
    #ifdef USE_INSTANCING
      vec2 pivot=instanceMatrix[3].xz;
      if(abs(abs(pivot.y)-9.6)<.01 && pivot.x>10. && pivot.x<79.){
        float s=sign(pivot.y);
        vec3 P=mat3(instanceMatrix)*transformed;
        vec3 N=normalize(mat3(instanceMatrix)*objectNormal);
        P.z*=s; N.z*=s;
        // The two three-light aisle windows adjacent to the shaft.
        // Check the sightline against the intervening row of piers.
        float sky=0.;
        for(int j=0;j<2;++j){
          float dx=j==0?-4.8:4.8;
          if(pivot.x+dx>74.) continue;
          vec3 ray=vec3(dx,13.19,19.2)-P;
          vec3 row=P+ray*((9.6-P.z)/ray.z);
          float open=smoothstep(1.13,1.99,abs(row.x));
          float distance2=dot(ray,ray);
          sky+=open*(.24+.76*max(0.,dot(N,ray)*inversesqrt(distance2)))*184./distance2;
        }
        // Keep two sources per pier. In the first two bays take the
        // centre of each opposite bank. Elsewhere the nearest pairs
        // remain 1.86 m either side of the pier axis (shell.js).
        float lamps=0.;
        for(int j=0;j<2;++j){
          vec3 source=vec3(j==0?-1.86:1.86,29.39,-18.564);
          float flux=1.;
          if(pivot.x<12. || (pivot.x<21. && j==0)){
            bool first=pivot.x<12. && j==0;
            vec3 bank=first?vec3(${lights[0].centre}):vec3(${lights[1].centre});
            source=vec3(bank.x-pivot.x,bank.y,-bank.z-9.6);
            // Most light is directed down. Only part of the extra
            // output of the longer banks reaches the opposite pier.
            flux+=.12*((first?${lights[0].count}.:${lights[1].count}.)-2.);
          }
          vec3 beam=source-P;
          float d2=dot(beam,beam);
          float front=max(0.,dot(beam,N)*inversesqrt(d2));
          float light=(.08+.92*front)*185./d2;
          // The overhanging collar shields the upper shaft. The edge of
          // its octagonal profile is 1.83 m from the centre at 18.49 m.
          if(P.y<17.6){
            vec2 collar=P.xz+beam.xz*((18.49-P.y)/beam.y);
            light*=.13+.87*smoothstep(1.51,2.25,length(collar));
          }
          lamps+=light*flux;
        }
        // Broad return from the central west window above the portal.
        // The opposite slope of a flute receives only the scattered part.
        vec3 westRay=vec3(1.67-pivot.x,25.8,-9.6)-P;
        float westRange=dot(westRay,westRay);
        float west=905./(westRange+330.);
        float westFace=max(0.,dot(westRay,N)*inversesqrt(westRange));
        float foot=.21+.79*smoothstep(1.6,10.,P.y);
        float high=1.-smoothstep(23.,29.,P.y);
        float bounce=.079+.42*west*(.72+.53*westFace);
        float skylight=sky*.45+bounce;
        if(P.y<17.6){
          float flute=.49+.51*smoothstep(1.094,1.255,length(P.xz));
          // On the first two pairs, the unlit flutes facing into the
          // nave are screened from the side windows by the shaft itself.
          // The west wall still returns some diffuse light to the first pair.
          if(pivot.x<21.){
            float behind=1.-smoothstep(0.,.42,westFace);
            float open=mix(.47,1.19,smoothstep(-.74,.06,P.z));
            float wall=1.-smoothstep(2.6,20.8,pivot.x);
            skylight*=mix(1.,mix(open,1.14,wall),behind*smoothstep(5.,11.,P.y));
          }
          skylight*=flute;
          lamps*=flute;
        }
        // Recessed backs below the canopies receive much less returned
        // light than the projecting figures and detached jambs.
        if(P.y>18.64 && P.y<23.38){
          float reveal=.11+.89*smoothstep(1.44,1.73,length(P.xz));
          skylight*=reveal;
          lamps*=reveal;
        }
        pierIrradiance=vec2(lamps*.91,skylight)*foot*high;
      }
    #endif
  `)
  shader.fragmentShader='uniform vec3 aisleExposure; varying vec2 pierIrradiance;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 extraLight=vec3(.91,.93,.96)*pierIrradiance.x+
                    vec3(.75,.93,1.16)*pierIrradiance.y*aisleExposure.g;
    // The photographed frieze already contains strong direct light.
    outgoingLight+=diffuseColor.rgb*extraLight*${key==='capitals'?'.72':key==='stone'?'.83':'1.'};
    #include <opaque_fragment>
  `)
}
