// Arengario volumes UN_VOL 58472 / 58484, Palazzo Reale, the chapel
// campanile and the court. Dimensions in metres, relative to the piazza.
import {IVORY,STONE,SHADOW,IRON,PLASTER,TAU,BRIGHT,PANE,LEAD,LAMP,tone,cornice} from './stone.js'
import {towerRoof} from './roofs.js'
import {court,tileCourt} from './royalCourt.js'
const tan=0xcbb99f

function flag(f,x,y,z,h){
  f.pillar(x,z,[[y,.057],[y+h,.039]],0x655c4d,7)
  const colors=[0x156745,0xe8e1ca,0xb32925]
  for(let j=0;j<9;j++){
    const p=(s,k)=>[x-s*.192,y+h-.12-s*.03-k*1.17,z+Math.sin(.82*s)*.114]
    f.q([p(j,0),p(j+1,0),p(j+1,1),p(j,1)],null,colors[Math.floor(j/3)])
  }
}

function relief(f,j,c,w,east,front){
  const central=j%2===1
  const r=central?1.365:1.096
  f.panel(c-w*.5,0,c+w*.5,10.51,-.07,'towerPier',0xdacebd,BRIGHT)
  if(central){
    f.panel(c-r-.625,.99,c+r+.625,9.52,.10,east?'towerGate':'towerDoor',0xf1e3cb,BRIGHT)
    f.block(c-r-.495,c+r+.495,0,1.1,-.11,.09,SHADOW)
    f.block(c-r-.576,c+r+.576,.86,1.16,.01,.29,STONE)
    if(front&&east)f.panel(c-r+.05,2.44,c+r-.037,6.86,.12,null,0x344242,PANE)
  }else{
    const key=east?(j===0?'towerRelief1':'towerRelief2'):'towerBase'
    if(east)f.panel(c-1.42,5.99,c+1.42,9.35,.035,key,0xecdac2,BRIGHT)
    else f.panel(c-1.354,1.16,c+1.354,9.44,.04,key)
    f.panel(c-r,.04,c+r,5.79,-.022,null,0x1f2020,PANE)
    f.block(c-r-.27,c+r+.27,5.72,5.93,-.05,.24,STONE)
  }
  if(f.detail){
    for(const s of [-1,1]){
      const u=c+s*(r+.134)
      f.block(u-.132,u+.132,.17,central?9.44:5.81,-.1,.14,IVORY)
    }
    f.block(c-r-.21,c+r+.21,central?9.41:5.81,central?9.59:5.98,-.12,.19,IVORY)
  }
}

function towerFront(f,n,east,front){
  const width=f.w/n
  for(let j=0;j<n;j++){
    const a=j*width,k=a+width,c=(a+k)*.5
    if(front||n===5&&!east)relief(f,j,c,width,east,front)
    else f.panel(a,0,k,10.52,0,'towerPier',0xe9d8c3,BRIGHT)
    for(let floor=0;floor<2;floor++){
      const y=floor?20.09:10.52,top=floor?30.1:20.09
      const spring=top-(floor?3.25:3.03),r=width*(floor?.331:.352)
      const z=floor?-.117:0
      f.opening(a,k,y,top,c,spring,r,z,z-.821,0xf1e3d3,'towerPier',(s,t)=>[(s-a)/width,(t-y)/(top-y)])
      const back=floor?-.924:-2.07
      if(floor){
        f.panel(c-r-.05,y,c+r+.05,spring+r+.075,back,east?'towerWindow':'towerBay',0xb9cbce,BRIGHT)
      }else{
        f.panel(a,y,k,spring+r+.07,back,'lowerLights',east&&n===5?0xbebcc2:0x6d737c,BRIGHT)
        if(f.detail){
          f.q([[c-r,y,back+.03],[c-r+.14,y,back+.03],[c+r,spring+.2,back+.04],[c+r-.14,spring+.2,back+.04]],null,IRON)
          f.q([[c+r,y,back+.03],[c+r-.14,y,back+.03],[c-r,spring+.2,back+.04],[c-r+.14,spring+.2,back+.04]],null,IRON)
        }
      }
      if(f.detail){
        for(const q of [-.39,.46]){
          const x=c+r*q
          f.block(x-.038,x+.038,y,spring+r*.88,back+.045,back+.125,0x23272a,true)
        }
        const t=floor?y+2.22:y+2.34
        f.block(c-r,c+r,t-.039,t+.039,back+.062,back+.13,0x232830,true)
      }
    }
  }
  cornice(f,10.5,.63,.32,STONE)
  f.band(20.02,.188,.084,.267,SHADOW)
  cornice(f,29.51,.34,.31,STONE)
  f.band(30.03,.113,.163,.38,IRON)
  for(const y of [10.85,11.74])f.block(0,f.w,y,y+.085,.439,.533,IRON,true)
  if(f.detail){
    for(let x=.04;x<f.w;x+=.298)f.panel(x-.025,10.62,x+.025,11.81,.48,null,IRON)
    for(let x=.1;x<f.w;x+=.441)f.block(x-.064,x+.064,29.24,29.48,-.078,.22,IVORY)
    if(east&&front)flag(f,f.w*.525,10.46,.411,4.2)
  }
}

function stairs(f){
  // East stair of the Arengario. Its lower flight projects from the
  // wall towards the intermediate platform, then reverses direction
  // against the building. Width and landings follow UN_VOL 74990/68712.
  const d=25.22,h=10.5
  const side=f.child(-5.35,-d,-5.35,1.43)
  const w=side.w
  const stone=0xc5ae96
  // 7.03 m is the surveyed top of the landing rail. A 5.94 m tread
  // also puts the registered south-side camera at an eye height of 1.77.
  const landing=5.944
  function flight(x0,x1,y0,y1,a,b,count){
    for(let i=0;i<count;i++){
      const u=i/count,v=(i+1)/count
      const x=x0+(x1-x0)*u,X=x0+(x1-x0)*v
      const y=y0+(y1-y0)*u,Y=y0+(y1-y0)*v
      side.floor(Math.min(x,X),Math.max(x,X),a,b,Y,'ivory',stone)
      side.q([[x,y,a],[x,y,b],[x,Y,b],[x,Y,a]],null,STONE)
      side.q([[x,0,b],[X,0,b],[X,Y,b],[x,Y,b]],'stairWall',0xd4c3b2,BRIGHT)
      for(const depth of [b-.07,a+.07]){
        if(f.detail&&i%2===0)side.block(x-.026,x+.026,y,y+1.063,depth-.024,depth+.024,IRON,true)
        side.q([[x,y+1,depth],[X,Y+1,depth],[X,Y+1.092,depth],[x,y+1.092,depth]],null,IRON)
      }
    }
  }
  // Return flight behind the landing, its entrance and upper parapet.
  side.block(0,2.71,0,landing,-5.43,.086,stone,true,'stairWall',BRIGHT)
  side.block(10.07,w,0,h,-5.41,.085,0xfff5e9,true,'stairWall',BRIGHT)
  side.panel(19.1,0,23.26,8.7,.127,'stairDoor',0xfff8ed,BRIGHT)
  side.band(8.53,.26,.276,.27,stone,19,23.4)
  side.block(0,9.73,0,landing,.07,4.86,stone,true,'stairWall',BRIGHT)
  side.floor(0,9.73,-.01,4.89,landing+.027,'ivory',stone)
  side.panel(1.56,.18,5.82,5.86,4.88,null,0x354448,PANE)
  flight(24.15,9.73,.15,landing,.095,4.79,36)
  flight(2.71,10.07,landing,h,-5.34,.081,18)
  side.block(0,.077,landing+1,landing+1.086,-.084,4.88,IRON,true)
  side.block(0,9.78,landing+1,landing+1.086,4.79,4.88,IRON,true)
  if(f.detail){
    for(let j=0;j<22;j++)side.block(.016,.054,landing,landing+1.031,j*.226-.021,j*.226+.021,IRON,true)
    for(let j=0;j<43;j++)side.block(j*.227-.023,j*.227+.023,landing,landing+1.031,4.817,4.855,IRON,true)
  }
  side.block(10.02,w,h+1.036,h+1.119,.07,.142,IRON,true)
  if(f.detail){
    for(let i=0;i<83;i++){
      const x=10.05+(w-10.05)*i/83
      side.block(x-.021,x+.021,h,h+1.061,.073,.126,IRON,true)
    }
  }
  f.panel(-5.35,0,.05,h,1.437,'towerPier',0xe9d6c3,BRIGHT)
}
export function arengario(b){
  for(const east of [false,true]){
    const a=east?[-24.61,70.36]:[-59.19,70.49],end=east?[-39.84,70.43]:[-74.58,70.44]
    const f=b.frame(a,end),w=f.w,d=east?25.3:25.36
    towerFront(f,3,east,true)
    towerFront(f.child(0,-d,0,0),5,east,false)
    towerFront(f.child(w,0,w,-d),5,east,false)
    towerFront(f.child(w,-d,0,-d),3,east,false)
    f.floor(0,w,-d,0,10.54,null,0x998778)
    f.floor(0,w,-d,0,20.1,null,0x988371)
    f.floor(0,w,-d,0,30.12,null,0x80796b,LEAD,[[0,0],[w,0],[w,d],[0,d]])
    towerRoof(f,d)
    if(east)stairs(f)
    else{
      const u=7.08
      f.block(w,w+u,0,18.86,-25.54,.54,tan,true)
      for(let y=0;y<3;y++){
        for(let j=0;j<2;j++){
          const x=w+.55+3.21*j
          f.panel(x,y*3.25+8.96,x+2.63,y*3.25+11.34,.56,null,0x384f5e,PANE)
        }
      }
      f.panel(w+.68,.14,w+u-.72,6.34,.55,null,0x263135,PANE)
      f.band(18.68,.21,.82,.41,IRON,w,w+u)
    }
  }
}

// Palazzo Reale: the DBT top follows the eave. The solid parapet
// continues above it and hides the first part of the pitched roof.
// Heights and bay positions are checked in palace-survey.py.
const eave=21.45,parapet=23.86,balcony=6.79
const shaft=0xbfafa0,ashlar=0xc9b8a6,limestone=0xe0d5c8

function pilaster(f,x,z,round){
  if(round){
    f.pillar(x,z+.32,[[7.05,.65],[7.59,.66],[7.64,.747],[7.77,.73],[7.87,.631],
      [7.98,.614],[17.51,.472],[17.57,.515],[17.66,.517],[17.83,.61]],shaft)
  }else{
    f.block(x-.531,x+.531,6.82,17.87,z-.042,z+.167,shaft)
    f.block(x-.653,x+.653,6.84,7.87,z-.034,z+.237,ashlar)
    if(f.detail)f.block(x-.682,x+.682,7.87,8.03,z,z+.318,limestone)
  }
  const d=z+(round?.882:.35)
  f.block(x-.61,x+.61,17.73,18.43,z-.031,d,shaft)
  f.block(x-.799,x+.799,18.338,18.505,z-.028,d+.12,limestone)
  if(!f.detail)return
  for(const side of [-1,1]){
    const u=x+side*.453
    const scroll=(t,outer)=>{
      const angle=side*t*TAU*1.43
      const r=.042+.136*t+outer
      return [u+Math.cos(angle)*r,18.077+Math.sin(angle)*r,d+.09+.048*t]
    }
    f.block(u-.157,u+.157,17.919,18.233,d-.023,d+.078,SHADOW)
    for(let j=0;j<18;j++){
      const a=j/18,k=(j+1)/18
      f.q([scroll(a,0),scroll(k,0),scroll(k,.062),scroll(a,.062)],null,limestone)
    }
  }
}

function windowHood(f,x,z,curve){
  const r=1.539,h=12.082
  f.block(x-r,x+r,11.918,h,z,z+.262,limestone)
  f.block(x-1.298,x+1.298,7.84,7.987,z,z+.266,limestone)
  const path=t=>[x+r*t,h+(curve?.825*(1-t*t):.739*(1-Math.abs(t)))]
  const n=curve?10:2
  for(let j=0;j<n;j++){
    const [a,b]=path(2*j/n-1),[c,d]=path(2*(j+1)/n-1)
    f.q([[a,b,z+.36],[c,d,z+.36],[c,d+.117,z+.36],[a,b+.117,z+.36]],null,limestone)
    f.q([[a,b+.117,z],[a,b+.117,z+.36],[c,d+.117,z+.36],[c,d+.117,z]],null,IVORY)
    f.q([[a,b,z+.36],[a,b,z],[c,d,z],[c,d,z+.36]],null,SHADOW)
  }
}

function lantern(f,x,z){
  f.block(x-.077,x+.077,3.02,3.698,z,z+.113,IRON)
  f.block(x-.04,x+.04,3.267,3.36,z+.071,z+.551,IRON)
  const shape=[[3.32,.057],[3.512,.093],[3.916,.214],[3.977,.228],[4.129,.057],[4.23,.012]]
  f.pillar(x,z+.55,shape,IRON,6)
  if(!f.detail)return
  for(let i=0;i<6;i++){
    const p=(k,y,r)=>[x+r*Math.sin(k*TAU/6),y,z+.55+r*Math.cos(k*TAU/6)]
    f.q([p(i+.073,3.535,.108),p(i+.927,3.535,.108),
      p(i+.927,3.889,.211),p(i+.073,3.889,.211)],null,0xffefd1,LAMP)
  }
}

// Only the clean stone band between the door and the temporary board.
// Fit seven rusticated courses between each pair of spring lines.
function rustication(f,a,k,z){
  f.panel(a,0,k,.666,z,null,0x9c8d80)
  for(const y of [.666,3.728]){
    f.panel(a,y,k,y+3.062,z,'palacePort',0xfffaf7,BRIGHT,[.007,.092,.233,.196])
  }
}
function sideDoor(f,a,k,c,z){
  const r=1.281
  rustication(f,a,c-r,z)
  rustication(f,c+r,k,z)
  f.panel(c-r,0,c+r,balcony,z,'palacePort',0xfffcf9,BRIGHT,[.32,0,.654,balcony/26.23])
  f.block(c-r-.129,c+r+.129,5.486,5.673,z,z+.22,IVORY)
  for(const side of [-1,1]){
    const x=c+side*1.048
    f.block(x-.134,x+.134,.093,5.486,z,z+.138,ashlar)
  }
}

// The court can be seen through the central stone arch in the photo.
// Model only the first recessed bay and keep the back collision surface.
// The wing gates flank the SECOND window axes as counted from the corners.
function portal(f,a,k,c,z,main,right){
  const r=main?1.538:2.06,spring=main?3.727:3.871,back=main?-3.48:-.014
  if(main){
    rustication(f,a,c-r,z)
    rustication(f,c+r,k,z)
    f.opening(c-r,c+r,0,balcony,c,spring,r,z,back,0xfffaf7,'palacePort',
      (x,y)=>[.007+.226*(x-c+r)/(2*r),.092+.104*(y-spring)/(balcony-spring)])
  }else{
    f.opening(a,k,0,balcony,c,spring,r,z,back,0xfffaf7,'palaceB',
      (x,y)=>[.827+.109*(x-a)/(k-a),y/parapet])
  }
  f.arch(c,spring,r,r+.127,z-.02,z+.113,limestone)
  for(const side of [-1,1]){
    const x=c+side*(r+.067)
    f.block(x-.067,x+.067,.075,spring,z,z+.104,limestone)
    lantern(f,c+side*(main?2.449:2.682),z)
  }
  if(main){
    f.floor(c-r,c+r,back,z,.114,'border',0x9d9288)
    f.opening(c-r,c+r,0,5.37,c,3.21,1.163,back+.04,back,0x796a5b)
    f.arch(c,3.21,1.164,1.286,back+.044,back+.161,0xa89b88)
    f.panel(c-r,.019,c+r,5.39,back-.01,null,0x292524,PANE)
    if(f.detail){
      for(let j=-6;j<=6;j++)f.block(c+j*.17-.017,c+j*.17+.017,.075,3.21,back+.008,back+.062,IRON)
      f.block(c-r,c+r,3.158,3.276,back+.004,back+.09,IRON)
      f.pillar(c,-.361,[[4.187,.012],[4.287,.168],[4.717,.264],[4.93,.028],[5.319,.028]],IRON,6)
    }
  }else{
    // Isolate the wooden door and dark fanlight. The bottom of the
    // source crop contains a passer-by and movable exhibition boards.
    f.panel(c-r-.04,0,c+r+.04,6.172,back,null,0x2c2c29,PANE)
    f.panel(c-r,3.778,c+r,6.009,back+.007,'palaceDoor',0xb3aca9,BRIGHT,[.193,.634,.815,.954])
    for(const side of [-1,1]){
      const x=c+side*r*.5
      const uv=right||side>0?[.589,.083,.822,.689]:[.245,.295,.412,.568]
      f.panel(x-r*.5,.09,x+r*.5,3.757,back+.014,'palaceDoor',0xc4b8af,BRIGHT,uv)
    }
    f.block(c-r,c+r,3.731,3.813,back+.012,z+.04,IVORY)
  }
}

function upperCornice(f,a,k,z,n){
  const corn=(h,d,size,color)=>cornice(f,h,z+d,size,color,a,k)
  corn(18.608,.318,.414,limestone)
  corn(19.084,.437,.52,IVORY)
  f.band(20.638,.217,z+.695,.752,SHADOW,a,k)
  corn(20.88,.838,.826,limestone)
  f.band(21.244,.146,z+.937,.982,limestone,a,k)
  f.band(21.406,.102,z+.743,.809,STONE,a,k)
  if(f.detail){
    // Four corbels per window pitch, with narrower flanking pairs.
    const pitch=(k-a)/n
    for(let i=0;i<n;i++)for(const t of [.071,.295,.705,.929]){
      const x=a+(i+t)*pitch
      f.block(x-.139,x+.139,19.344,20.69,z-.059,z+.315,shaft)
      f.block(x-.174,x+.174,20.426,20.852,z,z+.672,IVORY)
    }
  }
}

function balconyFront(f,a,k,z){
  const w=k-a,u=(a+k)*.5
  f.block(a-.243,k+.243,6.449,6.819,z-.305,2.483,ashlar,true)
  f.block(a-.291,k+.291,6.827,6.976,z,2.57,limestone,true)
  f.block(a-.216,k+.216,7.644,7.785,2.265,2.568,limestone,true)
  for(const side of [-1,1]){
    const x=u+side*w*.5
    f.block(x-.158,x+.158,7.643,7.785,z,2.51,limestone)
    for(const i of [0,1,2]){
      const p=u+side*(w*.5-.21-i*1.322)
      f.block(p-.216,p+.216,5.287,6.517,z-.051,1.388,ashlar)
      f.block(p-.286,p+.286,6.082,6.469,z,2.285,shaft)
    }
  }
  for(let i=0;i<50;i++){
    const x=a+(i+.5)*w/50
    if(i%5===0||i===49)f.block(x-.125,x+.125,6.96,7.684,2.268,2.51,ashlar,true)
    else if(f.detail)f.pillar(x,2.386,[[6.963,.113],[7.164,.086],[7.279,.122],[7.524,.045],[7.678,.112]],ashlar,6)
    else f.block(x-.057,x+.057,6.968,7.675,2.297,2.531,shaft)
  }
  for(let j=0;j<3;j++){
    const x=a+j*w/3
    f.block(x,x+w/3,21.24,26.135,-.51,z+.111,ashlar,true)
    f.panel(x+.42,22.209,x+w/3-.42,25.675,z+.119,'palacePort',0xfffbf8,BRIGHT,[.063,.858,.886,.987])
    f.block(x-.271,x+.271,21.849,26.124,z,z+.323,limestone)
  }
  f.block(k-.271,k+.271,21.849,26.124,z,z+.323,limestone)
  cornice(f,26.169,z+.594,.572,limestone,a-.489,k+.489)
  // Bare roof staff, with flags at the balcony level in both references.
  f.pillar(u,.11,[[26.11,.066],[37.24,.032]],IRON,7)
  for(let i=0;i<3;i++){
    const s=i-1
    const pole=d=>[u+s*(.146+.147*d),7.643+d,2.357+d*(.465+.113*i)]
    const A=pole(0),B=pole(i===1?3.75:3.46)
    f.q([A,B,[B[0]+.054,B[1],B[2]],[A[0]+.054,A[1],A[2]]],null,IRON)
    const cloth=(t,h)=>{
      const [x,y,z]=pole((i===1?3.37:3.172)-1.211*h)
      return [x-t*(1.035+.163*s),y-t*(1.042-.498*s)-.093*Math.sin(t*3.19),
        z+.11*Math.sin(8.23*t+h*.617)*t-.16*t]
    }
    const xs=i===2?[0,.39,.56,.79,1]:[0,1/3,2/3,1]
    for(let j=1;j<xs.length;j++){
      const v=xs[j-1],t=xs[j]
      const ys=i===2?[0,.412,.577,1]:[0,1]
      for(let m=1;m<ys.length;m++){
        const color=i===0?0x253858:i===2?(j===2||m===2?0xa32132:0xf3efed):[0x19633e,0xfcf4e3,0xb33932][j-1]
        f.q([cloth(v,ys[m-1]),cloth(t,ys[m-1]),cloth(t,ys[m]),cloth(v,ys[m])],null,color)
      }
    }
  }
}

function palaceFace(f,bays,entrance=false,right=false){
  const w=f.w,u=w*.5+.244,p=u-9.35,t=u+9.35
  const axis=j=>!entrance?j*w/bays:j<=5?p*j/5:j>=8?t+(w-t)*(j-8)/5:p+(t-p)*(j-5)/3
  for(let j=0;j<bays;j++){
    const x=axis(j),k=axis(j+1),c=(x+k)*.5
    const middle=entrance&&j>=5&&j<=7
    const gate=entrance?j===6:j===(right?1:3)
    const curve=entrance?j%2===1:j%2===0
    const z=middle?.944:.132
    const bay=(h0,h1,key,full=parapet)=>f.panel(x,h0,k,h1,z,key,0xfffaf7,BRIGHT,
      [0,h0/full,1,h1/full],[.91,.91,1,1])
    if(gate)portal(f,x,k,c,z,entrance,right)
    else if(middle)sideDoor(f,x,k,c,z)
    else{
      // Reuse clean masonry below the windows. The full A/B/C crops
      // include a balcony end, a waste bin and a parked vehicle.
      f.panel(x,0,k,1.037,z,null,0xa69682)
      f.panel(x,1.037,k,balcony,z,'palaceB',0xfffaf7,BRIGHT,[.076,1.037/parapet,.941,balcony/parapet])
      if(f.detail)f.block(c-1.45,c+1.45,5.569,5.723,z,z+.266,limestone)
    }
    bay(balcony,8.074,'palaceB')
    if(middle&&curve)bay(8.074,eave,'palacePort',26.23)
    else bay(8.074,middle?eave:parapet,curve?'palaceB':'palaceA')
    if(f.detail)windowHood(f,c,z,curve)
    if(j>0){
      const offset=entrance&&j===5?.528:entrance&&j===8?-.528:0
      pilaster(f,x+offset,entrance&&j===8?.944:z,entrance&&j>=5&&j<=8)
    }
  }
  f.block(0,w,eave-.64,parapet-.087,-.422,.096,ashlar,true)
  f.band(parapet-.142,.16,.431,.924,limestone)
  for(const [a,k,z,n] of entrance?[[0,p,.132,5],[p,t,.944,3],[t,w,.132,5]]:[[0,w,.132,bays]]){
    if(!entrance||a!==p)cornice(f,balcony,.547,.406,limestone,a,k)
    upperCornice(f,a,k,z,n)
  }
  if(!entrance)return
  for(const x of [p,t])f.block(x-.057,x+.057,0,eave+.14,-.114,.948,ashlar,true)
  balconyFront(f,p,t,.944)
}

export function palace(b,ground=null){
  palaceFace(b.frame(court[0],court[1]),13,true)
  palaceFace(b.frame([59.62,64.42],court[0]),5)
  palaceFace(b.frame(court[1],court[2]),5,false,true)
  if(ground)tileCourt(ground)
}

export function gottardo(b){
  const x=111.87,z=156.59
  const origin=b.frame([x,z],[x+1,z])
  const r=4.16,brown=0xa2573d
  function base(a){return [x+r*Math.cos(a),z+r*Math.sin(a)]}
  for(let j=0;j<8;j++){
    const f=b.frame(base((j+1)*TAU/8),base(j*TAU/8))
    const w=f.w
    f.panel(0,0,w,14.41,0,'towerPier',0xbdb6a7)
    f.panel(0,14.41,w,27.11,0,'brick')
    f.panel(0,27.11,w,38.39,0,'belfry')
    f.block(-.072,.081,13.65,38.49,-.17,.16,0xd4c7ac)
    for(const h of [14.26,20.39,26.77,33.31,38.31])f.band(h,.137,.18,.39,IVORY)
    if(f.detail){
      for(const y of [26.83,33.41])for(let i=0;i<6;i++){
        f.arch(w*(i+.5)/6,y-.16,.19,.245,0,.25,IVORY,6)
      }
    }
  }
  origin.pillar(0,0,[[37.86,r],[38.62,4.27],[39.81,3.14],[40.2,3.33]],brown,8)
  for(let j=0;j<24;j++){
    const a=j*TAU/24
    origin.pillar(3.04*Math.cos(a),3.04*Math.sin(a),[[40,.133],[40.32,.159],[43.17,.108],[43.53,.17]],IVORY,6)
  }
  origin.pillar(0,0,[[39.97,2.48],[43.44,2.52]],0x443328,24)
  origin.pillar(0,0,[[43.43,3.27],[43.76,3.48],[44.65,2.38],[50.42,.17]],0x935836,16)
  origin.pillar(0,0,[[50.39,.146],[51.49,.064],[51.75,.004]],0xd9b45d,7)
}
