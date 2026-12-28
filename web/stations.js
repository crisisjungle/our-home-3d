// 双人工作区、冰箱和厨房。模型采用右手 Z 向上，Three.js 场景 Y 向上。
import * as THREE from 'three';
import {shelfContact} from './chilled.js';
import {laundry} from './drying.js';
import {setupMicrowave,microwaveTime} from './microwave.js';

const vec = (x,y,z) => new THREE.Vector3(x,z,-y);
const nameOf = o => o?.userData?.label || '';
const yAxis = new THREE.Vector3(0,1,0);
const clamp = THREE.MathUtils.clamp;
const TAU = 2*Math.PI;

// 短提示音、炒菜声和流水声均在本地合成。显式操作前不会创建音频上下文。
function sounds(){
  let ctx, noise, master, muted=false;
  const loops = new Map();
  function activate(){
    try {
      if (!ctx && typeof AudioContext !== 'undefined') {
        ctx = new AudioContext();
        master=ctx.createGain();
        master.gain.value=muted?0:1;
        master.connect(ctx.destination);
      }
      if (ctx?.state === 'suspended') ctx.resume().catch(()=>{});
    } catch { /* 禁用声音仍可操作 */ }
  }
  function tone(hz=620, seconds=.11, wait=0){
    if (!ctx) return;
    const at=ctx.currentTime+wait;
    const osc=ctx.createOscillator(), amp=ctx.createGain();
    osc.frequency.value=hz;
    amp.gain.setValueAtTime(.0001,at);
    amp.gain.exponentialRampToValueAtTime(.026,at+.006);
    amp.gain.exponentialRampToValueAtTime(.0001,at+seconds);
    osc.connect(amp).connect(master);
    osc.start(at); osc.stop(at+seconds+.01);
  }
  function loop(key,on,freq,vol){
    if (!ctx || loops.has(key)===on) return;
    if (!on){
      const {src,amp}=loops.get(key);
      amp.gain.setTargetAtTime(0,ctx.currentTime,.03);
      src.stop(ctx.currentTime+.2); loops.delete(key);
      return;
    }
    if (!noise){
      noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const d=noise.getChannelData(0);
      for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    }
    const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), amp=ctx.createGain();
    src.buffer=noise;src.loop=true;
    filter.type='bandpass'; filter.frequency.value=freq; filter.Q.value=.58;
    amp.gain.value=.0001; amp.gain.setTargetAtTime(vol,ctx.currentTime,.06);
    src.connect(filter).connect(amp).connect(master);
    src.start(); loops.set(key,{src,amp});
  }
  function mute(value){
    muted=!!value;
    if(master)master.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.009);
  }
  return {activate,tone,loop,mute};
}

function fx(parent,child,position){
  child.raycast=()=>{};
  if(position) child.position.copy(position);
  parent.add(child);
  return child;
}
function shape(parent,geometry,color,position,lit=false){
  const material=lit ? new THREE.MeshBasicMaterial({color}) :
    new THREE.MeshStandardMaterial({color,roughness:.48});
  return fx(parent,new THREE.Mesh(geometry,material),position);
}
function glow(parent,pos,color,r=.005){
  return shape(parent,new THREE.SphereGeometry(r,10,7),color,pos,true);
}
function mistTexture(){
  const n=32, data=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=((i%n)+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
    data[4*i]=data[4*i+1]=data[4*i+2]=255;
    data[4*i+3]=255*Math.max(0,1-x*x-y*y)**2;
  }
  const t=new THREE.DataTexture(data,n,n);t.needsUpdate=true;t.magFilter=THREE.LinearFilter;
  return t;
}
function steam(parent,map){
  const wisps=Array.from({length:8},()=>fx(parent,new THREE.Sprite(
    new THREE.SpriteMaterial({map,color:0xffffff,transparent:true,depthWrite:false})
  )));
  return (time,amount)=>{
    for(let i=0;i<wisps.length;i++){
      const s=wisps[i];s.visible=amount>.01;
      if(!s.visible) continue;
      const f=(i*.137+time*.66)%1;
      s.position.set(.049*Math.sin(i*6.8+f*3),.063+f*.255,.038*Math.cos(i*2.4+f*2));
      s.material.opacity=.29*amount*Math.sin(Math.PI*f);
      s.scale.setScalar(.092+.071*f);
    }
  };
}

// 食材切块、受热变色、翻炒、盛盘使用共享几何体。每口锅只增加两类实例。
const palette={
  '小葱':[0x8cc561,0x508542],
  '番茄':[0xf24425,0x9e3122],
  '鸡蛋':[0xffedb1,0xffb738],
  '小白菜':[0x92c753,0x437c2d],
  '胡萝卜':[0xff9729,0xca5b18],
  '纸盒牛奶':[0xfffaf0,0xffe6c7],
  '橙子':[0xffc142,0xea7c18],
  '白米':[0xf7f3de,0xffffed]
};
const foodType=s => String(s).replace(/ \d+$/,'');
const ingredient=s => Object.hasOwn(palette,foodType(s)) && s!=='白米';
function dish(parent,radius,soup=false){
  const bits=fx(parent,new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({roughness:.33}),60
  ));
  bits.frustumCulled=false;
  const broth=shape(parent,new THREE.CylinderGeometry(radius,radius*.8,.045,32),0xc58645);
  broth.material.transparent=true;broth.material.opacity=.81;
  const stamp=new THREE.Object3D(),color=new THREE.Color(),warm=new THREE.Color();
  let last='';
  return (foods,progress,stir,time,season='')=>{
    bits.visible=foods.length>0;
    broth.visible=soup&&bits.visible;
    if(!bits.visible)return;
    const sign=foods.join()+':'+season+':'+Math.round(progress*25)+(stir?':'+Math.floor(time*15):'');
    if(last===sign)return;
    last=sign;
    broth.material.color.set(foods.includes('白米')?0xf6f0e4:0xab6120);
    bits.count=foods.includes('白米')?60:Math.min(24+foods.length*11,60);
    const size=radius*.18;
    for(let i=0;i<bits.count;i++){
      const key=foodType(foods[i%foods.length]);
      const [raw,hot]=palette[key]||palette['白米'];
      const angle=i*2.39996+(stir?time*(.78+.15*Math.sin(i)):0);
      const r=radius*Math.sqrt((i+.5)/bits.count)*.87;
      const leaf=key==='小白菜', rice=key==='白米';
      color.set(leaf&&i%4===0?0xe3ebad:raw).lerp(warm.set(hot),progress*.82);
      if(season&&i%3===0){
        const tint=/辣椒|红/.test(season)?0xd2432a:/酱油|胡椒|酱料/.test(season)?0x8c4624:0xfedd9f;
        color.lerp(warm.set(tint),.41);
      }
      color.multiplyScalar(.92+.16*Math.sin(4*i));
      bits.setColorAt(i,color);
      stamp.position.set(r*Math.cos(angle),(soup?.024:.008)+.022*(1-r/radius)+
        .004*Math.sin(i*1.15)+(stir?.044*Math.max(0,Math.sin(time*7+i))**5:0),r*Math.sin(angle));
      stamp.rotation.set(i*.63,angle,i*1.17);
      stamp.scale.set(leaf?1.68:1,rice?.53:(leaf?.22:.78),.66);
      stamp.scale.multiplyScalar(size*(.95+.32*Math.sin(7*i)));
      stamp.updateMatrix();bits.setMatrixAt(i,stamp.matrix);
    }
    bits.instanceMatrix.needsUpdate=true;bits.instanceColor.needsUpdate=true;
  };
}

function tapFlow(scene){
  const water=fx(scene,new THREE.Group(),vec(.312,-.63,1.017));
  const path=new THREE.CatmullRomCurve3([vec(0,0,0),vec(0,-.035,-.059),vec(.008,-.087,-.175),vec(.018,-.13,-.333)]);
  const jet=shape(water,new THREE.TubeGeometry(path,20,.0085,9,false),0xa9dfff);
  jet.material.transparent=true;jet.material.opacity=.55;
  jet.material.roughness=.13;jet.material.depthWrite=false;
  const drops=fx(water,new THREE.InstancedMesh(new THREE.SphereGeometry(.003,6,4),new THREE.MeshBasicMaterial({color:0xd4f2ff}),33));
  const stamp=new THREE.Object3D();
  return (on,time)=>{
    water.visible=!!on;
    if(!on)return;
    for(let i=0;i<33;i++){
      const f=(time*3.7+i*.176)%1;
      if(i<13){
        stamp.position.copy(path.getPoint(f));
        stamp.position.x+=.007*Math.cos(i*6.94);
        stamp.scale.set(1,2.1,1);
      } else {
        stamp.position.set(.018+.081*f*Math.cos(i*4),-.333+.132*f*(1-f),.13+.081*f*Math.sin(i*4));
        stamp.scale.setScalar(1-f*.76);
      }
      stamp.updateMatrix();drops.setMatrixAt(i,stamp.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  };
}


// 菜谱只供游戏。食材和烹饪时长为互动设计。
const burners=[
  {key:'wok',label:'木柄深炒锅',title:'炒锅',side:'左灶',center:vec(.306,-2.744,1.012),r:.113,sec:6},
  {key:'soup',label:'奶白色小汤锅',title:'汤锅',side:'右灶',center:vec(.306,-2.298,1.027),r:.09,sec:7}
];
const servings=[
  {key:'plate',label:'白瓷餐盘',title:'餐盘',center:vec(.481,-1.919,.879),r:.081},
  {key:'bowl',label:'青边饭碗',title:'饭碗',center:vec(.457,-1.119,.924),r:.051}
];
const cooling='冰箱冷藏门', fridge='双门冰箱';
const spice=/^(白糖罐|辣椒面罐|盐罐|胡椒罐|黄盖调料瓶|棕色酱料罐|蓝边调料盒|红黄调味袋|粉盖玻璃油瓶|蓝盖酱油瓶|小香料罐|红白调料小包装)$/;
const edible=/^(番茄|橙子|纸盒牛奶)/;
const cutlery=/^(餐筷|竹筷|瓷汤匙|木饭勺)/;
const cookware=/^(锅铲|长柄漏勺|橘柄小勺|木饭勺|透明锅盖)/;
const drink=/^(门架 · |玻璃水杯|床头柜 · 玻璃水杯|白色马克杯|粉色渐变吸管杯|透明水杯|薄荷绿随手杯|纯净水瓶|梯架 · 透明玻璃杯|陶杯与茶水)/;
const washerName='滚筒洗衣机';
const magnets=/磁贴/;
const temps=[
  {key:'rice',label:'白色电饭煲',sec:9,center:vec(.209,-1.448,1.039),title:'煮饭'},
  {key:'kettle',label:'透明电水壶',sec:7,center:vec(.209,.847,1.065),title:'烧水'},
  {key:'wave',label:'奶油白微波炉',sec:microwaveTime,center:vec(.606,.237,1.805),title:'加热'},
  {key:'wash',label:'滚筒洗衣机',sec:26,center:vec(.732,-4.466,.435),title:'洗衣'}
];
const monitors=['银色笔记本电脑','深蓝笔记本电脑','扩展显示器 · 内侧','扩展显示器 · 斜角'];
const chairs={'白色工作转椅':'小花绒毯','奶油色宽扶手转椅':'咖啡色外套'};
function recipe(items,key){
  const kinds=[...new Set(items.map(foodType))];
  const name=kinds.length===2&&kinds.includes('鸡蛋')&&kinds.includes('番茄')
    ? '番茄炒蛋' : kinds.length>2 ? '什锦小炒' : kinds.join('、');
  return key==='soup' ? kinds.join('')+'汤' : name;
}
const foods = record => Array.isArray(record?.foods) ? record.foods.filter(
  x=>typeof x==='string'&&(ingredient(x)||x==='白米')).slice(0,6) : [];
const timer=(ms,sec)=>clamp((Date.now()-ms)/(1000*sec),0,1);
export function setupStations(api){
  const {objects,scene,toast,move}=api;
  const sound=sounds(), mist=mistTexture();
  const dict = new Map(objects.map(o=>[nameOf(o),o]));
  const by=name=>dict.get(name);
  const homes=new Map(objects.map(o=>[o,(o.initial||o.position).clone()]));
  const initial=o=>homes.get(o);
  const inObject=(o,pt)=>pt.clone().sub(initial(o)).applyQuaternion(o.quaternion).add(o.position);
  const foodObjects=objects.filter(o=>ingredient(nameOf(o)));
  const garments=objects.filter(o=>o.userData.kg&&laundry.test(nameOf(o)));
  const load=()=>garments.filter(o=>state['load'+o.userData.id]);
  const door=by(cooling), body=by(fridge), hinge=vec(.627,.59,1.09);
  const tray=by('鸡蛋托'),freezer=by('冰箱冷冻门');
  const eggs=foodObjects.filter(o=>nameOf(o).startsWith('鸡蛋 '));
  const contacts=shelfContact(body,[tray,...foodObjects.filter(o=>!eggs.includes(o))]);
  const stickers=objects.filter(o=>magnets.test(nameOf(o))||nameOf(o).startsWith('门架 · '));
  const angle=new THREE.Quaternion().setFromAxisAngle(yAxis,Math.PI/2);
  const faucet=tapFlow(scene);
  let state=api.state||{}, latestOpen=!!state.fridgeOpen, flip=null;
  const key=f=>'used'+f.userData.id;
  const initAt=(source,position)=>{
    const o=by(source);
    if(!o)return fx(scene,new THREE.Group(),position);
    return fx(o,new THREE.Group(),position.clone().sub(initial(o)));
  };
  function attached(o,source,tolerance=.07){
    return !!o&&!!source&&o.position.distanceTo(inObject(source,initial(o)))<tolerance;
  }
  const frozen=o=>/^冷冻食品袋 /.test(nameOf(o))&&attached(o,body,.084);
  const insideFridge=o=>(foodObjects.includes(o)||o===by('鸡蛋托'))&&attached(o,body,.084)||
    nameOf(o).startsWith('门架 · ')&&attached(o,door,.018);
  function family(o){
    const s=nameOf(o);
    if(Object.hasOwn(chairs,s)){
      const blanket=by(chairs[s]);
      return attached(blanket,o,.22)?[blanket]:[];
    }
    if(o===tray)return eggs.filter(egg=>egg.visible&&attached(egg,tray,.012));
    if(o===microwave.oven)return microwave.family();
    if(!body||!door)return [];
    if(o===body||o===door){
      const inside=foodObjects.filter(f=>!state[key(f)]&&attached(f,body,.082));
      const stack=attached(microwave.oven,body)?microwave.family():[];
      return [o===door?body:door,...stack,...stickers.filter(m=>attached(m,door,.018)),...inside,
        ...['侧门圆吸钩','薄荷绿开瓶器','鸡蛋托','冷冻食品袋 1','冷冻食品袋 2','冷冻食品袋 3','冷冻食品袋 4','奶油白微波炉'].map(by).filter(q=>attached(q,body))];
    }
    return [];
  }

  function doorPose(o,rotation){
    const p=initial(o).clone().sub(hinge).applyQuaternion(rotation).add(hinge);
    return [inObject(body,p),body.quaternion.clone().multiply(rotation)];
  }
  function returnCold(o,h){
    if(!o||!h||o===h)return;
    const bag=/^冷冻食品袋 /.test(nameOf(h));
    const drink=nameOf(h).startsWith('门架 · ');
    const egg=eggs.includes(h);
    if(!bag&&!drink&&h!==tray&&!foodObjects.includes(h))return;
    const onTray=egg&&tray.visible&&(o===tray||eggs.includes(o)&&attached(o,tray,.012));
    if(!onTray&&o!==body&&o!==door&&o!==freezer&&!insideFridge(o)&&!frozen(o))return;
    const patch=api.fixtures.panels.get(freezer);
    const closed=bag?!state[patch.key]:!state.fridgeOpen&&!(onTray&&!insideFridge(tray));
    const label=bag?'放回冷冻室':drink?'放回门架':egg?'放回蛋托':'放回冷藏室';
    if(closed)return {label:bag?'先开冷冻门':'先开冷藏门',space:true,run:()=>toast('先打开相应的冰箱门')};
    if(egg&&!onTray&&!attached(tray,body,.014))return {label:'请对准蛋托',space:true,run:()=>toast('蛋托不在冰箱里，先找到蛋托')};
    return {label,space:true,run:()=>{
      if(api.held()!==h)return;
      if(flip)swingFrame(.42);
      const riders=h===tray?family(tray):[];
      api.release();
      restore(h);
      for(const k of riders)restore(k);
      toast(h.name+' 已'+label);
    }};
  }
  function swing(){
    if(!body||!door)return;
    if(flip)swingFrame(.42);
    const open=!state.fridgeOpen;
    const next=open?angle:new THREE.Quaternion();
    const group=[door,...stickers.filter(o=>attached(o,door,.018))];
    if(group.includes(api.held())||api.held()===body)api.release();
    for(const o of group) move(o,...doorPose(o,next));
    api.set({fridgeOpen:open});
    sound.tone(open?185:133,.18);
    toast(open?'冷藏门已打开，拿一份食材去锅边吧':'已关好冰箱');
  }
  // 物理和网络只提交一次最终姿态，显示时沿门轴插值。
  function swingFrame(dt){
    if(!flip)return;
    flip.t=Math.min(1,flip.t+dt/.42);
    const f=flip.t*flip.t*(3-2*flip.t);
    const rot=new THREE.Quaternion().setFromAxisAngle(yAxis,Math.PI/2*(latestOpen?f:1-f));
    for(const o of flip.group){
      const mesh=o.children[0];
      if(flip.t>=1||api.sim.carrying(o)||o.position.distanceTo(doorPose(o,latestOpen?angle:new THREE.Quaternion())[0])>.023){
        mesh.position.set(0,0,0);mesh.quaternion.identity();
        continue;
      }
      const [p,q]=doorPose(o,rot),inv=o.quaternion.clone().invert();
      mesh.position.copy(p).sub(o.position).applyQuaternion(inv);
      mesh.quaternion.copy(inv).multiply(q);
    }
    if(flip.t>=1)flip=null;
  }

  const screens=monitors.map((name,i)=>{
    const root=by(name),screen=by(name+'·亮屏');
    if(!root||!screen)return null;
    const enabled=()=>state['monitor'+i]??(i<2);
    const sync=()=>{
      screen.visible=!!enabled();
      screen.position.copy(inObject(root,initial(screen)));
      screen.quaternion.copy(root.quaternion);
    };
    return {enabled,sync};
  });
  function syncScreens(){for(const sc of screens)sc?.sync()}
  const powerPC=glow(scene,vec(.572,3.448,.404),0x7fd9ff,.007);
  const microwave=setupMicrowave(api,{by,fx,shape,initAt,steam,mist,servings});
  const washer=initAt('滚筒洗衣机',vec(.498,-4.466,.435));
  const loads=[];
  for(let j=0;j<5;j++){
    const geo=new THREE.SphereGeometry(1,24,16);
    const attr=geo.attributes.position;
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
      const ripples=1+.122*Math.sin(x*8+j)*Math.sin(y*6+z*4)+.066*Math.cos(z*10+x*3);
      attr.setXYZ(i,x*ripples,y*ripples,z*ripples);
    }
    geo.computeVertexNormals();
    const piece=shape(washer,geo,0xf4ede4);
    piece.material.roughness=.93;
    piece.scale.set(.111,.063,.07);
    piece.visible=false;
    loads.push(piece);
  }
  const suds=new THREE.InstancedMesh(new THREE.SphereGeometry(.008,8,6),
    new THREE.MeshStandardMaterial({color:0xe4f7ff,transparent:true,opacity:.7,depthWrite:false}),26);
  const bubble=new THREE.Object3D();
  fx(washer,suds);
  const laundryLight=fx(washer,new THREE.PointLight(0xe2ebf2,0,.44,1.6),new THREE.Vector3(.116,.081,0));
  function updateDrum(){
    const contents=load();
    for(const [i,g] of loads.entries()){
      const item=contents[i];
      g.visible=!!item;
      if(!item)continue;
      const color=api.linen.color(item);
      if(color)g.material.color.copy(color);
      const a=(i-(contents.length-1)*.5)*1.15;
      g.position.set(.022*Math.sin(i*3.8),-.112*Math.cos(a),.112*Math.sin(a));
      g.rotation.set(-a,.063*Math.sin(i),.142*Math.cos(i));
    }
    laundryLight.intensity=state.washerOpen?.051:contents.length?.028:0;
  }
  const led=glow(initAt('滚筒洗衣机',vec(.697,-4.623,.791)),new THREE.Vector3(),0x72fedb);
  const drinks=['透明水杯 1','透明水杯 2','玻璃水杯'].map(label=>{
    const o=by(label);
    if(!o)return null;
    const water=shape(o,new THREE.CylinderGeometry(.036,.031,.106,24),0x99d9f0);
    water.material.transparent=true;water.material.opacity=.58;
    water.material.depthWrite=false;
    return {o,water};
  }).filter(Boolean);
  const phone=initAt('手机',vec(.661,1.763,.768));
  phone.rotation.y=-.065;
  const phoneShade=shape(phone,new THREE.BoxGeometry(.066,.001,.142),0x101626,null,true);
  phoneShade.position.y=.0007;
  const hood=glow(scene,vec(.58,-2.526,1.738),0x72fedb,.009);
  const table=initAt('黑色长臂台灯',vec(.415,1.591,1.217));
  const spot=fx(table,new THREE.PointLight(0xffe0a1,0,.93,1.7));
  const fridgeLight=fx(initAt(fridge,vec(.391,.309,1.438)),new THREE.PointLight(0xdceeff,0,.78,1.4));
  const steamKettle=steam(initAt('透明电水壶',vec(.21,.809,1.043)),mist);
  const riceTop=initAt('白色电饭煲',vec(.209,-1.448,1.04));
  const steamRice=steam(riceTop,mist), riceDish=dish(riceTop,.084);
  const burnerVisuals=burners.map(b=>{
    const anchor=initAt(b.label,b.center);
    const fire=by(b.side+'火焰');
    // 共用的暖灯发光材质会盖住火焰顶点的蓝色，需要单独使用。
    fire?.traverse(mesh=>{
      if(!mesh.isMesh)return;
      mesh.material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    });
    return {render:dish(anchor,b.r,b.key==='soup'),steam:steam(anchor,mist),fire};
  });
  const plated=servings.map(s=>{
    const anchor=initAt(s.label,s.center);
    return {render:dish(anchor,s.r),steam:steam(anchor,mist)};
  });
  const cooking=(b)=>{
    const r=state[b.key]||{};
    const ingredients=foods(r);
    const elapsed=+(r.elapsed||0)+(r.start?Math.max(0,(Date.now()-r.start)/1000):0);
    const f=ingredients.length?clamp(elapsed/(b.sec+(ingredients.length-1)*1.2),0,1):0;
    return {ingredients,elapsed,f,flame:!!r.start&&f<1,ready:f>=1};
  };
  function atBurner(b){
    const o=by(b.label);
    if(!o)return false;
    const orientation=yAxis.clone().applyQuaternion(o.quaternion);
    return orientation.y>.86&&inObject(o,b.center).distanceTo(b.center)<.107;
  }
  function putBack(b){
    const o=by(b.label);
    if(o===api.held())api.release();
    move(o,initial(o).clone(),new THREE.Quaternion());
    toast('已放回'+b.side);
  }
  function heat(b){
    const {flame,ingredients,elapsed}=cooking(b);
    if(!atBurner(b)&&!flame){putBack(b);return;}
    api.set({[b.key]:{...state[b.key],start:flame?0:Date.now(),elapsed:ingredients.length?elapsed:0}});
    sound.tone(flame?165:286);
    toast(flame?b.side+'已熄火':ingredients.length?'锅里正在加热，稍后即可装盘':'已点火，拿起食材对准锅下锅');
  }
  function consume(f){
    if(api.held()===f)api.release();
    move(f,new THREE.Vector3(0,-20-f.userData.id*.02,0));
    return {[key(f)]:true};
  }
  function addFood(f,b){
    if(!f||state[key(f)]||!ingredient(nameOf(f))) return;
    const {ingredients,flame}=cooking(b);
    if(ingredients.length>=6){toast('锅满了，先把这一份盛出来吧');return;}
    const start=flame&&atBurner(b)?Date.now():0;
    api.set({...consume(f),[b.key]:{foods:[...ingredients,nameOf(f)],start,elapsed:0}});
    sound.tone(292,.09);
    toast(foodType(nameOf(f))+'已下锅'+(start?'，正在加热':'，对准'+b.title+'点火'));
  }
  function serve(b,d){
    const {ingredients,ready}=cooking(b);
    if(!ready||foods(state[d.key]).length)return;
    const title=recipe(ingredients,b.key);
    api.set({[b.key]:{},[d.key]:{foods:ingredients,at:Date.now(),method:b.key,season:state[b.key].season||''}});
    sound.tone(698);sound.tone(935,.13,.105);
    toast(title+'盛好了，拿起'+d.title+'就能开饭');
  }
  function refill(){
    const patch={};
    for(const f of foodObjects){
      if(!state[key(f)])continue;
      const busy=[...burners,...servings].some(s=>foods(state[s.key]).includes(nameOf(f)));
      if(busy)continue;
      Object.assign(patch,{[key(f)]:false});
      restore(f);
    }
    api.set(patch);
    toast(Object.keys(patch).length?'吃完的食材已补进冷藏室':'食材还在锅里或餐盘里');
  }


  // 动作根据准星和手中物件实时生成。拿着食材时，优先显示下锅而不误触点火。
  function actions(o,held){
    const out=[];
    const add=(label,run,space=false,door=false)=>out.push({label,space,door,run:()=>{sound.activate();run();}});
    const name=nameOf(o),hand=nameOf(held);
    const food=ingredient(hand)?held:ingredient(name)?o:null;
    const atOven=microwave.target(o);
    const s=name==='洗衣机舱门'?washerName:atOven?'奶油白微波炉':name||hand;
    microwave.actions(o,held,add);
    const toggle=(k,yes,no)=>add(state[k]?no:yes,()=>{
      sound.tone(state[k]?197:495,.105);api.set({[k]:!state[k]});
    });
    if([fridge,cooling].includes(s)||magnets.test(s)&&attached(o||held,door,.02)){
      add(state.fridgeOpen?'关冰箱':'开冰箱',swing,false,true);
      if(state.fridgeOpen&&foodObjects.some(f=>state[key(f)]))add('补充食材',refill);
    }
    const back=returnCold(o,held);
    if(back)add(back.label,back.run,true);
    const pc=monitors.findIndex(n=>s===n||s===n+'·亮屏');
    if(pc>=0||s==='电脑主机'||s==='无线鼠标'){
      const i=pc<0?2:pc;
      const on=screens[i]?.enabled()??false;
      const both=pc<0;
      add((on?'关闭':'开启')+(both?'双屏电脑':i<2?'笔记本':'显示器'),()=>{
        api.set(both?{monitor2:!on,monitor3:!on}:{['monitor'+i]:!on});
        sound.tone(on?328:493,.12);sound.tone(on?246:659,.19,.112);
      });
    }
    if(s==='黑色长臂台灯')toggle('taskLamp','开台灯','关台灯');
    if(s==='手机')toggle('phoneOff','锁定手机','点亮手机');
    if(s===washerName){
      const inside=load();
      const cycling=state.wash&&timer(state.wash,26)<1;
      if(!cycling&&state.washerOpen&&laundry.test(hand)&&inside.length<5)add('放入'+hand,()=>{
        api.release();api.linen.restore(held);
        move(held,new THREE.Vector3(0,-37-held.userData.id*.003,0));
        api.set({['load'+held.userData.id]:true,wash:0});
        toast('已放入 '+(inside.length+1)+' 件，关门后可开始洗衣');
      },true);
      if(!cycling&&state.washerOpen&&laundry.test(hand)&&inside.length>=5)
        add('洗衣机已满',()=>toast('一次能洗五件，请先取出一件'),true);
      if(!cycling&&state.washerOpen&&!held)for(const garment of inside){
        add('取出 · '+garment.name,()=>{
          if(!state['load'+garment.userData.id]||api.held())return;
          api.set({['load'+garment.userData.id]:false,...(inside.length===1?{wash:0}:{})});
          api.take(garment);
          toast('对准晾衣横杆或空衣架，按空格挂好');
        },true);
      }
      if(!cycling&&state.washerOpen&&inside.length)add('取出并放回原位',()=>{
        const patch={wash:0};
        for(const garment of inside){
          patch['load'+garment.userData.id]=false;
          move(garment,initial(garment).clone(),new THREE.Quaternion());
          api.fixtures.restoreHanging(garment);
        }
        api.set(patch);
        for(const garment of inside)api.baskets.restore(garment);
        toast('已放回 '+inside.length+' 件衣物');
      });
    }
    if(s==='不锈钢油烟机')toggle('hoodFan','开启油烟机','关闭油烟机');
    const sink=s==='双槽拉丝钢水池'||s==='鹅颈混水龙头';
    if(sink){
      if(held&&(food||drink.test(hand)||/碗|盘|锅/.test(hand))){
        add(drink.test(hand)?'接水':'冲洗'+foodType(hand),()=>{
          const fill=drink.test(hand)?{['fill'+held.userData.id]:Date.now()}:{};
          api.set({tapUntil:Date.now()+3500,tapOpen:false,...fill});
          toast(drink.test(hand)?'接好水了':'冲洗中，水会自动关掉');
        });
      }
      const running=state.tapOpen||state.tapUntil>Date.now();
      add(running?'关水':'开水龙头',()=>{
        api.set({tapOpen:!running,tapUntil:0});
        sound.tone(running?210:385,.057);
      });
    }

    const pot=burners.find(b=>b.label===name)||burners.find(b=>b.label===hand);
    const hob=s==='黑晶双眼灶'||s.endsWith('灶火焰');
    const serving=servings.find(d=>d.label===name)||servings.find(d=>d.label===hand);
    if(food&&!state[key(food)]){
      let candidates=pot?[pot]:hob?burners:[];
      if(!candidates.length&&food===held){
        // 抓取物件有时会遮住准星，靠近灶台时也可以下锅。
        candidates=burners.filter(b=>by(b.label)&&by(b.label).position.distanceTo(food.position)<.92);
      }
      for(const b of candidates) add(foodType(nameOf(food))+'放入'+b.title,()=>addFood(food,b));
    }
    if(pot||hob){
      const list=pot?[pot]:burners;
      for(const b of list){
        const {ingredients,ready,flame,elapsed}=cooking(b);
        const onHob=atBurner(b);
        if(!onHob&&!ready) add('把'+b.title+'放回'+b.side,()=>putBack(b));
        if(ready){
          const free=servings.filter(d=>!foods(state[d.key]).length&&!microwave.inside(by(d.label)))
            .sort((a,c)=>(c===serving)-(a===serving));
          for(const d of free)add('盛到'+d.title,()=>serve(b,d));
          if(!free.length)add('餐具已盛满',()=>toast('先吃完一份，再来盛菜'));
        } else {
          if(ingredients.length&&flame&&onHob&&hand!=='透明锅盖'){
            const label=b.key==='wok'?'翻炒':'搅拌';
            add(label+(cookware.test(hand)?' · '+hand:''),()=>{
              const value=elapsed+(cookware.test(hand)?2.65:1.6);
              api.set({[b.key]:{...state[b.key],start:Date.now(),elapsed:value,stirAt:Date.now()}});
              sound.tone(148,.073);
            });
          }
          if(spice.test(hand)&&ingredients.length){
            add('加一点'+hand.replace(/罐|瓶|袋|盒/g,''),()=>{
              api.set({[b.key]:{...state[b.key],season:hand,stirAt:Date.now()}});
              sound.tone(192,.09);toast('已调味');
            });
          }
          if(onHob||flame)add(b.side+(flame?'关火':'点火'),()=>heat(b));
          if(!ingredients.length&&!food&&state.fridgeOpen){
            // 即使手上没有食材，开着的冰箱也能提供一份快速备菜。
            const sample=foodObjects.find(f=>f.visible&&!state[key(f)]&&/^番茄|鸡蛋/.test(nameOf(f))&&attached(f,body,.08));
            if(sample)add('取'+foodType(nameOf(sample))+'下锅',()=>addFood(sample,b));
          }
        }
      }
    }
    if(serving&&!atOven&&!microwave.inside(by(serving.label))){
      const meal=state[serving.key]||{};
      if(foods(meal).length){
        const title=foods(meal).includes('白米')?'米饭':recipe(foods(meal),meal.method);
        add((cutlery.test(hand)?'用'+hand.split(' ')[0]:'')+'吃'+title,()=>{
          api.set({[serving.key]:{}});sound.tone(482,.087);toast('吃完了，真香！');
        });
      }else if(!pot){
        for(const b of burners)if(cooking(b).ready)add('盛'+b.title+'里的菜',()=>serve(b,serving));
      }
    }
    if(food&&(!insideFridge(food)||state.fridgeOpen)&&edible.test(nameOf(food))&&!pot&&!hob&&!sink&&(food===held||!held)){
      const beverage=foodType(nameOf(food))==='纸盒牛奶';
      add((beverage?'喝牛奶':'吃'+foodType(nameOf(food))),()=>{
        api.set(consume(food));sound.tone(694,.1);
      });
    }
    if(!food&&!pot&&!hob&&!sink&&drink.test(s)&&(!insideFridge(o||held)||state.fridgeOpen)){
      const cup=o||held, k='fill'+cup.userData.id;
      if(!/^(透明水杯|玻璃水杯)/.test(s)||state[k]){
        add('喝一口',()=>{
          sound.tone(274,.13);sound.tone(227,.12,.114);
          api.set({[k]:0});toast('补充水分');
        });
      }else{
        add('接水',()=>{
          if(cup.position.distanceTo(vec(.312,-.63,1.017))>.9){
            toast('拿起杯子靠近水龙头就可以接水');return;
          }
          api.set({[k]:Date.now(),tapUntil:Date.now()+2100,tapOpen:false});
        });
      }
    }
    for(const a of temps){
      if(a.label!==s)continue;
      if(a.key==='wash'&&(state.washerOpen||!load().length))continue;
      if(a.key==='wave'&&(microwave.open()||!microwave.load()||!microwave.hasFood(microwave.load())||
        o===microwave.door&&!microwave.busy()&&!state.waveQueued||api.held()===microwave.oven))continue;
      const since=+state[a.key]||0;
      const ready=!!since&&timer(since,a.sec)>=1;
      if(a.key==='wash'&&ready)continue;
      if(a.key==='rice'&&ready){
        const spare=servings.filter(d=>!foods(state[d.key]).length&&!microwave.inside(by(d.label))).reverse();
        for(const d of spare)add('盛饭到'+d.title,()=>{
          api.set({rice:0,[d.key]:{foods:['白米'],at:Date.now()}});
          sound.tone(835,.14);toast('热米饭盛好了');
        });
        if(!spare.length)add('饭煮好了',()=>toast('先准备空碗或空餐盘'));
        continue;
      }
      const on=since&&!ready;
      add((on?'停止':'开始')+a.title,()=>{
        const patch={[a.key]:on?0:Date.now()};
        if(a.key==='wave'){
          const dish=microwave.load();
          if(!on&&(microwave.open()||!dish||!microwave.hasFood(dish)))return;
          patch.waveQueued=false;
          patch.heatedDish=on?null:dish.userData.id;
        }
        api.set(patch);sound.tone(on?328:592);
        toast(on?'已停止':a.title+'中，约 '+a.sec+' 秒完成');
      });
    }
    return out;
  }

  let first=true;
  function update(next){
    state=next||api.state||{};
    const open=!!state.fridgeOpen;
    if(flip&&(state.fridgeOpen==null||latestOpen!==open))swingFrame(.42);
    if(state.fridgeOpen!=null&&!first&&latestOpen!==open&&door&&body){
      // 只在已收到门的终态后加过渡，初始化和回档不会反复改写状态。
      const q=open?angle:new THREE.Quaternion();
      const group=[door,...stickers].filter(o=>o.position.distanceTo(doorPose(o,q)[0])<.023);
      flip=group.length?{t:0,group}:null;
    }
    latestOpen=open;
    first=false;
    for(const f of foodObjects)f.visible=!f.removed&&!state[key(f)];
    for(const o of garments)o.visible=!o.removed&&!state['load'+o.userData.id];
    updateDrum();
    phoneShade.visible=!!state.phoneOff;
    syncScreens();
    for(const [i,b] of burners.entries()){
      const fire=burnerVisuals[i].fire;
      if(fire)fire.visible=cooking(b).flame;
    }
    hood.visible=!!state.hoodFan;
    spot.intensity=state.taskLamp?.53:0;
    fridgeLight.intensity=open?.32:0;
  }
  const running={};
  function tick(dt,time,elapsed=dt){
    swingFrame(elapsed);
    contacts(!!state.fridgeOpen);
    syncScreens();
    powerPC.visible=!!(screens[2]?.enabled()||screens[3]?.enabled());
    if(powerPC.visible&&by('电脑主机'))powerPC.position.copy(inObject(by('电脑主机'),vec(.572,3.448,.404)));
    const water=!!state.tapOpen||state.tapUntil>Date.now();
    faucet(water,time);
    for(const {o,water:liquid} of drinks){
      const fill=state['fill'+o.userData.id];
      liquid.visible=!!fill;
      if(fill){
        liquid.scale.y=clamp(timer(fill,1.75),.001,1);
        liquid.position.y=-.053+.053*liquid.scale.y;
      }
    }
    sound.loop('tap',water,1240,.038);
    sound.loop('hood',!!state.hoodFan,188,.028);
    let frying=false;
    for(let i=0;i<burners.length;i++){
      const b=burners[i],v=burnerVisuals[i],r=state[b.key]||{};
      const {f,ready,flame,ingredients}=cooking(b);
      const hot=atBurner(b)&&flame&&ingredients.length>0;
      if(v.fire){
        v.fire.visible=flame;
        if(flame)v.fire.scale.y=1+.12*Math.sin(27*time)+.072*Math.sin(18*time+.5);
      }
      frying=frying||hot;
      const stirring=r.stirAt>Date.now()-1170;
      v.render(ingredients,f,stirring,time,r.season);
      v.steam(time,(hot?(.32+.66*f):ready?.42:0)*(state.hoodFan?.5:1));
      if(ready&&running[b.key]){
        sound.tone(780);sound.tone(990,.18,.13);
        toast(recipe(ingredients,b.key)+'好了，对着'+b.title+'盛出来吧');
      }
      running[b.key]=hot;
    }
    sound.loop('sizzle',frying,4250,.028);
    for(let i=0;i<servings.length;i++){
      const d=servings[i],r=state[d.key]||{};
      plated[i].render(foods(r),1,false,time,r.season);
      plated[i].steam(time,r.at?.42*(1-timer(r.at,16)):0);
    }
    for(const a of temps){
      const since=+state[a.key]||0;
      const progress=since?timer(since,a.sec):0;
      const on=!!since&&progress<1;
      if(progress>=1&&running[a.key]){
        sound.tone(880);sound.tone(880,.18,.195);
        toast(a.title+'完成'+(a.key==='rice'?'，可以盛饭了':''));
      }
      running[a.key]=on;
      if(a.key==='rice'){
        steamRice(time,on?.29+.58*progress:since?.26:0);
        riceDish(since?['白米']:[],progress,false,time);
      }
      if(a.key==='kettle')steamKettle(time,on?progress:0);
      if(a.key==='wave')microwave.tick(time);
      if(a.key==='wash'){
        led.visible=on;
        washer.rotation.x=on?Math.sin(progress*Math.PI*6)*4.45:0;
        suds.visible=on;
        if(on){
          for(let j=0;j<suds.count;j++){
            const a=j*2.4+time*.9,r=.047+.079*(j%7)/7;
            bubble.position.set(.125+.008*Math.sin(j*3),Math.cos(a)*r,Math.sin(a)*r);
            bubble.scale.setScalar(.52+.66*Math.abs(Math.sin(j+time*2.1)));
            bubble.updateMatrix();suds.setMatrixAt(j,bubble.matrix);
          }
          suds.instanceMatrix.needsUpdate=true;
        }
      }
    }
    sound.loop('spin',!!running.wash||!!running.wave,119,.033);
  }
  update(state);
  tick(0,0);
  function restore(o){
    if(stickers.includes(o)){
      if(flip)swingFrame(.42);
      move(o,...doorPose(o,state.fridgeOpen?angle:new THREE.Quaternion()));
    }else if(eggs.includes(o)){
      move(o,inObject(tray,initial(o)),tray.quaternion);
    }else if(foodObjects.includes(o)||/^鸡蛋托|^冷冻食品袋 /.test(nameOf(o))){
      move(o,inObject(body,initial(o)),body.quaternion);
    }
  }
  function openFridge(){
    if(!state.fridgeOpen)swing();
    if(flip)swingFrame(.42);
  }
  return {actions,tick,update,syncScreens,family,insideFridge,frozen,openFridge,returnCold,microwave,restore,mute:sound.mute,activate:sound.activate};
}
