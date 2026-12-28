// Street pair. V0 supplies three distinct tile fields, L20 the dark
// hipped roof and the summer flues. Derivatives are in frame metres,
// so a repeat never samples a house next door at a high mip level.
import {masonry,frame,lerp,mix,unit,cross} from '../vitus/mesh.js'
import {house52} from './house52.js'
import {forefieldDetails} from './forefieldDetails.js'
import {pair10,pair12} from './cornices.js'
import measured from './forefield.json' with {type:'json'}
import saffron from './saffron.webp'
import summer from './summer.webp'

export {saffron,summer}
import {zinc,tarnish,edgeRed,porcelain,july,tint,sub,mv,axes,local,spine} from './apron.js'
const points=(m,i)=>[0,1,2].map(k=>{
  const j=3*m.indices[3*i+k]
  return [m.position[j],m.position[j+1],m.position[j+2]]
})
function retire(meshes,owner,long){
  const counts={},back=[]
  // Select complete IPR triangles. Do not change the backs of the next
  // courtyard or the screen that separates the sloping roofs from 48/14.
  for(const key of ['roofs','clayRidge','surveyRelief','wall3','wall7']){
    const m=meshes[key]
    if(!m)continue
    let n=0
    for(let i=0;i<m.owners.length;i++){
      if(m.owners[i]!==owner)continue
      const p=points(m,i)
      const [,y,z]=[0,1,2].map(k=>(p[0][k]+p[1][k]+p[2][k])/3)
      switch(key){
        case 'roofs':
          if(y<18||z<=-112)continue
          if(!long&&z< -102.7)back.push(p)
          break
        case 'clayRidge':{
          // ridges.js emits 26 triangles per cap, including the small end
          // cheeks that can share a vertex with the next section.
          const bar=points(m,26*Math.floor(i/26))
          if(long?!bar.some(([x,,z])=>x< -372.5&&z> -111.3):
              !bar.every(([,y,z])=>y>25&&z> -106.9))continue
          break
        }
        case 'surveyRelief':
          if(z< -111||z> -92)continue
          break
        case 'wall3':
          if(!p.every(q=>q[2]>(long?-96.2:-97.55)))continue
          break
        case 'wall7':
          if(long){
            const chimney=p.every(([x,y,z])=>x> -370.54&&x< -368.19&&z> -105.71&&z< -103&&y>=20)
            if(!chimney&&z< -96.1)continue
          }else if(!p.every(q=>q[2]> -97.6))continue
          break
      }
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
      m.retired??=new Uint8Array(m.owners.length)
      m.retired[i]=1
      n++
    }
    counts[key]=n
  }
  return {counts,back}
}

const gutter12=[[-380.75,20.35,-97.35],[-380,20.35,-103.55]]
const low12=[[-375.5,20.35,-95.95],[-374.5,20.35,-102.4]]
const gutter10=[[-375.5,20.25,-95.95],[-373.75,21.47,-102.65],[-373,21.03,-110.60],[-373.6,21.85,-112.15],[-373.55,22.25,-112.55]]
const valley=[[-370.30,20.25,-94.60],[-369.1,20.25,-103.55],[-369.0,20.25,-104.5],
  [-369,20.25,-104.55],[-368.9,20.25,-105.15],[-368.7,20.25,-106.45],[-368.85,20.25,-110.4]]
const low10=[[-364.6,19.92,-93.05],[-363.15,19.92,-115.1]]
const rain=[[gutter12,low12],[gutter10,valley],[valley,low10]]
const tails=[[-376.75,22.31,-102.90],[-370.70,22.16,-112.45],[-365.85,22.53,-114.90]]
const courseSlope=[.87,1.1,.983]
const exposure=[[.924,.821,.801],[1.02,.983,.943],[1.03,.994,.969]]

// Keep the edge vertices. Split the two pitches where the 2023 survey
// shows the abrupt lift against the parapet. The membrane extends below
// the back of the zinc cover. A continuous gutter meets the old side wall.
function roof(b,i){
  const axis=axes[i]
  const path=measured.ridges[i].map(([u,d,h])=>axis(u,h,d))
  const foot=local(axis,tails[i])[0]
  path[path.length-1]=mv(tails[i],.031)
  const top=path.map(p=>mv(p,-.031))
  const start=local(axis,top[0])[0]
  const rise=path.map(p=>(local(axis,p)[0]-start)/(foot-start))
  const surfaces=[]
  const {street}=i?pair10:pair12
  function along(P,t,k){
    let j=1
    while(j+1<k.length&&t>k[j])j++
    return lerp(P[j-1],P[j],(t-k[j-1])/(k[j]-k[j-1]))
  }
  for(const [side,line] of rain[i].entries()){
    const edge=line.map(p=>[...p])
    // Start below the rear plaster, protecting the swept gable from a
    // triangular tongue of red that would cross the street elevation.
    const kick=local(street,edge[0])[1]+(i?i===1&&!side?.486:.238:.858)
    edge[0]=lerp(edge[0],edge[1],kick/(local(street,edge[0])[1]-local(street,edge[1])[1]))
    const u0=local(axis,edge[0])[0],stop=local(axis,edge.at(-1))[0]
    const splits=edge.map(p=>(local(axis,p)[0]-u0)/(stop-u0))
    const knots=[...new Set([0,1,...splits,...rise])].filter(t=>t>=0&&t<=1).sort((a,b)=>a-b)
    const bias=side?[.32,.164,.083][i]:[.11,.06,.058][i]
    const seam=(t,r)=>{
      const peak=along(top,t,rise),base=along(edge,t,splits)
      const p=lerp(peak,base,r)
      p[1]-=(peak[1]-base[1])*bias*r*(1-r)
      return p
    }
    const h=(x,z)=>{
      const [l,d]=local(axis,[x,0,z])
      let t=Math.min(1,Math.max(0,(l-start)/(foot-start))),r=.5
      for(let j=0;j<5;j++){
        const a=local(axis,along(top,t,rise)),c=local(axis,along(edge,t,splits))
        r=(d-a[1])/(c[1]-a[1])
        t=Math.max(-.04,Math.min(1.04,t+(l-mix(a[0],c[0],r))/(foot-start)))
      }
      return seam(t,r)[1]
    }
    surfaces.push({h,seam})
    const [W,H]=measured.courses[i]
    const slope=courseSlope[i]*(side?1:[.817,.797,.842][i])
    const color=exposure[i]
    const ratios=[0,.075,.19,.35,.514,.737,.89,1]
    for(let j=1;j<knots.length;j++){
      const a=knots[j-1],c=knots[j]
      if(c-a<.00001)continue
      const length=Math.max(1,Math.ceil((c-a)*(foot-start)/.87))
      const location=(s,k)=>[mix(a,c,side?1-s:s),ratios[k]]
      b.grid('fore',length,ratios.length-1,(s,v,_,k)=>seam(...location(s,k)),(s,v,p,_,k)=>{
        const [t]=location(s,k)
        const crest=local(axis,along(top,t,rise))
        const [l,d]=local(axis,p)
        const width=Math.abs(d-crest[1])
        const course=(width+(crest[2]-p[1])*slope)/Math.hypot(1,slope)
        return [-32*(i+1)+l/W,(course-.18)/H]
      },(s,v,p,_,k)=>{
        const [t,r]=location(s,k)
        const contact=1-.354*Math.max(0,1-t*(foot-start)/.34)-.12*Math.max(0,1-r/.061)
        return tint(color,contact*(side?1:.756))
      })
    }
    if(i!==2||side){
      b.rail('trim',edge,.049,6,tarnish)
      b.rail('trim',edge.map(p=>mv(p,.022)),.036,6,zinc)
    }
    // Join the hidden apron to the original gutter level at the facade.
    const at=r=>seam(0,r)
    const close=r=>{
      const p=at(r),[u]=local(street,p)
      return street(u,i?20.04:20.23,local(street,p)[1])
    }
    const ph=(r,s)=>lerp(at(r),close(r),s)
    b.grid('fore',12,1,ph,(s,t)=>july(1384+40*s,2114+19*t),.86)
  }
  spine(b,path,i?.061:.055,i===2?.357:.32)
  return {surfaces,path}
}

// The rear hip, kitchen roof and ridge of 49/12 are distinct survey
// planes. The broad hip visible from the tower has a second, darker lap.
function hips(b,triangles){
  const top=[-375.55,25.23,-106],a=[-379.55,25.23,-106.50]
  const lift=p=>Math.abs(p[1]-25.23)<.002?mv(p,.077):p
  const axis=frame([a[0],a[2]],[top[0],top[2]])
  const patches=[]
  for(let t of triangles){
    t=t.map(lift)
    let [A,B,C]=t
    const n=unit(cross(sub(B,A),sub(C,A)))
    if(n[1]<0)t.reverse()
    const slope=Math.abs(n[2])>.43&&Math.abs(n[2])>Math.abs(n[0])
    const sun=slope&&n[2]*n[1]>0
    const large=!slope&&n[0]*n[1]>.37&&t.some(q=>q[1]>25)
    const uv=point=>{
      const [u,d,y]=local(axis,point)
      if(large)return [-128-d/1.533,(u*.63+(25.31-y)*.778)/.519]
      const s=slope?u:d
      const r=slope?d*Math.sign(n[2]*n[1]):u*Math.sign(n[0]*n[1])
      return [-32+s/measured.courses[0][0],(.69*r+.727*(25.31-y))/measured.courses[0][1]]
    }
    const gain=large?[1.26,1.094,1.052]:sun?[1.229,1.101,.978]:[.623,.538,.523]
    b.face('fore',...t,null,gain,t.map(uv))
    const p=sub(B,A),q=sub(C,A),den=p[0]*q[2]-p[2]*q[0]
    if(Math.abs(den)>1e-6)patches.push((x,z)=>{
      const u=((x-A[0])*q[2]-(z-A[2])*q[0])/den
      const v=((z-A[2])*p[0]-(x-A[0])*p[2])/den
      return [Math.min(u,v,1-u-v),A[1]+p[1]*u+q[1]*v]
    })
  }
  const h=(x,z)=>patches.map(fn=>fn(x,z)).sort((a,b)=>b[0]-a[0])[0][1]
  for(const edge of [a,[-373.75,22.46,-102.65],[-373.2,22.50,-108.55]])
    spine(b,[mv(lift(top),.032),mv(lift(edge),.029)],.066,.32)
  b.rail('trim',[[-373.75,22.45,-102.65],[-373.20,22.49,-108.55]],.052,7,tarnish)
  return {h,axis}
}

export function forefield(group,meshes,header,materials){
  const result={removed:[],triangles:0,details:[]}
  for(const id of [77962,77921,78089]){
    const owner=header.features.findIndex(f=>+f[0]===id)
    const b=masonry(group,materials),before=group.children.length
    const long=id===77921
    const {back,counts}=id===78089?{counts:{roofs:5}}:retire(meshes,owner,long)
    result.removed.push(counts)
    if(id===78089)result.details.push(house52(b,meshes,owner))
    else if(long){
      const west=roof(b,1),east=roof(b,2)
      // Tiny end panel at the junction with the court behind the valley.
      b.face('trim',tails[1],valley.at(-1),[-368.9,22.15,-112.4],null,edgeRed)
      result.details.push(forefieldDetails(b,{id,west,east}))
    }else{
      const front=roof(b,0)
      const hip=hips(b,back)
      result.details.push(forefieldDetails(b,{id,front,hip}))
    }
    b.finish()
    for(const part of group.children.slice(before)){
      part.castShadow=part.receiveShadow=true
      part.name=part.name.replace('Vitus · ','Mostecká '+id+' · ')
      part.userData.municipalId=String(id)
      result.triangles+=part.geometry.index.count/3
    }
  }
  return result
}

// Camera-independent texture gradients. The sampler stays in sRGB
// space until lookup. Zinc and plaster from V0 use the positive range,
// the summer picture begins at U=2. Nothing is projected from the viewer.
function tap(quad,key){
  const summer=key>=3
  const gpu=p=>'vec2('+p.map(x=>x.toFixed(4)).join(',')+')'
  const [a,b,c,d]=quad.map(q=>gpu(summer?july(...q):porcelain(...q)))
  return `
      vec2 uv=vMapUv+vec2(${(32*(key+1)).toFixed(1)},0.);
      vec2 q=fract(uv);
      vec2 a=${a},b=${b},c=${c},d=${d};
      mat2 scale=mat2(mix(b-a,c-d,q.y),mix(d-a,c-b,q.x));
      vec2 st=mix(mix(a,b,q.x),mix(d,c,q.x),q.y);
      diffuseColor.rgb*=textureGrad(${summer?'summerMap':'map'},st${summer?'-vec2(2.,0.)':''},scale*dFdx(uv),scale*dFdy(uv)).rgb;
  `
}
export const foreMap=`
    if(vMapUv.x>4.){
      bool farEnd=vMapUv.x<7.;
      vec2 wallUV=vec2(vMapUv.x-(farEnd?5.:8.),vMapUv.y);
      vec2 atlas=(vec2(1182.,farEnd?838.:933.)+wallUV*vec2(340.,80.))/vec2(1536.,1024.);
      vec3 plaster=texture2D(roofSurvey,atlas).rgb;
      if(farEnd){
        float u=7.78+6.842*wallUV.x;
        // Project the July wall from the lower edge of the iron gutter.
        float x=1076.+(u-8.)*(107.5-2.57*(u-8.));
        float y=3315.-.369*x+(1.8*wallUV.y-.005)*(92.-16.*(x-1058.)/654.);
        // The rising roof covers the original below the three windows.
        vec2 mapped=vec2(x,y);
        if(y>3021.||y>3558.-.454*x&&x>1310.)
          mapped=vec2(1171.+73.*fract(u),2937.+16.*fract(19.925-wallUV.y*1.8));
        vec3 lower=texture2D(summerMap,(mapped-vec2(0.,1970.))/vec2(1904.,1054.)).rgb;
        float snapshot=courtPlate.x==10.?courtPlate.y:0.;
        plaster=mix(plaster,lower*vec3(1.165,1.197,1.227),snapshot);
      }
      diffuseColor.rgb*=plaster;
    }else if(vMapUv.x>1.5){
      vec2 native=(vMapUv-vec2(2.,0.))*vec2(1904.,1054.);
      vec3 material16=texture2D(summerMap,vMapUv-vec2(2.,0.)).rgb;
      if(native.x>571.&&native.x<644.&&native.y>888.){
        // In V0 this pane reflects the clouded sky. In the other camera
        // it mainly reflects the shaded edge of the roof across the court.
        vec2 q=(native-vec2(579.,917.))/vec2(57.,49.);
        vec3 material19=texture2D(map,(vec2(440.,901.)+q*vec2(31.,26.))/vec2(772.,954.)).rgb;
        material16=mix(material16,material19,courtPlate.x==9.?courtPlate.y:.0);
      }
      diffuseColor.rgb*=material16;
    }
    else if(vMapUv.x>=-.05)diffuseColor.rgb*=texture2D(map,vMapUv).rgb;
    else if(vMapUv.x> -47.){${tap(measured.tileSets[0],0)}}
    else if(vMapUv.x> -77.){${tap(measured.tileSets[1],1)}}
    else if(vMapUv.x> -109.){${tap(measured.tileSets[2],2)}}
    else if(vMapUv.x> -144.){${tap([[1228,2189],[1297,2174],[1298,2207],[1228,2223]],3)}}
    else{${tap([[1651.63,2868.18],[1758.9,2818.57],[1778.98,2880.1],[1670.99,2932.68]],4)}}
`
// The two summers have opposite shadow responses. July shows the long
// triangular contact shadow of the double flue. Its occlusion comes from
// the directional light's depth map, so the same shadow follows the roof
// during a camera move. No screen-space silhouettes are used.
export const foreLight=`
  if(courtPlate.x>=8.&&courtPlate.x<=10.){
    bool july=courtPlate.x==10.;
    bool six=vMapUv.x< -144.;
    bool hip=vMapUv.x< -109.&&!six;
    vec3 gain=vec3(1.),fill=vec3(0.);
    if(vMapUv.x< -.05){
      vec3 slope=inverseTransformDirection(normal,viewMatrix);
      bool small=vMapUv.x> -47.;
      bool crossHip=small&&slope.z>.39;
      if(six)gain=july?vec3(1.462,1.488,1.515):vec3(1.353,1.437,1.58);
      else if(hip)gain=july?vec3(.804,1.159,1.562):vec3(1.532,2.423,2.82);
      else if(crossHip)gain=july?vec3(1.744,2.165,3.135):vec3(1.158,1.716,2.208);
      else if(small)gain=july?vec3(1.023,1.445,1.783):vec3(1.144,1.526,1.885);
      else gain=july?vec3(1.119,1.302,1.476):vec3(1.103,1.321,1.56);
      if(july&&!hip){
        float beam=reflectedLight.directDiffuse.r/max(.01,diffuseColor.r);
        float shade=1.-smoothstep(.005,.083,beam);
        float cover=float(vMapUv.x< -77.)*smoothstep(1.8,2.7,vMapUv.x+96.);
        vec3 indirect=mix(vec3(.265,.192,.174),vec3(.032,.026,.025),cover);
        gain*=mix(vec3(1.),indirect,shade);
        fill-=shade*cover*vec3(.000,.002,.006);
      }
      fill+=vec3(.0,.002,.006);
    }else if(vMapUv.x<1.1){
      gain=july?vec3(1.174,1.132,1.071):vec3(1.279,1.31,1.336);
      if(vMapUv.x<.14&&vMapUv.y>.18){
        gain*=july?vec3(1.01,.936,.84):vec3(.743,.769,.798);
      }
      if(vMapUv.x>.52&&vMapUv.x<.59&&vMapUv.y>.42&&vMapUv.y<.55){
        gain*=july?vec3(.811,.642,.612):mix(vec3(.979),vec3(1.814),smoothstep(.464,.491,vMapUv.y));
      }
    }else{
      gain=july?vec3(1.373,1.488,1.456):vec3(1.293,1.352,1.489);
    }
    outgoingLight=mix(outgoingLight,outgoingLight*gain+fill,courtPlate.y);
  }
`
