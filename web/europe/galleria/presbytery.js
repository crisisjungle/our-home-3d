// Five steps at the presbytery and three additional steps at the high altar.
import {sculptures} from './retable.js'
import {end,rear,cream,ash,chalk,grey,oak,bronze,brown,gild,umber,marble,candle,
  rim,mould,side,panel,surface,disk,track,lathe,wick,canvas,white} from './hall-stone.js'
const stone=0x796058,basalt=0x473832,black=0x292625
function pier(f,s){
  const a=s*2.754
  f.block(a-.638,a+.638,.01,6.213,-end-.872,-end+.039,cream,true)
  for(const [y,h,w,z,col] of [[.006,.171,.66,.293,grey],[.164,.274,.626,.255,ash],
    [.237,.423,.587,.21,chalk],[.368,5.598,.511,.171,cream],[5.564,5.742,.56,.216,chalk],
    [5.717,5.88,.611,.29,ash],[5.854,5.937,.627,.331,chalk],[5.93,6.186,.677,.366,cream],
    [6.153,6.322,.701,.409,chalk],[6.291,6.398,.717,.443,cream]]){
    f.block(a-w,a+w,y,h,-end-.498,-end+z,col,true)
  }
  for(let k=-4;k<=4;k++){
    const x=a+.108*k
    mould(f,x,.036,.429,5.571,-end+.151,-end+.174,0xd8c8b1)
    mould(f,x+.032,.014,.436,5.575,-end+.159,-end+.192,chalk)
  }
  for(let k=-2;k<=2;k++){
    const x=a+.236*k
    mould(f,x,.076,5.925,6.205,-end+.302,-end+.393,chalk)
  }
  const x=3.634*s
  f.block(x-.394,x+.394,.003,6.7,-end-.463,-end+.023,cream,true)
  disk(f,x,3.429,.234,.237,-end+.032,0x958c89)
  disk(f,x,3.429,.21,.214,-end+.04,0xa7a4a3)
  const wall=side(f,s,2.751,(end+rear)/2,rear-end),c=wall.w/2
  wall.panel(0,.004,wall.w,11.055,0,null,0xe5d4b7)
  wall.block(0,wall.w,.791,1.014,-.059,.047,basalt)
  const o=wall.child(c,0,c+1,0)
  f.block(Math.min(s*2.109,s*5.641),Math.max(s*2.109,s*5.641),2.683,6.778,-end-.189,-end-.002,cream,true)
  const z=-end+.026
  for(const x of [4.112*s,5.263*s])mould(f,x,.095,.004,2.772,z-.369,z+.056,ash)
  mould(f,s*4.687,.632,2.726,2.837,z-.298,z+.051,ash)
  mould(f,s*4.687,.51,.012,2.737,z-.205,z-.148,umber)
  mould(f,s*4.687,.441,.049,2.652,z-.154,z-.107,brown)
  for(const y of [.26,1.404])mould(f,s*4.687,.368,y,y+1.044,z-.121,z-.078,0x372a22)
  return o
}
function steps(f){
  const y=.81
  f.block(-2.754,2.754,.005,y,-rear,-20.663,stone,true)
  // Risers and polished lips are separate samples. The tread remains
  // horizontal for a person looking down while climbing out of the nave.
  for(let j=0;j<5;j++){
    const h=(j+1)*.162,z=-19.287-.29*j
    const r=j<3?2.16:2.103
    f.block(-r,r,0,h,z-.406,z,stone,true)
    panel(f,'step',-r,r,h-.158,h-.016,z+.002,1.39,white,marble)
    f.block(-r-.004,r+.004,h-.029,h,z-.031,z+.034,0x977263,true)
    surface(f,'rail',[[-r,h+.002,z],[r,h+.002,z],[r,h+.002,z-.296],[-r,h+.002,z-.296]],
      undefined,[1.23,1.26,.79,.72],0xebdcc9,marble)
  }
  for(let i=0;i<6;i++)for(let j=0;j<9;j++){
    const a=(i-3)*.917,d=20.72+j*.677
    surface(f,'floor',[[a,.811,-d],[a+.915,.811,-d],[a+.915,.811,-d-.675],[a,.811,-d-.675]],
      undefined,[.42,.49,.5,.44],0xd1a296,marble)
  }
  for(let j=0;j<3;j++){
    const z=-24.038-.287*j,h=.969+.159*j,w=1.825-.084*j
    f.block(-w,w,.81,h,-rear,z,stone,true)
    panel(f,'step',-w,w,h-.156,h-.006,z+.007,1.209)
    f.block(-w-.027,w+.027,h-.029,h+.004,-rear,z+.026,0x987767,true)
  }
}
function lantern(f,s){
  const x=1.714*s,z=-20.997
  track(f,[x,8.892,z],[x,4.964,z],.009,bronze,6)
  for(let j=0;j<18;j++){
    const y=5.12+.209*j
    f.pillar(x,z,[[y,.013],[y+.046,.034],[y+.068,.02]],gild,6)
  }
  for(let j=0;j<3;j++){
    const t=j*2*Math.PI/3
    track(f,[x,5.118,z],[x+.169*Math.cos(t),4.281,z+.169*Math.sin(t)],.008,gild)
  }
  f.pillar(x,z,[[3.775,.012],[3.877,.042],[4.003,.043],[4.036,.093],[4.11,.123],
    [4.189,.183],[4.241,.189],[4.254,.123],[4.277,.151],[4.317,.122]],0xc0aa88,14)
  f.pillar(x,z,[[4.283,.096],[4.548,.078]],0x963421,12)
  wick(f,x,z,4.505,.068,.015)
}
function oldAltar(f){
  const z=-25.892
  sculptures(f,z)
  f.block(-1.471,1.471,1.28,2.28,z-.38,z+.713,basalt,true)
  for(const [w,y,h,d,col]of [[1.489,1.31,1.433,.771,stone],[1.607,2.126,2.187,.791,black],
    [1.902,2.188,2.254,.811,basalt],[1.932,2.235,2.273,.834,0x706361],
    [1.863,2.276,2.428,.417,black],[1.899,2.419,2.478,.442,stone],
    [1.609,2.474,2.688,.216,basalt],[1.741,2.683,2.731,.243,black],
    [.631,2.722,2.824,.28,black],[.562,2.833,3.124,.38,0x43373a],[.573,3.111,3.194,.417,black]]){
    rim(f,null,0,w,y,h,z-.38,z+d,col)
  }
  panel(f,'paliotto',-1.079,1.079,1.443,2.139,z+.72,1.107)
  for(const s of [-1,1]){
    for(const x of [1.203*s,1.422*s,1.728*s]){
      const a=Math.abs(x)
      f.pillar(x,z+.493,[[1.307,.143],[1.415,.151],[1.648,.082],[1.914,.148],[2.058,.139],[2.234,.187]],black,9)
      f.pillar(x,z+.509,[[2.118,.166],[2.161,.164]],stone,9)
    }
    for(const [x,h,q,b] of [[.669,.848,.361,2.468],[1.079,1.033,.186,2.71],[1.538,1.224,-.214,2.732]]){
      f.pillar(x*s,z+q,[[b,.119],[b+.051,.128],[b+.067,.071],[b+.156,.065],[b+.213,.117],[b+.248,.087],
        [b+.334,.046],[b+.422,.099],[b+.509,.067],[b+.569,.134],[b+.596,.122]],0xc4b7a4,12)
      wick(f,x*s,z+q,b+.584,h,.027)
    }
  }
  rim(f,null,0,.36,2.256,2.896,z+.093,z+.784,basalt)
  rim(f,null,0,.277,2.27,2.893,z+.651,z+.829,gild)
  rim(f,null,0,.216,2.296,2.796,z+.798,z+.837,0x924f37)
  f.arch(0,2.728,.227,.287,z+.787,z+.852,gild)
  disk(f,0,2.545,.072,.127,z+.846,gild)
  // Six pale columns support an open crown, with space between the ribs.
  for(let j=0;j<6;j++){
    const a=(j+.5)*Math.PI/3,x=Math.sin(a),q=Math.cos(a)
    f.pillar(.454*x,z+.431*q,[[3.154,.104],[3.237,.092],[3.316,.068],[4.263,.065],[4.358,.112],
      [4.404,.118]],0xe1be89,12)
    for(const h of [3.249,4.284])f.pillar(.454*x,z+.431*q,[[h,.095],[h+.057,.091]],gild,10)
    const p=t=>[x*.519*Math.cos(t),4.466+.489*Math.sin(t),z+q*.519*Math.cos(t)]
    for(let i=0;i<6;i++)track(f,p(i*Math.PI/12),p((i+1)*Math.PI/12),.047,black)
  }
  f.pillar(0,z,[[4.339,.501],[4.365,.587],[4.433,.593],[4.485,.549],[4.51,.568]],black,18)
  f.pillar(0,z,[[4.457,.569],[4.479,.586]],gild,18)
  f.pillar(0,z,[[4.879,.164],[4.934,.179],[5.017,.102],[5.047,.132]],basalt,12)
}
function modern(f){
  f.block(-.963,.963,.81,1.793,-22.188,-21.432,0xe7dabe,true)
  f.block(-1.028,1.028,1.769,1.852,-22.247,-21.384,0xf4e9d2,true)
  f.block(-.914,.914,1.732,1.773,-21.535,-21.422,cream)
  for(const s of [-1,1]){
    f.block(1.566*s-.199,1.566*s+.199,.81,.87,-21.681,-21.178,ash,true)
    f.block(1.524*s-.124,1.524*s+.124,.831,1.826,-21.602,-21.319,s<0?chalk:brown,true)
    const a=s*1.568
    const p=[[a-.273,1.809,-21.207],[a+.273,1.809,-21.207],[a+.273,1.971,-21.663],[a-.273,1.971,-21.663]]
    f.q(p,null,s<0?chalk:oak)
    f.q([p[0],p[1],[a+.273,1.751,-21.207],[a-.273,1.751,-21.207]],null,s<0?cream:brown)
    if(s<0)track(f,[a,1.912,-21.512],[a+.1,2.228,-21.397],.012,black)
    lantern(f,s)
  }
}
export function presbytery(f,order){
  steps(f)
  f.panel(-2.755,.109,2.755,10.823,-rear,null,0xe5d6bc)
  order(f.child(0,-rear,1,-rear),2.755,7.919)
  const portal=f.child(0,-end,1,-end)
  portal.opening(-3.32,3.32,6.197,11.198,0,7.919,2.677,.033,-.257,cream,null,null,32)
  portal.arch(0,7.919,2.654,2.781,.021,.144,chalk,32)
  for(const s of [-1,1]){
    const a=pier(f,s)
    order(a,(rear-end)/2,7.919)
    canvas(a,s<0?'elijah':null,s*.434,1.385,2.481,2.574,.033,gild,.063,1.13)
    if(s<0)rim(a,null,-1.101,.35,1.613,2.169,.011,.101,0x4c4335)
  }
  oldAltar(f)
  modern(f)
}
