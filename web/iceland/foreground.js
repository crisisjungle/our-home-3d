import forebank from './forebank.json'

// Split basalt at the downstream end of the south bank. Local ENU metres.
// Reprojection controls and uncertainty: reconstruction/jets_stone.py.
// Three east-bank views constrain the crown. Two others check reprojection.
// The reverse face and the submerged courses close an estimated footprint.
export function foregroundBlock(xyz,weather,indices,bed,cleft){
  // Sparse luminance marks in the nine visible triangles of Joe deSousa's
  // CC0 photo 84 (Wikimedia 28352251847). No camera image is projected
  // at runtime. The unobserved sides retain the measured stone's palette.
  const readings=atob('d3F2gW9cY0tYi31qZXhlbmuilGZsYmp3ZHF/dmFlXVhzbIFwZFplWVxgVFleeYWIfXV1cHaNf3uFfHqLk5OOdXd7eXN1f112h35qbF98ZX5mVFhha0pRR0t2hoJ/i3pUb1d0jHmVOVBhNl1ulmRsRltPSF9gRkdCe24/TDJxbF0+Q0ZDRE6EMi4fGTxEHB1Icn5sYo9wXIg6WHE4aIx8KzVBb5WFNTJDX6pxcZSBVUaIT4l/FDKGintNWWNUfph5jY6VjoWJfnuFgIOLgoCEjXR/jHdpcoF3cHFpd4N4hm15aWpubox9i1A4fHBeMDI7KR9KLzIcHhwhJiwzKCMnLS8gICQnICElKiUYCRQjQH1CJDAmLQomYlUvJCUjJAqGMisyJCIheS0hMSAibCUxKSBMKSUcKiEPNCggUV9vKo5qMjcqW1liTn5ZSEJYVFR8dllMalN/eWprU15cdk5yl4hwq3d8inh8JQgIBxMfJiAhCAkJEBgdIiAYHR8fICEaISAfISUaGhkdMx8dHx9BFDEbITQl')
  const crown=[
    [75.49,4.39,2.58],[76.00,4.335,2.72],[76.32,4.12,2.49],
    [76.46,4.61,2.46],[76.50,4.72,2.52],[76.00,5.10,2.56],
    [75.51,5.06,2.65],[75.34,4.88,2.70],[75.31,4.55,2.64]
  ]
  const [a,b,c,d,e,f,g,h,i]=crown
  const l=[75.51,4.68,2.82],x=[75.53,4.84,2.89],y=[75.64,4.97,2.86],z=[76.31,4.59,2.67]
  // Keep the same 8 × 7 random samples as the old block so that no other
  // shoreline vertices change. This stream belongs only to the gravel bar.
  const flakes=Array.from({length:56},()=>cleft())
  const unit=t=>Math.max(0,Math.min(1,t))
  function facet(A,B,C,exposure=1,patch=-1){
    const steps=8
    let next=45*patch
    const [u,v,w]=A
    let start=xyz.length/3
    for(let row=0;row<=steps;row++){
      const count=steps+1-row
      for(let j=0;j<count;j++){
        const s=(steps-row-j)/steps,t=j/steps,r=row/steps
        const E=s*u+t*B[0]+r*C[0],N=s*v+t*B[1]+r*C[1],Z=s*w+t*B[2]+r*C[2]
        // Same displacement on either side of a split normal. Even a hard
        // seam stays closed when the pilot looks along its edge.
        const grain=Math.sin(37.1*E-27.2*N+21.2*Z)*Math.cos(8.4*E+48.1*N+17.6*Z)
        const chip=Math.sin(19*E+26*N-23*Z)*Math.cos(11*E-16*N+2.3*Z)
        const height=Z+.008*chip+.006*grain
        xyz.push(-E+.009*grain+.006*chip,height,N+.008*chip+.004*grain)
        const dry=unit((height-2.16+.023*grain+.019*chip)*5.8)
        const bright=patch>=0?readings.charCodeAt(next++)/255:.245*exposure
        const tone=bright*(.86+.16*dry+.11*chip+.12*grain)
        weather.push(.89,.6+tone,-6-tone,height-2.16)
        const p=start+j
        if(j<count-1)indices.push(p,p+1,p+count)
        if(j<count-2)indices.push(p+1,p+count+1,p+count)
      }
      start+=count
    }
  }
  // Handed coordinates convert to (-east,up,north) in the bank mesh.
  // The broad upper plane faces the observation path. The broken corner
  // beneath z turns into the steeper face showing through the wet joint.
  facet(a,b,l,1.25);facet(a,l,i,1.13);facet(i,l,h);facet(h,l,x,1.27)
  facet(x,l,z,1,0);facet(l,b,z,1,1);facet(b,c,z,1,2);facet(c,d,z,1,3)
  facet(d,e,z,1,4);facet(z,e,f,1,5);facet(z,f,y,1,6);facet(z,y,x,1,7)
  facet(f,g,y,1,8);facet(g,h,y,.87);facet(h,x,y,1.38)
  function course(above,below,face){
    for(let j=0;j<above.length;j++){
      const k=(j+1)%above.length
      facet(above[j],below[j],below[k],face[j])
      facet(above[j],below[k],above[k],face[j])
    }
  }
  const incised=crown.map(([E,N,Z],j)=>{
    const k=.994-.009*flakes[j]
    return [75.87+k*(E-75.87),4.61+k*(N-4.61),Z-.007-.006*flakes[9+j]]
  })
  const shoulder=[
    [75.43,4.42,2.47],[75.83,4.29,2.54],[76.30,4.115,2.46],
    [76.46,4.609,2.433],[76.51,4.74,2.46],[75.96,5.11,2.42],
    [75.47,5.07,2.43],[75.30,4.86,2.46],[75.29,4.54,2.53]
  ]
  const band=shoulder.map(([E,N],j)=>[E+.073*(flakes[18+j]-.5),N+.09*(flakes[27+j]-.5),
    2.19+.128*flakes[36+j]])
  band[2]=[76.16,4.058,2.356]
  band[3]=[76.41,4.524,2.302]
  const base=band.map(([E,N],j)=>{
    const k=.70+.42*flakes[45+j]
    const east=75.87+(E-75.87)*k,north=4.61+(N-4.61)*k
    return [east,north,Math.min(1.69,bed(east,north)-.12)]
  })
  course(crown,incised,[.89,.82,.12,.51,.65,.56,.73,.71,.85])
  course(incised,shoulder,[.91,.76,.18,.61,.72,.63,.91,.72,.94])
  course(shoulder,band,[.93,.83,2.48,.76,.87,.58,.77,.82,.88])
  course(band,base,[.81,.74,.89,.65,.79,.82,.84,.81,.78])
}

// The same three bearings (#23, #106 and #114) locate a second crown
// between the southern arm and the observer. Its wet perimeter is less
// certain: #84 already shows spray crossing the northern half. The much
// smaller cleft on the bank is fixed from #23, #68 and #84, not the moving
// waterline. The exposed shoulders roll into estimated submerged skirts.
export function washStones(xyz,weather,indices,bed,cleft){
  // Two former eight-sided stones consumed seven draws per panel.
  const facets=Array.from({length:2*8*7},()=>cleft())
  const pool=[
    [67.96,2.48,2.231],[67.66,2.768,2.267],[67.05,2.69,2.249],
    [66.78,2.39,2.235],[66.67,2.01,2.26],[66.81,1.54,2.227],
    [67.49,1.327,2.223],[68.001,1.507,2.311],[68.258,1.827,2.291],
    [67.863,2.222,2.251]
  ]
  const bank=[
    [75.51,5.589,2.218],[75.49,5.725,2.254],[75.32,5.823,2.312],
    [75.13,5.726,2.343],[75.02,5.714,2.248],[74.96,5.55,2.19],
    [75.043,5.454,2.281],[75.223,5.431,2.127],[75.27,5.465,2.332],
    [75.383,5.468,2.221]
  ]
  function build([e,n,top],rim,level,small){
    const offset=xyz.length/3,steps=14,edge=4*rim.length
    for(let i=0;i<edge;i++){
      const sector=Math.floor(i/4),t=(i%4)/4
      const a=rim[sector],b=rim[(sector+1)%rim.length]
      const dx=a[0]+(b[0]-a[0])*t-e,dn=a[1]+(b[1]-a[1])*t-n
      const dz=a[2]+(b[2]-a[2])*t-top
      for(let j=0;j<steps;j++){
        const scale=small?.17:.072
        const r=j<=10?j/10:1+(j-10)*scale
        const u=Math.min(r,1)
        const chip=(small?.023:.017)*(facets[(29*i+13*j)%112]-.5)
        // Keep each chipped point on its own spoke. Tangential perturbations
        // can turn the smallest wet triangles inside out near a sharp corner.
        const radius=r*(1+1.7*chip)
        const x=e+radius*dx,z=n+radius*dn
        const l=small?2.3:1
        const grit=Math.sin(l*(24*x-14*z))*Math.sin(l*(11*x+19*z))
        const fault=Math.sin(l*(12*z-4*x)+.25*grit)
        const ridge=Math.max(0,1-3*Math.abs(fault))
        const notch=rim===bank?Math.max(0,1-29*Math.abs(z-5.602-.11*(x-75.19))):0
        const arch=small?.021:.067
        const surface=top+u*dz+u*(1-u)*(arch+.032*fault)
        const y=surface+u*(chip+.018*grit-.019*ridge-.068*notch)-(small?.035:.076)*Math.max(0,j-10)**2
        const height=j===steps-1?Math.min(y,bed(x,z)-.084):Math.min(y,top-u*.002)
        xyz.push(-x,height,z)
        weather.push(1-u*(.27*ridge+.52*notch),.76+.15*grit,small?-7.47:-7.72,height-level)
        const k=offset+i*steps+j,m=offset+((i+1)%edge)*steps+j
        if(j>0&&j+1<steps)indices.push(k,k+1,m)
        if(j+1<steps)indices.push(m,k+1,m+1)
      }
    }
  }
  build([67.176,2.019,2.461],pool,2.265,false)
  build([75.185,5.508,2.395],bank,1.976,true)
  // Small shoulders partly concealed by sedges in #23 and by the high
  // pool in #84. Width and submerged extent follow the local gravel.
  build([75.63,6.12,2.296],[
    [75.88,6.14,2.137],[75.79,6.24,2.161],[75.64,6.39,2.135],
    [75.46,6.29,2.155],[75.36,6.116,2.21],[75.42,5.998,2.152],
    [75.51,5.831,2.101],[75.72,5.86,2.18],[75.92,5.961,2.095]
  ],1.96,true)
  build([76.754,4.439,2.193],[
    [76.97,4.461,2.086],[76.86,4.62,2.074],[76.672,4.66,2.093],
    [76.571,4.482,2.09],[76.638,4.333,2.163],[76.82,4.326,2.091]
  ],1.99,true)
}

// A short wave travels against the upstream shoulder of the wet stone.
// Share this crest between the water mesh and the stone's wet band.
export const washStoneWave=`
  float flood=smoothstep(.23,1.94,stage);
  vec2 rock=vec2(-p.x,p.z)-vec2(67.31,2.068);
  vec2 at=vec2(.69*rock.x,rock.y+.14*rock.x);
  float settle=1.-smoothstep(.73,1.81,length(at));
  vec2 source=(rock-vec2(.81,-.18)*seconds)*.319;
  float pulse=texture2D(waves,source).b;
  float head=.061+.117*flood+(.059+.057*flood)*(pulse-.5);
`

// The material ranges in weather.z encode measured tone below -5.5,
// water-washed stones below -7.2, apron lichen below -11 and the
// dry gully in the lower foreshore below -14.
// Weigh it against mineral detail and actual sunlight as the pilot circles it.
export const foregroundSkin=`
  if(v.z< -16.5){
    vec2 uv=vec2(.83*p.x-.4*p.z,p.y+.27*p.x+.79*p.z);
    vec3 moss=texture2D(lichen,uv*.66+.018*rough.ba,-.32).rgb;
    float tuft=noise(21.*uv+micro.zw),flake=noise(126.*uv+.51*rough.ba);
    float patina=.937+.45*(moss.g-.27)+.46*(tuft-.52)+.56*(flake-.52)*fine;
    float lay=smoothstep(.36,.82,v.y+.46*(tuft-.53)+.27*(flake-.49));
    float exposed=smoothstep(.17,.68,n.y+.22*(rough.g-.39));
    vec3 soil=mix(vec3(.036,.017,.009),vec3(.087,.063,.048),exposed);
    vec3 plant=pastureTint(vec3(.159,.139,.034)*(.59+1.09*moss.g));
    float rim=p.y-shingleLevel(en,stage)+.079*(tuft-.51)+.032*(flake-.44);
    float wet=1.-smoothstep(.016,.137,rim);
    col=surface(mix(soil,plant,lay*(1.-.71*wet))*patina*v.x*(1.-.45*wet),n,.85);
    col+=mist(r)*wet*(.012+.017*shine+.031*glint);
  }else if(v.z< -14.){

    // Sample in two different planes so the steep triangular face
    // and its cut edges do not stretch the same stone grain.
    vec2 uv=mix(p.zy,p.xz,step(.74,abs(grad.y)));
    vec3 material=texture2D(basalt,.83*uv+.027*micro.zw,-.53).rgb;
    float chip=noise(27.*uv+.7*rough.ba);
    float pores=noise(128.*uv+.93*micro.zw);
    float band=clamp(.94+.31*(chip-.5)+.48*(pores-.5)*fine+.36*(rough.a-.47)
                        +1.06*(material.g-.283)+.53*(grain2-.24),.42,1.79);
    vec3 pebble=mix(vec3(.064,.053,.047),vec3(.168,.156,.149),v.y);
    float sleeve=smoothstep(-.017,.044,v.w);
    float level=en.x<40.?inletLevel(en.x,stage):shingleLevel(en,stage);
    float tide=p.y-level+.048*(chip-.51)+.019*(pores-.55);
    float dry=smoothstep(-.026,.135,tide);
    vec3 stone=pebble*band*mix(.55,1.,dry)*mix(.31,1.,sleeve)*v.x;
    if(en.x<40.){
      // Small rounded fragments on the upper bank have pale abraded
      // crowns. Keep the short basalt foot dark where it meets the bed.
      float top=smoothstep(-.005,.026,v.w);
      vec3 worn=mix(vec3(.123,.112,.103),vec3(.237,.213,.186),v.y);
      stone=mix(stone,worn*band*mix(.68,1.,dry)*(.65+.35*v.x),.87*top);
    }
    if(v.z> -15.5){
      vec2 dy=vec2(p.z-9.021,p.y-2.682);
      float gap=abs(dy.x+.18*dy.y+.032*(chip-.51)+.01*(pores-.5));
      float crack=(1.-smoothstep(.003,.014+pixels*.4,gap))*(1.-smoothstep(.05,.16,abs(dy.y)));
      float pit=length(dy*vec2(.85,1.)+.007*(pores-.52));
      stone*=1.-.57*max(crack,1.-smoothstep(.012,.028,pit));
      stone+=vec3(.099,.089,.069)*smoothstep(.38,.49,material.r)*fine;
    }
    float film=(1.-smoothstep(.003,.067,tide))*(.38+.62*chip);
    col=surface(stone,n,.88)+mist(r)*film*(.026+.072*shine+.17*glint);

  }else if(v.z< -11.){
    float cover=-12.-v.z;
    float season=max(autumn,harvest);
    float wash=clamp(season+.935*stage,0.,1.);
    float wet=1.-smoothstep(.015,.48,v.w+.07*(rough.g-.52));
    vec2 uv=vec2(.76*p.x+.53*p.z,p.y+.12*p.z-.67*p.x);
    float fissure=abs(p.z-3.756-.492*(-p.x-6.011)-.009*sin(-21.*p.x));
    float crack=(1.-smoothstep(.012,.047+pixels*.28,fissure))*smoothstep(11.81,11.98,p.y)
               *(1.-smoothstep(.21,.29,abs(p.x+6.22)));
    vec3 rind=texture2D(lichen,.51*uv+.035*micro.ba,-.47).rgb;
    float pin=noise(69.*uv+.42*micro.ba),fold=noise(8.12*uv+1.5*micro.zw);
    float mark=smoothstep(.49,.79,cover+.34*(pin-.5)+.62*(fold-.5)+.24*(growth.r-.34)
                   +.14*n.y-.39*wet+.71*(rind.g-.29)+.22*(grit-.53)*fine);
    float dust=.63+.36*grain2+.28*rough.a+.26*(pin-.5)+.37*(fold-.5)+.53*fine*(grit-.48);
    float plane=smoothstep(.16,.72,n.y);
    vec3 rock=vec3(.124,.106,.104)*dust*(.52+.56*plane)*(1.-.54*wash);
    // On the sheltered steps the crown is as damp as the foot.
    // Saturated moss is dark olive even in the growing season.
    float soaked=smoothstep(.49,2.61,p.z)*(1.-smoothstep(4.1,5.6,p.z));
    soaked*=1.-smoothstep(4.63,5.49,-p.x);
    vec3 green=mix(vec3(.189,.161,.041),vec3(.058,.061,.016),soaked);
    vec3 moss=mix(green*(.49+2.05*rind.g),vec3(.018,.011,.007),wash);
    rock=mix(rock,moss*dust,mark);
    rock*=1.-.49*soaked;
    wet+=.49*soaked*(1.-wet);
    float edge=(1.-smoothstep(.14,.56,abs(p.x+5.13)))*smoothstep(.52,.77,n.y);
    rock+=vec3(.104,.099,.086)*edge*(1.-.79*wash)*smoothstep(.62,.87,pin*.61+.57*fold);
    float darkness=.58+.43*smoothstep(10.86,11.56,p.y);
    darkness*=1.-wash*.51*(1.-smoothstep(11.09,11.64,p.y));
    float chipped=abs(sin(8.3*p.y+7.2*p.x-4.4*p.z+.48*rough.b+.42*fold));
    float split=(1.-smoothstep(.051,.186+pixels*.47,chipped))*smoothstep(.36,.72,pin+.31*fold);
    // The broad southern plate has one pale broken edge. Limit
    // parallel veining to the smaller steps and submerged side.
    float slab=(1.-smoothstep(-1.51,-1.18,p.z))*plane;
    float scar=abs(p.z+2.27-.29*(p.x+4.43)+.072*(fold-.5)+.029*(pin-.5));
    float flake=(1.-smoothstep(.012,.048+pixels*.4,scar))*(1.-smoothstep(.16,.35,abs(p.x+4.42)));
    rock*=1.-.55*split*(1.-.97*slab);
    rock+=slab*flake*vec3(.042,.039,.025)*(1.-.71*wash);
    float flank=1.-smoothstep(.04,.18,abs(p.x+5.294-.13*(p.y-12.)));
    float vertical=smoothstep(11.54,11.83,p.y)*(1.-smoothstep(12.04,12.3,p.y));
    float crease=1.-smoothstep(.012,.028+pixels*.5,abs(p.x+5.321-.14*(p.y-12.)+.082*fold));
    rock*=1.-.82*crease*vertical*flank;
    vec3 skin=surface(rock*v.x*darkness*(1.-.47*crack),n,.78);
    float shimmer=.04*shine+.027*glint+.009*smoothstep(.73,.89,rough.r);
    col=mix(col,skin+mist(r)*shimmer*(.24+wet)*(.24+.76*plane),.984);
    // White water laps over the toe of the tilted south slab. Its rim
    // breaks into irregular run-up and draining rivulets, below the
    // dry crown in the upstream views. Heights are relative to the pool.
    bool lowPair=p.x< -6.04&&p.x> -8.44&&p.z> -1.37&&p.z<.39&&p.y<11.38;
    if(lowPair||(p.z< -1.61&&p.z> -3.44&&p.x> -5.69&&p.x< -3.74)){
      float head=clamp(.5*stage,0.,1.);
      float along=-p.x+.31*p.z;
      vec2 strike=vec2(.41*p.x+.83*p.z,.68*along+.53*p.y);
      vec4 run=texture2D(waves,strike*vec2(.89,.46)-vec2(.097,.54)*seconds+.038*rough.gb);
      vec4 trace=texture2D(waves,vec2(1.58*along,.83*p.y+.52*seconds)+.19*run.ga);
      float froth=.56*run.g+.44*run.a+.34*(trace.a-.48)+.15*(fold-.49);
      float tide=.019+head*.27+(.32+.21*head)*(froth-.36)+.059*(pin-.5);
      // The two flat stones to its north are lower and in the
      // return flow. Wet their sides first, keeping a dark crown.
      if(lowPair)tide=-.16+.382*head+(.15+.14*head)*(froth-.38)+.044*(pin-.5);
      float washUp=1.-smoothstep(-.06,.084,v.w-tide);
      float film=1.-smoothstep(-.016,.21,v.w-tide);
      float glimmer=smoothstep(.48,.84,.42*trace.a+.54*run.b+.25*pin);
      float bead=smoothstep(.61,.91,.51*run.a+.38*trace.b+.36*pin);
      vec3 sky=mist(r);
      col=mix(col,col*.62+sky*(.019+.23*glimmer+.14*bead),film);
      if(lowPair)col+=sky*(.041+.054*glimmer+.061*bead)*(.34+.66*plane)*(.13+.39*head+.48*film);
      else col+=sky*(.021*glimmer+.17*bead)*(.21+.79*plane);
      vec3 foam=vec3(.78,.83,.85)*lightMix.x+vec3(.24,.19,.21)*lightMix.y+vec3(.07,.115,.14)*lightMix.z;
      col=mix(col,foam*(.41+.51*run.a+.26*trace.g),washUp*(.57+.39*glimmer));
    }
  }else if(v.z< -7.2){
    float exposedPool=1.-step(-7.6,v.z);
    vec2 uv=vec2(.83*p.z-.31*p.x,p.y*.81+.74*p.x+.39*p.z);
    vec2 roll=vec2(.027,-.071)*seconds;
    vec4 bead=texture2D(waves,uv*1.35+roll+.061*rough.rg);
    float rivulet=smoothstep(.41,.69,.69*bead.a+.19*micro.b+.15*rough.a);
    float pit=noise(uv*87.+2.3*rough.ba);
    float trace=noise(uv*14.+1.7*micro.yw);
    vec3 cleft=texture2D(joints,uv*.72+.035*rough.ba,-.28).rgb;
    float fault=abs(sin(19.*p.y-11.63*p.z+2.84*micro.g+.87*rough.b+.63*trace));
    float layer=.48+.52*smoothstep(.019,.23+pixels*.41,fault);
    float fleck=clamp(.18+.87*grain2+.55*trace+.52*cleft.g+.67*(pit-.5)*fine,.16,1.81);
    vec3 face=vec3(.051,.044,.043)*fleck*v.x;
    float moss=smoothstep(.56,.92,trace*.51+growth.g*.62+pit*.29+grit*.18);
    float gritMask=smoothstep(.51,.76,pit*.44+trace*.27+cleft.r*.62)*fine;
    face+=vec3(.09,.081,.068)*gritMask;
    face=mix(face,vec3(.087,.076,.028)*(.21+growth.g+.48*trace),moss*.51*(1.-exposedPool));
    vec3 skin;
    if(exposedPool>.5){
      ${washStoneWave}
      float level=shingleLevel(en,stage);
      float tide=p.y-level-settle*head;
      // The reflected eye lies below the pool's 2.2 m datum. Its flat
      // clipping plane cannot follow the moving water over this stone.
      if(cameraPosition.y<level-.06&&tide<.009+.016*flood)discard;
      float wash=1.-smoothstep(.021,.106,tide+.034*(pit-.5));
      float lip=1.-smoothstep(.005,.032,abs(tide+.048*(trace-.5)+.027*(bead.b-.5)));
      // Runoff streaks catch daylight as they cross the joint and
      // drain towards the lower tip of the measured crown.
      vec2 rib=vec2(1.41*rock.y+.23*rock.x,.31*rock.x+1.07*p.y+.129*seconds);
      vec4 streak=texture2D(waves,rib+.048*rough.rg);
      float tear=smoothstep(.38,.88,.54*bead.a+.59*streak.b+.15*trace);
      float gleam=smoothstep(.082,.52,r.y+.41*(streak.b-.5)+.27*(rough.r-.5));
      float drag=smoothstep(.52,.91,streak.a+.25*(trace-.5)+.26*(rivulet-.41));
      // A wet facet looking west also catches the bright curtain.
      float white=smoothstep(.43,.95,r.x)*(1.-smoothstep(.24,.87,r.y));
      float sky=(.012+.181*tear+.193*drag)*gleam*(.32+.51*shine);
      sky+=(.011+.047*tear+.091*drag)*white*(.26+.61*flood);
      float wetFoot=1.-smoothstep(.008,.047,tide+.019*(bead.g-.5));
      float catchLight=smoothstep(.74,.96,.67*streak.b+.27*trace+.28*bead.a);
      sky*=1.-.74*wetFoot;
      sky+=.169*catchLight*(.48+.79*gleam);
      vec3 lava=surface(face*vec3(.633,.47,.42)*layer*(.57-.31*wash),n,.72);
      vec3 light=mist(r)*mix(vec3(1.),vec3(1.27,1.09,.95),white);
      skin=lava*(1.-.33*wetFoot)+light*v.x*(sky+.07*glint+.057*lip*tear);
    }else{
      float wet=1.-smoothstep(.01,.19,v.w+.065*(rough.g-.5));
      float flash=(.016+.142*rivulet)*(.1+.9*max(0.,n.y))*(.38+.36*bead.g+.25*shine);
      float line=1.-smoothstep(.018,.065,abs(v.w+.061*(bead.r-.5)));
      skin=surface(face*layer*(1.-.47*wet),n,.85);
      skin+=mist(r)*(wet*(flash+.07*glint)+line*.024*rivulet)*v.x;
    }
    col=mix(col,skin,.89);
  }else if(v.z< -5.5){
    float lum=-v.z-6.;
    float depthBand=p.y-2.16+.026*(rough.r-.5)+.06*(micro.z-.5);
    float wet=1.-smoothstep(.008,.133,depthBand);
    vec2 uv=vec2(.686*p.x+.74*p.z,p.y-.317*p.x+.19*p.z);
    vec3 veins=texture2D(joints,.23*uv+.042*rough.zw,-.26).rgb;
    vec3 pore=texture2D(basalt,1.15*uv+.013*micro.gb,-.29).rgb;
    float fleck=noise(uv*146.+8.*micro.xy);
    float pit=noise(uv*57.+1.7*micro.yw);
    float slab=dot(pore,vec3(.27,.53,.20));
    float shade=clamp(.42+.55*veins.g+.73*slab+.96*(fleck-.5)*fine
                  +.57*(pit-.5)+.49*(grit-.49)*fine,.23,1.93);
    float section=abs(sin(13.2*uv.x-6.1*uv.y+.62*rough.r+.55*micro.g+.28*veins.r));
    float crust=smoothstep(.39,.7,slab+.35*veins.r+.28*pit);
    float chipped=1.-smoothstep(.013,.131+pixels*.55,section);
    shade*=1.-.44*chipped*crust;
    float cream=smoothstep(.21,.37,lum);
    float salt=smoothstep(.48,.67,slab+.22*veins.g+.18*pit);
    vec3 stone=mix(vec3(1.13,.93,.82),vec3(1.185,.941,.885),cream);
    vec3 mineral=stone*pow(clamp(.043+.945*lum,.054,.68),2.13)*shade;
    mineral+=vec3(.147,.135,.109)*salt*(.41+.59*cream);
    mineral+=vec3(.055,.052,.045)*smoothstep(.64,.86,grit*.38+fleck*.62)*fine;
    vec3 skin=surface(mineral,n,.86);
    float tide=1.-smoothstep(.014,.066,abs(depthBand+.03*(pit-.5)));
    float glimmer=.021*shine+.115*glint+.029*tide*rough.r;
    col=mix(col,skin*(1.-.43*wet)+mist(r)*(.38+.8*wet)*glimmer,.87);
  }
`

// Along the E80–85 m ridge the photos show the crown above sedges. Lower
// the existing dry saddle by at most 43.5 cm. Taper at both ends and never
// lower an already wet vertex. Flight collision samples the same triangles.
// Also return the previous surface for reproducible scattering downstream.
export function gradeForeground(falls,lattice){
  const west=77,north=9,step=falls.step,nx=1+10/step,ny=1+7/step
  const prior=new Float32Array(nx*ny)
  function fade(t){
    t=Math.max(0,Math.min(1,t))
    return t*t*(3-2*t)
  }
  for(let j=0;j<ny;j++){
    const n=north-step*j,start=(west-falls.e+(falls.n-n)*falls.nx)/step
    prior.set(falls.heights.subarray(start,start+nx),j*nx)
    for(let i=1;i<nx-1;i++){
      const e=west+i*step
      const u=(e-77)/10,v=Math.abs(n-5.57-.15*(e-81.5))
      const side=fade((1.33-v)/.65)
      const k=fade(3.2*u)*fade(3.5*(1-u))
      const cut=(.197+.238*fade((e-79.64)/2.63))*k*side
      falls.heights[start+i]-=Math.max(0,Math.min(cut,falls.heights[start+i]-2.19))
    }
  }
  const old=lattice(west,north,nx,ny,step,prior)
  return (e,n)=>old.contains(e,n)?old.sample(e,n):undefined
}

// The aerial view shows a run of small gravel between the block and the path.
// The random draw count stays exactly the same as in the adjacent reaches.
export function lowerShingle(e,n,r){
  if(r<.078||e<76.25||e>85||n<4.85||n>11.39)return 1
  if(n>5.44&&e>76.54&&n<10.94&&e<84.3)return .074/r
  if(r<.1||e>80||n>7.37)return 1
  const ratio=Math.max(Math.abs((e-78.125)/1.875),Math.abs((n-6.11)/1.26))
  const t=Math.max(0,Math.min(1,(1-ratio)*3.4))
  return 1-(1-.092/r)*t*t*(3-2*t)
}

// Upper pool, in local east / north / height metres. Registration of the
// 2021 NATT rim to the two side cameras uses the dry patch and the eastern
// fault in #32, with the split crest of #76 and #99. Spray hides the back
// edge. The dipping back and the courses below pool level are inferred.
// Attribution and uncertainty in scripts/iceland/reconstruction.
const ledge=[
  [4.54,3.78,11.72],[4.61,4.34,11.94],[4.77,4.69,12.02],[5.04,4.82,12.075],
  [5.62,4.69,12.01],[6.11,4.56,12.10],[6.536,4.54,11.965],
  [6.592,4.14,11.708],[6.574,3.69,11.547],[6.246,3.32,11.41],[5.82,3.23,11.51],
  [5.165,3.31,11.68],[4.74,3.52,11.716],
  [4.807,3.95,12.18],[5.06,4.04,12.35],[5.401,4.10,12.29],
  [5.60,4.08,12.19],[5.925,4.17,12.224],[6.194,4.345,12.215],
  [6.018,3.76,12.076],[6.294,3.899,11.88],[6.45,3.97,11.831],
  [6.18,3.449,11.598],[5.59,3.547,11.789],[5.427,3.80,12.10],[4.99,3.59,11.975]
]
const faces=[
  [2,14,3],[6,18,7],[17,4,16],[19,17,16],[1,14,2],[4,15,16],[15,24,16],
  [15,14,24],[14,15,3],[15,4,3],[18,5,17],[5,4,17],[5,18,6],[14,25,24],
  [25,11,24],[25,12,11],[19,23,10],[23,11,10],[11,23,24],[24,23,16],[23,19,16],
  [20,18,17],[19,20,17],[13,1,0],[1,13,14],[13,25,14],[12,13,0],[25,13,12],
  [21,8,7],[21,20,8],[18,21,7],[20,21,18],[22,20,19],[22,19,10],[9,22,10],
  [22,9,8],[20,22,8]
]
const skirt=[
  [4.58,3.79],[4.65,4.33],[4.80,4.63],[5.06,4.81],[5.78,4.62],[6.09,4.57],
  [6.19,4.02],[6.25,3.81],[6.27,3.71],[6.191,3.63],[5.82,3.52],[5.20,3.58],[4.75,3.63]
]

// Isolated, tilted slab below the south chute. Only its high end
// breaks the white water in some views. Jagged dry facets appear
// in the opposing low views, including Manuelarosi's northern angle.
const southDeck=[
  [3.925,-2.312,11.91],[4.16,-2.24,11.94],[4.378,-2.198,11.887],
  [4.64,-2.053,11.755],[4.808,-1.901,11.617],[4.969,-1.762,11.547],
  [5.028,-1.825,11.48],[5.227,-2.081,11.39],[5.526,-2.550,11.285],
  [5.409,-2.834,11.316],[4.581,-3.184,11.389],[4.045,-3.235,11.451],
  [3.888,-2.742,11.74],[4.378,-2.376,11.842],[4.817,-2.152,11.613],
  [5.102,-2.336,11.488],[4.136,-2.733,11.704],[4.777,-2.735,11.51]
]
const southFaces=[
  [11,16,12],[10,16,11],[16,10,17],[16,0,12],[13,16,17],[14,13,17],[10,9,17],
  [13,3,2],[3,13,14],[1,0,16],[13,1,16],[1,13,2],[15,14,17],[9,15,17],
  [15,9,8],[4,3,14],[4,6,5],[4,14,6],[7,15,8],[14,7,6],[15,7,14]
]
const southSkirt=[
  [3.958,-2.318],[4.183,-2.249],[4.392,-2.208],[4.644,-2.069],[4.805,-1.923],
  [4.881,-1.928],[4.912,-2.009],[5.022,-2.202],[5.308,-2.584],[5.251,-2.768],
  [4.587,-3.155],[4.073,-3.204],[3.922,-2.73]
]

function plate(xyz,weather,indices,bed,ledge,faces,skirt,steps,mineral){
  const count=skirt.length
  const wet=skirt.map(([e,n])=>[e,n,10.71])
  const nodes=ledge.concat(wet,skirt.map(([e,n])=>[e,n,Math.min(10.17,bed(e,n)-.12)]))
  const links=nodes.length*steps,corners=new Map()
  function facet(a,b,c){
    const A=nodes[a],B=nodes[b],C=nodes[c]
    const list=[]
    for(let i=0;i<=steps;i++){
      const row=[]
      for(let j=0;j<=steps-i;j++){
        const k=steps-i-j
        const edge=i*j*k===0
        // For a shared edge, weighted integer endpoints identify the
        // vertex irrespective of winding. Interior vertices are unique.
        let key
        if(edge){
          const id=(p,q,h)=>p<q?(p*links+q)*steps+h:(q*links+p)*steps+steps-h
          key=k===steps?a:i===steps?b:j===steps?c:nodes.length+
            (i===0?id(a,c,j):j===0?id(a,b,i):id(b,c,j))
          if(corners.has(key)){row.push(corners.get(key));continue}
        }
        const index=xyz.length/3
        if(edge)corners.set(key,index)
        row.push(index)
        const at=m=>(k*A[m]+i*B[m]+j*C[m])/steps
        const e=at(0),n=at(1),h=at(2)
        const r=Math.sin(17.8*e-19.7*n+12*h)*Math.cos(23.1*e+6.2*n+11.4*h)
        const x=e-6.011
        const fissure=Math.abs(n-3.756-.492*x-.009*Math.sin(21*e))
        const seam=x>-.046&&x<.435&&h>11.71?Math.max(0,1-fissure/.052):0
        const drop=.011*r-.024*seam
        const cover=mineral?(h>11.57?.065:.52):.045
        const pigment=mineral&&h>11.42?mineral(e,n):1
        let flake=0
        // The waterline and undercut are estimates. Preserve the
        // multi-view west shoulder and all vertices of the crown.
        if(ledge===southDeck&&Math.max(i,j,k)<steps&&h>10.6&&h<11.6&&e>4.74){
          const depth=Math.min(1,(h-10.6)*4,(11.6-h)*3.1,(e-4.74)*3.7)
          const split=Math.abs(n+.48*e-1.37*(h-11.)+.19+.016*r)
          const groove=Math.max(0,1-split/.096)
          flake=depth*(.017*r+.016*Math.sin(14.7*e+11*n+10.1*h)+.056*groove)
        }
        const level=h+drop-.36*flake
        xyz.push(-e+flake,level,n-.34*flake)
        weather.push((.79+.20*Math.min(1,Math.max(0,h-10.86)))*(1-.61*seam)*(.19+.81*pigment*pigment)*(1-3.4*flake),.64+.24*r,
          -12-cover,level-10.86)
      }
      if(i){
        const prev=list.at(-1)
        for(let j=0;j<row.length;j++){
          indices.push(prev[j],row[j],prev[j+1])
          if(j+1<row.length)indices.push(prev[j+1],row[j],row[j+1])
        }
      }
      list.push(row)
    }
  }
  for(const tri of faces)facet(...tri)
  for(let j=0;j<2;j++){
    const base=j===0?0:ledge.length,low=ledge.length+j*count
    for(let i=0;i<count;i++){
      const next=(i+1)%count
      facet(base+i,base+next,low+i)
      facet(base+next,low+next,low+i)
    }
  }
}

// Film contact uses these same triangles. Share vertices between the crown
// and its underside and keep both ends of each fracture watertight.
export function strikeApron(xyz,weather,indices,bed){
  // 4.8 cm grid of the exposed top, from Lee Vilenski's CC BY-SA
  // 4.0 southeast photo (#32). Neutral where the rock was obscured.
  const tone=atob('ZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZIpLhXJza199eVZkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRqZnRIVVVVXl5UaX54a2NofoWSaImVYmRkZGRkZGRkZGRkZGRkZGRkZGRaQGsxRWecN2NhZUxMbH9meHhtcW6CXmthZ2F4ZGRkZGRkZGRkZGRkZGRkaTpeMzSHlpKcOWxefVlEd354X2x7dF1jR3ZxX1ZnXWBkZGRkZGRkZGRkZGRHTkwyX1NchHlSXmFtWFmbiIlxe25weXZkZWplVltha16nZGRkZGRkZGRkZFxKkYd9LXmNjH9iQ1VScYF4kIl6d2xLdIZpclqQXWFcZmlsjj1kZGRkZGRkZDKBiTAvZpV/nqFWZ15PUYJ5gXJaYmV0Yn5/Y2hoeV1dcGxeZF9rZGRkZGRkKl1xVX5mgXyDeJJUW1ecg31jZmFdWWd/WmNvXXhwZWBcP1NNdWZkWmRkZGRkQm94dXx9noLDj3ZzWG1tYF9VXl6JYlx5fmJ2X0JToGtmZnY4SndcaWRkZGQzgmtpX7ywXk9VraarTWd9a2laXVVZWVtnb3g0d6lTgFVkbHpQSGB8Z2RkZGSCSlwlX5GXz5lzwU9jV1xqYVhpYl1gWlt0gG6Ie7K6u3QmZodhPXVrcGRkZGRjRjAwS4rFw9VW3cK8sVh0T2FWXWxYVWZlcmJcTFhFgKRNKHuKT2R8cGRkZGRpYSg118OXsJmLn5fBY1Vza6KoeVVwXm5sa2puT25qb3+TKYhicpQhdmRkZGSFeG5cxKBxw31+cpJedGR4cGNZW1xhZmllaFd+aGlxgl92YF5oZWs+WGRkZGRZgXWpypuWk3x/iXJUbYFVYV9jZGhdY3FYZHVlcGV5cXxjXFVkZHR0c2RkZGR9ZKOB066pho+Di39rdW5KY2hmZmtoaoB5ZJWObW91anF3XGdrbW92TmRkZGRQnWHCy9mGpIKLh2Rvc10uUmRoZ2phdoxgh3uKiI51TWRwaWd0a3VzW2RkZGR0wKG1s7d3c41/cGt3bD5NZWJpaG1ugG1jaX9rYl9iaJOVgG5qanB3ZGRkZGRnqKTBrVuGe4NyXW1yVkBjZGZqZVt6l0yagHdiZ29lbWxmVx5tcHNxZGRkZGRkc8ORYZSdrnpibnhnR19lZWtuaFyJZnV8lW5obWtoa3JsWzqEZHN0ZGRkZGRkWkB4mtWgmGpXaXtZU2xkamxqZn59VaKNfIVncmZkbGxka4NZbXVjZGRkZGRkRiqg2LycX09zdGFScWVmamtrTIlih46IdHBmZ1xqemRkZGRgfHVPZGRkZGRkdqS12sufXXBogF9hamRpbGZlXY1qiJBwf19vZGtvdGRkZGRkZKhkZGRkZGRkZMDCvpKOdWF+Y1V8ZWhpaW9NelKChIZtbm1jaHNyb2RkZGRkZGRkZGRkZGRkZLuGprZfd3t9Y3NnZGZqY1ppe1htgXd0cGRnanpvaGRkZGRkZGRkZGRkZGRkZGSht79bbWlpX3FkZ2dnb1SHT5dxfW54eWVqcWpubGRkZGRkZGRkZGRkZGRkZGS1smlxTkpkc2ZlZ2llUXRzYox1en6SZWBpeHBkaR5kZGRkZGRkZGRkZGRkZGRkomteZ2dlamRlZWVoYpBPkYFzgIZ/bpSVZGRkZGRkZGRkZGRkZGRkZGRkZGRkZFpUdGVpZWZoZ2hMfmp0gXd6f2RkZGRkZGRkZGRkZGRkZGRkZGRk')
  function mineral(e,n){
    const u=Math.max(0,Math.min(43.99,(e-4.505)/.048))
    const v=Math.max(0,Math.min(29.99,(n-3.262)/.048))
    const i=Math.floor(u),j=Math.floor(v)
    const row=k=>tone.charCodeAt(k)*(1+i-u)+tone.charCodeAt(k+1)*(u-i)
    return (row(i+45*j)*(1+j-v)+row(i+45*(j+1))*(v-j))/100
  }
  plate(xyz,weather,indices,bed,ledge,faces,skirt,9,mineral)
  plate(xyz,weather,indices,bed,southDeck,southFaces,southSkirt,12)
  // The stack south of the block is wet and stepped. The broken dark
  // tip points down towards the small flat slabs. Only thin slices of the
  // lower stones are visible at the high stage of the stream.
  const blocks=[
    // East, north, crest, radii, fall to east, crossfall, yaw, moss
    [3.93,3.78,12.08,.68,.52,.06,.03,-.16,.63],
    [4.11,3.13,11.85,.60,.57,.17,.06,.19,.72],
    [3.84,2.32,11.92,.71,.53,.09,-.12,-.18,.65],
    [4.26,2.61,12.061,.35,.43,-.019,.04,-.18,.31],
    [4.72,2.36,11.525,.599,.318,.39,.07,-.48,.08],
    [4.05,1.89,11.69,.57,.49,.11,.08,.39,.42],
    [4.71,1.67,11.15,.52,.42,.16,-.03,.62,.31],
    [4.75,2.93,11.24,.53,.59,.12,.05,.24,.31],
    [4.09,.85,11.36,.53,.48,-.14,.06,.4,.52],
    [4.53,.47,11.47,.53,.45,-.08,.03,-.13,.24],
    [4.96,.88,11.50,.29,.48,.07,.19,.59,.13],
    [5.49,.27,11.49,.52,.43,.012,.065,.13,.34],
    [5.92,.24,11.29,.19,.29,.11,.05,-.09,.26],
    [6.58,-.37,11.161,.43,.54,.023,.14,-.19,.042],
    [7.28,-.43,11.18,.82,.47,-.092,.029,.016,.26],
    [7.94,-.06,11.03,.26,.24,-.04,.05,-.25,.27]
  ]
  const form=x=>Math.sign(x)*Math.abs(x)**.59
  for(const [id,[e,n,z,rx,rz,rake,pitch,turn,moss]] of blocks.entries()){
    const start=xyz.length/3,steps=11,sides=28
    const cs=Math.cos(turn),sn=Math.sin(turn)
    for(let i=0;i<sides;i++){
      const a=i*2*Math.PI/sides
      const edge=1+.095*Math.sin(3*a+id)+.085*Math.cos(7*a+.8*id)
      for(let j=0;j<steps;j++){
        const t=j/(steps-1)
        const r=edge*(.94*t+.207*Math.sin(3.36*t))
        const u=r*form(Math.cos(a)),v=r*form(Math.sin(a))
        const E=e+cs*rx*u-sn*rz*v,N=n+cs*rz*v+sn*rx*u
        const g=Math.sin(E*19+N*18)*Math.cos(12*E-9*N)
        const cut=Math.abs(Math.sin(4.3*E+2.8*N+g*.17))
        const shade=1-.43*Math.max(0,1-3*cut)
        const drop=Math.max(0,(t-.72)/.28)**2
        const Z=z-rake*u+pitch*v+.039*g+.114*(shade-1)-.087*t*t
        const y=j===steps-1?Math.min(10.34,bed(E,N)-.08):Z-.72*drop
        xyz.push(-E,y,N)
        weather.push(.81*shade,.73+.22*g,-12-moss-.105*g,y-10.86)
        const k=start+i*steps+j,l=start+((i+1)%sides)*steps+j
        if(j&&j+1<steps)indices.push(k,k+1,l)
        if(j+1<steps)indices.push(l,k+1,l+1)
      }
    }
  }
}

// A low pair in the boil and two facets against the gravel at the bend.
// Their tops follow sparse cross-view picks. The skirts below the water
// are estimates, carried through the actual triangles of the bed.
export function poolStones(xyz,weather,indices,bed){
  // Dry luminance from the #32 photo by Lee Vilenski, CC BY-SA 4.0.
  // The 45 by 30 chart omits foam and water. Bake it into the rock.
  const tone=atob('Y2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2M3fGNjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY6VjY2NjY2NjhZSLdnKPgpmFY2NjY2NjY2NjY2NjY2NjY2NjY2NjY3KYemqQZbavqLKqrpycnamatnWiQlern4BjY2NjY2NjY2NjY2NjY2NjY2NjSlRvv66RYnyjxrCbgoirophlx2afgKaIqZVxY2NjY2NjY2NjY2NjY2NjY2NEWqwXl621oVW5y3GVcKOoaTahyzmGs5GykW1LaGNjY2NjY2NjY2NjY2NjY06BMJ5AqKGzsMBlqTpwuseqrsOAjKO2cqyXdX5NgVxjY2NjY2NjY2NjY2NjY051i4p3xK+uuau6bTlKuVS4wZGdrsBLhqdNTGNlVEJdY2NjY2NjY2NjY2NjNDR+W0V7vsiTv8LNaE6kfM2soaKziySgPrO6WEaDRZx6eWNjY2NjY2NjY2NjVWOEaXEsRbTJvJJsjjK9xntrnseNRWaZcpeoRpGdXcTATGNjY2NjY2NjY2NgZUxUTWArLzm+hL6KPqKyc7u1x3VJQZCmlbi2glg6hzmhd2BjY2NjY2NjY2NvUFFhZHaZtbJGx383Y5rUvJu0m1lUaVWtmXd1oTpZhYlvgHpsY2NjY2NjY2NUV21vZ0eeeLjHUWKTx3lrsKGtIlt5SUTOrbRQtWFSPntKO3hAb2NjY2NjY2NFUWFzbqSWRYFYyb6wtLO7v7axHoRGvV1sqrOoqJx5XlSRHmqUTmNjY2NjY2NVYl18ktCVfXyJz/OnosbCvrthJFojqk2myom5TVRcVDhTamh+nWNjY2NjY2NjY2Ngb5g2PrGAfcrGVXZyXFghNIYxMFmZu7Rmj6qYW0lNSmpJY2NjY2NjY2NjY2NjY2NjY2N809bHY2NjY0Qug5WxSCB31MVveaOsbE1RZmNjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjiRWag5B0mnK2sbiuQ1lRY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2MxYisqksSnK428mEw6Zml5Y2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NUan2KnW6tZo7DYT06UDl6WGNjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NpaNWy0amzM6Szmi0pUkNwamNjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjYy56xX61usjWrs+nlI+iMpxoY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjYzybxNfIkmzDyLjPl7IhtmNjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY5CwzbzIwM+vw92WYitjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY5PH02PKzbuFfk9SY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY7zDl2B9gUNjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2Nj')
  function mineral(e,n,h){
    const u=e-14.1,v=n-6.12,z=h-11
    const east=e>14.24
    const x=(100+252*u+77*v+13*z-(east?65:34))/8
    const y=(205+34*u-54*v-244*z-(east?57:23))/8
    if(x<0||x>=44||y<0||y>=29)return 1
    const i=Math.floor(x),j=Math.floor(y)
    const row=k=>tone.charCodeAt(k)*(1+i-x)+tone.charCodeAt(k+1)*(x-i)
    return (row(i+j*45)*(1+j-y)+row(i+(j+1)*45)*(y-j))/99
  }
  function shelf(rim,peak,steps,shore=false){
    const first=xyz.length/3,k=rim.length
    const sides=rim.map((_,i)=>[(i+1)%k,i,k])
    const toe=!shore?.92:steps>14?.36:steps>10?.269:.34
    const edge=rim.map(([e,n])=>[e+toe*(e-peak[0]),n+toe*(n-peak[1])])
    plate(xyz,weather,indices,bed,[...rim,peak],sides,edge,steps)

    // The pale upper surface is interrupted by the joint and spots
    // of dark lichen. The base stays wet nearly to the shoulder.
    for(let i=first;i<xyz.length/3;i++){
      let e=-xyz[3*i],n=xyz[3*i+2],h=xyz[3*i+1]
      const grain=Math.sin(e*108-n*69.33)*Math.cos(131*n+h*53.6)
      const speck=Math.sin(e*28.7-n*52.5)*Math.cos(n*39.7+h*17.6)+.25*grain
      if(!shore){
        const gap=Math.abs(.95*e-.34*n-6.32)
        weather[4*i]*=(1.92+1.43*speck)*(1-.79*Math.max(0,1-gap/.038))
        continue
      }
      const de=e-peak[0],dn=n-peak[1]
      const layer=h-(steps>14?11.192:11.079)+.131*de-.167*dn+.017*speck
      const notch=Math.max(0,1-Math.abs(layer)/.057)
      const split=Math.max(0,1-Math.abs(.63*de+.8*dn-.22*(h-11.43)+.013*grain)/.031)
      // Tilt the exposed blocks downstream. Small lateral steps chip
      // the joint along the dipping bed and open into the basal rubble.
      if(steps>5){
        const base=Math.min(1,Math.max(0,(peak[2]-h)*1.26))
        const shear=base*.066,lip=.12*notch+.069*split+.045*speck
        e-=shear+de*lip
        n+=.78*shear-dn*lip
        h-=.044*split+.013*notch+.009*grain
        xyz[3*i]=-e
        xyz[3*i+1]=h
        xyz[3*i+2]=n
      }
      const height=h-10.87+.014*speck+.01*grain
      const dry=Math.min(1,Math.max(0,(height-.103)*10.6))
      const stain=Math.max(0,1-Math.abs(height-.126)/.068)
      const face=Math.min(1,Math.max(0,.79+2.82*(peak[1]-n)+1.2*(h-11.32)))
      const flake=(steps<5?.48:face)*(.06+3.31*mineral(e,n,h)**2.41)
      const pale=steps>14?Math.min(1,Math.max(0,(h-11.44)*9)):0
      const vein=Math.max(0,1-Math.abs(.88*de-.31*dn+.39*(h-11.36)+.013*speck)/.038)
      const light=.73+dry*(.48+flake+.87*speck+.59*pale)*(.89+.64*grain)
      weather[4*i]*=light*(1-.92*vein)*(1-.96*split)*(1-.45*notch)*(1-.64*stain)
      const lichen=steps<5?.267:.079+.09*Math.sin(e*13.3+n*7.91+h*5.4)
      weather[4*i+2]=-12-lichen-.141*speck
      weather[4*i+3]=height-.017
    }
  }
  shelf([
    [8.059,4.632,11.011],[8.111,4.849,11.051],[8.257,5.017,11.061],
    [8.391,4.991,11.023],[8.421,4.783,11.013],[8.273,4.424,11.06],
    [8.211,4.369,11.068],[8.118,4.453,11.031]
  ],[8.235,4.778,11.104],6)
  shelf([
    [8.492,5.084,11.041],[8.585,5.425,11.071],[8.856,5.943,11.081],
    [9.038,6.047,11.094],[9.269,5.863,11.114],[9.326,5.615,11.077],
    [9.138,5.384,11.059],[8.836,5.22,11.082],[8.570,5.012,11.023]
  ],[9.049,5.646,11.148],8)
  shelf([
    [14.358,6.156,11.489],[14.376,6.337,11.412],[14.499,6.442,11.51],
    [14.744,6.385,11.481],[14.863,6.227,11.544],[14.969,5.969,11.63],
    [14.856,5.859,11.714],[14.612,5.772,11.463],[14.358,5.842,11.163],[14.291,5.972,11.27]
  ],[14.638,6.078,11.667],16,true)
  shelf([
    [13.502,6.823,11.166],[13.544,6.911,11.243],[13.663,6.999,11.249],
    [13.825,6.989,11.292],[13.958,6.901,11.366],[13.989,6.687,11.28],
    [13.835,6.578,11.284],[13.608,6.697,11.204]
  ],[13.818,6.836,11.457],13,true)
  // A lower shoulder and broken scree join the shore. The shoulder
  // falls at the tight cluster shared by views 24 and 76.
  shelf([
    [14.611,5.313,11.217],[14.721,5.661,11.309],[14.859,5.722,11.374],
    [15.114,5.414,11.32],[15.227,5.197,11.207],[14.962,5.026,11.278],
    [14.737,5.118,11.051]
  ],[14.938,5.247,11.506],8,true)
  for(const [e,n,h,r] of [
    [14.87,4.94,11.11,.162],[15.22,5.043,11.21,.234],[15.24,5.46,11.19,.176],
    [15.505,5.716,11.261,.143],[15.736,6.052,11.389,.167],[15.816,6.488,11.43,.175],
    [15.497,6.301,11.354,.167],[15.395,5.938,11.292,.107],[15.245,6.375,11.203,.132],
    [15.087,5.782,11.143,.126],[15.551,6.632,11.135,.183],[15.168,6.731,11.018,.136],
    [15.515,6.025,11.191,.073],[15.642,6.49,11.211,.083],[15.296,6.565,11.124,.081],
    [15.101,6.32,11.092,.09],[15.166,6.086,11.174,.138],[15.334,6.12,11.211,.078],
    [15.756,6.748,11.175,.112],[15.627,5.813,11.271,.103],[15.311,6.707,11.076,.095],
    [14.949,6.557,10.964,.123],[14.484,6.572,11.027,.112],[14.271,6.615,10.982,.092],
    [14.115,6.653,10.952,.075],[14.839,6.538,11.012,.129],[14.261,6.085,11.012,.108],[14.981,6.407,11.103,.138]
  ]){
    const z=h-r*(.35+.17*Math.sin(e*71+n*23))
    shelf([[e-r,n,z],[e-.49*r,n+.67*r,z],[e+.62*r,n+.8*r,z-.06],
      [e+r,n,z-.081],[e+.36*r,n-r,z],[e-.72*r,n-.72*r,z-.051]],
      [e+r*.33*Math.sin(n*53),n+r*.22*Math.cos(e*34),h],4,true)
  }
}

// The eroded near shore shows bare soil in 23, a gravel cut in 68,
// and a second temporary block in 84. Retain the common pointed rock.
// The shallow bed in between the fixed observations is interpolated.
export function gradeGravel(falls,lattice){
  const west=76,north=12,step=falls.step,nx=1+10/step,ny=1+8/step
  const prior=new Float32Array(nx*ny)
  function ramp(t){
    t=Math.max(0,Math.min(1,t))
    return t*t*(3-2*t)
  }
  for(let j=0;j<ny;j++){
    const n=north-step*j,start=(west-falls.e+(falls.n-n)*falls.nx)/step
    prior.set(falls.heights.subarray(start,start+nx),j*nx)
    for(let i=1;i<nx-1;i++){
      const e=west+i*step,old=falls.heights[start+i]
      const gate=ramp((e-76.11)/1.43)*ramp((85.89-e)/2.36)*ramp((n-4.83)/1.32)*ramp((11.84-n)/1.38)
      const path=n-7.58-.16*Math.sin(1.12*(e-78))-.23*ramp((e-78)/2.23)
      const rut=ramp((1.45-Math.abs(path))/.69)*ramp((84.18-e)/2.69)
      const lip=ramp((1.49-Math.hypot((e-78)*.85,n-9))/.98)
      const crown=2.515+.051*(e-78)+.071*ramp((n-9.61)/.74)+.078*lip
      const z=crown-.18*rut+.023*Math.sin(7.37*e+2.16*n)+.015*Math.sin(5.89*n-2.48*e)
      const scar=Math.abs(n-5.41-.46*(e-78.05))
      const depth=.143*ramp((e-77.41)/.85)*ramp((81.5-e)/1.28)*ramp((.61-scar)/.49)
      // The core rests on a raised sod. Keep the wet toe intact.
      const lift=.087+.29*lip
      const dry=ramp((old-2.04)/.15)
      const bed=old+dry*gate*Math.max(Math.min(z-old-depth,lift),Math.min(0,2.17-old))
      // #23 and #68 both show flat plates at the north shoulder. Bring
      // the existing stone centres up as a group, preserving wet vertices.
      const shelf=ramp((e-76.08)/.43)*ramp((78-e)/.92)*ramp((.95-Math.abs(n-8.55))/.71)
      falls.heights[start+i]=bed+shelf*ramp((old-1.96)/.097)*Math.max(0,2.382+.084*(e-76.6)-bed)
    }
  }
  const old=lattice(west,north,nx,ny,step,prior)
  return (e,n)=>old.contains(e,n)?old.sample(e,n):undefined
}

// Height envelope in local metres, available even before the first mesh
// is drawn. The shoreline, tall crown and up-valley grit are separate.
export function gravelFloor(e,n){
  if(e<76.88||e>84.28||n<5.04||n>9.44)return 0
  if(n<6.96&&e<80.81)return 2.82
  if(n>8.53&&e>77.4&&e<78.52)return 2.91
  return 2.802+.077*Math.max(0,e-80)
}

export function gravelBar(xyz,weather,indices,bed,rng,grass){
  // Independent #84, #23, #68 and #137 bearings to the point, broken
  // corners and triangular pore. Wide-baseline matches in 23 x 68
  // constrain the leaning front. The reverse and base are inferred.
  const {front,pore:opening,core,spine,rim,stones}=forebank
  const back=front.map(([e,n,z])=>[77.819-.17*(e-78),8.958+.83*(n-8.958),z-.115-Math.max(0,2.73-z)])
  function plane(a,b,c,tone){
    const k=xyz.length/3
    for(const [e,n,z] of [a,b,c]){
      xyz.push(-e,z,n)
      weather.push(1,tone,-15,z-bed(e,n))
    }
    indices.push(k,k+1,k+2)
  }
  for(let j=0;j<front.length;j++){
    const k=(j+1)%front.length
    // Split the inner and outer seams on the same six segments as
    // the measured face. Long edges across those vertices leave gaps
    // after Float32 conversion when seen from the near bank.
    const along=(ring,i)=>ring[j].map((x,m)=>x+(ring[k][m]-x)*i/6)
    for(let i=0;i<6;i++){
      plane(along(opening,i),along(opening,i+1),core,-.33)
      plane(along(front,i),back[k],along(front,i+1),.52)
    }
    plane(front[j],back[j],back[k],.52)
    plane(back[k],back[j],spine,.23)
  }
  // East face only. Six subdivisions per edge. The masked readings
  // below the frame are zero. Recompute from Joe deSousa's CC0 #84
  // with scripts/iceland/reconstruction/bar30/fit.py.
  const luminance=atob(forebank.luminance)
  let sample=0
  function facet(a,b,c){
    let start=xyz.length/3
    for(let row=0;row<=6;row++){
      const count=7-row
      for(let i=0;i<count;i++){
        const position=k=>a[k]+(b[k]-a[k])*i/6+(c[k]-a[k])*row/6
        const e=position(0),n=position(1),z=position(2)
        const code=luminance.charCodeAt(sample++)
        const light=code ? .185+1.09*(code/118)**1.43 : .51
        xyz.push(-e,z,n)
        weather.push(light,.62,-15,z-bed(e,n))
        const p=start+i
        if(i<count-1)indices.push(p,p+1,p+count)
        if(i<count-2)indices.push(p+1,p+count+1,p+count)
      }
      start+=count
    }
  }
  for(let j=0;j<front.length;j++){
    const k=(j+1)%front.length
    facet(opening[j],front[j],front[k])
    facet(opening[j],front[k],opening[k])
  }

  // Raised fringe in 68. A few sections along the surviving tongue
  // keep the undercut visible from both sides. Rows start and end in
  // the ground. The exposed cross section is inferred from the one view.
  const count=(rim.length-1)*5,rows=15,start=xyz.length/3
  for(let i=0;i<=count;i++){
    const j=Math.min(rim.length-2,Math.floor(i/5)),a=rim[j],b=rim[j+1]
    const u=i/5-j,e=a[0]+(b[0]-a[0])*u
    const south=a[1]+(b[1]-a[1])*u+.079*(rng()-.5)+.037*Math.cos(14.4*e)
    const north=a[2]+(b[2]-a[2])*u+.087*(rng()-.5)+.051*Math.sin(8.7*e)
    const h=a[3]+(b[3]-a[3])*u,taper=Math.min(1,i/6,(count-i)/6)
    const worn=.21*Math.sin(e*3.41)+.17*Math.cos(e*11.63)
    for(let k=0;k<rows;k++){
      const edge=Math.min(k,rows-1-k),sign=k<7?1:-1
      const v=Math.max(0,Math.min(1,(k-3)/8))
      const under=edge<3 ? sign*(edge===0 ? .017 : edge===1 ? .006 : -.025) : 0
      const z=south+(north-south)*v+under
      const grain=.39*Math.sin(11.2*e+27.1*z)+.43*Math.sin(21.4*e-13*z)
      const y=h+.041*grain+.043*v-.031+.034*(rng()-.5)
      const foot=bed(e,z)-.066
      const cap=foot+taper*(y-foot)
      const surface=edge===0?Math.min(foot,cap-.21):edge===1?cap-.113+.021*grain:edge===2?cap-.041:cap
      const cover=edge<2 ? .013 : edge===2 ? .26 : Math.max(.06,.53+worn+.36*grain)
      xyz.push(-e,surface,z)
      weather.push(.38+.57*taper,cover,-17,surface-2.11)
      if(edge===3&&rng()<.74&&taper>.8)grass(e,z,y-.029,.046+.096*rng())
      if(k===3&&i%2===1){
        const fringe=z-.065-.016*Math.sin(19.1*e)
        grass(e,fringe,bed(e,fringe)-.021,.095+.038*Math.cos(11.5*e))
      }
      const p=start+i*rows+k,q=p+rows
      if(k<rows-1&&i<count)indices.push(p,q,p+1,p+1,q,q+1)
    }
  }

  // Keep the observed centres in shore.json where the shoulder
  // projects into the water instead of adding another row of blocks.
  // Broken plates along the bank and much smaller, partly buried
  // cobbles near the centre. Separate random stream from the river.
  const occupied=[[78.03,7.66,.333,.341],[78.02,8.94,.26,.34],[78.41,9.16,.159,.147]]
  function pebble(e,n,x,y,h,tone){
    occupied.push([e,n,x,y])
    const foot=bed(e,n)
    const sides=e<40?8:x>.145?8:5
    const start=xyz.length/3,phase=rng()*6.28
    const roll=.34*(rng()-.5),pitch=.39*(rng()-.5)
    for(let j=0;j<sides;j++){
      const a=phase+6.2831853*(j+.53*(rng()-.5))/sides,r=.79+.21*rng()
      const dx=r*Math.cos(a)*x,dn=r*Math.sin(a)*y
      const t=(e<40?.49:.64)+.24*rng(),tilt=roll*dx/x+pitch*dn/y+.18*(rng()-.5)
      const lip=h*(.68+tilt)
      const E=e+t*dx,N=n+t*dn
      const base=bed(e+dx,n+dn)
      xyz.push(-e-dx,Math.min(base,foot)-.022,n+dn,-E,foot+lip,N)
      weather.push(.4,tone,-16,-.022,.95,tone,-16,foot+lip-bed(E,N))
      const p=start+j*2,q=start+(j+1)%sides*2
      indices.push(p,q,p+1,p+1,q,q+1,p+1,q+1,start+2*sides)
    }
    xyz.push(-e,foot+h,n)
    weather.push(1,tone,-16,h)
  }
  for(const [e,n,x,y,z,tone] of stones)pebble(e,n,x,y,Math.max(.085,z-bed(e,n)),tone)
  for(let i=0,kept=0;i<1980&&kept<735;i++){
    const e=77.31+6.84*rng()**.91
    const width=1.77+.62*Math.min(1,Math.max(0,(e-77)*.88))-.23*Math.max(0,e-80.38)
    const n=7.36+.169*Math.sin(1.39*(e-78))+.26*Math.min(1,(e-77)*.56)+(rng()+.32*rng()-.66)*width
    if(e<78.59&&n>8.251+.24*(e-77))continue
    if(e>81.91+2.16*rng()-.45*Math.abs(n-7.46))continue
    if(e<80.76&&n<6.62+.185*(e-77.57))continue
    const r=.025+(.113-.009*(e-77))*rng()**2.24
    const y=r*(.65+.67*rng())
    const skip=occupied.some(p=>{
      const dx=(e-p[0])/(r+p[2]),dz=(n-p[1])/(y+p[3])
      return dx*dx+dz*dz<.83
    })
    if(skip)continue
    pebble(e,n,r,y,r*(.43+.42*rng()),-.14+1.18*rng())
    kept++
  }
  // The thin grey seam in #32 touches the upstream grass. Seat the
  // stones in the actual triangles. Let the flood cover the lower ones
  // and retain a few individual protrusions along the ragged margin.
  occupied.length=0
  for(let i=0;i<5400;i++){
    const e=16.31+19.36*rng(),n=-21.41+10.39*rng()
    const ordinary=e<17?10.86:e<23?10.85-.25*(e-17)/6:e<31?10.6-.18*(e-23)/8:10.42-.32*(e-31)/8
    const height=bed(e,n)-ordinary
    if(height<-.067||height>.198||n> -10.41-.14*(30-e))continue
    const seam=.52+.24*Math.sin(e*3.9+2.51*n)+.23*Math.cos(e*.73-n*5.69)
    if(rng()>.12+.72*seam)continue
    const r=.021+.071*rng()**1.97,side=r*(.59+.61*rng())
    if(occupied.some(a=>((a[0]-e)/(r+a[2]))**2+((a[1]-n)/(side+a[3]))**2<.75))continue
    pebble(e,n,r,side,r*(.27+.32*rng()),.07+.92*rng())
  }
}

export const gravelSurface=`
  if(pos.x< -75.45&&pos.x> -86.2&&pos.z>3.7&&pos.z<12.5){
    vec2 bar=vec2(-pos.x-78.,pos.z);
    float vein=noise(2.39*bar+1.4*grain);
    float pin=noise(38.7*bar+vec2(.4*grit,.67*grain));
    float wash=bar.y-7.58-.16*sin(1.12*bar.x)-.23*smoothstep(0.,2.23,bar.x);
    float path=smoothstep(-2.53,-.38,bar.x)*(1.-smoothstep(4.21,7.72,bar.x));
    path*=1.-smoothstep(2.1,3.78,abs(wash)+.8*(vein-.48)+.34*(pin-.54));
    float bed=(1.-smoothstep(.78,1.48,abs(wash)+.49*(vein-.52)+.35*(pin-.48)))
              *(1.-smoothstep(3.63,6.17,bar.x));
    float stain=.097*(pin-.52)+.093*(vein-.41)+.091*shingle+.22*grain;
    float crest=length(vec2((bar.x-.061)*1.17,bar.y-8.96));
    float moss=max(1.-smoothstep(.31,1.12,crest),1.-smoothstep(-1.18,1.32,bar.x));
    moss=smoothstep(.24,.77,moss+.73*(vein-.5)+.36*(pin-.5));
    vec3 sod=mix(vec3(.398,.312,.264),vec3(.327,.313,.115),moss);
    vec3 dirt=mix(vec3(.426,.339,.267),sod,max(moss,1.-smoothstep(-.4,1.64,bar.x)));
    float lip=abs(bar.y-5.4-.46*bar.x);
    float cut=(1.-smoothstep(.18,.69,lip))*smoothstep(-.41,.53,bar.x)
             *(1.-smoothstep(2.64,3.97,bar.x));
    float fern=1.-smoothstep(5.91,6.65,bar.y+.84*(vein-.41)+.57*(pin-.49));
    dirt=mix(dirt,vec3(.408,.369,.145),fern);
    float runoff=noise(bar*52.+.44*grit);
    vec3 silt=vec3(.268,.245,.235)+.071*(runoff-.48)+.061*(pin-.5);
    // Small packed grit stays below the chips. Fade each mark as its
    // width approaches one screen pixel, including in reflected views.
    vec2 cells=mat2(.82,-.57,.57,.82)*bar*vec2(16.3,18.1)+vec2(.33*vein,.29*pin);
    float close=1.-smoothstep(.18,.61,length(fwidth(cells)));
    vec2 id=floor(cells);
    float colour=hash(id);
    vec2 center=.34+.32*vec2(hash(id+12.3),hash(id-18.6));
    vec2 at=(fract(cells)-center)*vec2(.89,1.17);
    float d=dot(at,at)*(.81+.61*hash(id-5.)+.41*(runoff-.51));
    float core=1.-smoothstep(.061,.145,d);
    float border=1.-smoothstep(.09,.19,d);
    silt+=close*(core*(.093+.179*(colour-.5)-.144*at.y)-.061*border);
    dirt=mix(dirt,silt,bed)+stain;
    dirt*=1.-.59*cut;
    albedo=mix(albedo,dirt,path*.96);
    albedo*=1.-.44*(1.-smoothstep(.18,.37,crest));
  }
`
