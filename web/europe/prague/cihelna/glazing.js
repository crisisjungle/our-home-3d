// Thirty horizon probes from the city itself. Each station holds three
// square, 92° rectilinear views, looking left, forward, then right.
// Use finite distance correction for the floor and the nearby awning.
// The horizon through the gap between the tables and the canvas is far.
export const glazing=`
uniform sampler2D bankGlass;
vec3 reflectedBank(vec3 dir, vec3 nw, bool yard){
  vec2 F=quay.xz-vec2(-78.1,-153.05);
  vec2 axis=vec2(.774095,-.63307);
  bool left=dot(F,axis)<0.;
  if(left)axis=vec2(.86887,-.4952);
  float u=dot(F,axis);
  float row=left?0.:(u<7.57?1.:2.);
  float key=left?-10.171:(row<1.5?5.9934:9.1852);
  if(yard){
    bool west=abs(dot(nw.xz,vec2(-.70275,.71143)))>.975;
    bool shop=abs(dot(nw.xz,vec2(-.877615,-.479368)))>.975;
    F=quay.xz-(west?vec2(-82.6,-188.5):shop?vec2(-67.45,-179.45):vec2(-70.7,-173.5));
    axis=west?vec2(.711431,.702755):shop?vec2(-.47937,.87761):vec2(-.772091,.635512);
    key=west?6.736:shop?2.427:6.591;
    row=west?5.:shop?4.:3.;
    if(quay.z< -256.3){
      // The two short wings across the street turn through 61 degrees.
      // Choose by façade normal to avoid sampling the wrong side of a corner.
      if(quay.x< -102.68){
        bool gable=abs(nw.z)>.84;
        F=quay.xz-(gable?vec2(-104.03404,-268.89005):vec2(-103.04854,-256.06377));
        axis=gable?vec2(-.9105384,-.4134245):vec2(-.0766086,-.9970612);
        key=gable?3.927:7.659;
        row=gable?29.:28.;
      }else if(quay.x> -49.41){
        F=quay.xz-vec2(-49.44641,-289.96101);
        axis=vec2(.0887395,-.9960549);
        row=dot(F,axis)<15.611?26.:27.;
        key=row<26.5?8.119:23.103;
      }else if(quay.x> -82.713){
        F=quay.xz-vec2(-82.71831,-273.25201);
        axis=vec2(.893641,-.4487825);
        row=dot(F,axis)<22.999?20.:21.;
        key=row<20.5?14.79:31.207;
      }else if(quay.x> -94.251){
        F=quay.xz-vec2(-94.25063,-293.56362);
        axis=vec2(.4937386,.8696104);
        row=dot(F,axis)<11.976?22.:23.;
        key=row<22.5?6.066:17.886;
      }else{
        F=quay.xz-vec2(-101.34599,-317.42191);
        axis=vec2(.2850572,.9585105);
        row=dot(F,axis)<11.734?24.:25.;
        key=row<24.5?4.954:18.514;
      }
    }else if(quay.x< -85.7 && (quay.z< -186.94||quay.x< -93.716)){
      vec2 first=vec2(-.193856,-.98103);
      vec2 second=vec2(.716289,-.697804);
      vec2 third=vec2(.365578,-.930781);
      bool yellow=quay.z> -174.7 && quay.x< -98.71;
      bool byGate=yellow&&quay.x< -103.51;
      vec2 lane=vec2(-.3564894,.9342994);
      vec2 streetOffset=quay.xz-vec2(-94.95,-214.85);
      bool onStreet=quay.z< -180. && dot(streetOffset,vec2(-.9342994,-.3564894))> -1.92;
      bool pink=!yellow&&(quay.z> -188.622||abs(dot(nw.xz,vec2(.697804,.716289)))>.97);
      F=quay.xz-(yellow?vec2(-99.4,-156.25):pink?vec2(-101.4,-180.85):vec2(-93.65,-188.4));
      axis=yellow?first:pink?second:third;
      key=yellow?10.58:pink?6.57:6.647;
      row=yellow?6.:pink?7.:8.;
      if(quay.z< -205.57&&quay.x< -102.27){
        bool courtyard=abs(nw.z)>.86;
        F=quay.xz-(courtyard?vec2(-125.75,-206.4):vec2(-103.45,-207.15));
        axis=courtyard?vec2(.999435,-.033614):vec2(.056805,-.998385);
        row=courtyard?(dot(F,axis)<10.5?16.:17.):(dot(F,axis)<15.8?18.:19.);
        key=row<16.5?4.194:row<17.5?16.229:row<18.5?9.019:22.561;
      }else if(dot(streetOffset,vec2(-.9342994,-.3564894))>13.){
        float abscissa=dot(streetOffset,lane);
        if(abscissa>41.77){
          F=quay.xz-vec2(-128.4,-175.5);
          axis=vec2(.3632082,-.931708);
          row=12.;key=3.677;
        }else if(abscissa>33.812){
          F=quay.xz-vec2(-123.8,-181.2);
          axis=vec2(.3703083,-.9289089);
          row=13.;key=3.946;
        }else if(abscissa>28.452){
          F=quay.xz-vec2(-122.6,-189.15);
          axis=vec2(.3583471,-.9335884);
          row=14.;key=2.371;
        }else{
          F=quay.xz-vec2(-121.6,-194.45);
          axis=vec2(.4183001,-.9083089);
          row=15.;key=1.713;
        }
      }else if(byGate){
        F=quay.xz-vec2(-102.7,-172.95);
        axis=vec2(-.973986,.226621);
        row=9.;key=7.323;
      }else if(onStreet){
        F=streetOffset;
        axis=lane;
        row=dot(F,lane)<14.448?10.:11.;
        key=row<10.5?6.409:22.467;
      }
    }
    u=dot(F,axis);
  }
  vec2 normal=vec2(-axis.y,axis.x);
  vec3 side=vec3(-dot(dir.xz,axis),dir.y,dot(dir.xz,normal));
  vec3 delta=vec3(key-u,quay.y-4.956,dot(F,normal)-.166);
  float at=side.y>0.?6.589:3.773;
  if(yard){
    delta.y-=3.1;
    if(row>19.5){
      delta.y=quay.y-(row>27.5?5.51:7.18);
      delta.z=dot(F,normal)-.418;
    }else if(row>15.5){
      delta.y=quay.y-(row<17.5?12.784:9.728);
      delta.z=dot(F,normal)-(row<17.5?.836:.26);
    }else if(row>11.5){
      delta.y=quay.y-13.284;
      delta.z=dot(F,normal)-(row<12.5?.074:row<13.5?.732:row<14.5?-.09:-.244);
    }else if(row>5.5){
      delta.y=quay.y-(row<6.5||abs(row-9.)<.5?11.82:10.04);
      delta.z=dot(F,normal)-.42;
    }else if(row>4.5)delta.z-=.15;
    at=row>19.5?(side.y>0.?14.12:3.68):side.y>0.?(row>5.5?17.4:14.7):6.935;
  }
  float steps=clamp(abs(at-quay.y)/max(.001,abs(side.y)),1.36,28.);
  float nearRay=smoothstep(.086,.351,abs(side.y));
  side+=delta*mix(yard?.064:.034,1./steps,nearRay);
  float k=1.,z=max(.0001,side.z),x=side.x;
  if(abs(side.x)>z){
    k=1.+sign(side.x);
    x=-side.z*sign(side.x);
    z=abs(side.x);
  }
  vec2 st=vec2(.5)+vec2(x,-side.y)*(.482844/z);
  vec2 cell=vec2(k+3.*floor(row/10.),mod(row,10.));
  vec2 uv=(cell+clamp(st,.006,.994))/vec2(9.,10.);
  vec3 photo=texture2D(bankGlass,uv).rgb;
  float outside=1.-smoothstep(.411,.536,abs(st.y-.5));
  outside*=smoothstep(-.02,.131,side.z);
  vec3 edge=mix(vec3(.059,.04,.025),vec3(.437,.559,.654),step(0.,side.y));
  return mix(edge,photo,outside);
}
`

export const paneLight=`
  vec3 toward=normalize(quay-cameraPosition);
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  vec3 dir=reflect(toward,n);
  float cosine=clamp(abs(dot(toward,n)),0.,1.);
  float viewReflect=.306+.648*pow(1.-cosine,2.43);
  vec3 reflected=reflectedBank(dir,n,BANK_YARD);
  float top=smoothstep(5.705,5.775,quay.y);
  float transom=mix(1.,1.71,top);
  vec3 tint=mix(vec3(.016,.011,.009),vec3(.031,.024,.018),smoothstep(4.46,5.61,quay.y));
  day=tint+reflected*vec3(.871,1.017,1.088)*viewReflect*transom;
  if(BANK_YARD){
    day=tint*.517+reflected*(.125+.396*viewReflect);
    if(quay.y<7.68)day*=.677;
  }
  lit=mix(source*.796,vec3(.018,.011,.011),viewReflect*.47)+reflected*.034;
`
