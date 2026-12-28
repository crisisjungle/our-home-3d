// Scan conversion used by the offline texture baker. x/y in destination
// pixels. Interpolate attributes at pixel centres with a shared depth test.
#include <algorithm>
#include <cmath>
extern "C" void gbuffer(const float* v, const int* triangles, int faces,
                         int w,int h,float* depth,int* which,float* bary) {
 using std::min; using std::max;
 for (int i=0;i<faces;++i) {
  const int* t=triangles+3*i;
  const float* a=v+3*t[0];
  const float* b=v+3*t[1];
  const float* c=v+3*t[2];
  const float dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1];
  const float det=dx*ey-dy*ex;
  if (std::fabs(det)<1.e-7f) continue;
  const float k=1.f/det;
  int x0=max(0,(int)std::floor(min({a[0],b[0],c[0]})));
  int x1=min(w-1,(int)std::ceil(max({a[0],b[0],c[0]})));
  int y0=max(0,(int)std::floor(min({a[1],b[1],c[1]})));
  int y1=min(h-1,(int)std::ceil(max({a[1],b[1],c[1]})));
  for(int y=y0;y<=y1;y++){
   float r=y+.5f-a[1];
   for(int x=x0;x<=x1;x++){
    float p=x+.5f-a[0];
    float u=(p*ey-r*ex)*k, q=(r*dx-p*dy)*k, s=1.f-u-q;
    if (u<-.00001f||q<-.00001f||s<-.00001f)continue;
    int j=y*w+x;
    float d=s*a[2]+u*b[2]+q*c[2];
    if (d<depth[j]) {
      depth[j]=d; which[j]=i;
      bary[j*3]=s;bary[j*3+1]=u;bary[j*3+2]=q;
    }
   }
  }
 }
}
