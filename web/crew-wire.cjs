'use strict';

// 同一临时房间仅有一趟双人航班。身份来自实际连接，不采信客户端提交的角色。
// 不放入家具快照，普通玩家只会收到空位通知，主动加入才收到驾驶数据。
function flightState(s,scene) {
  if (!s || ![s.x,s.z,s.alt,s.yaw,s.speed,s.v].every(Number.isFinite) ||
      Math.hypot(s.x,s.z)>2200.001 || s.alt < (scene==='sea'?-404.45:-244.45) || s.alt>700 ||
      Math.abs(s.speed)>200 || Math.abs(s.v)>200 ||
      !Number.isInteger(s.balloons) || s.balloons<6 || s.balloons>30 ||
      typeof s.paused!=='boolean' || (s.sky!==0 && s.sky!==1)) return null;
  const {x,z,alt,yaw,speed,v,balloons,paused,sky}=s;
  return {x,z,alt,yaw,speed,v,balloons,paused,sky};
}

function createCrew(peers,deliver) {
  let next=0, flight=null;
  function room(id) {
    const role=flight?.pilot===id?'pilot':flight?.crew===id?'crew':'none';
    const info={type:'room',trip:flight?.trip||0,scene:flight?.scene||null,role,occupied:!!flight?.crew};
    if (role!=='none') info.state=flight.state;
    return info;
  }
  function send(id,value) {
    deliver(peers.get(id),JSON.stringify({type:'crew',value}));
  }
  function announce() {
    for (const id of peers.keys()) send(id,room(id));
  }
  function leave(id) {
    if (flight?.pilot===id) flight=null;
    else if (flight?.crew===id) flight.crew=null;
    else return false;
    announce();
    return true;
  }
  function forPeer(id) {
    // WebSocket 有序。单调序号覆盖整个连接，退座再入也不重放旧的剪绳请求。
    let last=0;
    return function receive({action,seq,trip,state,scene,delta}) {
      const reject=reason=>send(id,{type:'error',action,reason});
      if (!['start','state','join','lift','leave'].includes(action)) return;
      if (!Number.isSafeInteger(seq) || seq<=last) return reject('操作已过期');
      last=seq;
      if (action==='start') {
        if (flight) return reject('已有一趟双人飞行');
        const initial=flightState(state,scene);
        if (!initial || (scene!=='sea' && scene!=='cliffs')) return reject('无法从此处开始双人飞行');
        flight={trip:++next,pilot:id,crew:null,scene,state:initial};
        return announce();
      }
      if (!flight || flight.trip!==trip) return reject('本次飞行已结束');
      if (action==='join') {
        if (id===flight.pilot || flight.crew) return reject('无法加入气球手席位');
        flight.crew=id;
        return announce();
      }
      if (action==='leave') {
        if (!leave(id)) reject('尚未加入本次飞行');
        return;
      }
      if (action==='state') {
        if (id!==flight.pilot) return reject('仅驾驶员可更新航行状态');
        const s=flightState(state,flight.scene);
        if (!s) return reject('飞行状态无效');
        flight.state=s;
        if (flight.crew) send(flight.crew,{type:'state',trip,state:s});
        return;
      }
      if (id!==flight.crew || (delta!==2 && delta!==-2)) return reject('气球操作无效');
      send(flight.pilot,{type:'lift',trip,delta});
    };
  }
  return {room,leave,forPeer};
}

module.exports={createCrew};
