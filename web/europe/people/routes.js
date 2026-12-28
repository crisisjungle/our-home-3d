import {ridgeWalk,ridgeFloor,stoneSlope} from '../milan/nave-frame.js'
import {deckZ,sill as northSill} from '../milan/north-frame.js'
import {approaches,promenade} from './mala.js'
import {passages} from './oldTown.js'
import {mosteckaRoute} from '../prague/mostecka/path.js'
// Centre lines stay on the paving. Each bend is joined using an arc with
// continuous tangents. Travel time depends on distance, not knot density.
const distance=([a,b],[c,d])=>Math.hypot(a-c,b-d)
const mix=([x,z],[a,b],k)=>[x+(a-x)*k,z+(b-z)*k]
export function path(points){
  const data=[],n=points.length
  for(let i=0;i<n;i++){
    const p=points[i],a=points[(i+n-1)%n],b=points[(i+1)%n]
    const span=Math.min(4,distance(p,a)*.455,distance(p,b)*.455)
    const start=mix(p,a,span/distance(p,a)),end=mix(p,b,span/distance(p,b))
    for(let j=0;j<=10;j++){
      const u=j/10
      data.push(mix(mix(start,p,u),mix(p,end,u),u))
    }
  }
  let total=0
  const edges=[]
  for(let j=0;j<data.length;j++){
    const a=data[j],b=data[(j+1)%data.length],len=distance(a,b)
    if(len<.0001)continue
    edges.push({x:a[0],z:a[1],start:total,end:total+len,dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len})
    total+=len
  }
  function sample(d,side=0){
    d=((d%total)+total)%total
    let a=0,b=edges.length-1
    while(a<b){const mid=(a+b)>>1;if(edges[mid].end<d)a=mid+1;else b=mid}
    const {x,z,start,dx,dz}=edges[a]
    return {x:x+(d-start)*dx-dz*side,z:z+(d-start)*dz+dx*side,dx,dz}
  }
  return {total,sample}
}
const bridge=[[-287,-65.2],[-275,-60.6],[-265,-57.85],[-235,-50],[-185,-35.5],[-171,-31.5],
  [-155,-27.1],[-121,-18.6],[-75,-10.2],[-35,-3],[-5,2.35],[45,11.2],[75,17.3],[105,24.1],[115,26.4],[125,28.7]]
export function paths(sites){
  const byId=Object.fromEntries(sites.map(s=>[s.id,s])),lanes=[]
  function lane(pts,count,width,speed,id=null,floor=0,room=null){
    const base=byId[id],line=path(pts.map(([a,b])=>[a+(base?.x||0),b+(base?.z||0)]))
    lanes.push({line,count,width,speed,id,square:base?{y:base.y+floor}:null,room})
  }
  const circuit=bridge.map(([x,z])=>[x,z-1.57]).concat([[128,29.4]],bridge.slice().reverse().map(([x,z])=>[x,z+1.57]),[[-289.5,-66.05]])
  lane(circuit,126,1.74,1.31)
  lane([[646,-128],[660,-118],[685,-117.48],[706,-119.33],[711,-108],[699,-103.7],[684,-95],
    [668,-91],[661,-97],[655.22,-109],[649,-121],[644,-130.5]],43,2.12,1.2)
  // Spacing where the three circuits meet in the 8-second camera passes.
  lanes.at(-1).spacing={18:[70.7579,-0.005],20:[79.2157,0.5435],22:[85.5678,0.0443],28:[110.4253,-0.2036],40:[157.3061,0.2739],42:[163.462,0.209]}
  lane([[-657,-209],[-649.9,-208.88],[-639.51,-207.442],[-638.396,-194.317],[-637.438,-178.616],[-637.289,-157.909],[-638.147,-151.642],[-646.51,-143],[-652.541,-145.935],[-651.78,-161.61],[-656.452,-183.07]],23,1.18,1.1)
  lanes.at(-1).district='trinity'
  lane([[-784,-432],[-765,-441],[-752,-436],[-760,-426],[-780,-422]],11,1,1.31)
  lane([[-13,-37],[-14,29],[-23,27],[-68,29],[-89,23],[-87,-29],[-68,-39],[-53,-41],[-50,-34],[-31,-29]],58,3.8,1.19,'milan')
  lane([[-21,-12],[-33,-24],[-78,-18],[-83,-5],[-79,10],[-63,17],[-25,16]],45,3.7,1.28,'milan')
  lane([[-20,44],[41,43],[52,40],[30,37],[-1.35,39],[-2.14,43.42]],18,1.42,1.25,'milan')
  lane([[-52.16,-47],[-50.28,-136],[-50.28,-145],[-52.65,-160],[-53.32,-245],[-51.51,-253],[-49.7,-245],[-48.8,-163],[-48.15,-47]],60,1.22,1.13,'milan')
  lane([[-53,48],[-53,91],[-50.5,95],[-47.9,90],[-48,48]],14,1.23,1.27,'milan')
  // DC110: most walkers cluster at the western end of the raised path.
  // Both lanes stay on the slab even at the projecting transverse caps.
  lane([[6,-.428],[22,-.428],[23.6,0],[22,.428],[6,.428],[4.72,0]],9,.056,.79,'milan',ridgeWalk+1)
  if(byId.milan){
    const {line}=lanes.at(-1),{z,y}=byId.milan
    line.roofAt=p=>y+1+ridgeFloor(p-z)
    line.slopeAt=p=>stoneSlope(p-z)
    lanes.at(-1).district='naveRidge'
  }
  lane([[6,17.27],[45,17.27],[45,17.69],[6,17.69]],3,.01,.78,'milan',34.426)
  lane([[11,-28.87],[47,-28.87],[47,-28.21],[11,-28.21]].map(([x,z])=>[x,deckZ(z)]),4,.01,.86,'milan',northSill+1)
  lane([[-12,-35],[-12,34],[-22,33],[-22,-33]],33,2.3,1.19,'fiore')
  lane([[-16,-17],[-16,28],[-12,28],[-12,-16]],17,1.3,1.12,'agnese')
  lane([[-13.29,-14],[-13.29,7],[-10.69,7],[-10.69,-14]],9,.81,1.14,'loreto')
  lane([[-16,-2.9],[-16,14],[-9,14],[-9,-2.9]],9,1.35,1.12,'nome')
  lane([[-13.65,-78],[-14.53,69],[-13.94,107],[-17.52,121],[-26.15,126],
    [-38,120],[-44.52,107],[-45.12,54],[-44.69,16],[-44.52,-43],[-44.85,-77],
    [-39.65,-90.6],[-29,-94],[-17.33,-88]],56,1.96,1.19,'agnese')
  lane([[-22.1,-57],[-21.2,-16],[-22.15,-6],[-27.87,2],[-37,-3],[-36,-37],
    [-34.61,-64],[-26.61,-62]],26,2.42,1.02,'agnese')
  lane([[-34,35],[-21.2,35.3],[-22.4,93],[-30.04,98.52],[-37,90],[-35.25,60]],27,2.41,1.18,'agnese')
  for(const side of [-1,1]){
    lane([[6,13*side],[102,13*side],[103,16.1*side],[7,16.1*side]],12,.35,.85,null,0,'milan')
    lane([[9,13.19*side],[76,13.19*side],[77,15.45*side],[10,15.45*side]],7,.31,.84,null,0,'fiore')
  }
  lane([[10,-.69],[74,-.69],[74,.69],[10,.69]],7,.06,.82,null,0,'milan')
  lane([[12,-.82],[74,-.82],[74,.82],[12,.82]],6,.26,.9,null,0,'fiore')
  for(const side of [-1,1])
    lane([[11,9.84*side],[58,9.84*side],[58,12.18*side],[11,12.18*side]],6,.32,.79,null,0,'castle')
  lane([[30,-.83],[62,-.83],[62,.86],[30,.86]],4,.18,.76,null,0,'castle')
  lane([[3,-1.15],[23,-1.15],[23,1.14],[3,1.14]],3,.22,.91,null,0,'castle')
  for(const side of [-1,1])
    lane([[10.42,9.18*side],[43.1,9.18*side],[43.1,10.39*side],[10.42,10.39*side]],5,.18,.8,null,0,'tyn')
  lane([[9.12,-.53],[49.28,-.53],[49.28,.53],[9.12,.53]],6,.09,.85,null,0,'nicholas')
  lane([[45.96,-7.08],[47.22,-7.08],[47.22,7.08],[45.96,7.08]],3,.13,.75,null,0,'nicholas')
  lane([[6.12,-.57],[16.69,-.57],[16.69,.59],[6.12,.59]],1,.08,.73,null,0,'francis')
  for(const side of [-1,1])
    lane([[9.26,7.476*side],[35.075,7.476*side],[35.075,8.444*side],[9.26,8.444*side]],3,.12,.69,null,0,'salvator')
  // Piazza del Duomo, south side. Walk between the perimeter fence,
  // the benches and the row of umbrellas visible from the terrace.
  lane([[23,29],[49,29.4],[71,31.3],[78,35.9],[65,37.4],[44,36.8],[22,35.8]],22,1.321,1.105,'fiore')
  lane([[27,46.21],[75,46.35],[84,46.85],[78,48.77],[30,48.53]],16,1.22,1.172,'fiore')
  // Keep visitors clear of the altars, offering tables and half piers.
  for(const q of [-1,1])
    lane([[12,22.288*q],[39,22.35*q],[48,22.931*q],[48.4,24.886*q],[15,25.41*q],[10.41,24.2*q]],6,.37,.842,null,0,'milan')
  // The same two streams appear at 00:08 and 00:16 in the two November
  // films. Respect the park enclosure, the Hus steps and the column.
  lane([[597.2,-136.1],[607,-140.9],[618,-142.8],[631,-145.8],[643,-143.63],
    [657,-139],[669.2,-131.73],[666.8,-124.95],[653,-129.39],[641.8,-137.86],
    [624.4,-134.74],[609.8,-131.91],[603.3,-126.41],[599.2,-123.35]],37,1.37,1.22)
  lanes.at(-1).spacing={6:[27.9984,-0.6713]}
  lane([[659.24,-81.19],[674.1,-86.6],[686.91,-93.1],[696.1,-101.35],[712,-111.3],
    [727.1,-119.21],[736.17,-115.92],[725.61,-107.34],[710.69,-95.94],[708.6,-86.95],
    [692.22,-78.41],[677.6,-66.9],[665.14,-76.29]],37,2.15,1.193)
  lanes.at(-1).spacing={9:[45.0766,0.1186],10:[49.9844,0.4455]}
  lane([[619,-140.78],[639,-146.98],[658.45,-151.39],[677.11,-153.32],[708.91,-154.77],
    [714.58,-140.5],[720.45,-121.25],[716.41,-114.33],[707.23,-127.7],[707.15,-144.5],
    [701.17,-149.62],[676.67,-149.91],[659.46,-145.64],[638,-141.02],[621.68,-138.56]],27,1.65,1.086)
  // Follow the axis of the tower, then the seven real openings at the
  // west end of Mostecká. Turn inside the arcade rather than crossing a pier.
  const avenue=mosteckaRoute.map(([x,z])=>[x,z])
  const road=avenue.concat([[-446.9,-110],[-457.3,-113],[-468,-116.4],[-477.9,-119.3],[-484.1,-121]])
  lane([...road,[-490.47,-121.5],[-490.82,-119.28],[-491.06,-116.39],
    [-497.68,-117.41],[-505.1,-118.52],[-508.07,-118.96],[-517.96,-120.44],
    [-527.84,-121.95],[-534.42,-122.92],[-533.95,-125.96],[-533.61,-128.19],
    [-525.7,-131.09],[-514.6,-129.42],[-505,-127.73],[-492.8,-125.74],
    ...road.slice().reverse().map(([x,z])=>[x,z-(x< -346?2.06:1.18)])],64,.707,1.203)
  lanes.at(-1).line.omitOn='roof19'
  // When the west junction has its own dated traffic, turn at the
  // upstream bend. Stay on a closed circuit instead of removing people
  // when they cross a boundary in view.
  const east=road.slice(0,-2)
  lanes.at(-1).line.east=path([...east,[-470.83,-117.44],[-470.11,-119.08],
    ...east.slice().reverse().map(([x,z])=>[x,z-(x< -346?2.06:1.18)])])
  lane([[112,24.15],[129.9,28.74],[143.6,33.97],[156.46,37.18],[164.8,38.15],
    [168.04,37.39],[168.49,35.13],[168.98,32.93],[169.8,30.3],[180.91,27.12],
    [185.13,32.6],[177,37.63],[161.5,40.3],
    [155.74,39.59],[144.98,36.26],[126.02,31.63],[112,27.84]],26,.91,1.242)
  // Ambulatory circuit. The sightline beside the north Madonna puts
  // people close together, near the vestry. Leave room for the new
  // Bartholomew pedestal on the south side, and turn behind the choir.
  lane([[113.475,-16.206],[123.2,-17.207],[127.1,-16.297],[134.41,-16.062],
    [139.312,-13.823],[144.13,-8.41],[146.075,-3.8],[146.075,3.8],[144.13,8.41],
    [139.31,13.624],[135.812,15.235],[130.55,16.029],[124.662,16.257],
    [113.34,16.251],[113.339,13.009],[133.886,13.192],[138.327,10.859],[142.505,10.326],
    [143.646,6.184],[143.646,-6.184],[142.505,-10.326],[138.327,-10.859],[134.17,-13.304],
    [113.421,-13.182]],13,.515,.864,null,0,'milan')
  // One pair rounds the bend together. Baselines are distances along
  // the same curve; the pose and lateral offset still belong to each scan.
  lanes[lanes.length-1].formation=[[3.628,-.213],[4.69,.241]]
  // From the House at the Stone Bell to Celetná. Pass the flowers and
  // run back along the edge of the mosaic. Stationary groups in rest.js.
  lane([[733.238,-139.172],[735.812,-139.087],[737.448,-135.982],[737.631,-131.591],
    [734.927,-128.245],[736.951,-121.153],[737.873,-116.047],[740.051,-108.774],
    [744.216,-101.782],[746.978,-93.932],[745.023,-91.535],[742.497,-94.418],
    [736.348,-107.678],[732.98,-113.795],[732.433,-119.137],[729.942,-130.588],
    [729.536,-136.015]],26,1.08,1.043)
  for(const src of [...passages,...approaches,...promenade]){
    const {points,width,speed,formation}=src
    const district=approaches.includes(src)?'station':promenade.includes(src)?'karmel':'oldTown'
    lane(points,formation.length,width,speed)
    Object.assign(lanes[lanes.length-1],{formation,measured:true,district})
  }
  outerSquare(lane,lanes)
  // North from the portico, past the church steps, return beside the hotel.
  lane([[57.528,-58],[57.396,-80],[53.91,-113],[49.315,-152],[46.414,-180.585],
    [48.32,-180.704],[51.032,-152],[55.451,-114],[59.066,-80],[59.522,-58]],36,.664,1.208,'milan',.025)
  lanes.at(-1).district='raffaele'
  // The northern pavement separates two movements on ZN48. Keep the
  // Metro flight, the two candelabra, and the north entrance lane clear.
  // Append after older circuits to preserve the existing cast and pace.
  lane([[-2.069,-39.97],[-1.214,-41.84],[.885,-42.543],[10.42,-42.281],[24.63,-42.467],[39.51,-42.558],
    [54.19,-42.937],[60.311,-42.623],[62.173,-40.394],[59.58,-37.869],[41.84,-37.177],
    [24.692,-37.13],[10.042,-37.31],[.611,-37.288],[-1.145,-38.047]],41,1.538,1.115,'milan')
  lanes.at(-1).district='northNave'
  lane([[-7.044,-53.61],[-4.828,-56.007],[5.533,-56.466],[16.071,-56.747],[33.957,-57.094],
    [49.505,-56.464],[51.477,-55.811],[52.326,-54.074],[51.568,-52.291],[49.691,-51.596],[37.005,-51.699],[21.383,-51.444],
    [11.037,-51.309],[.819,-50.837],[-5.212,-50.477]],48,1.314,1.302,'milan')
  lanes.at(-1).district='northPavement'
  // At the west turn the two inside walkers would otherwise converge.
  lanes.at(-1).spacing={41:[106.024,-.182]}
  return lanes
}
function outerSquare(lane,lanes){
  // Keep the central loop outside the surveyed 33-sided plinth and
  // chains. Controls in metres are in the same frame as courts.js.
  // Separate the inbound and outbound halves even in the narrow portal.
  const through=(district,points,count,width,speed)=>{
    lane(points,count,width,speed)
    lanes.at(-1).district=district
  }
  through('hartig',[
    [-661.3858,-136.4993],[-662.2176,-133.2505],[-662.4606,-131.9747],[-662.6339,-131.1951],
    [-665.6479,-118.8793],[-665.9341,-117.8823],[-667.9417,-110.449],[-668.2014,-109.6385],
    [-671.4709,-99.0144],[-671.8238,-98.2177],[-672.3099,-96.6294],[-671.4561,-96.5681],
    [-670.97,-98.1563],[-670.6171,-98.9531],[-667.3476,-109.5772],[-667.0879,-110.3877],
    [-665.0803,-117.8209],[-664.7941,-118.818],[-661.7801,-131.1337],[-661.6068,-131.9133],
    [-661.3638,-133.1892],[-660.532,-136.438]],5,.112,1.053)
  through('collegePass',[
    [-639.9694,-233.516],[-639.9327,-236.4257],[-639.9274,-237.5534],[-639.8559,-255.665],
    [-639.8654,-256.539],[-639.7983,-257.7133],[-640.7196,-257.7487],[-640.7867,-256.5744],
    [-640.7773,-255.7004],[-640.8487,-237.5888],[-640.854,-236.4611],[-640.8907,-233.5514]],3,.145,.989)
}

