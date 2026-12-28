// Orthographic first-hit depth on a metric grid, accepting either
// scan coordinates or the indexed triangles from the current scene.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
int main(int argc,char** argv){
  if(argc<7)return 2;
  const int W=atoi(argv[1]),H=atoi(argv[2]);
  const double R=atof(argv[3]),X=atof(argv[4]),Y=atof(argv[5]);
  const double L=atof(argv[6]);
  if(W<1||H<1||double(W)*H>32e6||R<1)return 2;
  std::vector<float> depth(W*H,-100);
  // Optional extra six floats per triangle. Interpolate glTF texture
  // coordinates at the same surface as the nearest visible hit.
  const bool uv=argc>=8;
  const size_t stride=uv?15:9;
  std::vector<float> photo(uv?W*H*2:0,-1);
  float p[15];
  while(fread(p,sizeof(float),stride,stdin)==stride){
    if(L>0){
      bool drop=false;
      for(int i=0;i<9;i+=3){
        double a=0;for(int j=0;j<3;j++)a+=pow(p[i+j]-p[(i+3)%9+j],2);
        if(a>L*L)drop=true;
      }
      if(drop)continue;
    }
    for(int i=0;i<9;i+=3){
      p[i]=(p[i]-X)*R;
      p[i+1]=(p[i+1]-Y)*R;
    }
    auto x=[](float*p){return std::min({p[0],p[3],p[6]});};
    auto z=[](float*p){return std::max({p[0],p[3],p[6]});};
    int u=std::max(0,(int)ceil(x(p))),v=std::max(0,(int)ceil(x(p+1)));
    int a=std::min(W-1,(int)floor(z(p))),b=std::min(H-1,(int)floor(z(p+1)));
    double dx=p[3]-p[0],dy=p[4]-p[1],ux=p[6]-p[0],uy=p[7]-p[1];
    double d=dx*uy-dy*ux;
    if(std::abs(d)<1e-10)continue;
    for(int j=v;j<=b;j++)for(int i=u;i<=a;i++){
      double e=i-p[0],f=j-p[1];
      double s=(e*uy-f*ux)/d,t=(f*dx-e*dy)/d;
      if(s<-.00002||t<-.00002||s+t>1.00002)continue;
      float h=p[2]+(p[5]-p[2])*s+(p[8]-p[2])*t;
      int k=j*W+i;
      if(h>depth[k]){
        depth[k]=h;
        if(uv)for(int c=0;c<2;c++){
          const float *v=p+9+c;
          photo[k*2+c]=v[0]*(1-s-t)+v[2]*s+v[4]*t;
        }
      }
    }
  }
  if(fwrite(depth.data(),sizeof(float),depth.size(),stdout)!=depth.size())return 3;
  if(uv&&fwrite(photo.data(),sizeof(float),photo.size(),stdout)!=photo.size())return 4;
  return 0;
}
