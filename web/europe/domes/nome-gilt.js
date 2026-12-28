// Front of the high altar, Mattis 006. The registration is the same
// as gloriaN, 500 x 750. The two small panels in nome-abside.webp are
// extracted at four times that width.
import { tex, lit } from './stonework.js'
import { relief } from './carved-relief.js'
const scale=.01319,back=0x49382b
const hem=(u,v)=>[(8+4*(u-160))/1280,1-(1656+4*(v-103))/2048]
const feet=(u,v)=>[(672+4*(u-169))/1280,1-(1656+4*(v-442))/2048]
const z=u=>(u-243)*scale

export function fringe(b,face,height){
  // The left hand passes in front of the canopy. Limit this curved band
  // to the gold below the fingers. The lower edge has distinct scallops.
  const curve=u=>face-.462+.213*((u-242)/49)**2
  const at=(u,v)=>[curve(u),height(v),z(u)]
  const tile=tex('nomeApse',0xfffbf0,null,1.074)
  const bottom=[[210,140],[216,141],[222,140],[225,136],[227,131],[230,130],
    [232,132],[234,137],[237,141],[244,141],[248,140],[250,136],[252,131],
    [254,130],[256,132],[258,138],[261,142],[268,142],[270,139],[272,134],
    [275,131],[277,131],[279,134],[281,139],[285,142],[290,141],[293,137]]
  let previous
  for(const [u,v] of bottom){
    const start=Math.max(115,125-.45*(u-210))
    if(previous){
      const [l,y,h]=previous
      b.surface([at(l,y),at(u,v),at(u,start),at(l,h)],tile,[hem(l,y),hem(u,v),hem(u,start),hem(l,h)])
    }
    previous=[u,v,start]
  }
  // Nine individually visible pendants in the axial photograph.
  for(const [u,v] of [[208,150],[219,154],[229,149],[242,154],[254,148],[265,154],
    [275,148],[288,155],[297,150]]){
    const x=curve(u)-.018,Z=z(u)
    const tassel=tex('nomeApse',0xfff6e7,([,y,w])=>hem(u+(w-Z)/scale,v-(y-height(v))/scale),1.042)
    b.lathe(x,Z,[[v,.046],[v-1.5,.055],[v-5.1,.027],[v-6.8,.039],[v-8.5,.029],[v-13,.014]]
      .map(([k,r])=>[height(k),r]),tassel,10)
  }
}

const statuettes=[
  [115,[[455,114,116],[457,112,117],[461,112,117],[463,111,119],[466,110,123],
    [470,109,120],[474,106,121],[477,108,119],[482,110,121],[489,111,120],[494,110,120]]],
  [183,[[460,182,184],[462,181,185],[464,181,185],[467,178,187],[471,174,189],
    [475,172,189],[478,172,189],[483,178,188],[490,177,188],[494,177,189]]],
  [304,[[460,303,306],[462,302,306],[464,302,306],[467,300,309],[470,298,313],
    [472,293,314],[474,296,314],[479,299,315],[485,300,311],[492,300,309],[494,299,310]]],
  [369,[[455,368,370],[457,366,372],[462,367,372],[464,365,374],[469,363,376],
    [472,363,378],[475,363,376],[482,362,374],[490,364,373],[494,363,374]]],
]

export function candlesticks(b,face,height){
  const holder=[[534,.115],[528,.144],[523,.109],[519,.076],[514,.09],[512,.098],
    [506,.061],[503,.044],[501,.073],[499,.065],[495,.099],[493,.077],
    [489,.041],[485,.023],[481,.059],[477,.046],[461,.026],[456,.05],
    [453,.043],[449,.085],[447,.089],[445,.126],[443,.026]]
  // Six tall stems and four smaller figures alternate across the altar.
  // The six bright points on the lower tier line up with the outer two
  // prickets and the four uprights in front of the rays.
  for(const u of [91,150,212,276,337,397]){
    const side=u<243?-1:1,x=face-(Math.abs(u-243)>120?.587:.419),Z=z(u)
    const sample=u<243?212:276
    const stand=tex('nomeApse',0xfff9ed,([,h,q])=>feet(sample+(q-Z)/scale,534-(h-height(534))/scale),1.087)
    b.lathe(x,Z,holder.map(([v,r])=>[height(v),r]),stand,12)
    const stem=tex('gloriaN',0xffffff,([,h,q])=>[
      (sample+(q-Z)/scale)/500,1-(444-(h-height(444))/scale)/635])
    b.cylinder(x,Z,height(444),height(353),.018,stem,8)
    b.cylinder(x,Z,height(353),height(334),.024,0xbba176,8,.021)
    const u2=243+side*(Math.abs(u-243)>120?141:Math.abs(u-243)>70?89:31)
    const px=face-.694,q=z(u2)
    const base=tex('gloriaN',0xfff8ed,([,h,u])=>[
      (u2+(u-q)/scale)/500,1-(566-(h-height(566))/scale)/635])
    b.lathe(px,q,[[height(566),.091],[height(559),.118],[height(553),.068],
      [height(542),.038],[height(536),.081],[height(528),.027]],base,10)
    b.cylinder(px,q,height(529),height(405),.012,0xa27f49,8)
    b.bead(px,height(404),q,.022,lit(0xffecd0),8,.033)
    if(!b.tapers)b.tapers=[]
    b.tapers.push([b.ox+b.c*px-b.s*q,height(404),b.oz+b.s*px+b.c*q])
  }
  for(const [u,rows] of statuettes){
    const close=u>150&&u<350,x=face-.439,Z=z(u)
    const photo=close?tex('nomeApse'):tex('gloriaN')
    if(close){
      // Native 4 px samples per registration unit.
      const contour=rows.map(([v,l,r])=>[1656+4*(v-442),672+4*(l-169),672+4*(r-169)])
      relief(b,photo,[1280,2048],contour,[x,height(494),Z],[672+4*(u-169),1656+4*(494-442)],
        scale/4,.081,back,1.047)
    }else relief(b,photo,[500,635],rows,[x,height(494),Z],[u,494],scale,.073,back)
    const base=tex('gloriaN',0xfff8eb,([,h,q])=>[
      (u+(q-Z)/scale)/500,1-(534-(h-height(534))/scale)/635])
    b.lathe(x,Z,[[534,.108],[524,.098],[519,.161],[514,.174],[511,.103],
      [506,.081],[503,.052],[498,.069],[494,.083]].map(([v,r])=>[height(v),r]),base,10)
  }
}

// Mattis 006: the gold moulding is INSIDE the dark frame. The outer black
// ticks, beading and image have separate planes. Keep the entire figure on
// the innermost panel, with the thin rolled lip just in front of it.
export function sacredImage(b,face){
  const width=.845,height=1.193,bottom=3.485
  const stone=0x362921
  b.box(face-.339,bottom+height/2,0,.184,height+.032,width+.039,stone)
  const rim=[[0,.434],[2,.459],[3.5,.478],[5.7,.493],[7.6,.472],
    [9,.484],[10.7,.468],[11.6,.477],[13.1,.461],[14.4,.483],[15.3,.451]]
  const p=([t,d],i)=>{
    const u=t/65,v=t/97,X=i===1||i===2?1-u:u,Y=i<2?v:1-v
    return [[face-d,bottom+height*Y,width*(X-.5)],[X,Y]]
  }
  const plate=tex('virginN',0xfffdfb,null,1.054)
  for(let j=1;j<rim.length;j++)for(let i=0;i<4;i++){
    const v=(i+1)%4
    const q=[p(rim[j-1],i),p(rim[j-1],v),p(rim[j],v),p(rim[j],i)]
    b.surface(q.map(e=>e[0]),plate,q.map(e=>e[1]),j%2?.928:1.074)
  }
  const centre=[0,1,2,3].map(i=>p(rim.at(-1),i))
  b.surface(centre.map(e=>e[0]),plate,centre.map(e=>e[1]))
}

// The close view shows a run of narrow fillets descending from beneath
// the bronze collar. Model the shadow between them. Only the front few
// flutes are countable, so the pitch on the rear half is inferred.
export function bronzeShaft(b,face,z,height){
  const m=tex('eagleBronze',0xffeeeb)
  const x=face-.153,lo=height(496),hi=height(294)
  const row=(k,t)=>{
    const a=Math.PI*2*k/96
    const d=[0,-.011,-.018,-.011][k%4],r=.207-.018*t+d
    return [[x-r*Math.cos(a),lo+t*(hi-lo),z+r*Math.sin(a)],
      [.5+.454*Math.sin(a),.114+.861*t]]
  }
  for(let k=0;k<96;k++){
    const q=[row(k,0),row(k+1,0),row(k+1,1),row(k,1)]
    b.surface(q.map(t=>t[0]),m,q.map(t=>t[1]),[1.13,.851,.857,1.132][k%4])
  }
  for(const [y,r] of [[hi-.011,.201],[lo-.071,.221]]){
    b.lathe(x,z,[[y-.023,r],[y,r+.017],[y+.037,r+.016],[y+.056,r],[y+.102,r+.003]],
      tex('gloriaN',0xfff3e9,([,,p],i)=>[(130+(p-z)*57)/500,1-(i<2?296:288)/635]),24)
  }
  const cap=tex('corinthN')
  const rows=[[0,.196,.147],[.124,.211,.157],[.364,.237,.182],
    [.612,.277,.216],[.746,.293,.236],[.831,.309,.257],[1,.301,.228]]
  const pt=([v,w,d],u)=>{
    const a=2*u-1
    return [[x-d+.102*a*a-.019*Math.cos(4*Math.PI*a),height(292-51*v),z+a*w],[u,v]]
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<18;i++){
    const q=[pt(rows[j-1],i/18),pt(rows[j-1],(i+1)/18),
      pt(rows[j],(i+1)/18),pt(rows[j],i/18)]
    b.surface(q.map(t=>t[0]),cap,q.map(t=>t[1]),1.06)
  }
  for(const u of [0,1])for(let j=1;j<rows.length;j++){
    const [a]=pt(rows[j-1],u),[c]=pt(rows[j],u)
    b.surface([a,c,[x+.109,c[1],c[2]],[x+.109,a[1],a[2]]],0x625244)
  }
  b.cylinder(x,z,hi+.058,height(239),.109,0x63513d,18)
}

// Small covered tabernacle and the scalloped border beneath it. The
// borders are readable in Sixtus, 005, 006 and fc05. Use a short clean
// motif in 006 to avoid transferring the portable lectern or a bouquet.
export function altarCloth(b,face,height){
  const m=tex('gloriaN',0xffffff,([,h,w])=>[(245+w/scale)/500,
    1-(616-(h-height(616))/scale)/635])
  const rows=[[531,.068,.831],[535,.139,.848],[541,.203,.902],
    [563,.263,.919],[577,.325,.972],[581,.307,.994]]
  const pt=(i,t)=>{
    const [v,w,d]=rows[i],s=2*t-1
    return [face-d+.143*s*s+.013*Math.cos(8*Math.PI*t),height(v),w*s]
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<16;i++){
    const l=i/16,r=(i+1)/16
    b.surface([pt(j,l),pt(j,r),pt(j-1,r),pt(j-1,l)],m,null,.971+.066*Math.sin(i))
  }
  const lace=tex('gloriaN')
  for(let i=0;i<11;i++)for(let j=0;j<9;j++){
    const corner=(u,t)=>{
      const v=581.6+(8.5+3.1*Math.sin(Math.PI*u))*t
      const z=(i+u-5.5)*.222,x=face-.996-.012*Math.sin(u*Math.PI)
      return [[x,height(v),z],[(303+14.9*u)/500,1-v/635]]
    }
    const q=[corner(j/9,1),corner((j+1)/9,1),corner((j+1)/9,0),corner(j/9,0)]
    b.surface(q.map(t=>t[0]),lace,q.map(t=>t[1]),1.067)
  }
}
