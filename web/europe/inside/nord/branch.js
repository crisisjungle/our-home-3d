import {line,tau} from '../stone.js'

// Dall'Orto, 29 January 2007. Positions are taken from the ironwork
// after rectification to its own plane (400 px/m), well in front of
// both the letters and the two attendants. The stem below the edge
// of the frame remains plain. No flames are shown in this exposure.
export function candlestick(f){
  const {k,P,lathe,rod}=f
  const X=x=>(x-448)/400,Y=y=>2.37-y/400,d=.95,iron=0x302821,rim=0x4c4034
  const turn=(x,rows,col=iron)=>lathe(X(x),d,rows.map(([y,r])=>[Y(y),r/400]),col,'iron',10)
  const wires=[]
  const stem=(pts,w=2.45,t=iron,n=5)=>{
    if(w>1.7)wires.push(...pts)
    rod(pts.map(([x,y,z=d])=>[X(x),Y(y),z]),w/400,t,'iron',n)
  }
  const arc=(pts,w=2.45)=>{
    const [[a,b],[c,e],[g,h],[m,n]]=pts
    stem(line(12,t=>{
      const s=1-t
      return [a*s**3+3*c*s*s*t+3*g*s*t*t+m*t**3,b*s**3+3*e*s*s*t+3*h*s*t*t+n*t**3]
    }),w)
  }
  // A small iron tie keeps the photographed curls and leaf tips
  // connected to the branches when the viewpoint passes sideways.
  const weld=(x,y,span=0)=>{
    const distance=([a,b])=>Math.abs(Math.hypot(a-x,b-y)-span)
    const p=wires.reduce((best,a)=>distance(a)<distance(best)?a:best,wires[0])
    const n=Math.hypot(x-p[0],y-p[1])
    if(n>span+1)stem([[x+(p[0]-x)*span/n,y+(p[1]-y)*span/n],p],1.46)
  }
  const loop=(x,y,r,angle=0)=>{weld(x,y,r*.61);stem(line(15,t=>[
    x+Math.cos(angle+t*1.94*Math.PI)*(r-t*r*.27),
    y+Math.sin(angle+t*1.94*Math.PI)*(r-t*r*.27)
  ]),1.53,rim)}
  const c=469
  turn(c,[[945,29],[934,28],[921,10],[483,9],[448,11],[429,11],[426,18],
    [416,21],[412,25],[405,22],[397,25],[391,20],[387,24],[378,8],[366,8],
    [349,14],[340,8],[317,9],[303,14],[291,9],[257,9],[238,24],[227,35],
    [222,48],[212,54],[207,56],[204,22],[199,15],[164,19],[161,23],[158,1]])
  for(let i=0;i<11;i++){
    const a=i*tau/11
    stem([[c+49*Math.cos(a),206,d+.124*Math.sin(a)],[c+47*Math.cos(a),193,d+.117*Math.sin(a)]],1.47)
  }
  for(const s of [-1,1]){
    const curve=(pts,w)=>arc(pts.map(([x,y])=>[c+s*x,y]),w)
    curve([[0,412],[12,412],[13,395],[22,395]],1.83)
    curve([[0,475],[25,404],[159,460],[248,460]],6.3)
    curve([[0,456],[53,431],[150,433],[141,384]],4.35)
    curve([[141,384],[133,337],[104,318],[91,355]],3.33)
    curve([[141,384],[109,413],[84,433],[67,403]],1.94)
    curve([[112,344],[101,344],[97,331],[103,330]],2.6)
    curve([[239,460],[321,468],[350,408],[310,378]],3.25)
    curve([[198,454],[269,428],[205,359],[195,350]],2.87)
    curve([[192,352],[189,371],[166,412],[135,389]],1.69)
    curve([[283,402],[320,427],[319,388],[313,358]],2.61)
    curve([[0,375],[29,374],[47,422],[18,431]],2.87)
    curve([[2,315],[10,281],[24,265],[51,284]],2.67)
    curve([[3,318],[32,286],[28,282],[40,301]],2.05)
    for(const [x,y,r,a]of [[70,463,17,.3],[135,449,21,-1],[170,416,11,.5],
      [188,365,16,.28],[281,416,15,-1.4],[303,417,27,0],[55,360,15,0]])loop(c+s*x,y,r,a)
    for(const [x,y,w]of [[127,425,16],[82,389,13],[312,438,14],[242,416,17],[40,284,12],[115,324,10]]){
      const support=[c+s*(x-.2*w),y+.2*w]
      weld(...support)
      const l=[[c+s*(x-w),y+8],[c+s*x,y],[c+s*(x+w),y-9]]
      rod(l.map(([xx,yy])=>[X(xx),Y(yy),d+.002]),[.003,w/874,.002],rim,'iron',6)
    }
  }
  // Candle cup offsets, lengths and lean read individually, including
  // the short tilted candle on the right.
  for(const [x,y,dx,h]of [[161,315,1,53],[254,293,-6,55],[367,270,-1,51],
      [574,272,-3,51],[669,310,2,54],[780,352,13,50]]){
    weld(x,y+62)
    if(x===367||x===574)stem([[x,338],[x,321],[x+.2,302]],2.12)
    turn(x,[[y+67,4],[y+49,7],[y+39,23],[y+32,31],[y+29,11],[y+11,14],[y+7,11],[y,15],[y-1,14]])
    k.grid('dusk',11,2,(u,v)=>{
      const t=Math.min(1,2*v),r=v===1?.002:.026
      return [...P(X(x+dx*t)+Math.sin(u*tau)*r,Y(y-h*t),d+Math.cos(u*tau)*r),u,v,2.32]
    },0xffe3a4)
  }
}
