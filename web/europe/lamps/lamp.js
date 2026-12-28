// Six-sided taper, pagoda top, crown and burner. Dimensions estimated
// against the height of the parapet in the 2023 lamplighter film.
import * as T from 'three'
import {workshop,tau,line} from '../inside/stone.js'
const iron=0x303833,brass=0x9f8860,lip=0x45514a
export function lantern(mats){
  const k=workshop(mats,'布拉格 · 六面玻璃灯')
  const turn=(rings,n=6,c=iron)=>k.lathe('metal',0,0,rings,n,c,0,true)
  turn([[-.152,.061],[-.069,.131],[-.014,.154],[.015,.167],[.024,.144],[.039,.14]],8)
  turn([[.014,.127],[.034,.151],[.077,.155],[.079,.148]],6,lip)
  k.lathe('glass',0,0,[[.078,.143],[.662,.237]],6,0xffffff,0,true)
  for(let j=0;j<6;j++){
    const a=j*tau/6
    k.rib('metal',[[.148*Math.cos(a),.055,.148*Math.sin(a)],[.251*Math.cos(a),.66,.251*Math.sin(a)]],.014,iron,5)
  }
  turn([[.633,.242],[.678,.25],[.715,.295],[.761,.301],[.764,.26],[.801,.243],[.82,.201],[.84,.171],[.904,.139],[.941,.068],[.948,.061]],6)
  turn([[.941,.045],[.994,.058],[1.006,.047],[1.058,.047],[1.07,.08],[1.084,.084],[1.103,.043],[1.106,.026],[1.161,.007]],8)
  turn([[.513,.066],[.55,.097],[.569,.101],[.583,.046],[.645,.054]],9,brass)
  k.lathe('wick',0,0,[[.33,.012],[.356,.053],[.398,.081],[.515,.078],[.543,.056]],9)
  return k
}
export function pole(mats){
  const k=workshop(mats,'布拉格 · 灯柱')
  k.lathe('metal',0,0,[[-.152,.189],[.065,.214],[.102,.207],[.168,.173],[.239,.145],[.689,.121],
    [.728,.151],[.76,.156],[.817,.108],[.948,.088],[2.296,.069],[2.409,.094],[2.455,.106],[2.563,.081],[2.617,.049],
    [2.976,.047],[3.008,.094],[3.03,.094],[3.068,.071],[3.168,.084],[3.239,.069],[3.277,.092],[3.31,.083]],10,iron)
  for(let j=0;j<8;j++){
    const a=j*tau/8
    k.rib('metal',[[.083*Math.cos(a),.901,.083*Math.sin(a)],[.065*Math.cos(a),2.31,.065*Math.sin(a)]],.011,lip,4)
  }
  return k
}
export function bracket(mats){
  const k=workshop(mats,'布拉格 · 铸铁灯架')
  // Unit reach along positive local x. The wall plate extends behind
  // the registered wall by twelve cm to avoid floating above cornices.
  k.box('metal',0,-.651,0,.233,.754,.126,iron)
  k.box('metal',.494,-.23,0,1.114,.072,.066,iron)
  k.rib('metal',line(12,t=>[.071+.952*t,-.852+.636*(1.-Math.pow(1-t,2)),0]),.044,iron,7)
  for(let j=0;j<3;j++){
    k.rib('metal',line(17,t=>{
      const a=t*7.985,r=(.186-.041*j)*(1-.79*t)
      return [.264+j*.233+r*Math.cos(a),-.471+.095*j+r*Math.sin(a),.002]
    }),.022,lip,6)
  }
  k.lathe('metal',1,0,[[-.408,.004],[-.374,.071],[-.318,.048],[-.243,.096],[-.127,.061],[-.119,.08]],8,iron)
  return k
}
export function place(kit,group,poses,near){
  if(!poses.length)return
  const index=group.children.length
  kit.finish(group,poses)
  for(const mesh of group.children.slice(index)){
    mesh.frustumCulled=false;mesh.castShadow=false
    mesh.receiveShadow=true
    near.push({mesh,poses})
  }
}
export const matrix=(x,y,z,angle=0,d=1,h=1)=>{
  const m=new T.Matrix4().makeRotationY(angle)
  if(d!==1||h!==1)m.scale(new T.Vector3(d,h,1))
  return m.setPosition(x,y,z)
}

// Paired gas lamps along the south and west pavements at Malostranské náměstí.
// The original six-sided glass, burner and crown are instanced twice.
export function twins(mats){
  const k=workshop(mats,'圣尼古拉教堂 · 双臂煤气灯')
  k.lathe('metal',0,0,[[-.132,.2],[.013,.222],[.155,.19],[.186,.145],
    [.613,.145],[.762,.128],[.833,.161],[.942,.153],[.976,.093],[1.133,.085],
    [1.234,.067],[3.03,.052],[3.119,.07],[3.143,.054],[3.251,.073],
    [3.32,.075],[3.54,.083],[3.65,.066],[3.696,.104],[3.721,.102],
    [3.776,.075],[3.841,.101],[3.912,.054],[4.009,.021]],12,iron)
  k.box('metal',0,3.598,0,1.396,.056,.067,iron)
  for(const sign of [-1,1]){
    k.rib('metal',line(15,t=>[sign*(t*.624),3.249+.356*t**1.81,0]),.028,iron,6)
    for(let j=0;j<3;j++){
      k.rib('metal',line(18,t=>{
        const a=t*tau*1.447,r=(.113-.03*j)*(1-t*.756)
        return [sign*(.178+.154*j+r*Math.cos(a)),3.457+.033*j+r*Math.sin(a),0]
      }),.015,lip,5)
    }
    k.lathe('metal',sign*.627,0,[[3.453,.011],[3.49,.042],[3.575,.061],[3.622,.079],
      [3.657,.074],[3.704,.124],[3.737,.084]],8,iron)
  }
  return k
}
// No-entry plate attached to the easternmost post as visible in V72.
export function restriction(mats){
  const k=workshop(mats,'556/29 · 单行线')
  const disc=(z,r,c)=>k.grid('metal',40,1,(u,v)=>{
    const a=tau*u,R=v?r:.0008
    return [z,2.428+R*Math.cos(a),R*Math.sin(a)]
  },c)
  k.grid('metal',40,1,(u,v)=>[.113+v*.033,2.428+.337*Math.cos(tau*u),.337*Math.sin(tau*u)],0x797975)
  disc(.111,.337,0x999a93);disc(.147,.337,0xf4f2dd);disc(.151,.309,0xc81320)
  k.box('metal',.155,2.428,0,.007,.113,.458,0xf4f2e7)
  for(const y of [2.28,2.575])k.box('metal',.036,y,0,.19,.055,.116,lip)
  return k
}
