// Malostranská zvonice, four mechanical dials. The camera date and
// the apparent clock time are independent. In V25, for example, the
// spindle visibly disagrees with EXIF. Angles are clockwise from XII.
// See hands.py. Readings V38 and V43 use only the visible inner shafts.
import * as T from 'three'
import {bell,compass,tau} from './moulding.js'

const reading={
  crown25:[325,24], crown185:[90.3,209], crown72:[65,332],
  crown157:[291,25.5], crown10:[17.3,89.5], guest134:[266,349],
  ridge88:[294.5,113], ridge38:[262.8,168.6], ridge43:[272.8,207.1]
}

function hand(minute){
  // The high resolution eastern head-on plate shows two different
  // gilded leaves and a ball and a triangular counterweight behind them.
  const parts=[],colours=[]
  const plate=(path,colour,depth,z=0)=>{
    const shape=new T.Shape()
    for(let i=0;i<path.length;i++)shape[i?'lineTo':'moveTo'](...path[i])
    const g=new T.ExtrudeGeometry(shape,{depth,bevelSize:.0045,
      bevelThickness:.004,bevelSegments:1,steps:1})
    g.translate(0,0,z-depth*.5)
    const c=new T.Color(colour),p=g.getAttribute('position')
    for(let i=0;i<p.count;i++){
      parts.push(p.getX(i),p.getY(i),p.getZ(i))
      colours.push(c.r,c.g,c.b)
    }
    g.dispose()
  }
  const g=new T.BufferGeometry()
  const tip=minute?1.456:1.071,lily=minute?.973:.804
  const left=minute?
    [[.016,-.035],[.041,.17],[.023,lily-.13],[.076,lily-.114],
      [.145,lily-.071],[.103,lily-.023],[.051,lily],
      [.066,lily+.044],[.051,lily+.155],[.022,tip-.031],[.03,tip]]:
    [[.035,-.035],[.032,lily-.165],[.108,lily-.138],
      [.157,lily-.034],[.076,lily-.029],[.121,lily+.013],
      [.107,lily+.137],[.048,lily+.106],[.012,tip]]
  plate([...left,...left.slice().reverse().map(([x,y])=>[-x,y])],0xf4d080,.021)
  const end=minute?-.678:-.418
  const rear=0x191d2b
  plate([[-.011,0],[.011,0],[.009,end],[-.009,end]],rear,.011)
  if(minute){
    plate(Array.from({length:16},(_,i)=>[.086*Math.cos(tau*i/16),end+.086*Math.sin(tau*i/16)]),rear,.018)
  }else{
    plate([[0,end+.223],[-.128,end],[.128,end]],rear,.018)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(parts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.computeVertexNormals()
  return g
}

export function pointers(group){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=outgoingLight*.72+diffuseColor.rgb*.394;
      #include <opaque_fragment>`)
  }
  const hands=[true,false].map(minute=>{
    const mesh=new T.InstancedMesh(hand(minute),mat,4)
    mesh.name=minute?'Zvonice · minuty':'Zvonice · hodiny'
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
    return mesh
  })
  let previous
  const update=key=>{
    const angles=Object.hasOwn(reading,key)?reading[key]:reading.crown25
    if(previous===angles)return
    previous=angles
    for(const [j,mesh] of hands.entries()){
      const angle=angles[j]*tau/360,c=Math.cos(angle),s=Math.sin(angle)
      for(let i=0;i<4;i++){
        const a=compass+i*tau/4,u=Math.cos(a),v=Math.sin(a)
        const [x,y,z]=bell(i)(0,66.232,j?3.492:3.531)
        mesh.setMatrixAt(i,new T.Matrix4().set(
          c*v, s*v,u,x, -s,c,0,y, -c*u,-s*u,v,z, 0,0,0,1))
      }
      mesh.instanceMatrix.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  update()
  return update
}
