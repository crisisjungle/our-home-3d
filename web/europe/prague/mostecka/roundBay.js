// The corner of Malostranská záložna. P18 supplies pixels in the
// 222 x 1180 rectification of the bay. Split its glazed leaves,
// colonnettes, stone bands and open balustrade at separate radii.
// The returns disappear into the chamfer, behind the outer two piers.
import {mix,TAU} from '../vitus/mesh.js'
import fit from './square.json' with {type:'json'}

const [cx,cz]=fit.origin
const [foot,lip,neck,deck,rail,cap,ring,rope,base,helmet]=fit.drum
const light=[.97,0,.51],ash=[.68,0,.34]
const mid=2.756,span=1.086
const bays=[mid+span,mid,mid-span]
const at=(a,y,r)=>[cx+r*Math.cos(a),y,cz+r*Math.sin(a)]
const uv=(x,y)=>[(x+.5)/222,1-(y+.5)/1180]
const unit=x=>Math.min(1,Math.max(0,x))

function moulding(b,profile,lo=20,hi=198,tone=light){
  for(const centre of bays){
    b.grid('bankOriel',19,profile.length-1,(s,t,i,j)=>{
      const [y,r]=profile[j]
      return at(centre+(.5-s)*span,y,r)
    },(s,t,p,i,j)=>uv(mix(lo,hi,s),profile[j][2]),tone)
  }
}

// Double-returned fanlight in the lower arcade. Keep the voussoirs on
// the curved wall and set the actual glass behind the radius of the sill.
function lights(b){
  const L=lip[0],H=neck[0]
  for(const centre of bays){
    b.grid('bankOriel',38,31,(s,t)=>{
      const a=(.5-s)*span
      const x=Math.abs(s-.5)
      const arch=.607+.146*Math.sqrt(Math.max(0,1-(x/.289)**2))
      const inside=Math.min((t-.076)*3.1,(arch-t)*3.1,(.294-x)*1.16)
      const edge=unit((inside+.071)/.047)
      const r=1.061+.024*edge-.126*unit((inside+.012)/.043)+.021*unit((x-.401)/.044)
      return at(centre+a,mix(L,H,t),r)
    },(s,t)=>uv(16+122*s,mix(1064,828,t)),(s,t)=>[.975,.064*unit((.29-Math.abs(s-.5))*7),.58])
  }
  for(const [index,centre] of bays.entries()){
    for(const [low,high,a,d,z,w,r] of [
      [deck[0]+.108,cap[0]+.027,38,122,703,525,.907],
      [base[0]-.04,helmet[0]-.212,28,112,371,208,.858],
    ]){
      const f=(s,y,off=0)=>at(centre+(.5-s)*span,y,r+off)
      b.grid('bankOriel',18,9,(s,t)=>f(s,mix(low,high,t)),
        (s,t)=>uv(mix(a,d,s),mix(z,w,t)),[.94,index===1?.286:.119,.417])
      const frame=[.47,.435,.393]
      for(const s of [0,.239,.488,.742,1])
        b.line('joinery',f(s,low,.012),f(s,high,.012),s===0||s===1?.041:.013,5,frame)
      for(const v of [.017,.348,.613,.974]){
        b.rail('joinery',Array.from({length:16},(_,i)=>f(i/15,mix(low,high,v),.013)),v===.613?.032:.014,5,frame)
      }
    }
  }
}

function column(b,a,low,high,r){
  const h=high-low
  const profile=[[0,.144,705],[.096,.129,700],[.108,.113,694],[.14,.121,690],
    [.196,.109,688],[.234,.092,686],[h*.495,.093,628],[h*.506,.096,620],
    [h-.297,.086,560],[h-.258,.105,553],[h-.227,.102,548],[h-.184,.134,542],
    [h-.114,.125,535],[h-.096,.152,531],[h,.158,527]]
  const pos=(u,t,j)=>{
    const [x,y,z]=at(a,low+t,r)
    return [x+Math.cos(a-u*TAU)*j,y,z+Math.sin(a-u*TAU)*j]
  }
  b.grid('bankOriel',12,profile.length-1,(u,v,i,j)=>pos(u,profile[j][0],profile[j][1]),
    (u,v,p,i,j)=>uv(138+Math.sin((u-.25)*TAU)*7,profile[j][2]),[.9,0,.249])
  for(const d of [-1,1]){
    const a0=a+.128*d
    b.rail('bankStone',Array.from({length:19},(_,i)=>{
      const t=i/18,h=t*TAU*1.12,r=.049-.031*t
      return at(a0+Math.sin(h)*r*d,high-.105+Math.cos(h)*r,1.058)
    }),.015,5,[.685,0,.309])
  }
}

// The stone handrail faces the square. The sky and the window behind
// the small turned balusters stay visible between them as the viewer moves.
function parapet(b){
  const y=deck[0],h=rail[0]
  moulding(b,[[y+.041,1.116,790],[y+.056,1.333,786],[y+.169,1.306,769],
      [y+.174,1.124,766]],27,117,[.784,0,.612])
  moulding(b,[[h-.128,1.138,722],[h-.117,1.269,718],[h-.048,1.292,711],
    [h,rail[1],704],[h+.029,1.249,702],[h+.024,1.132,700],
    [h-.128,1.138,722]],22,113,[.58,0,.526])
  const start=y+.147,end=h-.11
  for(const centre of bays){
    for(let i=1;i<=5;i++){
      const angle=centre+span*(.5-i/6)
      const [x,,z]=at(angle,0,1.213)
      b.lathe('bankStone',x,start,z,[[0,.064],[.048,.072],[.067,.046],[.09,.038],
        [.19,.071],[.232,.074],[.283,.069],[.366,.044],[.472,.034],
        [end-start-.089,.047],[end-start-.079,.066],[end-start,.063]],8,[.692,0,.527])
    }
  }
  for(const n of [-1.5,-.5,.5,1.5]){
    const a=mid+n*span
    const [x,,z]=at(a,0,1.211)
    const f=b.frame([x,z],[x-Math.sin(a),z+Math.cos(a)])
    b.prism('bankStone',f,-.099,.099,start-.023,end+.008,-.102,.103,[.76,0,.37])
    column(b,a,y+.077,cap[0]+.089,.973)
    column(b,a,base[0]-.074,helmet[0]-.117,.926)
  }
}

export function roundBay(b){
  const f=foot[0],t=deck[0],h=helmet[0]
  moulding(b,[[13.236,.182,1178],[13.389,.313,1171],[13.487,.424,1167],
    [13.714,.459,1159],[14.178,.591,1136],[14.389,.721,1121],[14.461,.846,1114],
    [14.547,.983,1109],[14.643,1.016,1102],[14.671,1.1,1097],
    [f,foot[1],1093],[f+.059,1.148,1089],[f+.116,1.059,1085],
    [lip[0]-.097,1.048,1072],[lip[0]-.072,1.102,1067],[...lip,1064],[lip[0],.918,1063]],4,201)
  lights(b)
  moulding(b,[[neck[0]-.018,.946,830],[...neck,829],[t-.423,1.133,825],
    [t-.259,1.186,811],[t-.23,1.221,805],[t-.211,1.262,802],[t-.118,1.314,796],
    [...deck,790],[t+.074,1.361,783],[t+.116,1.115,779],[t+.113,.784,778]],20,120)
  for(const centre of bays){
    for(let i=0;i<3;i++){
      const a=centre+span*(1-i)/3
      const [x,,z]=at(a,0,1.11)
      const f=b.frame([x,z],[x-Math.sin(a),z+Math.cos(a)])
      for(let j=0;j<4;j++)b.prism('bankStone',f,-.086,.086,t-.399+.058*j,
        t-.332+.058*j,-.025-.033*j,.14,ash)
    }
  }
  parapet(b)
  moulding(b,[[cap[0]-.007,.846,530],[...cap,523],[cap[0]+.081,1.15,516],
      [cap[0]+.162,1.129,510],[cap[0]+.222,1.106,504],[ring[0]-.246,1.169,473],
      [ring[0]-.189,1.24,468],[...ring,457],[ring[0]+.049,1.253,449],
      [ring[0]+.113,1.134,443],[ring[0]+.149,1.109,438],
      [rope[0]-.197,1.104,403],[rope[0]-.138,1.127,397],[...rope,386],
      [rope[0]+.135,1.143,378],[base[0]-.161,1.069,376],[base[0]-.127,1.099,373],
      [...base,370],[base[0],.817,369]],7,201)
  moulding(b,[[h-.243,.81,207],[h-.187,1.087,190],[h-.134,1.146,178],
    [...helmet,153],[h+.074,1.237,143],[h+.141,1.087,136]],24,194)
  const dome=[[h+.104,1.088,137],[h+.176,1.039,132],[h+.223,1.015,128],
    [h+.428,.946,115],[h+.614,.806,106],[h+.778,.622,92],[h+.864,.424,82],
    [h+.939,.324,77],[h+1.023,.359,71],[h+1.108,.277,68],[h+1.178,.175,65]]
  moulding(b,dome,58,152,[.862,0,.28])
  b.lathe('bankCopper',cx,h+1.136,cz,[[0,.194],[.081,.192],[.113,.147],
    [.142,.127],[.199,.153],[.273,.121],[.327,.079],[.386,.146],[.413,.158],
    [.435,.082],[.524,.17],[.613,.188],[.716,.13],[.793,.012]],14,light)
  for(let j=-3;j<=3;j++){
    const a=mid+j*span*.5
    b.rail('bankCopper',dome.slice(1,9).map(([y,r])=>at(a,y,r+.006)),.014,5,[.911,0,.375])
  }
}
