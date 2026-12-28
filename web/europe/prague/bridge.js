// Lantern proportions are measured against the ~1.1 m parapet in Alberto
// Rodríguez's photo. Their stations are snapped to the surveyed stonework.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// MHMP 2026-06-30. The three west approach lanterns continue on
// adjacent buildings and are built with the other wall lanterns.
import stations from '../lamps/bridge.json' with {type:'json'}

// Endpoints from the IPR summer aerial grid, height from upper points of
// the 2023 3D mesh. Seven upstream timber icebreakers, five inclined beams.
const wood = [
  [-124.5,-.5,-125.75,9.,2.48],[-94.,4.25,-95.,14.25,2.68],
  [-63.25,9.25,-64.75,17.5,2.35],[-33.25,14.,-34.,22.75,2.59],
  [-3.,19.5,-4.,27.75,2.50],[27.5,25.5,26.5,33.5,2.69],[57.75,31.25,56.5,39.25,2.49],
]

function makePierGeometry() {
  const parts = [], bands = []
  function timber(a,b,width,height=width) {
    const segment = new THREE.BoxGeometry(width,height,a.distanceTo(b))
    segment.lookAt(b.clone().sub(a))
    segment.translate(...a.clone().lerp(b,.5).toArray())
    parts.push(segment)
  }
  function log(a,b) {
    const axis = b.clone().sub(a)
    const angle = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.clone().normalize())
    const length = axis.length()
    const trunk = new THREE.CylinderGeometry(.246,.225,length,12)
    const uv = trunk.attributes.uv
    for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getY(i)*length/4.60,uv.getX(i)*2)
    trunk.applyQuaternion(angle)
    trunk.translate(...a.clone().lerp(b,.5).toArray())
    parts.push(trunk)
    for (const f of [.108,.602]) {
      const band = new THREE.CylinderGeometry(.254-.021*f,.254-.021*f,.052,12,1,true)
      band.applyQuaternion(angle)
      band.translate(...a.clone().lerp(b,f).toArray())
      bands.push(band)
    }
  }
  for (const [x,z,endX,endZ,y] of wood) {
    const d = new THREE.Vector3(endX-x,0,endZ-z).normalize()
    const t = new THREE.Vector3(d.z,0,-d.x)
    const high = new THREE.Vector3(x,y,z), low = new THREE.Vector3(endX,-.23,endZ)
    for (let k = -2; k <= 2; k++) {
      const a = high.clone().addScaledVector(t,k*.98)
      const b = low.clone().addScaledVector(t,k*.98).addScaledVector(d,-.38*Math.abs(k))
      log(a,b)
      for (const s of [.07,.49]) {
        const top = a.clone().lerp(b,s)
        timber(top,top.clone().setY(-.45),.29)
      }
    }
    for (const edge of [-1,1]) {
      for (const [h0,h1] of [[.41,.29],[.84,.58],[1.32,.86],[1.86,1.26]]) {
        const base = high.clone().addScaledVector(t,edge*1.96)
        const end = base.clone().addScaledVector(d,Math.min(3.65,(y-h0)*3.1))
        timber(base.setY(h0),end.setY(h1),.18,.15)
      }
    }
    for (const f of [.10,.47,.72]) {
      const center = high.clone().lerp(low,f)
      center.y -= .23
      timber(center.clone().addScaledVector(t,-2.23),center.clone().addScaledVector(t,2.23),.26)
    }
  }
  return [mergeGeometries(parts),mergeGeometries(bands)]
}

function lampGeometry() {
  const body = [
    [.19,0],[.19,.06],[.17,.07],[.16,.12],[.128,.14],[.128,.40],
    [.107,.47],[.114,.5],[.084,.54],[.067,1.66],[.105,1.68],[.09,1.73],
    [.058,1.78],[.048,1.94],[.108,2.02],[.132,2.03],[.132,2.075],[.145,2.10],
  ]
  const top = [
    [.29,2.63],[.293,2.665],[.23,2.69],[.204,2.726],[.18,2.77],
    [.135,2.8],[.113,2.825],[.103,2.86],[.055,2.89],[.049,2.94],[.02,2.98],[0,3.04],
  ]
  const ring = (row,steps) => new THREE.LatheGeometry(row.map(a => new THREE.Vector2(...a)),steps)
  const parts = [ring(body,12),ring(top,6)]
  for (let i=0;i<6;i++) {
    const brace = new THREE.CylinderGeometry(.016,.014,.565,5)
    brace.rotateX(.20)
    brace.translate(0,2.356,.195)
    brace.rotateY(Math.PI*i/3)
    parts.push(brace)
  }
  return mergeGeometries(parts)
}

export function bridgeDetails(meshes, profile, group, texture) {
  const positions = []
  const cap = meshes.cap.geometry
  const v = cap.attributes.position
  const ids = cap.index.array
  for (const [,x,registeredZ] of stations) {
    const next = profile.findIndex(a => a[0] > x)
    const [x0,z0,y0] = profile[next-1], [x1,z1,y1] = profile[next]
    const t = (x-x0)/(x1-x0)
    const center = THREE.MathUtils.lerp(z0,z1,t)
    const side=registeredZ>center
    let y = THREE.MathUtils.lerp(y0,y1,t) + 1.10
    let left = Infinity, right = -Infinity
    for (let i = 0; i < ids.length; i += 3) for (let e=0;e<3;e++) {
      const a=ids[i+e], b=ids[i+(e+1)%3]
      const d=(x-v.getX(a))/(v.getX(b)-v.getX(a))
      if (!(d>=0 && d<=1)) continue
      const z=THREE.MathUtils.lerp(v.getZ(a),v.getZ(b),d)
      if ((z>center)!==Boolean(side)) continue
      left=Math.min(left,z)
      right=Math.max(right,z)
      y=THREE.MathUtils.lerp(v.getY(a),v.getY(b),d)
    }
    // Keep the station along the bridge. The registered pole points
    // land as much as 1.5 m off the photographed cap at the two ends.
    // On the four flanks of the Crucifixion, prefer the closer rim.
    const z = left<=right ? Math.abs(right-left)<1.07 ? (left+right)*.5 :
      THREE.MathUtils.clamp(registeredZ,left+.155,right-.155) : registeredZ
    positions.push(new THREE.Vector3(x,y-.02,z))
  }

  const [logs, ironwork] = makePierGeometry()
  const timbers = new THREE.Mesh(logs,new THREE.MeshLambertMaterial({map:texture || null,color:texture ? 0xe4dccc : 0x867662}))
  const straps = new THREE.Mesh(ironwork,new THREE.MeshStandardMaterial({color:0x332e2a,roughness:.57,metalness:.33}))
  straps.name = 'Praha · Iron bands on cutwater timbers'
  group.add(straps)
  timbers.castShadow = timbers.receiveShadow = true
  timbers.name = 'Praha · upstream timber guards'
  group.add(timbers)
  const iron = new THREE.InstancedMesh(lampGeometry(),
    new THREE.MeshStandardMaterial({color:0x251f1a,metalness:.56,roughness:.49,side:THREE.DoubleSide}),positions.length)
  const panes = new THREE.InstancedMesh(new THREE.CylinderGeometry(.242,.14,.536,6,1,false).translate(0,2.36,0),
    new THREE.MeshStandardMaterial({color:0xd5caae,emissive:0xffc571,emissiveIntensity:.08,roughness:.31}),positions.length)
  const pointData = []
  const matrix = new THREE.Matrix4()
  positions.forEach((p,i) => {
    matrix.makeTranslation(p.x,p.y,p.z)
    iron.setMatrixAt(i,matrix)
    panes.setMatrixAt(i,matrix)
    pointData.push(p.x,p.y+2.36,p.z)
  })
  const wicks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.074,.057,.135,8).translate(0,2.487,0),
    new THREE.MeshBasicMaterial({color:0x919492}),positions.length)
  wicks.name='Praha · Welsbach mantles'
  positions.forEach((p,i)=>wicks.setMatrixAt(i,matrix.makeTranslation(p.x,p.y,p.z)))
  iron.name = 'Praha · Gas lamps · iron'
  iron.castShadow = true
  panes.name = 'Praha · Gas lamps · glass'
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pointData,3))
  const glow = new THREE.Points(geometry,new THREE.ShaderMaterial({
    uniforms:{ power:{value:0} },
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`
      void main() {
        vec4 p = modelViewMatrix * vec4(position,1.);
        p.xyz -= normalize(p.xyz)*.36;
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(1900.*projectionMatrix[1][1]/max(1.,-p.z),5.,136.);
      }
    `,
    fragmentShader:`
      uniform float power;
      void main() {
        float r=length(gl_PointCoord-.5);
        float k=exp(-19.*r)+.1*exp(-6.*r);
        gl_FragColor=vec4(1.,.59,.209,power*k);
      }
    `,
  }))
  glow.name = 'Praha · Lantern glow'
  panes.material.transparent=true
  panes.material.opacity=.48
  panes.material.depthWrite=false
  group.add(iron,panes,glow,wicks)
  function update(night) {
    const flame=THREE.MathUtils.smoothstep(night,.012,.47)
    wicks.material.color.setRGB(.18+4.22*flame,.153+3.29*flame,.114+1.624*flame)
    panes.material.opacity=.5+night*.245
    panes.material.emissiveIntensity=.027+3.61*THREE.MathUtils.smoothstep(night,.18,1)
    glow.material.uniforms.power.value=night*1.6
    glow.visible = night > .05
  }
  return { positions, update }
}
