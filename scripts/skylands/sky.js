import * as T from 'three'
import {weather} from '../../web/skylands/sky-volume.js'
import {archipelago,islandsVertex} from '../../web/skylands/sky-ocean.js'
import {vertex,wisps,clouds,landShader} from '../../web/skylands/sky-shaders.js'
import {localMist} from './mist.js'
import {cloudWake} from '../../web/skylands/cloud-wake.js'

// Hold the far volume budget fixed throughout a shot. Near-field effects
// use the full geometry depth and are composited before shutter accumulation.
export function atmosphere(env,{w,h,options}){
 const banks=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType})
 const reflection=banks.clone()
 const world=new T.Scene(),distant=new T.Scene(),rect=new T.PlaneGeometry(2,2)
 const {craft,seconds,lightMix,sunDir}=env
 const sea=weather(false),cliffs=weather(true),ocean=archipelago()
 const wake=cloudWake(()=>1)
 const u={seconds,craft:{value:craft},sunDir:{value:sunDir},lightMix:{value:lightMix},...wake.uniforms,
  cameraMatrix:{value:null},unproject:{value:null},banks:{value:banks.texture},
  volumeOrigin:{value:null},volumeScale:{value:null},grain:{value:sea.detail},shape:{value:null},
  shelf:{value:ocean.shelf},water:{value:ocean.water}}
 function plane(scene,fragmentShader){
    const q=new T.Mesh(rect,new T.ShaderMaterial({vertexShader:vertex,fragmentShader,depthWrite:false,uniforms:u}))
    q.frustumCulled=false;q.renderOrder=-99;scene.add(q);return q
 }
 const terrain=new T.Mesh(ocean.terrain,new T.ShaderMaterial({vertexShader:islandsVertex,fragmentShader:landShader,uniforms:u}))
 world.add(terrain)
 const sun=plane(world,wisps
   .replace('gl_FragColor=vec4(behindBanks(coord,sky),1.);',`
     vec3 beyond=behindBanks(coord,sky);
     #ifdef ROOST
        // The low disc and its small aureole behind a thinned veil of cirrus.
        beyond+=vec3(4.1,2.64,1.08)*smoothstep(.99934,.99973,sun);
        beyond+=vec3(1.13,.49,.086)*pow(sun,239.);
     #endif
     gl_FragColor=vec4(beyond,1.);`)
   .replace('vec3 low=mix' ,`
      #ifdef HIGH
      float blue=smoothstep(-.04,.31,h);
      sky=mix(vec3(.75,.88,1.18),vec3(.015,.186,.947),pow(blue,.49));
      #endif
      vec3 low=mix`)
   .replace('vec3(3.8,2.97,1.81)*smoothstep(.99915,.99959,sun)',
    'vec3(11.,8.4,4.2)*smoothstep(.99935,.99949,sun)+vec3(1.24,.68,.23)*pow(sun,620.)'))
 const distantCloud=plane(distant,clouds
   .replace('float amount=(1.-alpha)*a;',`
     #ifdef HIGH
       scattering=mix(scattering,vec3(1.55,1.52,1.53),.185);
     #endif
     float amount=(1.-alpha)*a;`)
   .replace('i<116','i<195').replace('103.,116.','173.,195.')
   .replace('5.5,15.','3.7,12.').replace('.010*depth','.009*depth')
   .replace('vec3(.053,.032,.164)','vec3(.084,.048,.208)')
   .replace('vec3(.18,.08,.233)','vec3(.224,.118,.249)')
   .replace('vec3(2.28,.720,.16)','vec3(2.37,.86,.254)'))
 const mist=localMist(w,h,u,wake)
 function set(t){
   const v=t.canyon?cliffs:sea
   u.shape.value=v.shape;u.volumeOrigin.value=v.origin;u.volumeScale.value=v.scale
   for(const mesh of [sun,distantCloud]){
     mesh.material.defines=t.high?{SEA:1,HIGH:1}:t.landing?{ROOST:1}:t.canyon||t.water?{}:{SEA:1}
     mesh.material.needsUpdate=true
   }
   terrain.visible=!t.canyon
   mist.reset()
 }
 function draw(r,cam,s,mirror){
   const target=r.getRenderTarget()
   const fraction=mirror?.31:s.canyon?.53:.66
   const surface=mirror?reflection:banks
   surface.setSize(Math.round(w*fraction),Math.round(h*fraction))
   u.banks.value=surface.texture
   u.cameraMatrix.value=cam.matrixWorld
   u.unproject.value=cam.projectionMatrixInverse
   r.setRenderTarget(surface)
   r.render(distant,cam)
   r.setRenderTarget(target)
   r.render(world,cam)
 }
 return {set,draw,begin:mist.begin,tethers:mist.tethers}
}
