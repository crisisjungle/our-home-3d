import {frame,mix} from '../vitus/mesh.js'
import {axes,local,face,gutter,pipe,sill,ash,iron,shadow,lead,glass} from './skin.js'
import {courtPoint} from './court.js'
import {lantern} from './museum.js'
import {words} from './eastWalls.js'
import {faces} from './corner.js'
import survey from './swan.json'

const [garden,street]=faces
const sand=[.651,.547,.438],stone=[.492,.381,.295],wood=[.121,.05,.029]
const white=[.722,.655,.526],brown=[.223,.096,.048],dark=[.033,.024,.023],blue=[.016,.022,.037]
const black=[.023,.018,.014],brass=[.292,.161,.049]
const coat=-.378
const row=survey.row
const base=u=>courtPoint(...street.plan(u,.027))??6.663-.0528*u
const trim=(b,f,u,w,y,h,d,e,col)=>b.prism('solid',f,u-w*.5,u+w*.5,y,h,d,e,col)
function panel(b,k,f,a,c,y,h,d){
  if(c-a<1e-5||h-y<1e-5)return
  face(b,k,[f(a,y,d),f(c,y,d),f(c,h,d),f(a,h,d)])
}
function lining(b,f,u,w,y,h,d,v){
  const a=u-w*.5,c=u+w*.5
  for(const x of [a,c])b.face('render',f(x,y,d),f(x,h,d),f(x,h,v),f(x,y,v),sand)
  for(const l of [y,h])b.face('render',f(a,l,d),f(c,l,d),f(c,l,v),f(a,l,v),stone)
}
function casement(b,f,u,w,y,h,d,lit,blind){
  const v=d-(blind?.088:.153)
  lining(b,f,u,w,y,h,d,v)
  const outer=w+.178
  for(const i of [-1,1])trim(b,f,u+i*(w+.084)*.5,.084,y-.032,h+.09,d-.015,d+.029,sand)
  trim(b,f,u,outer,h,h+.096,d-.012,d+.036,sand)
  if(blind){
    b.panel('render',f,u-w*.5,u+w*.5,y,h,v,stone)
    return
  }
  trim(b,f,u,outer-.131,y-.045,y+.016,v,d+.034,lead)
  const hue=lit?[.762,.359,.052]:glass
  b.panel('courtPane',f,u-w*.5,u+w*.5,y,h,v,hue)
  const bar=mix(y,h,.743)
  const thin=(l,t,ww,e,z=v+.046)=>trim(b,f,l,ww,t,t+e,v+.009,z,white)
  for(const i of [-1,0,1])thin(u+i*(w*.5-.021),y,.053,h-y,v+.063)
  for(const t of [y,bar-.034,h-.043])thin(u,t,w,.046,v+.053)
  thin(u,bar+.018,w,.021,v+.071)
  thin(u,bar+.048,w+.012,.014,v+.065)
  for(const i of [1,2]){
    const t=mix(y,bar,i/3)
    thin(u,t-.01,w,.021)
  }
  for(const s of [1,-1]){
    const x=u+s*.046,t=mix(y,bar,.56)
    b.line('solid',f(x,t,v+.049),f(x,t,v+.113),.011,5,brass)
    b.line('solid',f(x,t,v+.103),f(x,t-.077,v+.108),.008,5,brass)
  }
}
function swanDoor(b,u,y,h,w,d){
  const f=street,v=d-.102,a=u-w/2,c=u+w/2
  lining(b,f,u,w,y,h,d,v)
  trim(b,f,u,w,y,h,v-.014,v,wood)
  const seam=a+w*.775
  for(const [l,r]of [[a,seam],[seam,c]])trim(b,f,(l+r)*.5,r-l-.011,y,h-.004,v,v+.025,brown)
  for(const s of [-1,1]){
    const x=u+s*w*.5
    trim(b,f,x+s*.069,.137,y-.177,h+.168,v,d+.049,stone)
    for(const t of [y+.238,y+1.332,h-.177]){
      const len=s===1?.217:.818
      const l=x-s*len*.5
      trim(b,f,x,.038,t-.106,t+.128,v+.039,d+.081,dark)
      trim(b,f,l,len,t-.024,t+.024,v+.025,v+.052,iron)
      for(let i=1;i<=3;i++){
        const j=x-s*len*(i-.39)/3
        b.line('solid',f(j,t,v+.054),f(j,t,v+.067),.012,6,brass)
      }
    }
  }
  trim(b,f,u,w+.311,h,h+.153,v,d+.072,stone)
  trim(b,f,u,w-.048,h+.151,h+.347,d-.03,d+.01,wood)
  trim(b,f,u,w-.141,h+.179,h+.315,d+.01,d+.017,glass)
  trim(b,f,u,w+.336,y-.202,y,d-.079,d+.452,sill)
  const sign=u-w*.143
  trim(b,f,sign,.622,y+1.51,h-.324,v+.025,v+.059,blue)
  words(b,f,21,sign,h-.666,v+.066,.525,.07)
  words(b,f,22,sign,h-.724,v+.066,.485,.031)
  const brassAt=(a,h,z)=>f(a,h,v+z)
  trim(b,f,seam-.063,.031,y+1.016,y+1.277,v+.029,v+.044,iron)
  b.line('solid',brassAt(seam-.063,y+1.189,.063),brassAt(seam-.177,y+1.189,.119),.012,6,brass)
  trim(b,f,a-.454,.426,y+.935,y+1.159,d,d+.033,iron)
  trim(b,f,a-.454,.407,y+.95,y+1.148,d+.026,d+.038,sill)
  for(let i=0;i<9;i++)trim(b,f,a-.51,.19,y+.964+i*.019,y+.969+i*.019,d+.038,d+.04,lead)
  trim(b,f,c-.194,.142,h+.465,h+.621,d,d+.017,blue)
  words(b,f,23,c-.194,h+.543,d+.021,.21,.149)
}
function cellar(b,f,u,w,y,h,d,sign){
  const v=d-.107
  lining(b,f,u,w,y,h,d,v)
  b.panel('solid',f,u-w/2,u+w/2,y,h,v,black)
  for(let j=0;j<=8;j++){
    const x=u+w*(j/8-.5)
    const p=(y,z)=>f(x,y,z+d)
    const belt=mix(y,h,.683)
    b.rail('solid',[p(y,.103),p(belt-.039,.103),p(belt+.061,.024),p(h,.024)],.0125,6,dark)
    for(const t of [y+.074,belt-.067])trim(b,f,x,.039,t,t+.037,d+.084,d+.117,iron)
  }
  for(const t of [y+.061,h-.043])trim(b,f,u,w+.066,t,t+.023,d-.021,d+.022,iron)
  if(sign){
    const g=(x,a,z)=>f(x,h+a*.637,d+.077+a*.673+z)
    b.prism('solid',g,u-w*.5,u+w*.5,.041,.678,-.012,.012,wood)
    words(b,g,29,u,.458,.018,w*.871,.134)
    words(b,g,30,u,.23,.018,w*.803,.163)
  }
}
function shutters(b,i,d){
  const x=row[i],f=street
  for(const sign of [-1,1]){
    const j=x+sign*.72
    trim(b,f,j,.325,8.493,10.141,d+.022,d+.063,dark)
    trim(b,f,j,.305,8.502,10.132,d+.063,d+.07,wood)
    trim(b,f,j,.281,8.523,9.749,d+.072,d+.077,blue)
    for(const [t,label]of [[8.653,26],[8.744,25],[8.846,24],[9.071,28],[9.189,27]]){
      words(b,f,label,j,t,d+.082,.286,.062)
    }
  }
  const g=(s,y,z)=>f(s,10.122+y*.831,d+.033+z+y*.556)
  trim(b,g,x,1.082,0,.611,0,.026,wood)
  trim(b,g,x,.656,.606,.682,.002,.027,wood)
  words(b,g,29,x,.334,.031,.988,.138)
  words(b,g,30,x,.171,.031,.942,.161)
  for(const i of [-1,1])b.line('solid',g(x+i*.361,.522,.018),f(x+i*.361,10.54,d+.004),.01,5,iron)
}

function pub(b,f,u,y,w,top,d){
  const v=d-.182
  lining(b,f,u,w,y,top,d,v)
  trim(b,f,u,w,y,top,v-.037,v,wood)
  for(const i of [-1,1]){
    const x=u+w*i*.247
    b.panel('courtPane',f,x-.216,x+.216,y+.462,top-.113,v+.016,[.664,.248,.059])
    trim(b,f,x,.489,y+.093,y+.333,v+.007,v+.031,brown)
    trim(b,f,x-i*.189,.022,y+.846,y+1.313,v+.025,v+.08,brass)
    trim(b,f,u+i*(w+.119)*.5,.117,y,top+.067,d-.041,d+.044,stone)
  }
  trim(b,f,u,w+.185,top+.065,top+.529,d+.041,d+.146,wood)
  for(const v of [.07,.501])trim(b,f,u,w+.223,top+v,top+v+.014,d+.144,d+.173,brass)
  for(const s of [-1,1]){
    const x=u+s*(w+.04)*.5
    b.rail('solid',Array.from({length:15},(_,j)=>f(x,top+.521+.161*Math.sin(Math.PI*j/14),d+.043+j*.0093)),.011,6,iron)
  }
  trim(b,f,u,w+.145,top+.48,top+.495,d+.168,d+.183,[.851,.664,.313])
  words(b,f,29,u,top+.341,d+.151,w+.049,.142)
  words(b,f,30,u,top+.184,d+.151,w+.022,.16)
  for(const i of [-1,1])trim(b,f,u+i*(w+.127)*.5,.025,top+.085,top+.533,d+.151,d+.184,brass)
  trim(b,f,u,1.633,y-.167,y+.03,d-.018,d+.355,sill)
}
// Paired White Swan street views. These fittings sit between the sixth
// and seventh window axes. The iron scrolls follow the closer daylight view.
export function streetLamp(b,f=street,u=13.968,y=8.944,d=coat){
  const at=(s,h,z)=>f(u+s,y+h,d+z)
  trim(b,f,u,.102,y-.308,y+.074,d-.011,d+.026,iron)
  for(const s of [-1,1]){
    const offset=.029*s
    const draw=(curve,start,end,n,r)=>{
      const path=Array.from({length:n+1},(_,i)=>{
        const [z,h]=curve(mix(start,end,i/n))
        return at(offset,h,z)
      })
      b.rail('solid',path,r,6,dark)
    }
    draw(t=>[t,.009+t*.056],.008,.634,2,.016)
    draw(t=>[.022+t*.54,-.246+.257*t*t],0,1,11,.012)
    for(const [a,c,r,sign]of [[.151,-.121,.086,-1],[.347,-.071,.052,1],[.468,-.033,.037,1]]){
      draw(t=>[a+r*(1.-.109*t)*Math.cos(t),c+sign*r*(1.-.109*t)*Math.sin(t)],0,8.,27,.009)
    }
    for(const z of [.059,.282,.554]){
      b.line('solid',at(offset,-.018+z*.04,z),at(offset,.04+z*.04,z),.018,6,iron)
    }
  }
  b.line('solid',at(0,-.034,.597),at(0,.092,.597),.036,8,dark)
  lantern(b,...at(0,.049,.597),1.286)
}
// Wrought hanger and shallow two-sided bowed boards. The two boards
// overlap in the photographs but stand on opposite sides of the entrance.
function pubSign(b,u,far){
  const y=8.787,d=coat,z=far?.498:.425
  const at=(s,t,n)=>street(u+s,y+t,d+n)
  const rail=(a,c,r)=>b.line('solid',at(...a),at(...c),r,7,dark)
  const arm=far?.313:.381
  rail([0,arm,0],[0,arm,.782],.013)
  rail([0,arm-.076,.009],[0,arm+.064,.009],.026)
  for(const v of [-1,1]){
    const x=z+v*.198
    rail([0,arm,x],[0,.061,x],.006)
    const light=at(.091*v,arm+.015,z)
    b.lathe('solid',...light,[[-.107,.052],[-.088,.048],[-.027,.02],[0,.021]],10,iron)
    b.lathe('lamp',...light,[[-.112,.033],[-.104,.039]],10,[.79,.697,.465])
    const hook=a=>at(v*.091*a,arm+.159*Math.sin(a*Math.PI),z)
    for(let i=0;i<10;i++)b.line('solid',hook(i/10),hook((i+1)/10),.006,5,dark)
  }
  const width=.279
  const arc=x=>.027*Math.cos(Math.PI*x/width)
  for(const v of [-1,1]){
    const side=(x,t,n)=>at(-v*n+(far?.075:0)*x,t,z+x*v)
    const band=(low,high,s,n,colour)=>{
      const edge=(x,y)=>side(x,y+s*arc(x),n)
      for(let j=0;j<12;j++){
        const a=width*(j/6-1),c=width*((j+1)/6-1)
        b.face('solid',edge(a,low),edge(a,high),edge(c,high),edge(c,low),colour)
      }
      for(const t of [low,high]){
        const line=Array.from({length:13},(_,j)=>edge(width*(j/6-1),t))
        b.rail('solid',line,.008,5,iron)
      }
    }
    band(-.573,.119,1,.018,wood)
    band(-.557,-.319,.618,.024,[.019,.052,.036])
    words(b,side,30,0,-.464,.034,.423,.092)
    words(b,side,29,0,-.211,.034,.469,.053)
    for(const [k,t,r,s,tone] of [['solid',0,.187,.16,brass],['lamp',0,.159,.128,[.884,.713,.434]],
        ['solid',-.36,.039,.044,[.573,.132,.044]]]){
      const ring=a=>side(r*Math.sin(a),t+s*Math.cos(a),k==='lamp'?.032:.028)
      for(let j=0;j<24;j++){
        const p=ring(j*Math.PI/12),q=ring((j+1)*Math.PI/12)
        b.face(k,p,q,side(0,t,k==='lamp'?.032:.028),null,tone)
      }
    }
    for(const x of [-width,width]){
      b.line('solid',side(x,.111,.019),side(x*.847,-.239,.019),.012,6,dark)
      b.line('solid',side(x*.847,-.239,.019),side(x,-.586,.019),.012,6,dark)
    }
  }
}
function floorRow(b,k,f,l,r,y,h,d,layout){
  let start=l
  for(const [u,w,s,a,kind]of layout){
    const left=u-w*.5,right=u+w*.5
    if(left<start||right>r||a>h||s<y)throw Error('Cihelná: opening '+[k,s,a,u])
    panel(b,k,f,start,left,y,h,d)
    panel(b,k,f,left,right,y,s,d)
    panel(b,k,f,left,right,a,h,d)
    if(kind==='door')swanDoor(b,u,s,a,w,d)
    else if(kind==='pub')pub(b,f,u,s,w,a,d)
    else if(kind==='bars'||kind==='menu')cellar(b,f,u,w,s,a,d,kind==='menu')
    else casement(b,f,u,w,s,a,d,kind==='lamp',kind==='blind')
    start=right
  }
  panel(b,k,f,start,r,y,h,d)
}
function fascia(b,f,d){
  for(const [y,h,reach,tone]of [[14.448,.124,.113,sand],[14.563,.049,.169,stone],
      [14.604,.073,.243,sand],[14.679,.073,.386,white],[14.747,.047,.418,lead]]){
    b.prism('render',f,-.023,f.w+.012,y,y+h,d-.129,d+reach,tone)
  }
  gutter(b,f,-.028,f.w+.017,14.761,d+.455,.082)
}
export function innWalls(b){
  const a=garden.w+coat+.029,s=.413,d=-.437
  floorRow(b,'X1',garden,-.029,a,5.004,14.606,d,[2.312,4.366,6.029,8.119,14.674,16.694,18.847].map(u=>[u,.845,12.299,13.849]))
  // The tree obscures the middle of the ground floor. Do not insert
  // the pub on this elevation. Its entrance on the street is visible.
  const link=frame(garden.plan(a,d),street.plan(s,coat))
  b.panel('render',link,0,link.w,4.923,14.515,0,sand)
  for(const [x,z]of [[0,-.061],[street.w,.06]]){
    const f=x===0?garden:street
    const l=x===0?0:f.w
    b.face('render',f(l,4.946,coat-.061),f(l,14.649,coat-.061),f(l,14.64,.009),f(l,4.946,.009),sand)
  }
  const {sill:from,lintel:to,width,door}=survey,k='X2',f=street
  const basement=u=>[u,.992,base(u)+.037,7.738,'bars']
  const pubX=row[10],floor=base(pubX)+.081
  const bottom=[basement(row[4]),...[5,7,9].map(i=>[...basement(row[i]).slice(0,4),'menu']),
                [pubX,1.379,floor,7.721,'pub'],basement(row[11])]
  const doorLeft=row[3]-door.width/2,doorRight=row[3]+door.width/2
  b.prism('render',f,s,doorLeft-.024,7.882,8.093,coat,coat+.063,stone)
  b.prism('render',f,doorRight+.024,f.w,7.882,8.093,coat,coat+.063,stone)
  const row1=row.map((x,i)=>[x,width,from,to,i===1?'blind':[0,4,5].includes(i)?'lamp':''])
  floorRow(b,k,f,s,doorLeft-.015,4.111,8.124,coat,[])
  floorRow(b,k,f,s,doorLeft-.015,8.124,11.346,coat,row1.slice(0,3))
  // One tall doorway bridges the raised main floor and cellar windows.
  floorRow(b,k,f,doorLeft-.015,doorRight+.015,4.111,11.346,coat,[[row[3],door.width,door.sill,door.lintel,'door']])
  floorRow(b,k,f,doorRight+.015,f.w,4.111,8.124,coat,bottom)
  floorRow(b,k,f,doorRight+.015,f.w,8.124,11.346,coat,row1.slice(4))
  floorRow(b,k,f,s,f.w,11.346,14.627,coat,row.filter((_,i)=>i!==1).map(x=>[x,.951,12.118,13.994]))
  for(const x of [0,2])shutters(b,x,coat)
  pubSign(b,20.687,false)
  pubSign(b,28.843,true)
  streetLamp(b)
  for(const y of [11.286,12.04]){
    b.prism('render',f,s-.011,f.w+.012,y,y+.067,coat-.034,coat+.081,stone)
    b.prism('solid',f,s-.014,f.w+.013,y+.067,y+.088,coat-.029,coat+.113,lead)
  }
  for(const f of faces.slice(0,2))fascia(b,f,coat)
  pipe(b,f,20.284,14.762,base(20.284)+.087,coat+.467,-.312)
}
export function doorstep(x,z,margin=0){
  if(x< -105.177||x> -101.317||z< -236.628||z> -206.64)return -Infinity
  const [u,d]=local(street,[x,0,z])
  if(u<.226-margin||u>street.w+margin||d>coat+.452+margin)return -Infinity
  if(d>=coat-.008-margin&&Math.abs(u-row[3])<survey.door.width/2+.168+margin)return survey.door.sill
  if(d>=coat-.021-margin&&Math.abs(u-row[10])<.821+margin)return base(row[10])+.115
  return -Infinity
}
