// Diffuse daylight through the mouths of the real vaulted walks. The
// camera and sun do not enter this calculation. A separate floor field
// is needed because surveyed pavement triangles can be five metres wide.
#include "visibility.h"
#include <string>

constexpr float pi=3.14159265f;
static vector<V> sky;

float visible(V p, V n, bool floor){
    float result=0,weight=0;
    for(auto d:sky){
        float cos=1.f;
        V bias={0,.016f,0};
        if(!floor){
            float a=d.dot(n);
            // Masonry is double-sided and some of the flat backings
            // have no thickness. Always sample above the local surface.
            bias=n*(a<0?-.013f:.013f);
            cos=.41f+.59f*fabsf(a);
        }
        bool glass=false;
        const float hit=ray(p+bias,d,glass,15.8f);
        // A hit at the vault crown is still an obstruction, even if
        // there is no stone within a metre of the sampling position.
        float access=.12f*(1.f-expf(-2.08f*hit))+.257f*(1.f-expf(-.131f*hit));
        access+=.623f*clamp((hit-9.f)/6.8f,0.f,1.f);
        float w=(.48f+.52f*d.y)*cos;
        result+=access*w;
        weight+=w;
    }
    return clamp((result/weight-.052f)*1.302f,0.f,1.f);
}
int main(int argc,char** argv){
    if(argc!=4)return 1;
    FILE* input=fopen(argv[1],"rb");
    if(!input)return 2;
    uint32_t header[5];readData(input,header,sizeof(header));
    const unsigned parts=header[0],cols=header[1],rows=header[2];
    // Arcade survey ignores high background geometry. A belfry survey
    // (word 4 = 1) uses all elevations and requires no pavement grid.
    const bool allHeights=header[4]==1;
    uint32_t count=0;
    for(unsigned i=0;i<parts;i++){
        uint32_t h[2];readData(input,h,sizeof(h));
        vector<V> xyz(h[0]),normals(h[0]);
        vector<uint32_t> ix(h[1]);
        readData(input,xyz.data(),xyz.size()*sizeof(V));
        readData(input,normals.data(),normals.size()*sizeof(V));
        readData(input,ix.data(),ix.size()*sizeof(uint32_t));
        for(unsigned j=0;j<xyz.size();j++)vertices.push_back({xyz[j],normals[j],false});
        for(unsigned j=0;j<ix.size();j+=3){
            auto a=xyz[ix[j]],b=xyz[ix[j+1]],c=xyz[ix[j+2]];
            if(!allHeights&&a.y>37&&b.y>37&&c.y>37)continue;
            triangles.push_back({a,b-a,c-a,false});
        }
        count+=h[0];
    }
    vector<V> probes(cols*rows);
    readData(input,probes.data(),probes.size()*sizeof(V));
    if(fgetc(input)!=EOF||count!=header[3]||triangles.empty())return 3;
    fclose(input);
    build(0,(int)triangles.size());
    const int samples=atoi(argv[3]);
    if(samples<8||samples>256)return 4;
    for(int i=0;i<samples;i++){
        const float az=i*2.39996323f,y=(i+.5f)/samples;
        const float r=sqrtf(1.f-y*y);
        sky.push_back({cosf(az)*r,y,sinf(az)*r});
    }
    light.resize(count+probes.size());
    atomic<unsigned> next{0};
    auto work=[&](){
        unsigned j;
        while((j=next.fetch_add(96))<light.size()){
            for(unsigned i=j;i<j+96&&i<light.size();i++){
                float u;
                if(i<count){
                    auto v=vertices[i];
                    u=(!allHeights&&v.point.y>36.f)?1.f:visible(v.point,v.normal,false);
                }else{
                    V v=probes[i-count];
                    u=(v.y<.45f)?1.f:visible(v,{0,1,0},true);
                }
                light[i]=uint8_t(roundf(255*u));
            }
        }
    };
    vector<thread> threads;
    for(unsigned i=0;i<min(6u,max(1u,thread::hardware_concurrency()/2));i++)threads.emplace_back(work);
    for(auto &t:threads)t.join();
    FILE* output=fopen(argv[2],"wb");if(!output)return 5;
    auto wrote=fwrite(light.data(),1,light.size(),output);
    if(wrote!=light.size())return 6;
    printf("Mala stations %u triangles %zu vertices %u probes %u rays per point %d\n",
        parts,triangles.size(),count,cols*rows,samples);
    return fclose(output);
}
