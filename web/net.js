// 浏览器端。file:// 始终单机，不发请求。联机页由临时服务器分配新路径。
export function connect({onPeer=()=>{}, onLeave=()=>{}, onPatch=()=>{}, onStatus=()=>{}, onCrew=()=>{}}={}) {
  const active = typeof location !== 'undefined' && /^https?:$/.test(location.protocol)
    && /^\/[A-Za-z0-9_-]{32}\/$/.test(location.pathname);
  const peers = new Set();
  let closed = false, socket = null, online = false, link = '', count = 1;
  let crewAvailable = false, crewSeq = 0;
  let retry = 0, retryTimer, startupTimer, poseTimer, patchTimer, lastPose;
  let unsent = Object.create(null);
  const status = message => onStatus({online,count,message});
  function send(type, value) {
    if (!online || socket?.readyState !== 1) return;
    socket.send(JSON.stringify({type,value}));
  }
  function receive(peer, value) {
    peers.add(peer);
    onPeer(peer, value);
  }
  function flushPose() {
    poseTimer = null;
    if (lastPose && online) send('pose',lastPose);
  }
  function flushPatch() {
    patchTimer = null;
    if (online && Object.keys(unsent).length) {
      send('patch',unsent);
      unsent = Object.create(null);
    }
  }
  function disconnect() {
    clearTimeout(startupTimer);
    clearTimeout(poseTimer);
    clearTimeout(patchTimer);
    poseTimer = patchTimer = null;
    online = false;
    link = '';
    count = 1;
    for (const id of peers) onLeave(id);
    peers.clear();
    if (crewAvailable) {
      crewAvailable=false;
      onCrew({type:'room',trip:0,scene:null,role:'none',occupied:false});
    }
  }
  function dial() {
    if (closed) return;
    const endpoint = new URL('live', location.href);
    endpoint.protocol = endpoint.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = socket = new WebSocket(endpoint);
    startupTimer = setTimeout(() => { if (!online) ws.close() }, 8500);
    ws.onmessage = event => {
      if (socket !== ws || closed) return;
      const msg = JSON.parse(event.data);
      switch (msg.type) {
        case 'hello': {
          clearTimeout(startupTimer);
          retry = 0;
          link = msg.invite;
          count = msg.count;
          online = true;
          // 断线时本地操控不写入他人的房间，重连以房间快照为准。
          const pending = Object.keys(unsent).length > 0;
          if (Object.keys(msg.patch).length) onPatch(msg.patch);
          if (pending) onPatch(unsent);
          for (const [id,p] of Object.entries(msg.peers)) receive(id,p);
          flushPose();
          flushPatch();
          crewAvailable=!!msg.crew;
          if (crewAvailable) onCrew(msg.crew);
          status(link ? '已连接到家' : '仅限本机连接');
          break;
        }
        case 'pose': receive(msg.peer,msg.value); break;
        case 'patch': onPatch(msg.value); break;
        case 'crew': onCrew(msg.value); break;
        case 'count': count = msg.count; status(link ? '已连接到家' : '仅限本机连接'); break;
        case 'leave':
          count = msg.count;
          peers.delete(msg.peer);
          onLeave(msg.peer);
          status(link ? '已连接到家' : '仅限本机连接');
          break;
      }
    };
    ws.onclose = event => {
      if (socket !== ws || closed) return;
      socket = null;
      disconnect();
      // 只在首次加载前短暂合并操作，不重播断网期间的操作。
      unsent = Object.create(null);
      const msg = event.code === 1013 ? '房间已满，稍后重试' : '连接中断，正在重连';
      status(msg);
      retryTimer = setTimeout(dial, Math.min(10000,600*2**(retry++)));
    };
  }
  queueMicrotask(() => {
    if (closed) return;
    if (!active) { status('单人模式'); return; }
    status('正在连接');
    dial();
  });
  return {
    // 仅发送公共航线的飞行状态。离线不排队，重新连接后由玩家主动加入。
    sendCrew({action,trip,scene,state,delta}) {
      if (closed || !online || !crewAvailable || socket?.readyState!==1) return false;
      if (!['start','join','leave','state','lift'].includes(action)) return false;
      const value={action,seq:++crewSeq};
      if (action==='start') {
        if (scene!=='sea' && scene!=='cliffs') return false;
        value.scene=scene;
      } else value.trip=trip;
      if (action==='state' || action==='start') {
        const {x,z,alt,yaw,speed,v,balloons,paused,sky}=state||{};
        value.state={x,z,alt,yaw,speed,v,balloons,paused,sky};
      }
      if (action==='lift') value.delta=delta;
      send('crew',value);
      return true;
    },
    multiplayer:active,
    sendPose(pose) {
      if (closed || !active) return;
      lastPose = pose;
      if (!poseTimer && online) poseTimer = setTimeout(flushPose,40);
    },
    sendPatch(patch) {
      if (closed || !active || (!online && retry)) return;
      Object.assign(unsent,patch);
      if (!patchTimer && online) patchTimer = setTimeout(flushPatch,16);
    },
    hasCrew() { return online && crewAvailable; },
    invite() { return online ? link : ''; },
    close() {
      if (closed) return;
      flushPatch();
      closed = true;
      clearTimeout(retryTimer);
      if (socket) socket.close();
      socket = null;
      disconnect();
      status('单人模式');
    }
  };
}
