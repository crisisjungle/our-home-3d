// Depth pass for a gridded elevation patch. Coordinates are east, north, up.
// The diagonal joins the NE and SW vertices in each fault-free cell, exactly
// as in Ground._at. The film cameras are arbitrary finite pinhole cameras.
#include <algorithm>
#include <cmath>
#include <vector>

namespace {
struct V { float u,v,d; };
void triangle(V a,V b,V c,int w,int h,float* z){
    if(std::min({a.d,b.d,c.d})<.05f)return;
    float x=b.u-a.u,y=b.v-a.v,r=c.u-a.u,s=c.v-a.v;
    float det=x*s-y*r;
    if(std::abs(det)<1.e-9f)return;
    int l=std::max(0,int(std::ceil(std::min({a.u,b.u,c.u})-.5f)));
    int t=std::max(0,int(std::ceil(std::min({a.v,b.v,c.v})-.5f)));
    int right=std::min(w-1,int(std::floor(std::max({a.u,b.u,c.u})-.5f)));
    int bottom=std::min(h-1,int(std::floor(std::max({a.v,b.v,c.v})-.5f)));
    r/=det;s/=det;x/=det;y/=det;
    for(int i=t;i<=bottom;i++){
        float dv=i+.5f-a.v;
        for(int j=l;j<=right;j++){
            float du=j+.5f-a.u,m=du*s-dv*r,n=dv*x-du*y;
            if(m>=-.00001f&&n>=-.00001f&&m+n<=1.00001f){
                float d=1.f/((1.f-m-n)/a.d+m/b.d+n/c.d);
                float& dest=z[i*w+j];dest=std::min(dest,d);
            }
        }
    }
}
}
extern "C" void depthbuffer(int rows,int cols,const float* grid,const float* m,int w,int h,float* z) {
    std::vector<V> q(cols*rows);
    for(int i=0;i<rows*cols;i++){
        const float* p=grid+3*i;
        auto dot=[&](int j){return p[0]*m[j]+p[1]*m[j+1]+p[2]*m[j+2]+m[j+3];};
        float d=dot(8);
        q[i]=d>.05f?V{dot(0)/d,dot(4)/d,d}:V{0,0,d};
    }
    for(int i=0;i<rows-1;i++)for(int j=0;j<cols-1;j++){
        int a=i*cols+j;
        triangle(q[a],q[a+1],q[a+cols],w,h,z);
        triangle(q[a+cols],q[a+1],q[a+1+cols],w,h,z);
    }
}

// Non-gridded triangles, including cliffs with returns and undercuts.
// Use the same half-pixel convention as the terrain and splat objective.
extern "C" void triangles(int count,const float* xyz,const float* m,int w,int h,float* z) {
    for(int i=0;i<count;i++){
        V v[3];
        for(int j=0;j<3;j++){
            const float* p=xyz+9*i+3*j;
            auto dot=[&](int a){return p[0]*m[a]+p[1]*m[a+1]+p[2]*m[a+2]+m[a+3];};
            float d=dot(8);
            v[j]=d>.05f?V{dot(0)/d,dot(4)/d,d}:V{0,0,d};
        }
        triangle(v[0],v[1],v[2],w,h,z);
    }
}
