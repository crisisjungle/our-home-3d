// Survey of the area between the Old Town Nikolaus church and the town
// hall garden. Bearings from posts 103974–6 and the head of the square.
// The wide pale stripe on the aerial is a separate footway. Its colour
// in the autumn film is much closer to that of the road.
import {lawnEdge} from '../statuary/lawn.js'

const corners=lawnEdge.map(p=>'vec2('+p.map(v=>v.toFixed(3)).join(',')+')')
export const northGarden=`
if(abs(P.x-630.)<39. && abs(P.y+119.)<41. && pragueCliffUv.x<=0.){
  float ds=distance(cameraPosition,praguePosition);
  float amount=1.-smoothstep(79.,157.,ds);
  // Equal-sized setts run across, not along, the footway.
  mat2 street=mat2(.97958,.20105,-.20105,.97958);
  mat2 flank=mat2(.89424,.44759,-.44759,.89424);
  vec2 q=street*(P-vec2(608.53,-142.72));
  vec2 r=flank*(P-vec2(645.82,-120.48));
  float onSide=smoothstep(-17.4,-12.38,r.y);
  mat2 course=onSide>.5?flank:street;
  float fw=clamp(.51*max(length(gradX),length(gradY)),.0015,.368);
  vec2 st=vec2(.00521,.50521)+fract(course*P*.517)*.48958;
  vec3 chips=settDetail(st,course*gradX*.253,course*gradY*.253).rgb;
  float stone=clamp(1.+(chips.r-.5)*1.28+(chips.b-chips.g)*.52,.393,1.743);
  float paving=graniteLuma(street*P,street*gradX,street*gradY);
  // Grey crossing and small quadrifoliate stone mosaics, 6.09 m centres.
  if(q.x> -23.9&&q.x<34.&&q.y<12.98&&q.y> -3.2){
    float arc=length((q-vec2(-7.969,-2.1))*vec2(1.,.961));
    float t=1.-smoothstep(3.29-fw,3.29+fw,q.y);
    vec2 bias=q-vec2(-.104,.01);
    vec2 m=abs(fract(.5+vec2(bias.x+bias.y,bias.x-bias.y)/6.09)-.5)*4.30628;
    float dark=1.-smoothstep(.135-fw,.135+fw,min(m.x,m.y));
    float pairLine=1.-smoothstep(.125-fw,.125+fw,abs(m.x-.479));
    pairLine*=smoothstep(-.18,.06,q.x);
    float cross=1.-smoothstep(.161-fw,.161+fw,max(abs(max(m.x,m.y)-.326),min(m.x,m.y)));
    vec3 pavingStone=vec3(.203,.201,.196);
    vec3 inset=mix(pavingStone,vec3(.126,.126,.125),max(pairLine,dark));
    inset=mix(inset,vec3(.402,.372,.343),cross);
    float e=smoothstep(-2.41,-2.27,q.y)*(1.-smoothstep(10.281,10.56,q.x))*smoothstep(5.12,5.18,arc);
    vec3 result=mix(vec3(.157,.161,.166)*paving,inset*stone,t*e);
    float walkEdge=9.821+.042*max(0.,q.x-25.);
    if(q.x<-.57)walkEdge=17.98-sqrt(max(.0,66.57-(q.x+.57)*(q.x+.57)));
    float lane=smoothstep(walkEdge-fw,walkEdge+fw,q.y);
    float kerb=1.-smoothstep(.075-fw,.075+fw,abs(q.y-walkEdge));
    vec3 foot=mix(vec3(.236,.224,.209)*stone,vec3(.18,.175,.17)*paving,kerb);
    result=mix(result,foot,lane);
    float end=smoothstep(-23.8,-22.32,q.x)*(1.-smoothstep(30.5,33.9,q.x));
    end*=smoothstep(-2.41,-2.25,q.y)*(1.-smoothstep(12.72,12.94,q.y));
    float top=1.-smoothstep(3.41,3.75,q.y);
    end*=1.-top*(1.-e)*smoothstep(9.86,10.36,q.x);
    end*=mix(1.,smoothstep(-3.24,-2.13,q.x),smoothstep(4.94,7.76,q.y));
    // The stair is now a mesh. The summer photo includes a red sliver
    // of displaced roof at the foot of the tower and a parked vehicle.
    float base=(1.-smoothstep(3.23,3.44,q.y))*(1.-smoothstep(9.91,10.3,q.x));
    end=max(end,base*smoothstep(-3.09,-2.45,q.y)*smoothstep(-23.85,-22.75,q.x));
    c=mix(c,result,end*amount);
  }
  // Four longitudinal dark bands under the row of street lamps. At the
  // crossings the little squares are light. The 5 cm sheet also records
  // a dark rectangular patch in the easternmost bay; preserve the outline.
  if(abs(r.x+.8)<6.&&r.y> -14.1&&r.y<33.1){
    vec2 cell=vec2(r.x-.917,r.y-.924);
    vec2 pitch=vec2(1.9975,1.9822);
    vec2 g=abs(fract(cell/pitch+.5)-.5)*pitch;
    float jointBand=1.-smoothstep(.179-fw,.179+fw,min(g.x,g.y));
    float knot=1.-smoothstep(.173-fw,.173+fw,max(g.x,g.y));
    vec3 cream=vec3(.331,.317,.299);
    vec3 basalt=vec3(.135,.135,.134);
    vec3 tile=mix(cream,basalt,jointBand*(1.-knot));
    float edge=1.-smoothstep(.13-fw,.13+fw,abs(r.x-5.213));
    tile=mix(tile,vec3(.193,.19,.182),edge);
    vec2 hatch=abs(r-vec2(1.935,23.99))-vec2(.419,.69);
    float cover=1.-smoothstep(-fw,fw,max(hatch.x,hatch.y));
    tile=mix(tile,vec3(.128,.122,.119),cover);
    float fade=smoothstep(-5.65,-3.39,r.x)*(1.-smoothstep(5.08,5.28,r.x));
    fade*=smoothstep(-13.46-fw,-13.46+fw,r.y)*(1.-smoothstep(30.3,32.86,r.y));
    c=mix(c,tile*stone,fade*amount);
  }
  if(abs(P.x-627.)<19.8&&abs(P.y+124.)<12.){
    // Use the same polygon as collision and rail generation. Vary tone
    // with the local orthophoto rather than darkening its baked shadows twice.
    bool gardenArea=false;
    const vec2 ends[${corners.length}]=vec2[${corners.length}](${corners.join(',')});
    for(int j=0;j<${corners.length};j++){
      vec2 a=ends[j],b=ends[(j+1)%${corners.length}];
      if((a.y>P.y)!=(b.y>P.y)&&P.x<(b.x-a.x)*(P.y-a.y)/(b.y-a.y)+a.x)gardenArea=!gardenArea;
    }
    if(gardenArea){
      vec3 shade=vec3(.042,.072,.022),sun=vec3(.146,.221,.044);
      float base=clamp(c.g*1.94+.135,0.,1.);
      vec3 leaves=mix(shade,sun,base);
      vec2 h=vec2(.014)+.074*(.5+.5*cos(vec2(6.35,9.65)*q));
      float small=settDetail(h,gradX*.274,gradY*.323).r;
      leaves*=clamp(1.+(small-.5)*1.46,.428,1.528);
      float start=1.-smoothstep(618.01,637.16,P.x);
      c=mix(c,leaves,(.43+.5*start)*amount);
    }
  }
}
`

// Rows on the north carriageway, traced after rectifying the city 5 cm
// sheet to the same metre axes as oldSquare/row. White parking separators
// and the circular paving on the chamfer are at different orientations.
export const northPaving=`
if(abs(P.x-677.)<44. && abs(P.y+173.)<38. && pragueCliffUv.x<=0.){
  mat2 direction=mat2(.779,.626,-.626,.779);
  vec2 p=direction*(P-vec2(648.,-159.));
  if(p.x> -7.4 && p.x<68.941 && p.y> -5.7 && p.y<20.813){
    float ds=distance(cameraPosition,praguePosition);
    float amount=1.-smoothstep(131.,285.,ds);
    float fw=clamp(max(length(gradX),length(gradY))*.585,.00241,.397);
    vec2 u=direction*gradX,v=direction*gradY;
    vec2 st=vec2(.00521,.50521)+fract(p*vec2(.525,.531))*.48958;
    vec3 chips=settDetail(st,u*.258,v*.258).rgb;
    float small=clamp(1.+(chips.r-.5)*1.45+(chips.b-chips.g)*.55,.298,1.769);
    vec2 vt=vec2(.50521,.00521)+fract(p*vec2(.522,.566))*.48958;
    vec3 joint=settDetail(vt,u*.259,v*.259).rgb;
    float stone=clamp(1.+(joint.r-.5)*1.639+(joint.b-joint.g)*.52,.275,1.858);
    vec2 z=p-vec2(1.264,2.214);
    float bend=length(vec2(z.x,max(0.,z.y)));
    float curb=p.x<1.264?bend-8.097:min(bend-8.097,p.y-5.053);
    // The pavements have a muted grid with clipped corners on both
    // sides of the portal. Each band is about two small stones wide.
    vec2 g=p-vec2(36.821,2.471);
    g.y+=.0089*g.x;
    vec2 cells=abs(fract(g/vec2(.9513,.9275)+.5)-.5)*vec2(.9513,.9275);
    float jointMask=1.-smoothstep(.059-fw,.059+fw,min(cells.x,cells.y));
    float bevel=1.-smoothstep(.153-fw,.153+fw,cells.x+cells.y);
    float screen=smoothstep(21.643,25.38,p.x)*(1.-smoothstep(46.105,46.722,p.x)
      +smoothstep(57.93,58.478,p.x));
    float diagram=max(jointMask,bevel)*screen;
    vec3 cream=vec3(.335,.318,.286),basalt=vec3(.133,.132,.129);
    vec3 path=mix(vec3(.234,.223,.212),basalt,diagram*.737);
    float corona=1.-smoothstep(4.404-fw,4.404+fw,bend);
    float circle=1.-smoothstep(4.926-fw,4.926+fw,bend);
    float stop=1.-smoothstep(8.15-fw,8.15+fw,bend);
    path=mix(path,cream,stop);
    path=mix(path,basalt,circle);
    path=mix(path,vec3(.222,.213,.199),corona);
    float outfall=min(length(z)-.721,length(p-vec2(3.568,4.41))-.422);
    for(int i=0;i<3;i++){
      float x=i==0?16.71:i==1?32.387:57.574;
      outfall=min(outfall,max(abs(p.x-x),abs(p.y-4.947))-.244);
    }
    path=mix(path,basalt*.74,1.-smoothstep(-fw,fw,outfall));
    // The unoccupied through lane in the IPR close-up spans the space
    // between the cars and the green train. Retain the stains and colour
    // of its setts, mirrored at the parked vehicles, instead of filling
    // the road with one flat swatch.
    vec2 middle=vec2(18.4,12.131)+abs(mod(p-vec2(9.3,10.79),vec2(36.4,5.34))-vec2(18.2,2.67))-vec2(9.1,1.335);
    vec2 samplePoint=vec2(648.,-159.)+transpose(direction)*middle;
    vec3 local=textureGrad(fineMap,(samplePoint-vec2(555.,-323.))/pitch,gradX/pitch,gradY/pitch).rgb;
    float tone=clamp(local.g*4.48+.193,.647,1.407);
    vec3 road=vec3(.132,.134,.134)*stone*tone;
    float dust=clamp(c.g*1.403+.457,.72,1.208);
    path*=mix(dust,tone,smoothstep(.014,.162,max(c.r,c.b)-c.g))*(.69+.31*tone);
    float bottom=10.033-.0021*(p.x-12.421);
    float divider=abs(p.y-bottom);
    float inner=abs(p.y-5.83);
    float slot=abs(fract((p.x-9.938)/2.503+.5)-.5)*2.503;
    float east=1.-smoothstep(63.51,64.38,p.x);
    float thin=1.-smoothstep(.047-fw,.047+fw,min(slot,inner));
    thin*=smoothstep(9.81,9.915,p.x)*(1.-smoothstep(20.034,20.29,p.x))*east;
    float edge=1.-smoothstep(.047-fw,.047+fw,divider);
    edge*=smoothstep(3.393,4.233,p.x)*east;
    float cross=abs(abs(p.x-52.415)*.848-abs(p.y-7.929));
    float opening=1.-smoothstep(.063-fw,.063+fw,min(abs(abs(p.x-52.415)-2.49),cross*.643));
    opening*=1.-smoothstep(2.547-fw,2.547+fw,abs(p.x-52.415));
    float bays=max(thin,opening)*smoothstep(5.776-fw,5.776+fw,p.y)*(1.-smoothstep(bottom-fw,bottom+fw,p.y));
    if(p.x>9.996&&p.x<19.928&&abs(p.y-8.431)<.893){
      // Four faded accessibility markings in the orthophoto. The
      // fourth is partly obscured by passers-by.
      vec2 b=vec2(mod(p.x-9.938,2.503)-1.227,p.y-8.316);
      float head=length(b+vec2(.041,.303))-.097;
      float wheel=abs(length(b-vec2(-.044,.304))-.264)-.048;
      wheel=max(wheel,min(.164-b.y,.063-b.x));
      float body=max(abs(b.x+.037)-.06,abs(b.y+.011)-.206);
      float knee=max(abs(b.x-.082)-.161,abs(b.y-.174)-.058);
      float leg=max(abs(b.x-.136-b.y*.437)-.061,abs(b.y-.316)-.164);
      float foot=max(abs(b.x-.364)-.106,abs(b.y-.458)-.051);
      float sign=min(min(head,wheel),min(min(body,knee),min(leg,foot)));
      bays=max(bays,(1.-smoothstep(-fw,fw,sign))*(.978-.0192*(p.x-9.932)));
    }
    float taxi=abs(p.y-16.943);
    float h=p.x-24.513;
    float zigzag=abs(1.302-abs(fract(h/6.891)*2.-1.)*2.604+p.y-15.37)*.766;
    float white=(1.-smoothstep(.054-fw,.054+fw,zigzag))*smoothstep(24.478,24.6,p.x)*(1.-smoothstep(34.749,34.96,p.x));
    float lane=1.-smoothstep(.053-fw,.053+fw,taxi);
    lane*=smoothstep(.349,.613,p.x)*(1.-smoothstep(45.348,45.523,p.x));
    road=mix(road,vec3(.433,.428,.406)*(.676+.292*stone),max(max(bays,edge),white));
    road=mix(road,vec3(.372,.27,.101)*stone,lane);
    float foot=1.-smoothstep(-fw,fw,curb);
    vec3 finish=mix(road,path*small,foot);
    float shade=1.-smoothstep(.18,.83,p.y);
    finish*=1.-.31*shade;
    float strip=1.-smoothstep(.126-fw,.126+fw,abs(curb));
    finish=mix(finish,vec3(.263,.247,.226)*stone,strip);
    float mask=smoothstep(-6.711,-4.349,p.x)*(1.-smoothstep(64.309,68.541,p.x));
    mask*=smoothstep(-4.26,-2.856,p.y)*(1.-smoothstep(17.431,20.214,p.y));
    mask*=mix(smoothstep(-.11,1.657,p.x),1.,1.-smoothstep(9.8,12.,p.y));
    c=mix(c,finish,amount*mask);
  }
}
`
