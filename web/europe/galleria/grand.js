// Via San Raffaele 1 and 3. Geometry follows the UN_VOL frontage and
// cornice heights. Orders, panel widths and recesses were read on the
// rectified 2012 elevation. Shop signs, banners and cars are omitted.
import {STONE,IVORY,IRON,VENT,LAMP,TAU,cornice,tone} from './stone.js'
import {dehors,barFront} from './dehors.js'
import {picture,strip,pane,DISPLAY} from './street-stone.js'

const stucco=0xddc8b4,cream=0xe1d2c1,shadow=0x957f69,plinth=0xad9079
const sides=[-1,1]
function balcony(f,l,r,y,z,n=1){
  f.block(l,r,y-.212,y+.061,-.082,z,stucco,true)
  f.block(l-.058,r+.058,y-.042,y+.084,z-.236,z+.064,cream,true)
  f.block(l,r,y+.075,y+.913,z-.324,z-.027,stucco,true)
  f.block(l-.042,r+.042,y+.855,y+1.002,z-.382,z+.043,cream,true)
  strip(f,'grandFrieze',l,r,y+.116,y+.887,z+.011,n)
  const count=n>1?2*n:2
  for(let i=0;i<=count;i++){
    const x=l+.18+(r-l-.36)*i/count
    if(i%2===0)f.block(x-.127,x+.127,y+.031,y+.996,z-.36,z+.061,cream,true)
    if(!f.detail)continue
    f.block(x-.147,x+.147,y-.321,y-.167,.006,z-.109,stucco,true)
    f.q([[x-.164,y-.339,z-.17],[x+.164,y-.339,z-.17],[x+.126,y-.932,.211],[x-.126,y-.932,.211]],null,plinth)
    f.block(x-.138,x+.138,y-.931,y-.728,.038,.377,shadow,true)
    for(const s of sides){
      const a=x+s*.131
      f.q([[a,y-.732,.039],[a,y-.231,.038],[a,y-.231,z-.124],[a,y-.85,.32]],null,stucco)
    }
  }
  for(const x of [l,r])f.block(x-.065,x+.065,y,y+.928,-.04,z-.26,stucco,true)
}
function pediment(f,c,y,r,h){
  const l=c-r,u=c+r
  f.block(l-.063,u+.063,y-.181,y-.052,.067,.443,cream)
  f.q([[l,y,.188],[u,y,.188],[c,y+h,.188]],null,0xc5ae97)
  for(const a of [l,u]){
    f.q([[a,y,.52],[c,y+h,.52],[c,y+h+.094,.52],[a,y+.094,.52]],null,cream)
    f.q([[a,y+.094,.52],[c,y+h+.094,.52],[c,y+h+.094,-.033],[a,y+.094,-.033]],null,cream)
    if(!f.detail)continue
    f.q([[a,y,.52],[c,y+h,.52],[c,y+h,.149],[a,y,.149]],null,0xb7a38c)
    f.q([[a,y-.123,.436],[c,y+h-.123,.436],[c,y+h-.044,.436],[a,y-.044,.436]],null,stucco)
    f.block(a-.074,a+.074,y-.32,y+.043,.04,.367,stucco)
  }
}
function tallArch(f,c,j){
  const r=1.255,spring=6.176,top=spring+r
  const l=c-r,h=c+r
  f.opening(c-1.798,c+1.798,0,9.367,c,spring,r,.027,-.286,0xc3ab95)
  f.arch(c,spring,r,r+.168,.014,.263,stucco)
  f.arch(c,spring,r+.186,r+.26,.012,.158,plinth)
  f.arch(c,spring,r+.287,r+.381,.018,.227,cream)
  picture(f,j%2?'grandArch2':'grandArch',l-.036,h+.036,2.22,top+.03,-.266,0xfff9eb,
    [.113,.017,.867,.822],DISPLAY)
  pane(f,l-.048,h+.048,.017,2.4,-.255,2,1,.041,0x706251,0x443d35)
  // Shop windows after the 2015 conversion. The full-height returns,
  // thin steel stiles, illuminated display panels and thresholds are
  // permanent. Do not repeat a fleeting fashion advert in every bay.
  const inset=j===1||j===3
  picture(f,inset?'glassDoor':'westGlass',l,h,.127,2.405,-.224,inset?0xdec8b5:0xb2a796,[.049,.044,.881,.97],DISPLAY)
  for(const x of [l,c,h])f.block(x-.017,x+.017,.127,2.395,-.241,-.146,0x807364)
  if(inset){
    for(const x of [c-.087,c+.087])f.block(x-.017,x+.017,.826,1.349,-.149,-.037,0xb29975,true)
  }else{
    f.block(l+.14,h-.14,.213,.396,-.223,-.047,0xa89582)
    for(const x of [l+.113,h-.113])f.block(x-.017,x+.017,.379,2.265,-.195,-.137,0xe1c294,false,null,LAMP)
  }
  f.block(l-.066,h+.066,2.346,2.492,-.272,.116,plinth)
  f.block(l-.027,h+.027,.002,.156,-.321,-.042,shadow)
  f.block(l-.046,h+.046,7.735,7.812,.019,.094,plinth)
  if(f.detail){
    for(let i=-2;i<=2;i++){
      const x=i*r/2.66
      const y=spring+Math.sqrt(r*r-x*x)
      f.block(c+x-.024,c+x+.024,2.414,y,-.257,-.191,0x645344)
    }
    for(const y of [3.357,4.336,5.34,6.302]){
      const w=Math.sqrt(r*r-Math.max(0,y-spring)**2)
      f.block(c-w,c+w,y-.022,y+.022,-.27,-.214,0x846346)
    }
    f.block(l-.081,h+.081,2.468,2.602,-.137,.053,0x342e29)
  }
  for(const x of [l-.261,h+.261]){
    f.block(x-.213,x+.213,.037,spring-.181,-.163,.19,stucco)
    f.block(x-.238,x+.238,0,.48,-.177,.229,plinth)
    f.block(x-.262,x+.262,spring-.238,spring,.04,.284,cream)
    if(f.detail)f.block(x-.17,x+.17,.782,spring-.501,.174,.208,0xc6ae98)
  }
}
export function grand(b){
  const f=b.frame([52.79,-74.4],[50.602,-93.303])
  const w=f.w
  f.panel(0,9.314,w,28.49,-.079,null,stucco)
  f.panel(0,0,.815,9.379,-.042,null,0xb39a82)
  f.panel(w-.583,0,w,9.379,-.042,null,0xb39a82)
  for(const x of [0,w-.38])f.block(x,x+.38,0,25.83,-.099,.243,plinth)
  for(let j=0;j<5;j++){
    const c=2.547+j*3.542
    tallArch(f,c+.031,j)
    picture(f,['grandA','grandB','grandC'][j%3],c-1.745,c+1.745,10.178,18.491,-.042)
    picture(f,'grandTop',c-1.745,c+1.745,23.358,25.865,-.037)
    for(const [y,h,r] of [[10.693,13.745,.748],[15.371,16.75,.624],[19.228,21.702,.604],[23.377,25.41,.493]]){
      if(f.detail){
        for(const s of sides)f.block(c+s*r-.142,c+s*r+.142,y-.051,h+.142,-.054,.201,cream)
        f.block(c-r-.261,c+r+.261,h-.017,h+.188,-.058,.232,cream)
        f.block(c-r-.237,c+r+.237,y-.114,y+.036,-.084,.242,plinth)
      }
      picture(f,j%2?'grandB':'grandA',c-r+.017,c+r-.017,y,h,.017,0xf5ede2,[.338,.198,.66,.45])
    }
    pediment(f,c,14.264,1.663,.588)
    if(j>0&&j<4)balcony(f,c-1.394,c+1.394,19.287,1.065)
    if(f.detail)for(let k=0;k<4;k++)f.block(c-.908+k*.612,c-.777+k*.612,25.944,26.326,.011,.501,cream)
  }
  for(const [y,h,d] of [[9.005,.25,.343],[9.889,.149,.491],[14.083,.157,.287],
      [17.263,.174,.438],[18.825,.273,.278],[22.984,.293,.574],[25.842,.283,.457],
      [26.372,.375,.712],[26.786,.311,.94],[28.24,.238,.24]])cornice(f,y,d,h,cream)
  balcony(f,.483,w-.37,10.205,1.517,5)
}

function shutter(f,c,w,y,h,ornate){
  const r=.197*w,top=y+h
  f.block(c-r-.13,c+r+.13,y-.099,top+.138,-.032,.108,plinth)
  picture(f,'brick',c-r,c+r,y,top,.115,0xe8dfd1,[.324,.162,.699,.462])
  f.block(c-r-.247,c+r+.247,top+.052,top+.185,.047,.264,stucco)
  if(!f.detail)return
  for(const s of sides){
    const x=c+s*(r+.072)
    f.block(x-.071,x+.071,y,top,.106,.176,stucco)
    f.block(x-.033,x+.033,top-.19,top+.057,.136,.224,plinth)
  }
  f.block(c-r-.177,c+r+.177,y-.136,y-.014,.026,.212,stone)
  if(ornate)pediment(f,c,top+.239,r+.49,.53)
  else f.block(c-r-.276,c+r+.276,top+.194,top+.266,.052,.33,cream)
}
const stone=0xc4b29b
function rustication(f,c,width,y,h){
  const l=c-.5*width,r=c+.5*width
  f.block(l,r,y,h,-.027,.16,0xab9074)
  if(f.detail)for(let a=y+.244,j=0;a+.32<h;a+=.524,j++){
    f.block(l+.024,r-.024,a,a+.481,.154,.243,j%2?0xb89679:0xc6ab8b)
    if(j%2)f.block(l+.084,r-.084,a+.054,a+.432,.228,.263,0xad9074)
  }
}
function retail(f,c,w,j,lobby){
  const r=w*.349,l=c-r,h=c+r
  const a=0x625546
  f.panel(l-.166,.001,h+.166,6.759,.028,null,0x66523d)
  picture(f,j===2?'optical':'shop',l-.177,h+.177,3.53,6.399,.052,0xfff8e8,[.035,.369,.987,.997])
  f.block(l-.025,h+.025,3.297,3.519,.006,.151,0xc3a787)
  picture(f,'metalFascia',l,h,3.31,3.516,.156)
  pane(f,l,h,.067,3.328,.057,2,1,.036,0x312c27,lobby?0x352e26:0x4a4036)
  if(lobby)barFront(f,l,h,j)
  else{
    const key=j===0?'glassDoor':j===2?'vision':'westGlass'
    picture(f,key,l,h,.152,3.178,.106,0xe7dbce,[.026,.022,.974,j===2?.709:.953],DISPLAY)
    if(f.detail){
      for(const x of [l,h,c])f.block(x-.022,x+.022,.125,3.222,.11,.158,0x665441)
      f.block(l,h,.972,.989,.106,.137,0xbaa285)
      for(const x of [c-.109,c+.109])f.block(x-.014,x+.014,.806,1.536,.135,.242,0x9c8672)
    }
  }
  f.block(l,h,.07,.184,.061,.245,shadow)
  f.block(l,h,5.926,6.099,.025,.249,plinth)
  picture(f,'lintel',l,h,5.923,6.758,.256)
  if(f.detail){
    for(const s of sides){
      const x=c+s*(r+.064)
      f.block(x-.064,x+.064,.101,5.981,.027,.176,plinth)
      f.block(x-.197,x+.197,3.386,3.627,.109,.258,stucco)
    }
    f.block(c-.171,c+.171,6.049,6.456,.239,.361,plinth)
    f.block(l,h,3.175,3.281,.073,.262,IRON)
    for(let k=-3;k<=3;k++){
      const x=c+k*w*.084
      f.block(x-.016,x+.016,3.645,4.112,.105,.147,IRON)
    }
    f.block(l,h,4.07,4.122,.113,.164,IRON)
  }
}

function red(f,hotel){
  const n=5,step=f.w/n,high=22.031
  f.panel(0,0,f.w,high,-.064,null,0xb99173)
  f.panel(0,7.013,f.w,high,-.047,null,0xb47252)
  for(let j=0;j<n;j++){
    const c=step*(j+.5),flank=j===0||j===n-1
    if(j)rustication(f,c-step/2,step*.271,.039,6.913)
    retail(f,c,step,j,hotel)
    if(flank){
      f.block(c-step*.496,c+step*.496,7.109,high,-.081,.016,stucco)
      picture(f,'pediment',c-step*.477,c+step*.477,7.782,14.794,.042)
      for(const s of sides){
        const x=c+s*(step*.418)
        f.block(x-.156,x+.156,7.427,21.013,.016,.124,0xdcc4a4)
        if(f.detail)for(let k=0;k<32;k++)f.block(x-.157,x+.157,7.641+k*.401,7.72+k*.401,.117,.154,plinth)
      }
      balcony(f,c-step*.511,c+step*.511,7.201,.884)
      picture(f,'balcony',c-step*.415,c+step*.415,7.234,8.114,.922)
    }else{
      picture(f,'brick',c-step*.479,c+step*.479,7.534,14.752,-.021)
      shutter(f,c,step,7.952,2.413,false)
      shutter(f,c,step,11.731,2.236,false)
    }
    shutter(f,c,step,15.624,2.07,flank)
    shutter(f,c,step,18.894,1.521,false)
  }
  rustication(f,.146,.29,.011,6.894)
  rustication(f,f.w-.17,.34,.011,6.894)
  for(const [y,z] of [[6.82,.361],[7.209,.478],[14.865,.177],[18.271,.242],[21.146,.491],[21.922,.408]])cornice(f,y,z,.36,cream)

}
function civic(f,height,n){
  const pitch=f.w/n,r=pitch*.366,col=0xcabda8
  const spring=3.892,top=5.971
  f.panel(0,top,f.w,height,-.048,null,0xe3d9c6)
  for(let j=0;j<n;j++){
    const c=pitch*(j+.5)
    f.opening(j*pitch,j*pitch+pitch,0,top,c,spring,r,.029,-.255,col)
    pane(f,c-r-.062,c+r+.062,.069,spring+r,-.231,3,2,.025,0x4a4139,0x4b453c)
    f.arch(c,spring,r,r+.135,0,.198,stone)
    f.block(c-r,c+r,spring-.169,spring-.011,-.166,.107,plinth)
    for(const s of sides){
      const x=c+s*(r+.166)
      f.block(x-.145,x+.145,.01,spring,-.023,.166,col)
      f.block(x-.156,x+.156,.032,.362,-.024,.215,stone)
    }
    for(const y of [6.435,10.66,14.624,18.712,22.08]){
      if(y+2.347>height)break
      shutter(f,c,pitch,y,2.219,false)
      for(const s of sides)f.block(c+s*pitch*.373-.05,c+s*pitch*.373,y-.563,y+2.588,-.026,.084,col)
    }
  }
  for(const y of [top,10.17,14.079,18.154,height-1.058,height-.279])
    cornice(f,y,y>height-2?.563:.222,.246,col)
}
export function bar(b){
  const f=b.frame([48.627,-110.641],[46.78,-126.71])
  dehors(f)
}
export function straf(b){
  const a=[50.602,-93.303],u=[50.23,-96.75],v=[48.627,-110.641],d=[46.78,-126.71]
  const cap=b.frame(a,u)
  cap.panel(0,0,cap.w,28.49,-.034,null,0xcfbba7)
  retail(cap,cap.w/2,cap.w,0,true)
  for(const y of [8.119,12.152,16.159,20.239,23.696])shutter(cap,cap.w/2,cap.w,y,2.112,y<15)
  cornice(cap,27.814,.459,.501,stucco)
  red(b.frame(u,v),false)
  red(b.frame(v,d),true)
  const cut=[45.90,-135.46],end=[44.32,-151.34]
  civic(b.frame(d,cut),20.56,3)
  civic(b.frame(cut,end),25.22,5)
}
