// 301/29 and 516/31. The old gate and its low, projecting forebuilding
// hide part of the stepped upper storeys of no. 31 in the northward view.
import {mix} from '../vitus/mesh.js'
import {M,W,Z,west as w,shift,windowPane,casing,plaque,returnTo,kerbstone,
  band,panel,patch,block,rgb,line,tint,span,shell,crown,recess,quoin,profile,taper,mirror,
  iron,white,oak,metal,sand,sand2,shadow,base,stone,dark,seam} from './stone.js'
const blue=rgb(0xb3bdcd),blueTrim=rgb(0xe1e0d9),bone=rgb(0xd8ccb4),steel=rgb(0x484447)
const gate=rgb(0xd9cfad),wall=rgb(0xd7c8ac),deep=rgb(0x223036)
const pipe=rgb(0x48433e),plinth=rgb(0x979086)
function atelier(b){
  const l=0,r=10.49,entry=7.91,display=3.55
  const ground=[[display,1.164,10.976,13.38,.254],[entry,.713,10.265,13.248,.231]]
  shell(b,w,l,r,9.663,13.737,ground,blue)
  for(const [i,[x,a,y,h,s]]of ground.entries()){
    crown(b,w,x,a,y,h,s,i?'blueDoor':'atelier',.115,.082,i?-.265:-.22,blueTrim,i?.748:.952)
    block(b,w,x,a*2,y-.045,y,-.26,.126,plinth)
    if(i){
      block(b,w,x,1.417,12.519,12.732,-.261,-.199,blueTrim)
      for(const sign of [-1,1])block(b,w,x+.653*sign,.118,y,12.746,-.264,-.196,blueTrim)
      plaque(b,w,'house29',x+1.037,13.02,.26,.301)
    }else{
      for(const sign of [-1,1]){
        const middle=x+1.807*sign
        const shutter=(u,y,d=0)=>w(middle+sign*(u-.534),y,d+.041+u*.173)
        panel(b,shutter,0,1.07,y,h,.022,deep)
        patch(b,shutter,sign<0?'boardL':'boardR',0,1.07,y,h,.063,1.12)
        for(const v of [11.33,12.725]){
          block(b,shutter,.536,1.06,v-.024,v+.024,.063,.088,steel)
          block(b,shutter,.05,.089,v-.081,v+.081,.063,.119,pipe)
        }
      }
      block(b,w,x,2.204,12.651,12.732,-.218,-.192,iron)
    }
  }
  plaque(b,w,'redPlate',.954,13.386,.802,.381)
  plaque(b,w,'mark29',6.911,13.069,.265,.275,.076)
  plaque(b,w,'sign29',.312,13.013,.314,.633,.092)
  for(const [a,e]of [[0,2.19],[2.19,4.371],[4.371,6.936],[8.855,r]])
    patch(b,w,'lime',a,e,10.052,10.869,.021,.776)
  for(const x of [.25,r-.219])kerbstone(b,w,x,x<1?10.052:10.38,.934)
  const levels=[[13.737,17.138,15.477,1.034,.529],
    [17.138,20.841,19.181,1.008,.523],[20.841,24.123,22.708,.898,.487],
    [24.123,26.267,25.717,.472,.457]]
  for(const [i,[lo,hi,y,hh,hw]]of levels.entries()){
    const windows=[2.221,4.709,7.905].map(x=>[x,hw,y-hh,y+hh])
    shell(b,w,l,r,lo,hi,windows,blue)
    for(const [x,a,v,t]of windows){
      windowPane(b,w,x,a,v,t,'bluePane',{depth:.198,trim:blueTrim,bar:blueTrim,edge:i<3?.124:.075,
        post:.052,transom:i<3?.744:.52,top:.049,ledge:i<3?.128:.07})
      if(i<3){
        const a=x-hw-.173,e=x+hw+.173
        band(b,w,a,e,[[t+.061,.036],[t+.11,.095],[t+.243,.107],[t+.265,.136],
          [t+.327,.182],[t+.352,.184],[t+.385,.047],[t+.391,0]],blueTrim)
        panel(b,w,a,e,v-.243,v-.148,.018,tint(blue,.826))
      }
    }
    const s=i===0?.173:.104
    band(b,w,l,r,[[lo-.096,0],[lo-.081,s*.522],[lo-.062,s],[lo+.036,s],[lo+.061,0]],blueTrim)
  }

  returnTo(b,w,r,W.plan(10.26,-1.091),10.406,26.645,blue)
  band(b,w,l,r,[[26.211,0],[26.245,.121],[26.328,.153],[26.408,.382],
    [26.503,.637],[26.603,.766],[26.685,.772],[26.713,-.109]],blueTrim)
  b.line(M,W(-.727,26.707,1.11),W(10.462,26.707,1.067),.089,7,steel)
  b.rail(M,[w(6.693,10.176,.122),w(6.693,25.947,.122),w(6.693,26.056,.194),
    w(6.693,26.234,.632),w(6.693,26.692,.711)],.077,8,pipe)
  for(const y of [10.538,12.758,16.768,20.456,24.487])line(b,w,6.693,y,6.693,y+.08,.122,.103,pipe,7)
}
const cut=-3.405,left=-11.329
function buttress(b){
  const f=shift(Z,-.34)
  const apertures=[[-10.076,.606,10.329,12.868,.241],[-6.546,1.171,10.933,14.338],[-4.14,.531,11.371,13.602]]
  shell(b,f,left,cut,10.164,15.78,apertures,wall)
  crown(b,f,...apertures[0],'double',.102,.044,-.131,sand2,.897)
  const [x,w,lo,hi]=apertures[1]
  recess(b,f,x,w,lo,hi,.031,-.142,deep)
  casing(b,f,x,w,lo,hi,.061,.053,sand2)
  for(const [key,a,t] of [['caseBase',lo,11.429],['case',11.429,13.867],['caseHead',13.867,hi]])
    patch(b,f,key,x-w,x+w,a,t,-.139,.846)
  for(const a of [x-w,x,x+w])block(b,f,a,.067,lo,hi,-.141,.033,deep)
  for(const y of [lo,11.429,13.867,hi])block(b,f,x,w*2,y-.046,y+.046,-.139,.035,deep)
  band(b,f,x-w-.079,x+w+.079,[[hi+.022,.016],[hi+.032,.165],[hi+.123,.197],[hi+.152,.01]],sand)
  const [u,s,y,t]=apertures[2]
  casing(b,f,u,s,y,t,.16,.027,sand2)
  recess(b,f,u,s,y,t,.013,-.105,shadow)
  panel(b,f,u-s,u+s,y,t,-.106,stone)
  panel(b,f,u-s,u+s,y,y+.399,-.099,dark)
  plaque(b,f,'plaque',u,14.286,.509,.656,.084)
  const pod=[-10.018,.578,14.19,15.515,.245]
  // The arched window above the side door is cut into its own
  // projecting stone apron in front of the weathered lower plane.
  block(b,f,pod[0],1.849,14.014,15.707,-.03,.127,bone)
  crown(b,shift(f,.285),...pod,'pod',.095,.036,-.145,sand)
  for(const v of [13.379,13.609,14.168,15.689])band(b,f,left,-8.64,[[v,.013],[v+.023,.19],[v+.055,.166],[v+.071,.011]],sand2)
  band(b,f,left,cut,[[15.719,.016],[15.754,.146],[15.839,.156],[15.904,-.095]],sand2)
  // Lithic side wall leans back about one metre from the wooden
  // display to the upper parapet. Windows retain vertical reveals.
  const slant=(x,y,d=0)=>Z(x,y,d-.346-.172*Math.max(0,Math.min(6.45,y-15.784)))
  for(const [lo,hi,cy,key]of [[15.78,19.249,17.596,'glaze'],[19.249,22.288,20.896,'glazeLight']]){
    const holes=[-9.008,-5.478].map(x=>[x,.494,cy-.572,cy+.571])
    shell(b,slant,left,cut,lo,hi,holes,wall)
    for(const [x,w,a,e]of holes)windowPane(b,slant,x,w,a,e,key,{depth:.135,edge:.107,trim:sand2})
  }
  patch(b,slant,'patina',-10.882,-4.057,15.791,16.724,.009,wall)
  band(b,slant,left,cut,[[22.107,.02],[22.173,.172],[22.255,.314],[22.335,-.173]],sand2)
  const upper=shift(Z,-1.568)
  const holes=[-9.465,-8.166,-5.171].map(x=>[x,.466,23.702,24.956])
  shell(b,upper,left,cut,22.255,26.313,holes,tint(bone,.942))
  for(const [i,[x,w,a,t]] of holes.entries()){
    if(i<2){
      recess(b,upper,x,w,a,t,0,-.215,shadow)
      panel(b,upper,x-w,x+w,a,t,-.216,iron)
    }else windowPane(b,upper,x,w,a,t,'glazeLight',{depth:.174,edge:.068})
  }
  panel(b,Z,left,cut,25.742,26.32,-1.345,bone)
  band(b,Z,left,cut,[[22.217,-1.465],[22.345,-1.621]],sand2)
  returnTo(b,f,left,W.plan(10.49,.365),10.364,15.782,sand2)
  b.face(M,f(left,15.77),upper(left,22.292),W(10.49,22.292,.365),W(10.49,15.77,.365),sand2)
}
function portal(b){
  const p=shift(Z,.036),x=-1.721
  const holes=[[x,.94,10.889,13.868,.995],[x,.558,14.649,15.855],[x,.582,16.862,18.165,.199]]
  let y=10.17
  for(const [i,h]of holes.entries()){
    const hi=[14.291,16.404,18.508][i]
    shell(b,p,cut,0,y,hi,[h],gate)
    if(i!==1)crown(b,p,...h,i===0?'arch31':'curve31',i?.087:.233,i?.098:.123,i?-.126:-.255,i?sand:sand2,1.067)
    else windowPane(b,p,...h,'frame31',{trim:sand})
    y=hi
  }
  for(const a of [-1,1]){
    const cx=x+a*1.069
    quoin(b,p,x+a*1.512-.141,x+a*1.512+.141,10.673,16.164,bone,.352)
    patch(b,p,'cartouche31',cx-.222,cx+.222,16.952,17.454,.017,.973)
    line(b,p,cx,14.898,cx,17.416,.143,.028,iron,7)
    line(b,p,cx,14.778,cx,14.997,.143,.087,iron,7)
    line(b,p,cx,17.376,cx,17.483,.143,.055,rgb(0xba8842),7)
  }
  taper(b,p,x,[[13.782,.128,.136],[14.169,.179,.188],[14.19,.151,.105]],0,sand2)
  block(b,p,x,1.923,10.695,10.906,-.299,.254,sand)
  plaque(b,p,'glaze',-.292,12.653,.297,.297,.125)
  for(const v of [16.137,18.374]){
    band(b,p,cut,0,[[v,0],[v+.059,.098],[v+.156,.202],[v+.218,.25],[v+.252,.02]],bone)
  }
  const arch=mirror(x,[[0,18.528],[.312,18.516],[.796,18.381],[.999,18.377]])
  profile(b,p,arch,[[-.032,.063],[.043,.094],[.102,.043]],sand2)
  returnTo(b,p,cut,Z.plan(cut,-1.574),10.466,18.538,gate)
  const q=shift(Z,-1.788)
  for(const [y,t,lo,hi,key]of [[18.191,22.163,19.11,21.291,'glazeTall'],[22.163,26.303,23.669,24.93,'glazeLight']]){
    const openings=[-2.451,-1.154].map(u=>[u,.505,lo,hi])
    shell(b,q,cut,0,y,t,openings,bone)
    for(const h of openings)windowPane(b,q,...h,key,{edge:.061,depth:.132,trim:plinth})
    band(b,q,cut,0,[[t-.177,0],[t-.113,.055],[t-.077,.122],[t,.139]],stone)
  }
  returnTo(b,q,cut,Z.plan(cut,-1.337),18.274,26.32,sand)
  b.face(M,Z(0,10.615,-1.794),Z(0,10.615,.177),Z(0,24.646,.177),Z(0,26.693,-1.794),bone)
  b.face(M,Z(0,24.646,.177),Z(.18,24.65,.727),Z(.071,26.647,-1.19),Z(0,26.693,-1.794),bone)
  line(b,p,-.148,10.859,-.148,18.787,.152,.052,metal,6)
}
export function walnut(b){
  atelier(b)
  buttress(b)
  portal(b)
}
