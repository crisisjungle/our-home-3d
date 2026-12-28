// Static short-range visibility baked on the actual catwalks and ground.
// Executed offline. The runtime still uses its own sky, exposure, craft
// shadow, fog, time of day and reflections.
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <stdexcept>
#include <string>
#include <thread>
#include <vector>
#include <fstream>
using std::min;
using std::max;
struct P {
  float x,y,z;
  float at(int i) const {return i==0?x:i==1?y:z;}
  P operator+(P b) const {return {x+b.x,y+b.y,z+b.z};}
  P operator-(P b) const {return {x-b.x,y-b.y,z-b.z};}
  P operator*(float k) const {return {x*k,y*k,z*k};}
  float dot(P b) const {return x*b.x+y*b.y+z*b.z;}
  P cross(P b) const {return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
  P unit() const {return *this*(1.f/std::sqrt(max(1.e-29f,dot(*this))));}
};
struct Face {P a,b,c;float tag;};
struct Ray {
  P o,d,inv;
  Ray(P p,P r):o(p),d(r),inv{1.f/(r.x+1.e-24f),1.f/(r.y+1.e-24f),1.f/(r.z+1.e-24f)}{}
};
struct Node {
  P low{1e9,1e9,1e9},high{-1e9,-1e9,-1e9};
  int first=0,last=0,right=0;
  void include(P p){
    low={min(low.x,p.x),min(low.y,p.y),min(low.z,p.z)};
    high={max(high.x,p.x),max(high.y,p.y),max(high.z,p.z)};
  }
  bool overlap(const Ray& r,float t) const {
    P a=low-r.o,b=high-r.o;
    float u=a.x*r.inv.x,U=b.x*r.inv.x,v=a.y*r.inv.y,V=b.y*r.inv.y,w=a.z*r.inv.z,W=b.z*r.inv.z;
    return max(max(0.f,min(u,U)),max(min(v,V),min(w,W)))<=
           min(min(t,max(u,U)),min(max(v,V),max(w,W)))+.00004f;
  }
};
struct Hit {float t;int id;};
struct Surface {
  std::vector<Face> faces;
  std::vector<Node> nodes;
  int divide(int a,int b){
    Node node;int me=(int)nodes.size();
    for(int i=a;i<b;i++){
      auto& f=faces[i];
      node.include(f.a);node.include(f.b);node.include(f.c);
    }
    nodes.push_back(node);
    if(b-a<=6){
      nodes[me].first=a;nodes[me].last=b;
    }else{
      P gap=node.high-node.low;
      int dim=gap.x>gap.y?(gap.x>gap.z?0:2):(gap.y>gap.z?1:2);
      int m=(a+b)/2;
      std::nth_element(faces.begin()+a,faces.begin()+m,faces.begin()+b,
        [dim](const Face& f,const Face& g){
          return (f.a+f.b+f.c).at(dim)<(g.a+g.b+g.c).at(dim);
        });
      divide(a,m);
      int right=divide(m,b);
      nodes[me].right=right;
    }
    return me;
  }
  explicit Surface(const char* path){
    std::ifstream input(path,std::ios::binary|std::ios::ate);
    if(!input||input.tellg()<100)throw std::runtime_error("Missing exported geometry");
    faces.resize(size_t(input.tellg())/sizeof(Face));input.seekg(0);
    input.read((char*)faces.data(),faces.size()*sizeof(Face));
    divide(0,(int)faces.size());
    for(auto& f:faces){f.b=f.b-f.a;f.c=f.c-f.a;}
  }
  // filter 1 locates the top walk or bench. -1 finds the terrain, 0
  // intersects all occluders including posts and stone fill.
  Hit cast(const Ray& r,float far,int filter=0)const{
    Hit hit{far,-1};
    int stack[48]={0},count=1;
    while(count){
      int i=stack[--count];
      auto& n=nodes[i];
      if(!n.overlap(r,hit.t))continue;
      if(n.right){stack[count++]=n.right;stack[count++]=i+1;continue;}
      for(int j=n.first;j<n.last;j++){
        auto& f=faces[j];
        if((filter>0&&(f.tag<.5f||f.tag>3.5f))||(filter<0&&f.tag!=-1.f))continue;
        P t=r.o-f.a,q=r.d.cross(f.c);
        float det=f.b.dot(q);
        if(std::abs(det)<1.e-11f)continue;
        float u=t.dot(q)/det;
        if(u<-.00001f||u>1.00001f)continue;
        P k=t.cross(f.b);
        float v=r.d.dot(k)/det;
        if(v<-.00001f||u+v>1.00001f)continue;
        float d=f.c.dot(k)/det;
        if(d>.0007f&&d<hit.t)hit={d,j};
      }
    }
    return hit;
  }
};
using Pixel=std::array<unsigned char,4>;
static unsigned char byte(float x){return (unsigned char)std::round(std::clamp(x,0.f,255.f));}
struct Sampler {
  unsigned int state;
  float random(){
    state^=state<<13;state^=state>>17;state^=state<<5;
    return (state>>8)*(1.f/16777216.f);
  }
};
P sun[2];
void bake(const Surface& scene,int layer,int w,int h,float east,float north,float per,const char* path){
  const bool soil=layer<0;
  std::vector<Pixel> result(w*h);
  std::atomic<int> rows(0);
  auto worker=[&]{
    for(;;){
      int j=rows.fetch_add(1);if(j>=h)break;
      for(int i=0;i<w;i++){
        Sampler seed{unsigned((j*w+i+1)*123769u)};
        P p={-east-(i+.5f)/per,31.f,north+(j+.5f)/per};
        Hit start=scene.cast(Ray(p,{0,-1,0}),31,layer);
        if(start.id<0)continue;
        auto& receiver=scene.faces[start.id];
        p.y-=start.t;
        P normal=receiver.b.cross(receiver.c).unit();
        if(normal.y<0)normal=normal*(-1);
        if(normal.y<.08f)continue;
        P axis=std::abs(normal.z)<.8f?P{0,0,1}:P{1,0,0};
        P tangent=axis.cross(normal).unit(),across=tangent.cross(normal);
        auto& px=result[j*w+i];
        for(int l=0;l<2;l++){
          float visible=0;
          int count=soil?20:14;
          for(int k=0;k<count;k++){
            float a=6.2831853f*seed.random(),rho=(soil?.049f:.021f)*std::sqrt(seed.random());
            P d=(sun[l]+P{std::cos(a)*rho,std::sin(a)*rho,rho*(2*seed.random()-1)}).unit();
            P s=p+normal*.004f+(tangent*(seed.random()-.5f)+across*(seed.random()-.5f))*(.91f/per);
            Hit obs=scene.cast(Ray(s,d),24);
            if(obs.id<0||obs.id==start.id||scene.faces[obs.id].tag<0)visible+=1;
            else if(scene.faces[obs.id].tag==3.f)visible+=.36f*std::abs(d.y);
          }
          px[l]=byte(255*(1-visible/count));
        }
        float shade=0;
        const int count=48;
        float spin=seed.random()*6.2831853f;
        for(int k=0;k<count;k++){
          float t=(k+.5f)/count,a=spin+2.399963f*k;
          P d=(tangent*std::cos(a)+across*std::sin(a))*std::sqrt(t)+normal*std::sqrt(1-t);
          auto hit=scene.cast(Ray(p+normal*.004f,d),soil?3.75f:2.03f);
          if(hit.id<0||hit.id==start.id)continue;
          float tmax=soil?2.3f:.85f;
          float f=1.f/(1.f+std::pow(hit.t/tmax,2.f));
          if(scene.faces[hit.id].tag==3.f)f*=.81f;
          if(soil&&scene.faces[hit.id].tag<0)f*=.25f;
          shade+=f;
        }
        px[2]=byte(255.f*shade/count);
        px[3]=byte((p.y-15.f)*25.f);
      }
    }
  };
  std::array<std::thread,6> group;
  for(auto& t:group)t=std::thread(worker);
  for(auto& t:group)t.join();
  std::ofstream file(path,std::ios::binary);
  if(!file)throw std::runtime_error("Could not save light field");
  file.write((char*)result.data(),result.size()*sizeof(Pixel));
}
// Above a re-entrant face a plan map would give several unrelated surfaces
// the same occlusion. Sample directly along the arc of the overhang.
void wallVisibility(const Surface& scene,const std::string& base){
  struct Vertex{P p,n;};
  std::ifstream input(base+".bin",std::ios::binary|std::ios::ate);
  if(!input||input.tellg()<1||size_t(input.tellg())%sizeof(Vertex))
    throw std::runtime_error("Missing alcove vertices");
  int count=int(size_t(input.tellg())/sizeof(Vertex));
  std::vector<Vertex> verts(count);input.seekg(0);
  input.read((char*)verts.data(),count*sizeof(Vertex));
  std::vector<Pixel> lighting(count);
  std::atomic<int> at(0);
  auto worker=[&](){
    for(int i;(i=at.fetch_add(1))<count;){
      auto [p,n]=verts[i];
      p=p+n*.018f;
      P axis=std::abs(n.z)<.8f?P{0,0,1}:P{1,0,0};
      P tx=axis.cross(n).unit(),ty=n.cross(tx);
      Sampler seed{unsigned((i+1)*94633u)};
      for(int l=0;l<2;l++){
        float shadow=0;
        for(int j=0;j<16;j++){
          P d=(sun[l]+P{seed.random()-.5f,seed.random()-.5f,seed.random()-.5f}*.075f).unit();
          Hit hit=scene.cast(Ray(p,d),13.f);
          if(hit.id>=0)shadow+=scene.faces[hit.id].tag==3.f?.74f:1.f;
        }
        lighting[i][l]=byte(255*shadow/16);
      }
      float spin=seed.random()*6.2831853f,occ=0;
      for(int j=0;j<48;j++){
        float t=(j+.5f)/48,a=spin+2.399963f*j;
        P d=(tx*std::cos(a)+ty*std::sin(a))*std::sqrt(t)+n*std::sqrt(1-t);
        Hit hit=scene.cast(Ray(p,d),4.f);
        if(hit.id<0)continue;
        float f=1.f/(1.f+hit.t*hit.t*.63f);
        if(scene.faces[hit.id].tag==3.f)f*=.81f;
        occ+=f;
      }
      lighting[i][2]=byte(255*occ/48);
    }
  };
  std::array<std::thread,6> group;
  for(auto& t:group)t=std::thread(worker);
  for(auto& t:group)t.join();
  std::ofstream file(base+".rgba",std::ios::binary);
  if(!file)throw std::runtime_error("Could not save alcove light");
  file.write((char*)lighting.data(),lighting.size()*sizeof(Pixel));
}
int main(int argc,char** argv){
  if(argc!=7)return 2;
  for(int i=0;i<2;i++)sun[i]=P{std::stof(argv[1+i*3]),std::stof(argv[2+i*3]),std::stof(argv[3+i*3])}.unit();
  Surface scene("work/town/decks.bin");
  wallVisibility(scene,"work/town/alcove");
  wallVisibility(scene,"work/town/scatter");
  bake(scene,1,1536,1024,-12,-36,32,"work/town/deck.rgba");
  bake(scene,-1,192,144,-18,-46,3,"work/town/soil.rgba");
}
