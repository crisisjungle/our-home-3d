import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

const point=(x,y,z)=>new THREE.Vector3(x,z,-y);
const TAU=Math.PI*2;
const clamp=THREE.MathUtils.clamp;

function sounds(){
  let ctx,master,noise,muted=false;
  const loops=new Map();
  function unlock(){
    if(muted)return;
    try {
      if(!ctx && typeof AudioContext!=='undefined'){
        ctx=new AudioContext();
        master=ctx.createGain();
        master.connect(ctx.destination);
        const n=Math.floor(ctx.sampleRate*1.75);
        noise=ctx.createBuffer(1,n,ctx.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<n;i++) data[i]=Math.random()*2-1;
      }
      if(ctx?.state==='suspended') ctx.resume().catch(()=>{});
    }catch{}
  }
  function flow(id,on,hz,level,duration=0){
    if(!ctx||!noise)return;
    const old=loops.get(id);
    const now=ctx.currentTime;
    if(old){
      if(on && !duration) return;
      old.gain.gain.setTargetAtTime(0,now,.065);
      old.src.stop(now+.27);
      loops.delete(id);
    }
    if(!on)return;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    src.buffer=noise;src.loop=true;
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.65;
    gain.gain.value=.0001;
    gain.gain.setTargetAtTime(level,now,.05);
    src.connect(filter).connect(gain).connect(master);
    src.start();
    loops.set(id,{src,gain});
    src.onended=()=>{if(loops.get(id)?.src===src)loops.delete(id)};
    if(duration){
      filter.frequency.exponentialRampToValueAtTime(hz*.44,now+duration);
      gain.gain.setTargetAtTime(0,now+duration*.6,duration*.12);
      src.stop(now+duration);
    }
  }
  function mute(value){
    muted=!!value;
    if(master)master.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.012);
  }
  return {unlock,flow,mute};
}

// 物理碰撞体仅在操作发生时同步一次，接收端用相同转轴平滑插值。
function joint(api,obj,key,poseAt,duration){
  if(!obj)return {tick(){},toggle(){}};
  let progress=0;
  const rest=obj.initial?.clone() || obj.position.clone();
  const angle=obj.original?.clone() || obj.quaternion.clone();
  const model=obj.children[0];
  const original=model?.position.clone();
  const rotation=model?.quaternion.clone();
  function toggle(){
    const next=!api.state[key];
    const [position,q]=poseAt(Number(next),rest,angle);
    api.move(obj,position,q);
    api.set({[key]:next});
  }
  function tick(dt){
    if(!model)return;
    const want=api.state[key]?1:0;
    if(progress===want)return;
    progress=clamp(progress+Math.sign(want-progress)*dt/duration,0,1);
    if(progress===want){
      model.position.copy(original);
      model.quaternion.copy(rotation);
      return;
    }
    const t=progress*progress*(3-2*progress);
    const [position,q]=poseAt(t,rest,angle);
    const inv=obj.quaternion.clone().invert();
    model.quaternion.copy(inv).multiply(q).multiply(rotation);
    model.position.copy(original).applyQuaternion(q).add(position).sub(obj.position).applyQuaternion(inv);
  }
  return {toggle,tick};
}

function mirrorUnit(scene,cabinet,door,camera,self){
  const lamp=new THREE.PointLight(0xfff0dc,0,1.9,1.65);
  lamp.position.copy(point(3.773,4.126,1.953));
  scene.add(lamp);
  let mirror,glow;
  const at=new THREE.Vector3();
  cabinet?.traverse(o=>{
    if(o.material?.name==='glow'){
      o.material=o.material.clone();
      glow=o.material;
    }
  });
  let enabled=false;
  const cull=()=>{
    if(!mirror)return;
    const v=camera?.position;
    const nearby=!v||(v.x>2.19 && v.x<4.48 && v.z< -3.99 && v.z> -5.988 && v.y<2.53
      && v.distanceToSquared(mirror.getWorldPosition(at))<3.4225);
    mirror.visible=enabled&&nearby&&cabinet?.visible!==false;
  };
  const update=state=>{
    const lit=!!state.bathLamp;
    lamp.intensity=lit ? .72 : 0;
    if(glow)glow.emissiveIntensity=lit?2.4:.03;
    if(!mirror&&state.bathMirror){
      // The panel is only 2 mm behind the reflection. A positive clip bias
      // admits the backing into the virtual camera at oblique or wider views.
      mirror=new Reflector(new THREE.PlaneGeometry(.833,.754),{
        color:0x828486,textureWidth:512,textureHeight:416,clipBias:0,multisample:0,
      });
      mirror.camera.layers.enable(1);
      mirror.getRenderTarget().texture.type=THREE.UnsignedByteType;
      mirror.raycast=()=>{};
      // 第一人称只在镜像相机的这一次渲染中显示自己。
      const reflect=mirror.onBeforeRender;
      mirror.onBeforeRender=function(...args){
        const me=self?.();
        if(!me || me.visible)return reflect.apply(this,args);
        me.visible=true;
        try{return reflect.apply(this,args);}
        finally{me.visible=false;}
      };
      mirror.rotation.y=Math.PI;
      mirror.position.copy(point(3.773,3.936,1.553)).sub(door.initial);
      door.children[0].add(mirror);
    }
    enabled=!!state.bathMirror;
    cull();
  };
  return {update,cull};
}

function water(scene){
  const group=new THREE.Group();scene.add(group);
  const stamp=new THREE.Object3D();
  function instance(geometry,n,color,opacity){
    const out=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({
      color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide
    }),n);
    out.frustumCulled=false;out.raycast=()=>{};out.visible=false;
    out.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(out);return out;
  }
  function put(dst,i,x,y,z,sx,sy,sz,angle=0,tilt=0){
    stamp.position.set(x,z,-y);
    stamp.scale.set(sx,sz,sy);
    stamp.rotation.set(tilt,angle,0,'YXZ');
    stamp.updateMatrix();dst.setMatrixAt(i,stamp.matrix);
  }
  const tiny=new THREE.IcosahedronGeometry(1,0);
  const spray=instance(tiny,39*17,0xb4e1ff,.74);
  const splashes=instance(tiny,156,0xc7efff,.75);
  const trace=instance(new THREE.RingGeometry(.907,1,16),27,0xb7e2ef,.59);
  const streak=instance(tiny,65,0xc3efff,.8);
  const spin=instance(tiny,130,0xc0edff,.8);
  const jets=[];
  for(const [r,count] of [[.043,9],[.081,13],[.102,17]]){
    for(let i=0;i<count;i++)jets.push([r*Math.cos(TAU*i/count),r*Math.sin(TAU*i/count)]);
  }
  const stream=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    point(3.66,4.064,1.027),point(3.66,4.078,.994),point(3.66,4.104,.863),point(3.66,4.113,.709)
  ]),16,.0074,9,false),new THREE.MeshStandardMaterial({
    color:0x97dfff,transparent:true,depthWrite:false,roughness:.08,opacity:.65
  }));
  stream.visible=false;stream.raycast=()=>{};group.add(stream);

  return function simulate(shower,basin,elapsed,time){
    group.visible=shower||basin||elapsed<2.7;
    if(!group.visible)return;
    spray.visible=splashes.visible=trace.visible=shower;
    streak.visible=stream.visible=basin;
    spin.visible=elapsed<2.7;
    if(shower){
      for(let i=0;i<jets.length;i++){
        const [a,b]=jets[i];
        for(let j=0;j<17;j++){
          const t=(time*1.756+i*.723+j/17)%1;
          const fall=.286*t+.714*t*t;
          const spread=1+t*(1.43+.097*Math.sin(i+5*t));
          put(spray,i*17+j,2.648+a*spread,5.493+b*spread,2.116-2.094*fall,
            .0027,.0027,.026+.047*t,-Math.atan2(a,b),.146-.08*t);
        }
        for(let j=0;j<4;j++){
          const t=(time*4.1+.317*i+.25*j)%1;
          const k=i*2.3+j*1.71;
          put(splashes,i*4+j,2.648+a*2.4+.069*t*Math.cos(k),5.493+b*2.4+.069*t*Math.sin(k),
            .007+.186*t*(1-t),.003,.003,.008,k,t*.552);
        }
        if(i<27){
          const t=(time*1.93+i*.813)%1;
          put(trace,i,2.648+a*2.4,5.493+b*2.4,.005,.067*t,1,.067*t,0,-Math.PI/2);
        }
      }
      for(const o of [spray,splashes,trace])o.instanceMatrix.needsUpdate=true;
    }
    if(basin){
      for(let j=0;j<65;j++){
        const t=(time*4.15+.618*j)%1;
        if(j<18)put(streak,j,3.66+.004*Math.sin(j),4.064+.048*t,1.024-.169*t-.149*t*t,.003,.003,.012,0,.17);
        else put(streak,j,3.66+.076*t*Math.cos(j*5),4.114+.065*t*Math.sin(j*5),
          .709+.175*t*(1-t)+.013*t,.0026,.0026,.004);
      }
      streak.instanceMatrix.needsUpdate=true;
    }
    if(spin.visible){
      const amp=Math.min(1,(2.7-elapsed)*3);
      for(let i=0;i<130;i++){
        const f=(elapsed*1.23+i*.3681)%1,a=i*2.37+elapsed*6.86+f*4;
        const r=1-f*.6;
        put(spin,i,4.006+.138*r*Math.cos(a),5.027+.09*r*Math.sin(a),.35-.11*f+.009*Math.sin(i*5.9),
          .009*amp,.02*amp,.008*amp,a);
      }
      spin.instanceMatrix.needsUpdate=true;
    }
  };
}

export function setupBath(api){
  const find=name=>api.objects.find(o=>o?.userData.label===name);
  const audio=sounds(),simulate=water(api.scene);
  const showMirror=mirrorUnit(api.scene,find('浴室镜柜'),find('浴室镜门'),api.camera,()=>api.self?.());
  const door=joint(api,find('浴室移门'),'bathClosed',(t,p,q)=>{
    const v=p.clone();v.z+=.891*t;return [v,q];
  },.47);
  const pivot=point(4.249,5.027,.457);
  const lid=joint(api,find('马桶盖'),'bathLid',(t,p,q)=>{
    const rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,-1),Math.PI*.5*t);
    return [p.clone().sub(pivot).applyQuaternion(rotation).add(pivot),rotation.multiply(q)];
  },.345);
  let lastFlush=0,flushElapsed=3;
  function update(state){
    showMirror.update(state);
    audio.flow('bathShower',!!state.bathShower,2120,.048);
    audio.flow('bathBasin',!!state.bathBasin,1380,.037);
    if(state.bathFlush!==lastFlush){
      lastFlush=state.bathFlush;
      const age=(Date.now()-Number(lastFlush))/1000;
      if(age>=-.5&&age<2.7){
        flushElapsed=Math.max(0,age);
        audio.flow('flush',true,635,.115,2.7-flushElapsed);
      }else flushElapsed=3;
    }
  }
  function actions(o){
    const list=[],s=api.state;
    const add=(label,f,door=false)=>list.push({label,door,run:()=>{audio.unlock();f();}});
    const switcher=(key,on,off)=>add(s[key]?off:on,()=>api.set({[key]:!api.state[key]}));
    switch(o?.userData.label){
      case '浴室移门':
      case '浴室移门轨道':
        add(s.bathClosed?'拉开移门':'合上移门',()=>{door.toggle();audio.flow('door',true,923,.035,.445)},true);break;
      case '淋浴花洒':
        switcher('bathShower','打开花洒','关掉花洒');break;
      case '面盆龙头':
      case '一体式陶瓷面盆':
        switcher('bathBasin','打开龙头','关上龙头');break;
      case '马桶':
      case '马桶盖':
        add(s.bathLid?'盖上马桶盖':'掀开马桶盖',()=>{lid.toggle();audio.flow('lid',true,432,.056,.13)});
        add('冲水',()=>{api.set({bathFlush:Date.now()});api.toast('正在冲水')});break;
      case '浴室镜门':
      case '浴室镜柜':
        switcher('bathMirror','照镜子','关掉镜面反射');
        switcher('bathLamp','开镜前灯','关镜前灯');break;
    }
    return list;
  }
  update(api.state);
  return {
    actions,update,
    tick(dt,time){
      door.tick(dt);lid.tick(dt);showMirror.cull();
      flushElapsed+=dt;
      simulate(!!api.state.bathShower,!!api.state.bathBasin,flushElapsed,time);
    },
    mute:audio.mute
  };
}
