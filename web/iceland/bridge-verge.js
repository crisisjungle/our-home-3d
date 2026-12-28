// At the old bridge two back slopes face the walker. Orthophoto detail
// stretches on the steeper side of the turf. Retain its broad patches,
// then borrow the finer grass, roots and fractures from the same scans.
// Positions are the original surfaces. Do not displace the surveyed lip.
export const bridgeVerge=`
  void bridgeVerge(inout vec3 tone,inout vec3 normal,float coat,float weight){
    if(weight<.003)return;
    vec3 a=normal*normal;
    a*=a;a/=dot(a,vec3(1.));
    vec3 q=p*vec3(.43,.56,.51);
    vec3 xy=texture2D(turf,q.xy,-.58).rgb-.5;
    vec3 zy=texture2D(turf,q.zy+.21,-.58).rgb-.5;
    vec3 xz=texture2D(turf,q.xz+.47,-.58).rgb-.5;
    vec3 leaf=a.x*zy+a.y*xz+a.z*xy;
    vec2 bed=vec2(p.z+.21*p.x,p.y+.43*p.x);
    vec3 rock=texture2D(basalt,bed*.618+.042*leaf.gb,-.51).rgb;
    vec3 split=texture2D(joints,bed*vec2(.23,.216)+.021*leaf.rg,-.44).rgb-.5;
    vec3 fleece=texture2D(lichen,bed*.92+.022*split.gb,-.45).rgb;
    float mottle=noise(q.xz*4.84+.86*split.gr+.71*p.y);
    float grit=a.x*noise(p.zy*34.07)+a.y*noise(p.xz*25.43)+a.z*noise(p.xy*33.8)-.5;
    float upright=smoothstep(.22,.91,normal.y);
    float live=.43*coat+.4*upright+.55*(mottle-.34)+.54*leaf.g+.44*split.b+.103*grit;
    float sod=smoothstep(.39,.68,live);
    float root=smoothstep(.24,.57,live);
    float detail=1.43*leaf.g+1.16*leaf.r+.73*grit+.74*split.r;
    float crack=clamp(1.+1.12*split.g+.93*split.r+.81*split.b,.26,1.63);
    float mineral=clamp(.43+1.36*rock.g+.67*rock.b+.51*grit,.24,1.6);
    vec3 ash=vec3(.104,.091,.085)*mineral*crack;
    vec3 peat=vec3(.114,.079,.042)*clamp(1.+.63*detail+.63*split.g,.18,1.7);
    vec3 cushion=pastureTint(vec3(.129,.153,.037))*(.29+1.56*fleece.g);
    vec3 edge=mix(ash,peat,root);
    edge=mix(edge,cushion,.63*smoothstep(.38,.79,fleece.g+.36*live+.23*leaf.g));
    vec3 straw=pastureTint(mix(vec3(.107,.149,.033),vec3(.232,.197,.089),mottle));
    vec3 top=mix(tone,straw,.47)*clamp(1.+detail,.27,1.97);
    tone=mix(tone,mix(edge,top,sod),weight);
    vec3 fibres=vec3(leaf.b+.68*split.g,leaf.r,leaf.g+.5*split.b);
    normal=normalize(normal+weight*.91*(fibres-normal*dot(fibres,normal)));
  }
`
