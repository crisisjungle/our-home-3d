import * as T from 'three'
import {cloudGrain} from './sky-volume.js'
import {cloudBanks} from './cloud-mist.js'

// Local flight coordinates, in metres. Run the first urban bank across
// the boulevard before the tall block. Leave the lighthouse, lake jetty
// and the view of Kirkjufell from the apartment unobstructed.
const banks={
  real:[
    [13,49,81,44,19,20,.55],[124,82,147,66,17,47,.43],
    [-130,107,46,43,19,63,.49],[34,97,-184,74,22,47,.55]
  ],
  city:[
    [7,50,119,63,18,28,.61],[108,82,165,45,19,44,.51],
    [-148,76,-39,54,24,66,.56],[14,47,-139,56,18,32,.43]
  ],
  coast:[
    [-5,48,130,66,18,29,.6],[-129,68,83,39,23,63,.58],
    [124,42,-109,73,15,41,.48],[60,96,178,67,24,52,.53]
  ],
  alpine:[
    [18,50,116,63,19,24,.55],[-107,65,69,51,19,51,.52],
    [121,87,183,64,21,52,.57],[-54,105,-145,70,21,53,.59]
  ],
  iceland:[
    [-320,26,8,58,18,86,.39],[-485,53,370,85,24,60,.42],
    [197,277,601,108,36,98,.46],[-1121,166,1506,155,37,86,.4]
  ]
}
const home=new T.Vector3(2.7,0,-.5),up=new T.Vector3(0,1,0)

// Keep each destination's own sky, sun and fog. Only the suspended banks,
// their wake and the fog between the external camera and the craft are new.
export function localClouds(id,world,base,origin){
  const ice=id==='iceland',coast=id==='coast'
  const root=new T.Group()
  root.name='航道低云'
  if(ice)root.position.copy(origin||world.craft)
  else root.position.y=base
  const lightMix=world.lightMix||new T.Vector3(coast?.55:1,coast?.45:0,0)
  const sun=world.sunDir||new T.Vector3(1,coast?.17:.49,id==='alpine'?-.78:.68).normalize()
  const seconds={value:0},grain=cloudGrain()
  const uniforms={seconds,grain:{value:grain},lightMix:{value:lightMix},sunDir:{value:sun}}
  const clouds=cloudBanks(root,uniforms,banks[id],null,ice?650:430)
  root.traverse(m=>m.layers.enable(4))
  root.visible=false
  const parent=ice?world.scene:world.group
  parent.add(root)

  const veil=new T.Vector2(),offset=new T.Vector3()
  function attenuation(f,height){
    const dx=offset.x,dy=offset.y-height,dz=offset.z
    let integral=0
    for(let i=0;i<8;i++){
      const k=(i+.5)/8
      integral+=clouds.mistAt(f.x+dx*k,f.alt+height+dy*k,f.z+dz*k)
    }
    return Math.min(.52,1-Math.exp(-.017*integral*Math.hypot(dx,dy,dz)/8))*(1-.75*lightMix.z)
  }
  function tick(dt,f,camera){
    root.visible=!!f.active
    if(f.active)seconds.value+=dt
    clouds.tick(dt,f)
    if(!f.active||!f.external||f.cockpit||!camera)veil.set(0,0)
    else{
      offset.copy(camera.position).sub(home).applyAxisAngle(up,f.yaw)
      veil.set(attenuation(f,4),attenuation(f,22))
    }
  }
  function dispose(){
    root.removeFromParent()
    clouds.dispose()
    grain.dispose()
    veil.set(0,0)
  }
  return {tick,field:clouds.field,coverageAt:clouds.coverageAt,dispose,veil}
}
