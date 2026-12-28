import * as T from 'three'
import {workshop,line,tau} from '../inside/stone.js'
import {x0,z0,y0,yaw} from './grade.js'
import {square} from './square.js'
import {doors} from './portals.js'
import info from './windows.json'
import atlas from './front.webp'
import gable from './upper.webp'
import {upperFront} from './fronton.js'
import cast from './sculpture.bin'

// Main west portal of Kostel sv. Mikuláše, Prague. Flanking masonry and
// cornice returns use horizontal profiles of the oblique IPR survey.
const profile=[[0,.368],[1.78,.389],[3.232,.85],[3.79,1.03],[4.91,1.076],[6.239,1.112],[6.782,1.014],[7.279,.927],[8.227,.849],[9.41,.793],[10.68,.77],[12.125,.78],[13.387,.908],[14.733,1.129],[15.554,1.221],[15.73,1.233]]
function widthAt(x){
  const a=Math.abs(x)
  for(let i=1;i<profile.length;i++){
    const [t,z]=profile[i]
    if(a<=t){
      const [l,d]=profile[i-1]
      return d+(z-d)*(a-l)/(t-l)
    }
  }
  return 1.26
}
const topDepth=x=>widthAt(x)+.452+(Math.abs(x)>7?0:.814*(1-(x/7)**2))+.587*Math.exp(-((Math.abs(x)-4.18)**2)/4.1)
export async function westFront(prague){
  const group=new T.Group(),loader=new T.TextureLoader()
  group.name='Malá Strana · západní průčelí'
  group.position.set(x0,y0,z0);group.rotation.y=-Math.PI/2-yaw
  const [map,facade]=await Promise.all([loader.loadAsync(atlas),loader.loadAsync(gable)])
  facade.colorSpace=T.SRGBColorSpace;facade.anisotropy=6
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=6
  const fabric=new T.MeshStandardMaterial({map,side:T.DoubleSide,vertexColors:true,roughness:.91})
  // The original portal atlas contains the actual granite noses stacked
  // one above the other. Repeat the plain band of one stone in metres so
  // the long treads can share one texture even through the curved ends.
  const granite=fabric.clone(),stone=document.createElement('canvas')
  const [x,y,w]=info.regions.step
  stone.width=w-14;stone.height=24
  const surface=stone.getContext('2d')
  surface.drawImage(map.image,x+7,y+45,stone.width,12,0,0,stone.width,12)
  surface.drawImage(map.image,x+7,y+103,stone.width,12,0,12,stone.width,12)
  granite.map=new T.CanvasTexture(stone)
  granite.map.colorSpace=T.SRGBColorSpace
  granite.map.wrapS=granite.map.wrapT=T.MirroredRepeatWrapping
  granite.map.anisotropy=6
  const rock=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.85})
  const iron=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,color:0x474139,metalness:.52,roughness:.65})
  const upper=fabric.clone();upper.map=facade
  const lamp=rock.clone();lamp.emissive.set(0xffb65e)
  const night={value:0}
  for(const material of [rock,fabric,upper,granite]){
    material.onBeforeCompile=shader=>{
      shader.uniforms.prahaBlue=night
      shader.fragmentShader='uniform float prahaBlue;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight = outgoingLight * mix(vec3(.669,.682,.717),vec3(.95,.98,1.),prahaBlue)
        + diffuseColor.rgb*mix(vec3(.114,.118,.135),vec3(.392,.20,.075),prahaBlue);
      #include <opaque_fragment>`)
    }
  }
  group.update=blue=>{night.value=blue;lamp.emissiveIntensity=blue*2.5}
  const k=workshop({fabric,rock,iron,upper,lamp,granite},group.name)
  const face=(key,n,m,fn,cut=false)=>{
    const [x,y,w,h]=info.regions[key]
    k.grid('fabric',n,m,(u,v)=>{
      const [a,b,c,s=u,t=v,l=1]=fn(u,v)
      return [a,b,c,(x+w*s)/info.w,1-(y+h*(1-t))/info.h,l]
    },0xffffff,cut)
  }
  const plate=(key,x,y,d,w,h,g=1)=>face(key,1,1,(u,v)=>[x+(u-.5)*w,y+v*h,d,u,v,g])
  function relief(key,x,y,d,h,depth,g=1){
    const [pos,w,m]=info.dims[key]
    for(const s of [1,-1])face(key,w-1,m-1,(u,v)=>{
      const z=cast[pos+Math.round(u*(w-1))+Math.round(v*(m-1))*w]/255
      return [x+h*w/m*(u-.5),y+v*h,d+s*z*depth,u,v,z?g*(.699+.397*z):0]
    },true)
  }
  // Return the shell well behind the architrave to meet all retained
  // triangles along the stone entablature at survey level 29.6.
  k.box('rock',0,-4,-1.41,31.33,15.27,2.735,0xbeb4a6)
  for(const sign of [-1,1]){
    for(let i=1;i<profile.length;i++){
      const [a,d]=profile[i-1],[b,q]=profile[i]
      face('stone',1,2,(u,v)=>[sign*(a+(b-a)*u),-1.16+11.91*v,d+(q-d)*u,u,v,.968])
      face('base',1,1,(u,v)=>[sign*(a+(b-a)*u),-3.25+4.052*v,d+(q-d)*u+.01,u,v,.834])
    }
    const end=sign>0?15.47:15.62
    const far=sign>0?1.231:1.992
    k.box('rock',sign*(end-.22),-3.5,.095,.476,14.78,far*2-.088,0xbdb3a3)
    for(const [x,d,wide] of [[7.336,1.112,1.106],[14.779,1.246,1.164]]){
      const X=x*sign
      k.box('rock',X,-2,d-.388,wide,12.55,1.124,0xbfb5a6)
      plate('pier',X,.755,d+.181,wide,7.596,1.034)
      k.box('rock',X,-2,d-.308,wide+.184,2.769,1.238,0xb3a890)
      plate('base',X,-1.24,d+.317,wide+.18,1.971,.927)
      for(const [dy,w,depth] of [[.763,.233,.331],[.87,.156,.284],[8.294,.166,.271],[8.424,.238,.358],[8.972,.286,.463],[9.22,.14,.34],[9.578,.214,.29]]){
        k.box('rock',X,dy,d+.03,wide+w,.094,depth*1.76,0xc7b8a3)
      }
      plate('cap',X,8.42,d+.368,wide+.209,.73,1.16)
    }
    const shaft=(x,d)=>{
      k.box('rock',x,-2.15,d-.246,1.334,2.872,1.62,0xb0a391)
      for(const y of [-1.087,-.464,.152]){
        plate('base',x,y,d+.57,1.329,.614,.943)
        k.box('rock',x,y-.008,d+.569,1.33,.014,.012,0x83776e)
      }
      k.lathe('rock',x,d,[[.653,.664],[.74,.664],[.766,.59],[.81,.59],[.88,.606],[.932,.582],[.96,.522],[1.033,.517],[1.055,.461]],19,0xb8ab96)
      face('flute',31,5,(u,v)=>{
        const a=tau*u,r=.458-.073*v+.019*Math.sin(Math.PI*v)
        return [x+Math.sin(a)*r,1.052+7.304*v,d+r*Math.cos(a),.13+Math.abs(((4*u)%2)-1)*.704,v,1.18]
      })
      k.lathe('rock',x,d,[[8.331,.384],[8.389,.437],[8.459,.43],[8.55,.385],[8.95,.529],[9.07,.548]],22,0xb6a88e)
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a)
        face('cap',7,1,(u,v)=>{
          const b=(u-.5)*1.125,D=.485-.04*Math.cos(u*tau)
          return [x+ca*b+sa*D,8.379+v*.707,d-sa*b+ca*D,u,v,1.146]
        })
        for(const dir of [-1,1]){
          k.rib('rock',line(20,t=>{
            const theta=t*tau*1.39,r=.176*(1-t)+.032
            const b=dir*(.41+.88*r*Math.cos(theta))
            return [x+ca*b+sa*.519,8.8+r*Math.sin(theta),d-sa*b+ca*.519]
          }),.033,0xbeaf9b,5)
        }
      }
      k.box('rock',x,9.08,d,1.269,.415,1.11,0xb8ac96)
      for(const h of [9.11,9.413,9.808])k.box('rock',x,h,d,1.355,.084,1.343,0xc1b49e)
    }
    shaft(sign*4.62,1.707)
    shaft(sign*5.965,1.421)
    k.box('rock',sign*5.172,9.27,.876,2.802,1.324,1.831,0xbbae99)
    for(const x of [1.666,3.249]){
      // Curved corbels under the balcony.
      const outline=[[9.34,.333],[9.5,1.055],[9.782,1.125],[10.001,1.564],[10.206,1.93],[10.29,2.36]]
      for(let j=1;j<outline.length;j++){
        const [a,d]=outline[j-1],[b,q]=outline[j],X=x*sign
        k.quad('rock',[X-.363,a,d],[X+.363,a,d],[X+.363,b,q],[X-.363,b,q],0xbab09f)
        for(const dir of [-1,1]){
          const xx=X+dir*.361
          k.quad('rock',[xx,a,0],[xx,a,d],[xx,b,q],[xx,b,0],0x9f9584)
        }
      }
    }
  }
  doors({k,face,plate,relief})
  const cornice=[[9.987,-.218,.69],[10.109,-.195,.87],[10.175,-.104,.75],[10.244,-.044,.95],[10.291,.19,.79],[10.382,.206,1.07],[10.424,.112,1],[10.513,.108,.94],[10.537,.056,.97],[10.767,.209,.997],[10.885,.283,1.15],[11.058,.446,1.05],[11.201,.418,.865]]
  for(let j=1;j<cornice.length;j++){
    const [y,z,l]=cornice[j-1],[Y,Z,L]=cornice[j]
    for(let k=0;k<16;k++)face('base',9,1,(u,v)=>{
      const x=(k+u-8)*1.964
      return [x,y+(Y-y)*v,topDepth(x)+z+(Z-z)*v,u,v,l+(L-l)*v]
    })
  }
  for(const h of [9.987,11.201])k.grid('rock',163,1,(u,v)=>{
    const x=15.71*(2*u-1)
    return [x,h,-1.005+(topDepth(x)+(h>11?1.424:.788))*v]
  },0xb4a893)
  for(const side of [-1,1]){
    for(let j=1;j<cornice.length;j++){
      const [y,z]=cornice[j-1],[Y,Z]=cornice[j]
      const a=side*15.71,D=topDepth(a)
      k.quad('rock',[a,y,-.749],[a,y,D+z],[a,Y,D+Z],[a,Y,-.749],0xb7ac9d)
    }
  }
  // Four different silhouettes along the balcony, after Chabe01's close-up.
  const saints=[[-5.952,'mitre',2.726],[-4.582,'pontiff',2.796],[4.584,'book',2.609],[5.955,'crook',2.811]]
  for(const [x,name,h] of saints){
    const d=topDepth(x)-.165
    k.box('rock',x,11.138,d,.869,1.25,.834,0xb7ae9d)
    k.box('rock',x,12.297,d,.93,.182,.89,0xa69d8f)
    relief(name,x,12.429,d,h,.448,1.078)
    if(name!=='book'){
      const s=x< -5?-1:1,u=x+s*.469,r=d+.253,Y=12.433+h*.889
      k.rib('rock',[[u-s*.236,12.391,r],[u,Y,r]],.019,0xd7ae55)
      if(name==='pontiff'){
        for(let j=0;j<3;j++)k.box('rock',u,Y-j*.185,r,.303+j*.081,.033,.043,0xdfb64f)
        k.box('rock',u,Y-.037,r,.047,.226,.046,0xdfb64f)
      }else k.rib('rock',line(23,t=>[u+s*(.095-(.096-.04*t)*Math.cos(t*tau)),Y+.115*Math.sin(t*tau),r]),.026,0xdfb64f,5)
    }
  }
  upperFront({k,relief,topDepth})
  square({k,face,prague})
  k.finish(group)
  group.children.forEach(o=>o.receiveShadow=o.castShadow=true)
  return group
}
