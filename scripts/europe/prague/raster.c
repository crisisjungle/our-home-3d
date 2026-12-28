// Rasterisation of height-field samples at the specified physical grid points.
// Used only to rebuild the offline collision grid and river mask.
#include <math.h>
#include <stdint.h>
void raster(const float *xyz,int count,float x0,float z0,float step,int w,int h,float *height) {
  for (int i=0;i<count;i++,xyz+=9) {
    float x1=(xyz[0]-x0)/step, x2=(xyz[3]-x0)/step, x3=(xyz[6]-x0)/step;
    float z1=(xyz[2]-z0)/step, z2=(xyz[5]-z0)/step, z3=(xyz[8]-z0)/step;
    int left=fmaxf(0,ceilf(fminf(fminf(x1,x2),x3)));
    int right=fminf(w-1,floorf(fmaxf(fmaxf(x1,x2),x3)));
    int top=fmaxf(0,ceilf(fminf(fminf(z1,z2),z3)));
    int bottom=fminf(h-1,floorf(fmaxf(fmaxf(z1,z2),z3)));
    float det=(x2-x1)*(z3-z1)-(z2-z1)*(x3-x1);
    if(fabsf(det)<1.e-7f)continue;
    for(int z=top;z<=bottom;z++)for(int x=left;x<=right;x++){
      float a=((x-x1)*(z3-z1)-(z-z1)*(x3-x1))/det;
      float b=((z-z1)*(x2-x1)-(x-x1)*(z2-z1))/det;
      if(a>=-1.e-5f && b>=-1.e-5f && a+b<=1.00001f) {
        float v=xyz[1]+a*(xyz[4]-xyz[1])+b*(xyz[7]-xyz[1]);
        height[z*w+x]=fmaxf(v,height[z*w+x]);
      }
    }
  }
}
