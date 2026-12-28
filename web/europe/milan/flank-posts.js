// The larger figures below the north canopies. Each pose is keyed to
// a single front or return in AT174, ZN48 or ZN49. Keep attributes
// unlabelled here. Identification of the roof figures lives separately.
import {Vector3} from 'three'
import {marble,trim,lintel,CARVE} from './stone.js'
import {torso,solid,line} from './central-saints.js'
import {portrait,step,stance,reach,wrap,chest,drop,sash,mail} from './flank-figures.js'
import {uv,carving} from './flank-stone.js'

function tint(b,k,h,w,draw){
  const start=b.p.length,m=b.matrix.clone().invert(),p=new Vector3()
  draw(b)
  for(let i=start;i<b.p.length;i+=3){
    const {x,y}=p.fromArray(b.p,i).applyMatrix4(m)
    const [u,v]=uv(k,.5+x*h/w,y)
    b.uv[i]=u;b.uv[i+1]=v;b.uv[i+2]=36
  }
}

function first(b){
  // ZN48: turned back to the east. The hem leaves the forward ankle
  // clear. The mantle is suspended from the near shoulder.
  stance(b,-1)
  chest(b)
  wrap(b,{lo:.058,run:.52,slope:.048,reach:.047,bias:-.38,front:.122,phase:1.143})
  drop(b,1,.785,.147,.131,.021)
  sash(b,1,.69,.768,.032,.012)
  reach(b,1,[.096,.589,.104],[-.059,.527,.158],false,2)
  reach(b,-1,[-.15,.584,.021],[-.157,.416,.051],true,1)
  portrait(b,-.019,-.904,.13,.059,true)
}
function second(b){
  stance(b,1,true)
  mail(b,true)
  wrap(b,{lo:.335,hi:.558,run:-.237,slope:-.071,front:.103,reach:.041,bias:.403,phase:.44})
  drop(b,-1,.79,.11,.126,.009)
  reach(b,-1,[-.145,.664,.098],[-.047,.817,.145])
  reach(b,1,[.135,.601,.052],[.168,.446,.069])
  sash(b,-1,.706,.801,.016,.028)
  portrait(b,.015,.66,.143,-.085,true,'crop')
}

function gesturing(b){
  // The open space below the left forearm and inside the raised knee
  // remains open in profile. Image-right is the figure's left.
  step(b,1,.074,-.012,.063,.039)
  step(b,-1,-.13,.003,-.042,.126,false,.077)
  solid(b,[[.004,.039,.031,-.108,-.003],[.033,.058,.051,-.136,-.014],
    [.061,.06,.059,-.142,.021],[.081,.047,.044,-.13,.021]],lintel)
  torso(b,'raised')
  wrap(b,{lo:.352,hi:.556,slope:.061,run:1.176,front:.094,reach:.064,bias:-.364,phase:1.464})
  drop(b,1,.789,.253,.132,.004)
  line(b,[[.111,.819,.028],[.133,.736,.072],[.121,.621,.094],[.097,.541,.104],
    [.117,.433,.123],[.083,.334,.109]],[.039,.036,.023,.024,.035,.013],trim)
  reach(b,1,[.203,.693,.086],[.3,.69,.192],false,1,-.011)
  reach(b,-1,[-.144,.619,.027],[-.169,.483,.129])
  portrait(b,-.015,-.441,.122,.063,true)
  if(b.level){
    b.rod([-.173,.426,.107],[-.236,.532,.129],.017,lintel,6,.016,CARVE)
    b.rod([-.215,.513,.126],[-.231,.532,.13],.035,marble,9,.037,CARVE)
  }
}
function speaking(b){
  stance(b,1)
  chest(b)
  wrap(b,{lo:.049,run:-.681,slope:-.007,lean:-.078,front:.062,reach:.034,bias:.445,
    phase:1.886,straight:.669})
  sash(b,-1,.6,.803,.023,.014)
  drop(b,1,.783,.188,.134,.016)
  reach(b,-1,[-.143,.606,.013],[-.181,.633,.166],false,2)
  reach(b,1,[.129,.604,.043],[.121,.45,.115],false,2)
  portrait(b,-.014,-.315,.117,.035,true)
}
function gathered(b){
  stance(b,-1)
  chest(b)
  wrap(b,{lo:.035,run:.844,slope:.033,reach:.037,bias:-.42,front:.041,phase:.327,straight:.71})
  wrap(b,{lo:.383,hi:.72,slope:.098,lean:-.14,run:-1.037,front:-.019,reach:.012,bias:-.224,
    phase:2.144,width:.138})
  sash(b,-1,.645,.811,.024,.012)
  reach(b,-1,[-.119,.654,.131],[.038,.596,.174],false,2)
  reach(b,1,[.132,.61,.037],[.112,.463,.117],true,1)
  portrait(b,.002,.346,.161,-.043,true,'crop')
}
function cloak(b){
  stance(b,1,true)
  chest(b)
  wrap(b,{lo:.342,hi:.581,front:.073,bias:.38,slope:-.041,reach:.052,run:.493})
  drop(b,1,.817,.369,.12,.023)
  reach(b,1,[.12,.637,.112],[-.023,.582,.136],false,2)
  reach(b,-1,[-.147,.652,.026],[-.168,.585,.136],false,1)
  sash(b,1,.589,.773,.016,.029)
  portrait(b,-.019,-.692,.168,.093,false)
}
function prophet(b,j){
  stance(b,j?-1:1)
  chest(b)
  wrap(b,{lo:.041,hi:.625,run:j?.881:-.71,front:.031,reach:.044,bias:j?-.268:.42,
    slope:j?.025:-.017,phase:j?1.033:.54,straight:j?.502:.294,width:.143})
  if(j){
    drop(b,-1,.789,.392)
    sash(b,-1,.603,.742,.03,.023)
    reach(b,-1,[-.167,.774,.087],[-.199,.895,.116],false,2)
    reach(b,1,[.133,.598,.048],[.158,.445,.147],true,2)
  }else{
    sash(b,1,.736,.802,.029,.057)
    drop(b,-1,.787,.297,.121,.038)
    reach(b,-1,[-.162,.697,.053],[-.14,.827,.153],true,1)
    reach(b,1,[.136,.607,.029],[.159,.466,.121],false,2)
  }
  portrait(b,.002,j?-.656:.543,.166,j?-.077:.062,!!j,'wave')
}
function west(b,j){
  const friar=j===3
  stance(b,j===2?1:-1)
  if(j===0||j===4)torso(b,'side')
  else chest(b)
  if(friar){
    wrap(b,{lo:.023,hi:.819,reach:.012,run:.043,straight:.993,phase:.02})
    reach(b,-1,[-.148,.564,.016],[-.129,.506,.18],false,2)
    reach(b,1,[.13,.581,.025],[.113,.504,.17],false,2)
  }else{
    const long=j===1
    wrap(b,{lo:long?.159:.323,hi:.562,run:j===2?-.633:.749,slope:j===4?.041:-.015,
      front:.074,bias:j===2?.316:-.392,reach:.036,phase:1.714})
    if(j===2||j===4)drop(b,1,.744,.239)
    if(j===1||j===4)sash(b,-1,.601,.79,.028,.039)
    reach(b,1,[.122,.618,.052],[.042,.57,.12],false,long?2:0)
    if(j===0)reach(b,-1,[-.153,.682,.018],[-.003,.593,.129])
    else reach(b,-1,[-.154,.602,.077],[-.157,.474,.148],false,long?2:1)
  }
  portrait(b,j===0?.026:.003,[.783,.32,.437,.233,-.51][j],.13,j===2?.083:-.041,j<3,friar?'cover':'wave')
}

const poses={central0:first,central1:second,central2:gesturing,central3:speaking,
  central4:gathered,central6:cloak,cornerProphet0:b=>prophet(b,0),cornerProphet1:b=>prophet(b,1)}
for(let j=0;j<5;j++)poses['west'+j]=b=>west(b,j)

export function standingFigure(b,k,x,y,z,w,h,d){
  const draw=poses[k]
  if(!draw||!b.level)return carving(b,k,x,y,z,w,h,d)
  b.at(x,y,z,0,t=>tint(t,k,h,w,draw),h,h,h)
}
