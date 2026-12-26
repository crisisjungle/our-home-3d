import * as T from 'three';

// 坐标与 kitchen.py 采用同一套米制铰点。每次开合只同步最终姿态。
// 客户端沿铰链弧线单独播放过渡，碰撞由主物理世界统一更新。
const p=(x,y,z)=>new T.Vector3(x,z,-y);
const up=new T.Vector3(0,1,0),travel=.373;
const smooth=t=>t*t*(3-2*t);

export function setupCupboards(api){
  const find=label=>api.objects.find(o=>o?.userData?.label===label);
  const panels=new Map(),cases=new Map();
  const bin=find('紫边厨余桶');
  function create(name,body,hinge,angle,ajar=0){
    const o=find(name);
    if(!o)return;
    const source=(o.initial||o.position).clone(),q0=(o.original||o.quaternion).clone();
    const node=o.children?.[0];
    const origin=node?.position.clone(),orientation=node?.quaternion.clone();
    const key='cup'+o.userData.id;
    let current=ajar,target=ajar,start=ajar,elapsed=1;
    const unit={name,o,door:!!hinge,
      amount:s=>s[key]==null?ajar:s[key]?1:0,
      pose(t){
        if(!hinge)return [source.clone().addScaledVector(new T.Vector3(1,0,0),t*travel),q0];
        const rot=new T.Quaternion().setFromAxisAngle(up,angle*(t-ajar));
        return [source.clone().sub(hinge).applyQuaternion(rot).add(hinge),rot.multiply(q0)];
      },
      apply(s){
        const next=unit.amount(s);
        if(target===next)return;
        start=current;target=next;elapsed=0;
      },
      tick(dt){
        if(elapsed>=1)return;
        elapsed=Math.min(1,elapsed+dt/(hinge ? .385 : .336));
        current=T.MathUtils.lerp(start,target,smooth(elapsed));
        if(!node)return;
        if(elapsed>=1){
          node.position.copy(origin);node.quaternion.copy(orientation);return;
        }
        const [v,q]=unit.pose(current);
        const inv=o.quaternion.clone().invert();
        node.position.copy(origin).applyQuaternion(q).add(v).sub(o.position).applyQuaternion(inv);
        node.quaternion.copy(inv).multiply(q).multiply(orientation);
      },
      commit(next){
        const [v,q]=unit.pose(+next);
        if(!hinge){
          // 跟着抽屉移动已放在其中的小物，用户手中的东西不受影响。
          const delta=v.x-o.position.x,offset=unit.amount(api.state)*travel;
          const h=source.y;
          for(const other of api.objects){
            if(!other?.userData.kg||!other.visible||other===api.held?.())continue;
            const pos=other.position;
            if(pos.x-offset<.088||pos.x-offset>.552||Math.abs(pos.z-1.285)>.17 ||
               pos.y<h-.08||pos.y>h+.112)continue;
            api.move(other,pos.clone().addScaledVector(new T.Vector3(1,0,0),delta),other.quaternion.clone());
          }
        }
        api.move(o,v,q);
        api.set({[key]:next});
      }
    };
    panels.set(o,unit);
    const owner=find(body);
    if(owner){if(!cases.has(owner))cases.set(owner,[]);cases.get(owner).push(unit)}
  }
  const rad=T.MathUtils.degToRad;
  create('水槽柜门 1','水槽地柜',p(.565,-.142,.452),rad(82),.153/rad(82));
  create('水槽柜门 2','水槽地柜',p(.565,-1.05,.452),rad(-82));
  for(let i=0;i<4;i++){
    const sign=i%2===0?1:-1;
    create('吊柜门 '+(i+1),'模压吊柜',p(.341,-.368-.476*i+sign*.2355,1.972),sign*rad(82));
    create('灶柜门 '+(i+1),'灶下双开橱柜',p(.565,-1.6995-.371*i+sign*.1825,.452),sign*rad(i===3?76:82));
  }
  create('转角窄柜门','灶尾转角窄柜',p(.8095,-3.006,.447),rad(-83));
  for(const s of ['上层','中层','下层'])create(s+'抽屉','奶白抽屉柜',null,0);
  const conflicts={'转角窄柜门':'灶柜门 4','灶柜门 4':'转角窄柜门'};
  function action(unit){
    const open=unit.amount(api.state)!==1;
    const other=panels.get(find(conflicts[unit.name]));
    const closeOther=other&&open&&other.amount(api.state)===1;
    const shiftBin=unit.name==='水槽柜门 1'&&open&&bin&&api.held?.()!==bin&&
      bin.position.y<.41&&bin.position.x>.52&&bin.position.x<1.1&&bin.position.z>.04&&bin.position.z<.711;
    let label=(open?(unit.door?'打开':'拉开'):(unit.door?'关上':'推回'))+unit.name;
    if(closeOther)label='关邻门并开柜';
    if(shiftBin)label='移开桶并开柜';
    return {label,door:true,run:()=>{
      if(shiftBin)api.move(bin,p(1.477,-.323,.149),bin.original);
      if(closeOther)other.commit(false);
      unit.commit(open);
    }};
  }
  function actions(o){
    if(panels.has(o))return [action(panels.get(o))];
    const options=cases.get(o);
    if(!options)return [];
    const opened=options.filter(u=>u.amount(api.state)===1);
    return (opened.length?opened:options).map(action);
  }
  function update(state){for(const u of panels.values())u.apply(state);}
  function tick(dt){for(const u of panels.values())u.tick(dt);}
  update(api.state);
  return {actions,tick,update};
}
