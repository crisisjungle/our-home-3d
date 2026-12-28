// 教会山四季 • Kirkjufell. All edit decisions are frame numbers at 30 fps.
// The apartment and airship are the original playable sets. No plate, still
// image, speed-interpolated frame or synthetic landscape replaces a camera.
export const fps=30
const cues={
 first:{title:'教会山四季',where:'冰岛 · 斯奈山半岛',in:.60,rise:1.10,fall:.86,out:6.08,bottom:.199},
 spring:{season:'春',where:'教会山瀑布',name:'KIRKJUFELLSFOSS',bottom:.15},
 summer:{season:'夏',where:'山麓牧场',name:'HÁLSABÓL',bottom:.16,in:.17,out:2.83,rise:.52,fall:.49},
 autumn:{season:'秋',where:'布雷扎湾',name:'BREIÐAFJÖRÐUR',bottom:.15,in:2.34,out:6.72},
 winter:{season:'冬',where:'教会山南麓',name:'KIRKJUFELL',bottom:.15},
}
// A camera bearing and elevation in degrees, bank in radians. Keeping a
// constant target distance gives the tilt a continuous angular velocity.
function bearing([e,n,z,heading,pitch,lens,bank]){
 const theta=heading*Math.PI/180
 return [e,n,z,e+1400*Math.sin(theta),n+1400*Math.cos(theta),z+1400*Math.tan(pitch*Math.PI/180),lens,bank]
}
function street([u,v,z,a,b,h,lens,bank=0]){
 const c=Math.cos(.34),s=Math.sin(.34)
 return [2146+c*u-s*v,-78+s*u+c*v,z,2146+c*a-s*b,-78+s*a+c*b,h,lens,bank]
}
// IDs identify field recordings and stay stable across edits. The edit is
// the order of this array. 00 and 01 form one uninterrupted 358-frame shot.
export const takes=[
 {id:'00_overture',frames:159,sky:0,to:1,spp:80,mirror:true,airspeed:21.5,clock:9.7,
   dawn:true,shutter:.447,sat:1.12,contrast:.082,
   ship:[[473,117,5.3,-.67],[487,137,6.8,-.73],[523,165,9.8,-.89],[582,194,15,-1.1]],
   poses:[[464,101,6.8,17,5.6,53,-.088],[463.8,94.4,5.46,11.36,11.43,55,-.082],
      [464.72,82.55,3.86,5.4,13.1,59.6,-.065],[467.57,69.2,3.1,.5,12.2,63.31,-.041],
      [471.09,56.3,2.39,-2.84,9.74,65.1,-.014],[474,47,1.84,-5.6,6.33,65,.014],
      [476.54,42.64,1.51,-10.72,3.72,62.6,.03],[479.22,41.69,1.55,-17.21,1.3,58.71,.024],
      [482.23,42.65,1.82,-22.45,-.42,55.22,.012],[484.78,44.68,2.05,-24.48,-1.3,53.63,.002],
      [487,47,2.2,-24.17,-1.22,53.2,0]].map(bearing),
   curves:{mix:[.134,.048,.072,.061,.053,.508,1],arc:[13.04,15.22,16.91,18.12,19.57,21.5,22.27],
     strength:[1.42,1.32,1.56,1.32,1.307,.56,.0],cloudTime:[-160,-127,-100,-85,-72],
     horizon:[.03,.01,-.038],snow:[.891,.926,.89,.916,.909,.812,.594],
     ev:[.55,.59,.62,.635,.668,.265,-.21],wb:[[.987,1,1.084],[.94,1.013,1.06],[.968,.961,1.08]],
     glow:[.078,.079,.086,.064,.053,.099,.051]}},
 {id:'01_mirror',frames:199,sky:1,to:2,caption:cues.first,spp:56,
   poses:[[487,47,2.2,-92,1337,-28,53.2],[507,68,3.49,33,1358,9,50.4],[535,98,6.5,92,1369,81,49.5]],
   ease:.32,ev:.27,contrast:.082,sat:1.12,shutter:.70,glow:.051,
   curves:{mix:[.04,0,.022,.147],snow:[.594,.56,.52,.44],wb:[[.968,.961,1.08],[1.03,1,.94],[1.07,1.025,.949]],ev:[-.21,.11,.26,.33],
     horizon:[-.038,-.021,.001,.028],cloudTime:[-72,92],shadow:[.08,.28,.41]}},
 {id:'02_meltwater',frames:126,sky:2,flow:1,foot:true,caption:cues.spring,spp:64,
   poses:[[24,-20.1,11.79,9,-.18,13.86,41,-.012],[22.2,-17.85,11.86,7,.46,14.14,41,0],[20,-15.2,12.01,6.53,2,14.5,42,.012]],
   clock:32.6,speed:.86,contrast:.088,sat:1.11,wb:[.973,1,1.035],ev:-.08,shutter:.62,glow:.028,radius:.012,focus:15},
 {id:'03_spray',frames:50,sky:2,flow:1,spp:80,
   poses:[[73.1,13,4.23,62.2,6.86,3.9,28],[72.5,11.4,3.87,59.85,9.9,3.89,28]],
   clock:38.33,speed:.31,shutter:.68,wb:[.958,1,1.051],contrast:.095,ev:-.24,glow:.035},
 {id:'04_upstream',frames:125,sky:2,flow:2,spp:96,
   poses:[[91.6,19,4.9,51,9,10.5,54,-.045],[75.8,14,9.4,42,8.7,11.2,55,-.076],[60.4,9,15.9,26,.3,11.5,56,.023],
     [42,4,19.74,4,-.67,16.3,55,.065],[24,-1.3,24.3,-19,-10,18.1,55,.034]],
   clock:47,speed:1,shutter:.46,sat:1.19,shadow:.25,ev:-.08,glow:.034},
 {id:'05_grasses',frames:112,sky:5,foot:true,flowers:true,spp:80,
   poses:[[-77,617.2,23.23,-72,626,23.95,35],[-75.89,618.2,23.56,-70.1,628,24.72,35],[-74.9,619.1,24.31,-67.21,630.17,26.25,37]],
   curves:{diopter:[.519,.441,.157,.093,.083]},radius:.0108,wb:[1.062,1.03,.954],contrast:.065,ev:.08,sat:1.15,clock:26},
 {id:'06_cabins',frames:88,sky:5,foot:true,flowers:true,caption:cues.summer,spp:56,
   poses:[[-81.38,621.24,24.6,267,1144,162,53.5],[-78.5,618.25,26.5,240,1150,181,51]],
   clock:49,shadow:.61,curves:{cloudTime:[-29,54]},sat:1.12,ev:.04,glow:.041},
 {id:'07_sailing',frames:118,sky:5,spp:64,airspeed:22,
   ship:[[68,256,127,-.21],[77,306,133,-.195],[87,353,140,-.148]],
   poses:[[10,213,139,39,263,140,41,.016],[31,252,147,51,311,146,40.5,0],[49,296,151,66,359,155,42,-.02]],
   clock:58,shadow:.34,ev:.04,sat:1.093,contrast:.074},
 {id:'15_coast',frames:122,sky:5,foot:true,spp:64,clock:26,
   caption:{where:'格伦达菲厄泽',name:'GRUNDARFJÖRÐUR',bottom:.16,in:.4,out:3.92,rise:.66,fall:.65},
   curves:{cloudTime:[-21,46],shadow:[.37,.58,.39],ev:[.041,.12,.071]},sat:1.119,glow:.04,
   poses:[[2262,-33,58,2131,-55,30,48,-.04],[2225,-33,49,2110,-57,27,46,-.021],[2188,-38,38,2061,-51,22,44,.018]]},
 {id:'16_lane',frames:105,sky:5,to:1,foot:true,spp:88,clock:48,
   curves:{cloudTime:[27,56],shadow:[.45,.16],mix:[.038,.184,.566],ev:[.08,.167,.16],
       diopter:[.123,.076,.044,.028,.012]},
   radius:.047,sat:1.15,glow:.043,shutter:.55,
   poses:[[32.45,5.24,9.55,-24,10.5,11.21,37,-.007],[24.71,5.52,9.44,-23.23,11,11,37.92,.001],
     [15.9,3.7,10.26,-31,10,11.73,39,.007],[4.8,1.54,12.17,-39,13.46,12.8,40.15,0]].map(street)},
 {id:'17_harbour',frames:168,sky:5,to:1,foot:true,spp:64,clock:30,
   curves:{cloudTime:[-86,48],shadow:[.35,.25,.1],mix:[.63,.764,.91,1],ev:[.084,.132,.184,.154],horizon:[-.014,.001,.027]},
   sat:1.11,glow:.056,poses:[[44,-47,26,-38,16,14,43,.017],[18,-62,24.3,-57,15,12.86,42,.006],
     [-2,-71,24.6,-67,27,16.4,41,0],[-17,-78,26,-91,43,25,40,-.017]].map(street)},
 {id:'08_gold',frames:256,sky:4,to:1,spp:64,caption:cues.autumn,
   poses:[[125,720,217,143,1480,260,44,.042],[204,779,251,166,1482,277,44,.024],
     [274,852,280,180,1480,294,44,.004],[333,940,310,191,1465,327,45,-.025],
     [363,1032,344,204,1468,355,45,-.016],[352,1121,391,210,1458,396,45,.007],
     [312,1221,443,209,1440,436,44,.027],[272,1326,490,165,1500,451,45,-.011],
     [243,1438,521,138,1631,479,48,-.024]],
   curves:{mix:[.286,.438,.678,.832,.932,1],cloudTime:[-68,88],horizon:[-.019,-.006,.005],
     shadow:[.48,.51,.34,.08],amber:[.67,.75,.79,.86],sat:[1.04,1.022,1.05,1.097],ev:[.015,.11,.25,.22],
     wb:[[1.02,.998,.942],[1.025,.984,.906],[1.047,.997,.957]]},
   clock:22,glow:.057,shutter:.57},
 {id:'18_beacon',frames:135,sky:1,spp:64,foot:true,clock:35,
   caption:{where:'海岬旧灯塔',name:'HNAUSAVITI',bottom:.16,in:.31,out:4.22},
   curves:{cloudTime:[-1,84],ev:[.14,.26,.34],horizon:[.026,.013,-.016],shadow:[.08,.23,.16]},sat:1.086,glow:.05,
   poses:[[774,2214,27.7,750,2228,24.3,41,.018],[778,2206,29,754,2229,23.4,39,.008],
    [784,2199,31.2,759,2237,25.3,38,.001],[795,2193,36.4,763,2246,26.02,37,-.014]]},
 {id:'10_frost',frames:187,sky:4,to:2,spp:72,
   poses:[[25.8,-30,20.68,19,8,20.98,51],[23,-27.8,20.07,19,8,20.84,52],[20.2,-25,19.57,18.38,10,20.79,53]],
   clock:21.9,flow:1,speed:1.04,shutter:.96,
   curves:{cloudTime:[-46,27,163],mix:[0,.14,.71,.99,1],snow:[.02,.345,.592,.815,.94],
    amber:[.66,.5,.18,0,0],flakes:[0,0,.075,.95,1.53],shadow:[.58,.41,.21,.17],
    ev:[.09,.003,-.09,-.184],wb:[[1.046,.984,.931],[1.026,.989,.952],[.947,1,1.026],[.868,.934,1.069]]}},
 {id:'11_snow',frames:116,sky:1,to:0,spp:64,caption:cues.winter,
   poses:[[-82.49,619.2,24.34,245,1147,164,53],[-80.14,620.2,24.86,233,1147,154,52],[-77.32,621.1,25.12,219,1147,154,52]],
   clock:35,snow:.938,curves:{mix:[.04,.21,.52],cloudTime:[26,46],arc:[2.1,2.83],flakes:[1.82,1.35,.86],strength:[.42,.77,.99]},
   ev:.184,wb:[.912,.934,1.113],glow:.052},
 {id:'19_vigil',frames:117,sky:1,to:0,spp:72,foot:true,clock:22,
   curves:{mix:[.45,.644,.879],strength:[.37,.6,.76],arc:[2,4.8],flakes:[.8,.37,.22],cloudTime:[21,45],ev:[.216,.34,.50]},
   snow:.942,sat:1.13,glow:.069,radius:.018,focus:42,
   poses:[[-34,-5,12.46,-52,15,12.45,47],[-35,-11,14.02,-58,15,13.98,45],[-37,-19.5,15.9,-68,21,15.84,43]].map(street)},
 {id:'12_homecoming',frames:97,sky:1,to:0,spp:64,airspeed:12,
   ship:[[147,118,134,-.33],[154,160,138,-.29]],
   poses:[[114,55,141,124,129,146,40,-.018],[100,104,145,135,174,153,40,.009]],
   clock:18,snow:.907,flakes:.23,glow:.088,
   curves:{mix:[.51,.752,.96],ev:[.19,.28,.42],arc:[2.3,4.38],strength:[.82,.91],cloudTime:[34,61]}},
 {id:'13_window',frames:140,sky:0,spp:64,
   anchor:[154,160,138,.02],home:[[4.15,1.247,1.98,3.44,1.495,6.4,50.5],
    [4.165,1.456,2.82,3.55,1.76,6.4,51],[4.079,1.573,3.679,3.703,1.84,6.4,52]],
   snow:.92,ev:.286,glow:.059,clock:23,radius:.010,
   curves:{arc:[4.38,6.9,10.95],strength:[.93,1.25,.991],diopter:[.401,.296,.02,.004]}},
 {id:'14_aurora',frames:280,sky:0,spp:72,
   caption:{credit:'本视频由6.3Astra制作',bottom:.219,in:5.07,rise:.87,out:9.08,fall:.81},
   poses:[[528,138,6.2,171,1327,206,57],[515,106,4.2,226,1340,91,56],[497,66,2.44,260,1350,1,55],
     [490,52,2.2,265,1358,-7,54.8]],
   snow:.9,ev:.41,glow:.073,clock:31,ease:.36,contrast:.036,sat:1.099,fadeOut:2.64,
   curves:{arc:[11.,13.82,17.62,20.18,21.73,23.84,25.11],strength:[1.01,1.12,1.49,1.32,1.01,.84,.77],cloudTime:[9,53]}}
]
export const frames=takes.reduce((before,take)=>{
  take.duration=take.frames/fps
  take.origin=before/fps
  take.end=before+take.frames
  return take.end
},0)
export const seconds=frames/fps
