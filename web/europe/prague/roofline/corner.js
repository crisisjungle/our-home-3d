// Courtyard tower at Mostecká 47/16. The 2009 roof is the terrace floor.
// Keep all four intersections with the original wall photographs, even
// where the 2023 aerial survey gives a slightly different footprint.
import * as T from 'three'
export {default as cornerMap} from './corner.webp'
import {masonry,lerp,mix,TAU} from '../vitus/mesh.js'
import {shade} from './slopes.js'
import {planting} from './cornerPlants.js'
import data from './corner.json'

const ID='77513',level=25.23,floor=level+.018
const {span:[width,depth],top,depth:cap,drop,tiles,umbrella,plants}=data
const tint=(rgb,k)=>rgb.map(c=>c*k)

function deck(meshes,owner){
  const {indices,position:p,owners}=meshes.roofs
  const points=new Map()
  for(let i=0;i<owners.length;i++){
    if(owners[i]!==owner)continue
    const triangle=[]
    for(let j=0;j<3;j++){
      const k=3*indices[3*i+j]
      const x=p[k],z=p[k+2]
      if(Math.abs(p[k+1]-level)>.002||x< -374.2||x> -365.65||z< -143.85||z> -135.3)break
      triangle.push([x,z])
    }
    if(triangle.length===3)for(const corner of triangle)points.set(corner.join(),corner)
  }
  if(points.size!==4)throw Error('Biskupský dvůr terrace footprint changed')
  // Bilinear coordinates. U runs along the 52 front bricks. V increases
  // away from the bridge tower. Do not slide the wall to force a pixel fit.
  const [a,b,d,c]=[...points.values()].sort((p,q)=>q[1]-p[1])
  return (x,z,y)=>{
    const u=x/width,v=z/depth
    return [mix(mix(a[0],b[0],u),mix(d[0],c[0],u),v),y,
      mix(mix(a[1],b[1],u),mix(d[1],c[1],u),v)]
  }
}

function parapet(B,P){
  // V5 exposes both clay courses behind the summer planting.
  // The outer lip has 53 visible joints. Repeat that pitch on the three
  // returns whose individual joints are partly hidden by the mitres.
  const lip=-.035,inside=cap+lip,base=top-.052
  const plaster=[[6,6,754,128],[784,6,224,128],[6,139,306,21],[330,139,296,21]]
  const grout=shade(0xa18b79),tile=shade(0x965741)
  const corners=d=>[[d,d],[width-d,d],[width-d,depth-d],[d,depth-d]]
  B.face('terrace',...corners(0).map(p=>P(...p,floor)),shade(0x5e4c3c))
  for(let i=0;i<4;i++){
    function at(t,d,h){
      const s=corners(d)
      return P(...lerp(s[i],s[(i+1)%4],t),h)
    }
    function strip(l,r,d,h,e,k,colour){
      B.face('terrace',at(l,d,h),at(r,d,h),at(r,e,k),at(l,e,k),colour)
    }
    // Rectified V29 plaster strips meet the existing IPR facade UV at
    // level. Beyond the two visible sides, extend the local IPR colour.
    const [x,y,w,h]=plaster[i]
    // Match the old wall's inward winding too. The existing shadow
    // map offsets vertices along that normal at the seam.
    B.grid('terrace',1,3,(u,v)=>at(u,0,mix(base,level,v)),
      (u,v)=>[x+.5+u*(w-1),y+.5+v*(h-1)],(u,v)=>{
        const k=i===0?Math.min(1,3*(1-v)):0
        return [1+.53*k,1+.62*k,1+.68*k]
      })
    strip(0,1,0,base,lip,base,shade(0x674332))
    strip(0,1,inside,base-drop,inside,level,shade(0xc5b497))
    strip(0,1,inside,top-drop,inside,base-drop,tint(tile,.7))
    strip(0,1,lip+.002,base,lip+.002,top-.003,grout)
    strip(0,1,lip+.002,top-.003,inside,top-drop-.003,grout)
    // L29 highlights two light joints at raw x=7168 and x=7490.
    // The first is independently visible at x=2752 in L20.
    if(!i)for(const n of [24,45]){
      const l=(n-.096)/tiles,r=(n+.096)/tiles
      strip(l,r,lip-.003,base,lip-.003,top+.002,shade(0xdedddc))
      strip(l,r,lip-.003,top+.002,lip+.072,top-.011,shade(0xb6b8b5))
    }
    const course=(t,h)=>[lip+t*cap,h-t*drop]
    for(let j=0;j<tiles;j++){
      const l=(j+(j?.021:0))/tiles,r=(j+1-(j+1<tiles?.021:0))/tiles
      const k=1+.096*Math.cos(43*j+9*i)+.059*Math.sin(17*j+4*i)
      strip(l,r,lip,base,lip,top,tint(tile,k*.85))
      strip(l,r,lip,top,...course(.49,top),tint(tile,k))
      strip(l,r,...course(.51,top),inside,top-drop,tint(tile,1.86-k))
    }
  }
}

function parasol(B,P){
  const [u,v,h]=umbrella
  const rod=shade(0xd1d0cc),cloth=shade(0xa08c6d)
  // L29 and the leafless V5 both show the folded canvas below the
  // small ferrule. The open pole has its own surveyed elevation.
  B.line('terrace',P(u,v,floor),P(u,v,h-.05),.034,8,rod)
  // Eight observed sectors of the open canopy, gathered into a bundle.
  // Follow the diagonal creases in the closed parasol. A narrow return
  // along each fold catches sun separately from its inward face.
  const ribs=[[1.98,.063],[1.85,.165],[1.52,.203],[1.18,.209],
    [.92,.184],[.61,.155],[.32,.138],[.15,.102]]
  function ring(i,j){
    const [dy,r]=ribs[j],side=i%3
    const a=(Math.floor(i/3)+[0,.092,.61][side])*TAU/8+1.59*(2-dy)
    const k=r*[1,.98,.78][side]
    return P(u+k*Math.cos(a),v+k*Math.sin(a),h-dy)
  }
  for(let j=1;j<ribs.length;j++)for(let i=0;i<24;i++){
    B.face('terrace',ring(i,j-1),ring(i+1,j-1),ring(i+1,j),ring(i,j),
      tint(cloth,[1.78,.69,.94][i%3]))
  }
  const [x,,z]=P(u,v,h)
  B.lathe('terrace',x,h,z,[[-.16,.12],[-.14,.141],[-.094,.041],[-.06,.024],[-.042,.038],[-.013,.025]],10,rod)
  for(let i=0;i<10;i++){
    const rim=n=>[x+.025*Math.cos(n*TAU/10),h-.013,z-.025*Math.sin(n*TAU/10)]
    B.face('terrace',rim(i),rim(i+1),[x,h,z],null,rod)
  }
}

// Both states share the same pole base. L20 records the colour and
// eight gores, the summer 2023 section provides the radius and fall.
function summer(B,P){
  const [u,v]=umbrella
  const [radius,angle,edge,peak]=data.canvas
  const cloth=shade(0xe2c796),seam=shade(0xc6a57a),rod=shade(0xeee6d9)
  const centre=P(u,v,peak)
  B.line('terrace',P(u,v,floor),centre,.036,8,rod)
  B.line('terrace',P(u,v,peak-.561),P(u,v,peak-.507),.068,8,seam)
  const corner=i=>{
    const a=angle+TAU*i/8
    return P(u+radius*Math.cos(a),v+radius*Math.sin(a),edge)
  }
  for(let i=0;i<8;i++){
    const a=corner(i),b=corner(i+1)
    function panel(s,t){
      const p=lerp(centre,lerp(a,b,s),t)
      p[1]-=.049*Math.sin(s*Math.PI)*t+.029*Math.sin(t*Math.PI)
      return p
    }
    // Keep the pleated seam radial up to the shared metal ferrule.
    const light=tint(cloth,[.906,1,1.052,1,.962,.893,.907,.936][i])
    B.grid('terrace',4,3,(s,t)=>panel(s,.044+.956*t),null,light)
    for(let j=0;j<4;j++){
      B.face('terrace',centre,panel(j/4,.044),panel((j+1)/4,.044),null,light)
      const drop=p=>[p[0],p[1]-.039,p[2]]
      const c=panel(j/4,1),d=panel((j+1)/4,1)
      B.face('terrace',c,d,drop(d),drop(c),seam)
    }
    B.rail('terrace',[centre,panel(0,.38),panel(0,.75),a],.009,5,seam)
    const p=panel(0,.572)
    B.line('terrace',P(u,v,peak-.551),[p[0],p[1]-.009,p[2]],.008,5,rod)
  }
  const [x,,z]=centre
  B.lathe('terrace',x,peak,z,[[0,.104],[.029,.075],[.053,.038],[.083,.023],[.086,.002]],10,rod)
}

function handrail(B,P){
  // Exposed iron handrail behind the plants in V5. Keep the open
  // intervals between bars and make no assumptions about an unseen stair.
  const iron=shade(0x534e44)
  const post=(t,y)=>P(mix(3.08,5.89,t),mix(3.21,3.28,t),y)
  B.line('terrace',post(0,26.22),post(1,26.22),.021,5,iron)
  for(let i=0;i<=23;i++)
    B.line('terrace',post(i/23,floor),post(i/23,26.22),i%23?.009:.018,4,iron)
}

export function corner(group,meshes,header,materials){
  const owner=header.features.findIndex(f=>f[0]===ID)
  if(owner<0)throw Error('Missing IPR building '+ID)
  materials.terrace=new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide,alphaTest:.41
  })
  const B=masonry(group,materials),P=deck(meshes,owner)
  parasol(B,P)
  const folded=B.cursor().get(materials.terrace)
  parapet(B,P)
  handrail(B,P)
  planting(B,P,floor,plants,data.ledge)
  const shared=B.cursor().get(materials.terrace)
  summer(B,P)
  B.finish()
  const m=group.children.at(-1)
  // Only the wall and leaf patches have explicit pixel coordinates.
  // Route untextured geometry to the solid white margin of the atlas.
  const uv=m.geometry.attributes.uv
  for(let i=0;i<uv.count;i++){
    const x=uv.getX(i),y=uv.getY(i)
    if(x<4)uv.setXY(i,1020/1024,280/288)
    else uv.setXY(i,x/1024,y/288)
  }
  const indices=m.geometry.index.array
  m.userData.parasol=[indices.findIndex(i=>i>=folded),indices.findIndex(i=>i>=shared)]
  m.geometry.setDrawRange(0,m.userData.parasol[1])
  m.userData.municipalId=ID
  m.name='Mostecká 47/16 · Biskupský dvůr'
  m.castShadow=m.receiveShadow=true
  return {id:ID,triangles:m.geometry.index.count/3,top:umbrella[2],summer:data.canvas,bottom:level,
    coping:top,tiles,crowns:plants.length}
}

// Match the old wall's partial relighting where the material reaches
// the existing survey. Leaves and cloth continue to receive live shadows.
export function finishCorner(materials,map,state){
  const m=materials.terrace
  map.colorSpace=T.SRGBColorSpace
  map.flipY=false
  map.anisotropy=8
  m.map=map
  m.customProgramCacheKey=()=> 'mostecka-biskupsky-dvur'
  m.onBeforeCompile=shader=>{
    shader.uniforms.balconyPlate=state?.plateLight??{value:new T.Vector4()}
    shader.uniforms.balconyNight=state?.night??{value:0}
    shader.fragmentShader='uniform vec4 balconyPlate; uniform float balconyNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 surface=diffuseColor.rgb;
      if(vMapUv.y<.56){
        vec3 wall=.52*outgoingLight+surface*mix(vec3(.55),vec3(.032,.048,.09),balconyNight);
        if(balconyPlate.x==8.){
          vec3 towerShade=outgoingLight*.648+surface*vec3(.188,.191,.208);
          wall=mix(wall,towerShade,balconyPlate.y);
        }
        outgoingLight=wall*(1.-.38*balconyNight)+surface*vec3(.008,.004,.001)*balconyNight;
      }else{
        vec3 fill=mix(vec3(1.14,1.08,1.035),vec3(.045,.069,.132),balconyNight);
        outgoingLight=mix(outgoingLight,surface*fill,.17);
      }
      #include <opaque_fragment>
    `)
  }
}
