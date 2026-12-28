// The central group photographed by Jerzy Strzelecki, JCNazza,
// MONUDET, Matěj Baťha, Vojtěch Dostál and Marie Čcheidzeová. Contours
// run through the 960-pixel-wide D0 coordinates. D8 and D15 identify
// which hoof is on the stump, the arm clearances and the masonry ledge.
import {mix,TAU} from '../../vitus/mesh.js'
import {M,P,plane,stone,lime,base,shale,iron,dark,rgb,uv,span,block,patch,profile,mirror,taper,line} from './stone.js'
const patina=rgb(0x73695b),horn=rgb(0x827e76),cross=rgb(0x8d744a)
const X=7.45

function relief(b,f){
  // Each section is a centre, its projected half-width, front offset
  // and depth radius in metres. Limbs can pass behind the other figure
  // without dragging their projected image all the way back to the wall.
  const at=(x,y,d)=>f(X+(x-423-(1000-y)*.024)/(266-(1000-y)*.012),
    12.514+(1019-y)/267,d)
  function rounded(rings,n=11,light=1.09){
    const frames=rings.map(([x,y],i)=>{
      const a=rings[Math.max(0,i-1)],c=rings[Math.min(rings.length-1,i+1)]
      const dx=c[0]-a[0],dy=c[1]-a[1],s=Math.hypot(dx,dy)
      return [dy/s,-dx/s]
    })
    function point(u,j){
      const [x,y,w,d,r]=rings[j]
      const [a,c]=frames[j],p=w*Math.cos(TAU*u)
      return [x+a*p,y+c*p,d+r*Math.sin(TAU*u)]
    }
    b.grid(P,n,rings.length-1,(s,t,i,j)=>at(...point(s,j)),(s,t,p,i,j)=>{
      const [x,y]=point(s,j)
      return uv('group',(x-163)/510,(y-245)/796)
    },s=>light*(.772+.228*Math.sin(TAU*s)))
    for(const j of [0,rings.length-1]){
      const [x,y,,d]=rings[j],v=[x,y,d]
      for(let i=0;i<n;i++){
        const tri=[v,point(i/n,j),point((i+1)/n,j)]
        b.face(P,...tri.map(q=>at(...q)),null,.816,tri.map(([x,y])=>uv('group',(x-163)/510,(y-245)/796)))
      }
    }
  }
  // Leaves behind the cut tree, then the animal's near and far legs.
  for(const row of [
      [[487,980,36],[471,897,31],[459,841,38],[472,803,37],[528,790,20],[601,811,13]],
      [[529,943,34],[521,877,23],[537,839,27],[577,824,21],[633,841,7]],
      [[495,952,21],[495,874,24],[506,814,18],[534,789,21],[575,785,6]]]){
    rounded(row.map(([x,y,w])=>[x,y,w,.186,.058]),8)
  }
  rounded([[424,991,9,.256,.045],[427,958,14,.252,.053],[422,901,14,.264,.046],
    [419,844,18,.254,.059],[405,785,20,.282,.069],[403,747,26,.288,.078],[403,722,20,.284,.066]],9)
  rounded([[522,1002,76,.573,.16],[526,968,63,.556,.151],[531,912,43,.538,.134],
    [529,868,38,.518,.131],[525,846,33,.512,.114]])
  rounded([[525,858,15,.52,.049],[515,846,18,.52,.056],[512,819,11,.503,.047],
    [516,780,13,.502,.046],[521,757,19,.495,.058],[520,735,21,.46,.078],[508,716,22,.422,.076]],9)
  rounded([[425,773,26,.291,.078],[445,759,48,.315,.172],[460,721,63,.31,.205],
    [462,672,52,.283,.192],[457,636,35,.278,.152],[451,595,33,.316,.123],
    [450,555,33,.355,.098],[451,532,27,.369,.079]],13)
  // Head, projecting muzzle and two ears.
  rounded([[452,521,19,.372,.063],[445,541,35,.389,.111],[432,565,32,.426,.112],
    [416,579,23,.469,.085],[405,593,13,.507,.058],[400,599,6,.53,.043]],12)
  rounded([[447,516,8,.354,.023],[465,511,12,.352,.032],[484,503,5,.342,.017],[491,500,2,.334,.008]],8)
  rounded([[428,516,7,.366,.021],[408,515,8,.359,.024],[391,517,2,.361,.009]],8)

  // Kneeling figure and the folds of the coat. The visible foot rests
  // forward of the stump and the back knee stays against the left wall.
  rounded([[273,993,32,.302,.094],[265,952,39,.286,.146],[262,910,51,.276,.166],
    [279,874,56,.296,.165],[310,837,76,.317,.191],[312,806,67,.356,.19],
    [287,774,49,.36,.154],[278,729,48,.341,.176],[280,684,43,.33,.12],[268,663,21,.304,.061]])
  rounded([[279,839,26,.416,.083],[319,807,30,.48,.126],[362,795,25,.548,.116],
    [378,811,31,.578,.105],[353,845,27,.591,.092],[347,879,23,.601,.078],
    [341,913,16,.635,.061],[337,938,13,.671,.05],[349,951,16,.708,.053],[371,965,6,.739,.027]],12)
  rounded([[279,799,21,.237,.096],[348,826,51,.19,.125],[382,889,34,.206,.11],
    [389,949,27,.202,.082],[375,981,12,.222,.054]],9)
  rounded([[262,684,24,.322,.07],[270,654,30,.328,.082],[280,633,28,.349,.092],
    [278,620,19,.369,.092],[266,612,13,.354,.071]],12)
  rounded([[281,613,10,.366,.04],[295,625,13,.387,.049],[311,632,9,.411,.028]],9)
  rounded([[231,669,8,.319,.045],[224,640,14,.313,.083],[233,616,21,.311,.111],
    [257,609,14,.306,.113],[265,601,4,.317,.042]],10)
  // The outstretched hoof and hands cross. Keep all four as separate
  // surfaces so the gap over the saint's bent elbow remains visible.
  rounded([[422,718,17,.389,.078],[385,684,19,.444,.075],[369,667,16,.481,.058],
    [346,672,13,.48,.046],[324,678,11,.473,.039],[311,674,6,.476,.031]],10)
  rounded([[286,737,14,.226,.045],[316,745,17,.223,.063],[336,717,14,.27,.064],
    [362,688,13,.336,.047],[371,665,8,.353,.039]],10)
  rounded([[263,691,22,.377,.089],[279,713,33,.439,.12],[310,735,23,.468,.078],
    [336,746,21,.495,.069],[365,729,20,.501,.06],[394,690,13,.531,.046],
    [408,670,13,.547,.041],[419,665,7,.552,.028]],11)
  // Antlers and the small cross visible between the branches. D8
  // resolves their depth order. Keep spaces between the tines open.
  const hornPath=(p,r,d)=>b.rail(M,p.map(([x,y])=>at(x,y,d)),r,6,horn)
  hornPath([[427,517],[418,476],[385,436],[378,405],[378,370],[387,338]],.018,.388)
  hornPath([[444,516],[452,468],[473,414],[480,374],[476,346],[460,316],[437,286]],.017,.405)
  for(const [path,d] of [
    [[[421,505],[380,510],[362,501],[355,488]],.393],
    [[[412,486],[380,482],[356,472]],.394],[[[418,488],[390,464],[382,449]],.388],
    [[[388,439],[361,423],[341,394],[335,376]],.379],[[[377,398],[369,364],[368,348]],.39],
    [[[452,469],[425,450],[395,408]],.417],[[[459,443],[458,388],[447,367]],.415],
    [[[478,351],[495,323],[498,298],[489,268]],.406],[[[465,323],[453,293],[449,275]],.407]
  ])hornPath(path,.009,d)
  b.line(M,at(447,353,.374),at(445,432,.379),.007,5,cross)
  b.line(M,at(423,371,.376),at(475,371,.377),.006,5,cross)
}

export function hubert(b){
  const f=plane(1),spring=14.603,w=.536
  // The concave half cylinder and scallop are seen between the antlers.
  const xy=t=>Math.sin(Math.PI*(t-.5))
  b.grid(M,16,6,(s,t)=>f(X+w*xy(s),mix(12.445,spring,t),-.427*Math.sin(Math.PI*s)),null,base)
  b.grid(M,16,5,(s,t)=>f(X+w*xy(s)*Math.cos(t*1.55),spring+.607*Math.sin(t*1.55),
    -.427*Math.sin(Math.PI*s)*Math.cos(t*1.55)),null,(u,v)=>base.map(c=>c*(.308+.403*(1-v)**2)))
  for(let k=0;k<11;k++){
    const t=(k+.5)/11
    b.rail(M,span(6,s=>f(X+w*xy(t)*Math.cos(s*1.48),spring+.601*Math.sin(s*1.48),
      -.418*Math.sin(Math.PI*t)*Math.cos(s*1.48))),.017,5,shale)
  }
  const arch=span(18,t=>[X-w*Math.cos(t*Math.PI),spring+.604*Math.sin(t*Math.PI)])
  b.grid(M,18,1,(s,t,j)=>f(arch[j][0],mix(arch[j][1],15.221,t),-.004),null,stone)
  b.grid(M,18,5,(s,t,j,k)=>{
    const [scale,d]=[[1,0],[1,.092],[1.082,.094],[1.148,.057],[1.234,.078],[1.243,-.007]][k]
    return f(X+(arch[j][0]-X)*scale,spring+(arch[j][1]-spring)*scale,d)
  },null,lime)
  for(const s of [-1,1]){
    block(b,f,X+s*.598,.117,12.536,spring,.002,.07,lime)
    block(b,f,X+s*.619,.247,spring-.025,spring+.047,.009,.116,lime)
    b.ring(M,f,X+s*.638,12.656,.08,.077,.021,9,lime)
  }
  b.grid(P,16,6,(s,t)=>f(X+(s-.5)*mix(1.228,.756,t),mix(15.261,15.768,t),.014+.037*Math.sin(t*Math.PI)),
    (s,t)=>uv('shell',.514+(s-.5)*mix(.819,.531,t),.392-.283*t),1.063)
  patch(b,f,'console',X-.605,X+.612,11.618,12.103,.113,1.09,6,4)
  for(const s of [-1,1]){
    const path=span(13,t=>{
      const a=t*6.4-1.5
      return f(X+s*(.388+.192*(1-t*.74)*Math.cos(a)),11.836+.205*(1-t*.74)*Math.sin(a),.125)
    })
    b.rail(M,path,.033,5,lime)
  }
  taper(b,f,X,[[10.921,.04,.121],[11.114,.129,.143],[11.206,.201,.168],[11.283,.189,.244],
    [11.317,.169,.203],[11.459,.151,.204],[11.653,.149,.376],[11.916,.189,.552],[12.178,.227,.564]],0,stone)
  // Follow the carved face of the supporting console, broad at the
  // upper scroll, tapering to three narrow points at the bottom.
  const belly=[[10.953,.051,.137],[11.126,.142,.173],[11.221,.194,.194],[11.309,.157,.263],
    [11.497,.147,.258],[11.647,.152,.39],[11.907,.174,.574],[12.097,.23,.601]]
  b.grid(P,3,belly.length-1,(u,v,i,j)=>{
    const [h,w,d]=belly[j]
    return f(X+(2*u-1)*w,h,d+.008)
  },(u,v,p,i,j)=>uv('stand',.465+(u-.5)*belly[j][1]*2.76,(12.123-belly[j][0])*.821),1.04)
  const path=mirror(X,[[0,.972],[.446,.968],[.548,.869],[.645,.678],[.759,.398],[.886,.27],[1.023,.244]])
  const ledge=[[12.105,.541],[12.183,.746],[12.209,.909],[12.293,.854],[12.358,.917],
    [12.369,1],[12.441,1.009],[12.466,.987],[12.477,.018]]
  b.grid(M,path.length-1,ledge.length-1,(s,t,i,j)=>f(path[i][0],ledge[j][0],path[i][1]*ledge[j][1]),null,lime)
  b.grid(M,path.length-1,1,(s,t,i)=>f(path[i][0],12.477,mix(-.571,.046,t)),null,stone)
  block(b,f,X,1.346,12.456,12.571,-.201,.781,shale)
  relief(b,f)
}
