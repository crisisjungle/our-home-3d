// Offline index of the topmost roof triangle at IPR image sample centres.
// Local coordinates are metres. North is negative Z.
#include <math.h>
#include <stdint.h>
void facet(const float *p,int count,float west,float north,float step,int w,int h,
           float *height,int32_t *face) {
  for(int i=0; i<count; i++,p+=9) {
    float x=(p[0]-west)/step-.5f,z=(p[2]-north)/step-.5f;
    float bx=(p[3]-p[0])/step,bz=(p[5]-p[2])/step;
    float cx=(p[6]-p[0])/step,cz=(p[8]-p[2])/step;
    float det=bx*cz-cx*bz;
    if(fabsf(det)<.001f)continue;
    int l=fmaxf(0,ceilf(x+fminf(0,fminf(bx,cx))));
    int r=fminf(w-1,floorf(x+fmaxf(0,fmaxf(bx,cx))));
    int n=fmaxf(0,ceilf(z+fminf(0,fminf(bz,cz))));
    int s=fminf(h-1,floorf(z+fmaxf(0,fmaxf(bz,cz))));
    for(int v=n;v<=s;v++)for(int u=l;u<=r;u++){
      float b=((u-x)*cz-(v-z)*cx)/det,c=((v-z)*bx-(u-x)*bz)/det;
      if(b<-.00001f||c<-.00001f||b+c>1.00001f)continue;
      float y=p[1]+b*(p[4]-p[1])+c*(p[7]-p[1]);
      int k=v*w+u;
      if(y>height[k]){height[k]=y;face[k]=i;}
    }
  }
}
