#pragma once
// Shared CPU ray acceleration for the interior lighting studies
// and the Malá Strana arcades. Triangle and vertex coordinates in metres.
#include <algorithm>
#include <atomic>
#include <cstdint>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>
using namespace std;

struct V {
    float x,y,z;
    float operator[](int i) const {return i==0?x:i==1?y:z;}
    V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b) const {return {x-b.x,y-b.y,z-b.z};}
    V operator*(float s) const {return {x*s,y*s,z*s};}
    float dot(V b) const {return x*b.x+y*b.y+z*b.z;}
    V cross(V b) const {return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    V norm() const {return *this*(1.f/sqrtf(max(1.e-12f,dot(*this))));}
};
struct Box {
    V lo={1e6,1e6,1e6},hi={-1e6,-1e6,-1e6};
    void add(V p){
        lo.x=min(lo.x,p.x);lo.y=min(lo.y,p.y);lo.z=min(lo.z,p.z);
        hi.x=max(hi.x,p.x);hi.y=max(hi.y,p.y);hi.z=max(hi.z,p.z);
    }
    bool hit(V p,V inv,float best) const{
        float l=.003f,h=best;
        for(int i=0;i<3;i++){
            const float a=(lo[i]-p[i])*inv[i],b=(hi[i]-p[i])*inv[i];
            l=max(l,min(a,b));h=min(h,max(a,b));
        }
        return h>=l;
    }
};
struct Vertex {V point,normal;bool glass;};
struct Tri {V a,u,v;bool glass;};
struct Node {Box bounds;int link=0,begin=0,count=0,split=0;};
vector<Tri> triangles;
vector<Node> hierarchy;
vector<Vertex> vertices;
vector<uint8_t> light;
int build(int a,int b) {
    const int idx=(int)hierarchy.size();
    hierarchy.emplace_back();
    Box centroid;
    for(int i=a;i<b;i++){
        const Tri &t=triangles[i];
        centroid.add(t.a+(t.u+t.v)*(1.f/3.f));
        hierarchy[idx].bounds.add(t.a);
        hierarchy[idx].bounds.add(t.a+t.u);
        hierarchy[idx].bounds.add(t.a+t.v);
    }
    if(b-a<=7){
        hierarchy[idx].begin=a;
        hierarchy[idx].count=b-a;
    }else{
        const V width=centroid.hi-centroid.lo;
        int k=width.x>width.y?0:1;
        if(width.z>width[k])k=2;
        const int mid=(a+b)/2;
        nth_element(triangles.begin()+a,triangles.begin()+mid,triangles.begin()+b,
          [k](const Tri &p,const Tri &q){
              return p.a[k]*3+p.u[k]+p.v[k]<q.a[k]*3+q.u[k]+q.v[k];
          });
        hierarchy[idx].split=k;
        build(a,mid);
        int far=build(mid,b);
        hierarchy[idx].link=far;
    }
    return idx;
}
float ray(V p,V d,bool &window,float limit){
    const V inv={1.f/(d.x+1.e-14f),1.f/(d.y+1.e-14f),1.f/(d.z+1.e-14f)};
    int stack[64],top=0;
    stack[top++]=0;
    float best=limit;
    while(top){
        const int i=stack[--top];
        const auto &node=hierarchy[i];
        if(!node.bounds.hit(p,inv,best))continue;
        if(node.count){
            for(int k=node.begin;k<node.begin+node.count;k++){
                const Tri &t=triangles[k];
                const V h=d.cross(t.v);
                const float det=t.u.dot(h);
                if(fabsf(det)<1.e-10f)continue;
                const V o=p-t.a;
                const float u=o.dot(h)/det;
                if(u<0||u>1)continue;
                const V j=o.cross(t.u);
                const float v=d.dot(j)/det;
                if(v<0||u+v>1)continue;
                const float dist=t.v.dot(j)/det;
                if(dist<.004f||dist>=best)continue;
                best=dist;
                window=t.glass;
            }
        }else if(d[node.split]>=0){
            stack[top++]=node.link;stack[top++]=i+1;
        }else{
            stack[top++]=i+1;stack[top++]=node.link;
        }
    }
    return best;
}
void readData(FILE* f,void* p,size_t n){
    if(fread(p,1,n,f)!=n){fprintf(stderr,"Incomplete scene data\n");exit(2);}
}
