import {wall,bead,gold,dark} from './wall.js'
// The Madonna and Child is a separate projecting panel. The dark left
// return and the Baptist are recessed; the two spirals belong to the frame.
export function rose(k){
  const {plate,box,roll,frame,rod,panel,point}=wall(k,128.632,-1)
  // Widths inside the gold beads in 4368. The centre stands in front
  // of both flanking panels, which terminate just below its upper fold.
  const y=1.773
  for(const [key,x,w,h,d] of [
    ['wing',-.932,.194,1.675,.091],['rose',-.264,.875,1.696,.178],['baptist',.63,.632,1.68,.105]
  ]){
    box('oak',x,y-.029,d/2-.014,w+.054,h+.06,d+.02,dark)
    plate(key,x,y,d,w,h,0xe7e1dc)
    frame(x,y,d-.003,w,h,.031,.065,'gold',0x8b653f)
    roll(x,y,d+.018,w,h,.008,'gold',bead)
    roll(x,y-.019,d+.021,w+.038,h+.038,.006,'gold',gold)
    panel('caseGlass',x,y,d+.027,w,h,0x706559)
  }
  box('gold',-.264,3.498,.116,.947,.023,.186,0x8a6844)
  for(const x of [-.768,.244]){
    box('oak',x,y-.055,.119,.082,1.809,.187,0x573c27)
    plate('spine',x,y-.027,.214,.054,1.778)
    for(const o of [-.027,.027])rod('gold',[[x+o,y-.027,.215],[x+o,y+1.751,.215]],.005,bead)
  }
  box('gold',-.025,1.673,.104,2.096,.032,.244,0x76512c)
  box('stone',-.025,1.705,.11,2.091,.039,.242,0xf3f0eb)
  box('gold',-.254,1.526,.073,.989,.148,.134,0xdcc391)
  box('gold',-.254,1.516,.084,1.012,.017,.168,0x8f5726)
  // Only the lower arc and seven curled rays can be read below the sill.
  // Follow their outlines in the photograph. The top is hidden.
  const under=0x69411e
  k.grid('gold',21,4,(u,v)=>{
    const a=.02+(Math.PI-.04)*u
    return point(-.25+.068*Math.cos(a),1.67-.068*Math.sin(a)*(1-v),.141+.011*Math.sin(a)*v)
  },under)
  for(const path of [
    [[-60,16],[-78,18],[-86,23],[-103,19],[-108,15]],
    [[-55,42],[-72,43],[-77,58],[-89,65],[-94,69]],
    [[-33,52],[-39,74],[-34,85],[-50,99],[-54,105]],
    [[0,58],[3,77],[-8,87],[4,99],[1,108]],
    [[29,51],[31,74],[47,84],[47,96],[51,101]],
    [[52,38],[66,45],[68,64],[86,67],[92,61]],
    [[58,12],[71,15],[78,23],[93,22],[100,18]]
  ])rod('gold',path.map(([u,v])=>[-.25+u*.001,1.67-v*.001,.143]),[.007,.005,.005,.003,.001],under,5)
  for(const a of [-.692,.194]){
    const X=point(a,0,.139)
    k.lathe('gold',X[0],X[2],[[1.478,.012],[1.505,.019],[1.52,.071],[1.55,.064],[1.591,.045],[1.642,.074],[1.684,.059]],9,0x604025)
    for(const e of [-1,1])rod('gold',[[a,1.514,.16],[a+.047*e,1.551,.183],[a+.062*e,1.612,.194],[a+.031*e,1.652,.196],[a+.044*e,1.667,.18]],.016,0x806042)
  }
}
export function calvary(k){
  const {box,frame,plate,roll}=wall(k,133.406,-1)
  const w=2.106,h=1.294,y=3.268
  plate('tablet',0,y+h+.18,.009,1.277,.691,0xd7ccc1)
  frame(0,y+h+.18,.013,1.277,.691,.024,.022,'stone',0xbba68e)
  box('oak',0,y-.047,.044,w+.12,h+.11,.123,0x392c20)
  plate('calvary',0,y,.11,w,h,0xf5efe8)
  frame(0,y,.114,w,h,.043,.057,'gold',gold)
  roll(0,y,.15,w,h,.013,'gold',bead)
  box('gold',0,y-.081,.1,w+.21,.046,.21,bead)
  for(const dx of [-.954,.015,.946])for(const v of [y-.106,y+h+.04])
    box('iron',dx,v,.107,.027,.037,.107,0x67584a)
}
export function aiuto(k){
  const {panel,box,plate,point,tile,frame}=wall(k,129.266,1)
  const w=1.161,h=1.747,y=1.726
  plate('lower',0,1.121,.005,1.673,.448,0xe3d5c3)
  box('iron',0,y-.023,.021,w+.037,h+.04,.056,0x332621)
  plate('aiuto',0,y,.051,w,h,0xc2baba)
  frame(0,y,.048,w,h,.022,.053,'iron',0x493933)
  panel('caseGlass',0,y-.024,.083,w+.057,h+.051,0x878586)
  for(const f of [-1,1]){
    const u=f*(w*.5+.013)
    box('iron',u,y-.067,.058,.061,.094,.087,0x3a2f25)
    box('iron',u,y-.035,.106,.015,.015,.014,0x947c5a)
  }
  // 3430 and 3438 both show a pale folded strip retained by two dark
  // clips, in front of the upper picture rail. Its back is not visible.
  for(const x of [-.644,.625]){
    box('iron',x,3.426,.094,.049,.066,.142,0x302b25)
    box('iron',x,3.454,.166,.013,.013,.014,0x857358)
  }
  k.grid('iron',27,4,(u,v)=>{
    const [d,lip]=[[.096,.0],[.118,.009],[.145,.018],[.158,.029],[.155,.037]][Math.round(4*v)]
    const dip=4*u*(1-u)
    return point(-.01+(u-.5)*1.234,3.44+lip-.021*dip*(1-v),d)
  },0xe2e4e3)
  // The two upper steps meet the points of the flower stops.
  const C=.024,foot=3.556,top=4.58
  box('stone',C,3.476,.068,2.012,.052,.161,0xa79f9a)
  box('stone',C,3.476,.135,2.01,.014,.047,0xc4baaa)
  box('stone',C,3.523,.071,1.923,.014,.102,0xb2a89b)
  box('stone',C,3.532,.039,1.867,1.119,.106,0xb8b2a8)
  box('stone',C,3.53,.104,1.853,.026,.051,0xb2a797)
  for(const s of [-1,1]){
    box('stone',C+s*.91,3.529,.094,.043,1.107,.057,0xbcb5a5)
    box('stone',C+s*.886,3.554,.114,.009,1.031,.037,0xe3daca)
  }
  // The vertical pale joint is east of the right inscription, offset
  // 48 mm from the centre of the board. Keep the lettering of 3439.
  k.grid('wallArt',32,1,(u,v)=>{
    const x=(u-.5)*(1.787-.017*v),y=foot+(top-foot)*v
    return [...point(C+x,y,.102+.007*v),...tile('piccinino',u+.0208*u*(1-u),v)]
  },0xe4d6c8)
  for(const [y,d,w,h,thick,c] of [
    [4.578,.112,1.79,.011,.042,0xe2d6c1],
    [4.589,.095,1.804,.028,.043,0xa49984],
    [4.617,.113,1.819,.012,.044,0xded0b9],
    [4.629,.098,1.826,.032,.052,0xcbbfa8]
  ])box('stone',C,y,d,w,h,thick,c)
}
