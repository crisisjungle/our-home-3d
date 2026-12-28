// Multiple-flow-direction routing on the local DEM. All neighbours have
// positive descent before routing, so the graph is acyclic. No inferred
// drainage is carried over a saddle or across a flat lake.
#include <algorithm>
#include <cmath>
#include <numeric>
#include <vector>

extern "C" void route(int h,int w,const float* z,float* area){
    std::vector<int> order(h*w);
    std::iota(order.begin(),order.end(),0);
    std::sort(order.begin(),order.end(),[z](int a,int b){
        return z[a]==z[b] ? a<b : z[a]>z[b];
    });
    int dir[8]={1,-1,w,-w,w+1,w-1,-w+1,-w-1};
    for(int i:order){
        if(i<w||i>=(h-1)*w||i%w==0||i%w==w-1||z[i]<1) continue;
        float f[8],sum=0;
        for(int j=0;j<8;j++){
            float d=std::max(0.f,z[i]-z[i+dir[j]])*(j<4 ? 1.f : .7071068f);
            float d2=d*d;
            f[j]=d2*d2*d2*(j<4 ? 1.f : .812f);
            sum+=f[j];
        }
        if(sum<1e-15f) continue;
        float a=area[i]/sum;
        for(int j=0;j<8;j++) area[i+dir[j]]+=a*f[j];
    }
}

