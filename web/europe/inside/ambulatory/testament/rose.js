// The source sheet for these curves is exterior.py / survey55.jpg.
// 100 px per metre, x = 500 on axis, y = 0 at 23 m above the sill.
// The eight scrolls share a construction. They do not share a pane
// image. The three minor points inside each heart are stone, not paint.
import {curve,loop,dark,stone,warm} from './craft.js'
const centre=[500,516]
const spread=.01
const sheet=([u,v])=>[(u-500)*spread,23-v*spread]
const frameEdge=curve([[500,66],[681,153],[817,253],[897,415],[963,543],[979.74,637],[979.74,766]],24)
export const head=frameEdge.map(sheet)
export function innerHeight(u){
  const a=Math.abs(u)
  let i=1
  while(i<head.length-1&&head[i][0]<a)i++
  const [x,y]=head[i-1],[X,Y]=head[i]
  return y+(Y-y)*Math.min(1,(a-x)/(X-x))
}

function whorl({mould,fine,ball},i){
  const a=i*Math.PI*.25,c=Math.cos(a),s=Math.sin(a)
  const turn=([u,v])=>{
    const x=u-centre[0],y=v-centre[1]
    return sheet([centre[0]+x*c-y*s,centre[1]+x*s+y*c])
  }
  const profile=(p,n=8)=>curve(p,n).map(turn)
  // Outer leaf turns back toward its own heart. It joins the next
  // segment tangentially on the inside of the volute.
  const spiral=profile([[351,321],[343,211],[428,141],[486,143],
     [551,144],[576,229],[531,272],[510,288],[491,278],[457,278],
     [397,278],[353,306],[366,358],[377,397],[406,413],[436,413],
     [473,413],[493,391],[501,355]],9)
  mould(spiral,.156,.127,stone)
  fine(profile([[351,321],[362,223],[425,129],[490,179],
    [507,195],[524,203],[549,205]]),.058,.081,warm)
  fine(profile([[489,178],[486,202],[468,213],[455,218],
    [469,217],[488,223],[500,242],[502,227],[521,208],[548,205]],7),.054,.079,stone)
  fine(profile([[356,329],[372,247],[411,216],[454,218]]),.055,.089,warm)
  fine(profile([[447,278],[484,276],[495,264],[500,242]]),.054,.081,stone)
  // The trefoil within the heart, including its small downward spur.
  fine(profile([[423,282],[382,304],[400,351],[435,346],
    [445,345],[451,335],[458,333]],8),.061,.093,warm)
  fine(profile([[437,345],[390,327],[361,362],[391,392],
    [410,407],[435,390],[433,368],[426,349],[442,334],[458,333]],8),.059,.089,stone)
  fine(profile([[433,368],[435,397],[478,402],[491,374]],8),.057,.081,stone)
  ball(...turn([457,333]),.093,.041,warm)
  // Octolobed eye and eight short terminals on the hub.
  mould(profile([[500,447],[492,424],[476,416],[457,412],
    [447,429],[446,449],[451,467]],8),.121,.156,warm)
  fine(profile([[500,516],[500,510],[500,493],[500,480]],3),.075,.138,stone)
  fine(profile([[494,484],[498,487],[502,487],[506,484]],3),.052,.144,warm)
  ball(...turn([500,480]),.137,.05,warm)
}
function flank({mould,fine},s){
  const p=(a,n=8)=>curve(a,n).map(([u,v])=>sheet([s===1?u:1000-u,v]))
  // Tangency near the crown and the split pair over the outer lancets.
  fine(p([[500,140],[512,115],[489,82],[538,84]],10),.059,.071,warm)
  fine(p([[500,141],[488,131],[482,136],[469,136]]),.039,.065)
  mould(p([[856,407],[911,545],[846,590],[830,693],
    [825,744],[863,765],[899,770],[953,765],[975,732],[967,693]]),.134,.117,stone)
  fine(loop(4*s,15.699,.371,26),.086,.106,stone)
  fine(p([[900,691],[906,656],[912,577],[880,517]],10),.07,.093)
  fine(p([[900,691],[944,692],[967,675],[944,547]],10),.062,.084)
  fine(p([[900,691],[857,695],[839,661],[857,606]],10),.057,.087)
  // Cusp over the roughly eight-centimetre band between the leaves.
  fine(p([[824,713],[829,777],[823,803],[802,831]],10),.055,.072)
}

export function rose(frame){
  frame.mould(loop(0,17.84,3.747,132),.168,.132,stone,'shaft')
  for(let i=0;i<8;i++)whorl(frame,i)
  frame.ball(0,17.84,.142,.119,warm)
  for(const s of [-1,1])flank(frame,s)
  frame.mould(frameEdge.slice(1).reverse().map(([u,v])=>sheet([1000-u,v])).concat(head),.132,.128,dark)
}
