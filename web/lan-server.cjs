// 源文件需安装 ws。发行文件 server.cjs 已合入该库，只需系统 Node.js。
// 仅在用户启动时开启，每次创建一个空房间。终止进程即清除同步状态与链接。
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {randomBytes} = require('node:crypto');
const {execFile} = require('node:child_process');
const { WebSocketServer } = require('ws');
const {createCrew} = require('./crew-wire.cjs');

function localIPv4() {
  const interfaces = Object.entries(os.networkInterfaces());
  const candidates = interfaces.flatMap(([name,net]) =>
    (net || []).filter(v => v.family === 'IPv4' && !v.internal &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(v.address) &&
      !/^(utun|tun|tap|docker|bridge|veth|vmnet|tailscale|wg)/i.test(name))
      .map(v => ({name,address:v.address})));
  candidates.sort((a,b) => Number(!/^en0$/.test(a.name))-Number(!/^en0$/.test(b.name)));
  return candidates[0]?.address || '';
}
function listen(server, address, port) {
  return new Promise((resolve,reject) => {
    server.once('error', reject);
    server.listen(port, address, () => {
      server.removeListener('error', reject);
      resolve(server.address().port);
    });
  });
}
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const allowed = (v,d=0) => {
  if (d>24) return false;
  if (typeof v === 'number') return Number.isFinite(v);
  if (!v || typeof v !== 'object') return true;
  return Object.keys(v).every(k => !['__proto__','constructor','prototype'].includes(k) && allowed(v[k],d+1));
};

async function start({directory=__dirname,port=8791,localOnly=false,openBrowser=false}={}) {
  const file = path.join(directory,'我们的家.html');
  if (!fs.existsSync(file) || !fs.lstatSync(file).isFile()) throw Error('请将服务器和 我们的家.html 放在同一目录。');
  const base = '/'+randomBytes(24).toString('base64url')+'/';
  let invite = '', serial = 0;
  const peers = new Map();
  const snapshot = Object.create(null);
  const sizes = new Map();
  let total = 0;
  function applyPatch(value) {
    const values = Object.entries(value);
    const changes = [];
    let next = total, n = sizes.size;
    for (const [key, v] of values) {
      if (!key.length || key.length > 128) return false;
      const size = Buffer.byteLength(JSON.stringify([key,v]));
      next += size - (sizes.get(key)||0);
      if (!sizes.has(key)) n++;
      changes.push([key,v,size]);
    }
    if (next>4*1024*1024 || n>8192) return false;
    for (const [key,v,size] of changes) {
      snapshot[key] = v;
      sizes.set(key,size);
    }
    total = next;
    return true;
  }
  const sockets = new WebSocketServer({noServer:true, maxPayload:512*1024, perMessageDeflate:false});
  function deliver(peer,bytes) {
    if (peer?.readyState!==1) return;
    if (peer.bufferedAmount > 5*1024*1024) peer.terminate();
    else peer.send(bytes);
  }
  const crew = createCrew(peers,deliver);
  function broadcast(msg,except) {
    const bytes = JSON.stringify(msg);
    for (const [id,peer] of peers) {
      if (id!==except) deliver(peer,bytes);
    }
  }
  sockets.on('connection', socket => {
    if (peers.size>=16) return socket.close(1013);
    const id = 'p'+(++serial);
    const poses = Object.create(null);
    for (const [otherId,other] of peers) {
      if (other.pose) poses[otherId] = other.pose;
    }
    peers.set(id,socket);
    const handleCrew = crew.forPeer(id);
    socket.alive = true;
    socket.on('pong', () => { socket.alive=true; });
    socket.on('error', () => socket.terminate());
    socket.on('close', () => {
      peers.delete(id);
      crew.leave(id);
      broadcast({type:'leave',peer:id,count:peers.size});
    });
    let time = Date.now(), budget=240, quota=4*1024*1024;
    socket.on('message',(bytes,binary) => {
      if (binary) return socket.close(1003);
      const now = Date.now();
      if (now-time>1000) {time=now;budget=240;quota=4*1024*1024;}
      if (--budget<0 || (quota-=bytes.length)<0) return socket.close(1008);
      let msg;
      try {msg=JSON.parse(bytes.toString());} catch {return socket.close(1007);}
      if (!isObject(msg) || !isObject(msg.value) || !allowed(msg)) return socket.close(1008);
      const {type,value} = msg;
      if (type==='crew') return handleCrew(value);
      if (type === 'pose') {
        if (bytes.length>64*1024 || ![value.x,value.y,value.z,value.yaw].every(Number.isFinite)) return;
        socket.pose = value;
      } else if (type === 'patch') {
        if (!applyPatch(value)) return socket.close(1008);
      } else return;
      broadcast({type,peer:id,value},id);
    });
    socket.send(JSON.stringify({type:'hello',count:peers.size,peers:poses,patch:snapshot,invite,crew:crew.room(id)}));
    broadcast({type:'count',count:peers.size},id);
  });

  function create(address) {
    const hostOK = req => req.headers.host === address+':'+req.socket.localPort;
    const server = http.createServer((req,res) => {
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Referrer-Policy','no-referrer');
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('X-Frame-Options','DENY');
      if (!hostOK(req) || !['GET','HEAD'].includes(req.method) || req.url!==base) {
        res.writeHead(404); res.end(); return;
      }
      res.setHeader('Content-Type','text/html; charset=utf-8');
      if (req.method==='HEAD') return res.end();
      const stream = fs.createReadStream(file);
      stream.on('error',()=>res.destroy());
      res.on('close',()=>stream.destroy());
      stream.pipe(res);
    });
    server.on('upgrade',(req,socket,head) => {
      if (!hostOK(req) || req.url!==base+'live' ||
          (req.headers.origin && req.headers.origin!=='http://'+req.headers.host)) {
        return socket.destroy();
      }
      sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws,req));
    });
    return server;
  }
  const loop=create('127.0.0.1');
  port=await listen(loop,'127.0.0.1',port);
  const url='http://127.0.0.1:'+port+base;
  const servers=[loop];
  const address=localOnly ? '' : localIPv4();
  if (address) {
    const lan=create(address);
    try {
      await listen(lan,address,port);
      servers.push(lan);
      invite='http://'+address+':'+port+base;
    } catch {
      console.warn('局域网地址不可用，暂时仅限本机访问。');
    }
  }
  const timer = setInterval(()=>{
    for (const peer of peers.values()) {
      if (!peer.alive) { peer.terminate(); continue; }
      peer.alive=false;
      peer.ping();
    }
  },15000);
  timer.unref();
  function close() {
    clearInterval(timer);
    for (const peer of sockets.clients) peer.terminate();
    sockets.close();
    for (const server of servers) {
      server.close();
      server.closeAllConnections?.();
    }
  }
  if (openBrowser && process.platform==='darwin') {
    execFile('/usr/bin/open',[url],err=>{
      if (err) console.warn('浏览器未能自动打开，请手动打开上方的本机网址。');
    });
  }
  return {url,invite,port,close};
}

module.exports={start};
if (require.main===module) {
  const directory=path.basename(__dirname)==='web'?path.dirname(__dirname):__dirname;
  start({directory,openBrowser:process.argv.includes('--open')}).then(({url,invite,close})=>{
    console.log('\n我们的家 · 局域网房间\n\n本机访问  '+url);
    console.log(invite ? '邀请链接  '+invite+'\n\n只在可信局域网分享。持有链接的访客可进入房间并移动物件。'
      : '未检测到可用的局域网地址。连接家庭网络后重新启动可分享。');
    console.log('关闭这个窗口或按 Control+C 即可结束房间，本轮摆放与邀请链接随之失效。\n');
    for (const event of ['SIGTERM','SIGINT','SIGHUP']) process.once(event,close);
  }).catch(err=>{
    console.error(err.code==='EADDRINUSE' ? '8791 端口正在使用。如已开启房间，请回到原来的窗口。' : err.message);
    process.exitCode=1;
  });
}
