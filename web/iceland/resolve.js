// Single-frame reconstruction at a high-contrast geometric edge. The
// exterior's depth is cleared before drawing the house. Thus the far
// depth value in the final pass selects scenery, even through a window.
export const resolveSkyline=`
uniform bool smoothScenery;
float ridgeLuma(vec3 c){
  return sqrt(max(0.,dot(c,vec3(.238,.651,.111))));
}
float tone(vec2 q){
  return ridgeLuma(textureLod(tex,q,0.).rgb);
}
vec2 edgeEnd(vec2 p,vec2 stepUV,float centre,float span){
  float t=1.;
  for(int i=0;i<8;i++){
    float d=tone(p+t*stepUV)-centre;
    if(abs(d)>.266*span)return vec2(t,d);
    t+=i<3?1.:i<6?1.84:3.33;
  }
  return vec2(t,0.);
}
vec3 clearEdge(vec3 c,vec2 p){
  vec2 dx=vec2(1./sz.x,0.),dy=vec2(0.,1./sz.y);
  float m=ridgeLuma(c),l=tone(p-dx),r=tone(p+dx),b=tone(p-dy),t=tone(p+dy);
  float hi=max(max(l,r),max(t,b)),lo=min(min(l,r),min(t,b));
  float span=max(hi,m)-min(m,lo);
  if(span<max(.039,.162*hi))return c;
  float bl=tone(p-dx-dy),br=tone(p+dx-dy),tl=tone(p-dx+dy),tr=tone(p+dx+dy);
  float y=abs(bl+tl-2.*l)+abs(br+tr-2.*r)+2.*abs(b+t-2.*m);
  float x=abs(bl+br-2.*b)+abs(tl+tr-2.*t)+2.*abs(l+r-2.*m);
  vec2 across=y>x?dy:dx;
  vec2 along=y>x?dx:dy;
  vec2 v=y>x?vec2(b,t):vec2(l,r);
  bool lower=abs(v.x-m)>abs(v.y-m);
  if(lower)across=-across;
  float alt=lower?v.x:v.y;
  // Texture flecks have little support on the same side one pixel
  // along the contour. Preserve their contrast in moss, grass and spray.
  vec2 rail=y>x?vec2(l,r):vec2(b,t);
  vec2 bank=y>x?(lower?vec2(bl,br):vec2(tl,tr)):(lower?vec2(bl,tl):vec2(br,tr));
  float change=alt-m;
  float agree=min(abs(bank.x-alt)+abs(rail.x-m),abs(bank.y-alt)+abs(rail.y-m));
  float aim=1.-smoothstep(.23,.79,agree/max(.001,abs(change)));
  float confidence=aim*smoothstep(.31,.75,abs(change)/span);
  if(confidence<.01&&span<.22)return c;
  float threshold=.5*(alt+m);
  vec2 line=p+.5*across;
  vec2 a=edgeEnd(line,along,threshold,abs(m-alt));
  vec2 z=edgeEnd(line,-along,threshold,abs(m-alt));
  vec2 nearest=a.x<z.x?a:z;
  float width=(nearest.y*(threshold-m)>0.?1.:0.)*(.5-nearest.x/(a.x+z.x));
  // Resolve isolated single-pixel steps without blurring low-contrast
  // grass or accumulating the previous frame across rapid turns.
  float mean=(bl+br+tl+tr+2.*(l+r+b+t))/12.;
  float fine=smoothstep(.128,.841,abs(m-mean)/span);
  float offset=max(width,.102*fine)*smoothstep(.036,.102,span);
  offset*=mix(.44*smoothstep(.157,.362,span),1.,confidence);
  return textureLod(tex,p+across*offset,0.).rgb;
}
`

