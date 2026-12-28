// Bake only the municipal triangles outside the live walkable survey.
// Coordinates in atlas pixels, inverse camera-space depth and original UV.
// Each IPR colour tile is read once and can be freed after this call.
#include <algorithm>
#include <cmath>
#include <cstdint>

namespace {
struct Corner {float x,y,q,u,v;};
float edge(const Corner &a,const Corner &b,float x,float y){
  return (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);
}
void sample(const uint8_t *p,int w,int h,float u,float v,uint8_t *out){
  float x=std::clamp(w*u-.5f,0.f,w-1.001f),y=std::clamp(h*v-.5f,0.f,h-1.001f);
  int i=int(x),j=int(y);
  p+=3*(j*w+i);
  x-=i;
  y-=j;
  for(int c=0;c<3;c++,p++){
    float s=p[0]+x*(p[3]-p[0]);
    float t=p[3*w]+x*(p[3*w+3]-p[3*w]);
    out[c]=uint8_t(s+(t-s)*y+.5f);
  }
}
}
extern "C" void paint(const Corner *tri,int count,const uint8_t *photo,int w,int h,
                      uint8_t *out,float *depth,int cols,int rows){
  for(int t=0;t<count;t++,tri+=3){
    const auto &a=tri[0],&b=tri[1],&c=tri[2];
    float area=edge(a,b,c.x,c.y);
    if(std::abs(area)<1e-7f)continue;
    const int x0=std::max(0,int(std::floor(std::min({a.x,b.x,c.x}))));
    const int x1=std::min(cols-1,int(std::ceil(std::max({a.x,b.x,c.x}))));
    const int y0=std::max(0,int(std::floor(std::min({a.y,b.y,c.y}))));
    const int y1=std::min(rows-1,int(std::ceil(std::max({a.y,b.y,c.y}))));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float i=edge(b,c,x+.5f,y+.5f)/area;
      float j=edge(c,a,x+.5f,y+.5f)/area;
      float k=1.f-i-j;
      if(std::min({i,j,k}) < -1e-5f)continue;
      i*=a.q;
      j*=b.q;
      k*=c.q;
      float q=i+j+k;
      int dst=y*cols+x;
      if(q<=depth[dst])continue;
      depth[dst]=q;
      sample(photo,w,h,(i*a.u+j*b.u+k*c.u)/q,(i*a.v+j*b.v+k*c.v)/q,out+3*dst);
    }
  }
}
