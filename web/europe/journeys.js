import * as T from 'three'
import raffaele from './galleria/visits.json'
import summitVisits from './milan/summit-visits.json'
import {gates as milanGates} from './milan/threshold.js'
import westFrames from '../../scripts/europe/milan/flank/wide.json'
import {walkLevel,atticPoint} from './milan/attic-frame.js'
import westLights from '../../scripts/europe/milan/west-views.json'
import innChecks from '../../scripts/europe/prague/cupola/inn.json'
import precinctChecks from '../../scripts/europe/prague/cupola/precinct.json'
import trinityChecks from '../../scripts/europe/prague/cupola/trinity.json'
import professedChecks from '../../scripts/europe/prague/cupola/professed.json'
import ridgeChecks from '../../scripts/europe/prague/cupola/ridge.json'
import crownChecks from '../../scripts/europe/prague/cupola/views.json'
import collegeDoor from '../../scripts/europe/prague/college/door.json'
import faith from '../../scripts/europe/prague/svSouth/faith.json'
import karmelChecks from '../../scripts/europe/prague/karmelitska/views.json'
import navonaOblique from '../../scripts/europe/domes/navona_oblique.json'
import navonaViews from '../../scripts/europe/domes/navonaViews.json'
import agoneCameras from '../../scripts/europe/domes/crossing_ag.json'
import checker from '../../scripts/europe/prague/valdstejn.json'
import vele from '../../scripts/europe/domes/vele.json'
import frames from '../../scripts/europe/domes/views.json'
import {ridgeWalk,naveRail} from './milan/nave-frame.js'
import {deckZ,sill as northSill,fromBay,lowerView,leafView} from './milan/north-frame.js'
import gallery from '../../scripts/europe/milan/lowerGallery.json'
import roof from '../../scripts/europe/milan/roof.json'
import courtViews from './prague/cihelna/courtViews.json'
import terraceSurvey from './prague/cihelna/arches.json'
import {brickStations} from './prague/cihelna/stations.js'
import {yard,riverside} from './prague/cihelna/promenade.js'
import cameras from '../../scripts/europe/prague/registered.json'
import upperGate from '../../scripts/europe/survey3d/creation-cameras.json'
import eastFacade from '../../scripts/europe/prague/vitusApse.json'
import lorenesi from '../../scripts/europe/domes/lorenesi.json'
import eastSquare from '../../scripts/europe/tyn/square.json'
import schoolPoses from '../../scripts/europe/tyn/school.json'
import bellStudies from '../../scripts/europe/tyn/bell.json'
import southStudios from '../../scripts/europe/prague/southRow.json'
import palace from '../../scripts/europe/prague/vitusPalace.json'
import gates from '../../scripts/europe/prague/vitusPortal.json'
import bronze from '../../scripts/europe/prague/vitusBronze.json'
import castleYard from '../../scripts/europe/prague/vitusSquare.json'
import castleStudy from '../../scripts/europe/prague/vitusCastle.json'
import provost from '../../scripts/europe/prague/vitusProvost.json'
import fountain from '../../scripts/europe/prague/vitusFountain.json'
import fountainFilm from '../../scripts/europe/prague/vitusFountainFilm.json'
import vitusExterior from '../../scripts/europe/prague/vitusExterior.json'
import oldSquare from '../../scripts/europe/prague/oldSquare.json'
import arcadeCameras from '../../scripts/europe/prague/arcadeCameras.json'
import oldNicholas from '../../scripts/europe/prague/oldNicholas.json'
import storchViews from '../../scripts/europe/prague/storchViews.json'
import storchLookout from '../../scripts/europe/prague/storchLookout.json'
import hillChecks from '../../scripts/europe/prague/hill_checks.json'
import thomasPortals from '../../scripts/europe/prague/thomasFront/views.json'
import northernPair from '../../scripts/europe/prague/tomasskaNorth/north_views.json'
import northChecks from '../../scripts/europe/prague/tomasskaNorth/views.json'
import portalChecks from '../../scripts/europe/prague/stern_portal_views.json'
import southFlorence from '../../scripts/europe/domes/fiore_south.json'
import schnellChecks from '../../scripts/europe/prague/schnell_views.json'
import smirChecks from '../../scripts/europe/prague/west/views.json'
import tileProfile from '../../scripts/europe/prague/roofline/lens48.json'
import bridgeSummers from '../../scripts/europe/prague/roofline/angles.json'
import bridgeRoofs from '../../scripts/europe/prague/roofline/views.json'
import letenskaChecks from '../../scripts/europe/prague/letenska_views.json'
import velChecks from '../../scripts/europe/prague/velikovsky.json'
import terraceFit from '../../scripts/europe/milan/terrace-fit.json'
import malaChecks from '../../scripts/europe/prague/mala_views.json'
import hillViews from '../../scripts/europe/prague/hillViews.json'
import oldHallViews from '../../scripts/europe/prague/oldHallViews.json'
import kinskyCorner from '../../scripts/europe/prague/kinskyReturn.json'
import kinsky from '../../scripts/europe/prague/palaceCameras.json'
import northRow from '../../scripts/europe/prague/frontage.json'
import monastery from '../../scripts/europe/prague/monastery.json'
import museum from '../../scripts/europe/prague/museum.json'
import saviour from '../../scripts/europe/salvator/views.json'
import carolus from '../../scripts/europe/cross/views.json'
import serafinsky from '../../scripts/europe/prague/bridgeChurch.json'
import bridgeFilm from '../../scripts/europe/prague/bridgeFilm.json'
import piazza from '../../scripts/europe/galleria/registered.json'
import {palffyView} from './fabric/palace.js'
const shot=(label,eye,target,fov=54,mode='air')=>({label,eye,target,fov,mode})
const upperStop=(name,eye,target,...args)=>shot(name,atticPoint(eye),atticPoint(target),...args)
const alongBank=(label,eye,target,fov,reference,sky=0)=>({...shot(label,eye,target,fov,'walk'),reference,sky})
const betweenTables=[
  [14,'临河露台望查理桥'],[15,'四座浅拱和餐桌'],[16,'从遮阳篷下看门扇'],
  [21,'靠近栏墙看桥洞'],[22,'花盆与露台入口'],[23,'四道拱门的窗棂']
].map(([k,label])=>({...terraceSurvey.views[k],label,mode:'walk',surveyEye:true,reference:'brickTour'}))
const framedCourt=[[11,'从院子看博物馆'],[2,'路灯与木塔楼'],[13,'木窗上的余晖']].map(([k,label])=>
  ({...courtViews[k],label,mode:'walk',surveyEye:true}))
const documented=(label,q,advance=0)=>{
  // The eastern sightline begins in the opening of the bell tower.
  // Move the free camera past its overhanging parapet. The paired photo
  // uses the original surveyed pose and field of view.
  const p=new T.Vector3(...q.eye)
  if(advance)p.addScaledVector(new T.Vector3(...q.target).sub(p).normalize(),advance)
  return {...shot(label,p.toArray(),q.target,q.fov),up:q.up}
}
// Aim the free camera through the centre of the cropped photograph.
// R uses the off-centre lens exactly, including roll and source aspect.
// The street view is centred in the frame, even if the photographer
// corrected verticals. The full plate retains principal point and roll.
function churchPhoto(q){
  const [w,h]=q.frame??[q.w,q.h]
  const v=new T.PerspectiveCamera(q.fov,w/h,.01,2500)
  v.position.fromArray(q.eye);v.up.fromArray(q.up)
  v.lookAt(...q.target)
  v.setViewOffset(w,h,(q.hShift||0)*w*.5,(q.shift||0)*h*.5,w,h)
  v.updateMatrixWorld()
  const aim=new T.Vector3(0,0,.5).unproject(v).sub(v.position).setLength(34).add(v.position)
  // A still camera may sit below an arch. Free flight uses the nearest
  // open stretch on the same sightline, outside the overhead masonry.
  // The comparison renderer always gets the original camera coordinates.
  const eye=q.flightEye??q.eye
  if(q.flightEye)aim.add(new T.Vector3().fromArray(eye).sub(v.position))
  return {...shot(q.title,eye,aim.toArray(),Math.max(4,q.fov),q.mode),
    up:q.up,reference:q.key,sky:q.sky??0}
}
function domeStudy(q){
  const c=q.camera,v=new T.PerspectiveCamera(q.fov,q.size[0]/q.size[1],.01,2000)
  v.position.fromArray(c)
  v.up.fromArray(c,8)
  v.lookAt(...c.slice(3,6))
  v.setViewOffset(...q.size,q.hShift*q.size[0]*.5,q.shift*q.size[1]*.5,...q.size)
  v.updateMatrixWorld()
  const aim=new T.Vector3(0,0,.5).unproject(v).sub(v.position).setLength(70).add(v.position)
  const eye=c.slice(0,3)
  // The photograph looks through Giotto's open railing. Free flight
  // uses the surface envelope, which also includes the upper rail.
  if(q.key==='c3_9')eye[0]=17.245
  return {...shot(q.title,eye,aim.toArray(),q.fov,c[1]<2?'walk':'air'),up:c.slice(8,11),reference:q.key}
}
const registered=(title,id)=>{
  const {camera}=frames.find(row=>row.key===id)
  // PiazzaF was photographed through an opening in Giotto's bell tower.
  // The tower silhouette includes the stone above it. Give the flying
  // camera clearance, and retain the measured position for the study.
  const eye=camera.slice(0,3)
  if(id==='piazzaF_46')eye[0]=17.185
  // These two Rome surveys land behind the outer shop line and on the
  // Prague side of the piazza respectively. Keep the azimuth, move to
  // open air, then widen the lens to retain the original framing.
  let fov=camera[6]
  if(id==='smdl37'||id==='d2_4'){
    const advance=id==='smdl37'?4.51:4.14
    const distance=Math.hypot(...eye)
    for(let j=0;j<3;j++)eye[j]*=1-advance/distance
    fov=Math.atan(Math.tan(fov*Math.PI/360)*distance/(distance-advance))*360/Math.PI
  }
  return {...shot(title,eye,camera.slice(3,6),fov),reference:id,sky:camera[7]??0}
}
const observed=(label,key,sky=0)=>{
  const {p,look,up,fov}=cameras['ref'+key]
  return {...shot(label,p,look,fov),up,sky,reference:key}
}
// Piazza observations are referenced to the pavement. The cathedral's
// local origin is on the raised sill, a metre above that pavement.
const squareFilm=(label,frame)=>{
  const [reference,eye,target,fov,,up]=piazza[frame]
  const sill=([x,y,z])=>[x,y-1,z]
  return {...shot(label,sill(eye),sill(target),fov),up,reference}
}
// Outdoor views are in projected Prague coordinates except for church views,
// which use the same local coordinates as the corresponding nave.
function terrace(label,key){
  const [reference,p,target,fov]=roof.find(item=>item[0]===key)
  const aim=key==='Madaschi26'||key==='Madaschi95'?upperStop:shot
  return {...aim(label,p,target,fov),reference}
}
// The gallery measurements below stay in the original photo frames.
// G52 and G53 are placed from the street observations, independently.
function lowerStop(label,eye,target,fov,mode,centre){
  const at=point=>fromBay(point,mode==='lower'?point[0]:centre)
  const position=at(eye)
  if(mode==='lower')position[1]=northSill+1.63
  return shot(label,position,at(target),fov,mode)
}
const northWalk=[
  ['北廊步行 · 从东侧走进第七跨',[73.756,27.465,-28.633],[57.88,30.45,-28.668],69,'lower'],
  ['北廊步行 · 穿过扶壁下的门洞',[67.495,27.465,-28.625],[48.24,29.1,-28.49],66,'lower'],
  ['北廊步行 · 石板的斜缝',[65.191,27.465,-28.581],[64.427,25.88,-28.125],55,'lower'],
  ['北廊 · 靠近石槽看两道窄边',[63.799,26.422,-27.821],[64.18,25.839,-28.42],53],
  ['北廊 · 从下方看垂叶龛盖',[65.789,28.262,-26.815],[68.714,30.824,-27.671],56],
  ['北廊 · 短披巾像的衣褶',[66.5673,30.6449,-27.1539],[68.306,30.4222,-28.235],46],
  ['北坡 · 仰看两层飞扶壁',[64.997,28.35,-26.647],[68.729,32.65,-25.031],59],
  ['北坡 · 沿斜上方的花格望去',[64.592,31.697,-28.158],[68.795,33.301,-25.051],66],
  ['北坡 · 券腹的两道弧线',[66.512,30.75,-24.94],[68.732,31.671,-25.19],54],
  ['北坡 · 石芽下的翻叶',[66.913,31.227,-24.25],[68.732,31.671,-25.19],27],
  ['北坡 · 投光灯的反光碗',[67.259,30.561,-26.238],[68.38,29.713,-26.438],34],
  ['北坡 · 投光灯的背鳍与支架',[67.312,30.733,-25.18],[68.38,29.748,-26.411],48],
  ['北坡 · 背光一侧的石拱',[66.638,33.586,-23.196],[59.212,32.868,-24.111],46],
  ['北坡 · 八角塔身的卷叶',[66.256,34.95,-27.6],[68.976,34.72,-29.215],47],
  ['G52 · 转身朝西的青年',[68.316,40.270,-32.426],[68.976,41.810,-29.215],48],
  ['G52 · 卷发与斜披风',[67.705,42.115,-31.749],[68.976,42.250,-29.215],26],
  ['G53 · 手按胸前的圣西普里安',[57.429,40.761,-31.845],[59.376,41.806,-29.215],46],
  ['G53 · 胡须与衣领',[58.105,42.115,-31.749],[59.376,42.250,-29.215],26],
  ['第五跨 · 挽起长袍的石像',[42.3237,30.5099,-27.4589],[40.585,30.2872,-28.54],46],
  ['第五跨 · 武士的短衣和护腿',[47.2763,30.5099,-27.4589],[49.015,30.2872,-28.54],46],
  ['入夜 · 石栏旁的投光灯',[60.831,30.249,-26.589],[59.71,29.401,-26.789],52,'air',2],
  ['入夜 · 从飞扶壁间看广场',[66.0059,34.691,-19.4241],[64.8341,31.3397,-30.8869],57.6343,'air',2]
].map(([label,eye,target,fov,mode,sky=0],i)=>{
  const place=i>=13&&i<=17?shot(label,eye,target,fov,mode):
    lowerStop(label,eye,target,fov,mode,i===18||i===19?44.8:64)
  return {...place,reference:'northWalk',sky}
})

export const places=[
  {id:'milan',name:'米兰大教堂',latin:'Duomo di Milano',region:'米兰',pin:[390,320],views:[
    shot('广场与群塔',[-109,68,58],[75,34,-8],49),
    shot('西立面',[-89,.63,0],[2,30.35,0],53,'walk'),
    shot('青铜大门',[-15.8,1.636,4.27],[1.6,6.05,0],53,'walk'),
    shot('广场石毯',[-100,33,-47],[-32,-.9,-1],49),
    shot('骑马像',[-89,.63,-21],[-107.5,6,0],46,'walk'),
    shot('屋脊步道',[53,ridgeWalk+1.63,0],[4,ridgeWalk+4.79,0],65,'ridge'),
    upperStop('飞扶壁下',[54,35.056,17.54],[19,35.93,17.1],67,'upper'),
    lowerStop('雕像长廊',[56,27.465,-28.49],[25,28.88,-28.64],64,'lower'),
    shot('两层飞扶壁',[47,38.35,28.35],[36,38.1,16],59),
    shot('金圣母',[90.34,106.55,.06],[97.6,106.49,0],46),
    shot('后殿花窗',[213,45,25],[128,28,0],50),
    shot('隔河望城堡',[211,147,109],[-129,-6,-108],46),
    shot('艾曼纽二世拱廊',[-51,.63,-23],[-50,16,-66],58,'walk'),
    shot('玻璃穹顶',[-50.5,.63,-135],[-50.7,29,-158],68,'walk'),
    shot('王宫与钟塔',[10,.63,49],[62,27,154],61,'walk'),
    squareFilm('航拍 17.80 秒 · 广场南侧',1),
    squareFilm('航拍 29.20 秒 · 广场北侧',2),
    squareFilm('航拍 0.20 秒 · 拱廊入口',0),
    squareFilm('航拍 38.12 秒 · 西北角',3),
    lowerStop('拱下回廊',[47.12,27.616,-29.29],[52.62,27.95,-27.72],46,'air',44.8),
    upperStop('上廊石像',[46.317,35.14,17.31],[49.051,37.99,17.395],33),
    {...shot('米兰人之塔的铭牌',[51.65,33.29,-19.5],[50.46,33.457,-19.222],23),reference:'plate1'},
    upperStop('北侧高廊',[36,35.056,-17.48],[67,35.95,-17.1],59,'northUpper'),
    shot('南侧低廊',[27,27.465,28.54],[43,28.634,28.74],59,'southLower'),
    upperStop('雕像与华盖',[47.681,37.777,17.909],[48.951,38.533,17.448],41),
    shot('石雕双卷叶',...leafView),
    shot('东角的折线镶拼',[-15.2,1.596,30.046],[-21,-.841,36.5],51,'walk'),
    shot('广场正上方',[-83,143,0],[-83,0,-.1],53),
    {...shot('从阿伦加里奥看南面 · 0.16 秒',[-14.422,6.78,94.907],[53.901,28.902,25.318],62.25966),up:[-.17397,.974877,.139099],reference:'south016'},
    terrace('南露台与王宫 · 影片 0:20','Madaschi20'),
    terrace('西北石梯与阁窗 · 影片 0:26','Madaschi26'),
    upperStop('南廊尽头的短梯',[5.527,35.056,17.426],[1.244,35.87,17.426],64,'upper'),
    terrace('西北角回望 · 影片 1:35','Madaschi95'),
    upperStop('北侧折返梯',[1.244,36.848,-17.426],[1.58,41.216,-10.72],62,'northUpper'),
    upperStop('西端石梯顶端',[1.244,41.348,10.004],[1.244,35.99,17.53],66,'upper'),
    {...upperStop('沿西梯上行 · 21 秒',[8.46,35.056,17.426],[1.244,35.87,17.426],68,'upper'),travel:'scala'},
    churchPhoto({...westFrames[0],key:'skarkkai',title:'西立面正面 · 对照实拍'}),
    {...shot('王宫前的两道扶壁 · 实拍',terraceFit.eye,terraceFit.fly,terraceFit.fov),up:terraceFit.up,reference:'close176'},
    upperStop('门楣上的飞扶壁',[44.738,35.046,17.551],[49.119,38.226,17.481],52),
    shot('南坡石板的纹路',[38.767,28.521,23.619],[36.489,26.11,25.875],52),
    shot('扶壁间的四排石板',[35.2,32.05,20.545],[35.2,25.784,27.208],53),
    upperStop('北廊的披风石像',[34.067,36.844,-17.163],[30.974,37.814,-17.44],36),
    upperStop('北面穿廊',[38.693,35.017,-17.563],[31.692,36.384,-17.429],55),
    shot('门扇上的四叶饰',[-3.641,2.513,-2.871],[-.27,3.47,-1.217],25.93),
    shot('青铜双扇门',[-3.61,1.676,-.044],[-.3,4.04,-.005],44),
    shot('南门垛的狮首',[-4.554,9.844,2.832],[-1.576,9.954,3.456],32),
    {...shot('从南侧看中央门洞',[-7.2933,.7593,2.1845],[-2.41236,3.56728,.11286],90.3279),up:[-.430772,.883731,.18291],reference:'con'},
    {...shot('从北侧仰望门楣',[-4.5553,1.4614,-1.2834],[.940795,3.31331,.25392],106.07718),up:[-.298603,.951163,-.078267],reference:'dattola'},
    shot('圣母与礼戟',[90.89,102.612,3.04],[97.6,106.46,0],49),
    shot('光环与星冠',[104.864,104.31,-2.62],[97.6,106.55,.04],38),
    shot('点亮金像的两层灯阵',[94.097,103.216,1.604],[97.6,104.541,.01],41),
    shot('八角镂窗与坐像',[90.397,95.612,-3.972],[97.6,94.239,0],44),
    shot('卷叶与星光',[88.911,94.637,.343],[97.6,98.55,0],62),
    shot('西门的胸像',[-8.348,5.862,-7.614],[-2.8,6.782,-7.61],47),
    shot('门边的福音使者',[-5.68,8.785,9.18],[-3.14,8.616,9.18],76),
    lowerStop('下廊的披风武士',[47.583,30.041,-28.17],[49.051,30.315,-28.54],56,'air',44.8),
    lowerStop('双涡卷和十字花',[45.437,30.814,-26.844],[45.437,30.824,-29.79],18,'air',44.8),
    shot('石栏尖顶',[45.53,naveRail.palm-.377,-7.36],[44.8+naveRail.pitch*.5,naveRail.palm-.443,-naveRail.z],28),
    lowerStop('北坡石缝',[64.915,27.322,-26.306],[64.191,26.171,-27.4],42,'air',64),
    ...gallery.map(lowerView).map(([key,eye,target,fov,,up,[dx,dy]],i)=>churchPhoto({
      key,eye,target,fov,up,title:i?'从上廊看扶壁与尖塔':'两座扶壁之间的石栏',
      frame:i?[4128,3096]:[4537,3211],hShift:2*dx,shift:2*dy
    })),
    shot('教堂前庭与两侧坡道',[-41.91,28.61,46],[-6.83,3.554,13],56),
    shot('广场的五级踏步',[-29.86,.986,1.53],[-27.745,-.37,3.58],38,'walk'),
    {...shot('旧洗礼堂的八角刻线',[-13.918,22.17,-6.049],[-13.918,-1,-6.049],58),up:[1,0,0]},
    shot('穿过花岗岩前庭',[-24.74,1.624,11.51],[5,1.745,8],44,'walk'),
    shot('从南侧坡道上来',[-5.65,.697,40.62],[-5.7,1.36,23.22],45,'walk'),
    shot('从广场望向主门',[-55.006,1.271,.255],[0,5.14,-.025],21.197),
    shot('西立面与北面扶壁',[-117.9,29.337,-49.67],[14,30.897,-5],46),
    shot('青铜门前的游客',[-5.584,1.63,1.813],[-.19,2.61,-.319],54,'walk'),
    shot('铜门下沿的铭文',[-3.194,1.631,.34],[-.25,.636,-.082],35,'walk'),
    shot('南侧双垛的两层浮雕',[-16.51,4.15,7.78],[-2.931,5.491,7.78],51),
    shot('从侧面看托座与雕像',[-7.343,4.623,7.124],[-3.117,6.965,7.713],61),
    shot('双垛下的石刻',[-8.12,2.35,4.77],[-3.195,2.84,6.376],30),
    shot('正门与《创造夏娃》',[-28.62,1.353,-.034],[-1.3,7.711,-.034],38.5596),
    shot('花带里的鸟与绸结',[-3.615,1.636,3.372],[-1.619,2.423,3.665],48,'walk'),
    shot('狮爪、花带与卷涡',[-6.685,9.325,1.442],[-1.49,9.873,2.536],42),
    shot('衔环的狮头',[-4.539,9.563,-2.876],[-1.821,9.714,-2.575],48),
    shot('从侧面看卷草托座',[-5.431,11.981,4.416],[-1.918,10.893,2.722],55),
    shot('山花上方的四个狮首',[-62.6,6.593,.018],[0,14.161,0],8.06),
    documented('《创造夏娃》与带翼头像',upperGate[8]),
    documented('檐下的群像 · 2007 年机位',upperGate[7]),
    documented('仰看檐口卷草与树干',upperGate[9]),
    shot('从高处看石雕凹槽',[-7.721,13.809,.8],[-1.718,12.89,.126],34),
    {...shot('后殿正中 · 维斯孔蒂家徽',[173.38,1.521,-.31],[150.53,23.81,-.06],22.23),reference:'raza56'},
    {...shot('从窗台数到最上面的石栏',[171.47,1.536,-.37],[150.69,16.21,.2],69),reference:'raza48'},
    {...shot('从北面看东窗和扶壁',[172.585,1.493,-30.43],[148.071,16.52,-5.29],48.71),reference:'raza47'},
    {...shot('第二天阳光里的天使和徽章',[162.82,17.4,-.237],[150.721,22.819,-.1],42),reference:'raza57'},
    shot('十道盘卷的火焰',[153.85,23.987,.219],[150.489,23.943,.011],56.27),
    shot('书架前的圣母',[154.874,20.39,3.12],[150.502,20.459,3.682],34),
    shot('跪姿的报喜天使',[154.874,20.39,-3.12],[150.502,20.459,-3.682],34),
    shot('弧形托座下的盾徽',[153.778,18.956,1.819],[150.437,19.256,1.883],29),
    shot('石制小尖山和叶饰',[155.959,12.846,-2.644],[150.46,12.65,-3.16],52),
    {...shot('从南侧看十跨石栏',[180.579,3.131,49.65],[145.1,20.33,14.82],41),reference:'incline50'},
    {...shot('南侧斜窗 · 新约',[168.02,6.38,36.21],[144.475,17.57,14.264],44),reference:'incline51'},
    {...shot('新约窗的卷叶和窗心',[153.97,23.358,24.67],[144.475,23.477,14.264],55),reference:'incline53'},
    {...shot('北侧斜窗 · 旧约',[164.68,3.612,-35.303],[144.475,18.06,-14.264],48),reference:'incline54'},
    {...shot('旧约窗的八瓣花饰',[153.068,21.1,-23.141],[144.475,23.4,-14.264],56),reference:'incline55'},
    ...westLights.map((q,i)=>({...documented(['西立面的五瓣花窗','北侧八臂花窗与托头像','正中上下两层花窗'][i],q),reference:q.key})),
    shot('南坡飞扶壁 · 屈膝持物像',[31.5365493,45.13,16.86717485],[30.89336572,44.95,18.21563726],42),
    shot('南坡飞扶壁 · 合手长袍像',[39.40612922,45.13,16.67766303],[39.74220609,44.95,18.13337191],42),
    ...milanGates.map(g=>({...shot('西立面 · '+g.name+'外',[-3.72,1.63,g.axis],[.61,2.03,g.axis],69,'walk'),gate:g.key})),
    ...northWalk,
    ...raffaele,
    ...summitVisits.map(q=>q.frame?churchPhoto(q):q)
  ]},
  {id:'bridge',name:'查理大桥',latin:'Karlův most',region:'布拉格',pin:[-62,-8],views:[
    shot('隔河望城堡',[90,30,266],[-493,53,-272],35),
    shot('沿桥往小城',[47,0,11.73],[-255,19,-55],57,'walk'),
    shot('铜像与河岸',[-91.2,0,-13.4],[-89.31,15.96,-19.44],48,'walk'),
    shot('拱券倒影',[38,7,165],[-68,9,-6],41),
    shot('东岸桥塔',[-21,28,-18],[154,30,39],37),
    shot('俯瞰伏尔塔瓦河',[-34,180,421],[-65,11,-7],45),
    shot('圣若望的铜牌',[-89.985,0,-15.703],[-89.584,14.858,-17.875],54,'walk'),
    shot('桥上的群雕',[-55.82,0,-8.4],[-58.84,16.45,-13.38],63,'walk'),
    observed('河畔亮灯 · 实拍机位',27452,2),
    shot('东塔门前',[136,0,32.6],[145.05,15.12,35.05],65,'walk'),
    shot('穿过东塔',[149.7,0,36.38],[174,13,43],66,'walk'),
    shot('回望西塔',[-357,0,-83.1],[-329.9,13,-81.4],63,'walk'),
    shot('小城门洞',[-315.6,0,-78.66],[-329.52,13.4,-81.025],58,'walk'),
    shot('两道拱墙之间',[-332.8,0,-81.02],[-334.04,19.5,-81.025],69,'walk'),
    shot('西桥双塔',[-296.54,0,-69.5],[-329.52,22.01,-82.54],60,'walk'),
    shot('海关楼与西桥门',[-309.32,0,-74.13],[-325.17,11.5,-78.23],55,'walk'),
    shot('海关楼的石扇',[-318.49,0,-79.71],[-320.61,11.17,-73.65],62,'walk'),
    shot('十字军广场回望', [187,0,39.43],[149.47,17.42,36.69],53,'walk'),
    {...shot('桥灯与老城桥塔 · 实拍机位',[-131.241868,14.431308,-19.069601],[-38.10511,14.803101,-6.365032],17.73384),up:[-.003268,.999981,-.005309],reference:'bridge1400'},
    shot('桥面六排石带',[-110.5,0,-13.49],[-109.61,13.01,-13.25],58,'walk'),
    shot('五颗金星与铜像',[-90.17,0,-14.43],[-89.584,15.724,-17.875],62,'walk'),
    shot('铜牌中央的拉丁文',[-89.787,0,-16.73],[-89.643,14.827,-17.526],52,'walk'),
    shot('桥头灯与石栏',[159.1,0,37.411],[175.41,13.26,31.18],49,'walk'),
    ...carolus.map(({key,eye,target,fov,up},i)=>({
      ...shot(i?'从桥塔望查理四世':'查理四世与四大学院',eye,target,fov),up,reference:key
    })),
    shot('八角石座与铁栏',[166.669,0,26.588],[170.644,11.41,23.53],53,'walk'),
    shot('国王手中的文书',[170.882,16.872,26.299],[171.89,16.53,21.714],43),
    ...serafinsky.map(({key,label,eye,target,fov,up})=>({...shot(label,eye,target,fov),up,reference:key})),
    shot('门阶西侧的十字星',[190.044,0,24.6879],[189.5291,7.948,21.2479],49,'walk'),
    shot('门阶东侧的弧形石带',[202.8752,0,28.0498],[203.2954,7.72,24.8989],48,'walk'),
    ...['ks51L','ks34L'].map((key,i)=>{
      const {eye,target,fov,up}=monastery.frames[key]
      return {...shot(i?'灯下的修道院':'桥头与临河山花',eye,target,fov),up,reference:key,sky:i?2:0}
    }),
    shot('金盾上的十字与星',[120.4,22.74,-11.4],[154.997,26.36,-2.61],23),
    shot('灰板瓦上的灯架',[178.785,27.631,13.2],[176.145,25.35,8.188],40),
    ...['ks85L','ks83L','sv143L'].map((key,i)=>{
      const {eye,target,fov,up}=saviour.find(p=>p.key===key)
      return {...shot(['圣救主堂的门廊与双塔','从桥塔看圣救主堂','从纪念碑望向圣救主堂'][i],eye,target,fov),up,reference:key}
    }),
    shot('圣救主堂门廊里的黑白石砖',[213.82,0,38.46],[219.79,7.857,38.42],64,'walk'),
    shot('沿三座券门穿行',[218.647,0,46.64],[218.717,9.252,31.63],61,'walk'),
    shot('圣救主堂上方的立像',[209.452,21.87,45.12],[217.214,21.78,38.202],34),
    ...bridgeFilm.map(({key,label,eye,target,fov,up})=>({...shot(label,eye,target,fov),up,reference:key})),
    ...saviour.filter(p=>p.key==='sv35L').map(({eye,target,fov,up,key})=>({
      ...shot('从塔拱里看两列圣人',eye,target,fov),up,reference:key
    })),
    shot('花池边望城堡',[161.291,0,24.324],[155.248,9.234,18.793],49,'walk'),
    shot('沿河回望铜像与双塔',[150.652,0,17.03],[166.566,11.11,21.912],52,'walk'),
    shot('从广场看见伏尔塔瓦河',[167.64,0,21.82],[151.753,10.67,17.91],53,'walk'),
    shot('查理大桥博物馆',[182.87602,0,18.38764],[185.19329,10.238,12.26448],59,'walk'),
    shot('十字与红星下的铭牌',[184.06303,0,15.89838],[185.18884,10.563,12.28089],48,'walk'),
    {...shot('博物馆的镂空数字',museum.eye,museum.target,museum.fov),up:museum.up,reference:museum.key},
    {...observed('隔河望城堡 · 暮色渐深',27452,2),travel:'river'},
    shot('旧砖厂的木塔楼',[-45,18.1,-158.8],[-64,13.6,-173],38),
    shot('双层瓦坡与天窗',[-62,14.02,-155],[-68,11.36,-163],43),
    shot('近看临河屋脊',[-80.4,14.67,-147.51],[-88,12.96,-152.62],42),
    shot('北翼的两座老虎窗',[-54.335,22.506,-201.022],[-64.617,9.79,-198.212],52),
    {...riverside.at(0,()=>0),label:'沿露台走向查理桥',travel:'riverside'},
    ...betweenTables,
    alongBank('四月的临河餐桌',[-79.12,0,-148.188],[-84.93,4.517,-142.53],58,'brickApril'),
    alongBank('桌椅下的拼石地面',[-74.019,0,-151.22],[-74.55,3.76,-152.321],57,'brickApril'),
    {...yard.at(0,()=>0),label:'沿石阶走进砖厂旧院',travel:'yard'},
    ...framedCourt,
    alongBank('博物馆的门楣',[-80.601,0,-176.069],[-75.989,8.534,-169.147],46,'brickWorks'),
    alongBank('四月的院落',[-91.472,0,-176.219],[-75.237,10.538,-172.771],49,'brickApril'),
    alongBank('八月的白伞',[-91.472,0,-176.219],[-75.237,10.538,-172.771],49,'brickAugust'),
    alongBank('夏日的柱廊',[-87.368,0,-176.656],[-78.379,8.842,-184.05],52,'brickAugust'),
    alongBank('门廊下的晚灯',[-88.978,0,-173.087],[-82.56,9.939,-169.35],67,'brickDusk',2),
    ...brickStations(churchPhoto)
  ]},
  {id:'francis',name:'圣方济各堂',latin:'Kostel sv. Františka z Assisi',region:'布拉格',pin:[197.119,20.139],views:[
    ...serafinsky.map(({key,label,eye,target,fov,up})=>({...shot(label,eye,target,fov),up,reference:key})),
    shot('铜穹顶下的台阶',[194.561,0,29.673],[197.282,14.062,20.087],61,'walk'),
    shot('主门石阶顶端',[196.434,0,22.7113],[197.0625,11.92,20.3495],63,'walk'),
    shot('回望广场和桥塔',[196.569,0,22.076],[150.933,17.164,36.919],53,'walk'),
    shot('椭圆穹顶与灯亭',[180.872,43.51,36.542],[200.556,38.174,7.09],47)
  ]},
  {id:'salvator',name:'圣救主堂',latin:'Kostel Nejsvětějšího Salvátora',region:'布拉格',pin:[220.191,38.379],views:[
    ...['ks85L','ks83L','sv143L'].map((key,i)=>{
      const {eye,target,fov,up}=saviour.find(p=>p.key===key)
      return {...shot(['门廊与双塔','从桥塔看圣救主堂','从纪念碑望向圣救主堂'][i],eye,target,fov),up,reference:key}
    }),
    shot('西门廊的铺地',[213.82,0,38.46],[219.79,7.857,38.42],64,'walk'),
    shot('廊下正门',[217.469,0,38.412],[220.19,11.109,38.379],64,'walk'),
    shot('檐上的立像',[209.452,21.87,45.12],[217.214,21.78,38.202],34),
    shot('从门廊回望桥头',[218.27,0,38.382],[169.145,13.608,33.537],57,'walk')
  ]},
  {id:'mala',name:'小城红瓦',latin:'Malá Strana',region:'布拉格',pin:[-419,-82],views:[
    shot('圣尼古拉与城堡',[-364,88,38],[-676,98,-350],43),
    shot('屋顶与石巷',[-383,56,-52],[-620,53,-192],49),
    shot('钟楼和铜绿圆顶',[-515,77,-211],[-620,58,-161],44),
    shot('小城广场',[-662,0,-154],[-602,44,-166],62,'walk'),
    shot('回望老城',[-573,112,-220],[84,25,12],40),
    shot('帕尔菲宫的红瓦',palffyView.eye,palffyView.target,palffyView.fov),
    shot('越过老虎窗',[-428,32,-511],[-429,22,-485],50),
    observed('隔着红瓦看城堡 · 实拍机位',44880),
    {...observed('横移看屋脊 · 2.88 至 6.56 秒',44880),travel:true},
    shot('盖瓦与斜坡',[-566,52,-183],[-568.4,44,-193],58),
    {...shot('穿过小城桥门 · 步行 76 秒',[-325.8,0,-80.52],[-337.81,14.41,-80.32],62,'walk'),travel:'mostecka'},
    ...arcadeCameras.map(({label,eye,target,fov,up,key,shift,hShift})=>({...shot(label,eye,target,fov),up,shift,hShift,reference:key})),
    {...shot('华伦斯坦街的黑白方格',checker.camera.eye,checker.camera.target,checker.camera.fov,'walk'),up:checker.camera.up,reference:'valStone'},
    shot('花园门前的两段拼石',[-256.298,14.36,-489.742],[-245.542,5.83,-504.719],49),
    shot('沿花格走向第二道门',[-258.3,0,-494.5],[-235.09,4.63,-512.4],64,'walk'),
    ...[...bridgeRoofs,...bridgeSummers].map(q=>({...documented(q.title,q.fly),mode:'air',reference:q.key})),
    {...documented(tileProfile.title,tileProfile.fly),reference:'roof19'},
    {...shot('屋脊下的红挂件',[-384.62,25.367,-102.167],[-390.451,24.144,-103.21],28),reference:'roof19'},
    {...shot('从烟道旁看三扇红屋窗',[-378.87,26.141,-95.053],[-384.856,24.228,-103.621],38.31),reference:'roof19'},
    {...shot('莫斯特街的双卷纹山墙',[-366.67,19.72,-81.93],[-371.09,20.54,-95.06],36),reference:'roof19'},
    {...shot('八格天窗和檐沟',[-361.015,21.107,-102.11],[-364.918,20.979,-103.111],44.203),reference:'roof16'},
    {...shot('内院露台的夏日遮阳伞',[-362.257,33.177,-137.61],[-370.513,26.654,-139.446],44.17),reference:'roof16'}
  ]},
  {id:'nicholas',name:'小城圣尼古拉教堂',latin:'Kostel sv. Mikuláše · Malá Strana',region:'布拉格',pin:[-577,-162],views:[
    shot('小城广场与西立面',[-648.2,0,-162.68],[-625.5,31.5,-163.28],68,'walk'),
    shot('从南面看钟楼',[-570,74,-64],[-582,60,-161],46),
    shot('西面山花',[-653,39,-161.8],[-625.3,44,-163.2],51),
    shot('右侧入口',[-631.55,0,-152.7],[-626.17,20.2,-152.64],68,'walk'),
    shot('从穹顶回望布拉格城堡',[-493,99,-82],[-672,86,-295],49),
    {...shot('三门与双山花 · 广场实拍',[-667.162,19.7763,-161.8771],[-624.1848,33.0603,-163.1001],59.79543),up:[-.294824,.9554,.017035]},
    shot('科洛夫拉特纹章',[-632.434,25.86,-162.788],[-625.751,27.332,-163.365],43),
    shot('栏杆与四尊石像',[-635.91,31.41,-168.61],[-626.93,31.815,-163.396],52),
    shot('菱花拼石与弧形踏步',[-632.19,0,-166.36],[-629.39,17.171,-164.502],56,'walk'),
    shot('北门石柱',[-638.3,0,-175],[-625,24.2,-165],59,'walk'),
    ...malaChecks.map((q,i)=>({...documented(i?'弯轨与小城旧市政厅':'小城广场电车站',q.fly),reference:q.key})),
    ...velChecks.map((q,i)=>({...documented(i?'从托马什街口望凸窗':'日晷下的三道拱廊',q.fly),reference:q.key})),
    ...[...letenskaChecks,...smirChecks,...thomasPortals,...schnellChecks,...portalChecks,...northChecks,...northernPair].map(q=>({...documented(q.title,q.fly),mode:q.key==='tom43'?'air':'walk',reference:q.key})),
    ...crownChecks.map(churchPhoto),
    {...churchPhoto({...collegeDoor,key:'grDoor',title:'白鹰之家旁的 5/28 号门',mode:'walk'})},
    {...shot('十字架下的信德寓像',faith.eye,[-576.91,24.7,-146.75],29,'walk'),up:faith.up,reference:'faith'},
    ...karmelChecks.map(q=>({...documented(q.title,q.fly),mode:'walk',reference:q.key})),
    ...ridgeChecks.map(churchPhoto),
    ...professedChecks.map(churchPhoto),
    ...trinityChecks.map(churchPhoto),
    ...precinctChecks.map(churchPhoto),
    ...innChecks.map(churchPhoto),
    shot('东墙的星冠与三尊立像',[-549.168,45.361,-164.08],[-559.068,44.288,-162.18],39),
    shot('从石栏望向城堡',[-545,43.246,-151.07],[-559.08,43.51,-162.15],36),
    shot('东墙山花与六角铅格窗',[-542.41,42.05,-166.72],[-558.98,40.853,-162.188],47),
    shot('小铜塔的两层拱廊',[-554,52.1,-174],[-568.739,53.65,-177.632],51),
    shot('从小铜塔回望广场',[-573.25,54.8,-174.199],[-568.739,53.1,-177.632],55),
    shot('学院拱廊尽头的铁栅',[-566.9419,14.84,-188.825],[-571.7833,15.07,-188.9766],56,'walk'),
    shot('穿过门廊回望电车道',[-568.5759,14.7,-189.2838],[-559.9951,15,-188.5392],53,'walk'),
    shot('北街旗杆下的拱洞',[-640.5731,20.69,-224.0802],[-640.4015,24.442,-236.2036],66,'walk'),
    shot('校舍南坡的四扇屋窗',[-648.8182,49,-228.43],[-638.2835,43,-242.1556],54),
    shot('圣三柱下仰望圣母',[-646.65,20.1,-188.8],[-647.16,24.05,-199.91],65,'walk'),
    shot('石柱脚下的铁链与嵌花',[-641,21,-192.9],[-646.7,20.56,-198.38],53,'walk'),
    shot('十字架旁的圣子与圣父',[-646.2,28.7,-193.3],[-647.16,27.35,-199.91],56),
    shot('列支敦士登宫正中五列窗',[-646.0153,21,-182.7256],[-670.0694,28,-181.4784],57,'walk'),
    shot('石阳台下的三道拱门',[-659.6493,20.31,-183.7378],[-669.0959,22.18,-181.5745],60,'walk'),
    shot('从宫门内望回广场',[-669.5581,20,-181.6401],[-668.4557,21.1,-182.4248],76,'walk'),
    shot('从宫顶看八道弧形气窗',[-666.2992,47,-145.6832],[-675.2275,40,-157.7486],78),
    shot('哈蒂格宫的弧形石阳台',[-661.5501,18.7,-139.0977],[-661.9951,21.3,-132.4124],56,'walk'),
    shot('沿哈蒂格宫通道回到广场',[-664.181,18.76,-123.3207],[-660.8376,19.687,-136.5802],59,'walk'),
    shot('哈蒂格宫的弧形气窗',[-654.0165,42.511,-132.2044],[-657.3448,41.213,-128.3689],48),
    shot('三金冠之家的三扇老虎窗',[-632.8857,35,-137.4602],[-642.5001,29,-129.2278],58),
    shot('露台旁的菱花石路',[-650.317,17.4,-132.6423],[-642.6713,17.93,-136.1608],70,'walk')
  ]},
  {id:'castle',name:'圣维特大教堂',latin:'Katedrála sv. Víta',region:'布拉格',pin:[-771,-488],views:[
    shot('城堡南坡',[-832,126,-304],[-765,111,-489],43),
    shot('南塔与中殿',[-701,120,-365],[-778,111,-495],49),
    shot('回望河湾',[-855,182,-449],[-82,20,-52],46),
    shot('西面双塔',[-947,124,-525],[-783,108,-489],46),
    shot('西门前',[-856.576,74.3,-458.408],[-832.24,86.18,-467.56],65,'walk'),
    shot('黄金门',[-760,74.23,-426],[-777,84,-466],37,'walk'),
    observed('第三庭院仰望南塔 · 实拍机位',11167),
    shot('城堡广场的八臂煤气灯',[-1036.85,0,-343.6],[-1027.49,78.37,-346.21],55,'walk'),
    shot('灯臂、垂链与铸铁人像',[-1030.268,77.41,-344.13],[-1027.49,79.02,-346.21],49),
    documented('钟塔望西 · 双尖塔与菱纹屋面',vitusExterior.w14),
    documented('钟塔望东 · 飞扶壁与圣乔治',vitusExterior.v19,1.06),
    documented('俯瞰第三庭院的铺石',vitusExterior.v60),
    {...documented('第三庭院 · 铜像与水池',fountain.y31),mode:'walk'},
    {...documented('圣乔治与龙',fountain.y4),mode:'walk'},
    ...fountainFilm.map((q,i)=>({...documented(['圣乔治喷泉与方尖碑 · 11 秒','战马与龙首喷口 · 18 秒'][i],q),reference:q.key})),
    {...documented('老教务长府 · 西门和弧形石阶',provost.m11),target:[-827.726287,82.146,-434.18583],mode:'walk',fov:65},
    documented('从南塔俯瞰老教务长府',provost.m72),
    {...documented('老教务长府 · 十二级弧阶',provost.m56),mode:'walk'},
    {...documented('王宫与教堂之间的双拱',castleStudy.c0),mode:'walk',target:[-710.222,74.322,-491.693],fov:38.3},
    {...documented('从第三庭院望向王宫回廊',castleStudy.c13,1.35),mode:'walk',target:[-816.335,75.79,-391.678],fov:51.4},
    {...documented('圣乔治大殿 · 红墙和双塔',castleStudy.w3),mode:'walk',target:[-704.599,76.06,-499.58],fov:43.1},
    {...documented('圣乔治大殿 · 东侧石台和半圆后殿',eastFacade.e18.walk),mode:'walk'},
    {...documented('穿过庭院望向三座塔',castleYard.q83.walk),mode:'walk'},
    {...documented('大南塔下的金门',castleYard.u6.walk),mode:'walk'},
    {...documented('圣维特西门 · 三重尖拱',gates.d80.walk),mode:'walk'},
    {...documented('西面双塔与创世玫瑰窗',gates.d55.walk),mode:'walk'},
    {...documented('入夜后仰看圣维特西立面',gates.d162.walk),mode:'walk',reference:'d162',sky:2},
    {...documented('圣维特中央铜门 · 左扇浮雕',bronze.w2.walk),mode:'walk'},
    {...documented('方尖碑和新皇宫',palace.q67.walk),mode:'walk'},
    documented('越过皇宫屋脊看小城红瓦',palace.q105,.62),
    documented('俯看总统阳台与庭院方格',palace.q37,.66),
    {...documented('西翼的铜皮烟囱与铁门',palace.q114.walk),mode:'walk'},
    ...hillViews.map((q,i)=>({...documented(i?'旧王宫 · 红瓦与石廊':'从佩特任山望向城堡',q.fly),reference:q.key})),
    ...['hG64','hA27'].map(k=>hillChecks.find(q=>q.key===k)).map((q,i)=>({...documented(i?'沿花园望向路德维克翼':'南苑仰望新旧王宫',q.fly),reference:q.key}))
  ]},
  {id:'tyn',name:'老城广场与泰恩双塔',latin:'Staroměstské náměstí',region:'布拉格',pin:[737,-111],views:[
    shot('钟楼与双塔',[595,63,-89],[797,40,-139],47),
    shot('广场步行',[675,0,-108],[782,37,-132],55,'walk'),
    shot('抬头看尖顶',[720,0,-116],[784,51,-129],60,'walk'),
    shot('老城屋顶',[735,122,-242],[518,38,-2],50),
    shot('广场铺石与子午线',[703.98,0,-113.76],[703.52,7.42,-113.68],52,'walk'),
    shot('朝向圣母柱',[703.12,0,-119],[703.3,12.1,-96.5],63,'walk'),
    shot('扬·胡斯纪念碑',[690,0,-114],[688.37,11.8,-136.6],51,'walk'),
    shot('天文钟双盘',[665.04,9.08,-41.37],[659.1,13.72,-53.86],57,'walk'),
    shot('圣母柱与金星环',[695.3,23.52,-98.87],[703.35,22.36,-96.54],27),
    shot('圣母柱拉丁铭文',[697.41,10.61,-98.52],[703.34,12.27,-96.53],39,'walk'),
    shot('胡斯与双塔',[668.214,0,-135.01],[689.31,16.83,-135.31],37.4,'walk'),
    shot('铜像下的铭文',[683.34,0,-120.34],[689.65,11.28,-135],44,'walk'),
    {...shot('穿过骑楼去泰恩教堂 · 36 秒',[725.90,0,-110.78],[748.57,20,-118.47],60,'walk'),travel:'tyn'},
    shot('泰恩学校骑楼',[742.067,0,-117.744],[749.12,10.827,-119.702],64,'walk'),
    shot('拱廊尽头的天光',[758.7,0,-121.97],[771.48,10.2,-126.34],61,'walk'),
    shot('西门前三级台阶',[771.03,0,-126.41],[777.11,10.94,-127.64],68,'walk'),
    ...oldSquare.map(({eye,target,fov,up},i)=>({
      ...shot(i?'圣母柱与北侧街屋 · 影片机位':'灯球间的泰恩双塔 · 影片机位',eye,target,fov),
      up,sky:0,reference:'ot'+(i+1)
    })),
    shot('路标与八臂球灯',[684,0,-86],[686.04,11.25,-89.76],42,'walk'),
    {...shot('老城圣尼古拉 · 南立面',oldNicholas.eye,oldNicholas.target,oldNicholas.fov),up:oldNicholas.up,reference:'so23L'},
    shot('南门的弧形台阶',[602.69,0,-134.76],[600.973,11.48,-142.91],57,'walk'),
    shot('柱间雕像与圆窗',[603.43,0,-137.36],[605.17,17.47,-144.09],60,'walk'),
    shot('花园东侧的方格石路',[644.94,0,-124.79],[655.51,7.63,-103.65],60,'walk'),
    ...kinsky.map(({label,eye,target,fov,up,key})=>({...shot(label,eye,target,fov),up,reference:key})),
    ...northRow.map(({label,eye,target,fov,up,key})=>({...shot(label,eye,target,fov),up,reference:key})),
    shot('红瓦和金属折坡',[678.767,36.52,-161.396],[659.139,28.726,-169.578],41),
    shot('旧时代与新时代',[665.011,13.34,-163.641],[661.035,13.773,-168.481],37),
    shot('转角托住阳台的人像',[645.34,11.78,-153.89],[646.926,13.42,-160.15],53),
    shot('火灾中的布拉格',[694.313,31.959,-185.363],[689.079,31.466,-191.659],39),
    shot('弧形铺石与车道',[660.193,20.14,-149.012],[652.72,6.32,-158.749],54),
    documented('穿过花箱看校舍的圣母像',schoolPoses.sn5),
    documented('从斜侧看花箱和拱门',schoolPoses.sn4),
    documented('九颗石球与百叶窗',schoolPoses.loft),
    documented('从南侧看校舍山花',schoolPoses.side),
    documented('从老市政厅望向红瓦与骑楼',schoolPoses.high),
    ...[['白独角兽之家 · 四座山墙','t603'],['采莱特纳街转角','t603e']].map(([label,reference])=>{
      const {eye,target,fov}=southStudios[reference].walk
      return {...shot(label,eye,target,fov,'walk'),reference}
    }),
    ...[["house117","石钟之家的六扇窗"],["house118","石钟下的巷口"],["house95","石钟之家与泰恩学校"],["house94","从老城广场看两座山墙"],["house115","2005 年的南墙和石窗"]].map(([reference,label])=>{
      const {eye,free,fov}=bellStudies[reference]
      if(reference==='house94')return {...shot(label,[682.42,8.85,-108.43],[743,20,-133],35,'walk'),reference}
      if(reference==='house95')return {...shot(label,[716.71,9.08,-106.27],[741.1,17.3,-138.76],52,'walk'),reference}
      return {...shot(label,eye,free,Math.max(33,fov*1.08),'walk'),reference}
    }),
    shot('从窗柱看四叶窗花',[736.2287,16.33,-136.4199],[739.9219,16.942,-140.2366],39),
    shot('墙角悬着的石钟',[740.3429,13.26,-131.3107],[742.1656,14.044,-134.6028],33),
    shot('石钟之家的板岩坡顶',[733.5672,37.315,-133.3136],[743.4113,32.77,-142.0845],46),
    shot('俯瞰小天窗和屋脊',[762.3031,45.44,-139.6464],[746.438,32.151,-142.7447],48),
    {...shot('广场夜色与空雕像龛',[724.9381,11.25,-121.6995],[740.2861,19.25,-139.9414],66),sky:2},
    documented('从老市政厅看三栋骑楼和石带',eastSquare[3].projection),
    documented('俯看广场路缘的深浅拼石',eastSquare[0].projection),
    shot('沿石带走到石钟之家',[738.65,9.55,-100.7],[735.44,7.77,-125.885],58,'walk'),
    {...shot(kinskyCorner.label,kinskyCorner.walk.eye,kinskyCorner.walk.target,kinskyCorner.walk.fov,'walk'),reference:kinskyCorner.key},
    shot("上层的弧边三角和四叶窗",[736.8901,23.023,-139.1407],[739.8939,23.37,-140.188],38),
    shot("朝向老校舍的两扇窄窗",[745.098,16.465,-133.299],[745.2223,16.73,-136.0595],73),
    shot("门牌和窗上的铁格",[744.1806,9.064,-132.7091],[744.2496,10.307,-135.5172],63,"walk"),
    shot("房檐下的两道盲窗",[749.3805,23.2,-132.5589],[747.7306,22.758,-136.9435],64),
    shot("石板瓦间的金属窗框",[738.3068,31.94,-141.5194],[742.4512,31.75,-143.4453],29),
    shot("从露台看骑楼",[737.21,9.05,-120.006],[741.044,8.61,-123.124],53,"walk"),
    shot("隔着露天餐桌望广场",[745.809,9.12,-114.326],[744.318,8.566,-113.667],63,"walk"),
    ...[...oldHallViews,...storchViews].map(r=>({...shot(r.label,r.walk.eye,r.walk.target,r.walk.fov,'walk'),reference:r.key,sky:r.night?2:0})),
    {...shot(storchLookout.label,storchLookout.fly.eye,storchLookout.fly.target,storchLookout.fly.fov),reference:storchLookout.key}
  ]},
  {id:'fiore',name:'圣母百花大教堂',latin:'Santa Maria del Fiore',region:'佛罗伦萨',pin:[513,-500],views:[
    shot('圆顶与乔托钟楼',[-83,83,115],[67,45,0],46),
    shot('主教座堂正门',[-20,1.63,-4],[1,19,0],78,'walk'),
    shot('八角穹顶',[73,109,98],[107,78,0],48),
    shot('彩色大理石钟楼',[-59,60,32],[13,41,26],58),
    shot('俯瞰八条石肋',[92,183,-18],[105,73,0],49),
    shot('圣若望洗礼堂',[-8,1.63,2],[-45,12,1.25],66,'walk'),
    shot('天堂之门',[-22,1.63,1.23],[-33,3.9,1.23],53,'walk'),
    shot('东门群雕 · 实拍 12.4 秒',[-16,1.638,1.24],[-28.355,11.87,1.246],40,'walk'),
    shot('南侧露台与圆顶',[8.83,31.738,18.61],[80.71,45.218,18.487],54),
    shot('乔托钟楼东门',[24.49,1.636,31.16],[15.12,4.782,31.16],61,'walk'),
    registered('南侧石肋与金球','flankF_110'),
    registered('钟楼下的斜铺石面','piazzaF_46'),
    registered('站在东坡回望主脊','m4_0'),
    shot('南露台的贝壳盲龛',[66.1,31.781,18.824],[89.918,33.251,18.532],52),
    ...[...vele,southFlorence].map(domeStudy)
  ]},
  {id:'agnese',name:'纳沃纳圣依搦斯堂',latin:'Sant’Agnese in Agone',region:'罗马',pin:[680,201],views:[
    shot('双塔与穹顶',[-68,44,32],[12,29,0],54),
    shot('凹面门廊',[-30,1.63,0],[1,15,0],72,'walk'),
    shot('灯亭与圆鼓座',[-22,68,-38],[16,45,0],50),
    shot('四河喷泉',[-11,1.63,26],[-28.5,9.4,17.4],64,'walk'),
    shot('喷泉和双塔',[-48.9,1.63,31.5],[5,16,3],55,'walk'),
    shot('南端 · 摩尔人喷泉',[-27,1.63,-62],[-28.6,2.74,-76.5],53,'walk'),
    shot('北端 · 海神喷泉',[-29,1.63,98],[-28.8,3.05,111],49,'walk'),
    shot('斜铺的小方石',[-19,1.63,-30],[-20,-.33,-32],62,'walk'),
    shot('纳沃纳广场全景',[-18.99,48.54,-104],[-25,14.54,21],63),
    domeStudy(navonaOblique),
    registered('南侧斜望双塔','pam_46'),
    registered('从广场北端回看','vetD'),
    ...['npNic_12','npNic_11'].map((key,i)=>{
      const c=lorenesi.find(q=>q.key===key).camera
      return {...shot(i?'圣尼各老堂 · 门前看山花':'洛林人的圣尼各老堂 · 街角',c.slice(0,3),c.slice(3,6),c[6],'walk'),up:c.slice(8,11)}
    }),
    ...agoneCameras.map(domeStudy),
    shot('穿楼街口 · 通往五弯月广场',[-44,1.72,144.8],[-56,4.14,152.49],71,'walk'),
    ...navonaViews.map(({key,title,camera:c})=>({...shot(title,c.slice(0,3),c.slice(3,6),c[6],'walk'),reference:key}))
  ]},
  {id:'loreto',name:'洛雷托圣母堂',latin:'Santa Maria di Loreto',region:'罗马',pin:[859,195],views:[
    shot('图拉真广场双堂',[-89,55,27],[0,19,33],54),
    shot('砖与石灰岩',[-19,1.63,0],[3,12,0],60,'walk'),
    shot('双层灯亭',[-21,42,22],[10,31,0],45),
    shot('图拉真柱',[-49,1.63,10],[-22,14,32],65,'walk'),
    shot('乌尔皮亚大殿遗址',[-117,9,62],[-16,8,25],47),
    shot('双堂与石松',[-145,34.44,-79.29],[-81.35,28.79,-30.81],22.5),
    shot('街边的弧形石带',[-55,1.63,-21],[-6,10.54,11],54,'walk'),
    shot('从威尼斯广场看双堂',[-26,14.54,-53],[6,12.54,6],59),
    registered('双堂和图拉真柱 · 实拍位','px_2'),
    registered('洛雷托正门与三角山花','smdl37'),
    registered('圆鼓座与灯亭的拱廊','smdl72'),
    registered('从背街看小钟楼','smdl70'),
    // The 2006 view from Vittoriano falls behind a Prague courtyard.
    // Fly over the open street. The study keeps the photograph's exact pose.
    {...shot('从高处俯看双堂',[-56.9,39.54,-87.65],[-6,17.54,12],41),reference:'vetC'},
    registered('从广场北端看双堂','d2_6'),
    registered('洛雷托夜色','d2_4'),
    registered('圣名堂的高处视角','d2_10'),
    registered('圣名堂的圆拱门','m6_1'),
    shot('图拉真广场的两重圆顶',[-124,5,77.276],[-84.122,14.643,74.157],19.867),
    shot('圣名堂的街角',[-37.4,1.4,91.9],[-7.4,25,65.5],55,'walk')
  ]},
  {id:'nome',name:'圣母圣名堂',latin:'Santissimo Nome di Maria',region:'罗马',pin:[840,261],views:[
    shot('南侧圆堂',[-52,43,30],[10,21,0],48),
    shot('通向中央穹顶',[-20,1.63,-3],[0,12,0],65,'walk'),
    shot('椭圆穹顶',[6,65,34],[12,32,0],48)
  ]}
]
export const named=Object.fromEntries(places.map(p=>[p.id,p]))
export function district(city,x,z){
  let value=Infinity,found
  for(const place of places){
    if(city.original&&city.byId[place.id])continue
    const [a,b]=place.pin,d=Math.hypot(x-a,z-b)
    if(d<value){value=d;found=place.id}
  }
  return {id:found,distance:value}
}
export const decks={
  ridge:[4.5,81,0,.75,ridgeWalk],
  upper:[5,74,17.48,.22,walkLevel],
  northUpper:[5,74,-17.48,.22,walkLevel],
  southLower:[5,74,28.54,.38,25.835],
  lower:[5,74,deckZ(-28.54),.38,northSill]
}
export function viewpoint(city,id,index=0){
  const v=named[id].views[index],site=city.byId[id]
  const add=a=>!site?[...a]:[a[0]+site.x,a[1]+site.base,a[2]+site.z]
  const eye=add(v.eye),target=add(v.target)
  if(v.mode==='walk'&&!v.surveyEye)eye[1]=city.ground(eye[0],eye[2])+1.63
  return {...v,eye,target}
}

// Each knot has a look point, a focus length expressed as vertical FOV,
// and a travel time to the next knot. World and gaze are separate splines.
const circuit=[
 ['milan',[222,74.61,378],[406,40.61,312],49,8],
 ['milan',[249,44,298],[381,32,320],51,7],
 ['milan',[307,64,239],[387,49,320],49,6],
 ['milan',[387,80,222],[415,45,320],48,7],
 ['milan',[516,97,240],[417,60,326],44,6],
 ['milan',[550,162,449],[326,26,203],43,6],
 ['milan',[384,150,536],[297,15,132],45,5],
 ['bridge',[203,91,420],[-186,25,-138],42,6],
 ['bridge',[98,33,265],[-522,58,-285],36,6],
 ['bridge',[12,23,104],[-416,54,-232],43,6],
 ['bridge',[-119,35,-4],[-508,58,-191],44,6],
 ['mala',[-311,72,30],[-644,78,-280],47,5],
 ['mala',[-445,87,-53],[-683,77,-296],43,6],
 ['mala',[-511,98,-184],[-741,94,-357],44,6],
 ['castle',[-664,123,-339],[-803,111,-488],50,7],
 ['castle',[-877,156,-359],[-764,109,-481],49,6],
 ['castle',[-971,188,-508],[-680,97,-376],46,7],
 ['castle',[-733,192,-658],[-313,54,-241],47,5],
 ['bridge',[-333,166,-548],[193,32,28],48,6],
 ['fiore',[38,122,-429],[474,62,-442],42,6],
 ['fiore',[318,91,-370],[482,52,-494],46,7],
 ['fiore',[445,123,-508],[523,78,-500],48,6],
 ['fiore',[568,151,-620],[600,42,-288],48,6],
 ['tyn',[606,102,-271],[757,45,-135],46,7],
 ['tyn',[622,68,-142],[795,37,-109],46,6],
 ['tyn',[669,86,16],[709,40,154],55,4],
 ['agnese',[756,86,98],[686,37,220],49,6],
 ['agnese',[667,83,124],[681,37,224],51,5],
 ['agnese',[599,59,172],[693,35,234],52,5],
 ['loreto',[730,61,221],[839,29,229],52,6],
 ['nome',[765,59,260],[848,31,246],51,5],
 ['nome',[810,103,391],[861,42,150],49,6],
 ['milan',[539,122,471],[383,42,284],48,7],
 ['milan',[309,94,473],[372,44,323],48,8]
]
export function itinerary(city){
  const at=new T.CatmullRomCurve3(circuit.map(v=>new T.Vector3(...v[1])),true)
  const aim=circuit.map(([,eye,target])=>{
    const [x,y,z]=target.map((coord,i)=>coord-eye[i])
    return [Math.atan2(x,-z),Math.atan2(y,Math.hypot(x,z)),Math.hypot(x,y,z)]
  })
  const times=[0],n=circuit.length
  for(const v of circuit)times.push(times.at(-1)+v[4])
  const total=times.at(-1)
  // Sample the real skyline whenever parcels change. Lift the whole flight
  // smoothly on approaches, rather than jumping upwards on contact.
  const raw=new Float32Array(n*96),lift=new Float32Array(n*96)
  const start=new T.Vector3(),end=new T.Vector3()
  function clearPath(){
    for(let j=0;j<raw.length;j++){
      at.getPoint(j/raw.length,start)
      let y=city.surface(start.x,start.z)
      for(const [a,b] of [[-3,0],[3,0],[0,-3],[0,3]])
        y=Math.max(y,city.surface(start.x+a,start.z+b))
      raw[j]=Math.max(0,y+8-start.y)
    }
    lift.fill(0)
    for(let j=0;j<raw.length;j++)if(raw[j]>0)
      for(let i=-128;i<=128;i++){
        const k=(j+i+raw.length)%raw.length
        lift[k]=Math.max(lift[k],raw[j]*(.5+.5*Math.cos(i*Math.PI/128)))
      }
  }
  clearPath()
  // Interpolate gaze on the unit sphere. Passing over a former look
  // point must not cause the lens to whip downwards or turn through 180°.
  const diff=(x,y)=>Math.atan2(Math.sin(y-x),Math.cos(y-x))
  function angle(i,u,k){
    const a=aim[(i+n-1)%n][k],b=aim[i][k],c=aim[(i+1)%n][k],d=aim[(i+2)%n][k]
    const delta=diff(b,c),v0=(diff(a,b)+delta)*.5,v1=(delta+diff(c,d))*.5
    return b+delta*(3-2*u)*u*u+v0*u*(1-u)*(1-u)-v1*u*u*(1-u)
  }
  function sample(elapsed){
    const time=T.MathUtils.euclideanModulo(elapsed,total),i=times.findIndex(x=>x>time)-1
    const u=(time-times[i])/(times[i+1]-times[i]),s=(i+u)/n
    const j=Math.floor(s*lift.length)%lift.length
    at.getPoint(s,start)
    const yaw=angle(i,u,0),pitch=angle(i,u,1),radius=T.MathUtils.lerp(aim[i][2],aim[(i+1)%n][2],u)
    end.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(radius).add(start)
    const dy=T.MathUtils.lerp(lift[j],lift[(j+1)%lift.length],s*lift.length-j)
    start.y+=dy;end.y+=dy*.22
    return {id:circuit[i][0],eye:start.toArray(),target:end.toArray(),fov:T.MathUtils.lerp(circuit[i][3],circuit[(i+1)%n][3],u),index:i}
  }
  return {total,sample,clearPath,times,startAt:id=>times[Math.max(0,circuit.findIndex(k=>k[0]===id))]}
}
