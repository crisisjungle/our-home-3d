import * as T from 'three'
import {seeded} from './chart.js'
import {Surface,point,tint,turn,reefNoiseGLSL} from './reef-geometry.js'

const {sin,cos,max,sqrt}=Math
const {smoothstep}=T.MathUtils

// A few shapes with distinct silhouettes on the continental slope, the
// sediment fan and the abyssal plain. The detailed specimens at the original
// observation sites keep their own meshes, lighting targets and clearances.
export function gravel(){
  const rock=new Surface()
  rock.oval(point(0,0,0),.89,.81,.82,tint(0xf3f4f1),13,9,.18)
  rock.oval(point(.46,-.23,.25),.62,.55,.72,tint(0xd1d5da),10,6,.17)
  rock.oval(point(-.53,-.3,.23),.62,.66,.59,tint(0xd1ccba),10,6,.16)
  return rock.geometry()
}

export function substrate(){
  // A layer of fine deposits and coarser mineral veins. Offset each
  // instance in object space so repeated outcrops don't share markings.
  const material=new T.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x151b1b})
  material.customProgramCacheKey=()=>'canyon-sediments'
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vein;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vein=position+mod(instanceMatrix[3].xyz,11.);
    `)
    shader.fragmentShader='varying vec3 vein;\n'+reefNoiseGLSL+
      shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float seam=reefNoise(vein*vec3(4.3,14.7,5.3));
        float fleck=reefNoise(vein*32.+seam);
        float fine=reefNoise(vein*78.+fleck);
        float detail=1.-smoothstep(.022,.096,length(fwidth(vein)));
        float salt=smoothstep(.51,.81,seam*.57+.43*fleck);
        float grit=(.54*fleck+.46*fine-.5)*detail;
        diffuseColor.rgb*=.46+.58*seam+.63*salt+.68*grit;
        float relief=seam*.018+fleck*.004+grit*.003;
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
        vec3 u=cross(dy,normal),v=cross(normal,dx);
        float det=dot(dx,u);
        vec3 slope=(u*dFdx(relief)+v*dFdy(relief))*sign(det);
        normal=normalize(normal-slope/max(1.e-12,max(abs(det),length(slope)*1.62)));
      `)
  }
  return material
}

export function tube(){
  // 2OEW_mNTeg8. Run a hollow, ribbed tube around a low elbow and turn
  // back into the dark cavity. The lip and the inner wall share a rim.
  const wall=new Surface(),c=tint(0xf5f2e2),salt=tint(0xfefef8)
  const path=[
    [point(-.48,-.04,0),.006,c],[point(-.31,.022,0),.048,c],
    [point(-.16,.042,0),.064,c],[point(-.07,.067,0),.078,c],
    [point(-.018,.125,0),.085,c]
  ]
  for(let i=0;i<=14;i++){
    const h=.18+i*.058
    path.push([point(.023*sin(6.8*h),h,.013*cos(6*h)),.08+.007*sin(2.64*i),i%2?c:salt])
  }
  // The contact plane of adjacent sections stays perpendicular to the wall.
  wall.stem(path,12)
  const lip=path.at(-1)[0],inside=tint(0x776d61)
  const n=12
  for(const [r,h,col] of [[.066,.004,salt],[.061,-.016,c],[.051,-.081,inside]]){
    for(let i=0;i<n;i++){
      const a=turn*i/n
      wall.vertex(point(lip.x+r*cos(a),lip.y+h,lip.z-r*sin(a)),col)
    }
    wall.join(n)
  }
  wall.cap(n,point(lip.x,.82,lip.z),inside,.23)
  return wall.geometry()
}

export function chimney(){
  // B_3aw6N3uhg and _dZvrkiHcL4. New conduits grow alongside the older
  // mineral column. Pale sinter breaks up around the open, dark mouths.
  const rock=new Surface(),random=seeded(419833)
  const salt=tint(0xe5d2aa),basalt=tint(0x514640),tone=new T.Color()
  function pipe(x,y,z,r,h,n){
    const k=random()*turn
    // From inner wall up to the mineral lip, then down to the bed.
    const lip=[[.43,-.11],[.62,-.014],[.79,.004],[1,-.011]],count=18
    for(let j=0;j<=count+3;j++){
      const v=1-max(0,j-3)/count,[scale,dy]=lip[j]||[1,0]
      for(let i=0;i<n;i++){
        const a=turn*i/n
        const strata=.44*sin(4*a+7*v+k)+.31*cos(11*a-5*v)+.54*sin(v*31+cos(3*a))
        const d=scale*r*(.68+1.17*(1-v)**2+.17*strata+.09*random())
        const dx=.18*r*sin(7*v+k)
        const top=v+dy+.014*cos(3*a)*v**6
        const coverage=.5+.32*cos(6*a+3*v)+.18*strata+.13*random()
        tone.copy(basalt).lerp(salt,j===2?.96:smoothstep(coverage,.33,1.18))
        rock.vertex(point(x+dx+d*cos(a),y+top*h,z+d*sin(a)),tone,
          (j<2?.14:.53+.54*v)*(.69+.41*random()))
      }
      if(j)rock.join(n)
    }
  }
  pipe(0,-.23,0,.4,1.23,19)
  for(let i=0;i<8;i++){
    const a=i*2.4,r=.4+.24*random(),h=.22+.57*random()
    pipe(r*cos(a),-.15,r*sin(a),.16+.13*random(),h+.15,9)
    if(h>.5)pipe(r*.91*cos(a+.13),.23,r*.91*sin(a+.13),.11,.19+.28*random(),7)
  }
  return rock.geometry()
}

// Broad shelves of exposed sediment. Rows follow the same folding and
// erosion all the way around a spur; a single rounded pole closes its top.
export function outcrop(){
  const rock=new Surface(),base=tint(0x847468),crest=tint(0xf4ead5)
  const colour=new T.Color()
  const n=36,m=42
  for(let j=0;j<=m;j++){
    const v=j/m
    const h=j?sin(v*Math.PI*.5):-.89
    for(let i=0;i<n;i++){
      const a=i*turn/n,x=cos(a),z=-sin(a)
      const crag=.18*cos(3*a+.34*h)+.10*sin(8*a-1.12*h)
      const fold=16*h+.49*x+.74*z+.38*sin(4*a)
      const line=.41*sin(fold)+.36*cos(2.2*fold)+.16*sin(5.7*fold)
      const r=(.86+crag+.12*line)*(.99-.19*v)*sqrt(1-v**4*.99)
      const relief=.052*x+.046*z+.039*sin(4*a+v*3)+.027*cos(3*a+v)
      const y=h+relief*(1-smoothstep(v,.51,1))
      const level=.19+.65*v+.16*line
      colour.copy(base).lerp(crest,level)
      rock.vertex(point(r*x+.11*v,y,.86*r*z+.1*cos(4*v)),colour,.84+.31*line)
    }
    if(j)rock.join(n)
  }
  rock.cap(n,point(.11,1.002,-.065),crest,1)
  return rock.geometry()
}

// r9no6XFOG08. An inexpensive silhouette for the soft-bottom herds. The
// station retains its translucent macro model and individually jointed feet.
export function seaPig(){
  const body=new Surface(),skin=tint(0xe8e6f1),sole=tint(0xb9bddc)
  body.oval(point(-.05,.23,0),.42,.146,.18,skin,15,8,.021)
  body.oval(point(.279,.17,0),.154,.089,.099,skin,9,6,.025)
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const x=-.32+.115*i,p=i*.92+s*1.12
      body.stem([
        [point(x,.214,.085*s),.037,sole,0,p],
        [point(x+.02,.125,.211*s),.033,skin,.31,p],
        [point(x+.02,.028,.223*s),.021,skin,1,p],
        [point(x,.012,.225*s),.003,sole,1,p]
      ],5)
    }
    for(const x of [-.11,.205]){
      body.stem([
        [point(x,.286,s*.054),.021,sole],
        [point(x+.025,.41,s*.088),.017,skin],
        [point(x+.059,.432,s*.16),.009,skin],
        [point(x+.105,.34,s*.215),0,sole]
      ],5)
    }
  }
  return body.geometry()
}

export function walking(clock){
  const material=new T.MeshPhongMaterial({vertexColors:true,shininess:36,specular:0x697594})
  material.customProgramCacheKey=()=>'soft-sediment-feet'
  material.onBeforeCompile=shader=>{
    shader.uniforms.gaitTime=clock
    shader.vertexShader='attribute vec3 reefDetail; uniform float gaitTime; varying vec3 softBody;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        softBody=position;
        float phase=instanceMatrix[3].x+instanceMatrix[3].z*2.31+gaitTime*2.06;
        float stepTime=phase+reefDetail.y;
        transformed.x+=reefDetail.x*.048*sin(stepTime);
        transformed.y+=reefDetail.x*.047*max(0.,cos(stepTime));
        transformed.y+=position.y*.035*sin(phase-position.x*4.7);
      `)
    shader.fragmentShader='varying vec3 softBody;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=softBody.x;
      float fold=.048*sin(76.*x+13.*softBody.z)+.071*sin(35.*x-5.*softBody.y);
      float gut=exp(-66.*pow(abs(softBody.z+.058*sin(13.*x)),2.));
      float dorsal=smoothstep(.22,.37,softBody.y);
      diffuseColor.rgb*=mix(vec3(.49,.56,.73),vec3(.94,.95,1.),dorsal)+fold;
      diffuseColor.rgb*=1.-vec3(.15,.27,.28)*dorsal*gut;
    `)
  }
  return material
}
