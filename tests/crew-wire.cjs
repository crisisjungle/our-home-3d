// 真实回环 WebSocket。用项目浏览器端协议发起飞行，以独立连接检查角色隔离、退座和重连。
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const WS=require('ws');
const {start}=require('../web/lan-server.cjs');

function mailbox() {
  const queue=[];
  let wake;
  return {
    push(value) {queue.push(value);wake?.();},
    async read() {
      if (!queue.length) {
        let timer;
        try {
          await new Promise((done,fail)=>{
            wake=done;
            timer=setTimeout(()=>fail(Error('未收到航班消息')),3000);
          });
        } finally {clearTimeout(timer);wake=null;}
      }
      return queue.shift();
    }
  };
}
const lobby=(trip=0,scene=null,occupied=false)=>({type:'room',trip,scene,role:'none',occupied});
const participant=(room,role,state)=>({...room,role,state});
const state={x:0,z:0,alt:0,yaw:0,speed:0,v:0,balloons:18,paused:false,sky:0};
const startSea={action:'start',scene:'sea',state};

async function test() {
  const {connect}=await import('../web/net.js');
  const root='/tmp/ai-runs/home';
  fs.mkdirSync(root,{recursive:true});
  const directory=fs.mkdtempSync(path.join(root,'crew-wire-'));
  const sockets=[];
  let server,net;
  const prevLocation=globalThis.location,prevWS=globalThis.WebSocket;
  try {
    fs.writeFileSync(path.join(directory,'我们的家.html'),'<!doctype html>');
    server=await start({directory,localOnly:true,port:0});
    assert.equal(server.invite,'');
    globalThis.location=new URL(server.url);
    let clientSocket,count;
    globalThis.WebSocket=class extends WS {
      constructor(url) {super(url);sockets.push(this);clientSocket=this;}
    };
    const pilot=mailbox();
    net=connect({onCrew:pilot.push,onStatus:s=>{count=s.count;}});
    assert.equal(net.sendCrew(startSea),false);
    assert.deepEqual(await pilot.read(),lobby());

    function peer() {
      let seq=0;
      const ws=new WS(new URL('live',server.url).href.replace(/^http:/,'ws:'));
      sockets.push(ws);
      const events=mailbox();
      ws.on('message',bytes=>{
        const msg=JSON.parse(bytes);
        if (msg.type==='hello') events.push(msg.crew);
        if (msg.type==='crew') events.push(msg.value);
      });
      return {read:events.read,ws,send(value){
        ws.send(JSON.stringify({type:'crew',value:{seq:++seq,...value}}));
        return seq;
      }};
    }
    async function reject(actor,msg) {
      actor.send(msg);
      const e=await actor.read();
      assert.equal(e.type,'error');
      assert.equal(e.action,msg.action);
      assert.ok(e.reason.length);
    }
    const a=peer(),b=peer();
    assert.deepEqual(await a.read(),lobby());
    assert.deepEqual(await b.read(),lobby());
    assert.equal(net.sendCrew({...startSea,scene:'real'}),false);
    await reject(a,{...startSea,scene:'real'});
    for (const bad of [
      {x:1600,z:-1800},{alt:701},{alt:-404.46},{balloons:5},{balloons:31},{balloons:14.5},
      {sky:2},{speed:999},{paused:1},{v:null},{yaw:'3'}
    ]) await reject(a,{...startSea,state:{...state,...bad}});

    assert.ok(net.sendCrew({...startSea,state:{...state,external:true,orbit:.2}}));
    const first=lobby(1,'sea');
    assert.deepEqual(await pilot.read(),participant(first,'pilot',state));
    assert.deepEqual(await a.read(),first);
    assert.deepEqual(await b.read(),first);
    assert.equal(count,3);
    const join={action:'join',trip:1},lift={action:'lift',trip:1,delta:2};
    const full=lobby(1,'sea',true);
    a.send(join);
    assert.deepEqual(await pilot.read(),participant(full,'pilot',state));
    assert.deepEqual(await a.read(),participant(full,'crew',state));
    assert.deepEqual(await b.read(),full);
    const afloat={...state,alt:-404.45,balloons:6};
    assert.ok(net.sendCrew({action:'state',trip:1,state:afloat}));
    assert.deepEqual(await a.read(),{type:'state',trip:1,state:afloat});
    await reject(b,startSea);
    await reject(b,join);
    await reject(b,lift);
    await reject(b,{action:'leave',trip:1});
    await reject(a,{action:'state',trip:1,state});
    await reject(a,{...lift,delta:4});
    const seq=a.send(lift);
    assert.deepEqual(await pilot.read(),{type:'lift',trip:1,delta:2});
    await reject(a,{...lift,seq});
    const moved={...state,x:12,z:22,alt:52,yaw:26,speed:82,v:16,balloons:20,sky:1};
    assert.ok(net.sendCrew({action:'state',trip:1,state:moved}));
    assert.deepEqual(await a.read(),{type:'state',trip:1,state:moved});
    a.send({action:'leave',trip:1});
    assert.deepEqual(await pilot.read(),participant(first,'pilot',moved));
    assert.deepEqual(await a.read(),first);
    assert.deepEqual(await b.read(),first); // 空位信息前未收到任何位姿和加球消息。
    await reject(a,lift);
    a.send(join);
    assert.deepEqual(await pilot.read(),participant(full,'pilot',moved));
    assert.deepEqual(await a.read(),participant(full,'crew',moved));
    assert.deepEqual(await b.read(),full);
    await reject(a,{...lift,seq});
    a.ws.terminate();
    assert.deepEqual(await b.read(),first);
    assert.deepEqual(await pilot.read(),participant(first,'pilot',moved));
    b.send(join);
    assert.deepEqual(await b.read(),participant(full,'crew',moved));
    assert.deepEqual(await pilot.read(),participant(full,'pilot',moved));
    assert.equal(count,2);
    console.log('角色授权、航班快照、消息去重、未参与者隔离和席位回收通过');

    clientSocket.terminate();
    assert.deepEqual(await pilot.read(),lobby());
    assert.deepEqual(await b.read(),lobby());
    assert.equal(net.sendCrew(startSea),false);
    b.send({action:'start',scene:'cliffs',state:{...state,orbit:9}});
    const second=lobby(2,'cliffs'),pair=lobby(2,'cliffs',true);
    assert.deepEqual(await b.read(),participant(second,'pilot',state));
    assert.deepEqual(await pilot.read(),second); // 重连不自动加入，也不补发旧操作。
    assert.equal(count,2);
    assert.ok(net.sendCrew(join));
    assert.equal((await pilot.read()).type,'error');
    assert.ok(net.sendCrew({...join,trip:2}));
    assert.deepEqual(await pilot.read(),participant(pair,'crew',state));
    assert.deepEqual(await b.read(),participant(pair,'pilot',state));
    assert.ok(net.sendCrew(lift));
    assert.equal((await pilot.read()).type,'error');
    assert.ok(net.sendCrew({...lift,trip:2,delta:-2}));
    assert.deepEqual(await b.read(),{type:'lift',trip:2,delta:-2});
    const paused={...state,paused:true,balloons:16};
    b.send({action:'state',trip:2,state:{...paused,external:true}});
    assert.deepEqual(await pilot.read(),{type:'state',trip:2,state:paused});
    const river={...state,alt:-244.45,balloons:6};
    b.send({action:'state',trip:2,state:river});
    assert.deepEqual(await pilot.read(),{type:'state',trip:2,state:river});
    await reject(b,{action:'state',trip:2,state:{...river,alt:-244.46}});
    const late=peer();
    assert.deepEqual(await late.read(),pair);
    b.send({action:'leave',trip:2});
    assert.deepEqual(await pilot.read(),lobby());
    assert.deepEqual(await b.read(),lobby());
    assert.deepEqual(await late.read(),lobby());
    console.log('驾驶员掉线、重连、拒收过期航次、剪绳、暂停、晚加入和返航通过');
  } finally {
    net?.close();
    for (const socket of sockets) socket.terminate();
    server?.close();
    globalThis.WebSocket=prevWS;
    if (prevLocation===undefined) delete globalThis.location;
    else globalThis.location=prevLocation;
    fs.rmSync(directory,{recursive:true,force:true});
  }
}
test().catch(error=>{console.error(error);process.exitCode=1;});
