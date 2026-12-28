// CPU ambient occlusion for St Vitus. No renderer or external scene
// is needed. The only shipped output is one light intensity per vertex.
#include "visibility.h"

// Every sampled luminous patch corresponds to a glazed aperture of the
// surveyed plan. The lower windows are attenuated for their coloured glass.
struct Emitter { V p,n; float area; };
vector<Emitter> windows;
void apertures(){
#ifdef NICHOLAS
    // Local survey frame, x along the nave. The north windows
    // look into the courtyard of the adjoining Jesuit house.
    for(float x:{17.01f,25.51f,34.01f}){
        for(float s:{-1.f,1.f}){
            windows.push_back({{x,14.13f,s*13.42f},{0,0,-s},12.1f});
            windows.push_back({{x,s<0?5.72f:6.12f,s*13.44f},{0,0,-s},s<0?8.4f:10.88f});
        }
    }
    // The western side chambers are seen through the paired arches
    // beside the organ loft. Only their actual apertures admit daylight.
    windows.push_back({{2.21f,4.48f,-10.62f},{1,0,0},6.94f});
    for(float x:{4.61f,10.25f})windows.push_back({{x,4.47f,14.41f},{0,0,-1},5.76f});
    windows.push_back({{3.34f,14.24f,0},{1,0,0},21.f});
    windows.push_back({{62.19f,18.7f,0},{-1,0,0},4.f});
    for(float s:{1.f,-1.f})windows.push_back({{48.5f,15.31f,11.62f*s},{0,0,-s},7.6f});
    for(int i=0;i<8;i++){
        const float a=i*.785398163397f;
        windows.push_back({{48.5f+8.06f*cosf(a),34.42f,8.06f*sinf(a)},{-cosf(a),0,-sinf(a)},16.36f});
    }
#else
    auto pair=[](float a,float e){
        const float x=(a+e)*.5f;
        for(float s:{1.f,-1.f})for(int j:{0,1}){
            windows.push_back({{x+(j?.87f:-.87f),j?22.14f:25.94f,s*7.615f},{0,0,-s},(e-a)*2.62f});
        }
    };
    const float west[]={7.84f,15.1f,22.6f,30.f,37.47f,48.55f};
    const float east[]={62.65f,70.f,77.f,84.f,91.f,98.f};
    for(int i=0;i<5;i++){pair(west[i],west[i+1]);pair(east[i],east[i+1]);}
    for(float x:{11.4f,18.8f,26.2f})for(float s:{1.f,-1.f})
        windows.push_back({{x,6.3f,s*20.28f},{0,0,-s},12.f});
    for(float x:{74.f,80.5f,87.5f,94.5f})for(float s:{1.f,-1.f})
        windows.push_back({{x,6.3f,s*19.7f},{0,0,-s},15.f});
    windows.push_back({{6.2f,23.8f,0.f},{1,0,0},38.f});
    windows.push_back({{55.6f,21.2f,26.15f},{0,0,-1},51.f});
    windows.push_back({{55.6f,17.8f,-22.11f},{0,0,1},26.f});
    for(int i=-2;i<=2;i++){
        const float t=i*.629f;
        auto normal=V{-cosf(t),0,-sinf(t)};
        for(float h:{16.43f,22.84f})
          windows.push_back({V{98,h,0}-normal*7.48f,normal,h>18?18.f:6.f});
        windows.push_back({V{98,8,0}-normal*19.6f,normal,18.f});
    }
#endif
}
float exposure(V p,V n){
    float total=0.f;
    V q=p+n*.017f;
    for(const Emitter &w:windows){
        const V diff=w.p-q;
        const float dd=diff.dot(diff);
        if(dd>860.f || dd<.1f)continue;
        const float cosine=n.dot(diff);
        const float reverse=-w.n.dot(diff);
        if(cosine<.003f||reverse<=.01f)continue;
        const float portion=w.area*cosine*reverse/(dd*(dd+.36f*w.area));
        if(portion<.005f)continue;
        const float distance=sqrtf(dd);
        bool glass=false;
        const float limit=distance-.108f;
        const float t=ray(q,diff*(1.f/distance),glass,limit);
        if(glass||t>=limit)total+=portion;
    }
    return min(1.f,total*.315f);
}
vector<V> directions;
float sample(V p,V normal){
    const V w=fabsf(normal.y)>.91f?V{1,0,0}:V{0,1,0};
    const V axis=normal.cross(w).norm(),other=normal.cross(axis);
    const V origin=p+normal*.012f;
    float total=0;
    for(const V &s:directions){
        V d=normal*s.z+axis*s.x+other*s.y;
        bool glass=false;
        const float t=ray(origin,d,glass,8.f);
        const float access=.14f+.86f*(1.f-expf(-1.61f*t));
        total+=access*(glass?1.56f:1.f);
    }
    return total/directions.size();
}
void precompute(int n){
    for(int i=0;i<n;i++){
        const float a=i*2.39996323f;
        const float r=sqrtf((i+.5f)/n);
        directions.push_back({r*cosf(a),r*sinf(a),sqrtf(max(0.f,1.f-r*r))});
    }
    apertures();
    build(0,(int)triangles.size());
    light.resize(vertices.size()*2);
    atomic<int> next{0};
    auto worker=[&](){
        int k=0;
        while((k=next.fetch_add(128))<(int)vertices.size()){
            for(int i=k;i<min(k+128,(int)vertices.size());i++){
                const auto &v=vertices[i];
                if(v.glass||v.normal.dot(v.normal)<.5f){light[2*i]=128;light[2*i+1]=128;continue;}
                float ao=sample(v.point,v.normal);
                V n=v.normal;
                if(ao<.245f){
                    float inverse=.8f*sample(v.point,v.normal*(-1));
                    if(inverse>ao){ao=inverse;n=v.normal*(-1);}
                }
                const float irradiation=exposure(v.point,n);
                light[2*i+1]=uint8_t(clamp(255.f*sqrtf(irradiation),0.f,255.f));
                light[2*i]=uint8_t(clamp(128.f*(.06f+.94f*ao),12.f,241.f));
            }
        }
    };
    vector<thread> pool;
    for(unsigned i=0;i<min(8u,max(1u,thread::hardware_concurrency()-2));i++)pool.emplace_back(worker);
    for(auto &t:pool)t.join();
}
int main(int argc,char** argv){
    if(argc!=4)return 1;
    FILE* input=fopen(argv[1],"rb");
    if(!input)return 2;
    uint32_t hdr[2];readData(input,hdr,sizeof(hdr));
    for(uint32_t i=0;i<hdr[1];i++){
        uint32_t v[5];readData(input,v,sizeof(v));
        vector<V> xyz(v[0]),normals(v[0]);
        vector<uint32_t> indices(v[1]);
        readData(input,xyz.data(),sizeof(V)*xyz.size());
        readData(input,normals.data(),sizeof(V)*normals.size());
        readData(input,indices.data(),sizeof(uint32_t)*indices.size());
        for(size_t j=0;j<xyz.size();j++){
            V p=xyz[j],n=normals[j];
            if(v[3])n={0,1,0};
            if(v[4]&&n.y>0)n=n*(-1);
            vertices.push_back({p,n,bool(v[2])});
        }
        for(size_t j=0;j<indices.size();j+=3){
            const V a=xyz.at(indices[j]),u=xyz.at(indices[j+1])-a,w=xyz.at(indices[j+2])-a;
            if(u.cross(w).dot(u.cross(w))>1.e-12f)triangles.push_back({a,u,w,bool(v[2])});
        }
    }
    fclose(input);
    const int n=clamp(atoi(argv[3]),8,192);
    printf("Interior AO: %zu vertices, %zu triangles, %d rays per vertex\n",vertices.size(),triangles.size(),n);
    fflush(stdout);
    precompute(n);
    FILE* out=fopen(argv[2],"wb");
    if(!out)return 3;
    hdr[1]=uint32_t(light.size());
    fwrite(hdr,sizeof(hdr),1,out);
    fwrite(light.data(),1,light.size(),out);
    return fclose(out);
}
