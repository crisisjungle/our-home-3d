import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import sections from './edge-field.gz'

// The three imported town centres share one landscape, not three
// independent rectangular bases. The eastern edge of Navona and the
// western side of the forum are coincident between z=140 and z=318.
const gridPitch=1.36

function rows(a,b,joins){
  const zs=[b]
  let start=b
  for(const end of [...joins,a]){
    const n=Math.ceil((start-end)/gridPitch)
    for(let j=1;j<=n;j++)zs.push(start-(start-end)*j/n)
    start=end
  }
  return zs
}

// Sample the *graded* IPR terrain once, before the hidden city's original
// heights can be restored. Keep 10 mm separation to avoid coincident faces.
// Both Roman meshes have matching rows at the internal T junctions.
function edgeGrid(levels,index,paving){
  const [l,t,r,b,y]=levels[index],forum=levels[2]
  const zs=rows(t,b,index===3?[forum[3],forum[1]]:[])
  const n=Math.ceil((r-l)/gridPitch),k=zs.length-1,stride=n+1
  const edge=new Float32Array((k+1)*stride)
  const xAt=i=>l+(r-l)*i/n
  const first=zs.indexOf(forum[3]),last=zs.indexOf(forum[1])
  for(let j=0;j<=k;j++){
    const z=zs[j]
    for(let i=0;i<=n;i++){
      if(i&&i<n&&j&&j<k)continue
      const x=xAt(i)
      if(index!==1&&x===forum[0]&&z>forum[1]&&z<forum[3])continue
      const h=paving.terrain(x,z)
      edge[j*stride+i]=Math.max(-.193,Math.min(.078,h+.01-y))
    }
  }
  function sample(x,z){
    if(x>l+gridPitch&&x<r-gridPitch&&z>t+gridPitch&&z<b-gridPitch)return y
    const u=(x-l)*n/(r-l),i=Math.min(n-1,Math.floor(u))
    let v=(b-z)*k/(b-t)
    if(index===3){
      if(z>=forum[3])v=(b-z)*first/(b-forum[3])
      else if(z<=forum[1])v=last+(forum[1]-z)*(k-last)/(forum[1]-t)
      else v=first+(forum[3]-z)*(last-first)/(forum[3]-forum[1])
    }
    // workshop.grid splits each cell on the southwest/northeast diagonal.
    const j=Math.min(k-1,Math.floor(v)),a=j*stride+i,d=a+stride+1
    const dx=u-i,dz=v-j
    if(dx>=dz)return y+(1-dx)*edge[a]+(dx-dz)*edge[a+1]+dz*edge[d]
    return y+(1-dz)*edge[a]+(dz-dx)*edge[d-1]+dx*edge[d]
  }
  paving.grades[index]=sample
  return {n,k,at(u,v){
    const i=Math.round(u*n),j=Math.round(v*k)
    return [xAt(i),y+edge[j*stride+i],zs[j]]
  }}
}

// Existing OSM road axes, extended only as far as the mapped approaches:
// Via Ricasoli 38605292, Via dei Servi 23158526, Via della Cuccagna
// 204004186 and Via Quattro Novembre 200248589. The last one meets
// the Czech street obliquely. Distances are in metres, not texture UVs.
// The Italian road widths follow scripts/europe/italian.py.
const shared=`
float italianDistance(vec2 p){
  if(p.y<0.)return min(min(p.x-326.,651.-p.x),min(p.y+587.,-412.-p.y));
  float outside=min(min(p.x-571.,969.-p.x),min(p.y-27.,376.-p.y));
  return min(outside,max(715.-p.x,min(p.y-140.,318.-p.y)));
}
// Clear sections of the stone on either side of the drain in the IPR
// old-square image. Its former 10 m crop repeated that drain twice in
// each direction. Keep the measured, smaller joints on a separate phase.
vec3 apronStone(sampler2D sheet,sampler2D setts,vec2 pitch,vec2 p,vec2 dx,vec2 dy,float level){
  vec2 a=vec2(11.7,8.2),b=vec2(8.7,7.1);
  vec2 qa=vec2(112.1,204.1)+abs(mod(p,a*2.)-a);
  vec2 qb=vec2(108.8,190.5)+abs(mod(p,b*2.)-b);
  vec3 c0=textureGrad(sheet,qa/pitch,dx/pitch,dy/pitch).rgb;
  vec3 c1=textureGrad(sheet,qb/pitch,dx/pitch,dy/pitch).rgb;
  vec3 stone=mix(c0,c1,.44);
  float strength=1.-smoothstep(23.,69.,distance(cameraPosition,vec3(p.x,level,p.y)));
  if(strength>.001){
    // OSM relation 2362716. Same sample, transverse direction, meridian
    // phase and physical pitches as family 2 in fabric/streets.js.
    mat2 tr=mat2(.02379,.99972,-.99972,.02379);
    vec2 metres=vec2(.99,.88),span=vec2(1.,3./8.);
    vec2 q=tr*p/metres*.5,interval=vec2(752./1536.);
    vec2 uv=vec2(.5,0.)+vec2(8./1536.)+fract(q)*interval;
    vec2 scale=interval*span*.5/metres;
    vec3 grain=textureGrad(setts,uv*span,tr*dx*scale,tr*dy*scale).rgb;
    float strain=dot(grain.gb-.502,vec2(-.25,.49));
    float lum=clamp(1.+(grain.r*1.99-1.)*1.27+strain,.19,2.13);
    stone*=mix(1.,lum,strength);
  }
  return stone;
}
float roadWidth(vec2 p,vec2 point,vec2 direction,float halfWidth,float fw){
  float a=abs(dot(p-point,normalize(direction).yx*vec2(-1.,1.)));
  return 1.-smoothstep(halfWidth-fw,halfWidth+fw,a);
}
float roadPiece(vec2 p,vec2 a,vec2 b,float halfWidth,float fw){
  vec2 v=b-a,u=p-a;
  float t=clamp(dot(u,v)/dot(v,v),0.,1.);
  return 1.-smoothstep(halfWidth-fw,halfWidth+fw,length(u-v*t));
}
float paverStripe(vec2 p,vec2 a,vec2 b,float fw){
  vec2 delta=b-a;
  float len=length(delta);
  vec2 t=delta/len,q=p-a;
  float station=dot(q,t);
  float side=dot(q,t.yx*vec2(-1.,1.));
  // Same 45 cm by 3.12 m marks at metre stations as the surface atlas.
  float ends=min(station,floor(len+.5)-station);
  float width=1.-smoothstep(1.56-fw,1.56+fw,abs(side));
  float mark=1.-smoothstep(.225-fw,.225+fw,abs(fract(station)-.5));
  return width*mark*smoothstep(-fw,fw,ends);
}
vec3 edgeSample(vec2 p,vec3 stone,float d,float fw){
  float road=0.,paint=0.,bed=0.,course=0.;
  float strength=smoothstep(-8.,-1.3,d);
  if(p.y< -565.){
    road=max(roadWidth(p,vec2(467.57,-587.),vec2(48.08,-92.93),2.55,fw),
             roadWidth(p,vec2(572.10,-587.),vec2(37.90,-46.17),2.55,fw));
    strength=smoothstep(-11.7,-1.,d);
  }else if(p.y<44.&&p.y>8.){
    road=roadWidth(p,vec2(653.33,27.),vec2(10.37,-10.07),2.55,fw);
  }else if(p.y>294.&&p.x>910.){
    road=roadWidth(p,vec2(938.29,318.),vec2(-10.24,54.84),5.5,fw);
    // Kerb at the edge of the IPR street running NW-SE.
    strength=smoothstep(-7.4,-.92,d+.33*(p.x-938.29));
  }
  if(p.y>116.&&p.y<168.&&p.x>796.&&p.x<900.){
    // Historical outline of the lawn, way 60616316. Its northern
    // pair of corners lies beyond z=140. Carry the pale surround all
    // the way around the grass rather than cutting its tip in two.
    vec2 a=vec2(866.49,134.35),b=vec2(884.92,138.41);
    course=max(roadPiece(p,a,b,2.265,fw),max(
      roadPiece(p,vec2(856.51,151.9),a,2.265,fw),
      roadPiece(p,b,vec2(879.95,166.65),2.265,fw)));
    course*=1.-smoothstep(146.,155.,p.y);
    // Piazza Venezia, 1544765580. Only the first bend fits between
    // the existing square and the remaining buildings of Prague.
    vec2 corner=vec2(829.43,138.43);
    bed=max(roadPiece(p,vec2(819.6,151.9),corner,10.25,fw),
      roadPiece(p,corner,vec2(842.04,123.58),10.25,fw));
    bed*=smoothstep(124.5,138.,p.y);
    float strips=max(roadPiece(p,vec2(840.74,139.54),vec2(833.64,182.24),.295,fw),
                     roadPiece(p,vec2(826.89,143.14),vec2(820.69,178.25),.295,fw));
    course=max(course,strips);
  }
  if(p.x>953.&&p.y>146.&&p.y<241.){
    // OSM 1044774783 and 1197185096. Each crossing changes
    // bearing part-way along the path, outside the original texture.
    vec2 a=vec2(971.78,181.96),b=vec2(975.03,224.79);
    paint=max(max(paverStripe(p,vec2(962.42,179.36),a,fw),paverStripe(p,a,vec2(988.32,183.29),fw)),
              max(paverStripe(p,vec2(986.35,218.89),b,fw),paverStripe(p,b,vec2(968.23,228.47),fw)));
    // OSM 181029793 + 108565603 and 181029797 + 32454221. Both
    // crossing bends coincide with recorded nodes in these four ways.
    vec2 joint=vec2(960.47,215.85),elbow=vec2(969.87,188.89);
    bed=max(roadPiece(p,joint,elbow,5.5,fw),
       max(roadPiece(p,elbow,a,5.5,fw),roadPiece(p,a,vec2(977.91,159.90),5.5,fw)));
    bed=max(bed,max(roadPiece(p,joint,b,3.35,fw),roadPiece(p,b,vec2(983.05,227.25),3.35,fw)));
    bed*=smoothstep(151.,168.,p.y)*smoothstep(-19.8,-12.,d);
  }
  float lum=dot(stone,vec3(.21,.72,.07));
  stone=mix(stone,vec3(.077,.072,.077)*(.689+lum*1.64),road*strength);
  stone=mix(stone,vec3(.09,.084,.081)*(.393+lum*3.53),bed*.956);
  stone=mix(stone,vec3(.271,.241,.212)*(.392+lum*3.63),course*.965);
  stone=mix(stone,vec3(.608,.586,.515),paint*.893);
  return stone;
}
`

// Borrow the same photographed square as the Prague substrate. Neither
// side can reveal old roofs below a removed building. These are material
// transitions in a composite city, not a claim that the streets adjoin.
function terrainEdges(prague){
  const terrain=prague.group.getObjectByName('Praha · terrain').material
  const before=terrain.onBeforeCompile,key=terrain.customProgramCacheKey()
  terrain.customProgramCacheKey=()=>key+'-parcel-edges'
  terrain.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer)
    const anchor='if (f>.001) {'
    const blend='c = mix(c, stone, f);'
    if(!shader.fragmentShader.includes(anchor)||!shader.fragmentShader.includes(blend))
      throw new Error('Prague replacement material has changed')
    shader.fragmentShader=shared+shader.fragmentShader
      .replace(anchor,`
        float siteMargin=italianDistance(P);
        float courtyard=0.,passage=0.,lane=0.;
        if(P.x>292.&&P.x<356.&&P.y> -413.&&P.y< -322.){
          // On 17. listopadu the old photo was taken in deep shadow.
          // The freshly registered strip ends before the parked cars.
          // Lift only the adjoining shadowed pixels. Keep the measured
          // tram markings and the paving mosaic outside the rudolfinum.
          vec2 line=mat2(-.2562358,-.9666143,.9666143,-.2562358)*(P-vec2(354.3,-422.6));
          float along=smoothstep(9.,22.,line.x)*(1.-smoothstep(77.,94.,line.x));
          float width=smoothstep(-1.,2.,line.y)*(1.-smoothstep(23.,31.,line.y));
          float dim=1.-smoothstep(.021,.186,dot(c,vec3(.22,.71,.07)));
          c=mix(c,vec3(.027,.026,.024)+sqrt(max(c,vec3(0.)))*.351,along*width*dim);
        }
        if(P.x>976.&&P.x<1007.&&P.y>191.&&P.y<223.){
          // IPR 85083. A small second courtyard under the removed
          // wing was still printed on the surface as a dark diamond.
          vec2 q=abs(mat2(.667,-.745,.745,.667)*(P-vec2(991.65,207.1)));
          courtyard=1.-smoothstep(.57,3.3,max(q.x-5.78,q.y-4.84));
          f=max(f,courtyard);
        }
        if(P.x>554.&&P.x<604.&&P.y> -413.&&P.y< -365.){
          // The deep permanent shadow at the former site of 75206
          // opposite 75388 belongs to a wing no longer present. Continue
          // the observed strip along the surviving Czech walls.
          vec2 q=mat2(.925,.38,-.38,.925)*(P-vec2(570.82,-406.2));
          passage=(1.-smoothstep(7.08,10.64,abs(q.x)))*(1.-smoothstep(14.,32.,q.y));
          lane=1.-smoothstep(2.84,3.49,abs(q.x-.04));
          f=max(f,passage);
        }
        // The 2009 pool stood beside a paved forecourt. The newer
        // ortho underneath shows the excavator and construction pit.
        // Follow the kerb of Dvořákovo nábřeží and the south edge of
        // the old pool garden, IPR archive layers 64 and 132.
        float forecourt=0.;
        if(P.y< -585. && P.y> -656. && P.x>448. && P.x<530.){
          float west=452.92+.411*(P.y+623.43);
          float north=-625.39-.414*(P.x-454.05);
          float east=522.83+.412*(P.y+640.01);
          float south=min(-586.,-597.4-.411*(P.x-493.8));
          float limit=min(min(P.x-west,east-P.x),min(P.y-north,south-P.y));
          forecourt=smoothstep(-.87,.63,limit)*(1.-smoothstep(518.7,529.65,P.x));
          f=max(f,forecourt);
          // The last few metres of the Italian street meet the old
          // Czech kerb at a shallow angle. Cover the blurred works
          // apron on this side of the road, not its intact crosswalk.
          f=max(f,smoothstep(-604.,-592.,P.y)*smoothstep(452.2,461.2,P.x)*
                  (1.-smoothstep(471.,476.,P.x)));
        }
        if(siteMargin> -20.){
          float rim=1.-smoothstep(.71,5.4,-siteMargin);
          f=max(f,rim);
          if(P.x>968.&&P.x<990.)
            f=max(f,smoothstep(146.,168.,P.y)*(1.-smoothstep(230.,238.,P.y))*smoothstep(-20.,-15.,siteMargin));
          if(P.y<140.&&P.y>122.)
            f=max(f,smoothstep(803.,820.,P.x)*(1.-smoothstep(885.,895.,P.x))*smoothstep(122.,133.,P.y));
        }
        if (f>.001) {`)
      .replace(blend,`
        if((siteMargin> -36. && siteMargin<1.)||forecourt>.001||passage>.001){
          vec3 apron=apronStone(fineMap,pragueSetts,pitch,P,dx,dz,praguePosition.y);
          stone=mix(stone,apron,max(max(forecourt,courtyard),smoothstep(-36.,-18.,siteMargin)));
          if(passage>.001){
            float opening=smoothstep(-409.9,-399.,P.y);
            vec3 lit=apron*mix(1.,.449+.28*(1.-lane),opening);
            // Retain the tonal structure of this particular street.
            lit*=mix(vec3(1.),vec3(.84)+min(sqrt(c),vec3(.44)),opening);
            stone=mix(stone,lit,passage);
          }
          if(forecourt>.001){
            vec2 local=mat2(.920843,.389934,-.389934,.920843)*(P-vec2(483.9,-631.87));
            float edge=clamp(.66*max(length(dx),length(dz)),.065,.39);
            float terrace=min(local.x,min(local.y,19.75-local.y));
            float lawn=smoothstep(-edge,edge,terrace);
            float path=max(roadPiece(P,vec2(498.8,-637.3),vec2(500.,-627.5),1.31,edge),
                           roadPiece(P,vec2(500.,-627.5),vec2(501.3,-618.45),1.31,edge));
            path=max(path,max(roadPiece(P,vec2(517.05,-643.29),vec2(511.03,-635.18),.77,edge),
                              roadPiece(P,vec2(511.03,-635.18),vec2(509.96,-625.42),.77,edge)));
            // A small clear sample from the planted island across
            // Pařížská within this very same IPR summer orthophoto.
            vec2 run=vec2(5.,4.);
            vec2 q=vec2(425.,-594.)+abs(mod(P,2.*run)-run);
            vec3 turf=textureGrad(cityMap2,(q-vec2(404.44,-822.12))/size,dx/size,dz/size).rgb;
            float wash=smoothstep(-10.,2.,-siteMargin);
            vec3 light=apron*vec3(1.54,1.476,1.38);
            float band=max(roadPiece(P,vec2(453.59,-618.57),vec2(461.28,-621.92),.571,edge),
                       max(roadPiece(P,vec2(459.48,-605.08),vec2(467.85,-608.74),.571,edge),
                           roadPiece(P,vec2(465.45,-591.62),vec2(472.54,-594.74),.571,edge)));
            light*=1.+.347*band;
            vec3 restored=mix(light,turf*vec3(.91,1.094,.88),lawn*(1.-path));
            // The northern garden runs below a high retaining wall,
            // which is vertical in parts of the surveyed terrain.
            vec3 N=abs(normalize(cross(dFdx(praguePosition),dFdy(praguePosition))));
            float vertical=(1.-smoothstep(.45,.82,N.y))*(1.-smoothstep(-624.,-617.,P.y));
            vec2 wall=vec2(local.x,-praguePosition.y);
            vec2 ww=vec2(112.1,204.1)+abs(mod(wall,vec2(23.4,16.4))-vec2(11.7,8.2));
            vec3 masonry=textureGrad(fineMap,ww/pitch,dFdx(wall)/pitch,dFdy(wall)/pitch).rgb;
            restored=mix(restored,masonry*vec3(1.02,.97,.85),vertical);
            stone=mix(stone,restored,forecourt*wash);
          }
          stone=edgeSample(P,stone,siteMargin,clamp(.56*max(length(dx),length(dz)),.042,.47));
        }
        c = mix(c, stone, f);`)
  }
}

function townEdges(shader,{map,span,setts},field){
  shader.uniforms.prahaStone={value:map}
  shader.uniforms.edgeSetts={value:setts}
  shader.uniforms.siteField={value:field}
  const size=span.map(n=>n.toFixed(4)).join(',')
  shader.fragmentShader='uniform sampler2D prahaStone,edgeSetts,siteField;\n'+shared+shader.fragmentShader
    .replace('diffuseColor.rgb*=paving*worn*min(1.,mixMask.a*2.);',`
      vec2 edgeDx=dFdx(court),edgeDy=dFdy(court);
      float margin=italianDistance(court),relight=0.;
      // No material change at x=715. Carry the kerb of 124808548 to
      // its bend behind Palazzo Pamphilj and continue the nearest
      // basalt courses of the Fori only as far as the side street.
      if(court.x<715. && court.x>703. && court.y>140. && court.y<209.){
        float dx=715.-court.x;
        float end=1.-smoothstep(6.7,12.,dx);
        float kerb=165.21-1.75*dx;
        float edge=1.-smoothstep(kerb-.17,kerb+.17,court.y);
        float boulevard=1.-smoothstep(183.+dx*.419,194.+dx*.419,court.y);
        vec2 uv=mat2(.904,.427,-.427,.904)*(court-vec2(847.,195.));
        mat2 rot=mat2(.7071,.7071,-.7071,.7071)*mat2(.904,.427,-.427,.904);
        vec3 cubes=textureGrad(map,(mat2(.7071,.7071,-.7071,.7071)*uv)/1.934,rot*edgeDx/1.934,rot*edgeDy/1.934).rgb;
        paving=mix(paving,cubes*vec3(.596,.646,.700),boulevard*end);
        paving=mix(paving,slab*vec3(.974,1.016,1.092),edge*end);
      }
      vec3 pavingColour=paving*worn*min(1.,mixMask.a*2.);
      if(margin<36.){
        vec2 pitch=vec2(${size});
        vec3 edgeStone=apronStone(prahaStone,edgeSetts,pitch,court,edgeDx,edgeDy,court.y<0.?5.6:9.46);
        edgeStone=edgeSample(court,edgeStone,margin,clamp(.56*max(length(edgeDx),length(edgeDy)),.042,.47));
        vec2 origin=court.y<0.?vec2(315.,-596.):vec2(562.,-178.);
        vec2 scale=vec2(2./832.,2./1120.);
        float extent=textureGrad(siteField,(court-origin)*scale,edgeDx*scale,edgeDy*scale).r;
        relight=1.-extent;
        pavingColour=mix(pavingColour,edgeStone,relight);
      }
      diffuseColor.rgb*=pavingColour;
    `)
    .replace('#include <opaque_fragment>',`
      // Match the exposure and blue-hour response of the orthophoto on
      // the perimeter only. Shadows and illumination inside are unchanged.
      if(relight>.001){
        vec3 skyTerm=mix(vec3(.55),vec3(.032,.048,.09),nightfall);
        vec3 rimLight=outgoingLight*.52+diffuseColor.rgb*skyTerm;
        outgoingLight=mix(outgoingLight,rimLight,relight);
      }
      #include <opaque_fragment>
    `)
}

export function parcelEdges(prague,levels){
  if(!prague?.replacementStone?.setts)return null
  terrainEdges(prague)
  const field=new T.DataTexture(gunzipSync(sections),832,1120,T.RedFormat)
  field.minFilter=T.LinearMipmapLinearFilter;field.magFilter=T.LinearFilter
  field.generateMipmaps=true;field.needsUpdate=true
  return {
    grid:index=>edgeGrid(levels,index,prague.replacementStone.paving),
    shade:shader=>townEdges(shader,prague.replacementStone,field)
  }
}
