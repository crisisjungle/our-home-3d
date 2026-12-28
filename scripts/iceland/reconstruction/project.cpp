// Small CPU implementation of anisotropic 3-D splatting for a single registered
// site. Input rows are [centre, RGB, opacity, three scaled covariance axes].
// The same kernel renders held-out views and differentiates the RGB residual.
// No CUDA, neural network, server, or external splat viewer is required.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

namespace {
constexpr int tile=16;
constexpr float eps=1.e-6f;
struct Proj {
    float x,y,z,aa,ab,bb,opacity,color[3],u[3],v[3],J[6];
    int l,t,r,b;
};
struct Deriv {
    float x,y,a,b,c,opacity,color[3];
};
struct Entry {
    int id;
    Deriv g;
};
float dot3(const float* a,const float* b) {
    return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
}
bool project(Proj& p,const float* s,const float* m,int w,int h,float lowpass,float maxRadius) {
    p.z=dot3(m+8,s)+m[11];
    if (p.z<.12f||s[6]<.001f) return false;
    p.x=(dot3(m,s)+m[3])/p.z-.5f;
    p.y=(dot3(m+4,s)+m[7])/p.z-.5f;
    if(p.x<-maxRadius||p.y<-maxRadius||p.x>w+maxRadius||p.y>h+maxRadius) return false;
    for(int k=0;k<3;k++){
        p.J[k]=(m[k]-(p.x+.5f)*m[k+8])/p.z;
        p.J[k+3]=(m[k+4]-(p.y+.5f)*m[k+8])/p.z;
        p.color[k]=s[k+3];
    }
    // Elliptical footprint C = J R diag(scale^2) R^T J^T.
    for(int k=0;k<3;k++) {
        p.u[k]=dot3(p.J,s+7+3*k);
        p.v[k]=dot3(p.J+3,s+7+3*k);
    }
    float a=dot3(p.u,p.u)+lowpass,b=dot3(p.u,p.v),c=dot3(p.v,p.v)+lowpass;
    float det=a*c-b*b;
    if(det<eps) return false;
    p.aa=c/det;p.ab=-b/det;p.bb=a/det;
    p.opacity=s[6];
    float rx=std::min(maxRadius,3.f*std::sqrt(a)),ry=std::min(maxRadius,3.f*std::sqrt(c));
    p.l=std::max(0,int(std::ceil(p.x-rx)));p.t=std::max(0,int(std::ceil(p.y-ry)));
    p.r=std::min(w,int(std::floor(p.x+rx))+1);p.b=std::min(h,int(std::floor(p.y+ry))+1);
    return p.r>p.l&&p.b>p.t;
}
}
extern "C" void splat(int n,int w,int h,const float* s,const float* m,const float* background,
    const float* reference,float* output,float* gradient,float lowpass,float maxRadius,int threads){
    int nx=(w+tile-1)/tile,ny=(h+tile-1)/tile;
    std::vector<Proj> projected(n);
    std::vector<int> ids;
    ids.reserve(n);
    std::vector<std::vector<Entry>> bins(nx*ny);
    for(int i=0;i<n;i++)if(project(projected[i],s+16*i,m,w,h,lowpass,maxRadius))ids.push_back(i);
    std::sort(ids.begin(),ids.end(),[&](int a,int b){return projected[a].z<projected[b].z;});
    for(int i:ids){
        auto& p=projected[i];
        for(int q=p.t/tile;q<=(p.b-1)/tile;q++)
        for(int j=p.l/tile;j<=(p.r-1)/tile;j++)bins[q*nx+j].push_back({i,{}});
    }
    bool train=gradient&&reference;
    #pragma omp parallel for num_threads(threads) schedule(dynamic,8)
    for(int k=0;k<nx*ny;k++){
        int x0=(k%nx)*tile,y0=(k/nx)*tile;
        int x1=std::min(x0+tile,w),y1=std::min(y0+tile,h);
        auto& list=bins[k];
        float suffix[tile*tile][3],T[tile*tile];
        for(int y=y0;y<y1;y++)
        for(int x=x0;x<x1;x++){
            auto px=output+4*(y*w+x);int v=(y-y0)*tile+x-x0;
            px[0]=px[1]=px[2]=px[3]=0.f;
            T[v]=1.f;
        }
        for(int pass=0;pass<=int(train);pass++){
            for(auto& entry:list) {
                auto& p=projected[entry.id];auto& g=entry.g;
                int top=std::max(y0,p.t),bottom=std::min(y1,p.b);
                int left=std::max(x0,p.l),right=std::min(x1,p.r);
                for(int y=top;y<bottom;y++)for(int x=left;x<right;x++){
                    int idx=y*w+x,v=(y-y0)*tile+x-x0;
                    if(T[v]<.0001f)continue;
                    float dx=x-p.x,dy=y-p.y;
                    float ax=p.aa*dx+p.ab*dy,ay=p.ab*dx+p.bb*dy;
                    float q=dx*ax+dy*ay;
                    if(q>9.f)continue;
                    float G=std::exp(-.5f*q),alpha=p.opacity*G;
                    if(alpha<.001f)continue;
                    float weight=T[v]*alpha;
                    float* px=output+idx*4;
                    if(!pass){
                        for(int c=0;c<3;c++)px[c]+=weight*p.color[c];
                    }else{
                        const float* ref=reference+idx*4;
                        float d=0;
                        for(int c=0;c<3;c++){
                            float err=(px[c]-ref[c])*ref[3];
                            // suffix is the total unconsumed colour times the
                            // transmittance. Removing the current contribution
                            // gives an exact front-to-back alpha derivative.
                            suffix[v][c]-=weight*p.color[c];
                            d+=err*(T[v]*p.color[c]-suffix[v][c]/(1-alpha));
                            g.color[c]+=weight*err;
                        }
                        g.opacity+=d*G;
                        float e=d*alpha;
                        g.x+=e*ax;g.y+=e*ay;
                        g.a+=.5f*e*ax*ax;g.b+=e*ax*ay;g.c+=.5f*e*ay*ay;
                    }
                    T[v]*=1-alpha;
                }
            }
            if(pass==0)for(int y=y0;y<y1;y++)for(int x=x0;x<x1;x++){
                int i=y*w+x,v=(y-y0)*tile+x-x0;float* px=output+4*i;
                for(int c=0;c<3;c++){
                    px[c]+=T[v]*(background?background[3*i+c]:0.f);
                    suffix[v][c]=px[c];
                }
                px[3]=1.f-T[v];T[v]=1.f;
            }
        }
    }
    if(!train)return;
    std::fill(gradient,gradient+16*n,0.f);
    for(auto& list:bins)for(auto& entry:list){
        auto& p=projected[entry.id];auto& g=entry.g;
        auto* grad=gradient+16*entry.id;
        auto* row=s+16*entry.id;
        grad[6]+=g.opacity;
        float gx=g.x,gy=g.y,gz=0;
        for(int k=0;k<3;k++){
            grad[3+k]+=g.color[k];
            auto axis=row+7+k*3;
            float a=2*g.a*p.u[k]+g.b*p.v[k],b=g.b*p.u[k]+2*g.c*p.v[k];
            for(int j=0;j<3;j++)grad[7+k*3+j]+=a*p.J[j]+b*p.J[3+j];
            float depth=dot3(m+8,axis)/p.z;
            gx-=a*depth;gy-=b*depth;
            gz-=(a*p.u[k]+b*p.v[k])/p.z;
        }
        for(int k=0;k<3;k++)grad[k]+=gx*p.J[k]+gy*p.J[k+3]+gz*m[8+k];
    }
}

