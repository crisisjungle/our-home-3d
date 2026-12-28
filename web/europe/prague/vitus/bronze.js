// Central bronze door details. Stations in U31, 1550 by 2322 px. W2 was
// used only for checking the left leaf and the response of the bronze.
// Relief figures remain part of the captured surface, not sculpted bodies.
import {mix} from './mesh.js'
const material='bronzeDoors'
const uv=(u,v)=>[u/1550,v/2142]
const position=(u,v,d)=>{
  const y=73.336+(2128-v)*(5.12/918)
  const z=(u*.5-386.47+.234*(y-78.4))/91.12-.073
  return [-3.645-d,y,z]
}
const albedo=[.501,.461,.401]

export function bronzeDetails(b){
  function panel(l,r,a,c,rise){
    const hor=[l,l+3,l+6,l+8,r-8,r-6,r-3,r],ver=[a,a+3,a+6,a+8,c-8,c-6,c-3,c]
    const profile=[-.002,.009,rise,.013,.013,rise,.009,-.002]
    b.grid(material,7,7,(u,v,i,j)=>{
      const ix=Math.min(i,7-i)<Math.min(j,7-j)?i:j
      return position(hor[i],ver[j],profile[ix])
    },(u,v,p,i,j)=>uv(hor[i],ver[j]),albedo)
  }
  function cap(u,v){
    const at=(a,t)=>{
      const d=t*2*Math.PI,r=9.82*a
      return [u+r*Math.cos(d),v+r*1.187*Math.sin(d)]
    }
    b.grid(material,4,9,(x,t)=>position(...at(x,t),.046*Math.pow(1-x*x,.531)-.001),
      (x,t)=>uv(...at(x,t)),albedo)
  }
  const rows=[1498,1651,1807,1964,2117]
  for(const [mid,bolts] of [[560,[470,653]],[997,[907,1084]]]){
    panel(mid-127,mid+128,1324,1467,.027)
    panel(mid-69,mid+70,1245,1326,.019)
    for(let i=0;i<4;i++){
      panel(mid-49,mid+49,rows[i]+12,rows[i+1]-11,.026)
      for(const x of bolts)cap(x,[1570,1724,1882,2039][i])
    }
    for(const x of bolts)panel(x-20,x+20,1504,2107,.019)
    for(const y of rows){
      const cols=[mid-59,mid-48,mid+48,mid+59]
      b.grid(material,3,2,(u,v,i,j)=>position(cols[i],mix(y-4.54,y+4.54,v),j===1?.025:-.001),
        (u,v,p,i)=>uv(cols[i],mix(y-4.54,y+4.54,v)),albedo)
    }
  }
}

// W2 is more neutral than the blue cast of the wider U31. Exposure is
// adjusted by material in linear light, independently of the visitor's
// position. No pixels of the second, comparison photo are projected.
export function bronzeResponse(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 c=vMapUv*vec2(1550.,2142.);
    float lateral=abs(c.x-778.);
    float leaf=smoothstep(51.,64.,lateral)*(1.-smoothstep(365.,388.,lateral));
    leaf*=smoothstep(1209.,1222.,c.y)*(1.-smoothstep(2118.,2132.,c.y));
    float inside=abs(lateral-217.);
    leaf*=1.-smoothstep(90.,112.,inside)*(1.-smoothstep(1285.,1313.,c.y));
    float daylight=1.-.47*pragueNight;
    // The U31 exposure is much brighter and redder than D80 on the
    // stones above the threshold. Keep W2's response on the bronze.
    float inner=(1.-smoothstep(368.,510.,lateral))*smoothstep(1120.,1281.,c.y);
    vec3 stone=mix(vec3(1.098,1.11,.948),vec3(.573,.565,.495),smoothstep(95.,277.,c.y));
    stone=mix(stone,vec3(1.283,1.245,1.185),inner);
    diffuseColor.rgb*=mix(mix(stone,vec3(.678,.753,.598),1.-daylight),
      mix(vec3(1.),vec3(3.64,2.792,2.37),daylight),leaf);
    float y=dot(diffuseColor.rgb,vec3(.25,.61,.14));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(y)*vec3(.993,1.,.974),.59*leaf);
  `)
}
