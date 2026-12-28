// Offline projection of the IPR 2023 oblique survey onto the public building
// model. Every output patch represents a plane in local metres. Source samples
// are barycentric, weighted by distance to that plane and by viewing angle.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>
#include <limits>

namespace {
struct Point {
  float x, y, z;
  Point operator-(const Point& r) const { return {x-r.x, y-r.y, z-r.z}; }
  Point operator+(const Point& r) const { return {x+r.x, y+r.y, z+r.z}; }
  Point operator*(float k) const {return {x*k,y*k,z*k};}
  float dot(Point v) const {return x*v.x+y*v.y+z*v.z;}
  Point cross(Point v) const {return {y*v.z-z*v.y,z*v.x-x*v.z,x*v.y-y*v.x};}
};
struct Vertex { Point p; float u,v; };
struct Face {
  Vertex a,b,c;
  int image;
  Point normal;
  float minY,maxY;
};
struct Texture {
  const uint8_t *data;
  int width, height;
  float bias;
  void sample(float u,float v,uint8_t *out) const {
    const float x=std::clamp(u*width-.5f,0.f,width-1.001f);
    const float y=std::clamp(v*height-.5f,0.f,height-1.001f);
    const int ix=floorf(x),iy=floorf(y);
    const float a=x-ix,b=y-iy;
    const uint8_t* p=data+3*(iy*width+ix);
    for(int c=0;c<3;c++,p++){
      float lo=p[0]+a*(p[3]-p[0]);
      float hi=p[3*width]+a*(p[3*width+3]-p[3*width]);
      out[c]=(uint8_t)(lo+b*(hi-lo)+.5f);
    }
  }
};
constexpr int N=272;
constexpr int M=208;
constexpr float CELL=10.f;
static int column(float x){return std::clamp((int)floorf(x/CELL)+N/2,0,N-1);}
static int row(float z){return std::clamp((int)floorf(z/CELL)+M/2,0,M-1);}
struct Scene {
  std::vector<Texture> images;
  std::vector<Face> faces;
  std::vector<int> grid[M*N];
  std::vector<int> stamps;
};
struct Patch {
  Point base, along, down, normal;
  float du,dv, reach;
  int32_t x, y, w, h;
};
}
extern "C" {
Scene* make_scene(){return new Scene();}
void free_scene(Scene* s){delete s;}
void add_tile(Scene* s,const Vertex* v,const uint32_t* index,int n,
              const uint8_t* image,int w,int h,float bias){
  int tid=s->images.size();
  s->images.push_back({image,w,h,bias});
  for(int i=0;i<n;i++,index+=3){
    const auto &a=v[index[0]],&b=v[index[1]],&c=v[index[2]];
    Point normal=(b.p-a.p).cross(c.p-a.p);
    float length=sqrtf(normal.dot(normal));
    if(length<1e-6f)continue;
    normal=normal*(1.f/length);
    float x0=std::min({a.p.x,b.p.x,c.p.x}),x1=std::max({a.p.x,b.p.x,c.p.x});
    float z0=std::min({a.p.z,b.p.z,c.p.z}),z1=std::max({a.p.z,b.p.z,c.p.z});
    int id=s->faces.size();
    s->faces.push_back({a,b,c,tid,normal,std::min({a.p.y,b.p.y,c.p.y}),std::max({a.p.y,b.p.y,c.p.y})});
    for(int j=row(z0);j<=row(z1);j++)for(int k=column(x0);k<=column(x1);k++)
      s->grid[j*N+k].push_back(id);
  }
}

// The GPU texture coordinates in the I3S service start in the upper left.
// The sign of the plane normal is unimportant for double-sided mesh facets.
void project_scene(Scene* s,const Patch* patches,int count,int width,
                   uint8_t* output,float* score){
  s->stamps.assign(s->faces.size(),-1);
  for(int idx=0;idx<count;idx++){
    const auto &p=patches[idx];
    const Point side=p.base + p.along*(p.w*p.du);
    const Point foot=p.base + p.down*(p.h*p.dv);
    const Point end=side + p.down*(p.h*p.dv);
    const float low=std::min(p.base.y,end.y)-1,high=std::max(p.base.y,end.y)+1;
    const int xa=column(std::min({p.base.x,side.x,foot.x,end.x})-p.reach);
    const int xb=column(std::max({p.base.x,side.x,foot.x,end.x})+p.reach);
    const int za=row(std::min({p.base.z,side.z,foot.z,end.z})-p.reach);
    const int zb=row(std::max({p.base.z,side.z,foot.z,end.z})+p.reach);
    auto toLocal=[&](Point pt) -> Point {
      Point d=pt-p.base;
      return {d.dot(p.along)/p.du, d.dot(p.down)/p.dv, d.dot(p.normal)};
    };
    for(int j=za;j<=zb;j++)for(int k=xa;k<=xb;k++)for(int id:s->grid[j*N+k]){
      if(s->stamps[id]==idx)continue;
      s->stamps[id]=idx;
      const Face &f=s->faces[id];
      if(f.minY>high||f.maxY<low)continue;
      float angle=fabsf(f.normal.dot(p.normal));
      if(angle<.32f)continue;
      const Point a=toLocal(f.a.p),b=toLocal(f.b.p),c=toLocal(f.c.p);
      if(std::min({a.z,b.z,c.z})>p.reach||std::max({a.z,b.z,c.z})<-p.reach)continue;
      const int x0=std::max(0,(int)ceilf(std::min({a.x,b.x,c.x})));
      const int x1=std::min(p.w-1,(int)floorf(std::max({a.x,b.x,c.x})));
      const int y0=std::max(0,(int)ceilf(std::min({a.y,b.y,c.y})));
      const int y1=std::min(p.h-1,(int)floorf(std::max({a.y,b.y,c.y})));
      if(x0>x1||y0>y1)continue;
      const Point ab=b-a,ac=c-a;
      float det=ab.x*ac.y-ab.y*ac.x;
      if(fabsf(det)<1.e-7f)continue;
      const Texture &tex=s->images[f.image];
      float bias=1.35f*(1-angle)+tex.bias;
      for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
        float u=((x-a.x)*ac.y-(y-a.y)*ac.x)/det;
        float v=((y-a.y)*ab.x-(x-a.x)*ab.y)/det;
        if(u<-.00001f||v<-.00001f||u+v>1.00001f)continue;
        float dz=fabsf(a.z+u*ab.z+v*ac.z);
        if(dz>p.reach)continue;
        int at=(y+p.y)*width+(x+p.x);
        if(score[at]<=dz+bias)continue;
        score[at]=dz+bias;
        tex.sample(f.a.u+u*(f.b.u-f.a.u)+v*(f.c.u-f.a.u),
                   f.a.v+u*(f.b.v-f.a.v)+v*(f.c.v-f.a.v),output+3*at);
      }
    }
  }
}

// Fill tiny unobserved parts from the nearest sampled pixels of the same
// surface. Leave a completely unobserved wall marked as such for the caller.
void close_gaps(const Patch* patches,int count,int width,uint8_t* output,float* score){
  std::vector<int> queue;
  for(int k=0;k<count;k++){
    const auto &p=patches[k];queue.clear();
    for(int y=0;y<p.h;y++)for(int x=0;x<p.w;x++){
      int i=(p.y+y)*width+p.x+x;
      if(score[i]<99.f)queue.push_back(y*p.w+x);
    }
    if((int)queue.size()==p.h*p.w)continue;
    for(size_t q=0;q<queue.size();q++){
      int m=queue[q],x=m%p.w,y=m/p.w,i=(p.y+y)*width+p.x+x;
      auto copy=[&](int n,int target){
        if(score[target]<100.f || score[i]>=99.4f)return;
        for(int j=0;j<3;j++)output[3*target+j]=output[3*i+j];
        score[target]=score[i]<99.f ? 99.f : score[i]+.125f;
        queue.push_back(n);
      };
      if(x)copy(m-1,i-1);
      if(y)copy(m-p.w,i-width);
      if(x<p.w-1)copy(m+1,i+1);
      if(y<p.h-1)copy(m+p.w,i+width);
    }
  }
}
}

extern "C" void overhead(Scene* s, float x0, float z0, float step, int width, int height,
                         uint8_t* color, float* elev, uint8_t* coverage){
  int xa=column(x0),xb=column(x0+width*step),za=row(z0),zb=row(z0+height*step);
  s->stamps.assign(s->faces.size(),-1);
  for(int j=za;j<=zb;j++)for(int k=xa;k<=xb;k++)for(int id:s->grid[j*N+k]){
    if(s->stamps[id]==0)continue;
    s->stamps[id]=0;
    const auto &f=s->faces[id];
    const Texture& tex=s->images[f.image];
    const uint8_t level=(uint8_t)(100-10*tex.bias);
    auto grid=[&](Point t)->Point{return {(t.x-x0)/step-.5f,t.y,(t.z-z0)/step-.5f};};
    const Point a=grid(f.a.p),b=grid(f.b.p),c=grid(f.c.p);
    int left=std::max(0,(int)ceilf(std::min({a.x,b.x,c.x})));
    int right=std::min(width-1,(int)floorf(std::max({a.x,b.x,c.x})));
    int top=std::max(0,(int)ceilf(std::min({a.z,b.z,c.z})));
    int bottom=std::min(height-1,(int)floorf(std::max({a.z,b.z,c.z})));
    if(left>right || top>bottom)continue;
    const Point ab=b-a,ac=c-a;
    const float det=ab.x*ac.z-ab.z*ac.x;
    if(fabsf(det)<1e-7f)continue;
    for(int z=top;z<=bottom;z++)for(int x=left;x<=right;x++){
      float u=((x-a.x)*ac.z-(z-a.z)*ac.x)/det;
      float v=((z-a.z)*ab.x-(x-a.x)*ab.z)/det;
      if(u<-.00001f||v<-.00001f||u+v>1.00001f)continue;
      float y=a.y+u*ab.y+v*ac.y;
      int at=z*width+x;
      if(coverage[at]>level||(coverage[at]==level&&elev[at]>=y))continue;
      coverage[at]=level;
      elev[at]=y;
      tex.sample(f.a.u+u*(f.b.u-f.a.u)+v*(f.c.u-f.a.u),
                 f.a.v+u*(f.b.v-f.a.v)+v*(f.c.v-f.a.v),color+3*at);
    }
  }
}
