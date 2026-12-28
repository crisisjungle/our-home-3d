// ZPS KR 100021799424, 423, 422 and OPL 1000423769731, 1000423761736.
// These are the same breaklines as cupola/road.py, west of its last column.
import {landings,y0} from '../../westgate/grade.js'

export const kerb=[
 [-633.23923,-155.26031,16.64],[-632.97619,-149.61286,16.40],
 [-632.85883,-148.76082,16.30],[-632.25197,-147.65316,16.25],
 [-631.85103,-146.94114,16.11],[-630.89736,-146.17401,16.01],
 [-629.63170,-145.85368,15.91],[-624.73185,-145.38782,15.57],
]

// Vertices from city.bin at the foot of the southern flight. westBase
// removes the scanned stair bulge but also lowers the landing by up to
// 23 cm. Restore at most the surveyed Y, capped at one riser below the
// lowest tread. Do not level the KR road edge, the adjacent flight, or
// the lower arc meeting the church's south walk.
export const toes=[
 [-630.55,-149.30,16.63],[-630.15,-149.70,16.77],[-629.75,-150.15,16.90],
 [-629.40,-150.55,17.04],[-629.00,-150.95,17.18],
 [-627.45,-149.55,16.83],
 [-627.30,-149.75,17.00],[-627.15,-149.95,17.18],
]
export function restoreFoot(terrain){
 const h=y0-landings.at(-1).fall
 const p=terrain.position
 let count=0
 for(let j=0;j<p.length;j+=3){
   if(p[j]<-630.56||p[j]>-627.14||p[j+2]<-150.96||p[j+2]>-149.09)continue
   const station=toes.find(([x,z])=>Math.abs(p[j]-x)<.002&&Math.abs(p[j+2]-z)<.002)
   if(!station)continue
   const height=Math.fround(Math.min(station[2],h))
   if(p[j+1]>=height)continue
   p[j+1]=height
   count++
 }
 return count
}

// Signed offset in metres on the inside of the convex kerb. Both the
// carriageway and the angular mosaic strip follow its surveyed return.
const facets=kerb.slice(1).map(([x,z],i)=>{
 const [x0,z0]=kerb[i],d=Math.hypot(x-x0,z-z0)
 return `edgeSouth=min(edgeSouth,dot(P-vec2(${x0},${z0}),vec2(${((z-z0)/d).toFixed(7)},${((x0-x)/d).toFixed(7)})));`
}).join('\n    ')

// Reuse the atlas, the registered western mosaic and the colour space
// of fabric/streets.js. The little apron turns into the south walk at
// x=-627.8, where cupola/street.bin takes over. The small return over
// Z=-148.244 fills only the footprint of the last riser. The adjoining
// cupola triangles remain in front. No second ground plane.
export const southCorner=`
    bool lastRiser=P.x< -626.91 && P.y< -147.84 && P.y> -149.89;
    if(P.x>=-644. && (P.x< -627.8 || lastRiser) && P.y> -155.26 && P.y< -135.){
      float edgeSouth=200.;
      ${facets}
      float w=clamp(max(length(gradX),length(gradY))*.58,.003,.129);
      vec2 loc=P-vec2(-633.,-149.);
      float pavement=smoothstep(-.006-w,-.006+w,edgeSouth);
      float kerb=1.-smoothstep(.117-w,.117+w,abs(edgeSouth-.094));
      // The island carries the bins and the existing parking separator.
      float island=max(loc.x+7.84,loc.y-2.77);
      float nearLot=smoothstep(-.058,.182,island);
      float opposite=max(-136.218+.04*(P.x+633.11),-136.218-.286*(P.x+633.11));
      float extent=smoothstep(-155.26,-153.63,P.y)*nearLot*
        smoothstep(-644.,-641.65,P.x)*(1.-smoothstep(opposite-.92,opposite,P.y));

      // IPR summer sheet. The light leg is at X=-627.95. The other
      // crosses the apron at Z=-148.30 and turns just before the wall.
      float across=max(abs(loc.y-.693)-.144,abs(loc.x-3.045)-1.648);
      float leg=max(abs(loc.x-5.045)-.164,abs(loc.y-2.16)-.959);
      float turn=max(abs((loc.y-1.01)*.695-(loc.x-4.794)*.719)-.155,
        abs((loc.y-1.01)*.719+(loc.x-4.794)*.695)-.431);
      float line=min(across,min(leg,turn));
      // In the ortho the inner bright band is set back from the kerb.
      float arc=max(abs(edgeSouth-.397)-.179, .92-loc.y);
      float border=1.-smoothstep(-w,w,min(arc,line));
      float tip=smoothstep(.48-w,.48+w,loc.y);
      float landing=smoothstep(1.59-w,1.59+w,loc.x-.011*loc.y);
      float t=max(tip,landing);
      // The full stone0 patch includes an ironstone eye. Use a strip
      // of plain chips between eyes on the plain, inset part of the walk.
      vec2 chipUV=vec2(.19734,.58838)+fract(fit*delta*vec2(2.257,.754))*vec2(.10547,.32292);
      vec3 chip=settDetail(chipUV,fit*gradX*.243,fit*gradY*.243).rgb;
      float fine=clamp(1.+(chip.r-.5)*1.435+(chip.b-chip.g)*.563+(road-1.)*.109,.39,1.76);
      vec3 pale=vec3(.429,.404,.372)*fine;
      vec3 field=vec3(.231,.207,.184)*fine;
      vec3 interlock=mix(mosaic,field,t);
      interlock=mix(interlock,pale,border);
      vec3 carriage=mix(vec3(.129,.122,.119),vec3(.152,.157,.162),
        smoothstep(-151.87,-147.47,P.y))*road;
      vec3 surface=mix(carriage,interlock,pavement);
      // The original mesh has a nearly vertical face on the west side.
      // Include height on that face, so the mosaic is never smeared down it.
      vec2 alongEdge=vec2(loc.x+loc.y,edgeSouth-praguePosition.y);
      vec3 curbGrain=settDetail(vec2(.00521)+.48958*fract(alongEdge*.315),
        gradX*.15422,gradY*.15422).rgb;
      float course=clamp(1.+.584*(curbGrain.r-.5),.734,1.246);
      surface=mix(surface,vec3(.278,.265,.247)*course,kerb);
      float toe=dot(P-vec2(-630.204,-152.788),vec2(-.999585,-.028794));
      float lat=abs(dot(P-vec2(-630.204,-152.788),vec2(-.028794,.999585)));
      toe+=max(0.,lat-1.357);
      float shade=mix(.63,1.,smoothstep(-.04,.425,toe));
      c=mix(c,surface*shade,extent*amount);
    }
`
