import store from './storeViews.json'
import pub from './streetViews.json'
import winter from './winterViews.json'
import river from './riverSteps.json'
import garden from './gardenSurvey.json'
import {entrance,shoreWalk} from './promenade.js'

// Survey stations keep the height of the lens above each individual
// tread. The pilot takes over at normal eye height on a manual step.
const shot=(label,pose,reference,sky=0,mode='walk')=>({...pose,label,reference,sky,mode,surveyEye:true})
const detail=(label,eye,target,fov,...args)=>shot(label,{eye,target,fov},...args)
const lane=(label,key)=>shot(label,pub[key],'brickTour')
const walk=(label,travel,path)=>({...path.at(0,()=>0),label,travel})

export const brickStations=churchPhoto=>[
  ...['冬枝与黄墙','转角的檐线','透过院门望街道','店门上方的灯光'].map((label,i)=>({...store[i],label,mode:'walk',surveyEye:true})),
  detail('粉墙下的售票处',[-86.08,8.58,-187.94],[-92.29,9.585,-195.88],62,'brickBare'),
  detail('咖啡馆的晚灯',[-91.62,8.633,-176.48],[-96.79,9.892,-185.36],53,'brickBare',2),
  detail('从院子望向街对面',[-96.801,8.622,-177.521],[-107.811,9.87,-176.53],54,'brickBare'),
  detail('砖厂旧院的两扇门',[-114.112,9.217,-176.13],[-101.252,9.162,-175.78],61,'brickBare'),
  walk('沿酒馆外墙走进院子','entrance',entrance),
  lane('门前的石扇面','street0'),
  lane('沿围墙望向酒馆','street1'),
  lane('墙头的藤蔓和黄伞','street2'),
  lane('背向酒馆的街口','street3'),
  lane('门轴与小窗','street4'),
  lane('路面的井盖和石缝','street16'),
  detail('近看铸铁纹章',[-111.32197,9.136,-176.36391],[-111.19974,7.566,-175.62232],45,'brickTour'),
  lane('门后黑铁栏杆','inside1'),
  lane('从门内看黄伞','inside2'),
  detail('黄楼的石阶',[-100.90278,8.62,-177.18856],[-104.80151,8.894,-172.80806],66,'brickTour'),
  lane('粉墙边的摊位','inside3'),
  lane('摊位与河边的柱廊','inside4'),
  lane('树下的菜单架','inside5'),
  detail('墙脚的小巷',[-112.70187,8.926,-177.52615],[-113.3452,8.39,-182.65656],64,'brickTour'),
  detail('啤酒花园的拱窗',[-106.60395,9.05,-187.92556],[-112.4169,10.431,-190.47533],65,'brickTour'),
  detail('小城酒馆的木门',[-104.84837,8.95,-193.46356],[-109.75086,9.274,-195.1736],63,'brickTour'),
  detail('隔着花园看坡顶',[-89,39,-171],[-126,14,-185],44,'brickTour', 0,'air'),
  detail('酒馆的屋脊与烟囱',[-132.1,49,-185.2],[-131.64,9,-185.2],44,'brickTour', 0,'air'),
  {...churchPhoto({title:'白天鹅门前的暮色',key:'brickSwan',mode:'walk',sky:1,
    eye:[-99.8306165,8.974,-201.4336723],target:[-101.6784054,8.974,-211.2614735],up:[0,1,0],
    w:1600,h:1068,fov:26.378818106802868,hShift:3.72420000000011/1600,shift:42.51819999999998/1068}),surveyEye:true},
  {...churchPhoto({title:'沿白天鹅的台阶下坡',key:'brickSwanDay',mode:'walk',sky:0,
    eye:[-102.6158799,8.309,-214.4411018],target:[-108.0968914,8.309,-222.8052223],up:[0,1,0],
    w:1920,h:1280,fov:70.56374367223506,hShift:-8.669200000000046/1920,shift:-21.626600000000053/1280}),surveyEye:true},
  detail('门阶和两旁的标牌',[-99.7230667,8.084,-215.8889015],[-103.4541731,8.397,-216.1178496],64,'brickSwanDay'),
  detail('白天鹅的五扇老虎窗',[-95.3142048,18.335,-221.4454678],[-106.9974825,15.4,-221.197464],68,'brickSwanDay', 0,'air'),
  shot('从草坪望向旧兵工厂',winter[1974],'brickPark'),
  shot('河边的冬树',winter[5754],'brickPark',0,'air'),
  shot('兵工厂两面瓦坡',winter[5755],'brickPark'),
  shot('冬天的临河石阶',river.views[1976],'brickPark',0,'air'),
  shot('水边看木座和石阶',river.views['07'],'brickRiver',0,'air'),
  detail('浅滩上的碎石',[-14.257,1.51,-268.47],[-26.783,2.134,-265.12],59,'brickRiver', 0,'air'),
  detail('沿石阶回望河湾',[-21.808,3.87,-262.272],[-19.838,1.89,-272.056],61,'brickRiver', 0,'air'),
  shot('夏天的自行车道',garden.views[12],'brickWorks'),
  shot('步道旁的拼石和长凳',garden.views[14],'brickWorks'),
  walk('穿过两张长凳，走到河边','shoreWalk',shoreWalk),
  shot('草地尽头的查理桥',garden.views[23],'brickRiver',1),
  shot('入夜后的老城水塔',garden.views[23],'brickRiver',2)
]
